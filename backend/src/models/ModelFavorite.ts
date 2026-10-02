import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

interface ModelFavoriteAttributes {
  userId: string;
  digitalModelId: string;
  createdAt: Date;
}

type ModelFavoriteCreationAttributes = Optional<
  ModelFavoriteAttributes,
  "createdAt"
>;

export class ModelFavorite
  extends Model<ModelFavoriteAttributes, ModelFavoriteCreationAttributes>
  implements ModelFavoriteAttributes
{
  declare userId: string;
  declare digitalModelId: string;
  declare createdAt: Date;
}

ModelFavorite.init(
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
    tableName: "model_favorites",
    timestamps: false,
    underscored: true,
  },
);
