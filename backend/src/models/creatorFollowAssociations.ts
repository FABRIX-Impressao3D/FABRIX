import { CreatorFollow } from "./CreatorFollow";
import { User } from "./User";

User.belongsToMany(User, {
  through: CreatorFollow,
  foreignKey: "followerId",
  otherKey: "creatorId",
  as: "followingCreators",
});

User.belongsToMany(User, {
  through: CreatorFollow,
  foreignKey: "creatorId",
  otherKey: "followerId",
  as: "creatorFollowers",
});
