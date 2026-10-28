import { useEffect, useSyncExternalStore } from "react";
import { getUnreadCount } from "../services/notificationService";
import { useReconnect, useRealtime, useSocketEvent } from "./realtime";

// Contador de não lidas compartilhado: o Header mostra e as telas de
// notificações pedem a atualização depois de ler.
let count = 0;
let request = 0;
const listeners = new Set<() => void>();

const setCount = (next: number) => {
  if (next === count) return;
  count = next;
  listeners.forEach((listener) => listener());
};

// Só vale a resposta mais recente: duas buscas seguidas podem voltar fora de ordem.
export const refreshUnreadCount = async () => {
  const current = ++request;
  try {
    const next = await getUnreadCount();
    if (current === request) setCount(next);
  } catch {
    // mantém o último valor; o próximo evento busca de novo
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const MAX_SHOWN = 99;

export const formatUnreadCount = (total: number) =>
  total > MAX_SHOWN ? `${MAX_SHOWN}+` : String(total);

// Usado uma vez, no Header: mantém o socket conectado enquanto há sessão e
// busca o total ao entrar, a cada notificação nova e depois de uma queda.
export const useUnreadNotifications = (userId: string | undefined) => {
  const enabled = Boolean(userId);

  useRealtime(enabled);

  useEffect(() => {
    if (userId) {
      void refreshUnreadCount();
    } else {
      request += 1;
      setCount(0);
    }
  }, [userId]);

  useSocketEvent("notification:created", () => {
    if (enabled) void refreshUnreadCount();
  });

  useReconnect(() => {
    if (enabled) void refreshUnreadCount();
  });

  return useSyncExternalStore(subscribe, () => count);
};
