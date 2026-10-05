import { AppError } from "../errors/AppError";
import { DigitalModel } from "../models/DigitalModel";
import { ModelComment } from "../models/ModelComment";
import { User } from "../models/User";
import { NotificationService } from "./notificationService";

export class ModelCommentService {
  private readonly notificationService = new NotificationService();

  private async ensurePublishedModel(digitalModelId: string) {
    const model = await DigitalModel.findOne({
      where: { id: digitalModelId, status: "published" },
    });

    if (!model) {
      throw new AppError("Modelo digital não encontrado.", 404);
    }

    return model;
  }

  public async getPublicComments(digitalModelId: string, page = 1, limit = 20) {
    await this.ensurePublishedModel(digitalModelId);

    const offset = (page - 1) * limit;

    const { count, rows } = await ModelComment.findAndCountAll({
      where: {
        digitalModelId,
        status: "active",
      },
      include: [
        {
          model: User,
          as: "author",
          attributes: ["id", "name"],
        },
      ],
      order: [["createdAt", "DESC"]],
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

  public async create(authorId: string, digitalModelId: string, body: string) {
    const digitalModel = await this.ensurePublishedModel(digitalModelId);

    const comment = await ModelComment.create({
      authorId,
      digitalModelId,
      body,
    });

    if (digitalModel.sellerId !== authorId) {
      await this.notificationService.create({
        recipientId: digitalModel.sellerId,
        actorId: authorId,
        type: "new_comment",
        entityType: "model_comment",
        entityId: comment.id,
        data: {
          digitalModelId,
        },
      });
    }

    await comment.reload({
      include: [
        {
          model: User,
          as: "author",
          attributes: ["id", "name"],
        },
      ],
    });

    return comment;
  }

  public async deleteByAuthor(commentId: string, authorId: string) {
    const comment = await ModelComment.findByPk(commentId);

    if (!comment) {
      throw new AppError("Comentário não encontrado.", 404);
    }

    if (comment.authorId !== authorId) {
      throw new AppError("Você não pode excluir este comentário.", 403);
    }

    if (comment.status !== "deleted") {
      await comment.update({
        status: "deleted",
        deletedAt: new Date(),
      });
    }

    return comment;
  }

  private async getCommentForModeration(commentId: string) {
    const comment = await ModelComment.findByPk(commentId, {
      include: [
        {
          model: DigitalModel,
          as: "digitalModel",
          attributes: ["sellerId"],
        },
      ],
    });

    if (!comment) {
      throw new AppError("Comentário não encontrado.", 404);
    }

    return comment;
  }

  private async ensureCanModerate(comment: ModelComment, actorId: string) {
    const digitalModel = comment.get("digitalModel") as
      | DigitalModel
      | undefined;

    if (digitalModel?.sellerId === actorId) {
      return;
    }

    const actor = await User.findByPk(actorId);

    if (!actor?.isAdmin) {
      throw new AppError(
        "Apenas o criador do modelo ou um administrador pode moderar comentários.",
        403,
      );
    }
  }

  public async hide(commentId: string, actorId: string, reason: string | null) {
    const comment = await this.getCommentForModeration(commentId);

    await this.ensureCanModerate(comment, actorId);

    if (comment.status === "deleted") {
      throw new AppError(
        "Um comentário excluído pelo autor não pode ser ocultado.",
        400,
      );
    }

    await comment.update({
      status: "hidden",
      moderatedByUserId: actorId,
      moderationReason: reason,
      hiddenAt: new Date(),
    });

    return comment;
  }

  public async restore(commentId: string, actorId: string) {
    const comment = await this.getCommentForModeration(commentId);

    await this.ensureCanModerate(comment, actorId);

    if (comment.status !== "hidden") {
      throw new AppError(
        "Apenas comentários ocultos podem ser restaurados.",
        400,
      );
    }

    await comment.update({
      status: "active",
      moderatedByUserId: null,
      moderationReason: null,
      hiddenAt: null,
    });

    await comment.reload({
      include: [
        {
          model: User,
          as: "author",
          attributes: ["id", "name"],
        },
      ],
    });

    return comment;
  }
}
