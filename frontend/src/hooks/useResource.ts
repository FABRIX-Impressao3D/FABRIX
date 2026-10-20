import { useEffect, useState } from "react";
import { getErrorMessage } from "../lib/api";

type Result<T> = { key: string; argKey: string; data?: T; error?: string };

const useResource = <T, A>(
  loader: (arg: A, signal: AbortSignal) => Promise<T>,
  arg: A,
  errorMessage: string,
) => {
  const [result, setResult] = useState<Result<T> | null>(null);
  const [version, setVersion] = useState(0);

  const argKey = JSON.stringify(arg);
  const key = `${argKey}#${version}`;

  useEffect(() => {
    const controller = new AbortController();

    loader(JSON.parse(argKey) as A, controller.signal)
      .then((data) => setResult({ key, argKey, data }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setResult({ key, argKey, error: getErrorMessage(error, errorMessage) });
      });

    return () => controller.abort();
  }, [loader, argKey, key, errorMessage]);

  const current = result?.key === key ? result : null;
  // No "recarregar" do mesmo argumento, mantém os dados na tela.
  const sameArg = result?.argKey === argKey;

  return {
    loading: current === null,
    data: current?.data ?? (sameArg ? result?.data : undefined),
    error: current?.error,
    refresh: () => setVersion((value) => value + 1),
  };
};

export default useResource;
