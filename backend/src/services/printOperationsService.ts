import { Transaction } from "sequelize";
import path from "node:path";
import { sequelize } from "../config/database";
import { AppError } from "../errors/AppError";
import { DigitalModel } from "../models/DigitalModel";
import { PrintRequest, PrintRequestStatus } from "../models/PrintRequest";
import { User } from "../models/User";
import { storageProvider } from "../providers/StorageProvider/implementations/S3StorageProvider";
import { PaginatedResult } from "./digitalModelService";
import { AuditLogService, type AuditAction } from "./auditLogService";
import { NotificationService } from "./notificationService";
import { PrintPaymentService } from "./printPaymentService";
import { logStripeEvent, refundPaymentIntent } from "./stripeHelpers";

const MIN_QUOTE_CENTS = 50;

interface TransitionOptions {
  allowedFrom: PrintRequestStatus[];
  to: PrintRequestStatus;
  patch?: Partial<{
    operatorNote: string | null;
    trackingCode: string | null;
    quotedPriceCents: number | null;
  }>;
}

// Ação de auditoria de cada etapa de produção (cotação e cancelamento têm método próprio).
const TRANSITION_ACTIONS: Partial<Record<PrintRequestStatus, AuditAction>> = {
  in_production: "print_request.production_started",
  shipped: "print_request.shipped",
  delivered: "print_request.delivered",
};

export class PrintOperationsService {
  private readonly notificationService = new NotificationService();
  private readonly auditLogService = new AuditLogService();
  private readonly printPaymentService = new PrintPaymentService();

