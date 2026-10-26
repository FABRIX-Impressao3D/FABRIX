export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface IMailProvider {
  send(message: MailMessage): Promise<void>;
}

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
  // Para onde vai a resposta; sem ele, responde ao MAIL_FROM.
  replyTo?: string;
}
