import { Router } from "express";
import { UserController } from "../controllers/userController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const userRoutes = Router();
const userController = new UserController();
const authMiddleware = new AuthMiddleware();

userRoutes.post("/", userController.create);
userRoutes.get("/all", userController.getAll);

userRoutes.use(authMiddleware.authenticate);

userRoutes.get("/me", userController.getMe);

export { userRoutes };
