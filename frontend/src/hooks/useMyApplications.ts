import { useEffect, useState } from "react";
import { getErrorMessage } from "../lib/api";
import { getMyApplications } from "../services/sellerApplicationService";
import type { SellerApplication } from "../types/sellerApplication";

type Result = {
  version: number;
  applications?: SellerApplication[];
  error?: string;
};

const useMyApplications = () => {
  const [result, setResult] = useState<Result | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    getMyApplications(controller.signal)
      .then((applications) => setResult({ version, applications }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          version,
          error: getErrorMessage(
            error,
            "Não foi possível carregar sua solicitação.",
          ),
        });
      });

    return () => controller.abort();
  }, [version]);

  return {
    loading: result === null,
    applications: result?.applications,
    error: result?.error,
    refresh: () => setVersion((value) => value + 1),
  };
};

export default useMyApplications;
