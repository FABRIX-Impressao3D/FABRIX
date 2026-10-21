import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export interface AddressFields {
  recipient: string;
  phone: string | null;
  cep: string;
  street: string;
  number: string;
  complement: string | null;
  district: string;
  city: string;
  state: string;
}

interface AddressAttributes extends AddressFields {
  id: string;
  userId: string;
  label: string | null;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

type AddressCreationAttributes = Optional<
  AddressAttributes,
  "id" | "label" | "isDefault" | "createdAt" | "updatedAt"
>;

export class Address
  extends Model<AddressAttributes, AddressCreationAttributes>
  implements AddressAttributes
{
  declare id: string;
  declare userId: string;
  declare label: string | null;
  declare recipient: string;
  declare phone: string | null;
  declare cep: string;
  declare street: string;
  declare number: string;
  declare complement: string | null;
  declare district: string;
  declare city: string;
  declare state: string;
  declare isDefault: boolean;
  declare createdAt: Date;
  declare updatedAt: Date;
}

Address.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    userId: { type: DataTypes.UUID, allowNull: false, field: "user_id" },
    label: { type: DataTypes.STRING(30), allowNull: true },
    recipient: { type: DataTypes.STRING(120), allowNull: false },
    phone: { type: DataTypes.STRING(11), allowNull: true },
    cep: { type: DataTypes.STRING(8), allowNull: false },
    street: { type: DataTypes.STRING(150), allowNull: false },
    number: { type: DataTypes.STRING(20), allowNull: false },
    complement: { type: DataTypes.STRING(80), allowNull: true },
    district: { type: DataTypes.STRING(80), allowNull: false },
    city: { type: DataTypes.STRING(80), allowNull: false },
    state: { type: DataTypes.STRING(2), allowNull: false },
    isDefault: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: "is_default",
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
    tableName: "addresses",
    timestamps: true,
    underscored: true,
  },
);
