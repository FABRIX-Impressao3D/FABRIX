import { Router } from "express";
import { OrderController } from "../controllers/orderController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const orderRoutes = Router();
const orderController = new OrderController();
const authMiddleware = new AuthMiddleware();

orderRoutes.use(authMiddleware.authenticate);

orderRoutes.post("/", orderController.createFromCart);
orderRoutes.get("/mine", orderController.getMine);
orderRoutes.get("/:id", orderController.getById);
orderRoutes.post("/:id/cancel", orderController.cancel);

export { orderRoutes };
