import { MailMessage } from "../IMailProvider";

export const buildPasswordResetEmail = (
  to: string,
  name: string,
  link: string,
  ttlMinutes: number,
): MailMessage => {
  // O nome vem do cadastro: escapa antes de ir para o HTML.
  const safeName = name.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character] as string,
  );

  const text = [
    `Olá, ${name}!`,
    "",
    "Recebemos um pedido para redefinir a senha da sua conta FABRIX.",
    `Use o link abaixo (válido por ${ttlMinutes} minutos):`,
    link,
    "",
    "Se você não fez esse pedido, ignore este e-mail. Sua senha continua a mesma.",
  ].join("\n");

  const html = `
    <p>Olá, ${safeName}!</p>
    <p>Recebemos um pedido para redefinir a senha da sua conta FABRIX.</p>
    <p><a href="${link}">Redefinir minha senha</a></p>
    <p>O link é válido por ${ttlMinutes} minutos.</p>
    <p>Se você não fez esse pedido, ignore este e-mail. Sua senha continua a mesma.</p>
  `;

  return {
    to,
    subject: "Redefinição de senha - FABRIX",
    text,
    html,
  };
};
