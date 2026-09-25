import { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError";
import { env } from "../config/env";
import jwt from "jsonwebtoken";

export interface AuthenticatedRequest extends Request {
  userId?: string;
}

export class AuthMiddleware {
  public authenticate = (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction,
  ) => {
    const authorization = req.headers.authorization;

    if (!authorization) {
      return next(new AppError("Token de autenticação não informado", 401));
    }

    const [scheme, token] = authorization.split(" ");

    if (scheme !== "Bearer" || !token) {
      return next(new AppError("Token de autenticação inválido", 401));
    }

    try {
      const decoded = jwt.verify(token, env.jwtSecret);

      if (typeof decoded === "string" || typeof decoded.sub !== "string") {
        return next(new AppError("Token inválido", 401));
      }

      req.userId = decoded.sub;

      return next();
    } catch (error) {
      return next(new AppError("Token inválido ou expirado", 401));
    }
  };
}
