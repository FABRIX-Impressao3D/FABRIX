import { Router } from "express";
import { ContentReportController } from "../controllers/contentReportController";
import { AuthMiddleware } from "../middlewares/authMiddleware";
import { reportLimiter } from "../middlewares/rateLimiters";

const contentReportRoutes = Router();
const authMiddleware = new AuthMiddleware();
const contentReportController = new ContentReportController();

contentReportRoutes.use(authMiddleware.authenticate);

contentReportRoutes.post(
  "/comments/:id",
  reportLimiter,
  contentReportController.createCommentReport,
);

contentReportRoutes.post(
  "/models/:id",
  reportLimiter,
  contentReportController.createModelReport,
);

contentReportRoutes.post(
  "/conversations/:id",
  reportLimiter,
  contentReportController.createConversationReport,
);

contentReportRoutes.get("/mine", contentReportController.getMine);
contentReportRoutes.get("/mine/:id", contentReportController.getMineById);

contentReportRoutes.use(authMiddleware.requireAdmin);

contentReportRoutes.get("/", contentReportController.getReports);
contentReportRoutes.get("/:id", contentReportController.getReport);
contentReportRoutes.patch("/:id/review", contentReportController.review);

export { contentReportRoutes };
