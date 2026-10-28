import { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError";
import { env } from "../config/env";
import jwt from "jsonwebtoken";
import { User } from "../models/User";

export interface AuthUser {
  id: string;
  sellerAuthorized: boolean;
  isAdmin: boolean;
}

export interface AuthenticatedRequest extends Request {
  userId?: string;
  authUser?: AuthUser;
}

export class AuthMiddleware {
  public authenticate = async (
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

    let userId: string;

    try {
      const decoded = jwt.verify(token, env.jwtSecret, {
        algorithms: ["HS256"],
      });

      if (typeof decoded === "string" || typeof decoded.sub !== "string") {
        return next(new AppError("Token inválido", 401));
      }

      userId = decoded.sub;
    } catch {
      return next(new AppError("Token inválido ou expirado", 401));
    }

    // Fora do try/catch de propósito: uma falha de banco deve virar 500,
    // e não "token inválido".
    const user = await User.findByPk(userId, {
      attributes: ["id", "sellerAuthorized", "isAdmin", "blockedAt"],
    });

    if (!user) {
      return next(new AppError("Token inválido ou expirado", 401));
    }

    // 401 (e não 403): o cliente tenta renovar, a renovação é recusada e a
    // pessoa volta ao login, onde vê o motivo.
    if (user.blockedAt) {
      return next(new AppError("Sua conta está bloqueada.", 401));
    }

    req.userId = user.id;
    req.authUser = {
      id: user.id,
      sellerAuthorized: user.sellerAuthorized,
      isAdmin: user.isAdmin,
    };

    return next();
  };

  // Para rotas públicas que mudam de conteúdo quando há alguém logado (por
  // exemplo, esconder comentários de usuários bloqueados). Sem token segue
  // como anônimo; com token inválido responde 401 como em qualquer rota.
  public authenticateOptional = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    if (!req.headers.authorization) {
      return next();
    }

    return this.authenticate(req, res, next);
  };

  public requireSellerAuthorization = (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction,
  ) => {
    if (!req.authUser) {
      return next(new AppError("Usuário não autenticado", 401));
    }

    if (!req.authUser.sellerAuthorized) {
      return next(
        new AppError(
          "Este usuário não possui autorização para vender no FABRIX",
          403,
        ),
      );
    }

    return next();
  };

  public requireAdmin = (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction,
  ) => {
    if (!req.authUser) {
      return next(new AppError("Usuário não autenticado", 401));
    }

    if (!req.authUser.isAdmin) {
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
