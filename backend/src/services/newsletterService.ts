import { createHash, randomBytes } from "node:crypto";
import { Op, UniqueConstraintError, where, fn, col } from "sequelize";
import { env } from "../config/env";
import { AppError } from "../errors/AppError";
import { NewsletterSubscriber } from "../models/NewsletterSubscriber";
import { mailProvider } from "../providers/MailProvider/implementations/NodemailerMailProvider";
import { buildNewsletterConfirmationEmail } from "../providers/MailProvider/templates/newsletterConfirmationEmail";

const TOKEN_BYTES = 48;
const CONFIRM_TTL_HOURS = 48;
const HOUR_IN_MS = 60 * 60 * 1000;

const hashToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");

const newToken = (): string => randomBytes(TOKEN_BYTES).toString("base64url");

const invalidLink = () => new AppError("Link inválido ou expirado.", 400);

export class NewsletterService {
  // Sempre termina sem erro, exista o e-mail ou não: a resposta não pode
  // revelar quem já está inscrito.
  public async subscribe(email: string): Promise<void> {
    const normalized = email.toLowerCase();

    let subscriber = await NewsletterSubscriber.findOne({
      where: where(fn("lower", col("email")), normalized),
    });

    if (subscriber?.status === "active") {
      return;
    }

    const token = newToken();
    const values = {
      status: "pending" as const,
      confirmTokenHash: hashToken(token),
      confirmExpiresAt: new Date(Date.now() + CONFIRM_TTL_HOURS * HOUR_IN_MS),
      unsubscribedAt: null,
    };

    try {
      if (subscriber) {
        // pending (novo link; o anterior deixa de valer) ou unsubscribed.
        await subscriber.update(values);
      } else {
        subscriber = await NewsletterSubscriber.create({
          email: normalized,
          unsubscribeToken: newToken(),
          ...values,
        });
      }
    } catch (error) {
      // Duas inscrições simultâneas do mesmo e-mail: a outra venceu.
      if (error instanceof UniqueConstraintError) {
        return;
      }

      throw error;
    }

    const confirmLink = `${env.frontendUrl}/newsletter/confirmar?token=${token}`;
    const unsubscribeLink = `${env.frontendUrl}/newsletter/cancelar?token=${subscriber.unsubscribeToken}`;

    try {
      await mailProvider.send(
        buildNewsletterConfirmationEmail(
          subscriber.email,
          confirmLink,
          unsubscribeLink,
          CONFIRM_TTL_HOURS,
        ),
      );
    } catch (error) {
      console.error(
        JSON.stringify({
          timestamp: new Date().toISOString(),
          level: "error",
          event: "newsletter_confirmation_email_failed",
          message: error instanceof Error ? error.message : String(error),
        }),
      );
    }
  }

  public async confirm(token: string): Promise<void> {
    const subscriber = await NewsletterSubscriber.findOne({
      where: {
        confirmTokenHash: hashToken(token),
        status: "pending",
        confirmExpiresAt: { [Op.gt]: new Date() },
      },
    });

    if (!subscriber) {
      throw invalidLink();
    }

    await subscriber.update({
      status: "active",
      confirmedAt: new Date(),
      confirmTokenHash: null,
      confirmExpiresAt: null,
    });
  }

  // Idempotente: cancelar de novo uma inscrição já cancelada não é erro.
  public async unsubscribe(token: string): Promise<void> {
    const subscriber = await NewsletterSubscriber.findOne({
      where: { unsubscribeToken: token },
    });

    if (!subscriber) {
      throw invalidLink();
    }

    if (subscriber.status === "unsubscribed") {
      return;
    }

    await subscriber.update({
      status: "unsubscribed",
      unsubscribedAt: new Date(),
      confirmTokenHash: null,
      confirmExpiresAt: null,
    });
  }
}
