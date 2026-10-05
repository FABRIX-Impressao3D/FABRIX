import { Router } from "express";
import { ContentReportController } from "../controllers/contentReportController";
import { AuthMiddleware } from "../middlewares/authMiddleware";

const contentReportRoutes = Router();
const authMiddleware = new AuthMiddleware();
const contentReportController = new ContentReportController();

contentReportRoutes.use(authMiddleware.authenticate);

contentReportRoutes.post(
  "/comments/:id",
  contentReportController.createCommentReport,
);

contentReportRoutes.use(authMiddleware.requireAdmin);

contentReportRoutes.get("/", contentReportController.getReports);
contentReportRoutes.patch("/:id/review", contentReportController.review);

export { contentReportRoutes };
