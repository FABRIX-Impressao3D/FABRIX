import type { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { UserService } from "../services/userService";
import { BaseController } from "./baseController";
import { User } from "../models/User";
import { Request, Response } from "express";
import { AppError } from "../errors/AppError";
import {
  requireEmail,
  requirePassword,
  requireTrimmedString,
} from "../validation/input";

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

    const normalizedName = requireTrimmedString(
      name,
      "O nome não pode estar vazio.",
    );
    if (normalizedName.length > 100) {
      throw new AppError("O nome pode ter no máximo 100 caracteres.", 400);
    }

    const normalizedEmail = requireEmail(email, "Informe um e-mail válido.");

    const normalizedPassword = requirePassword(
      password,
      "A senha deve ter entre 8 e 72 caracteres.",
    );

    const user = await this.userService.create({
      name: normalizedName,
      email: normalizedEmail,
      password: normalizedPassword,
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
