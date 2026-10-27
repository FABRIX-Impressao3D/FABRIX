import type { ModelStatus } from "../types/seller";
import type { AdminModel, ModerationStatus } from "../types/admin";
import { formatDate } from "./format";

type Tone = "blue" | "success" | "warning" | "neutral";

export const modelStatusInfo: Record<
  ModelStatus,
  { label: string; tone: Tone }
> = {
  published: { label: "Publicado", tone: "success" },
  pending_review: { label: "Em análise", tone: "blue" },
  draft: { label: "Rascunho", tone: "neutral" },
  rejected: { label: "Recusado", tone: "warning" },
  suspended: { label: "Pausado", tone: "warning" },
  archived: { label: "Arquivado", tone: "neutral" },
};

export const MODERATION_STATUSES: ModerationStatus[] = [
  "pending_review",
  "published",
  "rejected",
  "suspended",
];

// Visão da equipe (o vendedor vê "Recusado" e "Pausado" no painel dele).
export const MODERATION_STATUS_INFO: Record<
  ModerationStatus,
  { label: string; plural: string; tone: Tone }
> = {
  pending_review: { label: "Em análise", plural: "Em análise", tone: "blue" },
  published: { label: "Publicado", plural: "Publicados", tone: "success" },
  rejected: { label: "Rejeitado", plural: "Rejeitados", tone: "warning" },
  suspended: { label: "Suspenso", plural: "Suspensos", tone: "neutral" },
};

// Texto da coluna "Observação": de onde veio o envio ou o motivo da decisão.
export const moderationNote = (model: AdminModel): string => {
  if (model.status === "pending_review") {
    return model.submission === "resubmission"
      ? "Reenvio após análise anterior"
      : "Primeiro envio do criador";
  }

  if (model.reviewNote) return model.reviewNote;

  return model.status === "published" && model.reviewedAt
    ? `Aprovado em ${formatDate(model.reviewedAt)}`
    : "—";
};
