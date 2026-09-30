import type { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { UserService } from "../services/userService";
import { BaseController } from "./baseController";
import { User } from "../models/User";
import { Request, Response } from "express";
import { AppError } from "../errors/AppError";

export class UserController extends BaseController<User> {
  private readonly userService: UserService;

  constructor() {
    const userService = new UserService();

    super(userService);

    this.userService = userService;
  }

  protected serialize(user: User) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      sellerAuthorized: user.sellerAuthorized,
      isAdmin: user.isAdmin,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  public create = async (req: Request, res: Response) => {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      throw new AppError("Nome, e-mail e senha são obrigatórios.", 400);
    }
    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);

    if (!normalizedName) {
      throw new AppError("O nome não pode estar vazio.", 400);
    }

    if (!validEmail) {
      throw new AppError("Informe um e-mail válido.", 400);
    }

    if (password.length < 8) {
      throw new AppError("A senha deve ter pelo menos 8 caracteres.", 400);
    }

    const user = await this.userService.create({
      name: normalizedName,
      email: normalizedEmail,
      password,
    });

    return res.status(201).json({
      data: this.serialize(user),
    });
  };

  public getMe = async (req: AuthenticatedRequest, res: Response) => {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }

    const user = await this.userService.getById(req.userId);

    return res.status(200).json({
      data: this.serialize(user),
    });
  };
}
