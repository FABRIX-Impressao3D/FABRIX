import { Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { DigitalModel } from "../models/DigitalModel";
import { User } from "../models/User";
import { serializeSellerDigitalModel } from "../serializers/digitalModelSerializer";
import {
  MODERATION_STATUSES,
  ModerationService,
  type ModerationSort,
} from "../services/moderationService";
import {
  optionalTrimmedString,
  requireEnumValue,
  requireIsoDate,
  requireTrimmedString,
  requireUuid,
} from "../validation/input";
import { AdminOverviewService } from "../services/adminOverviewService";
import { AuditLogService } from "../services/auditLogService";
import { QUEUE_TARGET_TYPES, QueueService } from "../services/queueService";
import { PayoutService } from "../services/payoutService";
import { PrintOperationsService } from "../services/printOperationsService";
import { PrintRequest, PrintRequestStatus } from "../models/PrintRequest";
import { parsePositiveInt, serializePayout } from "./sellerDashboardController";
import { AdminUserRole, AdminUserService } from "../services/adminUserService";
import { Notification } from "../models/Notification";

const USER_ROLES: AdminUserRole[] = ["buyer", "applicant", "seller", "admin"];

export class AdminController {
  private readonly moderationService = new ModerationService();
  private readonly payoutService = new PayoutService();
  private readonly adminOverviewService = new AdminOverviewService();
  private readonly auditLogService = new AuditLogService();
  private readonly queueService = new QueueService();
  private readonly printOperationsService = new PrintOperationsService();
  private readonly adminUserService = new AdminUserService();

  private getAdminId(req: AuthenticatedRequest): string {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }

    return req.userId;
  }

  private getId(req: AuthenticatedRequest, name: "id" | "userId"): string {
    return requireUuid(req.params[name], "Identificador inválido.");
  }

  // Justificativa opcional (ex.: desbloqueio): vazia vira null.
  private getOptionalNote(req: AuthenticatedRequest): string | null {
    const note = req.body?.note;

    if (note === undefined || note === null || note === "") {
      return null;
    }

    if (typeof note !== "string" || note.trim().length > 500) {
      throw new AppError("A observação pode ter no máximo 500 caracteres.", 400);
    }

    return note.trim() || null;
  }

  private getReason(req: AuthenticatedRequest): string {
    const reason = requireTrimmedString(
      req.body.reason,
      "Informe o motivo da decisão.",
    );

    if (reason.length > 500) {
      throw new AppError("O motivo pode ter no máximo 500 caracteres.", 400);
    }

    return reason;
  }

  private parsePositiveInt(value: unknown, fallback: number, max: number) {
    const parsed = typeof value === "string" ? Number(value) : Number.NaN;

    return Number.isInteger(parsed) && parsed >= 1
      ? Math.min(parsed, max)
      : fallback;
  }

  private serializeModel(model: DigitalModel, storeName: string | null = null) {
    const seller = model.get("seller") as User | undefined;

    return {
      ...serializeSellerDigitalModel(model),
      // Em análise com uma análise anterior = reenvio (após recusa ou edição).
      submission:
        model.status === "pending_review"
          ? model.reviewedAt
            ? "resubmission"
            : "first"
          : null,
      seller: seller
        ? {
            id: seller.id,
            name: seller.name,
            storeName,
            email: seller.email,
            sellerAuthorized: seller.sellerAuthorized,
          }
        : null,
    };
  }

  // Números agregados do painel (uma chamada no lugar de ~10 listas).
  public overview = async (_req: AuthenticatedRequest, res: Response) => {
    return res
      .status(200)
      .json({ data: await this.adminOverviewService.getOverview() });
  };

  // Atividade recente: histórico de ações dos administradores.
  public listActivity = async (req: AuthenticatedRequest, res: Response) => {
    const text = (value: unknown, label: string, max = 60) => {
      if (value === undefined || value === "") return undefined;
      if (typeof value !== "string" || value.length > max) {
        throw new AppError(`${label} inválido.`, 400);
      }
      return value;
    };
    const id = (value: unknown, label: string) =>
      value === undefined || value === ""
        ? undefined
        : requireUuid(value, `${label} inválido.`);
    const date = (value: unknown, label: string) =>
      value === undefined || value === ""
        ? undefined
        : requireIsoDate(value, `${label} inválida. Use o formato ISO 8601.`);

    const result = await this.auditLogService.list({
      page: this.parsePositiveInt(req.query.page, 1, 100000),
      limit: this.parsePositiveInt(req.query.limit, 20, 100),
      action: text(req.query.action, "Ação"),
      targetType: text(req.query.targetType, "Tipo de alvo", 40),
      targetId: id(req.query.targetId, "Alvo"),
      actorId: id(req.query.actorId, "Autor"),
      from: date(req.query.from, "Data inicial"),
      to: date(req.query.to, "Data final"),
    });

    return res.status(200).json({
      data: result.items.map((entry) => {
        const actor = entry.get("actor") as User | undefined;

        return {
          id: entry.id,
          action: entry.action,
          summary: entry.summary,
          actor: actor ? { id: actor.id, name: actor.name } : null,
          targetType: entry.targetType,
          targetId: entry.targetId,
          metadata: entry.metadata,
          createdAt: entry.createdAt,
        };
      }),
      pagination: result.pagination,
    });
  };

  // Atribui, reatribui ou libera (assigneeId null) um item das filas.
  public assignQueueItem = async (req: AuthenticatedRequest, res: Response) => {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }

    const targetType = requireEnumValue(
      req.params.targetType,
      QUEUE_TARGET_TYPES,
      "Tipo de fila inválido.",
    );
    const targetId = requireUuid(
      req.params.targetId,
      "Identificador inválido.",
    );

    const raw = (req.body ?? {}).assigneeId;
    let assigneeId: string | null;

    if (raw === null) {
      assigneeId = null;
    } else if (raw === "me") {
      assigneeId = req.userId;
    } else {
      assigneeId = requireUuid(
        raw,
        'Responsável inválido. Use um id, "me" ou null.',
      );
    }

    const result = await this.queueService.assign({
      targetType,
      targetId,
      assigneeId,
      actorId: req.userId,
    });

    return res.status(200).json({ data: result });
  };

  public listModels = async (req: AuthenticatedRequest, res: Response) => {
    // Sem status: fila de análise (compatível com o front antigo); "all" = todos.
    const statusParam =
      typeof req.query.status === "string"
        ? req.query.status
        : "pending_review";
    const status =
      statusParam === "all"
        ? null
        : requireEnumValue(
            statusParam,
            MODERATION_STATUSES,
            "Status inválido.",
          );

    const q =
      typeof req.query.q === "string" && req.query.q.trim()
        ? req.query.q.trim().slice(0, 100)
        : null;

    const category =
      typeof req.query.category === "string" && req.query.category
        ? req.query.category
        : null;

    if (category && !/^[a-z0-9-]{1,60}$/.test(category)) {
      throw new AppError("Categoria inválida.", 400);
    }

    const sort: ModerationSort =
      req.query.sort === undefined
        ? "oldest"
        : requireEnumValue(
            req.query.sort,
            ["oldest", "newest"] as const,
            "Ordenação inválida.",
          );

    const result = await this.moderationService.listModels({
      status,
      q,
      category,
      sort,
      page: this.parsePositiveInt(req.query.page, 1, 100000),
      limit: this.parsePositiveInt(req.query.limit, 20, 100),
    });

    return res.status(200).json({
      data: result.items.map((model) =>
        this.serializeModel(
          model,
          result.storeNames.get(model.sellerId) ?? null,
        ),
      ),
      pagination: result.pagination,
      counts: result.counts,
      pendingOverdue: result.pendingOverdue,
    });
  };

  public getModel = async (req: AuthenticatedRequest, res: Response) => {
    const detail = await this.moderationService.getModelDetail(
      this.getId(req, "id"),
    );
    const { model, application, upload } = detail;
    const seller = model.get("seller") as User | undefined;
    const base = this.serializeModel(model, application?.storeName ?? null);

    return res.status(200).json({
      data: {
        ...base,
        seller:
          base.seller && seller
            ? {
                ...base.seller,
                joinedAt: application?.reviewedAt ?? null,
                createdAt: seller.createdAt,
              }
            : null,
        file: upload
          ? {
              name: upload.originalName,
              sizeBytes: upload.sizeBytes,
              dimensionsMm: upload.analysis?.boundingBoxMm ?? null,
              watertight: upload.analysis?.watertight ?? null,
              triangleCount: upload.analysis?.triangleCount ?? null,
              warnings: upload.analysis?.warnings ?? [],
            }
          : null,
        sellerStats: detail.sellerStats,
        openReports: detail.openReports,
        history: detail.history.map((entry) => {
          const actor = entry.get("actor") as User | undefined;

          return {
            id: entry.id,
            action: entry.action,
            summary: entry.summary,
            actor: actor ? { id: actor.id, name: actor.name } : null,
            metadata: entry.metadata,
            createdAt: entry.createdAt,
          };
        }),
      },
    });
  };

  public getPrintRequest = async (req: AuthenticatedRequest, res: Response) => {
    const request = await this.printOperationsService.getById(
      this.getId(req, "id"),
    );

    return res.status(200).json({ data: this.serializePrintRequest(request) });
  };

  public getModelFile = async (req: AuthenticatedRequest, res: Response) => {
    const result = await this.moderationService.getFileUrl(
      this.getId(req, "id"),
    );

    return res.status(200).json({ data: result });
  };

  public approveModel = async (req: AuthenticatedRequest, res: Response) => {
    const note = optionalTrimmedString(
      req.body?.note,
      500,
      "A observação pode ter no máximo 500 caracteres.",
    );

    const model = await this.moderationService.approve(
      this.getId(req, "id"),
      this.getAdminId(req),
      note,
    );

    return res.status(200).json({ data: this.serializeModel(model) });
  };

  public rejectModel = async (req: AuthenticatedRequest, res: Response) => {
    const model = await this.moderationService.reject(
      this.getId(req, "id"),
      this.getAdminId(req),
      this.getReason(req),
    );

    return res.status(200).json({ data: this.serializeModel(model) });
  };

  public suspendModel = async (req: AuthenticatedRequest, res: Response) => {
    const model = await this.moderationService.suspend(
      this.getId(req, "id"),
      this.getAdminId(req),
      this.getReason(req),
    );

    return res.status(200).json({ data: this.serializeModel(model) });
  };

  public restoreModel = async (req: AuthenticatedRequest, res: Response) => {
    const model = await this.moderationService.restore(
      this.getId(req, "id"),
      this.getAdminId(req),
    );

    return res.status(200).json({ data: this.serializeModel(model) });
  };

  public revokeSeller = async (req: AuthenticatedRequest, res: Response) => {
    const user = await this.moderationService.revokeSeller(
      this.getAdminId(req),
      this.getId(req, "userId"),
      this.getReason(req),
    );

    return res.status(200).json({
      data: { id: user.id, sellerAuthorized: user.sellerAuthorized },
    });
  };

  public restoreSeller = async (req: AuthenticatedRequest, res: Response) => {
    const user = await this.moderationService.restoreSeller(
      this.getAdminId(req),
      this.getId(req, "userId"),
    );

    return res.status(200).json({
      data: { id: user.id, sellerAuthorized: user.sellerAuthorized },
    });
  };

  public blockUser = async (req: AuthenticatedRequest, res: Response) => {
    const user = await this.moderationService.blockUser(
      this.getAdminId(req),
      this.getId(req, "userId"),
      this.getReason(req),
    );

    return res.status(200).json({
      data: { id: user.id, blockedAt: user.blockedAt },
    });
  };

  public unblockUser = async (req: AuthenticatedRequest, res: Response) => {
    const user = await this.moderationService.unblockUser(
      this.getAdminId(req),
      this.getId(req, "userId"),
      this.getOptionalNote(req),
    );

    return res.status(200).json({
      data: { id: user.id, blockedAt: user.blockedAt },
    });
  };

  public setUserAdmin = async (req: AuthenticatedRequest, res: Response) => {
    const { isAdmin } = (req.body ?? {}) as { isAdmin?: unknown };

    if (typeof isAdmin !== "boolean") {
      throw new AppError("Informe isAdmin como verdadeiro ou falso.", 400);
    }

    const user = await this.moderationService.setAdmin(
      this.getAdminId(req),
      this.getId(req, "userId"),
      isAdmin,
    );

    return res.status(200).json({ data: { id: user.id, isAdmin: user.isAdmin } });
  };

  private serializeAdminUser(user: User) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      sellerAuthorized: user.sellerAuthorized,
      isAdmin: user.isAdmin,
      blockedAt: user.blockedAt,
      blockedReason: user.blockedReason,
      createdAt: user.createdAt,
      hasPendingApplication: Boolean(user.get("hasPendingApplication")),
      hasApprovedApplication: Boolean(user.get("hasApprovedApplication")),
    };
  }

  public listUsers = async (req: AuthenticatedRequest, res: Response) => {
    const q =
      typeof req.query.q === "string" && req.query.q.trim()
        ? req.query.q.trim().slice(0, 100)
        : null;

    const role =
      typeof req.query.role === "string"
        ? requireEnumValue(req.query.role, USER_ROLES, "Papel inválido.")
        : null;

    const result = await this.adminUserService.list({
      q,
      role,
      page: this.parsePositiveInt(req.query.page, 1, 100000),
      limit: this.parsePositiveInt(req.query.limit, 20, 100),
    });

    return res.status(200).json({
      data: result.items.map((user) => this.serializeAdminUser(user)),
      pagination: result.pagination,
    });
  };

  public getUser = async (req: AuthenticatedRequest, res: Response) => {
    const detail = await this.adminUserService.getById(
      this.getId(req, "userId"),
    );

    return res.status(200).json({
      data: {
        ...this.serializeAdminUser(detail.user),
        sellerApplication: detail.application
          ? {
              id: detail.application.id,
              storeName: detail.application.storeName,
              status: detail.application.status,
              createdAt: detail.application.createdAt,
            }
          : null,
        recentModels: detail.recentModels.map((model) => ({
          id: model.id,
          title: model.title,
          status: model.status,
          createdAt: model.createdAt,
        })),
        modelCounts: detail.modelCounts,
        activity: detail.activity,
        moderationHistory: detail.history.map((event: Notification) => {
          const actor = event.get("actor") as User | undefined;
          return {
            id: event.id,
            type: event.type,
            data: event.data,
            actor: actor ? { id: actor.id, name: actor.name } : null,
            createdAt: event.createdAt,
          };
        }),
      },
    });
  };

  public getPayoutSummary = async (
    _req: AuthenticatedRequest,
    res: Response,
  ) => {
    const { rows, stats } = await this.payoutService.getSummary();

    return res.status(200).json({ data: rows, stats });
  };

  public getPayoutSeller = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const detail = await this.payoutService.getSellerDetail(
      this.getId(req, "userId"),
    );
    const { seller, profile } = detail;

    return res.status(200).json({
      data: {
        seller: { id: seller.id, name: seller.name, email: seller.email },
        pix: profile
          ? { type: profile.pixKeyType, key: profile.pixKey }
          : null,
        availableCents: detail.availableCents,
        pendingCents: detail.pendingCents,
        nextReleaseAt: detail.nextReleaseAt,
        orderCount: detail.orderCount,
        commissionBps: detail.commissionBps,
        items: detail.items,
        history: detail.history.map((payout) => ({
          id: payout.id,
          amountCents: payout.amountCents,
          paidAt: payout.paidAt,
          paidByName:
            (payout.get("paidByUser") as User | undefined)?.name ?? null,
        })),
      },
    });
  };

  public exportPayouts = async (req: AuthenticatedRequest, res: Response) => {
    const sellerId =
      typeof req.query.sellerId === "string"
        ? requireUuid(req.query.sellerId, "Identificador do vendedor inválido.")
        : undefined;

    const csv = await this.payoutService.exportHistoryCsv(sellerId);

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="repasses-fabrix.csv"',
    );

    return res.status(200).send(csv);
  };

  public createPayout = async (req: AuthenticatedRequest, res: Response) => {
    const sellerId = requireUuid(
      req.body.sellerId,
      "O identificador do vendedor é inválido.",
    );

    const expectedAmountCents = req.body.expectedAmountCents;

    if (!Number.isInteger(expectedAmountCents) || expectedAmountCents < 1) {
      throw new AppError(
        "Informe expectedAmountCents com o valor, em centavos, que você pagou.",
        400,
      );
    }

    const note =
      typeof req.body.note === "string" && req.body.note.trim()
        ? req.body.note.trim().slice(0, 500)
        : null;

    const payout = await this.payoutService.createPayout(
      this.getAdminId(req),
      sellerId,
      expectedAmountCents,
      note,
    );

    return res.status(201).json({ data: serializePayout(payout) });
  };

  public listPayouts = async (req: AuthenticatedRequest, res: Response) => {
    const sellerId =
      typeof req.query.sellerId === "string"
        ? requireUuid(req.query.sellerId, "Identificador do vendedor inválido.")
        : undefined;

    const result = await this.payoutService.getAdminHistory(
      sellerId,
      parsePositiveInt(req.query.page, 1, 100000),
      parsePositiveInt(req.query.limit, 20, 100),
    );

    return res.status(200).json({
      data: result.items.map((payout) => {
        const seller = payout.get("seller") as User | undefined;
        return {
          ...serializePayout(payout),
          seller: seller
            ? { id: seller.id, name: seller.name, email: seller.email }
            : null,
        };
      }),
      pagination: result.pagination,
    });
  };

  // ---------- Impressão 3D (operação) ----------

  private serializePrintRequest(request: PrintRequest) {
    const user = request.get("user") as User | undefined;
    const digitalModel = request.get("digitalModel") as
      | DigitalModel
      | undefined;

    return {
      id: request.id,
      status: request.status,
      user: user
        ? { id: user.id, name: user.name, email: user.email }
        : { id: request.userId },
      digitalModel: digitalModel
        ? {
            id: digitalModel.id,
            title: digitalModel.title,
            thumbnailUrl: digitalModel.thumbnailUrl,
          }
        : null,
      hasCustomFile: Boolean(request.customFileKey),
      material: request.material,
      color: request.color,
      infillPercentage: request.infillPercentage,
      layerHeightMm: Number(request.layerHeightMm),
      quantity: request.quantity,
      notes: request.notes,
      shippingAddress: request.shippingAddress,
      shippingTo: request.shippingTo,
      shippingCents: request.shippingCents,
      shippingDays: request.shippingDays,
      shippingRegion: request.shippingRegion,
      analysis: request.analysis,
      scalePercent: Number(request.scalePercent),
      finalSizeMm: request.finalSizeMm,
      volumeCm3: request.volumeCm3 === null ? null : Number(request.volumeCm3),
      trackingCode: request.trackingCode,
      estimatedPriceCents: request.estimatedPriceCents,
      quotedPriceCents: request.quotedPriceCents,
      operatorNote: request.operatorNote,
      paidAt: request.paidAt,
      refundedAt: request.refundedAt,
      createdAt: request.createdAt,
      updatedAt: request.updatedAt,
    };
  }

  public listPrintRequests = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const statuses: PrintRequestStatus[] = [
      "requested",
      "quoted",
      "paid",
      "in_production",
      "shipped",
      "delivered",
      "canceled",
    ];

    const status =
      typeof req.query.status === "string"
        ? requireEnumValue(req.query.status, statuses, "Status inválido.")
        : "requested";

    const result = await this.printOperationsService.list(
      status,
      parsePositiveInt(req.query.page, 1, 100000),
      parsePositiveInt(req.query.limit, 20, 100),
    );

    return res.status(200).json({
      data: result.items.map((item) => this.serializePrintRequest(item)),
      pagination: result.pagination,
    });
  };

  public getPrintRequestFile = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const result = await this.printOperationsService.getFileUrl(
      this.getId(req, "id"),
    );

    return res.status(200).json({ data: result });
  };

  public quotePrintRequest = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const { priceCents, note } = req.body;

    if (
      priceCents !== undefined &&
      (!Number.isInteger(priceCents) ||
        priceCents < 0 ||
        priceCents > 100000000)
    ) {
      throw new AppError(
        "priceCents deve ser um inteiro em centavos, entre 0 e 100000000.",
        400,
      );
    }

    const request = await this.printOperationsService.quote(
      this.getId(req, "id"),
      this.getAdminId(req),
      priceCents,
      typeof note === "string" && note.trim()
        ? note.trim().slice(0, 1000)
        : null,
    );

    return res.status(200).json({ data: this.serializePrintRequest(request) });
  };

  public startPrintProduction = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const request = await this.printOperationsService.startProduction(
      this.getId(req, "id"),
      this.getAdminId(req),
    );

    return res.status(200).json({ data: this.serializePrintRequest(request) });
  };

  public shipPrintRequest = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const trackingCode = requireTrimmedString(
      req.body.trackingCode,
      "Informe o código de rastreio.",
    );

    if (trackingCode.length > 100) {
      throw new AppError(
        "O código de rastreio pode ter no máximo 100 caracteres.",
        400,
      );
    }

    const request = await this.printOperationsService.ship(
      this.getId(req, "id"),
      this.getAdminId(req),
      trackingCode,
    );

    return res.status(200).json({ data: this.serializePrintRequest(request) });
  };

  public deliverPrintRequest = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const request = await this.printOperationsService.deliver(
      this.getId(req, "id"),
      this.getAdminId(req),
    );

    return res.status(200).json({ data: this.serializePrintRequest(request) });
  };

  public cancelPrintRequest = async (
    req: AuthenticatedRequest,
    res: Response,
  ) => {
    const request = await this.printOperationsService.cancel(
      this.getId(req, "id"),
      this.getAdminId(req),
      this.getReason(req),
    );

    return res.status(200).json({ data: this.serializePrintRequest(request) });
  };
}
