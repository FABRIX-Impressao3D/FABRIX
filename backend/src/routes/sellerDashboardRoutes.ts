import { Router } from "express";
import { StorefrontController } from "../controllers/storefrontController";
import { SellerDashboardController } from "../controllers/sellerDashboardController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const sellerDashboardRoutes = Router();
const controller = new SellerDashboardController();
const storefrontController = new StorefrontController();
const authMiddleware = new AuthMiddleware();

sellerDashboardRoutes.use(authMiddleware.authenticate);

sellerDashboardRoutes.get("/balance", controller.getBalance);
sellerDashboardRoutes.get("/sales", controller.getSales);
sellerDashboardRoutes.get("/payouts", controller.getPayouts);
sellerDashboardRoutes.get("/payout-settings", controller.getPayoutSettings);
sellerDashboardRoutes.put("/payout-settings", controller.savePayoutSettings);

// Vitrine pública do vendedor (bio, cidade, materiais, avatar e capa).
sellerDashboardRoutes.get(
  "/storefront",
  authMiddleware.requireSellerAuthorization,
  storefrontController.get,
);
sellerDashboardRoutes.put(
  "/storefront",
  authMiddleware.requireSellerAuthorization,
  storefrontController.update,
);

export { sellerDashboardRoutes };
