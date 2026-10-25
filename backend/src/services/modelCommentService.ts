import { Op } from "sequelize";
import { AppError } from "../errors/AppError";
import { DigitalModel } from "../models/DigitalModel";
import { ModelComment } from "../models/ModelComment";
import { User } from "../models/User";
import { NotificationService } from "./notificationService";
import { UserBlockService } from "./userBlockService";

export class ModelCommentService {
  private readonly notificationService = new NotificationService();
  private readonly userBlockService = new UserBlockService();

  private async ensurePublishedModel(digitalModelId: string) {
    const model = await DigitalModel.findOne({
      where: { id: digitalModelId, status: "published" },
    });

    if (!model) {
      throw new AppError("Modelo digital não encontrado.", 404);
    }

    return model;
  }

  // viewerId é opcional (rota pública): quando há alguém logado, comentários
  // de usuários com quem existe bloqueio (em qualquer direção) ficam ocultos.
  public async getPublicComments(
    digitalModelId: string,
    viewerId: string | null = null,
    page = 1,
    limit = 20,
  ) {
    await this.ensurePublishedModel(digitalModelId);

    const offset = (page - 1) * limit;

    const blockedUserIds = viewerId
      ? [...(await this.userBlockService.getBlockedRelatedUserIds(viewerId))]
      : [];

    const { count, rows } = await ModelComment.findAndCountAll({
      where: {
        digitalModelId,
        status: "active",
        ...(blockedUserIds.length > 0
          ? { authorId: { [Op.notIn]: blockedUserIds } }
          : {}),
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

    // Bloqueio vale nos dois sentidos: quem foi bloqueado pelo criador não
    // comenta nos modelos dele (e não gera notificação de spam para ele).
    if (digitalModel.sellerId !== authorId) {
      const areBlocked = await this.userBlockService.areBlockedBetween(
        authorId,
        digitalModel.sellerId,
      );

      if (areBlocked) {
        throw new AppError(
          "Não é possível comentar nos modelos deste criador.",
          403,
        );
      }
    }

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

    if (comment.authorId !== actorId) {
      await this.notificationService.create({
        recipientId: comment.authorId,
        actorId,
        type: "comment_hidden",
        entityType: "model_comment",
        entityId: comment.id,
        data: {
          digitalModelId: comment.digitalModelId,
          reason,
        },
      });
    }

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

  public async getActiveWithModel(commentId: string) {
    const comment = await ModelComment.findOne({
      where: { id: commentId, status: "active" },
      include: [
        { model: User, as: "author", attributes: ["id", "name"] },
        {
          model: DigitalModel,
          as: "digitalModel",
          attributes: ["id", "title", "thumbnailUrl", "priceCents", "sellerId"],
          include: [{ model: User, as: "seller", attributes: ["id", "name"] }],
        },
      ],
    });

    if (!comment) {
      throw new AppError("Comentário não encontrado ou já ocultado.", 404);
    }

    return comment;
  }
}
