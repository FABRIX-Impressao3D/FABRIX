import { env } from "../config/env";
import { AppError } from "../errors/AppError";
import { User } from "../models/User";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

interface LoginData {
  email: string;
  password: string;
}

export class AuthService {
  public async login(data: LoginData) {
    const user = await User.findOne({
      where: { email: data.email },
    });

    if (!user) {
      throw new AppError("E-mail ou senha inválidos", 401);
    }

    const passwordMatches = await bcrypt.compare(
      data.password,
      user.passwordHash,
    );

    if (!passwordMatches) {
      throw new AppError("E-mail ou senha inválidos", 401);
    }

    const token = jwt.sign({ sub: user.id }, env.jwtSecret, {
      expiresIn: "1d",
    });

    return {
      user,
      token,
    };
  }
}
