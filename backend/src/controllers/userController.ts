import type { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { UserService, type UpdateUserData } from "../services/userService";
import { BaseController } from "./baseController";
import { User } from "../models/User";
import { Request, Response } from "express";
import { AppError } from "../errors/AppError";
import { storageProvider } from "../providers/StorageProvider/implementations/S3StorageProvider";
import { parsePositiveInt } from "./sellerDashboardController";
import {
  requireCpf,
  requireEmail,
  requireEnumValue,
  requireOptionalBoolean,
  requirePassword,
  requirePhone,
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
      phone: user.phone,
      newsletter: user.newsletter,
      sellerAuthorized: user.sellerAuthorized,
      isAdmin: user.isAdmin,
      avatarUrl: user.avatarKey
        ? storageProvider.getPublicUrl(user.avatarKey)
        : null,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  // Só para o próprio usuário: o CPF não vai para /users/all nem para o
  // cadastro, que usam o serialize genérico.
  private serializeSelf(user: User) {
    return { ...this.serialize(user), cpf: user.cpf };
  }

  // Lista paginada (admin): ?page&limit&search&role=seller|admin|customer&sort
  public getAll = async (req: Request, res: Response) => {
    const rawSearch = req.query.search;
    let search: string | undefined;

    if (rawSearch !== undefined) {
      if (typeof rawSearch !== "string") {
        throw new AppError("Busca inválida.", 400);
      }
      search = rawSearch.trim().slice(0, 100) || undefined;
    }

    const role =
      typeof req.query.role === "string" && req.query.role !== ""
        ? requireEnumValue(
            req.query.role,
            ["seller", "admin", "customer"] as const,
            "Filtro de perfil inválido. Use seller, admin ou customer.",
          )
        : undefined;

    const sort =
      typeof req.query.sort === "string" && req.query.sort !== ""
        ? requireEnumValue(
            req.query.sort,
            ["newest", "oldest", "name"] as const,
            "Ordenação inválida. Use newest, oldest ou name.",
          )
        : "newest";

    const result = await this.userService.search({
      search,
      role,
      sort,
      page: parsePositiveInt(req.query.page, 1, 100000),
      limit: parsePositiveInt(req.query.limit, 20, 100),
    });

    return res.status(200).json({
      data: result.items.map((user) => this.serialize(user)),
      pagination: result.pagination,
    });
  };

  public create = async (req: Request, res: Response) => {
    const { name, email, phone, newsletter, password } = req.body;

    const normalizedName = requireTrimmedString(
      name,
      "O nome não pode estar vazio.",
    );
    if (normalizedName.length > 100) {
      throw new AppError("O nome pode ter no máximo 100 caracteres.", 400);
    }

    const normalizedEmail = requireEmail(email, "Informe um e-mail válido.");

    const normalizedPhone = requirePhone(
      phone,
      "Informe um telefone válido com DDD.",
    );

    const normalizedNewsletter = requireOptionalBoolean(
      newsletter,
      "O campo newsletter deve ser verdadeiro ou falso.",
    );

    const normalizedPassword = requirePassword(
      password,
      "A senha deve ter entre 8 e 72 caracteres.",
    );

    const user = await this.userService.create({
      name: normalizedName,
      email: normalizedEmail,
      phone: normalizedPhone,
      newsletter: normalizedNewsletter,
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
      data: this.serializeSelf(user),
    });
  };

  public updateMe = async (req: AuthenticatedRequest, res: Response) => {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }

    const body = req.body as Record<string, unknown>;
    const allowed = ["name", "phone", "cpf", "newsletter", "avatarKey"];
    const unknown = Object.keys(body).filter((key) => !allowed.includes(key));

    if (unknown.length > 0) {
      throw new AppError(
        `Campos não permitidos: ${unknown.join(", ")}. Só é possível alterar nome, telefone, CPF, newsletter e foto de perfil.`,
        400,
      );
    }

    const data: UpdateUserData = {};

    if (body.name !== undefined) {
      const name = requireTrimmedString(
        body.name,
        "O nome não pode estar vazio.",
      );
      if (name.length > 100) {
        throw new AppError("O nome pode ter no máximo 100 caracteres.", 400);
      }
      data.name = name;
    }

    if (body.phone !== undefined) {
      data.phone = requirePhone(
        body.phone,
        "Informe um telefone válido com DDD.",
      );
    }

    if (body.cpf !== undefined) {
      // null remove o CPF.
      data.cpf =
        body.cpf === null
          ? null
          : requireCpf(body.cpf, "Informe um CPF válido.");
    }

    if (body.newsletter !== undefined) {
      if (typeof body.newsletter !== "boolean") {
        throw new AppError(
          "O campo newsletter deve ser verdadeiro ou falso.",
          400,
        );
      }
      data.newsletter = body.newsletter;
    }

    if (body.avatarKey !== undefined) {
      // null remove a foto.
      data.avatarKey =
        body.avatarKey === null
          ? null
          : requireTrimmedString(body.avatarKey, "Foto de perfil inválida.");
    }

    if (Object.keys(data).length === 0) {
      throw new AppError("Informe ao menos um campo para alterar.", 400);
    }

    const user = await this.userService.update(req.userId, data);

    return res.status(200).json({
      data: this.serializeSelf(user),
    });
  };
}
