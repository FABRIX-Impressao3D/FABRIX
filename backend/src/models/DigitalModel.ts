import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";
import { User } from "./User";

export type DigitalModelStatus =
  | "draft"
  | "pending_review"
  | "published"
  | "rejected"
  | "suspended"
  | "archived";

interface DigitalModelAttributes {
  id: string;
  sellerId: string;
  title: string;
  description: string;
  priceCents: number;
  fileKey: string;
  thumbnailUrl: string | null;
  status: DigitalModelStatus;
  reviewNote: string | null;
  reviewedBy: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

type DigitalModelCreationAttributes = Optional<
  DigitalModelAttributes,
  | "id"
  | "thumbnailUrl"
  | "status"
  | "reviewNote"
  | "reviewedBy"
  | "reviewedAt"
  | "createdAt"
  | "updatedAt"
>;

export class DigitalModel
  extends Model<DigitalModelAttributes, DigitalModelCreationAttributes>
  implements DigitalModelAttributes
{
  declare id: string;
  declare sellerId: string;
  declare title: string;
  declare description: string;
  declare priceCents: number;
  declare fileKey: string;
  declare thumbnailUrl: string | null;
  declare status: DigitalModelStatus;
  declare reviewNote: string | null;
  declare reviewedBy: string | null;
  declare reviewedAt: Date | null;
  declare createdAt: Date;
  declare updatedAt: Date;
}

DigitalModel.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    sellerId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "seller_id",
    },
    title: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    priceCents: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "price_cents",
      validate: {
        min: 0,
        isInt: true,
      },
    },
    fileKey: {
      type: DataTypes.STRING,
      allowNull: false,
      field: "file_key",
    },
    thumbnailUrl: {
      type: DataTypes.STRING,
      allowNull: true,
      field: "thumbnail_url",
    },
    status: {
      type: DataTypes.ENUM(
        "draft",
        "pending_review",
        "published",
        "rejected",
        "suspended",
        "archived",
      ),
      allowNull: false,
      defaultValue: "draft",
    },
    reviewNote: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "review_note",
    },
    reviewedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "reviewed_by",
    },
    reviewedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "reviewed_at",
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
    tableName: "digital_models",
    timestamps: true,
    underscored: true,
  },
);

DigitalModel.belongsTo(User, {
  foreignKey: "sellerId",
  as: "seller",
});

User.hasMany(DigitalModel, {
  foreignKey: "sellerId",
  as: "digitalModels",
});
