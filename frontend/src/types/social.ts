import type { Pagination } from "./catalog";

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

export type InteractionState = {
  likesCount: number;
  liked: boolean;
  favorited: boolean;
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
