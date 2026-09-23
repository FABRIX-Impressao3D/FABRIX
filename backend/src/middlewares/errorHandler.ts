import { NextFunction, Request, Response } from "express";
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

  console.error(error);

  res.status(500).json({
    error: "Erro interno do servidor.",
  });
};
