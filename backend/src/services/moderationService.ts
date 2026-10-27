import path from "node:path";
import { col, fn, literal, Op, type WhereOptions } from "sequelize";
import { sequelize } from "../config/database";
import { env } from "../config/env";
import { AppError } from "../errors/AppError";
import { AdminAuditLog } from "../models/AdminAuditLog";
import { Category } from "../models/Category";
import { ContentReport } from "../models/ContentReport";
import { DigitalModel, DigitalModelStatus } from "../models/DigitalModel";
import { NotificationType } from "../models/Notification";
import { SellerApplication } from "../models/SellerApplication";
import { Upload } from "../models/Upload";
import { User } from "../models/User";
import { mailProvider } from "../providers/MailProvider/implementations/NodemailerMailProvider";
import {
  buildAccountBlockedEmail,
  buildAccountUnblockedEmail,
} from "../providers/MailProvider/templates/accountBlockEmails";
import { disconnectUserSockets } from "../realtime/socketServer";
import { storageProvider } from "../providers/StorageProvider/implementations/S3StorageProvider";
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

// Situações que aparecem na fila de moderação (rascunho e arquivado ficam de fora).
const QUEUE_STATUSES = [
  "pending_review",
  "published",
  "rejected",
  "suspended",
] as const satisfies readonly DigitalModelStatus[];

// Modelo esperando análise há mais que isso é destacado no resumo.
const OVERDUE_HOURS = 48;

