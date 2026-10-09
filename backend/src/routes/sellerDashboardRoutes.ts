import { Router } from "express";
import { SellerDashboardController } from "../controllers/sellerDashboardController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const sellerDashboardRoutes = Router();
const controller = new SellerDashboardController();
const authMiddleware = new AuthMiddleware();

sellerDashboardRoutes.use(authMiddleware.authenticate);

sellerDashboardRoutes.get("/balance", controller.getBalance);
sellerDashboardRoutes.get("/sales", controller.getSales);
sellerDashboardRoutes.get("/payouts", controller.getPayouts);
sellerDashboardRoutes.get("/payout-settings", controller.getPayoutSettings);
sellerDashboardRoutes.put("/payout-settings", controller.savePayoutSettings);

export { sellerDashboardRoutes };
