import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type SellerApplicationStatus = "pending" | "approved" | "rejected";

interface SellerApplicationAttributes {
  id: string;
  userId: string;
  storeName: string;
  bio: string;
  portfolioUrl: string | null;
  status: SellerApplicationStatus;
  rejectionReason: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

type SellerApplicationCreationAttributes = Optional<
  SellerApplicationAttributes,
  | "id"
  | "portfolioUrl"
  | "status"
  | "rejectionReason"
  | "reviewedAt"
  | "createdAt"
  | "updatedAt"
>;

export class SellerApplication
  extends Model<
    SellerApplicationAttributes,
    SellerApplicationCreationAttributes
  >
  implements SellerApplicationAttributes
{
  declare id: string;
  declare userId: string;
  declare storeName: string;
  declare bio: string;
  declare portfolioUrl: string | null;
  declare status: SellerApplicationStatus;
  declare rejectionReason: string | null;
  declare reviewedAt: Date | null;
  declare createdAt: Date;
  declare updatedAt: Date;
}

SellerApplication.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "user_id",
    },
    storeName: {
      type: DataTypes.STRING(100),
      allowNull: false,
      field: "store_name",
    },
    bio: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    portfolioUrl: {
      type: DataTypes.STRING(255),
      allowNull: true,
      field: "portfolio_url",
    },
    status: {
      type: DataTypes.ENUM("pending", "approved", "rejected"),
      allowNull: false,
      defaultValue: "pending",
    },
    rejectionReason: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "rejection_reason",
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
    tableName: "seller_applications",
    timestamps: true,
    underscored: true,
  },
);
