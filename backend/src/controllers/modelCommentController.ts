import { Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { ModelComment } from "../models/ModelComment";
import { User } from "../models/User";
import { ModelCommentService } from "../services/modelCommentService";
import { requireTrimmedString, requireUuid } from "../validation/input";
import { DigitalModel } from "../models/DigitalModel";

export class ModelCommentController {
  private readonly modelCommentService = new ModelCommentService();

  private getUserId(req: AuthenticatedRequest) {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }

    return req.userId;
  }

  private serializePublic(comment: ModelComment) {
    const author = comment.get("author") as User | undefined;

    return {
      id: comment.id,
      digitalModelId: comment.digitalModelId,
      body: comment.body,
      author: author
        ? {
            id: author.id,
            name: author.name,
          }
        : undefined,
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
    };
  }

  public getPublic = async (req: AuthenticatedRequest, res: Response) => {
    const digitalModelId = requireUuid(
      req.params.id,
      "Identificador do modelo inválido.",
    );

    const page = Number(req.query.page);
    const limit = Number(req.query.limit);

    const result = await this.modelCommentService.getPublicComments(
      digitalModelId,
      // Rota pública: o leitor só existe se enviou um token (authenticateOptional).
      req.userId ?? null,
      Number.isInteger(page) && page >= 1 ? page : 1,
      Number.isInteger(limit) && limit >= 1 && limit <= 100 ? limit : 20,
    );

    return res.status(200).json({
      data: result.items.map((comment) => this.serializePublic(comment)),
      pagination: result.pagination,
    });
  };

  public create = async (req: AuthenticatedRequest, res: Response) => {
    const digitalModelId = requireUuid(
      req.params.id,
      "Identificador do modelo inválido.",
    );

    const body = requireTrimmedString(
      req.body.body,
      "O comentário não pode estar vazio.",
    );

    if (body.length > 2000) {
      throw new AppError(
        "O comentário pode ter no máximo 2000 caracteres.",
        400,
      );
    }

    const comment = await this.modelCommentService.create(
      this.getUserId(req),
      digitalModelId,
      body,
    );

    return res.status(201).json({
      data: this.serializePublic(comment),
    });
  };

  public delete = async (req: AuthenticatedRequest, res: Response) => {
    const commentId = requireUuid(
      req.params.id,
      "Identificador do comentário inválido.",
    );

    const comment = await this.modelCommentService.deleteByAuthor(
      commentId,
      this.getUserId(req),
    );

    return res.status(200).json({
      data: {
        id: comment.id,
        status: comment.status,
        deletedAt: comment.deletedAt,
      },
    });
  };

  public hide = async (req: AuthenticatedRequest, res: Response) => {
    const commentId = requireUuid(
      req.params.id,
      "Identificador do comentário inválido.",
    );

    const reason =
      req.body.reason === undefined || req.body.reason === null
        ? null
        : requireTrimmedString(req.body.reason, "Motivo inválido.");

    if (reason && reason.length > 500) {
      throw new AppError("O motivo pode ter no máximo 500 caracteres.", 400);
    }

    const comment = await this.modelCommentService.hide(
      commentId,
      this.getUserId(req),
      reason,
    );

    return res.status(200).json({
      data: {
        id: comment.id,
        status: comment.status,
        hiddenAt: comment.hiddenAt,
      },
    });
  };

  public restore = async (req: AuthenticatedRequest, res: Response) => {
    const commentId = requireUuid(
      req.params.id,
      "Identificador do comentário inválido.",
    );

    const comment = await this.modelCommentService.restore(
      commentId,
      this.getUserId(req),
    );

    return res.status(200).json({
      data: this.serializePublic(comment),
    });
  };

  public getOne = async (req: AuthenticatedRequest, res: Response) => {
    const commentId = requireUuid(
      req.params.id,
      "Identificador do comentário inválido.",
    );

    const comment =
      await this.modelCommentService.getActiveWithModel(commentId);
    const model = comment.get("digitalModel") as DigitalModel | undefined;
    const seller = model?.get("seller") as User | undefined;

    return res.status(200).json({
      data: {
        ...this.serializePublic(comment),
        digitalModel: model
          ? {
              id: model.id,
              title: model.title,
              thumbnailUrl: model.thumbnailUrl,
              priceCents: model.priceCents,
              seller: seller ? { id: seller.id, name: seller.name } : null,
            }
          : null,
      },
    });
  };
}
