import type { AuthTokens } from "../types/auth";

const REFRESH_TOKEN_KEY = "fabrix.refreshToken";

let accessToken: string | null = null;

const tokenStorage = {
  getAccessToken: (): string | null => accessToken,

  getRefreshToken: (): string | null => {
    try {
      return localStorage.getItem(REFRESH_TOKEN_KEY);
    } catch {
      return null;
    }
  },

  setTokens: (
    tokens: Pick<AuthTokens, "accessToken" | "refreshToken">,
  ): void => {
    accessToken = tokens.accessToken;
    try {
      localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
    } catch {
      // sem persistência (só vale até recerregar)
    }
  },

  clear: (): void => {
    accessToken = null;
    try {
      localStorage.removeItem(REFRESH_TOKEN_KEY);
    } catch {
      // nada a limpar
    }
  },
};

export default tokenStorage;
