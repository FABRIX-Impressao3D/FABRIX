import Stripe from "stripe";
import { Transaction } from "sequelize";
import { sequelize } from "../config/database";
import { env } from "../config/env";
import { stripe } from "../config/stripe";
import { AppError } from "../errors/AppError";
import { DigitalModel } from "../models/DigitalModel";
import { Order } from "../models/Order";
import { OrderItem } from "../models/OrdemItem";
import { Payment, PaymentMethod } from "../models/Payment";
import { User } from "../models/User";
import { BaseService } from "./baseService";
import { OrderService } from "./orderService";
import { EarningsService } from "./earningsService";

// O Stripe exige no mínimo 30 minutos de validade para a sessão.
const CHECKOUT_SESSION_TTL_SECONDS = 31 * 60;
const MIN_CHARGE_CENTS = 50;

export interface CheckoutSessionResult {
  paid: boolean;
  url: string | null;
  expiresAt: Date | null;
}

interface PaidData {
  amountCents: number;
  method: PaymentMethod | null;
  transactionId: string | null;
  stripeSessionId: string | null;
}

const toPaymentMethod = (type?: string): PaymentMethod | null => {
  switch (type) {
    case "card":
      return "credit_card";
    case "pix":
      return "pix";
    case "boleto":
      return "boleto";
    default:
      return null;
  }
};

const logEvent = (
  level: "info" | "warn" | "error",
  event: string,
  details: Record<string, unknown>,
) => {
  const line = JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    event,
    ...details,
  });

  if (level === "info") {
    console.log(line);
  } else {
    console.error(line);
  }
};

export class PaymentService extends BaseService<Payment> {
  constructor() {
    super(Payment);
  }

