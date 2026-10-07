import { Response } from "express";
import { Request } from "express";
import { AuthService } from "../services/authService";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { requireTrimmedString } from "../validation/input";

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

    const { user, tokens } = await this.authService.login({
      email: email.trim().toLowerCase(),
      password,
    });

    res.status(200).json({
      data: {
        ...tokens,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          sellerAuthorized: user.sellerAuthorized,
          isAdmin: user.isAdmin,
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

  public logoutAll = async (req: AuthenticatedRequest, res: Response) => {
    await this.authService.logoutAll(req.userId as string);

    res.status(204).send();
  };
}
