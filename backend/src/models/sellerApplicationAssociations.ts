import { User } from "./User";
import { SellerApplication } from "./SellerApplication";
import { SellerApplicationEvent } from "./SellerApplicationEvent";

// User - SellerApplication (1:N)
User.hasMany(SellerApplication, {
  foreignKey: "userId",
  as: "sellerApplications",
});

SellerApplication.belongsTo(User, {
  foreignKey: "userId",
  as: "user",
});

// SellerApplication - SellerApplicationEvent (1:N): linha do tempo da solicitação
SellerApplication.hasMany(SellerApplicationEvent, {
  foreignKey: "applicationId",
  as: "events",
});

SellerApplicationEvent.belongsTo(SellerApplication, {
  foreignKey: "applicationId",
  as: "application",
});
