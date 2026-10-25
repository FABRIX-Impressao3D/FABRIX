import type { ConversationParticipant } from "../types/message";
import { formatDate, formatEventTime } from "./format";

const DAY_MS = 24 * 60 * 60 * 1000;

// Criador aparece pelo nome da loja; comprador, pelo nome.
export const participantName = (participant?: ConversationParticipant) =>
  participant?.storeName ?? participant?.name ?? "Conversa";

const startOfDay = (time: number) => {
  const date = new Date(time);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
};

// Horário na lista de conversas: "14h36", "Ontem" ou "07/10". Sem relógio
// (now null), cai na data.
export const formatConversationTime = (iso: string, now: number | null) => {
  const time = new Date(iso).getTime();
  if (now === null) return formatDate(iso).slice(0, 5);

  const today = startOfDay(now);
  if (time >= today) return formatEventTime(iso);
  if (time >= today - DAY_MS) return "Ontem";
  return formatDate(iso).slice(0, 5);
};

// Separador de dia dentro da conversa: "Hoje", "Ontem" ou a data.
export const messageDayLabel = (iso: string, now: number | null) => {
  if (now === null) return formatDate(iso);

  const time = new Date(iso).getTime();
  const today = startOfDay(now);
  if (time >= today) return "Hoje";
  if (time >= today - DAY_MS) return "Ontem";
  return formatDate(iso);
};
