import api from "../lib/api";
import type {
    CheckoutSession,
    CouponPreview,
    DownloadAuthorization,
    Order,
    PaymentOptions,
} from "../types/order";

export const createOrder = async (couponCode?: string): Promise<Order> => {
  const { data } = await api.post<{ data: Order }>(
    "/orders",
    couponCode ? { couponCode } : {},
  );
  return data.data;
};

// Simula o desconto sobre o carrinho atual (não grava nada).
export const validateCoupon = async (code: string): Promise<CouponPreview> => {
  const { data } = await api.post<{ data: CouponPreview }>(
    "/coupons/validate",
    { code: code.trim() },
  );
  return data.data;
};

export const getPaymentOptions = async (): Promise<PaymentOptions> => {
  const { data } = await api.get<{ data: PaymentOptions }>("/payments/options");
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
