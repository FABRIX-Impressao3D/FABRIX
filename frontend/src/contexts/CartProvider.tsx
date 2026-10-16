import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { addCartItem, getCart, removeCartItem } from "../services/cartService";
import type { Cart } from "../services/types/cart";
import { useAuth } from "./AuthContext";
import { CartContext } from "./CartContext";

// Guardamos de QUEM é o carrinho. cart === null significa "a busca falhou".
type Stored = { userId: string; cart: Cart | null };

const CartProvider = ({ children }: { children: ReactNode }) => {
  const { user, status } = useAuth();
  const [stored, setStored] = useState<Stored | null>(null);

  useEffect(() => {
    if (status !== "authenticated" || !user) return;

    let active = true;
    const userId = user.id;

    getCart()
      .then((cart) => {
        if (active) setStored({ userId, cart });
      })
      .catch(() => {
        if (active) setStored({ userId, cart: null });
      });

    return () => {
      active = false;
    };
  }, [status, user]);

  const addItem = useCallback(
    async (digitalModelId: string) => {
      if (!user) return;
      const cart = await addCartItem(digitalModelId);
      setStored({ userId: user.id, cart });
    },
    [user],
  );

  const removeItem = useCallback(
    async (itemId: string) => {
      if (!user) return;
      const cart = await removeCartItem(itemId);
      setStored({ userId: user.id, cart });
    },
    [user],
  );

  const reload = useCallback(async () => {
    if (!user) return;

    try {
      const cart = await getCart();
      setStored({ userId: user.id, cart });
    } catch {
      setStored({ userId: user.id, cart: null });
    }
  }, [user]);

  // Nunca expõe o carrinho de outro usuário.
  const own = stored && stored.userId === user?.id ? stored : null;

  const value = useMemo(
    () => ({
      cart: own?.cart ?? null,
      itemCount: own?.cart?.itemCount ?? 0,
      loading: status === "authenticated" && own === null,
      failed: own !== null && own.cart === null,
      addItem,
      removeItem,
      reload,
    }),
    [own, status, addItem, removeItem, reload],
  );

  return <CartContext value={value}>{children}</CartContext>;
};

export default CartProvider;
