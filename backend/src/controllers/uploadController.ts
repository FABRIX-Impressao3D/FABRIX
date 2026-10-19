import { Response } from "express";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { UploadKind } from "../models/Upload";
import { storageProvider } from "../providers/StorageProvider/implementations/S3StorageProvider";
import { UploadService } from "../services/uploadService";
import { getContentType, hasValidSignature } from "../validation/fileSignature";

export class UploadController {
  private readonly uploadService = new UploadService();

  private async store(
    req: AuthenticatedRequest,
    folder: "models" | "thumbnails" | "print-files" | "portfolio",
    kind: UploadKind,
    missingMessage: string,
  ): Promise<string> {
    const file = req.file;

    if (!file || !req.userId) {
      throw new AppError(missingMessage, 400);
    }

    try {
      const extension = path.extname(file.originalname).toLowerCase();

      if (!(await hasValidSignature(file.path, extension))) {
        throw new AppError(
          "O conteúdo do arquivo não corresponde ao tipo informado.",
          400,
        );
      }

      const contentType = getContentType(extension);

      const fileKey = await storageProvider.uploadFile(
        {
          path: file.path,
          size: file.size,
          originalname: file.originalname,
          mimetype: contentType,
        },
        folder,
      );

      try {
        await this.uploadService.register({
          ownerId: req.userId,
          fileKey,
          kind,
          originalName: file.originalname.slice(0, 255),
          contentType,
          sizeBytes: file.size,
        });
      } catch (error) {
        // Sem registro de dono o arquivo ficaria órfão no bucket.
        await storageProvider.deleteFile(fileKey).catch(() => undefined);
        throw error;
      }

      return fileKey;
    } finally {
      await unlink(file.path).catch(() => undefined);
    }
  }

  public uploadModel = async (req: AuthenticatedRequest, res: Response) => {
    const fileKey = await this.store(
      req,
      "models",
      "model",
      "O arquivo do modelo é obrigatório.",
    );

    return res.status(201).json({ data: { fileKey } });
  };

  public uploadPrintFile = async (req: AuthenticatedRequest, res: Response) => {
    const fileKey = await this.store(
      req,
      "print-files",
      "model",
      "O arquivo para impressão é obrigatório.",
    );

    return res.status(201).json({ data: { fileKey } });
  };

  // Anexo do portfólio da solicitação de venda (qualquer usuário logado).
  public uploadPortfolio = async (req: AuthenticatedRequest, res: Response) => {
    const fileKey = await this.store(
      req,
      "portfolio",
      "portfolio",
      "O arquivo do portfólio é obrigatório.",
    );

    return res.status(201).json({
      data: {
        fileKey,
        originalName: req.file?.originalname.slice(0, 255) ?? "",
        sizeBytes: req.file?.size ?? 0,
      },
    });
  };

  public uploadThumbnail = async (req: AuthenticatedRequest, res: Response) => {
    const fileKey = await this.store(
      req,
      "thumbnails",
      "thumbnail",
      "A imagem da thumbnail é obrigatória.",
    );

    return res.status(201).json({
      data: {
        fileKey,
        thumbnailUrl: storageProvider.getPublicUrl(fileKey),
      },
    });
  };
}
