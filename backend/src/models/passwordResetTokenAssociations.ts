import { PasswordResetToken } from "./PasswordResetToken";
import { User } from "./User";

User.hasMany(PasswordResetToken, {
  foreignKey: "userId",
  as: "passwordResetTokens",
});

PasswordResetToken.belongsTo(User, {
  foreignKey: "userId",
  as: "user",
});
