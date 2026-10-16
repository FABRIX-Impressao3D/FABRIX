import api from "../lib/api";
import type {
  InteractionState,
  ModelsPage,
  Pagination,
  DigitalModel,
} from "../types/catalog";

export const getFavorites = async (
  page: number,
  limit: number,
  signal?: AbortSignal,
): Promise<ModelsPage> => {
  const { data } = await api.get<{
    data: DigitalModel[];
    pagination: Pagination;
  }>("/me/favorites", { params: { page, limit }, signal });
  return { items: data.data, pagination: data.pagination };
};

export const getInteractionState = async (
  digitalModelId: string,
  signal?: AbortSignal,
): Promise<InteractionState> => {
  const { data } = await api.get<{ data: InteractionState }>(
    `/digital-models/${digitalModelId}/interactions/me`,
    { signal },
  );
  return data.data;
};

export const favoriteModel = async (
  digitalModelId: string,
): Promise<InteractionState> => {
  const { data } = await api.put<{ data: InteractionState }>(
    `/digital-models/${digitalModelId}/favorite`,
  );
  return data.data;
};

export const unfavoriteModel = async (
  digitalModelId: string,
): Promise<InteractionState> => {
  const { data } = await api.delete<{ data: InteractionState }>(
    `/digital-models/${digitalModelId}/favorite`,
  );
  return data.data;
};