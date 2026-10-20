import { AdminAuditLog } from "./AdminAuditLog";
import { User } from "./User";

AdminAuditLog.belongsTo(User, { foreignKey: "actorId", as: "actor" });
User.hasMany(AdminAuditLog, { foreignKey: "actorId", as: "auditLogs" });
