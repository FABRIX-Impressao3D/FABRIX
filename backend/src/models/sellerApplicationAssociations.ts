import { User } from "./User";
import { SellerApplication } from "./SellerApplication";

// User - SellerApplication (1:N)
User.hasMany(SellerApplication, {
  foreignKey: "userId",
  as: "sellerApplications",
});

SellerApplication.belongsTo(User, {
  foreignKey: "userId",
  as: "user",
});
