import { Transaction } from "sequelize";
import { AdminAuditLog } from "../../models/AdminAuditLog";
import type { DigitalModel } from "../../models/DigitalModel";
import {
  Notification,
  type NotificationEntityType,
  type NotificationType,
} from "../../models/Notification";
import type { User } from "../../models/User";
import { AUDIT_ACTIONS, type AuditAction } from "../../services/auditLogService";
import type { MeshAnalysis } from "../../utils/mesh/meshAccumulator";
import type { DemoUserKey } from "./fixtures";

export const MINUTE_IN_MS = 60 * 1000;
export const HOUR_IN_MS = 60 * MINUTE_IN_MS;
export const DAY_IN_MS = 24 * HOUR_IN_MS;

// Datas relativas a hoje: carências, filas e "há X dias" continuam coerentes
// em qualquer dia em que a demo for carregada.
export const daysAgo = (days: number, hour = 10, minute = 0): Date => {
  const date = new Date(Date.now() - days * DAY_IN_MS);
  date.setHours(hour, minute, 0, 0);
  return date;
};

export const daysFromNow = (days: number, hour = 10): Date =>
  daysAgo(-days, hour);

// Com { silent: true } o Sequelize mantém o updatedAt informado.
export const stamp = (date: Date) => ({ createdAt: date, updatedAt: date });

export type DemoUsers = Record<DemoUserKey, User>;

export interface SeededModel {
  model: DigitalModel;
  analysis: MeshAnalysis | null;
}

export type DemoModels = Record<string, SeededModel>;

export const usersById = (users: DemoUsers) =>
  new Map(Object.values(users).map((user) => [user.id, user]));

interface DemoNotification {
  recipient: User;
  actor: User | null;
  type: NotificationType;
  entityType: NotificationEntityType;
  entityId: string;
  data?: Record<string, unknown>;
  at: Date;
  // Padrão: lida se tiver mais de 3 dias.
  read?: boolean;
}

// Mesmo formato do NotificationService.create, sem o aviso em tempo real.
export const notify = (entry: DemoNotification, transaction: Transaction) => {
  const read = entry.read ?? Date.now() - entry.at.getTime() > 3 * DAY_IN_MS;

  return Notification.create(
    {
      recipientId: entry.recipient.id,
      actorId: entry.actor?.id ?? null,
      type: entry.type,
      entityType: entry.entityType,
      entityId: entry.entityId,
      data: entry.data ?? {},
      readAt: read ? new Date(entry.at.getTime() + HOUR_IN_MS) : null,
      createdAt: entry.at,
    },
    { transaction },
  );
};

interface DemoAudit {
  actor: User;
  action: AuditAction;
  targetType: string;
  targetId: string | null;
  metadata: Record<string, unknown>;
  at: Date;
}

// Mesmos campos do AuditLogService.record, mas com a data do evento.
export const audit = (entry: DemoAudit, transaction: Transaction) =>
  AdminAuditLog.create(
    {
      actorId: entry.actor.id,
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
      summary: AUDIT_ACTIONS[entry.action],
      metadata: entry.metadata,
      createdAt: entry.at,
    },
    { transaction },
  );