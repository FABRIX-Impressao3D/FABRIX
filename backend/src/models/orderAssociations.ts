import { DigitalModel } from "./DigitalModel";
import { OrderItem } from "./OrdemItem";
import { Order } from "./Order";
import { User } from "./User";

// User - Order (1:N)
User.hasMany(Order, {
  foreignKey: "buyerId",
  as: "orders",
});
Order.belongsTo(User, {
  foreignKey: "buyerId",
  as: "buyer",
});

// Order - OrderItem (1:N)
Order.hasMany(OrderItem, {
  foreignKey: "orderId",
  as: "items",
});
OrderItem.belongsTo(Order, {
  foreignKey: "orderId",
  as: "order",
});

// DigitalModel - OrderItem (1:N)
DigitalModel.hasMany(OrderItem, {
  foreignKey: "digitalModelId",
  as: "orderItems",
});
OrderItem.belongsTo(DigitalModel, {
  foreignKey: "digitalModelId",
  as: "digitalModel",
});

// User - OrderItem (1:N)
User.hasMany(OrderItem, {
  foreignKey: "sellerId",
  as: "salesItems",
});
OrderItem.belongsTo(User, {
  foreignKey: "sellerId",
  as: "seller",
});
