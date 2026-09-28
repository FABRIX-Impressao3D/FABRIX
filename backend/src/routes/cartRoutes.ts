import { Router } from "express";
import { AuthMiddleware } from "../middlewares/authMiddleware";
import { CartController } from "../controllers/cartController";

const cartRoutes = Router();
const cartController = new CartController();
const authMiddleware = new AuthMiddleware();

cartRoutes.use(authMiddleware.authenticate);

cartRoutes.get("/", cartController.getCart);
cartRoutes.post("/items", cartController.addItem);
cartRoutes.delete("/items/:id", cartController.removeItem);
cartRoutes.delete("/", cartController.clearCart);

export { cartRoutes };
