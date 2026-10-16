import { useEffect, useState } from "react";
import type { ModelsPage, ModelsQuery } from "../types/catalog";
import { getModels } from "../services/catalogService";
import { getErrorMessage } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";

type Result = { key: string; models?: ModelsPage; error?: string };

const useModels = (query: ModelsQuery) => {
  const [result, setResult] = useState<Result | null>(null);
  const { status } = useAuth();

  // O estado social (likedByMe...) depende de quem está logado: espera a
  // sessão ser restaurada e refaz a busca quando o usuário entra ou sai.
  const key = JSON.stringify({ ...query, _auth: status });

  useEffect(() => {
    if (status === "loading") return;

    const controller = new AbortController();

    const params = JSON.parse(key) as ModelsQuery & { _auth?: string };
    delete params._auth;

    getModels(params, controller.signal)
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
  }, [key, status]);

  const loading = result?.key !== key;

  return {
    loading,
    models: loading ? undefined : result?.models,
    error: loading ? undefined : result?.error,
  };
};

export default useModels;
