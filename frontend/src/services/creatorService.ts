import api from "../lib/api";
import type { PagedResult } from "../hooks/usePagedResource";
import type { DigitalModel, Pagination } from "../types/catalog";
import type {
  Connection,
  ConnectionDirection,
  CreatorProfile,
  FollowState,
} from "../types/creator";

export const getCreator = async (
  id: string,
  signal?: AbortSignal,
): Promise<CreatorProfile> => {
  const { data } = await api.get<{ data: CreatorProfile }>(`/creators/${id}`, {
    signal,
  });
  return data.data;
};

export const listCreatorModels = async (
  id: string,
  page: number,
  limit: number,
  signal?: AbortSignal,
): Promise<PagedResult<DigitalModel>> => {
  const { data } = await api.get<{
    data: DigitalModel[];
    pagination: Pagination;
  }>(`/creators/${id}/models`, { params: { page, limit }, signal });
  return { items: data.data, pagination: data.pagination };
};

export const getFollowState = async (
  id: string,
  signal?: AbortSignal,
): Promise<FollowState> => {
  const { data } = await api.get<{ data: FollowState }>(
    `/creators/${id}/follow-state`,
    { signal },
  );
  return data.data;
};

export const followCreator = async (id: string): Promise<FollowState> => {
  const { data } = await api.put<{ data: FollowState }>(
    `/creators/${id}/follow`,
  );
  return data.data;
};

export const unfollowCreator = async (id: string): Promise<FollowState> => {
  const { data } = await api.delete<{ data: FollowState }>(
    `/creators/${id}/follow`,
  );
  return data.data;
};

export const listConnections = async (
  id: string,
  direction: ConnectionDirection,
  { search, page, limit }: { search: string; page: number; limit: number },
  signal?: AbortSignal,
): Promise<PagedResult<Connection>> => {
  const { data } = await api.get<{
    data: Connection[];
    pagination: Pagination;
  }>(`/creators/${id}/${direction}`, {
    params: { search: search || undefined, page, limit },
    signal,
  });
  return { items: data.data, pagination: data.pagination };
};
