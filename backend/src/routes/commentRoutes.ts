import { Router } from "express";
import { ModelCommentController } from "../controllers/modelCommentController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const commentRoutes = Router();
const authMiddleware = new AuthMiddleware();
const modelCommentController = new ModelCommentController();

commentRoutes.use(authMiddleware.authenticate);

commentRoutes.get("/:id", modelCommentController.getOne);
commentRoutes.delete("/:id", modelCommentController.delete);
commentRoutes.patch("/:id/hide", modelCommentController.hide);
commentRoutes.patch("/:id/restore", modelCommentController.restore);

export { commentRoutes };
