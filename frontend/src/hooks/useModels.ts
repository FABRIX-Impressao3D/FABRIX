import { useEffect, useState } from "react";
import type { ModelsPage, ModelsQuery } from "../types/catalog";
import { getModels } from "../services/catalogService";
import { getErrorMessage } from "../lib/api";

type Result = { key: string; models?: ModelsPage; error?: string };

const useModels = (query: ModelsQuery) => {
  const [result, setResult] = useState<Result | null>(null);

  const key = JSON.stringify(query);

  useEffect(() => {
    const controller = new AbortController();

    getModels(JSON.parse(key) as ModelsQuery, controller.signal)
      .then((models) => setResult({ key, models }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          key,
          error: getErrorMessage(
            error,
            "Não foi possível carregar os produtos.",
          ),
        });
      });

    return () => controller.abort();
  }, [key]);

  const loading = result?.key !== key;

  return {
    loading,
    models: loading ? undefined : result?.models,
    error: loading ? undefined : result?.error,
  };
};

export default useModels;
