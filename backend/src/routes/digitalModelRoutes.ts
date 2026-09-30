import { Router } from "express";
import { DigitalModelController } from "../controllers/digitalModelController";
import { AuthMiddleware } from "../middlewares/authMiddleware";
import { PurchaseController } from "../controllers/purchaseController";

const digitalModelRoutes = Router();
const digitalModelController = new DigitalModelController();
const purchaseController = new PurchaseController();
const authMiddleware = new AuthMiddleware();

// Públicas
digitalModelRoutes.get("/", digitalModelController.getPublished);
digitalModelRoutes.get(
  "/mine",
  authMiddleware.authenticate,
  authMiddleware.requireSellerAuthorization,
  digitalModelController.getMine,
);

digitalModelRoutes.get(
  "/:id/download",
  authMiddleware.authenticate,
  purchaseController.getDownloadAuthorization,
);
digitalModelRoutes.get("/:id", digitalModelController.getPublishedById);

// Vendedores
digitalModelRoutes.use(authMiddleware.authenticate);
digitalModelRoutes.use(authMiddleware.requireSellerAuthorization);

digitalModelRoutes.post("/", digitalModelController.create);
digitalModelRoutes.patch("/:id", digitalModelController.update);
digitalModelRoutes.delete("/:id", digitalModelController.archive);

export { digitalModelRoutes };
