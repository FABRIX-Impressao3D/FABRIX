import type {
  ContentReport,
  ReportCommentStatus,
  ReportStatus,
} from "../types/admin";
import type { ReportReason } from "../types/social";

type Tone = "blue" | "success" | "warning" | "neutral";

export const reportStatusInfo: Record<
  ReportStatus,
  { label: string; tone: Tone }
> = {
  pending: { label: "Pendente", tone: "blue" },
  reviewed: { label: "Procedente", tone: "success" },
  dismissed: { label: "Não procedente", tone: "neutral" },
};

export const REPORT_TARGET_LABELS: Record<ContentReport["targetType"], string> =
  {
    comment: "Comentário",
    message: "Mensagem",
    model: "Modelo",
  };

export const COMMENT_STATUS_LABELS: Record<ReportCommentStatus, string> = {
  active: "Visível",
  hidden: "Oculto pela moderação",
  deleted: "Apagado pelo autor",
};

// O backend não guarda prioridade: ela sai do motivo. Orienta a fila,
// não a decisão.
const HIGH_PRIORITY: ReportReason[] = ["abusive", "hate", "sexual"];

export const reportPriority = (
  reason: ReportReason,
): { label: string; tone: Tone } => {
  if (HIGH_PRIORITY.includes(reason)) return { label: "Alta", tone: "warning" };
  if (reason === "other") return { label: "Baixa", tone: "neutral" };
  return { label: "Normal", tone: "blue" };
};