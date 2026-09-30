import { Request, Response } from "express";
import { AppError } from "../errors/AppError";
import { storageProvider } from "../providers/StorageProvider/implementations/S3StorageProvider";

export class UploadController {
  public uploadModel = async (req: Request, res: Response) => {
    if (!req.file) {
      throw new AppError("O arquivo do modelo é obrigatório.", 400);
    }

    const fileKey = await storageProvider.uploadFile(req.file, "models");

    return res.status(201).json({
      data: {
        fileKey,
      },
    });
  };

  public uploadThumbnail = async (req: Request, res: Response) => {
    if (!req.file) {
      throw new AppError("A imagem da thumbnail é obrigatória.", 400);
    }

    const fileKey = await storageProvider.uploadFile(req.file, "thumbnails");

    return res.status(201).json({
      data: {
        fileKey,
        thumbnailUrl: storageProvider.getPublicUrl(fileKey),
      },
    });
  };
}
