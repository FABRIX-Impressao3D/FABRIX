import { UniqueConstraintError } from "sequelize";
import { AppError } from "../errors/AppError";
import { User } from "../models/User";
import { BaseService } from "./baseService";
import bcrypt from "bcryptjs";

interface CreateUserData {
  name: string;
  email: string;
  password: string;
  phone: string;
}

export class UserService extends BaseService<User> {
  constructor() {
    super(User);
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
        passwordHash,
      });
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new AppError("Este e-mail já está em uso.", 409);
      }

      throw error;
    }
  }
}
