import type { AxiosError, InternalAxiosRequestConfig } from "axios";
import axios from "axios";
import type { AuthTokens } from "../types/auth";
import tokenStorage from "./tokenStorage";

const api = axios.create({ baseURL: "/api" });

const AUTH_ROUTES = [
  "/auth/login",
  "/auth/refresh",
  "/auth/logout",
  "/auth/forgot-password",
  "/auth/reset-password",
];

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

let refreshPromise: Promise<string> | null = null;

// Single-flight: chamadas simultâneas compartilham UMA renovação.
// Usa o axios "puro" (sem interceptors) para não entrar em loop.
export const refreshSession = (): Promise<string> => {
  refreshPromise ??= (async () => {
    const refreshToken = tokenStorage.getRefreshToken();
    if (!refreshToken) throw new Error("Sem refresh token.");

    const { data } = await axios.post<{ data: AuthTokens }>(
      "/api/auth/refresh",
      {
        refreshToken,
      },
    );
    tokenStorage.setTokens(data.data);
    return data.data.accessToken;
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
};

export const getErrorMessage = (
  error: unknown,
  fallback = "Algo deu errado. Tente novamente.",
): string => {
  if (axios.isAxiosError<{ error?: string }>(error)) {
    if (error.response?.data?.error) return error.response.data.error;
    if (!error.response) return "Não foi possível conectar ao servidor.";
  }
  return fallback;
};

api.interceptors.request.use((config) => {
  const token = tokenStorage.getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;
    const isAuthRoute = AUTH_ROUTES.some((route) =>
      original?.url?.startsWith(route),
    );

    if (
      error.response?.status !== 401 ||
      !original ||
      original._retry ||
      isAuthRoute
    ) {
      throw error;
    }

    original._retry = true;

    try {
      const newToken = await refreshSession();
      original.headers.Authorization = `Bearer ${newToken}`;
      return api(original);
    } catch {
      tokenStorage.clear();

      window.dispatchEvent(new Event("auth:session-expired"));

      // Rota pública com sessão vencida: repete como visitante, em vez de
      // mostrar "Token inválido". Rota privada continua dando 401.
      if (!original.headers.Authorization) throw error;
      delete original.headers.Authorization;
      return api(original);
    }
  },
);

export default api;
