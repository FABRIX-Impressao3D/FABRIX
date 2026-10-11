import type { AuthTokens } from "../types/auth";

const REFRESH_TOKEN_KEY = "fabrix.refreshToken";

let accessToken: string | null = null;

const read = (storage: Storage): string | null => {
  try {
    return storage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
};

const tokenStorage = {
  getAccessToken: (): string | null => accessToken,

  getRefreshToken: (): string | null =>
    read(localStorage) ?? read(sessionStorage),

  setTokens: (
    tokens: Pick<AuthTokens, "accessToken" | "refreshToken">,
    remember?: boolean,
  ): void => {
    accessToken = tokens.accessToken;
    const persist = remember ?? read(localStorage) !== null;
    const target = persist ? localStorage : sessionStorage;
    const other = persist ? sessionStorage : localStorage;

    try {
      target.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
      other.removeItem(REFRESH_TOKEN_KEY);
    } catch {
      // sem persistência (só vale até recerregar)
    }
  },

  clear: (): void => {
    accessToken = null;
    try {
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    } catch {
      // nada a limpar
    }
  },
};

export default tokenStorage;
