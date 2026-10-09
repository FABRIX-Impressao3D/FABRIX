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

// Qualquer usuário logado envia o arquivo que quer imprimir.
uploadRoutes.post("/print-file", modelUpload, uploadController.uploadPrintFile);

// As rotas abaixo são só de vendedores autorizados.
uploadRoutes.use(authMiddleware.requireSellerAuthorization);

uploadRoutes.post("/model", modelUpload, uploadController.uploadModel);
uploadRoutes.post(
  "/thumbnail",
  thumbnailUpload,
  uploadController.uploadThumbnail,
);

export { uploadRoutes };
