import { Router } from "express";
import { ConversationController } from "../controllers/conversationController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const conversationRoutes = Router();
const authMiddleware = new AuthMiddleware();
const conversationController = new ConversationController();

conversationRoutes.use(authMiddleware.authenticate);

conversationRoutes.post(
  "/creators/:creatorId",
  conversationController.openConversation,
);

conversationRoutes.get("/", conversationController.getConversations);
conversationRoutes.get("/:id/messages", conversationController.getMessages);
conversationRoutes.post("/:id/messages", conversationController.sendMessage);
conversationRoutes.patch(
  "/:id/read",
  conversationController.markMessagesAsRead,
);

export { conversationRoutes };
