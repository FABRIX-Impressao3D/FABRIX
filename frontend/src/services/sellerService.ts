import api from "../lib/api";
import type { Pagination } from "../types/catalog";
import type {
  ModelPayload,
  ModelStatus,
  Payout,
  PayoutSettings,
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

const uploadFile = async <T>(path: string, file: File): Promise<T> => {
  const body = new FormData();
  body.append("file", file);
  const { data } = await api.post<{ data: T }>(path, body);
  return data.data;
};

export const uploadModelFile = async (file: File): Promise<string> =>
  (await uploadFile<{ fileKey: string }>("/uploads/model", file)).fileKey;

export const uploadThumbnail = async (file: File): Promise<string> =>
  (await uploadFile<{ fileKey: string }>("/uploads/thumbnail", file)).fileKey;

export const createModel = async (
  payload: ModelPayload & { fileKey: string },
): Promise<SellerModel> => {
  const { data } = await api.post<{ data: SellerModel }>(
    "/digital-models",
    payload,
  );
  return data.data;
};

export const updateModel = async (
  id: string,
  payload: Partial<ModelPayload>,
): Promise<SellerModel> => {
  const { data } = await api.patch<{ data: SellerModel }>(
    `/digital-models/${id}`,
    payload,
  );
  return data.data;
};

export const getPayouts = async (
  page: number,
  limit: number,
  signal?: AbortSignal,
): Promise<{ items: Payout[]; pagination: Pagination }> => {
  const { data } = await api.get<{ data: Payout[]; pagination: Pagination }>(
    "/seller/payouts",
    { params: { page, limit }, signal },
  );
  return { items: data.data, pagination: data.pagination };
};

export const getPayoutSettings = async (
  signal?: AbortSignal,
): Promise<PayoutSettings | null> => {
  const { data } = await api.get<{ data: PayoutSettings | null }>(
    "/seller/payout-settings",
    { signal },
  );
  return data.data;
};

export const savePayoutSettings = async (
  settings: PayoutSettings,
): Promise<PayoutSettings> => {
  const { data } = await api.put<{ data: PayoutSettings }>(
    "/seller/payout-settings",
    settings,
  );
  return data.data;
};
