import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type ContentReportTargetType = "comment" | "message" | "model";

export type ContentReportReason =
  | "spam"
  | "abusive"
  | "hate"
  | "sexual"
  | "intellectual_property"
  | "other";

export type ContentReportStatus = "pending" | "reviewed" | "dismissed";

interface ContentReportAttributes {
  id: string;
  reporterId: string;
  targetType: ContentReportTargetType;
  targetId: string;
  reason: ContentReportReason;
  details: string | null;
  status: ContentReportStatus;
  reviewedByUserId: string | null;
  reviewedAt: Date | null;
  resolutionNote: string | null;
  createdAt: Date;
  updatedAt: Date;
}

type ContentReportCreationAttributes = Optional<
  ContentReportAttributes,
  | "id"
  | "details"
  | "status"
  | "reviewedByUserId"
  | "reviewedAt"
  | "resolutionNote"
  | "createdAt"
  | "updatedAt"
>;

export class ContentReport
  extends Model<ContentReportAttributes, ContentReportCreationAttributes>
  implements ContentReportAttributes
{
  declare id: string;
  declare reporterId: string;
  declare targetType: ContentReportTargetType;
  declare targetId: string;
  declare reason: ContentReportReason;
  declare details: string | null;
  declare status: ContentReportStatus;
  declare reviewedByUserId: string | null;
  declare reviewedAt: Date | null;
  declare resolutionNote: string | null;
  declare createdAt: Date;
  declare updatedAt: Date;
}

ContentReport.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    reporterId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "reporter_id",
    },
    targetType: {
      type: DataTypes.ENUM("comment", "message", "model"),
      allowNull: false,
      field: "target_type",
    },
    targetId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "target_id",
    },
    reason: {
      type: DataTypes.ENUM(
        "spam",
        "abusive",
        "hate",
        "sexual",
        "intellectual_property",
        "other",
      ),
      allowNull: false,
    },
    details: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM("pending", "reviewed", "dismissed"),
      allowNull: false,
      defaultValue: "pending",
    },
    reviewedByUserId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "reviewed_by_user_id",
    },
    reviewedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "reviewed_at",
    },
    resolutionNote: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "resolution_note",
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "updated_at",
    },
  },
  {
    sequelize,
    tableName: "content_reports",
    timestamps: true,
    underscored: true,
  },
);