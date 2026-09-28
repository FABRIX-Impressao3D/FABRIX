import { Cart } from "./Cart";
import { CartItem } from "./CartItem";
import { DigitalModel } from "./DigitalModel";
import { User } from "./User";

// User - Cart (1:1)
User.hasOne(Cart, {
  foreignKey: "userId",
  as: "cart",
});

Cart.belongsTo(User, {
  foreignKey: "userId",
  as: "user",
});

// Cart - CartItem (1:N)
Cart.hasMany(CartItem, {
  foreignKey: "cartId",
  as: "items",
});

CartItem.belongsTo(Cart, {
  foreignKey: "cartId",
  as: "cart",
});

// DigitalModel - CartItem (1:N)

DigitalModel.hasMany(CartItem, {
  foreignKey: "digitalModelId",
  as: "cartItems",
});

CartItem.belongsTo(DigitalModel, {
  foreignKey: "digitalModelId",
  as: "digitalModel",
});
