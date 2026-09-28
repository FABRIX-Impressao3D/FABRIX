import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

interface CartItemAttributes {
  id: string;
  cartId: string;
  digitalModelId: string;
  createdAt: Date;
  updatedAt: Date;
}

type CartItemCreationAttributes = Optional<
  CartItemAttributes,
  "id" | "createdAt" | "updatedAt"
>;

export class CartItem
  extends Model<CartItemAttributes, CartItemCreationAttributes>
  implements CartItemAttributes
{
  declare id: string;
  declare cartId: string;
  declare digitalModelId: string;
  declare createdAt: Date;
  declare updatedAt: Date;
}

CartItem.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    cartId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "cart_id",
    },
    digitalModelId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "digital_model_id",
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
    tableName: "cart_items",
    timestamps: true,
    underscored: true,
  },
);
