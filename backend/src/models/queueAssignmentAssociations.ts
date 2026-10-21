import { QueueAssignment } from "./QueueAssignment";
import { User } from "./User";

QueueAssignment.belongsTo(User, { foreignKey: "assigneeId", as: "assignee" });
