import { Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import {
  ContentReport,
  ContentReportReason,
  ContentReportStatus,
  ContentReportTargetType,
} from "../models/ContentReport";
import { User } from "../models/User";
import {
  ContentReportService,
  type ReportTarget,
} from "../services/contentReportService";
import {
  requireEnumValue,
  requireTrimmedString,
  requireUuid,
} from "../validation/input";

const reportReasons = [
  "spam",
  "abusive",
  "hate",
  "sexual",
  "intellectual_property",
  "other",
] as const;

const reportStatuses = ["pending", "reviewed", "dismissed"] as const;

const reportTargetTypes = ["comment", "model", "message"] as const;

const reviewStatuses = ["reviewed", "dismissed"] as const;

export class ContentReportController {
  private readonly contentReportService = new ContentReportService();

  private getUserId(req: AuthenticatedRequest) {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }

    return req.userId;
  }

  // `target` só vem na lista e no detalhe (admin); criação e análise mantêm o formato.
  private serialize(report: ContentReport, target?: ReportTarget | null) {
    const reporter = report.get("reporter") as User | undefined;
    const reviewedBy = report.get("reviewedBy") as User | undefined;

    return {
      id: report.id,
      targetType: report.targetType,
      targetId: report.targetId,
      reason: report.reason,
      details: report.details,
      status: report.status,
      reporter: reporter
        ? {
            id: reporter.id,
            name: reporter.name,
          }
        : undefined,
      reviewedBy: reviewedBy
        ? {
            id: reviewedBy.id,
            name: reviewedBy.name,
          }
        : null,
      reviewedAt: report.reviewedAt,
      resolutionNote: report.resolutionNote,
      createdAt: report.createdAt,
      updatedAt: report.updatedAt,
      ...(target !== undefined && { target }),
    };
  }

  private parseReportBody(req: AuthenticatedRequest) {
    const reason = requireEnumValue(
      req.body.reason,
      reportReasons,
      "Motivo da denúncia inválido.",
    ) as ContentReportReason;

    const details =
      req.body.details === undefined || req.body.details === null
        ? null
        : requireTrimmedString(
            req.body.details,
            "Detalhes da denúncia inválidos.",
          );

    if (details && details.length > 2000) {
      throw new AppError(
        "Os detalhes da denúncia podem ter no máximo 2000 caracteres.",
        400,
      );
    }

    return { reason, details };
  }

  // Visão de quem denunciou: sem a nota interna da moderação, sem quem
  // analisou e sem o autor do conteúdo.
  private serializeForReporter(
    report: ContentReport,
    target: ReportTarget | null,
  ) {
    const model =
      target?.type === "comment"
        ? target.digitalModel
        : target?.type === "model"
          ? target
          : null;

    return {
      id: report.id,
      targetType: report.targetType,
      targetId: report.targetId,
      reason: report.reason,
      details: report.details,
      status: report.status,
      reviewedAt: report.reviewedAt,
      createdAt: report.createdAt,
      target: target
        ? {
            type: target.type,
            excerpt:
              target.type === "model" ? null : target.body.slice(0, 280),
            // Mensagem: quem denunciou participa da conversa e pode reabri-la.
            conversationId:
              target.type === "message" ? target.conversationId : null,
            model: model
              ? {
                  id: model.id,
                  title: model.title,
                  thumbnailUrl: model.thumbnailUrl,
                }
              : null,
            // Fora do ar: comentário oculto/apagado, modelo fora do catálogo
            // ou mensagem removida da conversa.
            removed:
              target.type === "comment"
                ? target.status !== "active"
                : target.type === "model"
                  ? target.status !== "published"
                  : target.deleted,
          }
        : null,
    };
  }

  public getMine = async (req: AuthenticatedRequest, res: Response) => {
    const page = Number(req.query.page);
    const limit = Number(req.query.limit);

    const status =
      req.query.status === undefined
        ? null
        : (requireEnumValue(
            req.query.status,
            reportStatuses,
            "Status da denúncia inválido.",
          ) as ContentReportStatus);

    const result = await this.contentReportService.getMine(
      this.getUserId(req),
      status,
      Number.isInteger(page) && page >= 1 ? page : 1,
      Number.isInteger(limit) && limit >= 1 && limit <= 50 ? limit : 10,
    );

    return res.status(200).json({
      data: result.items.map((report) =>
        this.serializeForReporter(
          report,
          result.targets.get(report.id) ?? null,
        ),
      ),
      pagination: result.pagination,
    });
  };

  public getMineById = async (req: AuthenticatedRequest, res: Response) => {
    const reportId = requireUuid(
      req.params.id,
      "Identificador da denúncia inválido.",
    );

    const { report, target } = await this.contentReportService.getMineById(
      this.getUserId(req),
      reportId,
    );

    return res.status(200).json({
      data: this.serializeForReporter(report, target),
    });
  };

  public createCommentReport = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const commentId = requireUuid(
      req.params.id,
      "Identificador do comentário inválido.",
    );

    const { reason, details } = this.parseReportBody(req);

    const report = await this.contentReportService.createCommentReport(
      this.getUserId(req),
      commentId,
      reason,
      details,
    );

    return res.status(201).json({
      data: this.serialize(report),
    });
  };

  public createModelReport = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const digitalModelId = requireUuid(
      req.params.id,
      "Identificador do modelo inválido.",
    );

    const { reason, details } = this.parseReportBody(req);

    const report = await this.contentReportService.createModelReport(
      this.getUserId(req),
      digitalModelId,
      reason,
      details,
    );

    return res.status(201).json({
      data: this.serialize(report),
    });
  };

  public createConversationReport = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const conversationId = requireUuid(
      req.params.id,
      "Identificador da conversa inválido.",
    );

    const { reason, details } = this.parseReportBody(req);

    const report = await this.contentReportService.createConversationReport(
      this.getUserId(req),
      conversationId,
      reason,
      details,
    );

    return res.status(201).json({
      data: this.serialize(report),
    });
  };

  public getReports = async (req: AuthenticatedRequest, res: Response) => {
    const page = Number(req.query.page);
    const limit = Number(req.query.limit);

    const status =
      req.query.status === undefined
        ? null
        : requireEnumValue(
            req.query.status,
            reportStatuses,
            "Status da denúncia inválido.",
          );

    const targetType =
      req.query.targetType === undefined
        ? null
        : (requireEnumValue(
            req.query.targetType,
            reportTargetTypes,
            "Tipo de conteúdo inválido.",
          ) as ContentReportTargetType);

    const search =
      typeof req.query.q === "string" && req.query.q.trim()
        ? req.query.q.trim().slice(0, 40)
        : null;

    const result = await this.contentReportService.getReports(
      { status: status as ContentReportStatus | null, targetType, search },
      Number.isInteger(page) && page >= 1 ? page : 1,
      Number.isInteger(limit) && limit >= 1 && limit <= 100 ? limit : 20,
    );

    return res.status(200).json({
      data: result.items.map((report) =>
        this.serialize(report, result.targets.get(report.id) ?? null),
      ),
      pagination: result.pagination,
      counts: result.counts,
    });
  };

  public getReport = async (req: AuthenticatedRequest, res: Response) => {
    const reportId = requireUuid(
      req.params.id,
      "Identificador da denúncia inválido.",
    );

    const { report, target } =
      await this.contentReportService.getById(reportId);

    return res.status(200).json({
      data: { ...this.serialize(report), target },
    });
  };

  public review = async (req: AuthenticatedRequest, res: Response) => {
    const reportId = requireUuid(
      req.params.id,
      "Identificador da denúncia inválido.",
    );

    const status = requireEnumValue(
      req.body.status,
      reviewStatuses,
      "Status de análise inválido.",
    );

    const resolutionNote =
      req.body.resolutionNote === undefined || req.body.resolutionNote === null
        ? null
        : requireTrimmedString(
            req.body.resolutionNote,
            "Nota de resolução inválida.",
          );

    if (resolutionNote && resolutionNote.length > 2000) {
      throw new AppError(
        "A nota de resolução pode ter no máximo 2000 caracteres.",
        400,
      );
    }

    // hideContent só vale para denúncias procedentes ("reviewed"); por padrão
    // o comentário denunciado é ocultado junto com a análise.
    if (
      req.body.hideContent !== undefined &&
      typeof req.body.hideContent !== "boolean"
    ) {
      throw new AppError("hideContent deve ser verdadeiro ou falso.", 400);
    }

    const result = await this.contentReportService.review(
      reportId,
      this.getUserId(req),
      status,
      resolutionNote,
      req.body.hideContent ?? true,
    );

    return res.status(200).json({
      data: {
        ...this.serialize(result.report),
        contentHidden: result.contentHidden,
        relatedReportsResolved: result.relatedReportsResolved,
      },
    });
  };
}
