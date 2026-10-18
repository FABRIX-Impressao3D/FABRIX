import api from "../lib/api";
import type {
  ApplicationPayload,
  SellerApplication,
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
