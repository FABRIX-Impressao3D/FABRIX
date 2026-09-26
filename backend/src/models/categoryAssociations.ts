import { Category } from "./Category";
import { DigitalModel } from "./DigitalModel";
import { DigitalModelCategory } from "./DigitalModelCategory";

DigitalModel.belongsToMany(Category, {
  through: DigitalModelCategory,
  foreignKey: "digitalModelId",
  otherKey: "categoryId",
  as: "categories",
});

Category.belongsToMany(DigitalModel, {
  through: DigitalModelCategory,
  foreignKey: "categoryId",
  otherKey: "digitalModelId",
  as: "digitalModels",
});
