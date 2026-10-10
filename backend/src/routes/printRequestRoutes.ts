import { Router } from "express";
import { PrintRequestController } from "../controllers/printRequestController";
import { AuthMiddleware } from "../middlewares/authMiddleware";
import { checkoutLimiter, printRequestLimiter } from "../middlewares/rateLimiters";

const printRequestRoutes = Router();
const printRequestController = new PrintRequestController();
const authMiddleware = new AuthMiddleware();

printRequestRoutes.post("/estimate", printRequestController.estimate);

printRequestRoutes.use(authMiddleware.authenticate);

printRequestRoutes.post(
  "/",
  printRequestLimiter,
  printRequestController.create,
);
printRequestRoutes.get("/mine", printRequestController.getMine);
printRequestRoutes.get("/:id", printRequestController.getById);
printRequestRoutes.post(
  "/:id/checkout-session",
  checkoutLimiter,
  printRequestController.createCheckoutSession,
);
printRequestRoutes.patch("/:id/cancel", printRequestController.cancel);

export { printRequestRoutes };
