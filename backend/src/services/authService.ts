import { createHash, randomBytes, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt, { SignOptions } from "jsonwebtoken";
import { Transaction } from "sequelize";
import { sequelize } from "../config/database";
import { env } from "../config/env";
import { AppError } from "../errors/AppError";
import { AuthRefreshToken } from "../models/AuthRefreshToken";
import { PasswordResetToken } from "../models/PasswordResetToken";
import { mailProvider } from "../providers/MailProvider/implementations/NodemailerMailProvider";
import { buildPasswordResetEmail } from "../providers/MailProvider/templates/passwordResetEmail";
import { User } from "../models/User";

interface LoginData {
  email: string;
  password: string;
  // true = sessão longa (JWT_REFRESH_TOKEN_TTL_DAYS); false = curta.
  remember: boolean;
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
const PASSWORD_RESET_TOKEN_BYTES = 48;
const MINUTE_IN_MS = 60 * 1000;
const HOUR_IN_MS = 60 * 60 * 1000;
const DAY_IN_MS = 24 * HOUR_IN_MS;

const hashToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");

// Mesma mensagem para qualquer falha, para não revelar o motivo ao cliente.
export const blockedAccountMessage = (reason: string | null) => {
  const motive = reason?.trim().replace(/[.!?\s]+$/, "");

  return `Sua conta está bloqueada${motive ? `: ${motive}` : ""}. Para contestar, fale com o suporte pela página de ajuda.`;
};

const invalidSession = () => new AppError("Sessão inválida ou expirada.", 401);

// Comparado quando o e-mail não existe: a resposta leva o mesmo tempo do bcrypt
// e não revela quais e-mails têm conta.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(randomUUID(), 12);

export class AuthService {
  public async login(data: LoginData) {
    const user = await User.findOne({
      where: { email: data.email },
    });

    const passwordMatches = await bcrypt.compare(
      data.password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH,
    );

    if (!user || !passwordMatches) {
      throw new AppError("E-mail ou senha inválidos", 401);
    }

    // Depois da senha: o motivo só aparece para quem prova ser o dono da conta.
    if (user.blockedAt) {
      throw new AppError(blockedAccountMessage(user.blockedReason), 403);
    }

    // Cada login inicia uma nova família de refresh tokens.
    const { token: refreshToken } = await this.issueRefreshToken(
      user.id,
      randomUUID(),
      data.remember,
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

        // Conta bloqueada não renova a sessão (encerra as que já estavam abertas).
        const owner = await User.findByPk(current.userId, {
          attributes: ["id", "blockedAt"],
          transaction,
        });

        if (!owner || owner.blockedAt) {
          return { status: "invalid" };
        }

        // Rotação: o novo precisa existir antes, por causa da FK
        // replaced_by_token_id.
        const next = await this.issueRefreshToken(
          current.userId,
          current.familyId,
          // A rotação mantém o tipo de sessão escolhido no login: sem isso
          // uma sessão curta viraria longa na primeira renovação.
          current.remember,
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
  public async logoutAll(
    userId: string,
    transaction?: Transaction,
  ): Promise<void> {
    await AuthRefreshToken.update(
      { revokedAt: new Date() },
      { where: { userId, revokedAt: null }, transaction },
    );
  }

  // Sempre termina sem erro, exista o e-mail ou não: a resposta não pode
  // revelar quais e-mails têm conta.
  public async requestPasswordReset(email: string): Promise<void> {
    const user = await User.findOne({ where: { email } });

    if (!user) {
      return;
    }

    const token = randomBytes(PASSWORD_RESET_TOKEN_BYTES).toString("base64url");

    await sequelize.transaction(async (transaction) => {
      // Só o link mais recente vale.
      await PasswordResetToken.update(
        { usedAt: new Date() },
        { where: { userId: user.id, usedAt: null }, transaction },
      );

      await PasswordResetToken.create(
        {
          userId: user.id,
          tokenHash: hashToken(token),
          expiresAt: new Date(
            Date.now() + env.passwordResetTtlMinutes * MINUTE_IN_MS,
          ),
        },
        { transaction },
      );
    });

    const link = `${env.frontendUrl}/redefinir-senha?token=${token}`;

    try {
      await mailProvider.send(
        buildPasswordResetEmail(
          user.email,
          user.name,
          link,
          env.passwordResetTtlMinutes,
        ),
      );
    } catch (error) {
      console.error(
        JSON.stringify({
          timestamp: new Date().toISOString(),
          level: "error",
          event: "password_reset_email_failed",
          userId: user.id,
          message: error instanceof Error ? error.message : String(error),
        }),
      );
    }
  }

  public async resetPassword(
    rawToken: string,
    newPassword: string,
  ): Promise<void> {
    const passwordHash = await bcrypt.hash(newPassword, 12);

    const valid = await sequelize.transaction(async (transaction) => {
      // FOR UPDATE: o mesmo link não é usado por duas requisições juntas.
      const record = await PasswordResetToken.findOne({
        where: { tokenHash: hashToken(rawToken) },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (
        !record ||
        record.usedAt ||
        record.expiresAt.getTime() <= Date.now()
      ) {
        return false;
      }

      await record.update({ usedAt: new Date() }, { transaction });
      await User.update(
        { passwordHash },
        { where: { id: record.userId }, transaction },
      );
      // Quem trocou a senha por suspeita não pode manter sessões antigas.
      await this.logoutAll(record.userId, transaction);

      return true;
    });

    if (!valid) {
      throw new AppError("Link inválido ou expirado.", 400);
    }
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
    remember: boolean,
    transaction?: Transaction,
  ) {
    const token = randomBytes(REFRESH_TOKEN_BYTES).toString("base64url");

    const record = await AuthRefreshToken.create(
      {
        userId,
        familyId,
        tokenHash: hashToken(token),
        remember,
        expiresAt: new Date(
          Date.now() +
            (remember
              ? env.jwtRefreshTokenTtlDays * DAY_IN_MS
              : env.jwtRefreshTokenShortTtlHours * HOUR_IN_MS),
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
