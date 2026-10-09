import { NextFunction, Request, Response } from "express";
import multer from "multer";
import { AppError } from "../errors/AppError";

const getMulterErrorMessage = (error: multer.MulterError): string => {
  switch (error.code) {
    case "LIMIT_PART_COUNT":
      return "A requisição contém partes demais.";
    case "LIMIT_FILE_SIZE":
      return "O arquivo excede o tamanho máximo permitido.";
    case "LIMIT_FILE_COUNT":
      return "É permitido enviar apenas um arquivo por vez.";
    case "LIMIT_FIELD_KEY":
      return "O nome de um campo do formulário é inválido ou muito longo.";
    case "LIMIT_FIELD_VALUE":
      return "O valor de um campo do formulário excede o limite permitido.";
    case "LIMIT_FIELD_COUNT":
      return "A requisição contém campos demais.";
    case "LIMIT_UNEXPECTED_FILE":
      return error.field
        ? `O campo de arquivo "${error.field}" não é aceito. Use o campo "file".`
        : 'Foi enviado um campo de arquivo inesperado. Use o campo "file".';
    case "MISSING_FIELD_NAME":
      return "Um campo do formulário está sem nome.";
    default:
      return "Não foi possível processar o upload.";
  }
};

const getBodyParserError = (
  error: unknown,
): { status: number; message: string } | null => {
  if (typeof error !== "object" || error === null || !("type" in error)) {
    return null;
  }

  switch (error.type) {
    case "entity.parse.failed":
      return {
        status: 400,
        message: "O corpo da requisição não é um JSON válido.",
      };
    case "entity.too.large":
      return {
        status: 413,
        message: "O corpo da requisição excede o limite permitido.",
      };
    case "encoding.unsupported":
    case "charset.unsupported":
      return {
        status: 415,
        message: "Codificação da requisição não suportada.",
      };
    default:
      return null;
  }
};

export const notFoundHandler = (_req: Request, res: Response) => {
  return res.status(404).json({
    error: "Rota não encontrada.",
    requestId: res.locals.requestId,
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
      requestId: res.locals.requestId,
    });
  }

  if (error instanceof multer.MulterError) {
    return res.status(400).json({
      error: getMulterErrorMessage(error),
      requestId: res.locals.requestId,
    });
  }

  const bodyParserError = getBodyParserError(error);

  if (bodyParserError) {
    return res.status(bodyParserError.status).json({
      error: bodyParserError.message,
      requestId: res.locals.requestId,
    });
  }

  console.error(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: "error",
      event: "unhandled_error",
      requestId: res.locals.requestId,
      method: _req.method,
      path: _req.path,
      error:
        error instanceof Error
          ? {
              name: error.name,
              message: error.message,
              stack: error.stack,
            }
          : error,
    }),
  );

  res.status(500).json({
    error: "Erro interno do servidor.",
    requestId: res.locals.requestId,
  });
};
