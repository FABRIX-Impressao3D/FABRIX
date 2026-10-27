import multer from "multer";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { AppError } from "../errors/AppError";

const modelExtensions = new Set([".stl", ".obj", ".3mf", ".zip"]);
const imageExtensions = new Set([".png", ".jpg", ".jpeg", ".webp"]);

const uploadDirectory = path.join(os.tmpdir(), "fabrix-uploads");
mkdirSync(uploadDirectory, { recursive: true });

const createUpload = (allowedExtensions: Set<string>, maxFileSize: number) =>
  multer({
    // Arquivos grandes vão para o disco temporário, não para a memória.
    storage: multer.diskStorage({
      destination: uploadDirectory,
      filename: (_req, _file, callback) => callback(null, randomUUID()),
    }),
    limits: {
      fileSize: maxFileSize,
      files: 1,
    },
    fileFilter: (_req, file, callback) => {
      const extension = path.extname(file.originalname).toLowerCase();

      if (!allowedExtensions.has(extension)) {
        callback(new AppError("Tipo de arquivo não permitido.", 400));
        return;
      }

      callback(null, true);
    },
  }).single("file");

export const modelUpload = createUpload(modelExtensions, 250 * 1024 * 1024);
// Anexos do portfólio da solicitação de venda: imagem ou PDF, 10 MB.
const portfolioExtensions = new Set([...imageExtensions, ".pdf"]);

export const portfolioUpload = createUpload(
  portfolioExtensions,
  10 * 1024 * 1024,
);
// Avatar e capa da vitrine: só imagem.
export const avatarUpload = createUpload(imageExtensions, 2 * 1024 * 1024);
export const coverUpload = createUpload(imageExtensions, 5 * 1024 * 1024);
export const thumbnailUpload = createUpload(imageExtensions, 10 * 1024 * 1024);
