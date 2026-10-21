import { useEffect, useState } from "react";
import { getErrorMessage } from "../lib/api";
import { estimatePrint, type EstimateInput } from "../services/printService";
import type { PrintEstimate } from "../types/print";

const DEBOUNCE_MS = 300;

type Result = { key: string; estimate?: PrintEstimate; error?: string };

// input null = configuração inválida: não consulta e não mostra preço.
const usePrintEstimate = (input: EstimateInput | null) => {
  const [result, setResult] = useState<Result | null>(null);
  // Fica ligado mesmo quando uma escala inválida gera erro: senão o campo de
  // escala sumiria justamente quando o usuário precisa corrigi-lo.
  const [scaleAvailable, setScaleAvailable] = useState(false);
  const key = input ? JSON.stringify(input) : "";

  useEffect(() => {
    if (!key) return;

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      estimatePrint(JSON.parse(key) as EstimateInput, controller.signal)
        .then((estimate) => {
          setScaleAvailable(estimate.scale !== null);
          setResult({ key, estimate });
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          setResult({
            key,
            error: getErrorMessage(error, "Não foi possível calcular a estimativa."),
          });
        });
    }, DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [key]);

  const current = result?.key === key ? result : null;

  return {
    loading: Boolean(key) && current === null,
    // Mantém o último valor enquanto recalcula, para o resumo não "piscar".
    estimate: key ? (current?.estimate ?? result?.estimate) : undefined,
    error: current?.error,
    scaleAvailable,
  };
};

export default usePrintEstimate;