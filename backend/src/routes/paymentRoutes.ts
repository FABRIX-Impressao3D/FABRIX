import { Router } from "express";
import { PaymentController } from "../controllers/paymentController";
import { AuthMiddleware } from "../middlewares/authMiddleware";
import { checkoutLimiter } from "../middlewares/rateLimiters";

const paymentRoutes = Router();
const paymentController = new PaymentController();
const authMiddlware = new AuthMiddleware();

paymentRoutes.use(authMiddlware.authenticate);

paymentRoutes.post(
  "/checkout-session",
  checkoutLimiter,
  paymentController.createCheckoutSession,
);
paymentRoutes.get("/options", paymentController.getOptions);
paymentRoutes.get("/order/:orderId", paymentController.getPaymentByOrder);

export { paymentRoutes };
