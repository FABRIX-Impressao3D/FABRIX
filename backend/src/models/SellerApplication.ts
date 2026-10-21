import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

// draft = rascunho salvo ("salvar e continuar depois"); só vira pending ao enviar.
export type SellerApplicationStatus =
  | "draft"
  | "pending"
  | "approved"
  | "rejected";

export interface PortfolioFile {
  fileKey: string;
  originalName: string;
  contentType: string;
  sizeBytes: number;
}

interface SellerApplicationAttributes {
  id: string;
  userId: string;
  // storeName e bio são obrigatórios só ao enviar (o rascunho pode ser parcial).
  storeName: string | null;
  bio: string | null;
  portfolioUrl: string | null;
  document: string | null;
  city: string | null;
  experience: string | null;
  materials: string[] | null;
  capacity: string | null;
  portfolioFiles: PortfolioFile[];
  protocol: string | null;
  submittedAt: Date | null;
  status: SellerApplicationStatus;
  rejectionReason: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

type SellerApplicationCreationAttributes = Optional<
  SellerApplicationAttributes,
  | "id"
  | "storeName"
  | "bio"
  | "portfolioUrl"
  | "document"
  | "city"
  | "experience"
  | "materials"
  | "capacity"
  | "portfolioFiles"
  | "protocol"
  | "submittedAt"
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
  declare storeName: string | null;
  declare bio: string | null;
  declare portfolioUrl: string | null;
  declare document: string | null;
  declare city: string | null;
  declare experience: string | null;
  declare materials: string[] | null;
  declare capacity: string | null;
  declare portfolioFiles: PortfolioFile[];
  declare protocol: string | null;
  declare submittedAt: Date | null;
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
      allowNull: true,
      field: "store_name",
    },
    bio: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    portfolioUrl: {
      type: DataTypes.STRING(255),
      allowNull: true,
      field: "portfolio_url",
    },
    document: { type: DataTypes.STRING(14), allowNull: true },
    city: { type: DataTypes.STRING(100), allowNull: true },
    experience: { type: DataTypes.TEXT, allowNull: true },
    materials: { type: DataTypes.ARRAY(DataTypes.TEXT), allowNull: true },
    capacity: { type: DataTypes.STRING(200), allowNull: true },
    portfolioFiles: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: [],
      field: "portfolio_files",
    },
    protocol: { type: DataTypes.STRING(20), allowNull: true, unique: true },
    submittedAt: { type: DataTypes.DATE, allowNull: true, field: "submitted_at" },
    status: {
      type: DataTypes.ENUM("draft", "pending", "approved", "rejected"),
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
