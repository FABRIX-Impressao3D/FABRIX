import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type OrderStatus = "pending_payment" | "paid" | "canceled";

interface OrderAttributes {
  id: string;
  buyerId: string;
  // subtotal = soma dos itens; total = valor cobrado (subtotal - desconto).
  subtotalCents: number;
  discountCents: number;
  couponId: string | null;
  totalPriceCents: number;
  status: OrderStatus;
  createdAt: Date;
  updatedAt: Date;
}

type OrderCreationAttributes = Optional<
  OrderAttributes,
  "id" | "discountCents" | "couponId" | "status" | "createdAt" | "updatedAt"
>;

export class Order
  extends Model<OrderAttributes, OrderCreationAttributes>
  implements OrderAttributes
{
  declare id: string;
  declare buyerId: string;
  declare subtotalCents: number;
  declare discountCents: number;
  declare couponId: string | null;
  declare totalPriceCents: number;
  declare status: OrderStatus;
  declare createdAt: Date;
  declare updatedAt: Date;
}

Order.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    buyerId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "buyer_id",
    },
    subtotalCents: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "subtotal_cents",
      validate: { min: 0, isInt: true },
    },
    discountCents: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      field: "discount_cents",
    },
    couponId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "coupon_id",
    },
    totalPriceCents: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "total_price_cents",
      validate: {
        min: 0,
        isInt: true,
      },
    },
    status: {
      type: DataTypes.ENUM("pending_payment", "paid", "canceled"),
      allowNull: false,
      defaultValue: "pending_payment",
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
    tableName: "orders",
    timestamps: true,
    underscored: true,
  },
);
