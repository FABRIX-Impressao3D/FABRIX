import { Router } from "express";
import { CreatorFollowController } from "../controllers/creatorFollowController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const followRoutes = Router();
const authMiddleware = new AuthMiddleware();
const creatorFollowController = new CreatorFollowController();

followRoutes.use(authMiddleware.authenticate);

followRoutes.get("/me/following", creatorFollowController.getFollowing);

export { followRoutes };
