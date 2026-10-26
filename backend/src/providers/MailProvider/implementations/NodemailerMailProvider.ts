import nodemailer, { Transporter } from "nodemailer";
import { env } from "../../../config/env";
import { IMailProvider, MailMessage } from "../IMailProvider";

class NodemailerMailProvider implements IMailProvider {
  private transporter: Transporter | null = null;

  private getTransporter(): Transporter | null {
    if (!env.mail.host) {
      return null;
    }

    if (!this.transporter) {
      this.transporter = nodemailer.createTransport({
        host: env.mail.host,
        port: env.mail.port,
        secure: env.mail.secure,
        auth:
          env.mail.user && env.mail.password
            ? { user: env.mail.user, pass: env.mail.password }
            : undefined,
      });
    }

    return this.transporter;
  }

  public async send(message: MailMessage): Promise<void> {
    const transporter = this.getTransporter();

    if (!transporter) {
      // Sem SMTP configurado: só registra, para testar o fluxo em dev.
      // Nunca em produção, onde o texto pode conter links de acesso.
      if (env.isProduction) {
        throw new Error("SMTP_HOST não está configurado.");
      }

      console.info(
        JSON.stringify({
          timestamp: new Date().toISOString(),
          level: "info",
          event: "mail_not_sent_no_smtp",
          to: message.to,
          subject: message.subject,
          text: message.text,
        }),
      );
      return;
    }

    await transporter.sendMail({
      from: env.mail.from,
      to: message.to,
      replyTo: message.replyTo,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
  }
}

export const mailProvider: IMailProvider = new NodemailerMailProvider();
