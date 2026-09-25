import { AppError } from "../errors/AppError";
import { DigitalModel, DigitalModelStatus } from "../models/DigitalModel";
import { User } from "../models/User";
import { BaseService } from "./baseService";

interface CreateDigitalModelData {
  sellerId: string;
  title: string;
  description: string;
  priceCents: number;
  fileKey: string;
  thumbnailUrl?: string | null;
}

export interface UpdateDigitalModelData {
  title?: string;
  description?: string;
  priceCents?: number;
  fileKey?: string;
  thumbnailUrl?: string | null;
  status?: DigitalModelStatus;
}

export class DigitalModelService extends BaseService<DigitalModel> {
  constructor() {
    super(DigitalModel);
  }

  public async create(data: CreateDigitalModelData) {
    return this.model.create({
      sellerId: data.sellerId,
      title: data.title,
      description: data.description,
      priceCents: data.priceCents,
      fileKey: data.fileKey,
      thumbnailUrl: data.thumbnailUrl ?? null,
      status: "draft",
    });
  }

  public async getPublished(): Promise<DigitalModel[]> {
    return this.model.findAll({
      where: {
        status: "published",
      },
      include: [
        {
          model: User,
          as: "seller",
          attributes: ["id", "name"],
          where: {
            sellerAuthorized: true,
          },
          required: true,
        },
      ],
      order: [["createdAt", "DESC"]],
    });
  }

  public async getPublishedById(id: string): Promise<DigitalModel> {
    const model = await this.model.findOne({
      where: {
        id,
        status: "published",
      },
      include: [
        {
          model: User,
          as: "seller",
          attributes: ["id", "name"],
          where: {
            sellerAuthorized: true,
          },
          required: true,
        },
      ],
    });

    if (!model) {
      throw new AppError("Modelo digital não encontrado.", 404);
    }

    return model;
  }

  public async getMine(sellerId: string): Promise<DigitalModel[]> {
    return this.model.findAll({
      where: {
        sellerId,
      },
      order: [["createdAt", "DESC"]],
    });
  }

  public async update(
    id: string,
    sellerId: string,
    data: UpdateDigitalModelData,
  ): Promise<DigitalModel> {
    const model = await this.model.findByPk(id);

    if (!model) {
      throw new AppError("Modelo digital não encontrado.", 404);
    }

    if (model.sellerId !== sellerId) {
      throw new AppError("Você não pode alterar este modelo.", 403);
    }

    await model.update(data);

    return model;
  }

  public async archive(id: string, sellerId: string): Promise<DigitalModel> {
    const model = await this.model.findByPk(id);

    if (!model) {
      throw new AppError("Modelo digital não encontrado.", 404);
    }

    if (model.sellerId !== sellerId) {
      throw new AppError("Você não pode alterar este modelo.", 403);
    }

    await model.update({
      status: "archived",
    });

    return model;
  }
}
