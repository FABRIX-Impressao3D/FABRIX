import { Router } from "express";
import { UserController } from "../controllers/userController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const userRoutes = Router();
const userController = new UserController();
const authMiddleware = new AuthMiddleware();

userRoutes.post("/", userController.create);

userRoutes.use(authMiddleware.authenticate);

userRoutes.get("/me", userController.getMe);
userRoutes.get(
  "/all",
  authMiddleware.requireAdmin,
  userController.getAll,
);

export { userRoutes };
