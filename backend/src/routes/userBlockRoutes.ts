import { Router } from "express";
import { UserBlockController } from "../controllers/userBlockController";
import { AuthMiddleware } from "../middlewares/authMiddleware";
import { socialActionLimiter } from "../middlewares/rateLimiters";

const userBlockRoutes = Router();
const authMiddleware = new AuthMiddleware();
const userBlockController = new UserBlockController();

// authenticate por rota (router montado em /api).
userBlockRoutes.get(
  "/me/blocks",
  authMiddleware.authenticate,
  userBlockController.getBlockedUsers,
);
userBlockRoutes.put(
  "/users/:id/block",
  authMiddleware.authenticate,
  socialActionLimiter,
  userBlockController.block,
);
userBlockRoutes.delete(
  "/users/:id/block",
  authMiddleware.authenticate,
  socialActionLimiter,
  userBlockController.unblock,
);

export { userBlockRoutes };
