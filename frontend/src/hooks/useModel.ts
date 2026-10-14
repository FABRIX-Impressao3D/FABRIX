import { useEffect, useState } from "react";
import { getErrorMessage } from "../lib/api";
import { getModel } from "../services/catalogService";
import type { DigitalModel } from "../types/catalog";

type Result = { id: string; model?: DigitalModel; error?: string };

const useModel = (id: string | undefined) => {
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (!id) return;

    const controller = new AbortController();

    getModel(id, controller.signal)
      .then((model) => setResult({ id, model }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          id,
          error: getErrorMessage(error, "Não foi possível carregar o produto."),
        });
      });

    return () => controller.abort();
  }, [id]);

  const loading = Boolean(id) && result?.id !== id;

  return {
    loading,
    model: loading ? undefined : result?.model,
    error: loading ? undefined : result?.error,
  };
};

export default useModel;
