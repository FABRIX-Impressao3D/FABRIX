import { env } from "../config/env";
import { SupportRequest, SupportSubject } from "../models/SupportRequest";
import { mailProvider } from "../providers/MailProvider/implementations/NodemailerMailProvider";
import {
  buildSupportConfirmationEmail,
  buildSupportTeamEmail,
} from "../providers/MailProvider/templates/supportRequestEmails";

export const SUPPORT_SUBJECT_LABELS: Record<SupportSubject, string> = {
  compras: "Compras e pagamentos",
  impressao: "Impressão e entrega",
  conta: "Conta e segurança",
  vender: "Quero vender",
  outro: "Outro assunto",
};

export interface CreateSupportRequestInput {
  userId: string | null;
  name: string;
  email: string;
  subject: SupportSubject;
  orderReference: string | null;
  message: string;
}

// Código curto para a pessoa citar ao falar com a equipe; o id real é o UUID.
export const formatSupportProtocol = (id: string): string =>
  `AJD-${id.slice(0, 8).toUpperCase()}`;

export class SupportRequestService {
  public async create(input: CreateSupportRequestInput) {
    const request = await SupportRequest.create({
      ...input,
      consentedAt: new Date(),
    });

    const protocol = formatSupportProtocol(request.id);
    const data = {
      ...input,
      protocol,
      subjectLabel: SUPPORT_SUBJECT_LABELS[input.subject],
    };

    // O chamado já está salvo: uma falha de e-mail não vira erro para quem
    // escreveu, só fica registrada no log.
    const results = await Promise.allSettled([
      mailProvider.send(buildSupportTeamEmail(env.mail.supportTo, data)),
      mailProvider.send(buildSupportConfirmationEmail(data)),
    ]);

    for (const result of results) {
      if (result.status === "rejected") {
        console.error(
          JSON.stringify({
            timestamp: new Date().toISOString(),
            level: "error",
            event: "support_request_email_failed",
            supportRequestId: request.id,
            message:
              result.reason instanceof Error
                ? result.reason.message
                : String(result.reason),
          }),
        );
      }
    }

    return { id: request.id, protocol, createdAt: request.createdAt };
  }
}
