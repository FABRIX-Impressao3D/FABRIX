import { useEffect, useState } from "react";
import { getErrorMessage } from "../lib/api";
import { getMyOrders } from "../services/orderService";
import type { PrintModel } from "../types/print";

type Result = { models?: PrintModel[]; error?: string };

const usePurchasedModels = () => {
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    getMyOrders(controller.signal)
      .then((orders) => {
        const unique = new Map<string, PrintModel>();

        orders
          .filter((order) => order.status === "paid")
          .flatMap((order) => order.items)
          .forEach((item) =>
            unique.set(item.digitalModel.id, item.digitalModel),
          );

        setResult({ models: [...unique.values()] });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          error: getErrorMessage(
            error,
            "Não foi possível carregar seus modelos.",
          ),
        });
      });

    return () => controller.abort();
  }, []);

  return {
    loading: result === null,
    models: result?.models ?? [],
    error: result?.error,
  };
};

export default usePurchasedModels;
