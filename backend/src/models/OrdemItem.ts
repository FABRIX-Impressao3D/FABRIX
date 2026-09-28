import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

interface OrderItemAttributes {
  id: string;
  orderId: string;
  digitalModelId: string;
  sellerId: string;
  priceCents: number;
  createdAt: Date;
  updatedAt: Date;
}

type OrderItemCreationAttributes = Optional<
  OrderItemAttributes,
  "id" | "createdAt" | "updatedAt"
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
