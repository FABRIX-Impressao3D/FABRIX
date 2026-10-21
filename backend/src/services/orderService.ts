import { Op, Transaction } from "sequelize";
import { sequelize } from "../config/database";
import { AppError } from "../errors/AppError";
import { Cart } from "../models/Cart";
import { CartItem } from "../models/CartItem";
import { DigitalModel } from "../models/DigitalModel";
import { OrderItem } from "../models/OrdemItem";
import { Order } from "../models/Order";
import { User } from "../models/User";
import { BaseService } from "./baseService";
import { PurchaseService } from "./purchaseService";
import { expireCheckoutSessionsForOrders } from "./checkoutSessionCleanup";
import { Coupon } from "../models/Coupon";
import { CouponRedemption } from "../models/CouponRedemption";
import { CouponService } from "./couponService";

export class OrderService extends BaseService<Order> {
  constructor() {
    super(Order);
  }

  public async createFromCart(
    buyerId: string,
    couponCode?: string,
  ): Promise<Order> {
    let replacedOrderIds: string[] = [];

    const createdOrder = await sequelize.transaction(async (transaction) => {
      // Trava a linha do carrinho: checkouts simultâneos do mesmo usuário
      // ficam em fila e o segundo encontra o carrinho já esvaziado.
      const cart = await Cart.findOne({
        where: { userId: buyerId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!cart) {
        throw new AppError("O carrinho está vazio.", 400);
      }

      const cartItems = await CartItem.findAll({
        where: { cartId: cart.id },
        include: [
          {
            model: DigitalModel,
            as: "digitalModel",
            include: [
              {
                model: User,
                as: "seller",
                attributes: ["id", "name", "sellerAuthorized"],
              },
            ],
          },
        ],
        transaction,
      });

      if (cartItems.length === 0) {
        throw new AppError("O carrinho está vazio.", 400);
      }

      const ownedIds = await new PurchaseService().getOwnedModelIds(
        buyerId,
        cartItems.map((item) => item.digitalModelId),
        transaction,
      );

      let totalPriceCents = 0;
      const orderItemsToCreate: Array<{
        digitalModelId: string;
        sellerId: string;
        priceCents: number;
      }> = [];

      for (const item of cartItems) {
        const model = item.get("digitalModel") as DigitalModel | undefined;

        if (!model) {
          throw new AppError(
            "Um dos modelos no carrinho não foi encontrado.",
            404,
          );
        }

        if (model.status !== "published") {
          throw new AppError(
            `O modelo "${model.title}" não está mais disponível para compra.`,
            400,
          );
        }

        const seller = model.get("seller") as User | undefined;
        if (!seller || !seller.sellerAuthorized) {
          throw new AppError(
            `O vendedor do modelo "${model.title}" não está autorizado.`,
            400,
          );
        }

        if (model.sellerId === buyerId) {
          throw new AppError(
            `Você não pode comprar seu próprio modelo ("${model.title}")`,
            400,
          );
        }

        if (ownedIds.has(model.id)) {
          throw new AppError(`Você já possui o modelo "${model.title}".`, 409);
        }

        totalPriceCents += model.priceCents;

        orderItemsToCreate.push({
          digitalModelId: model.id,
          sellerId: model.sellerId,
          priceCents: model.priceCents,
        });
      }

      // Só um pedido pendente por comprador: cancela o anterior antes de criar.
      // Só um pedido pendente por comprador: cancela o anterior antes de criar.
      const previousPending = await this.model.findAll({
        where: { buyerId, status: "pending_payment" },
        attributes: ["id"],
        transaction,
      });
      replacedOrderIds = previousPending.map((previous) => previous.id);

      await this.model.update(
        { status: "canceled" },
        { where: { buyerId, status: "pending_payment" }, transaction },
      );

      // O cupom é validado aqui, depois de cancelar o pedido pendente anterior
      // (que devolve o uso dele) e com a linha do cupom travada.
      const application = couponCode
        ? await new CouponService().apply(buyerId, couponCode, totalPriceCents, {
            transaction,
            lock: true,
          })
        : null;

      const discountCents = application?.discountCents ?? 0;

      const order = await this.model.create(
        {
          buyerId,
          subtotalCents: totalPriceCents,
          discountCents,
          couponId: application?.coupon.id ?? null,
          // Valor cobrado. Os itens e os ganhos dos vendedores seguem no
          // preço cheio: o desconto sai da margem da plataforma.
          totalPriceCents: totalPriceCents - discountCents,
          status: "pending_payment",
        },
        { transaction },
      );

      if (application) {
        await CouponRedemption.create(
          {
            couponId: application.coupon.id,
            userId: buyerId,
            orderId: order.id,
            discountCents,
          },
          { transaction },
        );
      }

      await OrderItem.bulkCreate(
        orderItemsToCreate.map((item) => ({
          orderId: order.id,
          digitalModelId: item.digitalModelId,
          sellerId: item.sellerId,
          priceCents: item.priceCents,
        })),
        { transaction },
      );

      await CartItem.destroy({
        where: { cartId: cart.id },
        transaction,
      });

      await order.reload({
        include: [
          { model: Coupon, as: "coupon", attributes: ["code"], required: false },
          {
            model: OrderItem,
            as: "items",
            include: [
              {
                model: DigitalModel,
                as: "digitalModel",
                attributes: ["id", "title", "thumbnailUrl"],
              },
              {
                model: User,
                as: "seller",
                attributes: ["id", "name"],
              },
            ],
          },
        ],
        transaction,
      });

      return order;
    });

    await expireCheckoutSessionsForOrders(replacedOrderIds);

    return createdOrder;
  }

  public async cancel(id: string, buyerId: string): Promise<void> {
    await sequelize.transaction(async (transaction) => {
      await expireCheckoutSessionsForOrders([id]);
      const order = await this.model.findByPk(id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!order) {
        throw new AppError("Pedido não encontrado.", 404);
      }

      if (order.buyerId !== buyerId) {
        throw new AppError(
          "Você não tem permissão para cancelar este pedido.",
          403,
        );
      }

      if (order.status === "paid") {
        throw new AppError("Pedidos já pagos não podem ser cancelados.", 400);
      }

      if (order.status === "pending_payment") {
        await order.update({ status: "canceled" }, { transaction });
      }
    });
  }

  public async expirePendingOrders(ttlMinutes: number): Promise<number> {
    const limit = new Date(Date.now() - ttlMinutes * 60 * 1000);

    // Atômico: se um pagamento estiver confirmando o pedido neste instante,
    // o UPDATE espera o lock e já enxerga o status "paid", então não cancela.
    const [affectedCount] = await this.model.update(
      { status: "canceled" },
      {
        where: {
          status: "pending_payment",
          createdAt: { [Op.lt]: limit },
        },
      },
    );

    return affectedCount;
  }

  public async assertItemsAvailable(
    orderId: string,
    transaction: Transaction,
  ): Promise<void> {
    const items = await OrderItem.findAll({
      where: { orderId },
      include: [
        {
          model: DigitalModel,
          as: "digitalModel",
          include: [
            {
              model: User,
              as: "seller",
              attributes: ["id", "sellerAuthorized"],
            },
          ],
        },
      ],
      transaction,
    });

    for (const item of items) {
      const model = item.get("digitalModel") as DigitalModel | undefined;
      const seller = model?.get("seller") as User | undefined;

      if (!model || model.status !== "published" || !seller?.sellerAuthorized) {
        throw new AppError(
          `O modelo "${model?.title ?? "removido"}" não está mais disponível. Faça um novo pedido.`,
          409,
        );
      }
    }
  }

  public async getMine(buyerId: string): Promise<Order[]> {
    return this.model.findAll({
      where: { buyerId },
      include: [
        { model: Coupon, as: "coupon", attributes: ["code"], required: false },
        {
          model: OrderItem,
          as: "items",
          include: [
            {
              model: DigitalModel,
              as: "digitalModel",
              attributes: ["id", "title", "thumbnailUrl"],
            },
            {
              model: User,
              as: "seller",
              attributes: ["id", "name"],
            },
          ],
        },
      ],
      order: [["createdAt", "DESC"]],
    });
  }

  public async getByIdAndBuyer(id: string, buyerId: string): Promise<Order> {
    const order = await this.model.findByPk(id, {
      include: [
        { model: Coupon, as: "coupon", attributes: ["code"], required: false },
        {
          model: OrderItem,
          as: "items",
          include: [
            {
              model: DigitalModel,
              as: "digitalModel",
              attributes: ["id", "title", "thumbnailUrl"],
            },
            {
              model: User,
              as: "seller",
              attributes: ["id", "name"],
            },
          ],
        },
      ],
    });

    if (!order) {
      throw new AppError("Pedido não encontrado.", 404);
    }

    if (order.buyerId !== buyerId) {
      throw new AppError(
        "Você não tem permissão para visualizar este pedido.",
        403,
      );
    }

    return order;
  }
}
