import { useEffect, useState } from "react";
import { getErrorMessage } from "../lib/api";
import { getMyOrders } from "../services/orderService";
import type { Order } from "../types/order";

type Result = { orders?: Order[]; error?: string };

const useMyOrders = () => {
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    getMyOrders(controller.signal)
      .then((orders) => setResult({ orders }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          error: getErrorMessage(
            error,
            "Não foi possível carregar seus pedidos.",
          ),
        });
      });

    return () => controller.abort();
  }, []);

  return {
    loading: result === null,
    orders: result?.orders,
    error: result?.error,
  };
};

export default useMyOrders;
