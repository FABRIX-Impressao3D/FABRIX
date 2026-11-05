import { AppError } from "../errors/AppError";
import { DigitalModel, DigitalModelStatus } from "../models/DigitalModel";
import { User } from "../models/User";
import { Category } from "../models/Category";
import { DigitalModelCategory } from "../models/DigitalModelCategory";
import { BaseService } from "./baseService";
import { sequelize } from "../config/database";
import { Op, Order, Transaction } from "sequelize";
import { UploadService } from "./uploadService";
import { storageProvider } from "../providers/StorageProvider/implementations/S3StorageProvider";
import { Upload } from "../models/Upload";
import { env } from "../config/env";

// Formatos que o visualizador do frontend sabe abrir (.zip fica de fora).
const PREVIEW_FORMATS = ["stl", "obj", "3mf"] as const;
type PreviewFormat = (typeof PREVIEW_FORMATS)[number];

export interface ModelPreview {
  format: PreviewFormat;
  sizeBytes: number;
  url: string;
}

const isPreviewFormat = (value: string | undefined): value is PreviewFormat =>
  PREVIEW_FORMATS.includes(value as PreviewFormat);

interface CreateDigitalModelData {
  sellerId: string;
  title: string;
  description: string;
  priceCents: number;
  fileKey: string;
  thumbnailKey?: string | null;
  categoryIds?: string[];
}

export interface UpdateDigitalModelData {
  title?: string;
  description?: string;
  priceCents?: number;
  fileKey?: string;
  thumbnailKey?: string | null;
  status?: DigitalModelStatus;
  categoryIds?: string[];
}

export interface CatalogQuery {
  search?: string;
  categories?: string[];
  sellerId?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: "price_asc" | "price_desc" | "newest" | "oldest" | "popular";
  page?: number;
  limit?: number;
  followedBy?: string;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

// Transições que o próprio vendedor pode fazer. Publicar, rejeitar, suspender
// e restaurar são exclusivos da moderação (ModerationService).
const SELLER_STATUS_TRANSITIONS: Record<
  DigitalModelStatus,
  DigitalModelStatus[]
> = {
  draft: ["pending_review", "archived"],
  pending_review: ["draft"],
  rejected: ["draft", "pending_review", "archived"],
  published: ["archived"],
  suspended: ["archived"],
  archived: ["draft"],
};

export class DigitalModelService extends BaseService<DigitalModel> {
  private readonly uploadService = new UploadService();
  constructor() {
    super(DigitalModel);
  }

  private async validateCategories(
    categoryIds: string[],
    transaction?: Transaction,
  ): Promise<void> {
    const uniqueCategoryIds = [...new Set(categoryIds)];

    const count = await Category.count({
      where: {
        id: uniqueCategoryIds,
      },
      transaction,
    });

    if (count !== uniqueCategoryIds.length) {
      throw new AppError("Uma ou mais categorias não existem.", 400);
    }
  }

  private async assertFileKeyUsable(
    sellerId: string,
    fileKey: string,
    ignoreModelId: string | undefined,
    transaction: Transaction,
  ): Promise<void> {
    await this.uploadService.assertOwned(
      sellerId,
      fileKey,
      "model",
      transaction,
    );

    const inUse = await this.model.count({
      where: {
        fileKey,
        ...(ignoreModelId ? { id: { [Op.ne]: ignoreModelId } } : {}),
      },
      transaction,
    });

    if (inUse > 0) {
      throw new AppError("Este arquivo já está em uso por outro modelo.", 409);
    }
  }

  private async resolveThumbnailUrl(
    sellerId: string,
    thumbnailKey: string | null | undefined,
    transaction: Transaction,
  ): Promise<string | null> {
    if (!thumbnailKey) {
      return null;
    }

    await this.uploadService.assertOwned(
      sellerId,
      thumbnailKey,
      "thumbnail",
      transaction,
    );

    return storageProvider.getPublicUrl(thumbnailKey);
  }

