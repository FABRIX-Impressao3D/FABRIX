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

// Papel de vendedor
adminRoutes.patch("/sellers/:userId/revoke", adminController.revokeSeller);
adminRoutes.patch("/sellers/:userId/restore", adminController.restoreSeller);

// Repasses (o Pix é pago por fora; aqui só se registra)
adminRoutes.get("/payouts/summary", adminController.getPayoutSummary);
adminRoutes.get("/payouts", adminController.listPayouts);
adminRoutes.post("/payouts", adminController.createPayout);

export { adminRoutes };
