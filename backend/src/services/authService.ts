import { createHash, randomBytes, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt, { SignOptions } from "jsonwebtoken";
import { Transaction } from "sequelize";
import { sequelize } from "../config/database";
import { env } from "../config/env";
import { AppError } from "../errors/AppError";
import { AuthRefreshToken } from "../models/AuthRefreshToken";
import { User } from "../models/User";

interface LoginData {
  email: string;
  password: string;
}

export interface AuthTokens {
  accessToken: string;
  accessTokenExpiresAt: Date;
  refreshToken: string;
}

type RefreshOutcome =
  | { status: "ok"; userId: string; refreshToken: string }
  | { status: "invalid" }
  | { status: "reuse"; userId: string; familyId: string };

const REFRESH_TOKEN_BYTES = 48;
const DAY_IN_MS = 24 * 60 * 60 * 1000;

const hashToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");

// Mesma mensagem para qualquer falha, para não revelar o motivo ao cliente.
const invalidSession = () => new AppError("Sessão inválida ou expirada.", 401);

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

    // Cada login inicia uma nova família de refresh tokens.
    const { token: refreshToken } = await this.issueRefreshToken(
      user.id,
      randomUUID(),
    );

    const tokens: AuthTokens = {
      ...this.signAccessToken(user.id),
      refreshToken,
    };

    return { user, tokens };
  }

  public async refresh(rawToken: string): Promise<AuthTokens> {
    const tokenHash = hashToken(rawToken);

    const outcome = await sequelize.transaction(
      async (transaction): Promise<RefreshOutcome> => {
        // FOR UPDATE: duas requisições com o mesmo token não passam juntas.
        const current = await AuthRefreshToken.findOne({
          where: { tokenHash },
          transaction,
          lock: transaction.LOCK.UPDATE,
        });

        if (!current) {
          return { status: "invalid" };
        }

        // Token já usado/revogado sendo apresentado de novo = reutilização.
        // Revoga a família inteira. Não lançar erro aqui: o rollback
        // desfaria a revogação.
        if (current.revokedAt) {
          await this.revokeFamily(current.familyId, transaction);

          return {
            status: "reuse",
            userId: current.userId,
            familyId: current.familyId,
          };
        }

        if (current.expiresAt.getTime() <= Date.now()) {
          return { status: "invalid" };
        }

        // Rotação: o novo precisa existir antes, por causa da FK
        // replaced_by_token_id.
        const next = await this.issueRefreshToken(
          current.userId,
          current.familyId,
          transaction,
        );

        await current.update(
          {
            revokedAt: new Date(),
            replacedByTokenId: next.record.id,
          },
          { transaction },
        );

        return {
          status: "ok",
          userId: current.userId,
          refreshToken: next.token,
        };
      },
    );

    if (outcome.status === "reuse") {
      console.warn(
        JSON.stringify({
          timestamp: new Date().toISOString(),
          level: "warn",
          event: "refresh_token_reuse_detected",
          userId: outcome.userId,
          familyId: outcome.familyId,
        }),
      );
    }

    if (outcome.status !== "ok") {
      throw invalidSession();
    }

    return {
      ...this.signAccessToken(outcome.userId),
      refreshToken: outcome.refreshToken,
    };
  }

  // Encerra a sessão (família) do token informado. Idempotente: token
  // desconhecido ou já revogado não gera erro.
  public async logout(rawToken: string): Promise<void> {
    const token = await AuthRefreshToken.findOne({
      where: { tokenHash: hashToken(rawToken) },
    });

    if (token) {
      await this.revokeFamily(token.familyId);
    }
  }

  // Encerra todas as sessões do usuário.
  public async logoutAll(userId: string): Promise<void> {
    await AuthRefreshToken.update(
      { revokedAt: new Date() },
      { where: { userId, revokedAt: null } },
    );
  }

  private signAccessToken(userId: string) {
    const accessToken = jwt.sign({ sub: userId }, env.jwtSecret, {
      expiresIn: env.jwtAccessTokenTtl as SignOptions["expiresIn"],
    });

    const { exp } = jwt.decode(accessToken) as { exp: number };

    return {
      accessToken,
      accessTokenExpiresAt: new Date(exp * 1000),
    };
  }

  private async issueRefreshToken(
    userId: string,
    familyId: string,
    transaction?: Transaction,
  ) {
    const token = randomBytes(REFRESH_TOKEN_BYTES).toString("base64url");

    const record = await AuthRefreshToken.create(
      {
        userId,
        familyId,
        tokenHash: hashToken(token),
        expiresAt: new Date(
          Date.now() + env.jwtRefreshTokenTtlDays * DAY_IN_MS,
        ),
      },
      { transaction },
    );

    return { record, token };
  }

  private async revokeFamily(
    familyId: string,
    transaction?: Transaction,
  ): Promise<void> {
    await AuthRefreshToken.update(
      { revokedAt: new Date() },
      { where: { familyId, revokedAt: null }, transaction },
    );
  }
}