  public async list(
    status: PrintRequestStatus,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<PrintRequest>> {
    const { count, rows } = await PrintRequest.findAndCountAll({
      where: { status },
      include: [
        { model: User, as: "user", attributes: ["id", "name", "email"] },
        {
          model: DigitalModel,
          as: "digitalModel",
          attributes: ["id", "title", "thumbnailUrl"],
        },
      ],
      // Fila: o mais antigo primeiro.
      order: [["createdAt", "ASC"]],
      limit,
      offset: (page - 1) * limit,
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

  public async getById(id: string): Promise<PrintRequest> {
    const request = await PrintRequest.findByPk(id, {
      include: [
        { model: User, as: "user", attributes: ["id", "name", "email"] },
        {
          model: DigitalModel,
          as: "digitalModel",
          attributes: ["id", "title", "thumbnailUrl"],
        },
      ],
    });

    if (!request) {
      throw new AppError("Solicitação de impressão não encontrada.", 404);
    }

    return request;
  }

  // Arquivo a imprimir: o do cliente ou o do modelo da plataforma.
  public async getFileUrl(id: string) {
    const request = await PrintRequest.findByPk(id, {
      include: [
        { model: DigitalModel, as: "digitalModel", attributes: ["fileKey"] },
      ],
    });

    if (!request) {
      throw new AppError("Solicitação de impressão não encontrada.", 404);
    }

    const model = request.get("digitalModel") as DigitalModel | undefined;
    const fileKey = request.customFileKey ?? model?.fileKey;

    if (!fileKey) {
      throw new AppError("Esta solicitação não tem arquivo associado.", 404);
    }

    const downloadUrl = await storageProvider.getDownloadUrl(
      fileKey,
      900,
      `impressao-${request.id}${path.extname(fileKey)}`,
    );

    return { printRequestId: request.id, downloadUrl };
  }

  // Define o preço final da impressão (sem frete: o frete do pedido é somado
  // na cobrança). Sem priceCents usa a estimativa.
  public async quote(
    id: string,
    adminId: string,
    priceCents: number | undefined,
    note: string | null,
  ) {
    let replacedSessionId: string | null = null;

    const request = await sequelize.transaction(async (transaction) => {
      const found = await this.lock(id, transaction);

      if (!["requested", "quoted"].includes(found.status)) {
        throw new AppError(
          `Não é possível cotar uma solicitação com status "${found.status}".`,
          409,
        );
      }

      const finalPrice = priceCents ?? found.estimatedPriceCents;

      if (finalPrice < MIN_QUOTE_CENTS) {
        throw new AppError("O valor mínimo da cotação é R$ 0,50.", 400);
      }

      // Recotar invalida a sessão de pagamento que estava aberta.
      replacedSessionId = found.stripeSessionId;

      await found.update(
        {
          status: "quoted",
          quotedPriceCents: finalPrice,
          operatorNote: note,
          stripeSessionId: null,
        },
        { transaction },
      );

      await this.auditLogService.record(
        {
          actorId: adminId,
          action: "print_request.quoted",
          targetType: "print_request",
          targetId: found.id,
          metadata: {
            quotedPriceCents: finalPrice,
            shippingCents: found.shippingCents,
            note,
          },
        },
        transaction,
      );

      return found;
    });

    await this.printPaymentService.expireOpenSession(replacedSessionId);
    await this.afterChange(request, adminId, {
      quotedPriceCents: request.quotedPriceCents,
      note,
    });

    return request;
  }

  public startProduction(id: string, adminId: string) {
    return this.transition(id, adminId, {
      allowedFrom: ["paid"],
      to: "in_production",
    });
  }

  public ship(id: string, adminId: string, trackingCode: string) {
    return this.transition(id, adminId, {
      allowedFrom: ["in_production"],
      to: "shipped",
      patch: { trackingCode },
    });
  }

  public deliver(id: string, adminId: string) {
    return this.transition(id, adminId, {
      allowedFrom: ["shipped"],
      to: "delivered",
    });
  }

  // Cancelamento pela operação. Se já estava paga, devolve o dinheiro antes
  // de cancelar: sem estorno bem-sucedido a solicitação continua como está.
  public async cancel(id: string, adminId: string, reason: string) {
    let sessionToExpire: string | null = null;

    const request = await sequelize.transaction(async (transaction) => {
      const found = await this.lock(id, transaction);

      if (!["requested", "quoted", "paid"].includes(found.status)) {
        throw new AppError(
          `Não é possível cancelar uma solicitação com status "${found.status}".`,
          409,
        );
      }

      const wasPaid = found.status === "paid";

      if (wasPaid) {
        if (!found.stripePaymentIntentId) {
          throw new AppError(
            "Pagamento sem referência do Stripe: faça o estorno manualmente.",
            409,
          );
        }

        const refunded = await refundPaymentIntent(
          found.stripePaymentIntentId,
          { printRequestId: found.id, adminId },
        );

        if (!refunded) {
          throw new AppError(
            "Não foi possível estornar o pagamento no Stripe. A solicitação não foi cancelada.",
            502,
          );
        }
      }

      sessionToExpire = found.stripeSessionId;

      await found.update(
        {
          status: "canceled",
          operatorNote: reason,
          ...(wasPaid ? { refundedAt: new Date() } : {}),
        },
        { transaction },
      );

      await this.auditLogService.record(
        {
          actorId: adminId,
          action: "print_request.canceled",
          targetType: "print_request",
          targetId: found.id,
          metadata: { reason, refunded: wasPaid },
        },
        transaction,
      );

      return found;
    });

    await this.printPaymentService.expireOpenSession(sessionToExpire);
    await this.afterChange(request, adminId, { reason });

    return request;
  }

  private async lock(id: string, transaction: Transaction) {
    const request = await PrintRequest.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!request) {
      throw new AppError("Solicitação de impressão não encontrada.", 404);
    }

    return request;
  }

  private async transition(
    id: string,
    adminId: string,
    options: TransitionOptions,
  ) {
    const request = await sequelize.transaction(async (transaction) => {
      const found = await this.lock(id, transaction);

      if (!options.allowedFrom.includes(found.status)) {
        throw new AppError(
          `Esta ação não é permitida para uma solicitação com status "${found.status}".`,
          409,
        );
      }

      await found.update(
        { status: options.to, ...options.patch },
        { transaction },
      );

      await this.auditLogService.record(
        {
          actorId: adminId,
          action: TRANSITION_ACTIONS[options.to] as AuditAction,
          targetType: "print_request",
          targetId: found.id,
          metadata: {
            from: options.allowedFrom,
            to: options.to,
            ...(found.trackingCode && options.to === "shipped"
              ? { trackingCode: found.trackingCode }
              : {}),
          },
        },
        transaction,
      );

      return found;
    });

    await this.afterChange(request, adminId, {
      trackingCode: request.trackingCode,
    });

    return request;
  }

  // A mudança já foi gravada: log de auditoria e aviso ao cliente (a falha da
  // notificação nunca desfaz nada).
  private async afterChange(
    request: PrintRequest,
    adminId: string,
    details: Record<string, unknown>,
  ) {
    logStripeEvent("info", "print_request_status_changed", {
      printRequestId: request.id,
      adminId,
      status: request.status,
    });

    await this.notificationService.create({
      recipientId: request.userId,
      actorId: adminId,
      type: "print_request_updated",
      entityType: "print_request",
      entityId: request.id,
      data: { status: request.status, ...details },
    });
  }
}
