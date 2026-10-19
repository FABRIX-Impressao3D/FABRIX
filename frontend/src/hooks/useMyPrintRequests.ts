import { useEffect, useState } from "react";
import { getErrorMessage } from "../lib/api";
import { getMyPrintRequests } from "../services/printService";
import type { PrintRequest } from "../types/print";

type Result = { requests?: PrintRequest[]; error?: string };

const useMyPrintRequests = () => {
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    getMyPrintRequests(controller.signal)
      .then((requests) => setResult({ requests }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          error: getErrorMessage(
            error,
            "Não foi possível carregar suas impressões.",
          ),
        });
      });

    return () => controller.abort();
  }, []);

  return {
    loading: result === null,
    requests: result?.requests,
    error: result?.error,
  };
};

export default useMyPrintRequests;
