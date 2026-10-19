import { Router } from "express";
import { CouponController } from "../controllers/couponController";
import { AuthMiddleware } from "../middlewares/authMiddleware";
import { couponValidateLimiter } from "../middlewares/rateLimiters";

const couponRoutes = Router();
const couponController = new CouponController();
const authMiddleware = new AuthMiddleware();

// authenticate antes do limitador: ele conta por usuário.
couponRoutes.post(
  "/validate",
  authMiddleware.authenticate,
  couponValidateLimiter,
  couponController.validate,
);

export { couponRoutes };
