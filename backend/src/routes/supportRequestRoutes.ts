import { Router } from "express";
import { SupportRequestController } from "../controllers/supportRequestController";
import { AuthMiddleware } from "../middlewares/authMiddleware";
import { supportRequestLimiter } from "../middlewares/rateLimiters";

const supportRequestRoutes = Router();
const authMiddleware = new AuthMiddleware();
const supportRequestController = new SupportRequestController();

// Pública: visitantes também falam com a equipe. Com login, o chamado
// fica ligado à conta.
supportRequestRoutes.post(
  "/",
  authMiddleware.authenticateOptional,
  supportRequestLimiter,
  supportRequestController.create,
);

export { supportRequestRoutes };
