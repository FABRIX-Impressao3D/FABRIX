import api from "../lib/api";
import type {
    Category,
    Creator,
    DigitalModel,
    ModelPreview,
    ModelsPage,
    ModelsQuery,
    Pagination,
} from "../types/catalog";

export const getModels = async (
  query: ModelsQuery,
  signal?: AbortSignal,
): Promise<ModelsPage> => {
  const { data } = await api.get<{
    data: DigitalModel[];
    pagination: Pagination;
  }>("/digital-models", { params: query, signal });
  return { items: data.data, pagination: data.pagination };
};

export const getCategories = async (): Promise<Category[]> => {
  const { data } = await api.get<{ data: Category[] }>("/categories");
  return data.data;
};

const creatorCache = new Map<string, Promise<Creator>>();

export const getCreator = (id: string): Promise<Creator> => {
  const cached = creatorCache.get(id);
  if (cached) return cached;

  const request = api
    .get<{ data: Creator }>(`/creators/${id}`)
    .then((res) => res.data.data);
  creatorCache.set(id, request);

  request.catch(() => creatorCache.delete(id));

  return request;
};

export const getModel = async (
  id: string,
  signal?: AbortSignal,
): Promise<DigitalModel> => {
  const { data } = await api.get<{ data: DigitalModel }>(
    `/digital-models/${id}`,
    {
      signal,
    },
  );

  return data.data;
};

export const getModelPreview = async (
  id: string,
  signal?: AbortSignal,
): Promise<ModelPreview> => {
  const { data } = await api.get<{ data: ModelPreview }>(
    `/digital-models/${id}/preview`,
    { signal },
  );

  return data.data;
};

// URL assinada do bucket: fetch puro, sem cookies nem o token da API.
export const fetchModelFile = async (
  url: string,
  signal?: AbortSignal,
): Promise<ArrayBuffer> => {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  return response.arrayBuffer();
};
