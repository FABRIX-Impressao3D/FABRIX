import { Payout } from "./Payout";
import { User } from "./User";

Payout.belongsTo(User, {
  foreignKey: "sellerId",
  as: "seller",
});

// Quem registrou o repasse (admin).
Payout.belongsTo(User, {
  foreignKey: "paidBy",
  as: "paidByUser",
});
