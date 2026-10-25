import { useCallback, useEffect, useState } from "react";
import { getErrorMessage } from "../lib/api";
import { listConversations } from "../services/messageService";
import type { Conversation } from "../types/message";

type State = { items: Conversation[] | null; error: string | null };

// Lista lateral de conversas: carrega da API e aceita ajustes locais vindos
// do tempo real (nova mensagem, lidas) sem recarregar tudo.
const useConversations = () => {
  const [state, setState] = useState<State>({ items: null, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    listConversations(controller.signal)
      .then((items) => setState({ items, error: null }))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState((current) => ({
          ...current,
          error: getErrorMessage(err, "Não foi possível carregar as conversas."),
        }));
      });

    return () => controller.abort();
  }, [version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);

  const update = useCallback(
    (change: (items: Conversation[]) => Conversation[]) =>
      setState((current) =>
        current.items ? { ...current, items: change(current.items) } : current,
      ),
    [],
  );

  return { conversations: state.items, error: state.error, reload, update };
};

export default useConversations;
