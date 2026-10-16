import api from "../lib/api";
import type {
    CheckoutSession,
    DownloadAuthorization,
    Order,
} from "../types/order";

export const createOrder = async (): Promise<Order> => {
  const { data } = await api.post<{ data: Order }>("/orders");
  return data.data;
};

export const getOrder = async (id: string): Promise<Order> => {
  const { data } = await api.get<{ data: Order }>(`/orders/${id}`);
  return data.data;
};

export const cancelOrder = async (id: string): Promise<Order> => {
  const { data } = await api.post<{ data: Order }>(`/orders/${id}/cancel`);
  return data.data;
};

export const createCheckoutSession = async (
  orderId: string,
): Promise<CheckoutSession> => {
  const { data } = await api.post<{ data: CheckoutSession }>(
    "/payments/checkout-session",
    {
      orderId,
    },
  );
  return data.data;
};

export const getDownload = async (
  digitalModelId: string,
): Promise<DownloadAuthorization> => {
  const { data } = await api.get<{ data: DownloadAuthorization }>(
    `/digital-models/${digitalModelId}/download`,
  );
  return data.data;
};

export const getMyOrders = async (signal?: AbortSignal): Promise<Order[]> => {
  const { data } = await api.get<{ data: Order[] }>("/orders/mine", { signal });
  return data.data;
};
