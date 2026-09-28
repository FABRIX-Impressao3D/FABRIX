import { sequelize } from "../config/database";
import { AppError } from "../errors/AppError";
import { Cart } from "../models/Cart";
import { CartItem } from "../models/CartItem";
import { DigitalModel } from "../models/DigitalModel";
import { OrderItem } from "../models/OrdemItem";
import { Order } from "../models/Order";
import { User } from "../models/User";
import { BaseService } from "./baseService";

export class OrderService extends BaseService<Order> {
  constructor() {
    super(Order);
  }

  public async createFromCart(buyerId: string): Promise<Order> {
    const cart = await Cart.findOne({
      where: { userId: buyerId },
      include: [
        {
          model: CartItem,
          as: "items",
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
        },
      ],
    });

    const cartItems = (cart?.get("items") as CartItem[] | undefined) ?? [];

    if (!cart || cartItems.length === 0) {
      throw new AppError("O carrinho está vazio.", 400);
    }

    return sequelize.transaction(async (transaction) => {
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

        totalPriceCents += model.priceCents;

        orderItemsToCreate.push({
          digitalModelId: model.id,
          sellerId: model.sellerId,
          priceCents: model.priceCents,
        });
      }

      const order = await this.model.create(
        {
          buyerId,
          totalPriceCents,
          status: "pending_payment",
        },
        { transaction },
      );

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
  }

  public async getMine(buyerId: string): Promise<Order[]> {
    return this.model.findAll({
      where: { buyerId },
      include: [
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
