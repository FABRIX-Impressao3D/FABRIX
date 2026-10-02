import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type ModelCommentStatus = "active" | "hidden" | "deleted";

interface ModelCommentAttributes {
  id: string;
  digitalModelId: string;
  authorId: string;
  body: string;
  status: ModelCommentStatus;
  moderatedByUserId: string | null;
  moderationReason: string | null;
  hiddenAt: Date | null;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

type ModelCommentCreationAttributes = Optional<
  ModelCommentAttributes,
  | "id"
  | "status"
  | "moderatedByUserId"
  | "moderationReason"
  | "hiddenAt"
  | "deletedAt"
  | "createdAt"
  | "updatedAt"
>;

export class ModelComment
  extends Model<ModelCommentAttributes, ModelCommentCreationAttributes>
  implements ModelCommentAttributes
{
  declare id: string;
  declare digitalModelId: string;
  declare authorId: string;
  declare body: string;
  declare status: ModelCommentStatus;
  declare moderatedByUserId: string | null;
  declare moderationReason: string | null;
  declare hiddenAt: Date | null;
  declare deletedAt: Date | null;
  declare createdAt: Date;
  declare updatedAt: Date;
}

ModelComment.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    digitalModelId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "digital_model_id",
    },
    authorId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "author_id",
    },
    body: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("active", "hidden", "deleted"),
      allowNull: false,
      defaultValue: "active",
    },
    moderatedByUserId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "moderated_by_user_id",
    },
    moderationReason: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "moderation_reason",
    },
    hiddenAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "hidden_at",
    },
    deletedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "deleted_at",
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
    tableName: "model_comments",
    timestamps: true,
    underscored: true,
  },
);
