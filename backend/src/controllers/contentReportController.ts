import { Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import {
  ContentReport,
  ContentReportReason,
  ContentReportStatus,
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

    const result = await this.contentReportService.getReports(
      status as ContentReportStatus | null,
      Number.isInteger(page) && page >= 1 ? page : 1,
      Number.isInteger(limit) && limit >= 1 && limit <= 100 ? limit : 20,
    );

    return res.status(200).json({
      data: result.items.map((report) =>
        this.serialize(report, result.targets.get(report.id) ?? null),
      ),
      pagination: result.pagination,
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
