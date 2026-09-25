import { Router } from "express";
import { DigitalModelController } from "../controllers/digitalModelController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const digitalModelRoutes = Router();

const digitalModelController = new DigitalModelController();

const authMiddleware = new AuthMiddleware();

// Públicas
digitalModelRoutes.get("/", digitalModelController.getPublished);

// Vendedores
digitalModelRoutes.use(authMiddleware.authenticate);
digitalModelRoutes.use(authMiddleware.requireSellerAuthorization);

digitalModelRoutes.get("/mine", digitalModelController.getMine);
digitalModelRoutes.post("/", digitalModelController.create);
digitalModelRoutes.patch("/:id", digitalModelController.update);
digitalModelRoutes.delete("/:id", digitalModelController.archive);
digitalModelRoutes.get("/:id", digitalModelController.getPublishedById);

export { digitalModelRoutes };
