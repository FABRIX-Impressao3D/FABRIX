import { Router } from "express";
import { UserController } from "../controllers/userController";
import { AuthMiddleware } from "../middlewares/authMiddleware";
import { profileUpdateLimiter, signupLimiter } from "../middlewares/rateLimiters";

const userRoutes = Router();
const userController = new UserController();
const authMiddleware = new AuthMiddleware();

userRoutes.post("/", signupLimiter, userController.create);

// authenticate por rota (e não router.use): este router é montado em
// /api/users e, com router.use, interceptaria também /api/users/:id/block,
// autenticando duas vezes e respondendo 401 a rotas inexistentes.
userRoutes.get("/me", authMiddleware.authenticate, userController.getMe);
userRoutes.patch(
  "/me",
  authMiddleware.authenticate,
  profileUpdateLimiter,
  userController.updateMe,
);
userRoutes.get(
  "/all",
  authMiddleware.authenticate,
  authMiddleware.requireAdmin,
  userController.getAll,
);

export { userRoutes };
