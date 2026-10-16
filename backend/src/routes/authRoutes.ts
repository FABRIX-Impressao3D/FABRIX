import { Router } from "express";
import { AuthController } from "../controllers/authController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const authRoutes = Router();
const authController = new AuthController();
const authMiddleware = new AuthMiddleware();

authRoutes.post("/login", authController.login);
authRoutes.post("/refresh", authController.refresh);
authRoutes.post("/forgot-password", authController.forgotPassword);
authRoutes.post("/reset-password", authController.resetPassword);
authRoutes.post("/logout", authController.logout);
authRoutes.post(
  "/logout-all",
  authMiddleware.authenticate,
  authController.logoutAll,
);

export { authRoutes };
