import { Router } from "express";
import { PrintRequestController } from "../controllers/printRequestController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const printRequestRoutes = Router();
const printRequestController = new PrintRequestController();
const authMiddleware = new AuthMiddleware();

printRequestRoutes.post("/estimate", printRequestController.estimate);

printRequestRoutes.use(authMiddleware.authenticate);

printRequestRoutes.post("/", printRequestController.create);
printRequestRoutes.get("/mine", printRequestController.getMine);
printRequestRoutes.get("/:id", printRequestController.getById);
printRequestRoutes.post(
  "/:id/checkout-session",
  printRequestController.createCheckoutSession,
);
printRequestRoutes.patch("/:id/cancel", printRequestController.cancel);

export { printRequestRoutes };
