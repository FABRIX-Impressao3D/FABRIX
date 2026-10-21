import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";
import type { ShippingRegion } from "../utils/regions";

interface ShippingRateAttributes {
  id: string;
  region: ShippingRegion;
  priceCents: number;
  deliveryDays: number;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

type ShippingRateCreationAttributes = Optional<
  ShippingRateAttributes,
  "id" | "active" | "createdAt" | "updatedAt"
>;

export class ShippingRate
  extends Model<ShippingRateAttributes, ShippingRateCreationAttributes>
  implements ShippingRateAttributes
{
  declare id: string;
  declare region: ShippingRegion;
  declare priceCents: number;
  declare deliveryDays: number;
  declare active: boolean;
  declare createdAt: Date;
  declare updatedAt: Date;
}

ShippingRate.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    region: {
      type: DataTypes.ENUM("N", "NE", "CO", "SE", "S"),
      allowNull: false,
      unique: true,
    },
    priceCents: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "price_cents",
    },
    deliveryDays: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "delivery_days",
    },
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
  {
    sequelize,
    tableName: "shipping_rates",
    timestamps: true,
    underscored: true,
  },
);
