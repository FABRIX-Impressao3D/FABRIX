import { Request, Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { DigitalModel, DigitalModelStatus } from "../models/DigitalModel";
import {
  CatalogQuery,
  DigitalModelService,
} from "../services/digitalModelService";
import { ModelInteractionService } from "../services/modelInteractionService";
import { BaseController } from "./baseController";
import { parsePositiveInt } from "./sellerDashboardController";
import {
  requireNonNegativeInteger,
  requireTrimmedString,
  requireUuid,
  requireUuidArray,
} from "../validation/input";
import {
  serializePublicDigitalModel,
  serializeSellerDigitalModel,
} from "../serializers/digitalModelSerializer";

export class DigitalModelController extends BaseController<DigitalModel> {
  private readonly digitalModelService: DigitalModelService;
  private readonly modelInteractionService = new ModelInteractionService();

  constructor() {
    const digitalModelService = new DigitalModelService();

    super(digitalModelService);

    this.digitalModelService = digitalModelService;
  }

  protected serialize(model: DigitalModel) {
    return serializePublicDigitalModel(model);
  }

  private serializeSeller(model: DigitalModel) {
    return serializeSellerDigitalModel(model);
  }

  private getUserId(req: AuthenticatedRequest): string {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }
    return req.userId;
  }

  private getId(req: Request): string {
    const { id } = req.params;

    return requireUuid(id, "Identificador inválido.");
  }

  private parseThumbnailKey(value: unknown): string | null | undefined {
    if (value === undefined) {
      return undefined;
    }

    if (value === null) {
      return null;
    }

    const key = requireTrimmedString(value, "A chave da thumbnail é inválida.");

    if (!key.startsWith("thumbnails/")) {
      throw new AppError("A chave da thumbnail é inválida.", 400);
    }

    return key;
  }

  private parseCatalogQuery(req: Request): CatalogQuery {
    const { search, category, minPrice, maxPrice, sort, page, limit } =
      req.query;

    const query: CatalogQuery = {};

    if (typeof search === "string" && search.trim()) {
      query.search = search.trim();
    }

    // Aceita "a,b" e/ou o parâmetro repetido (?category=a&category=b).
    const rawCategories = (Array.isArray(category) ? category : [category])
      .filter((value): value is string => typeof value === "string")
      .flatMap((value) => value.split(","))
      .map((value) => value.trim())
      .filter(Boolean);
    const categories = [...new Set(rawCategories)].slice(0, 10);

    if (categories.length) {
      query.categories = categories;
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

    const validSorts = [
      "price_asc",
      "price_desc",
      "newest",
      "oldest",
      "popular",
    ] as const;
    if (
      typeof sort === "string" &&
      validSorts.includes(sort as (typeof validSorts)[number])
    ) {
      query.sort = sort as CatalogQuery["sort"];
    }

    // Com teto: um número enorme estouraria o OFFSET no Postgres.
    query.page = parsePositiveInt(page, 1, 100000);

    if (typeof limit === "string") {
      const parsed = Number(limit);
      if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 100) {
        query.limit = parsed;
      }
    }

    return query;
  }

  public getPublished = async (req: AuthenticatedRequest, res: Response) => {
    const query = this.parseCatalogQuery(req);
    if (req.query.following === "true") {
      if (!req.userId) {
        throw new AppError(
          "Entre na sua conta para ver o feed de quem você segue.",
          401,
        );
      }
      query.followedBy = req.userId;
    }
    const result = await this.digitalModelService.getPublished(query);

    const social = await this.modelInteractionService.getSocialSummaries(
      result.items.map((model) => model.id),
      req.userId,
    );

    return res.status(200).json({
      data: result.items.map((model) =>
        serializePublicDigitalModel(model, social.get(model.id)),
      ),
      pagination: result.pagination,
    });
  };

  public getPublishedById = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const id = this.getId(req);

    const model = await this.digitalModelService.getPublishedById(id);

    const social = await this.modelInteractionService.getSocialSummaries(
      [model.id],
      req.userId,
    );

    return res.status(200).json({
      data: serializePublicDigitalModel(model, social.get(model.id)),
    });
  };

  public getPreview = async (req: Request, res: Response) => {
    const id = this.getId(req);

    const preview = await this.digitalModelService.getPreview(id);

    return res.status(200).json({ data: preview });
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
      thumbnailKey,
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

    const normalizedThumbnailKey = this.parseThumbnailKey(thumbnailKey);
    const normalizedCategoryIds =
      categoryIds === undefined
        ? undefined
        : requireUuidArray(
            categoryIds,
            "categoryIds deve conter identificadores UUID válidos.",
          );

    const model = await this.digitalModelService.create({
      sellerId,
      title: normalizedTitle,
      description: normalizedDescription,
      priceCents: normalizedPriceCents,
      fileKey: normalizedFileKey,
      thumbnailKey: normalizedThumbnailKey,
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
      thumbnailKey,
      status,
      categoryIds,
    } = req.body;

    const data: {
      title?: string;
      description?: string;
      priceCents?: number;
      fileKey?: string;
      thumbnailKey?: string | null;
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

    if (thumbnailKey !== undefined) {
      data.thumbnailKey = this.parseThumbnailKey(thumbnailKey) ?? null;
    }

    if (status !== undefined) {
      const validStatuses: DigitalModelStatus[] = [
        "draft",
        "pending_review",
        "archived",
      ];

      if (
        typeof status !== "string" ||
        !validStatuses.includes(status as DigitalModelStatus)
      ) {
        throw new AppError(
          'Status inválido. Use "draft", "pending_review" ou "archived". A publicação é feita pela moderação.',
          400,
        );
      }

      data.status = status as DigitalModelStatus;
    }

    if (categoryIds !== undefined) {
      data.categoryIds = requireUuidArray(
        categoryIds,
        "categoryIds deve conter identificadores UUID válidos.",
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
