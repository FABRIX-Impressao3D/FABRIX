import { Request, Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { DigitalModel, DigitalModelStatus } from "../models/DigitalModel";
import {
  CatalogQuery,
  DigitalModelService,
} from "../services/digitalModelService";
import { BaseController } from "./baseController";
import { Category } from "../models/Category";
import {
  requireNonNegativeInteger,
  requireOptionalUrl,
  requireStringArray,
  requireTrimmedString,
} from "../validation/input";

export class DigitalModelController extends BaseController<DigitalModel> {
  private readonly digitalModelService: DigitalModelService;

  constructor() {
    const digitalModelService = new DigitalModelService();

    super(digitalModelService);

    this.digitalModelService = digitalModelService;
  }

  protected serialize(model: DigitalModel) {
    const categories = model.get("categories") as Category[] | undefined;

    return {
      id: model.id,
      sellerId: model.sellerId,
      title: model.title,
      description: model.description,
      priceCents: model.priceCents,
      thumbnailUrl: model.thumbnailUrl,
      status: model.status,
      categories:
        categories?.map((category) => ({
          id: category.id,
          name: category.name,
          slug: category.slug,
        })) ?? [],
      createdAt: model.createdAt,
      updatedAt: model.updatedAt,
    };
  }

  private serializeSeller(model: DigitalModel) {
    return {
      ...this.serialize(model),
      fileKey: model.fileKey,
    };
  }

  private getUserId(req: AuthenticatedRequest): string {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }
    return req.userId;
  }

  private getId(req: Request): string {
    const { id } = req.params;

    if (typeof id !== "string") {
      throw new AppError("Identificador inválido.", 400);
    }
    return id;
  }

  private parseCatalogQuery(req: Request): CatalogQuery {
    const { search, category, minPrice, maxPrice, sort, page, limit } =
      req.query;

    const query: CatalogQuery = {};

    if (typeof search === "string" && search.trim()) {
      query.search = search.trim();
    }

    if (typeof category === "string" && category.trim()) {
      query.category = category.trim();
    }

    if (typeof minPrice === "string") {
      const parsed = Number(minPrice);
      if (Number.isInteger(parsed) && parsed >= 0) {
        query.minPrice = parsed;
      }
    }

    if (typeof maxPrice === "string") {
      const parsed = Number(maxPrice);
      if (Number.isInteger(parsed) && parsed >= 0) {
        query.maxPrice = parsed;
      }
    }

    const validSorts = ["price_asc", "price_desc", "newest", "oldest"] as const;
    if (
      typeof sort === "string" &&
      validSorts.includes(sort as (typeof validSorts)[number])
    ) {
      query.sort = sort as CatalogQuery["sort"];
    }

    if (typeof page === "string") {
      const parsed = Number(page);
      if (Number.isInteger(parsed) && parsed >= 1) {
        query.page = parsed;
      }
    }

    if (typeof limit === "string") {
      const parsed = Number(limit);
      if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 100) {
        query.limit = parsed;
      }
    }

    return query;
  }

  public getPublished = async (req: Request, res: Response) => {
    const query = this.parseCatalogQuery(req);
    const result = await this.digitalModelService.getPublished(query);

    return res.status(200).json({
      data: result.items.map((model) => this.serialize(model)),
      pagination: result.pagination,
    });
  };

  public getPublishedById = async (req: Request, res: Response) => {
    const id = this.getId(req);

    const model = await this.digitalModelService.getPublishedById(id);

    return res.status(200).json({
      data: this.serialize(model),
    });
  };

  public getMine = async (req: AuthenticatedRequest, res: Response) => {
    const sellerId = this.getUserId(req);

    const models = await this.digitalModelService.getMine(sellerId);

    return res.status(200).json({
      data: models.map((model) => this.serializeSeller(model)),
    });
  };

  public create = async (req: AuthenticatedRequest, res: Response) => {
    const sellerId = this.getUserId(req);

    const {
      title,
      description,
      priceCents,
      fileKey,
      thumbnailUrl,
      categoryIds,
    } = req.body;

    const normalizedTitle = requireTrimmedString(
      title,
      "O título não pode estar vazio.",
    );

    if (normalizedTitle.length > 150) {
      throw new AppError("O título pode ter no máximo 150 caracteres.", 400);
    }

    const normalizedDescription = requireTrimmedString(
      description,
      "A descrição não pode estar vazia.",
    );
    const normalizedPriceCents = requireNonNegativeInteger(
      priceCents,
      "O preço deve ser um número inteiro maior ou igual a zero.",
    );
    const normalizedFileKey = requireTrimmedString(
      fileKey,
      "O arquivo do modelo é obrigatório.",
    );

    if (!normalizedFileKey.startsWith("models/")) {
      throw new AppError("A chave do arquivo do modelo é inválida.", 400);
    }

    const normalizedThumbnailUrl = requireOptionalUrl(
      thumbnailUrl,
      "A thumbnail deve ser uma URL HTTP ou HTTPS válida.",
    );
    const normalizedCategoryIds =
      categoryIds === undefined
        ? undefined
        : requireStringArray(
            categoryIds,
            "categoryIds deve ser um array de identificadores não vazios.",
          );

    const model = await this.digitalModelService.create({
      sellerId,
      title: normalizedTitle,
      description: normalizedDescription,
      priceCents: normalizedPriceCents,
      fileKey: normalizedFileKey,
      thumbnailUrl: normalizedThumbnailUrl,
      categoryIds: normalizedCategoryIds,
    });

    return res.status(201).json({
      data: this.serializeSeller(model),
    });
  };

  public update = async (req: AuthenticatedRequest, res: Response) => {
    const sellerId = this.getUserId(req);
    const id = this.getId(req);

    const {
      title,
      description,
      priceCents,
      fileKey,
      thumbnailUrl,
      status,
      categoryIds,
    } = req.body;

    const data: {
      title?: string;
      description?: string;
      priceCents?: number;
      fileKey?: string;
      thumbnailUrl?: string | null;
      status?: DigitalModelStatus;
      categoryIds?: string[];
    } = {};

    if (title !== undefined) {
      const normalizedTitle = requireTrimmedString(
        title,
        "O título deve ser uma string não vazia.",
      );

      if (normalizedTitle.length > 150) {
        throw new AppError("O título pode ter no máximo 150 caracteres.", 400);
      }

      data.title = normalizedTitle;
    }

    if (description !== undefined) {
      data.description = requireTrimmedString(
        description,
        "A descrição deve ser uma string não vazia.",
      );
    }

    if (priceCents !== undefined) {
      data.priceCents = requireNonNegativeInteger(
        priceCents,
        "O preço deve ser um número inteiro maior ou igual a zero.",
      );
    }

    if (fileKey !== undefined) {
      const normalizedFileKey = requireTrimmedString(
        fileKey,
        "O arquivo do modelo não pode estar vazio.",
      );
      if (!normalizedFileKey.startsWith("models/")) {
        throw new AppError("A chave do arquivo do modelo é inválida.", 400);
      }

      data.fileKey = normalizedFileKey;
    }

    if (thumbnailUrl !== undefined) {
      data.thumbnailUrl = requireOptionalUrl(
        thumbnailUrl,
        "A thumbnail deve ser uma URL HTTP ou HTTPS válida.",
      );
    }

    if (status !== undefined) {
      const validStatuses: DigitalModelStatus[] = [
        "draft",
        "published",
        "archived",
      ];

      if (
        typeof status !== "string" ||
        !validStatuses.includes(status as DigitalModelStatus)
      ) {
        throw new AppError("Status inválido.", 400);
      }

      data.status = status as DigitalModelStatus;
    }

    if (categoryIds !== undefined) {
      data.categoryIds = requireStringArray(
        categoryIds,
        "categoryIds deve ser um array de identificadores não vazios.",
      );
    }

    if (Object.keys(data).length === 0) {
      throw new AppError("Nenhum campo foi informado para atualização.", 400);
    }

    const model = await this.digitalModelService.update(id, sellerId, data);

    return res.status(200).json({
      data: this.serializeSeller(model),
    });
  };

  public archive = async (req: AuthenticatedRequest, res: Response) => {
    const sellerId = this.getUserId(req);
    const id = this.getId(req);

    await this.digitalModelService.archive(id, sellerId);

    return res.status(204).send();
  };
}
