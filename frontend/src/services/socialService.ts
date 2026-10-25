import api from "../lib/api";
import type {
  CommentContext,
  CommentsPage,
  InteractionState,
  ModelComment,
  MyReport,
  ReportReason,
} from "../types/social";
import type { Pagination } from "../types/catalog";
import type { PagedResult } from "../hooks/usePagedResource";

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

export const reportComment = (
  commentId: string,
  reason: ReportReason,
  details: string,
) =>
  unwrap<{ id: string }>(
    api.post(`/reports/comments/${commentId}`, { reason, details }),
  );

export const reportModel = (
  modelId: string,
  reason: ReportReason,
  details: string,
) =>
  unwrap<{ id: string }>(
    api.post(`/reports/models/${modelId}`, { reason, details }),
  );

export const getCommentContext = async (
  commentId: string,
  signal?: AbortSignal,
): Promise<CommentContext> => {
  const { data } = await api.get<{ data: CommentContext }>(
    `/comments/${commentId}`,
    { signal },
  );
  return data.data;
};

export const listMyReports = async (
  filters: { status?: MyReport["status"]; page: number; limit: number },
  signal?: AbortSignal,
): Promise<PagedResult<MyReport>> => {
  const { data } = await api.get<{ data: MyReport[]; pagination: Pagination }>(
    "/reports/mine",
    { params: filters, signal },
  );
  return { items: data.data, pagination: data.pagination };
};

export const getMyReport = async (
  id: string,
  signal?: AbortSignal,
): Promise<MyReport> => {
  const { data } = await api.get<{ data: MyReport }>(`/reports/mine/${id}`, {
    signal,
  });
  return data.data;
};

export const deleteComment = async (commentId: string): Promise<void> => {
  await api.delete(`/comments/${commentId}`);
};

export const hideComment = async (commentId: string): Promise<void> => {
  await api.patch(`/comments/${commentId}/hide`, {
    reason: "Ocultado pelo criador do modelo.",
  });
};
