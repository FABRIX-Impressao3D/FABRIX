import { Op, UniqueConstraintError, type Order, type WhereOptions } from "sequelize";
import { AppError } from "../errors/AppError";
import { User } from "../models/User";
import { storageProvider } from "../providers/StorageProvider/implementations/S3StorageProvider";
import { BaseService } from "./baseService";
import { UploadService } from "./uploadService";
import bcrypt from "bcryptjs";

interface CreateUserData {
  name: string;
  email: string;
  password: string;
  phone: string;
  newsletter: boolean;
}

export interface UpdateUserData {
  name?: string;
  phone?: string;
  cpf?: string | null;
  newsletter?: boolean;
  // null remove a foto; texto é a fileKey devolvida por POST /api/uploads/avatar.
  avatarKey?: string | null;
}

export type UserRoleFilter = "seller" | "admin" | "customer";
export type UserSort = "newest" | "oldest" | "name";

export interface UserSearchParams {
  search?: string;
  role?: UserRoleFilter;
  sort: UserSort;
  page: number;
  limit: number;
}

// "%" e "_" do termo digitado valem como letras, não como curingas do LIKE.
const escapeLike = (term: string): string => term.replace(/[\\%_]/g, "\\$&");

const USER_ORDER: Record<UserSort, Order> = {
  newest: [["createdAt", "DESC"], ["id", "ASC"]],
  oldest: [["createdAt", "ASC"], ["id", "ASC"]],
  name: [["name", "ASC"], ["id", "ASC"]],
};

const cpfInUse = () => new AppError("Este CPF já está em uso.", 409);

export class UserService extends BaseService<User> {
  constructor() {
    super(User);
  }

  // Listagem do admin: busca por nome/e-mail, filtro por papel e paginação.
  public async search(params: UserSearchParams) {
    const where: WhereOptions<User> = {};
    const conditions: WhereOptions<User>[] = [];

    if (params.search) {
      const pattern = `%${escapeLike(params.search)}%`;
      conditions.push({
        [Op.or]: [{ name: { [Op.iLike]: pattern } }, { email: { [Op.iLike]: pattern } }],
      });
    }
    if (params.role === "seller") {
      conditions.push({ sellerAuthorized: true });
    } else if (params.role === "admin") {
      conditions.push({ isAdmin: true });
    } else if (params.role === "customer") {
      conditions.push({ sellerAuthorized: false, isAdmin: false });
    }

    const { count, rows } = await this.model.findAndCountAll({
      where: conditions.length > 0 ? { [Op.and]: conditions } : where,
      order: USER_ORDER[params.sort],
      limit: params.limit,
      offset: (params.page - 1) * params.limit,
    });

    return {
      items: rows,
      pagination: {
        page: params.page,
        limit: params.limit,
        totalItems: count,
        totalPages: Math.ceil(count / params.limit),
      },
    };
  }

  public async create(data: CreateUserData): Promise<User> {
    const existingUser = await this.model.findOne({
      where: { email: data.email },
    });

    if (existingUser) {
      throw new AppError("Este e-mail já está em uso.", 409);
    }

    const passwordHash = await bcrypt.hash(data.password, 12);

    try {
      return await User.create({
        name: data.name,
        email: data.email,
        phone: data.phone,
        newsletter: data.newsletter,
        newsletterConsentAt: data.newsletter ? new Date() : null,
        passwordHash,
      });
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new AppError("Este e-mail já está em uso.", 409);
      }

      throw error;
    }
  }

  // Atualiza só os campos informados. O consentimento de novidades registra
  // a data na transição para "aceito" e a limpa ao revogar; reenviar o
  // mesmo valor não mexe na data original.
  public async update(userId: string, data: UpdateUserData): Promise<User> {
    const user = await this.getById(userId);

    if (data.cpf && data.cpf !== user.cpf) {
      const existing = await this.model.findOne({ where: { cpf: data.cpf } });

      if (existing && existing.id !== user.id) {
        throw cpfInUse();
      }
    }

    if (data.name !== undefined) user.name = data.name;
    if (data.phone !== undefined) user.phone = data.phone;
    if (data.cpf !== undefined) user.cpf = data.cpf;

    let replacedAvatar: string | null = null;

    if (data.avatarKey !== undefined && data.avatarKey !== user.avatarKey) {
      if (data.avatarKey !== null) {
        await new UploadService().assertOwned(userId, data.avatarKey, "avatar");
      }

      replacedAvatar = user.avatarKey;
      user.avatarKey = data.avatarKey;
    }

    if (data.newsletter !== undefined && data.newsletter !== user.newsletter) {
      user.newsletter = data.newsletter;
      user.newsletterConsentAt = data.newsletter ? new Date() : null;
    }

    let saved: User;

    try {
      saved = await user.save();
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw cpfInUse();
      }

      throw error;
    }

    // Foto trocada ou removida: apaga a antiga (o arquivo é público).
    if (replacedAvatar) {
      await storageProvider.deleteFile(replacedAvatar).catch(() => undefined);
    }

    return saved;
  }
}
