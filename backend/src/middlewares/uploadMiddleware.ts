import multer from "multer";
import { AppError } from "../errors/AppError";

const modelExtensions = new Set([".stl", ".obj", ".3mf", ".zip"]);
const imageExtensions = new Set([".png", ".jpg", ".jpeg", ".webp"]);

const createUpload = (allowedExtensions: Set<string>, maxFileSize: number) =>
  multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxFileSize,
      files: 1,
    },
    fileFilter: (_req, file, callback) => {
      const extension = file.originalname
        .slice(file.originalname.lastIndexOf("."))
        .toLowerCase();

      if (!allowedExtensions.has(extension)) {
        callback(new AppError("Tipo de arquivo não permitido.", 400));
        return;
      }

      callback(null, true);
    },
  }).single("file");

export const modelUpload = createUpload(modelExtensions, 250 * 1024 * 1024);
export const thumbnailUpload = createUpload(
  imageExtensions,
  10 * 1024 * 1024,
);
