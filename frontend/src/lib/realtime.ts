import { useEffect, useEffectEvent } from "react";
import { io } from "socket.io-client";
import { refreshSession } from "./api";
import tokenStorage from "./tokenStorage";

// Um socket por aba. Só conecta enquanto alguma tela precisa de tempo real
// (useRealtime); o proxy do Vite leva /socket.io até a API.
export const socket = io({
  path: "/socket.io",
  autoConnect: false,
  // Função: cada (re)conexão usa o access token mais recente.
  auth: (cb) => cb({ token: tokenStorage.getAccessToken() ?? "" }),
});

let users = 0;
let refreshAttempts = 0;

socket.on("connect", () => {
  refreshAttempts = 0;
});

// Recusa da autenticação (token expirado) não reconecta sozinha: renova a
// sessão e tenta de novo, no máximo duas vezes seguidas.
socket.on("connect_error", async () => {
  if (socket.active || users === 0 || refreshAttempts >= 2) return;

  refreshAttempts += 1;

  try {
    await refreshSession();
    if (users > 0) socket.connect();
  } catch {
    // sessão encerrada: o AuthProvider manda para o login
  }
});

window.addEventListener("auth:session-expired", () => {
  socket.disconnect();
});

// Mantém o socket conectado enquanto o componente estiver montado.
export const useRealtime = (enabled: boolean) => {
  useEffect(() => {
    if (!enabled) return;

    users += 1;
    if (!socket.connected) socket.connect();

    return () => {
      users -= 1;
      if (users === 0) socket.disconnect();
    };
  }, [enabled]);
};

// Escuta um evento do servidor com o handler mais recente, sem reinscrever.
export const useSocketEvent = <T>(
  event: string,
  handler: (payload: T) => void,
) => {
  const onEvent = useEffectEvent(handler);

  useEffect(() => {
    const listener = (payload: T) => onEvent(payload);

    socket.on(event, listener);
    return () => {
      socket.off(event, listener);
    };
  }, [event]);
};

// Reconexão depois de queda: o que chegou nesse meio-tempo precisa ser
// buscado de novo pela API.
export const useReconnect = (handler: () => void) => {
  const onReconnect = useEffectEvent(handler);

  useEffect(() => {
    const listener = () => onReconnect();

    socket.io.on("reconnect", listener);
    return () => {
      socket.io.off("reconnect", listener);
    };
  }, []);
};
