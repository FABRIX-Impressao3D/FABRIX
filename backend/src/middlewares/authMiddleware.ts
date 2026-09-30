import { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError";
import { env } from "../config/env";
import jwt from "jsonwebtoken";
import { User } from "../models/User";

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

  public requireSellerAuthorization = async (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction,
  ) => {
    if (!req.userId) {
      return next(new AppError("Usuário não autenticado", 401));
    }

    const user = await User.findByPk(req.userId);

    if (!user) {
      return next(new AppError("Usuário não encontrado", 404));
    }

    if (!user.sellerAuthorized) {
      return next(
        new AppError(
          "Este usuário não possuí autorização para vender no FABRIX",
          403,
        ),
      );
    }
    return next();
  };

  public requireAdmin = async (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction,
  ) => {
    if (!req.userId) {
      return next(new AppError("Usuário não autenticado", 401));
    }

    const user = await User.findByPk(req.userId);

    if (!user) {
      return next(new AppError("Usuário não encontrado", 404));
    }

    if (!user.isAdmin) {
      return next(
        new AppError(
          "Acesso negado. Apenas administradores podem executar esta ação.",
          403,
        ),
      );
    }

    return next();
  };
}
