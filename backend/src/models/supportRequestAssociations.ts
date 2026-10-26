import { SupportRequest } from "./SupportRequest";
import { User } from "./User";

User.hasMany(SupportRequest, {
  foreignKey: "userId",
  as: "supportRequests",
});

SupportRequest.belongsTo(User, {
  foreignKey: "userId",
  as: "user",
});
