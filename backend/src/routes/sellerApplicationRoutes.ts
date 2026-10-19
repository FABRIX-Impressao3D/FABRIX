import { Router } from "express";
import { SellerApplicationController } from "../controllers/sellerApplicationController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const sellerApplicationRoutes = Router();
const sellerApplicationController = new SellerApplicationController();
const authMiddleware = new AuthMiddleware();

// Todas as rotas de solicitação de vendedor exigem autenticação
sellerApplicationRoutes.use(authMiddleware.authenticate);

// Rotas do Usuário Comum
sellerApplicationRoutes.post("/", sellerApplicationController.create);
sellerApplicationRoutes.put("/draft", sellerApplicationController.saveDraft);
sellerApplicationRoutes.post("/:id/submit", sellerApplicationController.submit);
sellerApplicationRoutes.get("/mine", sellerApplicationController.getMine);

// Rotas Exclusivas do Administrador
sellerApplicationRoutes.get(
  "/",
  authMiddleware.requireAdmin,
  sellerApplicationController.getAll,
);
sellerApplicationRoutes.get(
  "/:id",
  authMiddleware.requireAdmin,
  sellerApplicationController.getById,
);
sellerApplicationRoutes.patch(
  "/:id/start-review",
  authMiddleware.requireAdmin,
  sellerApplicationController.startReview,
);
sellerApplicationRoutes.patch(
  "/:id/approve",
  authMiddleware.requireAdmin,
  sellerApplicationController.approve,
);
sellerApplicationRoutes.patch(
  "/:id/reject",
  authMiddleware.requireAdmin,
  sellerApplicationController.reject,
);

export { sellerApplicationRoutes };
