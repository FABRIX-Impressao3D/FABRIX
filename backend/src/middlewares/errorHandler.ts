import { NextFunction, Request, Response } from "express";
import multer from "multer";
import { AppError } from "../errors/AppError";

export const notFoundHandler = (_req: Request, res: Response) => {
  return res.status(404).json({
    error: "Rota não encontrada.",
  });
};

export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      error: error.message,
    });
  }

  if (error instanceof multer.MulterError) {
    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? "O arquivo excede o tamanho máximo permitido."
        : "Não foi possível processar o upload.";

    return res.status(400).json({ error: message });
  }

  console.error(error);

  res.status(500).json({
    error: "Erro interno do servidor.",
  });
};
