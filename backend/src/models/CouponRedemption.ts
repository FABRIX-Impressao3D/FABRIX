import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

interface CouponRedemptionAttributes {
  id: string;
  couponId: string;
  userId: string;
  orderId: string;
  discountCents: number;
  createdAt: Date;
}

type CouponRedemptionCreationAttributes = Optional<
  CouponRedemptionAttributes,
  "id" | "createdAt"
>;

export class CouponRedemption
  extends Model<
    CouponRedemptionAttributes,
    CouponRedemptionCreationAttributes
  >
  implements CouponRedemptionAttributes
{
  declare id: string;
  declare couponId: string;
  declare userId: string;
  declare orderId: string;
  declare discountCents: number;
  declare createdAt: Date;
}

CouponRedemption.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    couponId: { type: DataTypes.UUID, allowNull: false, field: "coupon_id" },
    userId: { type: DataTypes.UUID, allowNull: false, field: "user_id" },
    orderId: { type: DataTypes.UUID, allowNull: false, field: "order_id" },
    discountCents: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "discount_cents",
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
  },
  {
    sequelize,
    tableName: "coupon_redemptions",
    timestamps: false,
    underscored: true,
  },
);
