import { Router } from "express";
import { AdminController } from "../controllers/adminController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const adminRoutes = Router();
const adminController = new AdminController();
const authMiddleware = new AuthMiddleware();

adminRoutes.use(authMiddleware.authenticate, authMiddleware.requireAdmin);

// Moderação de modelos
adminRoutes.get("/digital-models", adminController.listModels);
adminRoutes.get("/digital-models/:id/file", adminController.getModelFile);
adminRoutes.patch("/digital-models/:id/approve", adminController.approveModel);
adminRoutes.patch("/digital-models/:id/reject", adminController.rejectModel);
adminRoutes.patch("/digital-models/:id/suspend", adminController.suspendModel);
adminRoutes.patch("/digital-models/:id/restore", adminController.restoreModel);

// Usuários
adminRoutes.get("/users", adminController.listUsers);
adminRoutes.get("/users/:userId", adminController.getUser);

// Papel de vendedor
adminRoutes.patch("/sellers/:userId/revoke", adminController.revokeSeller);
adminRoutes.patch("/sellers/:userId/restore", adminController.restoreSeller);

// Repasses (o Pix é pago por fora; aqui só se registra)
adminRoutes.get("/payouts/summary", adminController.getPayoutSummary);
adminRoutes.get("/payouts", adminController.listPayouts);
adminRoutes.post("/payouts", adminController.createPayout);

// Impressão 3D (a operação é feita por administradores)
adminRoutes.get("/print-requests", adminController.listPrintRequests);
adminRoutes.get("/print-requests/:id", adminController.getPrintRequest);
adminRoutes.get(
  "/print-requests/:id/file",
  adminController.getPrintRequestFile,
);
adminRoutes.patch(
  "/print-requests/:id/quote",
  adminController.quotePrintRequest,
);
adminRoutes.patch(
  "/print-requests/:id/start-production",
  adminController.startPrintProduction,
);
adminRoutes.patch("/print-requests/:id/ship", adminController.shipPrintRequest);
adminRoutes.patch(
  "/print-requests/:id/deliver",
  adminController.deliverPrintRequest,
);
adminRoutes.patch(
  "/print-requests/:id/cancel",
  adminController.cancelPrintRequest,
);

export { adminRoutes };
