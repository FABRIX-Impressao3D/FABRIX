import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type PaymentMethod = "pix" | "credit_card" | "boleto";
export type PaymentStatus = "pending" | "paid" | "failed";

interface PaymentAttributes {
  id: string;
  orderId: string;
  amountCents: number;
  method: PaymentMethod | null;
  status: PaymentStatus;
  transactionId: string | null;
  paidAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  stripeSessionId: string | null;
}

type PaymentCreationAttributes = Optional<
  PaymentAttributes,
  | "id"
  | "method"
  | "status"
  | "transactionId"
  | "stripeSessionId"
  | "paidAt"
  | "createdAt"
  | "updatedAt"
>;

export class Payment
  extends Model<PaymentAttributes, PaymentCreationAttributes>
  implements PaymentAttributes
{
  declare id: string;
  declare orderId: string;
  declare amountCents: number;
  declare method: PaymentMethod | null;
  declare status: PaymentStatus;
  declare transactionId: string | null;
  declare paidAt: Date | null;
  declare createdAt: Date;
  declare updatedAt: Date;
  declare stripeSessionId: string | null;
}

Payment.init(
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
      unique: true,
      field: "order_id",
    },
    amountCents: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "amount_cents",
      validate: {
        min: 0,
        isInt: true,
      },
    },
    method: {
      type: DataTypes.ENUM("pix", "credit_card", "boleto"),
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM("pending", "paid", "failed"),
      allowNull: false,
      defaultValue: "pending",
    },
    transactionId: {
      type: DataTypes.STRING,
      allowNull: true,
      field: "transaction_id",
    },
    stripeSessionId: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
      field: "stripe_session_id",
    },
    paidAt: {
      type: DataTypes.DATE,
      allowNull: true,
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
    tableName: "payments",
    timestamps: true,
    underscored: true,
  },
);
