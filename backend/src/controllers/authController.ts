import { Request, Response } from "express";
import { AuthService } from "../services/authService";
import { AppError } from "../errors/AppError";

export class AuthController {
  private readonly authService: AuthService;

  constructor() {
    this.authService = new AuthService();
  }

  public login = async (req: Request, res: Response) => {
    const { email, password } = req.body;

    if (typeof email !== "string" || typeof password !== "string") {
      throw new AppError("E-mail e senha são obrigatórios.", 400);
    }

    const { user, token } = await this.authService.login({
      email: email.trim().toLowerCase(),
      password,
    });

    res.status(200).json({
      data: {
        token,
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
}
