import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export const SUPPORT_SUBJECTS = [
  "compras",
  "impressao",
  "conta",
  "vender",
  "outro",
] as const;

export type SupportSubject = (typeof SUPPORT_SUBJECTS)[number];

export const SUPPORT_REQUEST_STATUSES = ["open", "answered", "closed"] as const;

export type SupportRequestStatus = (typeof SUPPORT_REQUEST_STATUSES)[number];

interface SupportRequestAttributes {
  id: string;
  userId: string | null;
  name: string;
  email: string;
  subject: SupportSubject;
  orderReference: string | null;
  message: string;
  status: SupportRequestStatus;
  consentedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

type SupportRequestCreationAttributes = Optional<
  SupportRequestAttributes,
  "id" | "userId" | "orderReference" | "status" | "createdAt" | "updatedAt"
>;

export class SupportRequest
  extends Model<SupportRequestAttributes, SupportRequestCreationAttributes>
  implements SupportRequestAttributes
{
  declare id: string;
  declare userId: string | null;
  declare name: string;
  declare email: string;
  declare subject: SupportSubject;
  declare orderReference: string | null;
  declare message: string;
  declare status: SupportRequestStatus;
  declare consentedAt: Date;
  declare createdAt: Date;
  declare updatedAt: Date;
}

SupportRequest.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "user_id",
    },
    name: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING(254),
      allowNull: false,
    },
    subject: {
      type: DataTypes.ENUM(...SUPPORT_SUBJECTS),
      allowNull: false,
    },
    orderReference: {
      type: DataTypes.STRING(40),
      allowNull: true,
      field: "order_reference",
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM(...SUPPORT_REQUEST_STATUSES),
      allowNull: false,
      defaultValue: "open",
    },
    consentedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: "consented_at",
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
    tableName: "support_requests",
    timestamps: true,
    underscored: true,
  },
);
