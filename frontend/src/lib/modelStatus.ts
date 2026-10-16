import type { ModelStatus } from "../types/seller";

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
