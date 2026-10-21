import { Coupon } from "./Coupon";
import { CouponRedemption } from "./CouponRedemption";
import { Order } from "./Order";

Coupon.hasMany(CouponRedemption, { foreignKey: "couponId", as: "redemptions" });
CouponRedemption.belongsTo(Coupon, { foreignKey: "couponId", as: "coupon" });

CouponRedemption.belongsTo(Order, { foreignKey: "orderId", as: "order" });
Order.hasOne(CouponRedemption, { foreignKey: "orderId", as: "redemption" });

Order.belongsTo(Coupon, { foreignKey: "couponId", as: "coupon" });
