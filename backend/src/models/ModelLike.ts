import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

interface ModelLikeAttributes {
  userId: string;
  digitalModelId: string;
  createdAt: Date;
}

type ModelLikeCreationAttributes = Optional<ModelLikeAttributes, "createdAt">;

export class ModelLike
  extends Model<ModelLikeAttributes, ModelLikeCreationAttributes>
  implements ModelLikeAttributes
{
  declare userId: string;
  declare digitalModelId: string;
  declare createdAt: Date;
}

ModelLike.init(
  {
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      primaryKey: true,
      field: "user_id",
    },
    digitalModelId: {
      type: DataTypes.UUID,
      allowNull: false,
      primaryKey: true,
      field: "digital_model_id",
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
    tableName: "model_likes",
    timestamps: false,
    underscored: true,
  },
);
