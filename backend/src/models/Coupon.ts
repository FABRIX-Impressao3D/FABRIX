import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type CouponType = "percent" | "fixed";

interface CouponAttributes {
  id: string;
  code: string;
  type: CouponType;
  value: number;
  minOrderCents: number;
  maxRedemptions: number | null;
  maxPerUser: number;
  startsAt: Date | null;
  expiresAt: Date | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

type CouponCreationAttributes = Optional<
  CouponAttributes,
  | "id"
  | "minOrderCents"
  | "maxRedemptions"
  | "maxPerUser"
  | "startsAt"
  | "expiresAt"
  | "active"
  | "createdAt"
  | "updatedAt"
>;

export class Coupon
  extends Model<CouponAttributes, CouponCreationAttributes>
  implements CouponAttributes
{
  declare id: string;
  declare code: string;
  declare type: CouponType;
  declare value: number;
  declare minOrderCents: number;
  declare maxRedemptions: number | null;
  declare maxPerUser: number;
  declare startsAt: Date | null;
  declare expiresAt: Date | null;
  declare active: boolean;
  declare createdAt: Date;
  declare updatedAt: Date;
}

Coupon.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    code: { type: DataTypes.STRING(32), allowNull: false, unique: true },
    type: { type: DataTypes.ENUM("percent", "fixed"), allowNull: false },
    value: { type: DataTypes.INTEGER, allowNull: false },
    minOrderCents: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      field: "min_order_cents",
    },
    maxRedemptions: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "max_redemptions",
    },
    maxPerUser: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      field: "max_per_user",
    },
    startsAt: { type: DataTypes.DATE, allowNull: true, field: "starts_at" },
    expiresAt: { type: DataTypes.DATE, allowNull: true, field: "expires_at" },
    active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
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
  { sequelize, tableName: "coupons", timestamps: true, underscored: true },
);
