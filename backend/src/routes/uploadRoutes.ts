import { Router } from "express";
import { UploadController } from "../controllers/uploadController";
import { AuthMiddleware } from "../middlewares/authMiddleware";
import { uploadLimiter } from "../middlewares/rateLimiters";
import {
  modelUpload,
  portfolioUpload,
  thumbnailUpload,
} from "../middlewares/uploadMiddleware";

const uploadRoutes = Router();
const uploadController = new UploadController();
const authMiddleware = new AuthMiddleware();

uploadRoutes.use(authMiddleware.authenticate);

// Qualquer usuário logado envia o arquivo que quer imprimir.
uploadRoutes.post(
  "/print-file",
  uploadLimiter,
  modelUpload,
  uploadController.uploadPrintFile,
);

// Quem pede para vender ainda não é vendedor: anexa o portfólio aqui.
uploadRoutes.post(
  "/portfolio",
  uploadLimiter,
  portfolioUpload,
  uploadController.uploadPortfolio,
);

// As rotas abaixo são só de vendedores autorizados.
uploadRoutes.use(authMiddleware.requireSellerAuthorization);

uploadRoutes.post(
  "/model",
  uploadLimiter,
  modelUpload,
  uploadController.uploadModel,
);
uploadRoutes.post(
  "/thumbnail",
  uploadLimiter,
  thumbnailUpload,
  uploadController.uploadThumbnail,
);

export { uploadRoutes };
