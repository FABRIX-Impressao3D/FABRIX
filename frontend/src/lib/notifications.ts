import type { AppNotification } from "../types/notification";
import { REPORT_REASON_LABELS, type ReportReason } from "../types/social";
import { formatDate, formatPrice } from "./format";
import { printStatusInfo } from "./printStatus";
import type { PrintRequestStatus } from "../types/print";

type NotificationView = {
  text: string;
  kind: string;
  note?: string;
  link?: { to: string; label: string };
};

const text = (value: unknown) =>
  typeof value === "string" && value.trim() ? value : undefined;

// Links só para telas que já existem: perfil, mensagens e "Minhas denúncias"
// entram nas próximas sub-etapas.
export const describeNotification = ({
  type,
  actor,
  entityId,
  data,
}: AppNotification): NotificationView => {
  const who = actor?.name ?? "Alguém";
  const title = text(data.title) ?? "seu modelo";
  const reason = text(data.reason);
  const modelId = text(data.digitalModelId);

  switch (type) {
    case "new_follower":
      return {
        text: `${who} começou a seguir você.`,
        kind: "Novo seguidor",
        link: {
          to: `/criadores/${entityId}/conexoes?aba=seguidores`,
          label: "Ver seguidores",
        },
      };
    case "new_comment":
      return {
        text: `${who} comentou em um modelo seu.`,
        kind: "Comentário",
        link: modelId
          ? {
              to: `/comunidade/modelos/${modelId}#comentarios`,
              label: "Ver comentário",
            }
          : undefined,
      };
    case "new_message": {
      const conversationId = text(data.conversationId);
      return {
        text: `${who} enviou uma mensagem para você.`,
        kind: "Mensagem",
        link: conversationId
          ? { to: `/mensagens/${conversationId}`, label: "Abrir conversa" }
          : undefined,
      };
    }
    case "comment_hidden":
      return {
        text: `Seu comentário foi ocultado pela moderação (${
          REPORT_REASON_LABELS[data.reason as ReportReason] ??
          "diretrizes da comunidade"
        }).`,
        kind: "Moderação",
        link: modelId
          ? { to: `/comunidade/modelos/${modelId}`, label: "Ver post" }
          : undefined,
      };
    case "report_reviewed":
      return {
        text:
          data.status === "dismissed"
            ? "Sua denúncia foi analisada e considerada não procedente."
            : "Sua denúncia foi analisada e considerada procedente. Obrigado por avisar.",
        kind: "Denúncia",
        note: text(data.resolutionNote),
        link: { to: `/denuncias?denuncia=${entityId}`, label: "Ver resultado" },
      };
    case "print_request_updated": {
      const status = printStatusInfo[data.status as PrintRequestStatus];
      return {
        text: `Seu pedido de impressão foi atualizado: ${status?.label.toLowerCase() ?? "nova etapa"}.`,
        kind: "Impressão",
        link: { to: `/impressoes/${entityId}`, label: "Ver acompanhamento" },
      };
    }
    case "model_approved":
      return {
        text: `Seu modelo “${title}” foi aprovado e publicado.`,
        kind: "Modelo",
        link: { to: "/vendedor/modelos", label: "Ver meus modelos" },
      };
    case "model_rejected":
      return {
        text: `Seu modelo “${title}” precisa de ajustes${reason ? `: ${reason}` : "."}`,
        kind: "Modelo",
        link: { to: "/vendedor/modelos", label: "Ver meus modelos" },
      };
    case "model_suspended":
      return {
        text: `Seu modelo “${title}” foi suspenso${reason ? `: ${reason}` : "."}`,
        kind: "Modelo",
        link: { to: "/vendedor/modelos", label: "Ver meus modelos" },
      };
    case "model_restored":
      return {
        text: `Seu modelo “${title}” voltou ao catálogo.`,
        kind: "Modelo",
        link: { to: "/vendedor/modelos", label: "Ver meus modelos" },
      };
    case "seller_revoked":
      return {
        text: `Seu acesso de vendedor foi revogado${reason ? `: ${reason}` : "."}`,
        kind: "Vendedor",
        link: { to: "/vender", label: "Ver situação" },
      };
    case "seller_restored":
      return {
        text: "Seu acesso de vendedor foi restaurado.",
        kind: "Vendedor",
        link: { to: "/vendedor", label: "Abrir painel" },
      };
    case "admin_granted":
      return {
        text: "Você agora é administrador da Fabrix.",
        kind: "Conta",
        link: { to: "/admin", label: "Abrir painel admin" },
      };
    case "admin_revoked":
      return {
        text: "Seu acesso de administrador foi removido.",
        kind: "Conta",
      };
    case "payout_registered":
      return {
        text: `Repasse de ${
          typeof data.amountCents === "number"
            ? formatPrice(data.amountCents)
            : "valor"
        } enviado para a sua chave Pix.`,
        kind: "Repasse",
        link: { to: "/vendedor/recebimentos", label: "Ver recebimentos" },
      };
    case "seller_application_approved":
      return {
        text: `Sua solicitação ${text(data.protocol) ?? ""} foi aprovada. Você já pode vender.`,
        kind: "Solicitação",
        link: { to: "/vendedor", label: "Abrir painel" },
      };
    case "seller_application_rejected":
      return {
        text: `Sua solicitação ${text(data.protocol) ?? ""} precisa de ajustes.`,
        kind: "Solicitação",
        link: { to: "/vender", label: "Ver ajustes" },
      };
    default:
      return { text: "Nova atualização na sua conta.", kind: "Fabrix" };
  }
};

const DAY_MS = 24 * 60 * 60 * 1000;

const startOfDay = (time: number) => {
  const date = new Date(time);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
};

// `now` vem da carga da página, para o render continuar puro.
export const notificationGroup = (iso: string, now: number): string => {
  const time = new Date(iso).getTime();
  if (time >= startOfDay(now)) return "Hoje";
  if (time >= startOfDay(now) - 6 * DAY_MS) return "Esta semana";
  return "Anteriores";
};

export const formatNotificationTime = (iso: string, now: number): string => {
  const hour = new Date(iso)
    .toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
    .replace(":", "h");
  return `${
    new Date(iso).getTime() >= startOfDay(now) ? "Hoje" : formatDate(iso)
  } • ${hour}`;
};
