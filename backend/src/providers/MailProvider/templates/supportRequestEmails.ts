import { MailMessage } from "../IMailProvider";

export interface SupportEmailData {
  protocol: string;
  userId: string | null;
  name: string;
  email: string;
  subjectLabel: string;
  orderReference: string | null;
  message: string;
}

// Nome, assunto e mensagem vêm do formulário: escapados antes de ir para o HTML.
const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const buildSupportTeamEmail = (
  to: string,
  data: SupportEmailData,
): MailMessage => {
  const details = [
    `Protocolo: ${data.protocol}`,
    `Nome: ${data.name}`,
    `E-mail: ${data.email}`,
    `Assunto: ${data.subjectLabel}`,
    `Pedido: ${data.orderReference ?? "não informado"}`,
    `Conta: ${data.userId ?? "visitante sem login"}`,
  ];

  return {
    to,
    // Responder a este e-mail já vai direto para quem escreveu.
    replyTo: data.email,
    subject: `[${data.protocol}] ${data.subjectLabel} - ${data.name}`,
    text: [...details, "", data.message].join("\n"),
    html: `
      <p>${details.map(escapeHtml).join("<br>")}</p>
      <p style="white-space: pre-line">${escapeHtml(data.message)}</p>
    `,
  };
};

// Não repete a mensagem: o formulário é público e não pode virar um meio
// de mandar texto qualquer para o e-mail de outra pessoa.
export const buildSupportConfirmationEmail = (
  data: SupportEmailData,
): MailMessage => {
  const text = [
    `Olá, ${data.name}!`,
    "",
    `Recebemos sua mensagem sobre "${data.subjectLabel}".`,
    `Protocolo: ${data.protocol}`,
    "A resposta chega neste e-mail. Se precisar complementar, responda citando o protocolo.",
    "",
    "Se não foi você, ignore este e-mail.",
  ].join("\n");

  return {
    to: data.email,
    subject: `Recebemos sua mensagem (${data.protocol}) - FABRIX`,
    text,
    html: `
      <p>Olá, ${escapeHtml(data.name)}!</p>
      <p>Recebemos sua mensagem sobre “${escapeHtml(data.subjectLabel)}”.</p>
      <p>Protocolo: <strong>${data.protocol}</strong></p>
      <p>A resposta chega neste e-mail. Se precisar complementar, responda citando o protocolo.</p>
      <p>Se não foi você, ignore este e-mail.</p>
    `,
  };
};
