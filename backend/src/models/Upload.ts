import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";
import type { MeshAnalysis } from "../utils/mesh/meshAccumulator";

export type UploadKind =
  | "model"
  | "thumbnail"
  | "portfolio"
  | "avatar"
  | "cover";

interface UploadAttributes {
  id: string;
  ownerId: string;
  fileKey: string;
  kind: UploadKind;
  originalName: string;
  contentType: string;
  sizeBytes: number;
  analysis: MeshAnalysis | null;
  createdAt: Date;
  updatedAt: Date;
}

type UploadCreationAttributes = Optional<
  UploadAttributes,
  "id" | "analysis" | "createdAt" | "updatedAt"
>;

export class Upload
  extends Model<UploadAttributes, UploadCreationAttributes>
  implements UploadAttributes
{
  declare id: string;
  declare ownerId: string;
  declare fileKey: string;
  declare kind: UploadKind;
  declare originalName: string;
  declare contentType: string;
  declare sizeBytes: number;
  declare analysis: MeshAnalysis | null;
  declare createdAt: Date;
  declare updatedAt: Date;
}

Upload.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    ownerId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "owner_id",
    },
    fileKey: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      field: "file_key",
    },
    kind: {
      type: DataTypes.ENUM("model", "thumbnail", "portfolio"),
      allowNull: false,
    },
    originalName: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: "original_name",
    },
    contentType: {
      type: DataTypes.STRING(100),
      allowNull: false,
      field: "content_type",
    },
    sizeBytes: {
      type: DataTypes.BIGINT,
      allowNull: false,
      field: "size_bytes",
    },
    analysis: {
      type: DataTypes.JSONB,
      allowNull: true,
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
    tableName: "uploads",
    timestamps: true,
    underscored: true,
  },
);
