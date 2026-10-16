import { useEffect, useState } from "react";
import { getErrorMessage } from "../lib/api";
import { getFavorites } from "../services/favoriteService";
import type { ModelsPage } from "../types/catalog";

type Result = { key: string; favorites?: ModelsPage; error?: string };

const useFavorites = (page: number, limit: number) => {
  const [result, setResult] = useState<Result | null>(null);
  const [version, setVersion] = useState(0);

  const key = `${page}:${limit}:${version}`;

  useEffect(() => {
    const controller = new AbortController();

    getFavorites(page, limit, controller.signal)
      .then((favorites) => setResult({ key, favorites }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          key,
          error: getErrorMessage(
            error,
            "Não foi possível carregar seus favoritos.",
          ),
        });
      });

    return () => controller.abort();
  }, [key, page, limit]);

  const loading = result?.key !== key;

  return {
    loading,
    favorites: loading ? undefined : result?.favorites,
    error: loading ? undefined : result?.error,
    refresh: () => setVersion((value) => value + 1),
  };
};

export default useFavorites;
