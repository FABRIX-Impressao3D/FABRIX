import { AuthRefreshToken } from "./AuthRefreshToken";
import { User } from "./User";

User.hasMany(AuthRefreshToken, {
  foreignKey: "userId",
  as: "refreshTokens",
});

AuthRefreshToken.belongsTo(User, {
  foreignKey: "userId",
  as: "user",
});

AuthRefreshToken.belongsTo(AuthRefreshToken, {
  foreignKey: "replacedByTokenId",
  as: "replacedBy",
});
