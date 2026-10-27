import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type NotificationType =
  | "new_follower"
  | "new_comment"
  | "new_message"
  | "report_reviewed"
  | "comment_hidden"
  | "model_approved"
  | "model_rejected"
  | "model_suspended"
  | "model_restored"
  | "seller_revoked"
  | "seller_restored"
  | "admin_granted"
  | "admin_revoked"
  | "payout_registered"
  | "print_request_updated"
  | "seller_application_approved"
  | "seller_application_rejected";

export type NotificationEntityType =
  | "creator"
  | "model_comment"
  | "conversation_message"
  | "content_report"
  | "digital_model"
  | "user"
  | "payout"
  | "print_request"
  | "seller_application";

interface NotificationAttributes {
  id: string;
  recipientId: string;
  actorId: string | null;
  type: NotificationType;
  entityType: NotificationEntityType;
  entityId: string;
  data: Record<string, unknown>;
  readAt: Date | null;
  createdAt: Date;
}

type NotificationCreationAttributes = Optional<
  NotificationAttributes,
  "id" | "actorId" | "data" | "readAt" | "createdAt"
>;

export class Notification
  extends Model<NotificationAttributes, NotificationCreationAttributes>
  implements NotificationAttributes
{
  declare id: string;
  declare recipientId: string;
  declare actorId: string | null;
  declare type: NotificationType;
  declare entityType: NotificationEntityType;
  declare entityId: string;
  declare data: Record<string, unknown>;
  declare readAt: Date | null;
  declare createdAt: Date;
}

Notification.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    recipientId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "recipient_id",
    },
    actorId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "actor_id",
    },
    type: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    entityType: {
      type: DataTypes.STRING(50),
      allowNull: false,
      field: "entity_type",
    },
    entityId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "entity_id",
    },
    data: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
    },
    readAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "read_at",
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
  },
  {
    sequelize,
    tableName: "notifications",
    timestamps: false,
    underscored: true,
  },
);
