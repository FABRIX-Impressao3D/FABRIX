import { Router } from "express";
import { CreatorController } from "../controllers/creatorController";
import { AuthMiddleware } from "../middlewares/authMiddleware";
import { socialActionLimiter } from "../middlewares/rateLimiters";
import { CreatorFollowController } from "../controllers/creatorFollowController";

const authMiddleware = new AuthMiddleware();
const creatorFollowController = new CreatorFollowController();

const creatorRoutes = Router();
const creatorController = new CreatorController();

creatorRoutes.get(
  "/suggestions",
  authMiddleware.authenticateOptional,
  creatorController.getSuggestions,
);

creatorRoutes.get("/:id/models", creatorController.getModels);
creatorRoutes.get(
  "/:id/follow-state",
  authMiddleware.authenticate,
  creatorFollowController.getState,
);

creatorRoutes.get(
  "/:id/models",
  authMiddleware.authenticateOptional,
  creatorController.getModels,
);

creatorRoutes.get(
  "/:id/followers",
  authMiddleware.authenticateOptional,
  creatorFollowController.getFollowers,
);
creatorRoutes.get(
  "/:id/following",
  authMiddleware.authenticateOptional,
  creatorFollowController.getCreatorFollowing,
);

creatorRoutes.put(
  "/:id/follow",
  authMiddleware.authenticate,
  socialActionLimiter,
  creatorFollowController.follow,
);

creatorRoutes.delete(
  "/:id/follow",
  authMiddleware.authenticate,
  socialActionLimiter,
  creatorFollowController.unfollow,
);
creatorRoutes.get("/:id", creatorController.getById);

export { creatorRoutes };
