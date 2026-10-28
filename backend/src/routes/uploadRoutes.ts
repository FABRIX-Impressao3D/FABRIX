import { Router } from "express";
import { UploadController } from "../controllers/uploadController";
import { AuthMiddleware } from "../middlewares/authMiddleware";
import { uploadLimiter } from "../middlewares/rateLimiters";
import {
  avatarUpload,
  coverUpload,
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

// Foto de perfil: qualquer usuário logado (pasta pública do storage).
uploadRoutes.post(
  "/avatar",
  uploadLimiter,
  avatarUpload,
  uploadController.uploadAvatar,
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

// A capa da vitrine fica na pasta pública (como as thumbnails).
uploadRoutes.post(
  "/cover",
  uploadLimiter,
  coverUpload,
  uploadController.uploadCover,
);

export { uploadRoutes };
