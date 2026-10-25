import api from "../lib/api";
import type { PagedResult } from "../hooks/usePagedResource";
import type { Pagination } from "../types/catalog";
import type {
  BlockedUser,
  ChatMessage,
  Conversation,
  ConversationDetail,
} from "../types/message";
import type { ReportReason } from "../types/social";

// O backend aceita até 100 por página: a lista lateral carrega tudo de uma vez.
export const listConversations = async (
  signal?: AbortSignal,
): Promise<Conversation[]> => {
  const { data } = await api.get<{ data: Conversation[] }>("/conversations", {
    params: { limit: 100 },
    signal,
  });
  return data.data;
};

export const getConversation = async (
  id: string,
  signal?: AbortSignal,
): Promise<ConversationDetail> => {
  const { data } = await api.get<{ data: ConversationDetail }>(
    `/conversations/${id}`,
    { signal },
  );
  return data.data;
};

// Abre (ou reaproveita) a conversa com um criador, a partir de um modelo.
export const openConversation = async (
  creatorId: string,
  digitalModelId?: string,
): Promise<ConversationDetail> => {
  const { data } = await api.post<{ data: ConversationDetail }>(
    `/conversations/creators/${creatorId}`,
    { digitalModelId: digitalModelId ?? null },
  );
  return data.data;
};

// Página 1 = mais recentes; as seguintes vão para o passado.
export const listMessages = async (
  conversationId: string,
  page: number,
  limit: number,
  signal?: AbortSignal,
): Promise<PagedResult<ChatMessage>> => {
  const { data } = await api.get<{
    data: ChatMessage[];
    pagination: Pagination;
  }>(`/conversations/${conversationId}/messages`, {
    params: { page, limit },
    signal,
  });
  return { items: data.data, pagination: data.pagination };
};

export const sendMessage = async (
  conversationId: string,
  body: string,
): Promise<ChatMessage> => {
  const { data } = await api.post<{ data: ChatMessage }>(
    `/conversations/${conversationId}/messages`,
    { body },
  );
  return data.data;
};

export const deleteMessage = async (
  conversationId: string,
  messageId: string,
): Promise<void> => {
  await api.delete(`/conversations/${conversationId}/messages/${messageId}`);
};

export const markConversationRead = async (
  conversationId: string,
): Promise<void> => {
  await api.patch(`/conversations/${conversationId}/read`);
};

export const reportConversation = async (
  conversationId: string,
  reason: ReportReason,
  details: string,
): Promise<{ id: string }> => {
  const { data } = await api.post<{ data: { id: string } }>(
    `/reports/conversations/${conversationId}`,
    { reason, details },
  );
  return data.data;
};

export const listBlockedUsers = async (
  page: number,
  limit: number,
  signal?: AbortSignal,
): Promise<PagedResult<BlockedUser>> => {
  const { data } = await api.get<{
    data: BlockedUser[];
    pagination: Pagination;
  }>("/me/blocks", { params: { page, limit }, signal });
  return { items: data.data, pagination: data.pagination };
};

export const blockUser = async (userId: string): Promise<void> => {
  await api.put(`/users/${userId}/block`);
};

export const unblockUser = async (userId: string): Promise<void> => {
  await api.delete(`/users/${userId}/block`);
};
