import { useEffect, useState } from "react";
import { getErrorMessage } from "../lib/api";
import { getOrder } from "../services/orderService";
import type { Order } from "../types/order";

const POLL_INTERVAL_MS = 2000;
const MAX_ATTEMPTS = 15;

type Result = {
  id: string;
  version: number;
  order?: Order;
  error?: string;
  exhausted?: boolean;
};

const useOrder = (id: string | undefined, poll = false) => {
  const [result, setResult] = useState<Result | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!id) return;

    let active = true;
    let timer: number | undefined;
    let attempts = 0;

    const load = async () => {
      try {
        const order = await getOrder(id);
        if (!active) return;

        attempts += 1;
        const waiting = poll && order.status === "pending_payment";
        const exhausted = waiting && attempts >= MAX_ATTEMPTS;

        setResult({ id, version, order, exhausted });

        if (waiting && !exhausted) {
          timer = window.setTimeout(load, POLL_INTERVAL_MS);
        }
      } catch (error) {
        if (active) {
          setResult({
            id,
            version,
            error: getErrorMessage(
              error,
              "Não foi possível carregar o pedido.",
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
    order: current?.order,
    error: current?.error,
    exhausted: current?.exhausted ?? false,
    loading: Boolean(id) && current === null,
    refresh: () => setVersion((value) => value + 1),
  };
};

export default useOrder;
