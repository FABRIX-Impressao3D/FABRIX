import type { SupportRequestStatus, SupportSubject } from "../types/support";

type Tone = "blue" | "success" | "warning" | "neutral";

export const SUPPORT_SUBJECT_LABELS: Record<SupportSubject, string> = {
  compras: "Compras e pagamentos",
  impressao: "Impressão e entrega",
  conta: "Conta e segurança",
  vender: "Quero vender",
  outro: "Outro assunto",
};

export const SUPPORT_STATUSES: SupportRequestStatus[] = [
  "open",
  "answered",
  "closed",
];

export const SUPPORT_STATUS_INFO: Record<
  SupportRequestStatus,
  { label: string; plural: string; tone: Tone; hint: string }
> = {
  open: {
    label: "Aberto",
    plural: "Abertos",
    tone: "warning",
    hint: "Aguardando resposta da equipe.",
  },
  answered: {
    label: "Respondido",
    plural: "Respondidos",
    tone: "blue",
    hint: "A equipe já respondeu por e-mail. Encerre quando o assunto estiver resolvido.",
  },
  closed: {
    label: "Encerrado",
    plural: "Encerrados",
    tone: "neutral",
    hint: "Atendimento encerrado. Reabra se a pessoa voltar a escrever.",
  },
};

const isStatus = (value: unknown): value is SupportRequestStatus =>
  SUPPORT_STATUSES.includes(value as SupportRequestStatus);

// metadata é JSON livre: confere o tipo antes de usar.
export const describeStatusChange = (
  metadata: Record<string, unknown>,
): string =>
  isStatus(metadata.from) && isStatus(metadata.to)
    ? `${SUPPORT_STATUS_INFO[metadata.from].label} → ${SUPPORT_STATUS_INFO[metadata.to].label}`
    : "Status alterado";
