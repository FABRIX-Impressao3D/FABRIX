import { DigitalModel } from "./DigitalModel";
import { ModelFavorite } from "./ModelFavorite";
import { ModelLike } from "./ModelLike";
import { User } from "./User";

User.belongsToMany(DigitalModel, {
  through: ModelLike,
  foreignKey: "userId",
  otherKey: "digitalModelId",
  as: "likedModels",
});

DigitalModel.belongsToMany(User, {
  through: ModelLike,
  foreignKey: "digitalModelId",
  otherKey: "userId",
  as: "likedBy",
});

User.belongsToMany(DigitalModel, {
  through: ModelFavorite,
  foreignKey: "userId",
  otherKey: "digitalModelId",
  as: "favoriteModels",
});

DigitalModel.belongsToMany(User, {
  through: ModelFavorite,
  foreignKey: "digitalModelId",
  otherKey: "userId",
  as: "favoritedBy",
});
