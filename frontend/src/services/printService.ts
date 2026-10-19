import api from "../lib/api";
import type { PrintEstimate, PrintMaterial } from "../types/print";

export const uploadPrintFile = async (file: File): Promise<string> => {
  const body = new FormData();
  body.append("file", file);
  const { data } = await api.post<{ data: { fileKey: string } }>(
    "/uploads/print-file",
    body,
  );
  return data.data.fileKey;
};

export type EstimateInput = {
  material: PrintMaterial;
  infillPercentage: number;
  layerHeightMm: number;
  quantity: number;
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
