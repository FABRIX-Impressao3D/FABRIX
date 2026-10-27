import path from "node:path";
import { sequelize } from "../config/database";
import { AppError } from "../errors/AppError";
import { Category } from "../models/Category";
import { DigitalModel, DigitalModelStatus } from "../models/DigitalModel";
import { NotificationType } from "../models/Notification";
import { SellerApplication } from "../models/SellerApplication";
import { User } from "../models/User";
import { storageProvider } from "../providers/StorageProvider/implementations/S3StorageProvider";
import { PaginatedResult } from "./digitalModelService";
import { AuditLogService, type AuditAction } from "./auditLogService";
import { NotificationService } from "./notificationService";

const logAudit = (event: string, details: Record<string, unknown>) => {
  console.log(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: "info",
      event,
      ...details,
    }),
  );
};

// Ação de auditoria de cada decisão sobre modelo (a chave é o tipo da notificação).
const MODEL_ACTIONS: Partial<Record<NotificationType, AuditAction>> = {
  model_approved: "model.approved",
  model_rejected: "model.rejected",
  model_suspended: "model.suspended",
  model_restored: "model.restored",
};

export class ModerationService {
  private readonly notificationService = new NotificationService();
  private readonly auditLogService = new AuditLogService();

  public async listModels(
    status: DigitalModelStatus,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<DigitalModel>> {
    const { count, rows } = await DigitalModel.findAndCountAll({
      where: { status },
      include: [
        {
          model: User,
          as: "seller",
          attributes: ["id", "name", "email", "sellerAuthorized"],
        },
        {
          model: Category,
          as: "categories",
          attributes: ["id", "name", "slug"],
          through: { attributes: [] },
        },
      ],
      // Fila: o mais antigo primeiro.
      order: [["createdAt", "ASC"]],
      limit,
      offset: (page - 1) * limit,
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

  // O revisor precisa abrir o arquivo antes de aprovar.
  public async getFileUrl(id: string) {
    const model = await DigitalModel.findByPk(id);

    if (!model) {
      throw new AppError("Modelo digital não encontrado.", 404);
    }

    const downloadUrl = await storageProvider.getDownloadUrl(
      model.fileKey,
      900,
      `revisao-${model.id}${path.extname(model.fileKey)}`,
    );

    return { digitalModelId: model.id, title: model.title, downloadUrl };
  }

  public approve(id: string, adminId: string) {
    return this.transition(
      id,
      adminId,
      ["pending_review"],
      "published",
      null,
      "model_approved",
    );
  }

  public reject(id: string, adminId: string, reason: string) {
    return this.transition(
      id,
      adminId,
      ["pending_review"],
      "rejected",
      reason,
      "model_rejected",
    );
  }

  public suspend(id: string, adminId: string, reason: string) {
    return this.transition(
      id,
      adminId,
      ["published"],
      "suspended",
      reason,
      "model_suspended",
    );
  }

  public restore(id: string, adminId: string) {
    return this.transition(
      id,
      adminId,
      ["suspended"],
      "published",
      null,
      "model_restored",
    );
  }

  public async revokeSeller(
    adminId: string,
    userId: string,
    reason: string,
  ): Promise<User> {
    if (adminId === userId) {
      throw new AppError("Você não pode revogar a própria autorização.", 400);
    }

    const user = await User.findByPk(userId);

    if (!user) {
      throw new AppError("Usuário não encontrado.", 404);
    }

    if (!user.sellerAuthorized) {
      throw new AppError("Este usuário não é um vendedor autorizado.", 400);
    }

    // Os modelos não são alterados: catálogo, carrinho, checkout e pagamento
    // já ignoram modelos de vendedores sem autorização.
    await sequelize.transaction(async (transaction) => {
      await user.update({ sellerAuthorized: false }, { transaction });
      await this.auditLogService.record(
        {
          actorId: adminId,
          action: "seller.revoked",
          targetType: "user",
          targetId: user.id,
          metadata: { reason },
        },
        transaction,
      );
    });

    logAudit("seller_revoked", { adminId, userId, reason });
    await this.notify(user.id, adminId, "seller_revoked", user.id, { reason });

    return user;
  }

  public async restoreSeller(adminId: string, userId: string): Promise<User> {
    const user = await User.findByPk(userId);

    if (!user) {
      throw new AppError("Usuário não encontrado.", 404);
    }

    if (user.sellerAuthorized) {
      throw new AppError("Este usuário já é um vendedor autorizado.", 400);
    }

    const approvedApplication = await SellerApplication.findOne({
      where: { userId, status: "approved" },
    });

    if (!approvedApplication) {
      throw new AppError(
        "Este usuário nunca foi aprovado como vendedor. Aprove uma solicitação.",
        400,
      );
    }

    await sequelize.transaction(async (transaction) => {
      await user.update({ sellerAuthorized: true }, { transaction });
      await this.auditLogService.record(
        {
          actorId: adminId,
          action: "seller.restored",
          targetType: "user",
          targetId: user.id,
        },
        transaction,
      );
    });

    logAudit("seller_restored", { adminId, userId });
    await this.notify(user.id, adminId, "seller_restored", user.id, {});

    return user;
  }

  // Promove ou rebaixa um administrador. Trava todas as linhas de admin na
  // transação: duas decisões simultâneas (A rebaixa B e B rebaixa A) não
  // deixam o sistema sem nenhum administrador.
  public async setAdmin(
    adminId: string,
    userId: string,
    makeAdmin: boolean,
  ): Promise<User> {
    if (adminId === userId) {
      throw new AppError(
        "Você não pode alterar o seu próprio acesso de administrador.",
        400,
      );
    }

    const user = await sequelize.transaction(async (transaction) => {
      const admins = await User.findAll({
        where: { isAdmin: true },
        attributes: ["id"],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!admins.some((admin) => admin.id === adminId)) {
        throw new AppError(
          "Acesso negado. Apenas administradores podem executar esta ação.",
          403,
        );
      }

      const target = await User.findByPk(userId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!target) {
        throw new AppError("Usuário não encontrado.", 404);
      }

      if (target.isAdmin === makeAdmin) {
        throw new AppError(
          makeAdmin
            ? "Este usuário já é administrador."
            : "Este usuário não é administrador.",
          409,
        );
      }

      // Quem pede é admin e é outra pessoa, então sempre sobra pelo menos um.
      await target.update({ isAdmin: makeAdmin }, { transaction });
      await this.auditLogService.record(
        {
          actorId: adminId,
          action: makeAdmin ? "admin.granted" : "admin.revoked",
          targetType: "user",
          targetId: target.id,
        },
        transaction,
      );

      return target;
    });

    logAudit(makeAdmin ? "admin_granted" : "admin_revoked", { adminId, userId });
    await this.notify(
      user.id,
      adminId,
      makeAdmin ? "admin_granted" : "admin_revoked",
      user.id,
      {},
    );

    return user;
  }

  private async transition(
    id: string,
    adminId: string,
    allowedFrom: DigitalModelStatus[],
    to: DigitalModelStatus,
    note: string | null,
    notificationType: NotificationType,
  ): Promise<DigitalModel> {
    const model = await sequelize.transaction(async (transaction) => {
      // Trava o modelo: duas decisões simultâneas não se atropelam.
      const found = await DigitalModel.findByPk(id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!found) {
        throw new AppError("Modelo digital não encontrado.", 404);
      }

      if (!allowedFrom.includes(found.status)) {
        throw new AppError(
          `Esta ação não é permitida para um modelo com status "${found.status}".`,
          409,
        );
      }

      const previousStatus = found.status;

      await found.update(
        {
          status: to,
          reviewNote: note,
          reviewedBy: adminId,
          reviewedAt: new Date(),
        },
        { transaction },
      );

      await this.auditLogService.record(
        {
          actorId: adminId,
          action: MODEL_ACTIONS[notificationType] as AuditAction,
          targetType: "digital_model",
          targetId: found.id,
          metadata: { from: previousStatus, to, note },
        },
        transaction,
      );

      return found;
    });

    logAudit("model_moderated", {
      adminId,
      digitalModelId: model.id,
      status: to,
      note,
    });

    await this.notify(model.sellerId, adminId, notificationType, model.id, {
      title: model.title,
      reason: note,
    });

    return model;
  }

  // A decisão já foi gravada: falha ao notificar não pode virar erro 500.
  private async notify(
    recipientId: string,
    actorId: string,
    type: NotificationType,
    entityId: string,
    data: Record<string, unknown>,
  ): Promise<void> {
    try {
      await this.notificationService.create({
        recipientId,
        actorId,
        type,
        entityType:
          type.startsWith("seller_") || type.startsWith("admin_")
            ? "user"
            : "digital_model",
        entityId,
        data,
      });
    } catch (error) {
      console.error(
        JSON.stringify({
          timestamp: new Date().toISOString(),
          level: "error",
          event: "moderation_notification_failed",
          recipientId,
          type,
          error: error instanceof Error ? error.message : error,
        }),
      );
    }
  }
}
