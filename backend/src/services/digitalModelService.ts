import { AppError } from "../errors/AppError";
import { DigitalModel, DigitalModelStatus } from "../models/DigitalModel";
import { User } from "../models/User";
import { Category } from "../models/Category";
import { DigitalModelCategory } from "../models/DigitalModelCategory";
import { BaseService } from "./baseService";

interface CreateDigitalModelData {
  sellerId: string;
  title: string;
  description: string;
  priceCents: number;
  fileKey: string;
  thumbnailUrl?: string | null;
  categoryIds?: string[];
}

export interface UpdateDigitalModelData {
  title?: string;
  description?: string;
  priceCents?: number;
  fileKey?: string;
  thumbnailUrl?: string | null;
  status?: DigitalModelStatus;
  categoryIds?: string[];
}

export class DigitalModelService extends BaseService<DigitalModel> {
  constructor() {
    super(DigitalModel);
  }

  private async validateCategories(categoryIds: string[]): Promise<void> {
    const uniqueCategoryIds = [...new Set(categoryIds)];

    const count = await Category.count({
      where: {
        id: uniqueCategoryIds,
      },
    });

    if (count !== uniqueCategoryIds.length) {
      throw new AppError("Uma ou mais categorias não existem.", 400);
    }
  }

  public async create(data: CreateDigitalModelData) {
    const model = await this.model.create({
      sellerId: data.sellerId,
      title: data.title,
      description: data.description,
      priceCents: data.priceCents,
      fileKey: data.fileKey,
      thumbnailUrl: data.thumbnailUrl ?? null,
      status: "draft",
    });

    if (data.categoryIds?.length) {
      const categoryIds = [...new Set(data.categoryIds)];

      await this.validateCategories(categoryIds);

      await DigitalModelCategory.bulkCreate(
        categoryIds.map((categoryId) => ({
          digitalModelId: model.id,
          categoryId,
        })),
      );
    }

    await model.reload({
      include: [
        {
          model: Category,
          as: "categories",
          attributes: ["id", "name", "slug"],
          through: {
            attributes: [],
          },
        },
      ],
    });

    return model;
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
        {
          model: Category,
          as: "categories",
          attributes: ["id", "name", "slug"],
          through: {
            attributes: [],
          },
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
        {
          model: Category,
          as: "categories",
          attributes: ["id", "name", "slug"],
          through: {
            attributes: [],
          },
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
      include: [
        {
          model: Category,
          as: "categories",
          attributes: ["id", "name", "slug"],
          through: {
            attributes: [],
          },
        },
      ],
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

    const { categoryIds, ...modelData } = data;

    await model.update(modelData);

    if (categoryIds !== undefined) {
      const uniqueCategoryIds = [...new Set(categoryIds)];

      await this.validateCategories(uniqueCategoryIds);

      await DigitalModelCategory.destroy({
        where: {
          digitalModelId: model.id,
        },
      });

      if (uniqueCategoryIds.length > 0) {
        await DigitalModelCategory.bulkCreate(
          uniqueCategoryIds.map((categoryId) => ({
            digitalModelId: model.id,
            categoryId,
          })),
        );
      }
    }

    await model.reload({
      include: [
        {
          model: Category,
          as: "categories",
          attributes: ["id", "name", "slug"],
          through: {
            attributes: [],
          },
        },
      ],
    });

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
