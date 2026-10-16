import { useEffect, useState } from "react";
import { getErrorMessage } from "../lib/api";
import type { Pagination } from "../types/catalog";

export type PagedResult<T> = { items: T[]; pagination: Pagination };

type Loader<T> = (
  page: number,
  limit: number,
  signal: AbortSignal,
) => Promise<PagedResult<T>>;

type State<T> = { key: string; data?: PagedResult<T>; error?: string };

const usePagedResource = <T>(
  load: Loader<T>,
  page: number,
  limit: number,
  errorMessage: string,
) => {
  const [state, setState] = useState<State<T> | null>(null);
  const key = `${page}:${limit}`;

  useEffect(() => {
    const controller = new AbortController();

    load(page, limit, controller.signal)
      .then((data) => setState({ key, data }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({ key, error: getErrorMessage(error, errorMessage) });
      });

    return () => controller.abort();
  }, [load, page, limit, key, errorMessage]);

  const loading = state?.key !== key;

  return {
    loading,
    data: loading ? undefined : state?.data,
    error: loading ? undefined : state?.error,
  };
};

export default usePagedResource;
