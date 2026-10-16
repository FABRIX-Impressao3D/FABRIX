import { useEffect, useState } from "react";
import { getErrorMessage } from "../lib/api";
import { getMyModels } from "../services/sellerService";
import type { SellerModel } from "../types/seller";

type Result = { version: number; models?: SellerModel[]; error?: string };

const useMyModels = () => {
  const [result, setResult] = useState<Result | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    getMyModels(controller.signal)
      .then((models) => setResult({ version, models }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          version,
          error: getErrorMessage(
            error,
            "Não foi possível carregar seus modelos.",
          ),
        });
      });

    return () => controller.abort();
  }, [version]);

  // Durante um refresh, mantém a lista anterior em vez de piscar "carregando".
  return {
    loading: result === null,
    models: result?.models,
    error: result?.error,
    refresh: () => setVersion((value) => value + 1),
  };
};

export default useMyModels;
