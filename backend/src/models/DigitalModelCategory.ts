import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database";

interface DigitalModelCategoryAttributes {
  digitalModelId: string;
  categoryId: string;
}

export class DigitalModelCategory
  extends Model<DigitalModelCategoryAttributes>
  implements DigitalModelCategoryAttributes
{
  declare digitalModelId: string;
  declare categoryId: string;
}

DigitalModelCategory.init(
  {
    digitalModelId: {
      type: DataTypes.UUID,
      allowNull: false,
      primaryKey: true,
      field: "digital_model_id",
    },
    categoryId: {
      type: DataTypes.UUID,
      allowNull: false,
      primaryKey: true,
      field: "category_id",
    },
  },
  {
    sequelize,
    tableName: "digital_model_categories",
    timestamps: false,
    underscored: true,
  },
);
