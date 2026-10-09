import { Payout } from "./Payout";
import { User } from "./User";

Payout.belongsTo(User, {
  foreignKey: "sellerId",
  as: "seller",
});
