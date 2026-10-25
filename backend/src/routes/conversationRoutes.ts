import { Router } from "express";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { ConversationController } from "../controllers/conversationController";
import {
  AuthenticatedRequest,
  AuthMiddleware,
} from "../middlewares/authMiddleware";

const conversationRoutes = Router();
const authMiddleware = new AuthMiddleware();
const conversationController = new ConversationController();

const messageRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req) => {
    const authenticatedRequest = req as AuthenticatedRequest;

    return authenticatedRequest.userId ?? ipKeyGenerator(req.ip ?? "unknown");
  },
  message: {
    error: "Muitas mensagens enviadas. Tente novamente em alguns instantes.",
  },
});

conversationRoutes.use(authMiddleware.authenticate);

conversationRoutes.post(
  "/creators/:creatorId",
  conversationController.openConversation,
);

conversationRoutes.get("/", conversationController.getConversations);
conversationRoutes.get("/:id", conversationController.getConversation);
conversationRoutes.get("/:id/messages", conversationController.getMessages);
conversationRoutes.post(
  "/:id/messages",
  messageRateLimiter,
  conversationController.sendMessage,
);
conversationRoutes.delete(
  "/:id/messages/:messageId",
  conversationController.deleteMessage,
);
conversationRoutes.patch(
  "/:id/read",
  conversationController.markMessagesAsRead,
);

export { conversationRoutes };
