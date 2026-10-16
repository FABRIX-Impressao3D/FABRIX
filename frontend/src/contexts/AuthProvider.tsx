import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";
import api, { refreshSession } from "../lib/api";
import tokenStorage from "../lib/tokenStorage";
import type { LoginReponse, User } from "../types/auth";
import { AuthContext, type AuthStatus } from "./AuthContext";

const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>(() =>
    tokenStorage.getRefreshToken() ? "loading" : "guest",
  );

  useEffect(() => {
    if (!tokenStorage.getRefreshToken()) return;

    let cancelled = false;

    const restore = async () => {
      try {
        await refreshSession();
        const { data } = await api.get<{ data: User }>("/users/me");
        if (cancelled) return;
        setUser(data.data);
        setStatus("authenticated");
      } catch {
        if (cancelled) return;
        tokenStorage.clear();
        setUser(null);
        setStatus("guest");
      }
    };

    restore();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handleExpired = () => {
      setUser(null);
      setStatus("guest");
    };

    window.addEventListener("auth:session-expired", handleExpired);
    return () =>
      window.removeEventListener("auth:session-expired", handleExpired);
  }, []);

  const login = useCallback(
    async (email: string, password: string, remember: boolean) => {
      const { data } = await api.post<{ data: LoginReponse }>("/auth/login", {
        email,
        password,
        remember,
      });
      const { user: loggedUser, ...tokens } = data.data;
      tokenStorage.setTokens(tokens, remember);
      setUser(loggedUser);
      setStatus("authenticated");
    },
    [],
  );

  const logout = useCallback(async () => {
    const refreshToken = tokenStorage.getRefreshToken();

    tokenStorage.clear();
    setUser(null);
    setStatus("guest");

    if (!refreshToken) return;
    try {
      await api.post("/auth/logout", { refreshToken });
    } catch {
      //idempotente no backend
    }
  }, []);

  const value = useMemo(
    () => ({ user, status, login, logout, updateUser: setUser }),
    [user, status, login, logout],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
};

export default AuthProvider;
