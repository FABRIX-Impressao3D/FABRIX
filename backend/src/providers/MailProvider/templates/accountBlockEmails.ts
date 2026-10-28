import { MailMessage } from "../IMailProvider";

// Nome e motivo vêm do cadastro e do admin: escapados antes de ir para o HTML.
const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const buildAccountBlockedEmail = (
  to: string,
  name: string,
  reason: string,
  helpLink: string,
): MailMessage => {
  const text = [
    `Olá, ${name}!`,
    "",
    "Sua conta FABRIX foi bloqueada pela equipe de moderação.",
    `Motivo: ${reason}`,
    "",
    "Enquanto isso você não consegue entrar nem comprar, e seus modelos saem das vendas. Nada foi apagado.",
    `Para contestar, fale com o suporte: ${helpLink}`,
  ].join("\n");

  const html = `
    <p>Olá, ${escapeHtml(name)}!</p>
    <p>Sua conta FABRIX foi bloqueada pela equipe de moderação.</p>
    <p><strong>Motivo:</strong> ${escapeHtml(reason)}</p>
    <p>Enquanto isso você não consegue entrar nem comprar, e seus modelos saem das vendas. Nada foi apagado.</p>
    <p>Para contestar, <a href="${helpLink}">fale com o suporte</a>.</p>
  `;

  return { to, subject: "Sua conta foi bloqueada - FABRIX", text, html };
};

export const buildAccountUnblockedEmail = (
  to: string,
  name: string,
  loginLink: string,
): MailMessage => {
  const text = [
    `Olá, ${name}!`,
    "",
    "Sua conta FABRIX foi desbloqueada. Você já pode entrar de novo:",
    loginLink,
  ].join("\n");

  const html = `
    <p>Olá, ${escapeHtml(name)}!</p>
    <p>Sua conta FABRIX foi desbloqueada.</p>
    <p><a href="${loginLink}">Entrar na minha conta</a></p>
  `;

  return { to, subject: "Sua conta foi desbloqueada - FABRIX", text, html };
};
