import { Op, UniqueConstraintError } from "sequelize";
import { sequelize } from "../config/database";
import { AppError } from "../errors/AppError";
import {
  ContentReport,
  ContentReportReason,
  ContentReportStatus,
} from "../models/ContentReport";
import { DigitalModel } from "../models/DigitalModel";
import { ModelComment } from "../models/ModelComment";
import { User } from "../models/User";
import { NotificationService } from "./notificationService";

export class ContentReportService {
  private readonly notificationService = new NotificationService();

  private async ensureReportableComment(commentId: string) {
    const comment = await ModelComment.findByPk(commentId);

    if (!comment || comment.status === "deleted") {
      throw new AppError("Comentário não encontrado.", 404);
    }

    return comment;
  }

  public async createCommentReport(
    reporterId: string,
    commentId: string,
    reason: ContentReportReason,
    details: string | null,
  ) {
    const comment = await this.ensureReportableComment(commentId);

    if (comment.authorId === reporterId) {
      throw new AppError(
        "Você não pode denunciar o seu próprio comentário.",
        400,
      );
    }

    if (comment.status === "hidden") {
      throw new AppError("Este comentário já foi ocultado.", 400);
    }

    const existingReport = await ContentReport.findOne({
      where: {
        reporterId,
        targetType: "comment",
        targetId: commentId,
      },
    });

    if (existingReport) {
      throw new AppError("Você já denunciou este comentário.", 409);
    }

    try {
      return await ContentReport.create({
        reporterId,
        targetType: "comment",
        targetId: commentId,
        reason,
        details,
      });
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new AppError("Você já denunciou este comentário.", 409);
      }

      throw error;
    }
  }

  public async createModelReport(
    reporterId: string,
    digitalModelId: string,
    reason: ContentReportReason,
    details: string | null,
  ) {
    const model = await DigitalModel.findOne({
      where: { id: digitalModelId, status: "published" },
    });

    if (!model) {
      throw new AppError("Modelo digital não encontrado.", 404);
    }

    if (model.sellerId === reporterId) {
      throw new AppError("Você não pode denunciar o seu próprio modelo.", 400);
    }

    const existingReport = await ContentReport.findOne({
      where: { reporterId, targetType: "model", targetId: digitalModelId },
    });

    if (existingReport) {
      throw new AppError("Você já denunciou este modelo.", 409);
    }

    try {
      return await ContentReport.create({
        reporterId,
        targetType: "model",
        targetId: digitalModelId,
        reason,
        details,
      });
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new AppError("Você já denunciou este modelo.", 409);
      }

      throw error;
    }
  }

  public async getReports(
    status: ContentReportStatus | null,
    page = 1,
    limit = 20,
  ) {
    const offset = (page - 1) * limit;

    const { count, rows } = await ContentReport.findAndCountAll({
      where: status ? { status } : undefined,
      include: [
        {
          model: User,
          as: "reporter",
          attributes: ["id", "name"],
          required: true,
        },
        {
          model: User,
          as: "reviewedBy",
          attributes: ["id", "name"],
          required: false,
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

  public async getById(reportId: string) {
    const report = await ContentReport.findByPk(reportId, {
      include: [
        { model: User, as: "reporter", attributes: ["id", "name"] },
        { model: User, as: "reviewedBy", attributes: ["id", "name"] },
      ],
    });

    if (!report) {
      throw new AppError("Denúncia não encontrada.", 404);
    }

    return { report, target: await this.getTargetSummary(report) };
  }

  private summarizeModel(model: DigitalModel) {
    const seller = model.get("seller") as User | undefined;

    return {
      id: model.id,
      title: model.title,
      status: model.status,
      thumbnailUrl: model.thumbnailUrl,
      seller: seller ? { id: seller.id, name: seller.name } : null,
    };
  }

  // Resumo do conteúdo denunciado para a análise. Se o conteúdo não existe
  // mais, volta null e a denúncia continua analisável.
  private async getTargetSummary(report: ContentReport) {
    if (report.targetType === "comment") {
      const comment = await ModelComment.findByPk(report.targetId, {
        include: [
          { model: User, as: "author", attributes: ["id", "name"] },
          {
            model: DigitalModel,
            as: "digitalModel",
            attributes: ["id", "title", "status", "thumbnailUrl", "sellerId"],
            include: [
              { model: User, as: "seller", attributes: ["id", "name"] },
            ],
          },
        ],
      });

      if (!comment) {
        return null;
      }

      const author = comment.get("author") as User | undefined;
      const digitalModel = comment.get("digitalModel") as
        | DigitalModel
        | undefined;

      return {
        type: "comment" as const,
        id: comment.id,
        body: comment.body,
        status: comment.status,
        createdAt: comment.createdAt,
        author: author ? { id: author.id, name: author.name } : null,
        digitalModel: digitalModel ? this.summarizeModel(digitalModel) : null,
      };
    }

    if (report.targetType === "model") {
      const model = await DigitalModel.findByPk(report.targetId, {
        attributes: ["id", "title", "status", "thumbnailUrl", "sellerId"],
        include: [{ model: User, as: "seller", attributes: ["id", "name"] }],
      });

      return model
        ? { type: "model" as const, ...this.summarizeModel(model) }
        : null;
    }

    return null;
  }

  // "reviewed" = denúncia procedente. Por padrão o comentário é ocultado na
  // mesma transação (hideContent = false só registra a análise).
  public async review(
    reportId: string,
    reviewerId: string,
    status: Extract<ContentReportStatus, "reviewed" | "dismissed">,
    resolutionNote: string | null,
    hideContent = true,
  ) {
    const outcome = await sequelize.transaction(async (transaction) => {
      // Trava a denúncia: duas análises simultâneas não geram ação duplicada.
      const report = await ContentReport.findByPk(reportId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!report) {
        throw new AppError("Denúncia não encontrada.", 404);
      }

      if (report.status !== "pending") {
        throw new AppError(
          "Apenas denúncias pendentes podem ser analisadas.",
          400,
        );
      }

      const reviewedAt = new Date();

      await report.update(
        {
          status,
          reviewedByUserId: reviewerId,
          reviewedAt,
          resolutionNote,
        },
        { transaction },
      );

      let hiddenComment: ModelComment | null = null;
      let resolvedReports: ContentReport[] = [];

      if (
        status === "reviewed" &&
        hideContent &&
        report.targetType === "comment"
      ) {
        const comment = await ModelComment.findByPk(report.targetId, {
          transaction,
          lock: transaction.LOCK.UPDATE,
        });

        if (comment && comment.status === "active") {
          await comment.update(
            {
              status: "hidden",
              moderatedByUserId: reviewerId,
              moderationReason: `Denúncia procedente (${report.reason}).`,
              hiddenAt: reviewedAt,
            },
            { transaction },
          );

          hiddenComment = comment;
        }

        // Outras denúncias pendentes do mesmo comentário ficam resolvidas
        // junto, para não sobrar fila duplicada.
        if (comment && comment.status === "hidden") {
          resolvedReports = await ContentReport.findAll({
            where: {
              targetType: "comment",
              targetId: report.targetId,
              status: "pending",
              id: { [Op.ne]: report.id },
            },
            transaction,
            lock: transaction.LOCK.UPDATE,
          });

          for (const related of resolvedReports) {
            await related.update(
              {
                status: "reviewed",
                reviewedByUserId: reviewerId,
                reviewedAt,
                resolutionNote:
                  "Resolvida junto com outra denúncia do mesmo comentário.",
              },
              { transaction },
            );
          }
        }
      }

      return { report, hiddenComment, resolvedReports };
    });

    const { report, hiddenComment, resolvedReports } = outcome;

    // Depois do commit: notificação é "melhor esforço" e nunca desfaz a análise.
    await this.notificationService.create({
      recipientId: report.reporterId,
      actorId: reviewerId,
      type: "report_reviewed",
      entityType: "content_report",
      entityId: report.id,
      data: {
        status,
      },
    });

    for (const related of resolvedReports) {
      await this.notificationService.create({
        recipientId: related.reporterId,
        actorId: reviewerId,
        type: "report_reviewed",
        entityType: "content_report",
        entityId: related.id,
        data: {
          status: "reviewed",
        },
      });
    }

    if (hiddenComment && hiddenComment.authorId !== reviewerId) {
      await this.notificationService.create({
        recipientId: hiddenComment.authorId,
        actorId: reviewerId,
        type: "comment_hidden",
        entityType: "model_comment",
        entityId: hiddenComment.id,
        data: {
          digitalModelId: hiddenComment.digitalModelId,
          reason: report.reason,
        },
      });
    }

    await report.reload({
      include: [
        {
          model: User,
          as: "reporter",
          attributes: ["id", "name"],
        },
        {
          model: User,
          as: "reviewedBy",
          attributes: ["id", "name"],
        },
      ],
    });

    return {
      report,
      contentHidden: hiddenComment !== null,
      relatedReportsResolved: resolvedReports.length,
    };
  }
}
