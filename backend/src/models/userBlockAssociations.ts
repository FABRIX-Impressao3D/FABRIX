import { UserBlock } from "./UserBlock";
import { User } from "./User";

User.belongsToMany(User, {
  through: UserBlock,
  foreignKey: "blockerId",
  otherKey: "blockedId",
  as: "blockedUsers",
});

User.belongsToMany(User, {
  through: UserBlock,
  foreignKey: "blockedId",
  otherKey: "blockerId",
  as: "blockedByUsers",
});

UserBlock.belongsTo(User, {
  foreignKey: "blockerId",
  as: "blocker",
});

UserBlock.belongsTo(User, {
  foreignKey: "blockedId",
  as: "blockedUser",
});
