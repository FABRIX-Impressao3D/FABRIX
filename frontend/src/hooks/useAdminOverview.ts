import { useEffect, useState } from "react";
import { getErrorMessage } from "../lib/api";
import { getAdminOverview } from "../services/adminService";
import type { AdminOverviewData } from "../types/admin";

export type AdminOverview = AdminOverviewData & { loadedAt: Date };

type Result = { version: number; overview?: AdminOverview; error?: string };

// Uma única chamada: os totais já vêm calculados pelo backend.
const useAdminOverview = () => {
  const [result, setResult] = useState<Result | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    getAdminOverview(signal)
      .then((data) =>
        setResult({ version, overview: { ...data, loadedAt: new Date() } }),
      )
      .catch((error: unknown) => {
        if (signal.aborted) return;
        setResult({
          version,
          error: getErrorMessage(error, "Não foi possível carregar o painel."),
        });
      });

    return () => controller.abort();
  }, [version]);

  return {
    loading: result?.version !== version,
    overview: result?.overview,
    error: result?.version === version ? result.error : undefined,
    refresh: () => setVersion((value) => value + 1),
  };
};

export default useAdminOverview;
