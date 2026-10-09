import { Router } from "express";
import { PaymentController } from "../controllers/paymentController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const paymentRoutes = Router();
const paymentController = new PaymentController();
const authMiddlware = new AuthMiddleware();

paymentRoutes.use(authMiddlware.authenticate);

paymentRoutes.post(
  "/checkout-session",
  paymentController.createCheckoutSession,
);
paymentRoutes.get("/order/:orderId", paymentController.getPaymentByOrder);

export { paymentRoutes };
