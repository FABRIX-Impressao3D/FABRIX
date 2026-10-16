import { useEffect, useState } from "react";
import { getErrorMessage } from "../lib/api";
import { getPayoutSettings } from "../services/sellerService";
import type { PayoutSettings } from "../types/seller";

type Result = { settings: PayoutSettings | null; error?: string };

const usePayoutSettings = () => {
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    getPayoutSettings(controller.signal)
      .then((settings) => setResult({ settings }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          settings: null,
          error: getErrorMessage(
            error,
            "Não foi possível carregar a chave Pix.",
          ),
        });
      });

    return () => controller.abort();
  }, []);

  return { loading: result === null, ...result };
};

export default usePayoutSettings;
