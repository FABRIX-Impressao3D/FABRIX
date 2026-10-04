import { Router } from "express";
import { UserBlockController } from "../controllers/userBlockController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const userBlockRoutes = Router();
const authMiddleware = new AuthMiddleware();
const userBlockController = new UserBlockController();

userBlockRoutes.use(authMiddleware.authenticate);

userBlockRoutes.get("/me/blocks", userBlockController.getBlockedUsers);
userBlockRoutes.put("/users/:id/block", userBlockController.block);
userBlockRoutes.delete("/users/:id/block", userBlockController.unblock);

export { userBlockRoutes };
