import { Router } from "express";
import { DigitalModelController } from "../controllers/digitalModelController";
import { AuthMiddleware } from "../middlewares/authMiddleware";
import {
  commentLimiter,
  previewLimiter,
  reactionLimiter,
} from "../middlewares/rateLimiters";
import { PurchaseController } from "../controllers/purchaseController";
import { ModelInteractionController } from "../controllers/modelInteractionController";
import { ModelCommentController } from "../controllers/modelCommentController";

const digitalModelRoutes = Router();
const digitalModelController = new DigitalModelController();
const purchaseController = new PurchaseController();
const authMiddleware = new AuthMiddleware();
const modelInteractionController = new ModelInteractionController();
const modelCommentController = new ModelCommentController();

// Públicas
// Auth opcional: com token a resposta inclui likedByMe/favoritedByMe.
digitalModelRoutes.get(
  "/",
  authMiddleware.authenticateOptional,
  digitalModelController.getPublished,
);
digitalModelRoutes.get(
  "/mine",
  authMiddleware.authenticate,
  authMiddleware.requireSellerAuthorization,
  digitalModelController.getMine,
);

digitalModelRoutes.get(
  "/:id/download",
  authMiddleware.authenticate,
  purchaseController.getDownloadAuthorization,
);
// Pública: o visualizador 3D aparece para visitantes também.
digitalModelRoutes.get(
  "/:id/preview",
  authMiddleware.authenticateOptional,
  previewLimiter,
  digitalModelController.getPreview,
);
digitalModelRoutes.get(
  "/:id/interactions",
  modelInteractionController.getPublicState,
);
digitalModelRoutes.get(
  "/:id/interactions/me",
  authMiddleware.authenticate,
  modelInteractionController.getMyState,
);

digitalModelRoutes.put(
  "/:id/like",
  authMiddleware.authenticate,
  reactionLimiter,
  modelInteractionController.like,
);

digitalModelRoutes.delete(
  "/:id/like",
  authMiddleware.authenticate,
  reactionLimiter,
  modelInteractionController.unlike,
);

digitalModelRoutes.put(
  "/:id/favorite",
  authMiddleware.authenticate,
  reactionLimiter,
  modelInteractionController.favorite,
);

digitalModelRoutes.delete(
  "/:id/favorite",
  authMiddleware.authenticate,
  reactionLimiter,
  modelInteractionController.unfavorite,
);

digitalModelRoutes.get(
  "/:id/comments",
  authMiddleware.authenticateOptional,
  modelCommentController.getPublic,
);

digitalModelRoutes.post(
  "/:id/comments",
  authMiddleware.authenticate,
  commentLimiter,
  modelCommentController.create,
);

digitalModelRoutes.get(
  "/:id",
  authMiddleware.authenticateOptional,
  digitalModelController.getPublishedById,
);

// Vendedores
digitalModelRoutes.use(authMiddleware.authenticate);
digitalModelRoutes.use(authMiddleware.requireSellerAuthorization);

digitalModelRoutes.post("/", digitalModelController.create);
digitalModelRoutes.patch("/:id", digitalModelController.update);
digitalModelRoutes.delete("/:id", digitalModelController.archive);

export { digitalModelRoutes };
