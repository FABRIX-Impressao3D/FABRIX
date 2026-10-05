import { Router } from "express";
import { NotificationController } from "../controllers/notificationController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const notificationRoutes = Router();
const authMiddleware = new AuthMiddleware();
const notificationController = new NotificationController();

notificationRoutes.use(authMiddleware.authenticate);

notificationRoutes.get("/", notificationController.getNotifications);
notificationRoutes.get("/unread-count", notificationController.getUnreadCount);
notificationRoutes.patch("/read-all", notificationController.markAllAsRead);
notificationRoutes.patch("/:id/read", notificationController.markAsRead);

export { notificationRoutes };
