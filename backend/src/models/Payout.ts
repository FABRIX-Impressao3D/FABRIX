import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

interface PayoutAttributes {
  id: string;
  sellerId: string;
  amountCents: number;
  itemCount: number;
  pixKeyType: string;
  pixKey: string;
  note: string | null;
  paidBy: string | null;
  paidAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

type PayoutCreationAttributes = Optional<
  PayoutAttributes,
  "id" | "note" | "paidBy" | "createdAt" | "updatedAt"
>;

export class Payout
  extends Model<PayoutAttributes, PayoutCreationAttributes>
  implements PayoutAttributes
{
  declare id: string;
  declare sellerId: string;
  declare amountCents: number;
  declare itemCount: number;
  declare pixKeyType: string;
  declare pixKey: string;
  declare note: string | null;
  declare paidBy: string | null;
  declare paidAt: Date;
  declare createdAt: Date;
  declare updatedAt: Date;
}

Payout.init(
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
    amountCents: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "amount_cents",
    },
    itemCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "item_count",
    },
    pixKeyType: {
      type: DataTypes.STRING(20),
      allowNull: false,
      field: "pix_key_type",
    },
    pixKey: {
      type: DataTypes.STRING(140),
      allowNull: false,
      field: "pix_key",
    },
    note: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    paidBy: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "paid_by",
    },
    paidAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: "paid_at",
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
    tableName: "payouts",
    timestamps: true,
    underscored: true,
  },
);
