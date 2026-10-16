import api from "../lib/api";
import type { Cart } from "../types/cart";

export const getCart = async (): Promise<Cart> => {
  const { data } = await api.get<{ data: Cart }>("/cart");
  return data.data;
};

export const addCartItem = async (digitalModelId: string): Promise<Cart> => {
  const { data } = await api.post<{ data: Cart }>("/cart/items", {
    digitalModelId,
  });
  return data.data;
};

export const removeCartItem = async (itemId: string): Promise<Cart> => {
  const { data } = await api.delete<{ data: Cart }>(`/cart/items/${itemId}`)
  return data.data
}
