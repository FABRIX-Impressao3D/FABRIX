import api from "../lib/api";
import type { Pagination } from "../types/catalog";
import type {
  ModelStatus,
  Sale,
  SellerBalance,
  SellerModel,
} from "../types/seller";

export const getMyModels = async (
  signal?: AbortSignal,
): Promise<SellerModel[]> => {
  const { data } = await api.get<{ data: SellerModel[] }>(
    "/digital-models/mine",
    { signal },
  );
  return data.data;
};

export const getBalance = async (
  signal?: AbortSignal,
): Promise<SellerBalance> => {
  const { data } = await api.get<{ data: SellerBalance }>("/seller/balance", {
    signal,
  });
  return data.data;
};

export const getSales = async (
  page: number,
  limit: number,
  signal?: AbortSignal,
): Promise<{ items: Sale[]; pagination: Pagination }> => {
  const { data } = await api.get<{ data: Sale[]; pagination: Pagination }>(
    "/seller/sales",
    { params: { page, limit }, signal },
  );
  return { items: data.data, pagination: data.pagination };
};

export const archiveModel = async (id: string): Promise<void> => {
  await api.delete(`/digital-models/${id}`);
};

export const updateModelStatus = async (
  id: string,
  status: ModelStatus,
): Promise<SellerModel> => {
  const { data } = await api.patch<{ data: SellerModel }>(
    `/digital-models/${id}`,
    { status },
  );
  return data.data;
};
