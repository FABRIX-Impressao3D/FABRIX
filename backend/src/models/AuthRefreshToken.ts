import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

interface AuthRefreshTokenAttributes {
  id: string;
  userId: string;
  familyId: string;
  tokenHash: string;
  expiresAt: Date;
  remember: boolean;
  revokedAt: Date | null;
  replacedByTokenId: string | null;
  createdAt: Date;
}

type AuthRefreshTokenCreationAttributes = Optional<
  AuthRefreshTokenAttributes,
  "id" | "remember" | "revokedAt" | "replacedByTokenId" | "createdAt"
>;

export class AuthRefreshToken
  extends Model<AuthRefreshTokenAttributes, AuthRefreshTokenCreationAttributes>
  implements AuthRefreshTokenAttributes
{
  declare id: string;
  declare userId: string;
  declare familyId: string;
  declare tokenHash: string;
  declare expiresAt: Date;
  declare remember: boolean;
  declare revokedAt: Date | null;
  declare replacedByTokenId: string | null;
  declare createdAt: Date;
}

AuthRefreshToken.init(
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
      field: "user_id",
    },
    familyId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "family_id",
    },
    tokenHash: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
      field: "token_hash",
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: "expires_at",
    },
    remember: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    revokedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "revoked_at",
    },
    replacedByTokenId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "replaced_by_token_id",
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
    tableName: "auth_refresh_tokens",
    timestamps: false,
    underscored: true,
  },
);
