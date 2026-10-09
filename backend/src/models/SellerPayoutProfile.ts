import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type PixKeyType = "cpf" | "cnpj" | "email" | "phone" | "random";

interface SellerPayoutProfileAttributes {
  userId: string;
  pixKeyType: PixKeyType;
  pixKey: string;
  createdAt: Date;
  updatedAt: Date;
}

type SellerPayoutProfileCreationAttributes = Optional<
  SellerPayoutProfileAttributes,
  "createdAt" | "updatedAt"
>;

export class SellerPayoutProfile
  extends Model<
    SellerPayoutProfileAttributes,
    SellerPayoutProfileCreationAttributes
  >
  implements SellerPayoutProfileAttributes
{
  declare userId: string;
  declare pixKeyType: PixKeyType;
  declare pixKey: string;
  declare createdAt: Date;
  declare updatedAt: Date;
}

SellerPayoutProfile.init(
  {
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      primaryKey: true,
      field: "user_id",
    },
    pixKeyType: {
      type: DataTypes.ENUM("cpf", "cnpj", "email", "phone", "random"),
      allowNull: false,
      field: "pix_key_type",
    },
    pixKey: {
      type: DataTypes.STRING(140),
      allowNull: false,
      field: "pix_key",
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
    tableName: "seller_payout_profiles",
    timestamps: true,
    underscored: true,
  },
);
