import { Notification } from "./Notification";
import { User } from "./User";

User.hasMany(Notification, {
  foreignKey: "recipientId",
  as: "notifications",
});

Notification.belongsTo(User, {
  foreignKey: "recipientId",
  as: "recipient",
});

User.hasMany(Notification, {
  foreignKey: "actorId",
  as: "triggeredNotifications",
});

Notification.belongsTo(User, {
  foreignKey: "actorId",
  as: "actor",
});
