import { Router } from "express";
import { CreatorController } from "../controllers/creatorController";
import { AuthMiddleware } from "../middlewares/authMiddleware";
import { CreatorFollowController } from "../controllers/creatorFollowController";

const authMiddleware = new AuthMiddleware();
const creatorFollowController = new CreatorFollowController();

const creatorRoutes = Router();
const creatorController = new CreatorController();

creatorRoutes.get("/:id/models", creatorController.getModels);
creatorRoutes.get(
  "/:id/follow-state",
  authMiddleware.authenticate,
  creatorFollowController.getState,
);

creatorRoutes.put(
  "/:id/follow",
  authMiddleware.authenticate,
  creatorFollowController.follow,
);

creatorRoutes.delete(
  "/:id/follow",
  authMiddleware.authenticate,
  creatorFollowController.unfollow,
);
creatorRoutes.get("/:id", creatorController.getById);

export { creatorRoutes };
