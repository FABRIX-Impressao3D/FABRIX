import { Router } from "express";
import { ModelInteractionController } from "../controllers/modelInteractionController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const favoriteRoutes = Router();
const authMiddleware = new AuthMiddleware();
const modelInteractionController = new ModelInteractionController();

favoriteRoutes.use(authMiddleware.authenticate);

favoriteRoutes.get("/me/favorites", modelInteractionController.getFavorites);

export { favoriteRoutes };
