import type {
  ContentReport,
  ReportCommentStatus,
  ReportStatus,
} from "../types/admin";
import type { MyReport, ReportReason } from "../types/social";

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
// Visão de quem denunciou (os rótulos acima são os da moderação).
export const myReportStatusInfo = (
  report: MyReport,
): { label: string; tone: Tone } => {
  if (report.status === "pending") return { label: "Em análise", tone: "blue" };
  if (report.status === "dismissed") {
    return { label: "Não procedente", tone: "neutral" };
  }
  return {
    label: report.target?.removed
      ? "Resolvida • conteúdo removido"
      : "Resolvida",
    tone: "success",
  };
};

export const myReportOutcome = (report: MyReport): string => {
  if (report.status === "pending") {
    return "Nossa equipe está analisando o conteúdo e o contexto do seu relato.";
  }
  if (report.status === "dismissed") {
    return "Analisamos o conteúdo e não encontramos violação das diretrizes da comunidade. Obrigado por avisar mesmo assim.";
  }
  if (report.target?.removed && report.targetType === "message") {
    return "Confirmamos a violação das diretrizes e a mensagem foi removida da conversa.";
  }
  return report.target?.removed
    ? "Confirmamos a violação das diretrizes e o conteúdo foi retirado do ar. O autor foi avisado, sem saber quem fez o relato."
    : "Confirmamos a violação das diretrizes e a equipe aplicou a medida adequada ao caso.";
};

export const myReportContent = (report: MyReport): string => {
  if (report.targetType === "message") return "Mensagem em conversa";
  const kind = REPORT_TARGET_LABELS[report.targetType];
  return report.target?.model ? `${kind} • ${report.target.model.title}` : kind;
};
