import { Router } from "express";
import { ShippingController } from "../controllers/shippingController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const shippingRoutes = Router();
const shippingController = new ShippingController();
const authMiddleware = new AuthMiddleware();

shippingRoutes.get(
  "/quote",
  authMiddleware.authenticate,
  shippingController.quote,
);

export { shippingRoutes };
