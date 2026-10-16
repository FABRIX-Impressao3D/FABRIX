import { useEffect, useState } from "react";
import { getErrorMessage } from "../lib/api";
import { getBalance } from "../services/sellerService";
import type { SellerBalance } from "../types/seller";

type Result = { balance?: SellerBalance; error?: string };

const useSellerBalance = () => {
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    getBalance(controller.signal)
      .then((balance) => setResult({ balance }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          error: getErrorMessage(error, "Não foi possível carregar o saldo."),
        });
      });

    return () => controller.abort();
  }, []);

  return { loading: result === null, ...result };
};

export default useSellerBalance;