  public async create(data: CreateDigitalModelData) {
    return sequelize.transaction(async (transaction) => {
      if (data.categoryIds?.length) {
        const categoryIds = [...new Set(data.categoryIds)];

        await this.validateCategories(categoryIds, transaction);
      }

      await this.assertFileKeyUsable(
        data.sellerId,
        data.fileKey,
        undefined,
        transaction,
      );
      const thumbnailUrl = await this.resolveThumbnailUrl(
        data.sellerId,
        data.thumbnailKey,
        transaction,
      );

      const model = await this.model.create(
        {
          sellerId: data.sellerId,
          title: data.title,
          description: data.description,
          priceCents: data.priceCents,
          fileKey: data.fileKey,
          thumbnailUrl,
          status: "draft",
        },
        { transaction },
      );

      if (data.categoryIds?.length) {
        const categoryIds = [...new Set(data.categoryIds)];

        await DigitalModelCategory.bulkCreate(
          categoryIds.map((categoryId) => ({
            digitalModelId: model.id,
            categoryId,
          })),
          { transaction },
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
        transaction,
      });

      return model;
    });
  }

  public async getPublished(
    query: CatalogQuery,
  ): Promise<PaginatedResult<DigitalModel>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const offset = (page - 1) * limit;

    const where: Record<string, unknown> = {
      status: "published",
    };

    if (query.sellerId) {
      where.sellerId = query.sellerId;
    } else if (query.followedBy) {
      where.sellerId = {
        [Op.in]: sequelize.literal(
          `(SELECT creator_id FROM creator_follows WHERE follower_id = ${sequelize.escape(query.followedBy)})`,
        ),
      };
    }

    if (query.search) {
      // Escapa os curingas do LIKE (\, % e _): o usuário busca o texto literal,
      // e "%" ou "_" digitados não viram padrão caro nem resultados estranhos.
      const escaped = query.search
        .slice(0, 100)
        .replace(/[\\%_]/g, (character) => `\\${character}`);
      const searchPattern = `%${escaped}%`;
      where[Op.or as unknown as string] = [
        { title: { [Op.iLike]: searchPattern } },
        { description: { [Op.iLike]: searchPattern } },
      ];
    }

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      const priceCondition: Record<symbol, number> = {};

      if (query.minPrice !== undefined) {
        priceCondition[Op.gte] = query.minPrice;
      }
      if (query.maxPrice !== undefined) {
        priceCondition[Op.lte] = query.maxPrice;
      }

      where.priceCents = priceCondition;
    }

    const categoryInclude: Record<string, unknown> = {
      model: Category,
      as: "categories",
      attributes: ["id", "name", "slug"],
      through: { attributes: [] },
    };

    if (query.categories?.length) {
      // Subquery em vez de filtrar o include: assim cada modelo continua
      // trazendo todas as suas categorias, e não só as filtradas (OU).
      const slugs = query.categories.map((slug) => sequelize.escape(slug));
      where.id = {
        [Op.in]: sequelize.literal(
          `(SELECT dmc.digital_model_id FROM digital_model_categories dmc ` +
            `INNER JOIN categories c ON c.id = dmc.category_id ` +
            `WHERE c.slug IN (${slugs.join(", ")}))`,
        ),
      };
    }

    let order: Order;

    switch (query.sort) {
      case "price_asc":
        order = [["priceCents", "ASC"]];
        break;
      case "price_desc":
        order = [["priceCents", "DESC"]];
        break;
      case "oldest":
        order = [["createdAt", "ASC"]];
        break;
      case "popular":
        // Mais curtidos primeiro; empate pelos mais recentes. Subquery
        // correlacionada (usa o índice de model_likes.digital_model_id).
        order = [
          [
            sequelize.literal(
              '(SELECT COUNT(*) FROM model_likes ml WHERE ml.digital_model_id = "DigitalModel"."id")',
            ),
            "DESC",
          ],
          ["createdAt", "DESC"],
        ];
        break;
      case "newest":
      default:
        order = [["createdAt", "DESC"]];
        break;
    }
    const { count, rows } = await this.model.findAndCountAll({
      where,
      include: [
        {
          model: User,
          as: "seller",
          attributes: ["id", "name"],
          where: { sellerAuthorized: true },
          required: true,
        },
        categoryInclude,
      ],
      order,
      limit,
      offset,
      distinct: true,
    });

