import { Router } from "express";
import { UploadController } from "../controllers/uploadController";
import { AuthMiddleware } from "../middlewares/authMiddleware";
import {
  modelUpload,
  thumbnailUpload,
} from "../middlewares/uploadMiddleware";

const uploadRoutes = Router();
const uploadController = new UploadController();
const authMiddleware = new AuthMiddleware();

uploadRoutes.use(authMiddleware.authenticate);
uploadRoutes.use(authMiddleware.requireSellerAuthorization);

uploadRoutes.post("/model", modelUpload, uploadController.uploadModel);
uploadRoutes.post(
  "/thumbnail",
  thumbnailUpload,
  uploadController.uploadThumbnail,
);

export { uploadRoutes };
