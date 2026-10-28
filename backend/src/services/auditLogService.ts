import { Op, type Transaction, type WhereOptions } from "sequelize";
import { AdminAuditLog } from "../models/AdminAuditLog";
import { User } from "../models/User";

// Texto pronto (pt-BR) de cada ação, usado na "Atividade recente" do painel.
export const AUDIT_ACTIONS = {
  "seller_application.review_started": "Solicitação de vendedor em análise",
  "seller_application.approved": "Solicitação de vendedor aprovada",
  "seller_application.rejected": "Solicitação de vendedor reprovada",
  "print_request.quoted": "Impressão cotada",
  "print_request.production_started": "Produção da impressão iniciada",
  "print_request.shipped": "Impressão enviada",
  "print_request.delivered": "Impressão entregue",
  "print_request.canceled": "Impressão cancelada pela operação",
  "report.reviewed": "Denúncia resolvida (procedente)",
  "report.dismissed": "Denúncia dispensada",
  "model.approved": "Modelo aprovado",
  "model.rejected": "Modelo reprovado",
  "model.suspended": "Modelo suspenso",
  "model.restored": "Modelo restaurado",
  "seller.revoked": "Autorização de vendedor revogada",
  "seller.restored": "Autorização de vendedor restaurada",
  "user.blocked": "Conta bloqueada",
  "user.unblocked": "Conta desbloqueada",
  "admin.granted": "Acesso de administrador concedido",
  "admin.revoked": "Acesso de administrador removido",
  "payout.created": "Repasse registrado",
  "coupon.created": "Cupom criado",
  "coupon.updated": "Cupom alterado",
  "shipping_rate.updated": "Tarifa de frete alterada",
  "support_request.status_changed": "Chamado de suporte atualizado",
  "queue.assigned": "Item da fila atribuído",
  "queue.released": "Item da fila liberado",
} as const;

export type AuditAction = keyof typeof AUDIT_ACTIONS;

export interface AuditEntry {
  actorId: string;
  action: AuditAction;
  targetType: string;
  targetId: string | null;
  // Só dados não sensíveis (motivo, status, valores, ids): nunca CPF, Pix ou e-mail.
  metadata?: Record<string, unknown>;
}

export interface AuditListParams {
  page: number;
  limit: number;
  action?: string;
  targetType?: string;
  targetId?: string;
  actorId?: string;
  from?: Date;
  to?: Date;
}

export class AuditLogService {
  // A transação é obrigatória: o registro nasce junto com a decisão e, se
  // falhar, a decisão é desfeita.
  public async record(
    entry: AuditEntry,
    transaction: Transaction,
  ): Promise<AdminAuditLog> {
    return AdminAuditLog.create(
      {
        actorId: entry.actorId,
        action: entry.action,
        targetType: entry.targetType,
        targetId: entry.targetId,
        summary: AUDIT_ACTIONS[entry.action],
        metadata: entry.metadata ?? {},
      },
      { transaction },
    );
  }

  public async list(params: AuditListParams) {
    const where: WhereOptions<AdminAuditLog>[] = [];

    if (params.action) where.push({ action: params.action });
    if (params.targetType) where.push({ targetType: params.targetType });
    if (params.targetId) where.push({ targetId: params.targetId });
    if (params.actorId) where.push({ actorId: params.actorId });
    if (params.from) where.push({ createdAt: { [Op.gte]: params.from } });
    if (params.to) where.push({ createdAt: { [Op.lte]: params.to } });

    const { count, rows } = await AdminAuditLog.findAndCountAll({
      where: where.length > 0 ? { [Op.and]: where } : undefined,
      include: [
        {
          model: User,
          as: "actor",
          attributes: ["id", "name"],
          required: false,
        },
      ],
      order: [
        ["createdAt", "DESC"],
        ["id", "ASC"],
      ],
      limit: params.limit,
      offset: (params.page - 1) * params.limit,
    });

    return {
      items: rows,
      pagination: {
        page: params.page,
        limit: params.limit,
        totalItems: count,
        totalPages: Math.ceil(count / params.limit),
      },
    };
  }
}
