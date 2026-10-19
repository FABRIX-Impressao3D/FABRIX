import { useEffect, useState } from "react";
import { getErrorMessage } from "../lib/api";
import { getPrintRequest } from "../services/printService";
import type { PrintRequest } from "../types/print";

const POLL_INTERVAL_MS = 2000;
const MAX_ATTEMPTS = 15;

type Result = {
  id: string;
  version: number;
  request?: PrintRequest;
  error?: string;
  exhausted?: boolean;
};

const usePrintRequest = (id: string | undefined, poll = false) => {
  const [result, setResult] = useState<Result | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!id) return;

    let active = true;
    let timer: number | undefined;
    let attempts = 0;

    const load = async () => {
      try {
        const request = await getPrintRequest(id);
        if (!active) return;

        attempts += 1;
        const waiting = poll && request.status === "quoted";
        const exhausted = waiting && attempts >= MAX_ATTEMPTS;

        setResult({ id, version, request, exhausted });

        if (waiting && !exhausted)
          timer = window.setTimeout(load, POLL_INTERVAL_MS);
      } catch (error) {
        if (active) {
          setResult({
            id,
            version,
            error: getErrorMessage(
              error,
              "Não foi possível carregar a impressão.",
            ),
          });
        }
      }
    };

    load();

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [id, poll, version]);

  const current =
    result && result.id === id && result.version === version ? result : null;

  return {
    request: current?.request,
    error: current?.error,
    exhausted: current?.exhausted ?? false,
    loading: Boolean(id) && current === null,
    refresh: () => setVersion((value) => value + 1),
  };
};

export default usePrintRequest;
