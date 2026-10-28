import { Response, Request } from "express";
import { AuthService } from "../services/authService";
import { AppError } from "../errors/AppError";
import { storageProvider } from "../providers/StorageProvider/implementations/S3StorageProvider";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import {
  requireEmail,
  requireOptionalBoolean,
  requirePassword,
  requireTrimmedString,
} from "../validation/input";

export class AuthController {
  private readonly authService: AuthService;

  constructor() {
    this.authService = new AuthService();
  }

  public login = async (req: Request, res: Response) => {
    // No Express 5, req.body é undefined quando não há corpo. Daí o "?.".
    const email = req.body?.email;
    const password = req.body?.password;

    if (typeof email !== "string" || typeof password !== "string") {
      throw new AppError("E-mail e senha são obrigatórios.", 400);
    }

    // Ausente = true, como era antes do campo existir.
    const remember = requireOptionalBoolean(
      req.body?.remember,
      "O campo remember deve ser verdadeiro ou falso.",
      true,
    );

    const { user, tokens } = await this.authService.login({
      email: email.trim().toLowerCase(),
      password,
      remember,
    });

    res.status(200).json({
      data: {
        ...tokens,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          cpf: user.cpf,
          newsletter: user.newsletter,
          sellerAuthorized: user.sellerAuthorized,
          isAdmin: user.isAdmin,
          avatarUrl: user.avatarKey
            ? storageProvider.getPublicUrl(user.avatarKey)
            : null,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      },
    });
  };

  public refresh = async (req: Request, res: Response) => {
    const refreshToken = requireTrimmedString(
      req.body?.refreshToken,
      "O refresh token é obrigatório.",
    );

    const tokens = await this.authService.refresh(refreshToken);

    res.status(200).json({ data: tokens });
  };

  public logout = async (req: Request, res: Response) => {
    const refreshToken = requireTrimmedString(
      req.body?.refreshToken,
      "O refresh token é obrigatório.",
    );

    await this.authService.logout(refreshToken);

    res.status(204).send();
  };

  public forgotPassword = async (req: Request, res: Response) => {
    const email = requireEmail(req.body?.email, "Informe um e-mail válido.");

    await this.authService.requestPasswordReset(email);

    res.status(202).json({
      data: {
        message:
          "Se o e-mail estiver cadastrado, enviaremos um link para redefinir a senha.",
      },
    });
  };

  public resetPassword = async (req: Request, res: Response) => {
    const token = requireTrimmedString(
      req.body?.token,
      "O token é obrigatório.",
    );
    const password = requirePassword(
      req.body?.password,
      "A senha deve ter entre 8 e 72 caracteres.",
    );

    await this.authService.resetPassword(token, password);

    res.status(204).send();
  };

  public logoutAll = async (req: AuthenticatedRequest, res: Response) => {
    await this.authService.logoutAll(req.userId as string);

    res.status(204).send();
  };
}
