import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

interface CartAttributes {
  id: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

type CartCreationAttributes = Optional<
  CartAttributes,
  "id" | "createdAt" | "updatedAt"
>;

export class Cart
  extends Model<CartAttributes, CartCreationAttributes>
  implements CartAttributes
{
  declare id: string;
  declare userId: string;
  declare createdAt: Date;
  declare updatedAt: Date;
}

Cart.init(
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
      unique: true,
      field: "user_id",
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
    tableName: "carts",
    timestamps: true,
    underscored: true,
  },
);
