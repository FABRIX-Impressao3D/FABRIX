import { useEffect, useState } from "react";
import { getErrorMessage } from "../lib/api";
import { getBalance, getMyModels, getSales } from "../services/sellerService";
import type { Sale, SellerBalance, SellerModel } from "../types/seller";

type Result = {
  balance?: SellerBalance;
  models?: SellerModel[];
  sales?: Sale[];
  error?: string;
};

const useSellerOverview = (salesLimit: number) => {
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    Promise.all([
      getBalance(signal),
      getMyModels(signal),
      getSales(1, salesLimit, signal),
    ])
      .then(([balance, models, sales]) =>
        setResult({ balance, models, sales: sales.items }),
      )
      .catch((error: unknown) => {
        if (signal.aborted) return;
        setResult({
          error: getErrorMessage(error, "Não foi possível carregar o painel."),
        });
      });

    return () => controller.abort();
  }, [salesLimit]);

  return { loading: result === null, ...result };
};

export default useSellerOverview;
