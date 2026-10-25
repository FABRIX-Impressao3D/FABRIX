import api from "../lib/api";
import type {
  CommentsPage,
  InteractionState,
  ModelComment,
  ReportReason,
} from "../types/social";
import type { Pagination } from "../types/catalog";

const unwrap = <T>(promise: Promise<{ data: { data: T } }>) =>
  promise.then((res) => res.data.data);

export const setLike = (modelId: string, liked: boolean) =>
  unwrap<InteractionState>(
    liked
      ? api.put(`/digital-models/${modelId}/like`)
      : api.delete(`/digital-models/${modelId}/like`),
  );

export const setFavorite = (modelId: string, favorited: boolean) =>
  unwrap<InteractionState>(
    favorited
      ? api.put(`/digital-models/${modelId}/favorite`)
      : api.delete(`/digital-models/${modelId}/favorite`),
  );

export const getComments = async (
  modelId: string,
  page = 1,
): Promise<CommentsPage> => {
  const { data } = await api.get<{
    data: ModelComment[];
    pagination: Pagination;
  }>(`/digital-models/${modelId}/comments`, { params: { page, limit: 10 } });
  return { items: data.data, pagination: data.pagination };
};

export const createComment = (modelId: string, body: string) =>
  unwrap<ModelComment>(
    api.post(`/digital-models/${modelId}/comments`, { body }),
  );

export const reportComment = async (
  commentId: string,
  reason: ReportReason,
  details?: string,
): Promise<void> => {
  await api.post(`/reports/comments/${commentId}`, { reason, details });
};

export const reportModel = async (
  modelId: string,
  reason: ReportReason,
  details?: string,
): Promise<void> => {
  await api.post(`/reports/models/${modelId}`, { reason, details });
};

export const deleteComment = async (commentId: string): Promise<void> => {
  await api.delete(`/comments/${commentId}`);
};

export const hideComment = async (commentId: string): Promise<void> => {
  await api.patch(`/comments/${commentId}/hide`, {
    reason: "Ocultado pelo criador do modelo.",
  });
};