const startOfMonth = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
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

  // Texto digitado na busca: % e _ valem como letras.
  private likePattern(value: string): string {
    return `%${value.replace(/[\\%_]/g, "\\$&")}%`;
  }

  public async listModels(
    filters: {
      status: DigitalModelStatus | "all";
      search: string | null;
      category: string | null;
      sort: "oldest" | "newest";
    },
    page: number,
    limit: number,
  ) {
    const conditions: WhereOptions[] = [];

    if (filters.search) {
      const pattern = sequelize.escape(this.likePattern(filters.search));

      conditions.push(
        literal(
          `("DigitalModel"."title" ILIKE ${pattern} OR "DigitalModel"."seller_id" IN (SELECT id FROM users WHERE name ILIKE ${pattern}))`,
        ),
      );
    }

    if (filters.category) {
      conditions.push(
        literal(
          `"DigitalModel"."id" IN (SELECT dmc.digital_model_id FROM digital_model_categories dmc JOIN categories c ON c.id = dmc.category_id WHERE c.slug = ${sequelize.escape(filters.category)})`,
        ),
      );
    }

    const shared = { [Op.and]: conditions };
    const direction = filters.sort === "newest" ? "DESC" : "ASC";

    const [{ count, rows }, grouped, publishedThisMonth, overdue] =
      await Promise.all([
        DigitalModel.findAndCountAll({
          where: {
            [Op.and]: [
              shared,
              filters.status === "all"
                ? { status: { [Op.in]: QUEUE_STATUSES } }
                : { status: filters.status },
            ],
          },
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
          // Fila: por padrão o mais antigo primeiro.
          order: [
            ["createdAt", direction],
            ["id", "ASC"],
          ],
          limit,
          offset: (page - 1) * limit,
          distinct: true,
        }),
        // Contagens das abas: respeitam busca e categoria, não a aba escolhida.
        DigitalModel.findAll({
          attributes: ["status", [fn("COUNT", col("id")), "total"]],
          where: { [Op.and]: [shared, { status: { [Op.in]: QUEUE_STATUSES } }] },
          group: ["status"],
          raw: true,
        }) as unknown as Promise<{ status: DigitalModelStatus; total: string }[]>,
        DigitalModel.count({
          where: {
            status: "published",
            reviewedAt: { [Op.gte]: startOfMonth() },
          },
        }),
        DigitalModel.count({
          where: {
            status: "pending_review",
            createdAt: { [Op.lt]: new Date(Date.now() - OVERDUE_HOURS * 3600_000) },
          },
        }),
      ]);

    const counts: Record<(typeof QUEUE_STATUSES)[number], number> = {
      pending_review: 0,
      published: 0,
      rejected: 0,
      suspended: 0,
    };

    for (const row of grouped) {
      counts[row.status as keyof typeof counts] = Number(row.total);
    }

    // Quem decidiu: um lote só para a página.
    const reviewerIds = [
      ...new Set(rows.map((row) => row.reviewedBy).filter(Boolean)),
    ] as string[];
    const reviewers = reviewerIds.length
      ? await User.findAll({
          where: { id: reviewerIds },
          attributes: ["id", "name"],
        })
      : [];

    return {
      items: rows,
      reviewers: new Map(reviewers.map((user) => [user.id, user.name])),
      counts,
      summary: { publishedThisMonth, overdue, overdueHours: OVERDUE_HOURS },
      pagination: {
        page,
        limit,
        totalItems: count,
        totalPages: Math.ceil(count / limit),
      },
    };
  }

  // Página de análise: modelo, arquivo e verificação, criador e histórico.
  public async getDetail(id: string) {
    const model = await DigitalModel.findByPk(id, {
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
    });

    if (!model) {
      throw new AppError("Modelo digital não encontrado.", 404);
    }

    const [upload, application, publishedCount, upheldReports, logs] =
      await Promise.all([
        Upload.findOne({ where: { fileKey: model.fileKey } }),
        SellerApplication.findOne({
          where: { userId: model.sellerId, status: "approved" },
          order: [["reviewedAt", "DESC"]],
        }),
        DigitalModel.count({
          where: { sellerId: model.sellerId, status: "published" },
        }),
        ContentReport.count({
          where: {
            targetType: "model",
            status: "reviewed",
            targetId: {
              [Op.in]: literal(
                `(SELECT id FROM digital_models WHERE seller_id = ${sequelize.escape(model.sellerId)})`,
              ),
            },
          },
        }),
        AdminAuditLog.findAll({
          where: { targetType: "digital_model", targetId: model.id },
          include: [{ model: User, as: "actor", attributes: ["id", "name"] }],
          order: [["createdAt", "ASC"]],
        }),
      ]);

    const reviewer = model.reviewedBy
      ? await User.findByPk(model.reviewedBy, { attributes: ["id", "name"] })
      : null;

    return {
      model,
      reviewerName: reviewer?.name ?? null,
      upload,
      creator: {
        storeName: application?.storeName ?? null,
        sellerSince: application?.reviewedAt ?? null,
        publishedCount,
        upheldReports,
      },
      history: logs.map((log) => ({
        id: log.id,
        at: log.createdAt,
        summary: log.summary,
        actor: (log.get("actor") as User | null)?.name ?? null,
        note:
          typeof log.metadata?.note === "string"
            ? log.metadata.note
            : typeof log.metadata?.reason === "string"
              ? log.metadata.reason
              : null,
      })),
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

    if (user.blockedAt) {
      throw new AppError(
        "Esta conta está bloqueada: desbloqueie antes de restaurar o vendedor.",
        400,
      );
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

  // Bloqueia a conta: não entra, não renova a sessão e, se era vendedor, perde
  // o papel (os modelos saem das vendas). Nada é apagado; o desbloqueio devolve
  // o papel de vendedor tirado por aqui.
  public async blockUser(
    adminId: string,
    userId: string,
    reason: string,
  ): Promise<User> {
    if (adminId === userId) {
      throw new AppError("Você não pode bloquear a própria conta.", 400);
    }

    const user = await sequelize.transaction(async (transaction) => {
      const target = await User.findByPk(userId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!target) {
        throw new AppError("Usuário não encontrado.", 404);
      }

      if (target.isAdmin) {
        throw new AppError(
          "Administradores não podem ser bloqueados: remova o acesso de administrador antes.",
          400,
        );
      }

      if (target.blockedAt) {
        throw new AppError("Esta conta já está bloqueada.", 409);
      }

      const wasSeller = target.sellerAuthorized;

      await target.update(
        {
          blockedAt: new Date(),
          blockedReason: reason,
          blockedRevokedSeller: wasSeller,
          sellerAuthorized: wasSeller ? false : target.sellerAuthorized,
        },
        { transaction },
      );

      await this.auditLogService.record(
        {
          actorId: adminId,
          action: "user.blocked",
          targetType: "user",
          targetId: target.id,
          metadata: { reason, sellerRevoked: wasSeller },
        },
        transaction,
      );

      return target;
    });

    logAudit("user_blocked", { adminId, userId, reason });
    disconnectUserSockets(user.id);
    await this.sendMail(
      "account_blocked_email_failed",
      user.id,
      buildAccountBlockedEmail(
        user.email,
        user.name,
        reason,
        `${env.frontendUrl}/ajuda`,
      ),
    );

    return user;
  }

  public async unblockUser(
    adminId: string,
    userId: string,
    note: string | null,
  ): Promise<User> {
    const user = await sequelize.transaction(async (transaction) => {
      const target = await User.findByPk(userId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!target) {
        throw new AppError("Usuário não encontrado.", 404);
      }

      if (!target.blockedAt) {
        throw new AppError("Esta conta não está bloqueada.", 409);
      }

      const restoreSeller = target.blockedRevokedSeller;

      await target.update(
        {
          blockedAt: null,
          blockedReason: null,
          blockedRevokedSeller: false,
          sellerAuthorized: restoreSeller ? true : target.sellerAuthorized,
        },
        { transaction },
      );

      await this.auditLogService.record(
        {
          actorId: adminId,
          action: "user.unblocked",
          targetType: "user",
          targetId: target.id,
          metadata: { sellerRestored: restoreSeller, note },
        },
        transaction,
      );

      return target;
    });

    logAudit("user_unblocked", { adminId, userId });
    await this.sendMail(
      "account_unblocked_email_failed",
      user.id,
      buildAccountUnblockedEmail(
        user.email,
        user.name,
        `${env.frontendUrl}/login`,
      ),
    );

    return user;
  }

  // E-mail é aviso: falhar não desfaz a decisão, só vai para o log.
  private async sendMail(
    event: string,
    userId: string,
    message: Parameters<typeof mailProvider.send>[0],
  ): Promise<void> {
    try {
      await mailProvider.send(message);
    } catch (error) {
      console.error(
        JSON.stringify({
          timestamp: new Date().toISOString(),
          level: "error",
          event,
          userId,
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    }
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