  public async createCheckoutSession(
    buyerId: string,
    orderId: string,
  ): Promise<CheckoutSessionResult> {
    // O pedido fica travado durante toda a operação: duas chamadas
    // simultâneas não criam duas sessões de pagamento.
    return sequelize.transaction(async (transaction) => {
      const order = await Order.findByPk(orderId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!order) {
        throw new AppError("Pedido não encontrado.", 404);
      }

      if (order.buyerId !== buyerId) {
        throw new AppError(
          "Você não tem permissão para realizar o pagamento deste pedido.",
          403,
        );
      }

      if (order.status === "canceled") {
        throw new AppError("Este pedido está cancelado.", 400);
      }

      if (order.status === "paid") {
        throw new AppError("Este pedido já foi pago.", 409);
      }

      await new OrderService().assertItemsAvailable(order.id, transaction);

      const payment = await this.model.findOne({
        where: { orderId: order.id },
        transaction,
      });

      // Pedido gratuito: não há o que cobrar, libera direto.
      if (order.totalPriceCents === 0) {
        await this.markPaid(
          order,
          payment,
          {
            amountCents: 0,
            method: null,
            transactionId: null,
            stripeSessionId: null,
          },
          transaction,
        );

        return { paid: true, url: null, expiresAt: null };
      }

      if (order.totalPriceCents < MIN_CHARGE_CENTS) {
        throw new AppError("O valor mínimo para pagamento é R$ 0,50.", 400);
      }

      // Já existe uma sessão aberta para este pedido: reaproveita.
      if (payment?.stripeSessionId && payment.status === "pending") {
        const existing = await stripe.checkout.sessions.retrieve(
          payment.stripeSessionId,
        );

        if (existing.status === "open" && existing.url) {
          return {
            paid: false,
            url: existing.url,
            expiresAt: new Date(existing.expires_at * 1000),
          };
        }

        if (existing.status === "complete") {
          throw new AppError(
            "Seu pagamento está sendo processado. Aguarde a confirmação.",
            409,
          );
        }
      }

      const items = await OrderItem.findAll({
        where: { orderId: order.id },
        include: [
          { model: DigitalModel, as: "digitalModel", attributes: ["title"] },
        ],
        transaction,
      });

      const buyer = await User.findByPk(buyerId, {
        attributes: ["email"],
        transaction,
      });

      // Desconto do cupom: o Stripe recebe um cupom de uso único com o valor
      // exato e os itens seguem com o preço cheio, então
      // amount_total = soma dos itens - desconto = order.totalPriceCents.
      const discountCoupon =
        order.discountCents > 0
          ? await stripe.coupons.create({
              amount_off: order.discountCents,
              currency: "brl",
              duration: "once",
              max_redemptions: 1,
              name: "Cupom de desconto",
              metadata: { orderId: order.id },
            })
          : null;

      const allowCardInstallments =
        env.stripe.installmentsEnabled &&
        (env.stripe.paymentMethods as string[]).includes("card");

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        locale: "pt-BR",
        ...(discountCoupon && { discounts: [{ coupon: discountCoupon.id }] }),
        ...(allowCardInstallments && {
          payment_method_options: { card: { installments: { enabled: true } } },
        }),
        allowed_payment_method_types: env.stripe
          .paymentMethods as Stripe.Checkout.SessionCreateParams.AllowedPaymentMethodType[],
        // Preço do pedido (congelado no checkout), nunca o do cliente.
        line_items: items.map((item) => {
          const model = item.get("digitalModel") as DigitalModel | undefined;

          return {
            quantity: 1,
            price_data: {
              currency: "brl",
              unit_amount: item.priceCents,
              product_data: { name: model?.title ?? "Modelo digital" },
            },
          };
        }),
        client_reference_id: order.id,
        metadata: { orderId: order.id },
        customer_email: buyer?.email,
        expires_at:
          Math.floor(Date.now() / 1000) + CHECKOUT_SESSION_TTL_SECONDS,
        success_url: `${env.frontendUrl}/pedidos/${order.id}/sucesso?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${env.frontendUrl}/pedidos/${order.id}`,
      });

      const values = {
        amountCents: order.totalPriceCents,
        method: null,
        status: "pending" as const,
        transactionId: null,
        stripeSessionId: session.id,
        paidAt: null,
      };

      if (payment) {
        await payment.update(values, { transaction });
      } else {
        await this.model.create(
          { orderId: order.id, ...values },
          { transaction },
        );
      }

      return {
        paid: false,
        url: session.url,
        expiresAt: new Date(session.expires_at * 1000),
      };
    });
  }

  // Chamado pelo webhook (checkout.session.completed e
  // checkout.session.async_payment_succeeded). Seguro para rodar várias vezes.
  public async confirmCheckoutSession(sessionId: string): Promise<void> {
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["payment_intent.payment_method"],
    });

    // Boleto/Pix: a sessão termina antes do dinheiro entrar. Aguarda o
    // evento async_payment_succeeded.
    if (session.payment_status === "unpaid") {
      return;
    }

    const orderId = session.client_reference_id;

    if (!orderId) {
      logEvent("error", "checkout_session_without_order", { sessionId });
      return;
    }

    const paymentIntent =
      typeof session.payment_intent === "object"
        ? session.payment_intent
        : null;
    const intentId = paymentIntent?.id ?? null;
    const paymentMethod =
      paymentIntent && typeof paymentIntent.payment_method === "object"
        ? paymentIntent.payment_method
        : null;
    const method = toPaymentMethod(paymentMethod?.type);

    const refundIntentId = await sequelize.transaction(async (transaction) => {
      const order = await Order.findByPk(orderId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!order) {
        logEvent("error", "checkout_order_not_found", { sessionId, orderId });
        return null;
      }

      const payment = await this.model.findOne({
        where: { orderId },
        transaction,
      });

      if (order.status === "paid") {
        // Evento repetido do mesmo pagamento: nada a fazer.
        // Outro pagamento para um pedido já pago: estorna.
        return intentId && payment?.transactionId !== intentId
          ? intentId
          : null;
      }

      if (order.status === "canceled") {
        if (payment?.stripeSessionId === session.id) {
          await payment.update({ status: "failed" }, { transaction });
        }

        return intentId;
      }

      if ((session.amount_total ?? 0) !== order.totalPriceCents) {
        logEvent("error", "checkout_amount_mismatch", {
          sessionId,
          orderId,
          expected: order.totalPriceCents,
          received: session.amount_total,
        });
        return null;
      }

      await this.markPaid(
        order,
        payment,
        {
          amountCents: order.totalPriceCents,
          method,
          transactionId: intentId,
          stripeSessionId: session.id,
        },
        transaction,
      );

      logEvent("info", "order_paid", { orderId, sessionId, method });
      return null;
    });

    if (refundIntentId) {
      await this.refund(refundIntentId, orderId);
    }
  }

  // checkout.session.expired e checkout.session.async_payment_failed.
  // O pedido continua pendente: o comprador pode gerar uma nova sessão.
  public async markSessionFailed(sessionId: string): Promise<void> {
    await this.model.update(
      { status: "failed" },
      { where: { stripeSessionId: sessionId, status: "pending" } },
    );
  }

  public async getPaymentByOrderId(
    buyerId: string,
    orderId: string,
  ): Promise<Payment> {
    const order = await Order.findByPk(orderId);

    if (!order) {
      throw new AppError("Pedido não encontrado.", 404);
    }

    if (order.buyerId !== buyerId) {
      throw new AppError(
        "Você não tem permissão para visualizar o pagamento deste pedido.",
        403,
      );
    }

    const payment = await this.model.findOne({
      where: { orderId },
      include: [{ model: Order, as: "order" }],
    });

    if (!payment) {
      throw new AppError("Nenhum pagamento registrado para este pedido.", 404);
    }

    return payment;
  }

  private async markPaid(
    order: Order,
    payment: Payment | null,
    data: PaidData,
    transaction: Transaction,
  ): Promise<void> {
    const values = { ...data, status: "paid" as const, paidAt: new Date() };

    if (payment) {
      await payment.update(values, { transaction });
    } else {
      await this.model.create(
        { orderId: order.id, ...values },
        { transaction },
      );
    }

    await order.update({ status: "paid" }, { transaction });
    await new EarningsService().settleOrder(order.id, transaction);
  }

  private async refund(
    paymentIntentId: string,
    orderId: string,
  ): Promise<void> {
    try {
      await stripe.refunds.create(
        { payment_intent: paymentIntentId },
        { idempotencyKey: `refund-${paymentIntentId}` },
      );

      logEvent("warn", "payment_refunded", { orderId, paymentIntentId });
    } catch (error) {
      // Ex.: boleto não pode ser estornado pelo Stripe. Precisa de ação manual.
      logEvent("error", "payment_refund_failed", {
        orderId,
        paymentIntentId,
        error: error instanceof Error ? error.message : error,
      });
    }
  }
}
