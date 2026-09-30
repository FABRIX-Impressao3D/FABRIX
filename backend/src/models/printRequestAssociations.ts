import { DigitalModel } from "./DigitalModel";
import { PrintRequest } from "./PrintRequest";
import { User } from "./User";

// User - PrintRequest (1:N)
User.hasMany(PrintRequest, {
  foreignKey: "userId",
  as: "printRequests",
});

PrintRequest.belongsTo(User, {
  foreignKey: "userId",
  as: "user",
});

// DigitalModel - PrintRequest (1:N)
DigitalModel.hasMany(PrintRequest, {
  foreignKey: "digitalModelId",
  as: "printRequests",
});

PrintRequest.belongsTo(DigitalModel, {
  foreignKey: "digitalModelId",
  as: "digitalModel",
});
