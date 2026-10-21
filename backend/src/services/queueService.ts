import { literal, QueryTypes } from "sequelize";
import { sequelize } from "../config/database";
import { env } from "../config/env";
import { AppError } from "../errors/AppError";
import { ContentReport } from "../models/ContentReport";
import { PrintRequest } from "../models/PrintRequest";
import { QueueAssignment, QueueTargetType } from "../models/QueueAssignment";
import { SellerApplication } from "../models/SellerApplication";
import { User } from "../models/User";
import { AuditLogService } from "./auditLogService";

export type QueuePriority = "high" | "deadline" | "normal";

export const QUEUE_TARGET_TYPES: readonly QueueTargetType[] = [
  "seller_application",
  "content_report",
  "print_request",
];

const SLA_HOURS: Record<QueueTargetType, number> = {
  seller_application: env.queueSla.applicationHours,
  content_report: env.queueSla.reportHours,
  print_request: env.queueSla.printHours,
};

// Data em que o item entrou na fila.
const BASE_DATE: Record<QueueTargetType, string> = {
  seller_application:
    'COALESCE("SellerApplication"."submitted_at", "SellerApplication"."created_at")',
  content_report: '"ContentReport"."created_at"',
  print_request: '"PrintRequest"."created_at"',
};

// Regras só de denúncias: motivo grave ou 3+ denúncias pendentes no mesmo alvo.
const REPORT_HIGH_CONDITION = `(
  "ContentReport"."reason" IN ('sexual', 'hate', 'abusive')
  OR (
    SELECT COUNT(*) FROM content_reports cr2
    WHERE cr2.target_type = "ContentReport"."target_type"
      AND cr2.target_id = "ContentReport"."target_id"
      AND cr2.status = 'pending'
  ) >= 3
)`;

// Fonte única da prioridade: calculada no banco. Os SLAs entram como inteiros
// já validados em env.ts, nunca texto vindo do usuário.
const priorityCase = (queue: QueueTargetType): string => {
  const age = `EXTRACT(EPOCH FROM (NOW() - ${BASE_DATE[queue]})) / 3600`;
  const sla = SLA_HOURS[queue];

  return `CASE
    WHEN ${age} >= ${sla}${queue === "content_report" ? ` OR ${REPORT_HIGH_CONDITION}` : ""} THEN 'high'
    WHEN ${age} >= ${sla * 0.75} THEN 'deadline'
    ELSE 'normal'
  END`;
};

export const priorityAttribute = (queue: QueueTargetType) =>
  [literal(`(${priorityCase(queue)})`), "priority"] as [
    ReturnType<typeof literal>,
    string,
  ];

// Alta → prazo → normal; dentro do grupo, o mais antigo (ordem seguinte).
export const priorityOrder = (queue: QueueTargetType) =>
  [
    literal(
      `CASE (${priorityCase(queue)}) WHEN 'high' THEN 0 WHEN 'deadline' THEN 1 ELSE 2 END`,
    ),
    "ASC",
  ] as [ReturnType<typeof literal>, string];

export const dueAt = (queue: QueueTargetType, since: Date): Date =>
  new Date(since.getTime() + SLA_HOURS[queue] * 3_600_000);


export class QueueService {
  private readonly auditLogService = new AuditLogService();

  // Responsáveis dos itens, em uma consulta só.
  public async attachAssignees(
    targetType: QueueTargetType,
    ids: string[],
  ): Promise<Map<string, { id: string; name: string }>> {
    const result = new Map<string, { id: string; name: string }>();

    if (ids.length === 0) {
      return result;
    }

    const rows = await QueueAssignment.findAll({
      where: { targetType, targetId: ids },
      include: [{ model: User, as: "assignee", attributes: ["id", "name"] }],
    });

    for (const row of rows) {
      const assignee = row.get("assignee") as User | undefined;

      if (assignee) {
        result.set(row.targetId, { id: assignee.id, name: assignee.name });
      }
    }

    return result;
  }

  private async assertInQueue(
    targetType: QueueTargetType,
    targetId: string,
    transaction: import("sequelize").Transaction,
  ): Promise<void> {
    const target =
      targetType === "seller_application"
        ? await SellerApplication.findByPk(targetId, { transaction })
        : targetType === "content_report"
          ? await ContentReport.findByPk(targetId, { transaction })
          : await PrintRequest.findByPk(targetId, { transaction });

    if (!target) {
      throw new AppError("Item da fila não encontrado.", 404);
    }

    const waiting =
      targetType === "print_request"
        ? target.get("status") === "requested"
        : target.get("status") === "pending";

    if (!waiting) {
      throw new AppError(
        "Este item já foi resolvido e não está mais na fila.",
        409,
      );
    }
  }

  // assigneeId null libera o item. Atribuir de novo troca o responsável.
  public async assign(params: {
    targetType: QueueTargetType;
    targetId: string;
    assigneeId: string | null;
    actorId: string;
  }) {
    const { targetType, targetId, assigneeId, actorId } = params;

    return sequelize.transaction(async (transaction) => {
      await this.assertInQueue(targetType, targetId, transaction);

      let assignee: { id: string; name: string } | null = null;

      if (assigneeId) {
        const user = await User.findByPk(assigneeId, { transaction });

        if (!user) {
          throw new AppError("Responsável não encontrado.", 404);
        }
        if (!user.isAdmin) {
          throw new AppError("O responsável precisa ser um administrador.", 400);
        }

        assignee = { id: user.id, name: user.name };
      }

      const previous = await QueueAssignment.findOne({
        where: { targetType, targetId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (assignee) {
        // Duas atribuições simultâneas terminam com uma única linha (UNIQUE).
        await sequelize.query(
          `INSERT INTO queue_assignments
             (id, target_type, target_id, assignee_id, assigned_by, assigned_at)
           VALUES (gen_random_uuid(), :targetType, :targetId, :assigneeId, :actorId, NOW())
           ON CONFLICT (target_type, target_id) DO UPDATE
             SET assignee_id = EXCLUDED.assignee_id,
                 assigned_by = EXCLUDED.assigned_by,
                 assigned_at = EXCLUDED.assigned_at`,
          {
            replacements: { targetType, targetId, assigneeId, actorId },
            type: QueryTypes.INSERT,
            transaction,
          },
        );
      } else {
        await QueueAssignment.destroy({
          where: { targetType, targetId },
          transaction,
        });
      }

      // Liberar um item que já estava livre não gera registro.
      if (assignee || previous) {
        await this.auditLogService.record(
          {
            actorId,
            action: assignee ? "queue.assigned" : "queue.released",
            targetType,
            targetId,
            metadata: {
              from: previous?.assigneeId ?? null,
              to: assignee?.id ?? null,
            },
          },
          transaction,
        );
      }

      return { targetType, targetId, assignee };
    });
  }
}
