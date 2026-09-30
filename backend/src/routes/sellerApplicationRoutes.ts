import { Router } from "express";
import { SellerApplicationController } from "../controllers/sellerApplicationController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const sellerApplicationRoutes = Router();
const sellerApplicationController = new SellerApplicationController();
const authMiddleware = new AuthMiddleware();

sellerApplicationRoutes.use(authMiddleware.authenticate);

sellerApplicationRoutes.post("/", sellerApplicationController.create);
sellerApplicationRoutes.get("/mine", sellerApplicationController.getMine);
sellerApplicationRoutes.get("/", sellerApplicationController.getAll);
sellerApplicationRoutes.get("/:id", sellerApplicationController.getById);
sellerApplicationRoutes.patch("/:id/approve", sellerApplicationController.approve);
sellerApplicationRoutes.patch("/:id/reject", sellerApplicationController.reject);

export { sellerApplicationRoutes };
