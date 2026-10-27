import { Router } from "express";
import { AdminController } from "../controllers/adminController";
import { CouponController } from "../controllers/couponController";
import { ShippingController } from "../controllers/shippingController";
import { AuthMiddleware } from "../middlewares/authMiddleware";
import { SupportRequestController } from "../controllers/supportRequestController";

const adminRoutes = Router();
const adminController = new AdminController();
const couponController = new CouponController();
const shippingController = new ShippingController();
const authMiddleware = new AuthMiddleware();
const supportRequestController = new SupportRequestController();

adminRoutes.use(authMiddleware.authenticate, authMiddleware.requireAdmin);

// Painel: totais e filas mais antigas
adminRoutes.get("/overview", adminController.overview);

// Atividade recente (histórico de ações dos administradores)
adminRoutes.get("/activity", adminController.listActivity);

// Responsável pelos itens das filas (atribuir, reatribuir, liberar)
adminRoutes.put(
  "/queue-assignments/:targetType/:targetId",
  adminController.assignQueueItem,
);

// Moderação de modelos
adminRoutes.get("/digital-models", adminController.listModels);
adminRoutes.get("/digital-models/:id", adminController.getModel);
adminRoutes.get("/digital-models/:id/file", adminController.getModelFile);
adminRoutes.patch("/digital-models/:id/approve", adminController.approveModel);
adminRoutes.patch("/digital-models/:id/reject", adminController.rejectModel);
adminRoutes.patch("/digital-models/:id/suspend", adminController.suspendModel);
adminRoutes.patch("/digital-models/:id/restore", adminController.restoreModel);

// Usuários
adminRoutes.get("/users", adminController.listUsers);
adminRoutes.get("/users/:userId", adminController.getUser);
adminRoutes.patch("/users/:userId/admin", adminController.setUserAdmin);
adminRoutes.patch("/users/:userId/block", adminController.blockUser);
adminRoutes.patch("/users/:userId/unblock", adminController.unblockUser);

// Cupons de desconto (o código não muda; para parar de usar, desative)
adminRoutes.get("/coupons", couponController.adminList);
adminRoutes.post("/coupons", couponController.adminCreate);
adminRoutes.patch("/coupons/:id", couponController.adminUpdate);

// Frete por região (valor fixo e prazo em dias úteis)
adminRoutes.get("/shipping-rates", shippingController.adminList);
adminRoutes.patch("/shipping-rates/:region", shippingController.adminUpdate);

// Caixa de suporte ("Fale com a Fabrix"); a resposta é enviada por e-mail
adminRoutes.get("/support-requests", supportRequestController.adminList);
adminRoutes.get("/support-requests/:id", supportRequestController.adminGet);
adminRoutes.patch(
  "/support-requests/:id",
  supportRequestController.adminUpdate,
);

// Papel de vendedor
adminRoutes.patch("/sellers/:userId/revoke", adminController.revokeSeller);
adminRoutes.patch("/sellers/:userId/restore", adminController.restoreSeller);

// Repasses (o Pix é pago por fora; aqui só se registra)
adminRoutes.get("/payouts/summary", adminController.getPayoutSummary);
adminRoutes.get("/payouts/export", adminController.exportPayouts);
adminRoutes.get("/payouts/sellers/:userId", adminController.getPayoutSeller);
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
