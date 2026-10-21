import api from "../lib/api";
import type {
  ApplicationPayload,
  SellerApplication,
  UploadedPortfolioFile,
} from "../types/sellerApplication";

// Da mais recente para a mais antiga.
export const getMyApplications = async (
  signal?: AbortSignal,
): Promise<SellerApplication[]> => {
  const { data } = await api.get<{ data: SellerApplication[] }>(
    "/seller-applications/mine",
    { signal },
  );
  return data.data;
};

export const createApplication = async (
  payload: ApplicationPayload,
): Promise<SellerApplication> => {
  const { data } = await api.post<{ data: SellerApplication }>(
    "/seller-applications",
    payload,
  );
  return data.data;
};

// "Salvar e continuar depois": cria ou atualiza o rascunho do usuário.
export const saveApplicationDraft = async (
  payload: ApplicationPayload,
): Promise<SellerApplication> => {
  const { data } = await api.put<{ data: SellerApplication }>(
    "/seller-applications/draft",
    payload,
  );
  return data.data;
};

export const submitApplication = async (
  id: string,
): Promise<SellerApplication> => {
  const { data } = await api.post<{ data: SellerApplication }>(
    `/seller-applications/${id}/submit`,
  );
  return data.data;
};

export const uploadPortfolioFile = async (
  file: File,
): Promise<UploadedPortfolioFile> => {
  const body = new FormData();
  body.append("file", file);

  const { data } = await api.post<{ data: UploadedPortfolioFile }>(
    "/uploads/portfolio",
    body,
  );
  return data.data;
};
