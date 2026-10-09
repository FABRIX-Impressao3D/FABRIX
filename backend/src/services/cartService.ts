import { UniqueConstraintError } from "sequelize";
import { AppError } from "../errors/AppError";
import { Cart } from "../models/Cart";
import { CartItem } from "../models/CartItem";
import { Category } from "../models/Category";
import { DigitalModel } from "../models/DigitalModel";
import { User } from "../models/User";
import { BaseService } from "./baseService";
import { PurchaseService } from "./purchaseService";

export interface CartResponseData {
  id: string;
  userId: string;
  itemCount: number;
  totalPriceCents: number;
  items: Array<{
    id: string;
    digitalModel: {
      id: string;
      title: string;
      priceCents: number;
      thumbnailUrl: string | null;
      seller: {
        id: string;
        name: string;
      };
      categories: Array<{
        id: string;
        name: string;
        slug: string;
      }>;
    };
    createdAt: Date;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

export class CartService extends BaseService<Cart> {
  constructor() {
    super(Cart);
  }

  public async getOrCreateCart(userId: string): Promise<Cart> {
    const [cart] = await this.model.findOrCreate({
      where: { userId },
      defaults: { userId },
    });

    return cart;
  }

  public async getCart(userId: string): Promise<CartResponseData> {
    const cart = await this.getOrCreateCart(userId);

    const items = await CartItem.findAll({
      where: { cartId: cart.id },
      include: [
        {
          model: DigitalModel,
          as: "digitalModel",
          include: [
            {
              model: User,
              as: "seller",
              attributes: ["id", "name"],
            },
            {
              model: Category,
              as: "categories",
              attributes: ["id", "name", "slug"],
              through: {
                attributes: [],
              },
            },
          ],
        },
      ],
      order: [["createdAt", "ASC"]],
    });

    return this.formatCartResponse(cart, items);
  }

  public async addItem(
    userId: string,
    digitalModelId: string,
  ): Promise<CartResponseData> {
    const model = await DigitalModel.findByPk(digitalModelId, {
      include: [
        {
          model: User,
          as: "seller",
          attributes: ["id", "name", "sellerAuthorized"],
        },
      ],
    });

    if (!model) {
      throw new AppError("Modelo digital não encontrado.", 404);
    }

    if (model.status !== "published") {
      throw new AppError("Este modelo não está disponível para compra.", 400);
    }

    const seller = model.get("seller") as User | undefined;
    if (!seller || !seller.sellerAuthorized) {
      throw new AppError("O vendedor deste modelo não está autorizado.", 400);
    }

    if (model.sellerId === userId) {
      throw new AppError(
        "Você não pode adicionar o próprio modelo ao carrinho.",
        400,
      );
    }

    const ownedIds = await new PurchaseService().getOwnedModelIds(userId, [
      model.id,
    ]);

    if (ownedIds.has(model.id)) {
      throw new AppError("Você já possui este modelo.", 409);
    }

    const cart = await this.getOrCreateCart(userId);

    const existingItem = await CartItem.findOne({
      where: {
        cartId: cart.id,
        digitalModelId: model.id,
      },
    });

    if (existingItem) {
      throw new AppError("Este modelo já está no seu carrinho.", 400);
    }

    try {
      await CartItem.create({
        cartId: cart.id,
        digitalModelId: model.id,
      });
    } catch (error) {
      // Dois cliques simultâneos: o índice único barra o segundo.
      if (error instanceof UniqueConstraintError) {
        throw new AppError("Este modelo já está no seu carrinho.", 400);
      }

      throw error;
    }

    return this.getCart(userId);
  }

  public async removeItem(
    userId: string,
    itemId: string,
  ): Promise<CartResponseData> {
    const cart = await this.model.findOne({ where: { userId } });

    if (!cart) {
      throw new AppError("Carrinho não encontrado.", 404);
    }

    const item = await CartItem.findOne({
      where: {
        id: itemId,
        cartId: cart.id,
      },
    });

    if (!item) {
      throw new AppError("Item não encontrado no carrinho.", 404);
    }

    await item.destroy();

    return this.getCart(userId);
  }

  public async clearCart(userId: string): Promise<CartResponseData> {
    const cart = await this.getOrCreateCart(userId);

    await CartItem.destroy({
      where: {
        cartId: cart.id,
      },
    });

    return this.getCart(userId);
  }

  private formatCartResponse(cart: Cart, items: CartItem[]): CartResponseData {
    let totalPriceCents = 0;

    const formattedItems = items.map((item) => {
      const digitalModel = item.get("digitalModel") as DigitalModel | undefined;

      const seller = digitalModel?.get("seller") as User | undefined;
      const categories = digitalModel?.get("categories") as
        | Category[]
        | undefined;

      const price = digitalModel?.priceCents ?? 0;
      totalPriceCents += price;

      return {
        id: item.id,
        digitalModel: {
          id: digitalModel?.id ?? "",
          title: digitalModel?.title ?? "",
          priceCents: price,
          thumbnailUrl: digitalModel?.thumbnailUrl ?? null,
          seller: {
            id: seller?.id ?? "",
            name: seller?.name ?? "",
          },
          categories:
            categories?.map((cat) => ({
              id: cat.id,
              name: cat.name,
              slug: cat.slug,
            })) ?? [],
        },
        createdAt: item.createdAt,
      };
    });

    return {
      id: cart.id,
      userId: cart.userId,
      itemCount: formattedItems.length,
      totalPriceCents,
      items: formattedItems,
      createdAt: cart.createdAt,
      updatedAt: cart.updatedAt,
    };
  }
}
