import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

interface OrderItemAttributes {
  id: string;
  orderId: string;
  digitalModelId: string;
  sellerId: string;
  priceCents: number;
  commissionBps: number | null;
  platformFeeCents: number | null;
  sellerEarningCents: number | null;
  settledAt: Date | null;
  availableAt: Date | null;
  payoutId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

type OrderItemCreationAttributes = Optional<
  OrderItemAttributes,
  | "id"
  | "commissionBps"
  | "platformFeeCents"
  | "sellerEarningCents"
  | "settledAt"
  | "availableAt"
  | "payoutId"
  | "createdAt"
  | "updatedAt"
>;

export class OrderItem
  extends Model<OrderItemAttributes, OrderItemCreationAttributes>
  implements OrderItemAttributes
{
  declare id: string;
  declare orderId: string;
  declare digitalModelId: string;
  declare sellerId: string;
  declare priceCents: number;
  declare commissionBps: number | null;
  declare platformFeeCents: number | null;
  declare sellerEarningCents: number | null;
  declare settledAt: Date | null;
  declare availableAt: Date | null;
  declare payoutId: string | null;
  declare createdAt: Date;
  declare updatedAt: Date;
}

OrderItem.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    orderId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "order_id",
    },
    digitalModelId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "digital_model_id",
    },
    sellerId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "seller_id",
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
    commissionBps: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "commission_bps",
    },
    platformFeeCents: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "platform_fee_cents",
    },
    sellerEarningCents: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "seller_earning_cents",
    },
    settledAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "settled_at",
    },
    availableAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "available_at",
    },
    payoutId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "payout_id",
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
    tableName: "order_items",
    timestamps: true,
    underscored: true,
  },
);
