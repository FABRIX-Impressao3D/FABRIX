import api from "../lib/api";
import type {
  Storefront,
  StorefrontUpdate,
  UploadedImage,
} from "../types/storefront";

export const getStorefront = async (signal?: AbortSignal) => {
  const { data } = await api.get<{ data: Storefront }>("/seller/storefront", {
    signal,
  });
  return data.data;
};

export const updateStorefront = async (values: StorefrontUpdate) => {
  const { data } = await api.put<{ data: Storefront }>(
    "/seller/storefront",
    values,
  );
  return data.data;
};

export const uploadStorefrontImage = async (
  kind: "avatar" | "cover",
  file: File,
): Promise<UploadedImage> => {
  const body = new FormData();
  body.append("file", file);

  const { data } = await api.post<{ data: { fileKey: string; url: string } }>(
    `/uploads/${kind}`,
    body,
  );
  return data.data;
};
