import { Router } from "express";
import { ModelInteractionController } from "../controllers/modelInteractionController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const favoriteRoutes = Router();
const authMiddleware = new AuthMiddleware();
const modelInteractionController = new ModelInteractionController();

// authenticate por rota: este router é montado em /api e, com router.use,
// autenticaria toda requisição /api/* que passa por aqui a caminho de outros.
favoriteRoutes.get(
  "/me/favorites",
  authMiddleware.authenticate,
  modelInteractionController.getFavorites,
);

export { favoriteRoutes };
