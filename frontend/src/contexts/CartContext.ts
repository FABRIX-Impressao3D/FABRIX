import { createContext, useContext } from "react";
import type { Cart } from "../types/cart";

type CartContextValue = {
  cart: Cart | null;
  itemCount: number;
  loading: boolean;
  failed: boolean;
  addItem: (digitalModelId: string) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  reload: () => Promise<void>;
};

export const CartContext = createContext<CartContextValue | null>(null);

export const useCart = (): CartContextValue => {
  const context = useContext(CartContext);
  if (!context)
    throw new Error("useCart deve ser usado dentro de <CartProvider>.");
  return context;
};
