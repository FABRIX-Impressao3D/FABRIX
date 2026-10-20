import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

interface AdminAuditLogAttributes {
  id: string;
  actorId: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  summary: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

type AdminAuditLogCreationAttributes = Optional<
  AdminAuditLogAttributes,
  "id" | "actorId" | "targetId" | "metadata" | "createdAt"
>;

export class AdminAuditLog
  extends Model<AdminAuditLogAttributes, AdminAuditLogCreationAttributes>
  implements AdminAuditLogAttributes
{
  declare id: string;
  declare actorId: string | null;
  declare action: string;
  declare targetType: string;
  declare targetId: string | null;
  declare summary: string;
  declare metadata: Record<string, unknown>;
  declare createdAt: Date;
}

AdminAuditLog.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    actorId: { type: DataTypes.UUID, allowNull: true, field: "actor_id" },
    action: { type: DataTypes.STRING(60), allowNull: false },
    targetType: {
      type: DataTypes.STRING(40),
      allowNull: false,
      field: "target_type",
    },
    targetId: { type: DataTypes.UUID, allowNull: true, field: "target_id" },
    summary: { type: DataTypes.STRING(255), allowNull: false },
    metadata: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
  },
  {
    sequelize,
    tableName: "admin_audit_logs",
    timestamps: false,
    underscored: true,
  },
);
