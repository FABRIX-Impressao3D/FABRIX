import type { Pagination } from "./catalog";

export type { InteractionState } from "./catalog";

export type ModelComment = {
  id: string;
  digitalModelId: string;
  body: string;
  author: { id: string; name: string };
  createdAt: string;
  updatedAt: string;
};

export type CommentsPage = {
  items: ModelComment[];
  pagination: Pagination;
};

export type ReportReason =
  | "spam"
  | "abusive"
  | "hate"
  | "sexual"
  | "intellectual_property"
  | "other";

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  spam: "Spam",
  abusive: "Conteúdo ofensivo",
  hate: "Discurso de ódio",
  sexual: "Conteúdo sexual",
  intellectual_property: "Violação de propriedade intelectual",
  other: "Outro motivo",
};

export type MyReport = {
  id: string;
  targetType: "comment" | "message" | "model";
  targetId: string;
  reason: ReportReason;
  details: string | null;
  status: "pending" | "reviewed" | "dismissed";
  reviewedAt: string | null;
  createdAt: string;
  target: {
    type: "comment" | "model" | "message";
    excerpt: string | null;
    model: { id: string; title: string; thumbnailUrl: string | null } | null;
    // Só em denúncia de conversa: para reabrir a conversa.
    conversationId: string | null;
    removed: boolean;
  } | null;
};

export type CommentContext = ModelComment & {
  digitalModel: {
    id: string;
    title: string;
    thumbnailUrl: string | null;
    priceCents: number;
    seller: { id: string; name: string } | null;
  } | null;
};
