import { MailMessage } from "../IMailProvider";

export const buildNewsletterConfirmationEmail = (
  to: string,
  confirmLink: string,
  unsubscribeLink: string,
  ttlHours: number,
): MailMessage => {
  const text = [
    "Olá!",
    "",
    "Recebemos um pedido para inscrever este e-mail nas novidades da FABRIX.",
    `Para confirmar, use o link abaixo (válido por ${ttlHours} horas):`,
    confirmLink,
    "",
    "Se não foi você, ignore este e-mail: nada será enviado.",
    `Para não receber mais nada: ${unsubscribeLink}`,
  ].join("\n");

  // Os links são montados com tokens base64url e a URL do frontend: sem
  // caracteres que precisem de escape no HTML.
  const html = `
    <p>Olá!</p>
    <p>Recebemos um pedido para inscrever este e-mail nas novidades da FABRIX.</p>
    <p><a href="${confirmLink}">Confirmar minha inscrição</a></p>
    <p>O link é válido por ${ttlHours} horas.</p>
    <p>Se não foi você, ignore este e-mail: nada será enviado.</p>
    <p><a href="${unsubscribeLink}">Não quero receber</a></p>
  `;

  return {
    to,
    subject: "Confirme sua inscrição - FABRIX",
    text,
    html,
  };
};
