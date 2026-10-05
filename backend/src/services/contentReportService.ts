import { UniqueConstraintError } from "sequelize";
import { AppError } from "../errors/AppError";
import {
  ContentReport,
  ContentReportReason,
  ContentReportStatus,
} from "../models/ContentReport";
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
    await this.ensureReportableComment(commentId);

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

  public async review(
    reportId: string,
    reviewerId: string,
    status: Extract<ContentReportStatus, "reviewed" | "dismissed">,
    resolutionNote: string | null,
  ) {
    const report = await ContentReport.findByPk(reportId);

    if (!report) {
      throw new AppError("Denúncia não encontrada.", 404);
    }

    if (report.status !== "pending") {
      throw new AppError(
        "Apenas denúncias pendentes podem ser analisadas.",
        400,
      );
    }

    await report.update({
      status,
      reviewedByUserId: reviewerId,
      reviewedAt: new Date(),
      resolutionNote,
    });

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

    return report;
  }
}
