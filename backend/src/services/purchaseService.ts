import { Op, Transaction } from "sequelize";
import { AppError } from "../errors/AppError";
import { Category } from "../models/Category";
import { DigitalModel } from "../models/DigitalModel";
import { OrderItem } from "../models/OrdemItem";
import { Order } from "../models/Order";
import { User } from "../models/User";
import { storageProvider } from "../providers/StorageProvider/implementations/S3StorageProvider";
import path from "node:path";

export interface DownloadAuthorizationResult {
  digitalModelId: string;
  title: string;
  authorizedAt: Date;
  accessType: "buyer" | "seller";
  downloadUrl: string;
}

const buildDownloadFileName = (title: string, fileKey: string): string => {
  const base =
    title
      .normalize("NFKD")
      .replace(/[^\w\s.-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 80) || "modelo";

  return `${base}${path.extname(fileKey)}`;
};

export class PurchaseService {
  public async getLibrary(userId: string) {
    const orderItems = await OrderItem.findAll({
      include: [
        {
          model: Order,
          as: "order",
          where: {
            buyerId: userId,
            status: "paid",
          },
          required: true,
          attributes: ["id", "createdAt", "status"],
        },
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
      order: [["createdAt", "DESC"]],
    });

    return orderItems.map((item) => {
      const order = item.get("order") as Order;
      const model = item.get("digitalModel") as DigitalModel | undefined;
      const seller = model?.get("seller") as User | undefined;
      const categories = model?.get("categories") as Category[] | undefined;

      return {
        orderId: order.id,
        purchasedAt: order.createdAt,
        pricePaidCents: item.priceCents,
        digitalModel: {
          id: model?.id ?? item.digitalModelId,
          title: model?.title ?? "",
          thumbnailUrl: model?.thumbnailUrl ?? null,
          seller: {
            id: seller?.id ?? item.sellerId,
            name: seller?.name ?? "",
          },
          categories:
            categories?.map((cat) => ({
              id: cat.id,
              name: cat.name,
              slug: cat.slug,
            })) ?? [],
        },
      };
    });
  }

  public async getDownloadAuthorization(
    userId: string,
    digitalModelId: string,
  ): Promise<DownloadAuthorizationResult> {
    const model = await DigitalModel.findByPk(digitalModelId);

    if (!model) {
      throw new AppError("Modelo digital não encontrado.", 404);
    }

    if (model.sellerId === userId) {
      return {
        digitalModelId: model.id,
        title: model.title,
        authorizedAt: new Date(),
        accessType: "seller",
        downloadUrl: await storageProvider.getDownloadUrl(model.fileKey),
      };
    }

    const purchaseItem = await OrderItem.findOne({
      where: {
        digitalModelId: model.id,
      },
      include: [
        {
          model: Order,
          as: "order",
          where: {
            buyerId: userId,
            status: "paid",
          },
          required: true,
        },
      ],
    });

    if (!purchaseItem) {
      throw new AppError(
        "Você não possui autorização para baixar este arquivo. É necessário adquirir o modelo.",
        403,
      );
    }

    return {
      digitalModelId: model.id,
      title: model.title,
      authorizedAt: new Date(),
      accessType: "buyer",
      downloadUrl: await storageProvider.getDownloadUrl(
        model.fileKey,
        900,
        buildDownloadFileName(model.title, model.fileKey),
      ),
    };
  }

  public async getOwnedModelIds(
    userId: string,
    digitalModelIds: string[],
    transaction?: Transaction,
  ): Promise<Set<string>> {
    if (digitalModelIds.length === 0) {
      return new Set();
    }

    const items = await OrderItem.findAll({
      attributes: ["digitalModelId"],
      where: { digitalModelId: { [Op.in]: digitalModelIds } },
      include: [
        {
          model: Order,
          as: "order",
          attributes: [],
          where: { buyerId: userId, status: "paid" },
          required: true,
        },
      ],
      transaction,
    });

    return new Set(items.map((item) => item.digitalModelId));
  }
}