    return {
      items: rows,
      pagination: {
        page,
        limit,
        totalItems: count,
        totalPages: Math.ceil(count / limit),
      },
    };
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

  // Link curto do próprio arquivo, só para publicados. Quem vê no navegador
  // consegue copiar a geometria: limitação conhecida, registrada no README.
  public async getPreview(id: string): Promise<ModelPreview> {
    const model = await this.getPublishedById(id);
    const format = model.fileKey.split(".").pop()?.toLowerCase();

    if (!isPreviewFormat(format)) {
      throw new AppError("Este modelo não tem visualização 3D.", 404);
    }

    const upload = await Upload.findOne({
      where: { fileKey: model.fileKey },
      attributes: ["sizeBytes"],
    });
    // BIGINT chega como string do Postgres. Sem registro (ou com 0, dos
    // modelos anteriores à tabela de uploads) o tamanho vem do próprio bucket:
    // sem ele o teto não valeria.
    const sizeBytes =
      Number(upload?.sizeBytes ?? 0) ||
      (await storageProvider.getFileSize(model.fileKey));

    if (!sizeBytes) {
      throw new AppError("Este modelo não tem visualização 3D.", 404);
    }

    if (sizeBytes > env.files.previewMaxBytes) {
      throw new AppError(
        "O arquivo é grande demais para a visualização 3D.",
        422,
      );
    }

    return {
      format,
      sizeBytes,
      url: await storageProvider.getDownloadUrl(model.fileKey, 300),
    };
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
    return sequelize.transaction(async (transaction) => {
      const model = await this.model.findByPk(id, { transaction });

      if (!model) {
        throw new AppError("Modelo digital não encontrado.", 404);
      }

      if (model.sellerId !== sellerId) {
        throw new AppError("Você não pode alterar este modelo.", 403);
      }

      const { categoryIds, thumbnailKey, ...modelData } = data;

      if (modelData.status !== undefined && modelData.status !== model.status) {
        if (
          !SELLER_STATUS_TRANSITIONS[model.status].includes(modelData.status)
        ) {
          throw new AppError(
            `Não é possível mudar o status de "${model.status}" para "${modelData.status}".`,
            409,
          );
        }
      }

      if (
        modelData.fileKey !== undefined &&
        modelData.fileKey !== model.fileKey
      ) {
        await this.assertFileKeyUsable(
          sellerId,
          modelData.fileKey,
          model.id,
          transaction,
        );
      }

      const thumbnailUrl =
        thumbnailKey === undefined
          ? undefined
          : await this.resolveThumbnailUrl(sellerId, thumbnailKey, transaction);

      const reviewedContentChanged =
        (modelData.title !== undefined && modelData.title !== model.title) ||
        (modelData.description !== undefined &&
          modelData.description !== model.description) ||
        (modelData.fileKey !== undefined &&
          modelData.fileKey !== model.fileKey) ||
        (thumbnailUrl !== undefined && thumbnailUrl !== model.thumbnailUrl);

      const values = {
        ...modelData,
        ...(thumbnailUrl !== undefined && { thumbnailUrl }),
      };

      // Conteúdo já aprovado que muda volta para análise: ninguém troca o
      // arquivo depois da aprovação.
      if (
        model.status === "published" &&
        modelData.status === undefined &&
        reviewedContentChanged
      ) {
        values.status = "pending_review";
      }

      await model.update(
        {
          ...values,
          // Ao reenviar, o motivo da análise anterior deixa de valer.
          ...(values.status === "pending_review" && { reviewNote: null }),
        },
        { transaction },
      );

      if (categoryIds !== undefined) {
        const uniqueCategoryIds = [...new Set(categoryIds)];

        if (uniqueCategoryIds.length > 0) {
          await this.validateCategories(uniqueCategoryIds, transaction);
        }

        await DigitalModelCategory.destroy({
          where: {
            digitalModelId: model.id,
          },
          transaction,
        });

        if (uniqueCategoryIds.length > 0) {
          await DigitalModelCategory.bulkCreate(
            uniqueCategoryIds.map((categoryId) => ({
              digitalModelId: model.id,
              categoryId,
            })),
            { transaction },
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
        transaction,
      });

      return model;
    });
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
