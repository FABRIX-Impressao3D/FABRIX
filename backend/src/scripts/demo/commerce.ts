import { randomUUID } from "node:crypto";
import { Transaction } from "sequelize";
import { env } from "../../config/env";
import { Address } from "../../models/Address";
import { Cart } from "../../models/Cart";
import { CartItem } from "../../models/CartItem";
import { Coupon } from "../../models/Coupon";
import { CouponRedemption } from "../../models/CouponRedemption";
import { OrderItem } from "../../models/OrdemItem";
import { Order } from "../../models/Order";
import { Payment } from "../../models/Payment";
import { Payout } from "../../models/Payout";
import {
  PrintRequest,
  type PrintRequestStatus,
} from "../../models/PrintRequest";
import { formatAddressText } from "../../services/addressService";
import { CouponService } from "../../services/couponService";
import { PrintRequestService } from "../../services/printRequestService";
import { ShippingService } from "../../services/shippingService";
import {
  DEMO_ADDRESSES,
  DEMO_CART,
  DEMO_COUPONS,
  DEMO_ORDERS,
  DEMO_PAYOUTS,
  DEMO_PRINTS,
  DEMO_SELLERS,
  type DemoUserKey,
} from "./fixtures";
import {
  DAY_IN_MS,
  daysAgo,
  daysFromNow,
  stamp,
  type DemoModels,
  type DemoUsers,
} from "./helpers";
import { MINUTE_IN_MS } from "./helpers";

// Ordem das etapas da impressão: cada uma acontece um dia depois da anterior.
const PRINT_TIMELINE: PrintRequestStatus[] = [
  "requested",
  "quoted",
  "paid",
  "in_production",
  "shipped",
  "delivered",
];

const seedCoupons = async (transaction: Transaction) => {
  const coupons: Record<string, Coupon> = {};

  for (const demo of DEMO_COUPONS) {
    coupons[demo.code] = await Coupon.create(
      {
        code: demo.code,
        type: demo.type,
        value: demo.value,
        minOrderCents: demo.minOrderCents,
        maxRedemptions: demo.maxRedemptions,
        maxPerUser: demo.maxPerUser,
        startsAt:
          demo.startsInDays === null ? null : daysFromNow(demo.startsInDays, 0),
        expiresAt:
          demo.expiresInDays === null
            ? null
            : daysFromNow(demo.expiresInDays, 23),
        active: demo.active,
        ...stamp(daysAgo(60)),
      },
      { transaction, silent: true },
    );
  }

  return coupons;
};

const seedOrders = async (
  users: DemoUsers,
  models: DemoModels,
  coupons: Record<string, Coupon>,
  transaction: Transaction,
): Promise<OrderItem[]> => {
  const couponService = new CouponService();
  const items: OrderItem[] = [];

  for (const demo of DEMO_ORDERS) {
    const buyer = users[demo.buyer];
    const lines = demo.items.map((key) => models[key].model);
    const createdAt = daysAgo(demo.daysAgo, 14);
    const paid = demo.status === "paid";
    // Pago 5 minutos depois; cancelado quando o prazo de pagamento venceu.
    const closedAt = new Date(
      createdAt.getTime() +
        (paid ? 5 : env.orderPendingTtlMinutes) * MINUTE_IN_MS,
    );

    const subtotalCents = lines.reduce(
      (sum, model) => sum + model.priceCents,
      0,
    );
    const coupon = demo.coupon ? coupons[demo.coupon] : null;
    const discountCents = coupon
      ? couponService.computeDiscount(coupon, subtotalCents)
      : 0;

    const order = await Order.create(
      {
        buyerId: buyer.id,
        subtotalCents,
        discountCents,
        couponId: coupon?.id ?? null,
        totalPriceCents: subtotalCents - discountCents,
        status: demo.status,
        createdAt,
        updatedAt: closedAt,
      },
      { transaction, silent: true },
    );

    await Payment.create(
      {
        orderId: order.id,
        amountCents: order.totalPriceCents,
        method: "credit_card",
        status: paid ? "paid" : "failed",
        transactionId: paid ? `pi_demo_${order.id.slice(0, 8)}` : null,
        paidAt: paid ? closedAt : null,
        stripeSessionId: null,
        createdAt,
        updatedAt: closedAt,
      },
      { transaction, silent: true },
    );

    if (coupon && paid) {
      await CouponRedemption.create(
        {
          couponId: coupon.id,
          userId: buyer.id,
          orderId: order.id,
          discountCents,
          createdAt: closedAt,
        },
        { transaction },
      );
    }

    for (const model of lines) {
      // Mesma conta do EarningsService.settleOrder: a comissão incide sobre
      // o preço do item (o desconto do cupom fica com a plataforma).
      const platformFeeCents = Math.round(
        (model.priceCents * env.platformCommissionBps) / 10000,
      );

      items.push(
        await OrderItem.create(
          {
            orderId: order.id,
            digitalModelId: model.id,
            sellerId: model.sellerId,
            priceCents: model.priceCents,
            commissionBps: paid ? env.platformCommissionBps : null,
            platformFeeCents: paid ? platformFeeCents : null,
            sellerEarningCents: paid
              ? model.priceCents - platformFeeCents
              : null,
            settledAt: paid ? closedAt : null,
            availableAt: paid
              ? new Date(closedAt.getTime() + env.payoutHoldDays * DAY_IN_MS)
              : null,
            payoutId: null,
            ...stamp(createdAt),
          },
          { transaction, silent: true },
        ),
      );
    }
  }

  return items;
};

