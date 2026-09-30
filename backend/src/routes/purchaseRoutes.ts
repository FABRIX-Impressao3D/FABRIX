import { Router } from "express";
import { PurchaseController } from "../controllers/purchaseController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const purchaseRoutes = Router();
const purchaseController = new PurchaseController();
const authMiddlware = new AuthMiddleware();

purchaseRoutes.use(authMiddlware.authenticate);

purchaseRoutes.get("/", purchaseController.getLibrary);

export { purchaseRoutes };
