import { Router } from "express";
import { CreatorFollowController } from "../controllers/creatorFollowController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const followRoutes = Router();
const authMiddleware = new AuthMiddleware();
const creatorFollowController = new CreatorFollowController();

// authenticate por rota (router montado em /api).
followRoutes.get(
  "/me/following",
  authMiddleware.authenticate,
  creatorFollowController.getFollowing,
);

export { followRoutes };
