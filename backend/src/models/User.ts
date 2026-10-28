import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

interface UserAttributes {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  phone: string | null;
  cpf: string | null;
  newsletter: boolean;
  newsletterConsentAt: Date | null;
  sellerAuthorized: boolean;
  isAdmin: boolean;
  blockedAt: Date | null;
  blockedReason: string | null;
  blockedRevokedSeller: boolean;
  storefrontBio: string | null;
  storefrontCity: string | null;
  storefrontMaterials: string[] | null;
  avatarKey: string | null;
  coverKey: string | null;
  createdAt: Date;
  updatedAt: Date;
}

type UserCreationAttributes = Optional<
  UserAttributes,
  "id"
  | "phone"
  | "cpf"
  | "newsletter"
  | "newsletterConsentAt"
  | "sellerAuthorized" | "isAdmin"
  | "blockedAt" | "blockedReason" | "blockedRevokedSeller"
  | "storefrontBio" | "storefrontCity" | "storefrontMaterials"
  | "avatarKey" | "coverKey"
  | "createdAt" | "updatedAt"
>;

export class User
  extends Model<UserAttributes, UserCreationAttributes>
  implements UserAttributes
{
  declare id: string;
  declare name: string;
  declare email: string;
  declare passwordHash: string;
  declare phone: string | null;
  declare cpf: string | null;
  declare newsletter: boolean;
  declare newsletterConsentAt: Date | null;
  declare sellerAuthorized: boolean;
  declare isAdmin: boolean;
  declare blockedAt: Date | null;
  declare blockedReason: string | null;
  declare blockedRevokedSeller: boolean;
  declare storefrontBio: string | null;
  declare storefrontCity: string | null;
  declare storefrontMaterials: string[] | null;
  declare avatarKey: string | null;
  declare coverKey: string | null;
  declare createdAt: Date;
  declare updatedAt: Date;
}

User.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    passwordHash: {
      type: DataTypes.STRING,
      allowNull: false,
      field: "password_hash",
    },
    phone: {
      type: DataTypes.STRING(11),
      allowNull: true,
    },
    cpf: {
      type: DataTypes.STRING(11),
      allowNull: true,
    },
    newsletter: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    newsletterConsentAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "newsletter_consent_at",
    },
    sellerAuthorized: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: "seller_authorized",
    },
    isAdmin: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: "is_admin",
    },
    blockedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "blocked_at",
    },
    blockedReason: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "blocked_reason",
    },
    blockedRevokedSeller: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: "blocked_revoked_seller",
    },
    storefrontBio: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "storefront_bio",
    },
    storefrontCity: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: "storefront_city",
    },
    storefrontMaterials: {
      type: DataTypes.ARRAY(DataTypes.TEXT),
      allowNull: true,
      field: "storefront_materials",
    },
    avatarKey: {
      type: DataTypes.STRING(255),
      allowNull: true,
      field: "avatar_key",
    },
    coverKey: {
      type: DataTypes.STRING(255),
      allowNull: true,
      field: "cover_key",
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
    tableName: "users",
    timestamps: true,
    underscored: true,
  },
);