const seedPayouts = async (
  users: DemoUsers,
  items: OrderItem[],
  transaction: Transaction,
) => {
  for (const demo of DEMO_PAYOUTS) {
    const seller = users[demo.seller];
    const pix = DEMO_SELLERS.find((item) => item.user === demo.seller)?.pix;

    if (!pix) {
      throw new Error(
        `"${demo.seller}" não tem chave Pix para receber repasse.`,
      );
    }

    const paidAt = daysAgo(demo.daysAgo, 11);
    const included = items.filter(
      (item) =>
        item.sellerId === seller.id &&
        item.payoutId === null &&
        item.availableAt !== null &&
        item.availableAt <= paidAt,
    );
    const amountCents = included.reduce(
      (sum, item) => sum + (item.sellerEarningCents ?? 0),
      0,
    );

    if (amountCents === 0) {
      throw new Error(`"${demo.seller}" não tinha saldo liberado nessa data.`);
    }

    const payout = await Payout.create(
      {
        sellerId: seller.id,
        amountCents,
        itemCount: included.length,
        pixKeyType: pix.type,
        pixKey: pix.key,
        note: demo.note,
        paidBy: users[demo.paidBy].id,
        paidAt,
        ...stamp(paidAt),
      },
      { transaction, silent: true },
    );

    for (const item of included) {
      await item.update({ payoutId: payout.id }, { transaction, silent: true });
    }
  }
};

const seedAddresses = async (users: DemoUsers, transaction: Transaction) => {
  const addresses: Partial<Record<DemoUserKey, Address>> = {};

  for (const demo of DEMO_ADDRESSES) {
    addresses[demo.user] = await Address.create(
      {
        userId: users[demo.user].id,
        label: demo.label,
        isDefault: true,
        ...demo.fields,
        ...stamp(daysAgo(80)),
      },
      { transaction, silent: true },
    );
  }

  return addresses;
};

const seedPrints = async (
  users: DemoUsers,
  models: DemoModels,
  addresses: Partial<Record<DemoUserKey, Address>>,
  transaction: Transaction,
) => {
  const printService = new PrintRequestService();
  const shippingService = new ShippingService();

  for (const demo of DEMO_PRINTS) {
    const { model, analysis } = models[demo.model];
    const address = addresses[demo.user];
    const fields = DEMO_ADDRESSES.find(
      (item) => item.user === demo.user,
    )?.fields;

    if (!address || !fields) {
      throw new Error(`"${demo.user}" precisa de um endereço para imprimir.`);
    }

    // Lê as tarifas criadas pela migration (fora da transação, já existem).
    const shipping = await shippingService.quote(fields.state);
    const scale = printService.applyScale(analysis, {
      scalePercent: demo.scalePercent,
    });
    const { estimatedPriceCents } = printService.calculateEstimatedPrice({
      material: demo.material,
      infillPercentage: demo.infillPercentage,
      layerHeightMm: demo.layerHeightMm,
      quantity: demo.quantity,
      volumeCm3: scale?.volumeCm3,
    });

    const stage = PRINT_TIMELINE.indexOf(demo.status);
    const reached = (status: PrintRequestStatus) =>
      stage >= PRINT_TIMELINE.indexOf(status);
    const createdAt = daysAgo(demo.daysAgo, 9);
    const dayAfter = (days: number) =>
      new Date(createdAt.getTime() + days * DAY_IN_MS);

    await PrintRequest.create(
      {
        userId: users[demo.user].id,
        digitalModelId: model.id,
        customFileKey: null,
        material: demo.material,
        color: demo.color,
        infillPercentage: demo.infillPercentage,
        layerHeightMm: demo.layerHeightMm,
        quantity: demo.quantity,
        notes: demo.notes ?? null,
        shippingAddress: formatAddressText(fields),
        shippingTo: fields,
        shippingCents: shipping.priceCents,
        shippingDays: shipping.deliveryDays,
        shippingRegion: shipping.region,
        addressId: address.id,
        analysis,
        scalePercent: scale?.scalePercent ?? 100,
        finalSizeMm: scale?.finalSizeMm ?? null,
        volumeCm3: scale?.volumeCm3 ?? null,
        trackingCode: reached("shipped") ? (demo.trackingCode ?? null) : null,
        estimatedPriceCents,
        // A operação arredonda a cotação para reais inteiros.
        quotedPriceCents: reached("quoted")
          ? Math.ceil(estimatedPriceCents / 100) * 100
          : null,
        operatorNote: reached("quoted") ? (demo.operatorNote ?? null) : null,
        stripeSessionId: null,
        stripePaymentIntentId: reached("paid")
          ? `pi_demo_${randomUUID().slice(0, 8)}`
          : null,
        paidAt: reached("paid") ? dayAfter(2) : null,
        refundedAt: null,
        status: demo.status,
        createdAt,
        updatedAt: dayAfter(stage),
      },
      { transaction, silent: true },
    );
  }
};

const seedCart = async (
  users: DemoUsers,
  models: DemoModels,
  transaction: Transaction,
) => {
  const cart = await Cart.create(
    { userId: users[DEMO_CART.user].id },
    { transaction },
  );

  for (const key of DEMO_CART.items) {
    await CartItem.create(
      { cartId: cart.id, digitalModelId: models[key].model.id },
      { transaction },
    );
  }
};

export const seedCommerce = async (
  users: DemoUsers,
  models: DemoModels,
  transaction: Transaction,
) => {
  const coupons = await seedCoupons(transaction);
  const items = await seedOrders(users, models, coupons, transaction);
  await seedPayouts(users, items, transaction);
  const addresses = await seedAddresses(users, transaction);
  await seedPrints(users, models, addresses, transaction);
  await seedCart(users, models, transaction);
};
