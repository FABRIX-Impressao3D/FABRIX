import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type QueueTargetType =
  | "seller_application"
  | "content_report"
  | "print_request";

interface QueueAssignmentAttributes {
  id: string;
  targetType: QueueTargetType;
  targetId: string;
  assigneeId: string;
  assignedBy: string | null;
  assignedAt: Date;
}

type QueueAssignmentCreationAttributes = Optional<
  QueueAssignmentAttributes,
  "id" | "assignedBy" | "assignedAt"
>;

export class QueueAssignment
  extends Model<QueueAssignmentAttributes, QueueAssignmentCreationAttributes>
  implements QueueAssignmentAttributes
{
  declare id: string;
  declare targetType: QueueTargetType;
  declare targetId: string;
  declare assigneeId: string;
  declare assignedBy: string | null;
  declare assignedAt: Date;
}

QueueAssignment.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    targetType: {
      type: DataTypes.STRING(40),
      allowNull: false,
      field: "target_type",
    },
    targetId: { type: DataTypes.UUID, allowNull: false, field: "target_id" },
    assigneeId: { type: DataTypes.UUID, allowNull: false, field: "assignee_id" },
    assignedBy: { type: DataTypes.UUID, allowNull: true, field: "assigned_by" },
    assignedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "assigned_at",
    },
  },
  {
    sequelize,
    tableName: "queue_assignments",
    timestamps: false,
    underscored: true,
  },
);
