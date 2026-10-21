import api from "../lib/api";
import type { toAddressPayload } from "./addressService";
import type {
  MeshAnalysis,
  PrintEstimate,
  PrintMaterial,
  PrintRequest,
  ShippingQuote,
} from "../types/print";

export const uploadPrintFile = async (
  file: File,
): Promise<{ fileKey: string; analysis: MeshAnalysis | null }> => {
  const body = new FormData();
  body.append("file", file);
  const { data } = await api.post<{
    data: { fileKey: string; analysis: MeshAnalysis | null };
  }>("/uploads/print-file", body);
  return data.data;
};

export const getShippingQuote = async (
  state: string,
  signal?: AbortSignal,
): Promise<ShippingQuote> => {
  const { data } = await api.get<{ data: ShippingQuote }>("/shipping/quote", {
    params: { state },
    signal,
  });
  return data.data;
};

export type EstimateInput = {
  material: PrintMaterial;
  infillPercentage: number;
  layerHeightMm: number;
  quantity: number;
  digitalModelId?: string;
  customFileKey?: string;
  scalePercent?: number;
  targetHeightMm?: number;
};

export const estimatePrint = async (
  input: EstimateInput,
  signal?: AbortSignal,
): Promise<PrintEstimate> => {
  const { data } = await api.post<{ data: PrintEstimate }>(
    "/print-requests/estimate",
    input,
    { signal },
  );
  return data.data;
};

export type CreatePrintPayload = {
  digitalModelId?: string;
  customFileKey?: string;
  material: PrintMaterial;
  color: string;
  infillPercentage: number;
  layerHeightMm: number;
  quantity: number;
  notes?: string;
  // Destino: um endereço cadastrado ou um endereço completo.
  addressId?: string;
  address?: ReturnType<typeof toAddressPayload>;
  scalePercent?: number;
  targetHeightMm?: number;
};

export const createPrintRequest = async (
  payload: CreatePrintPayload,
): Promise<PrintRequest> => {
  const { data } = await api.post<{ data: PrintRequest }>(
    "/print-requests",
    payload,
  );
  return data.data;
};

export const getMyPrintRequests = async (
  signal?: AbortSignal,
): Promise<PrintRequest[]> => {
  const { data } = await api.get<{ data: PrintRequest[] }>(
    "/print-requests/mine",
    { signal },
  );
  return data.data;
};

export const getPrintRequest = async (id: string): Promise<PrintRequest> => {
  const { data } = await api.get<{ data: PrintRequest }>(
    `/print-requests/${id}`,
  );
  return data.data;
};

export const cancelPrintRequest = async (id: string): Promise<PrintRequest> => {
  const { data } = await api.patch<{ data: PrintRequest }>(
    `/print-requests/${id}/cancel`,
  );
  return data.data;
};

export const createPrintCheckout = async (
  id: string,
): Promise<{ url: string | null }> => {
  const { data } = await api.post<{ data: { url: string | null } }>(
    `/print-requests/${id}/checkout-session`,
  );
  return data.data;
};
