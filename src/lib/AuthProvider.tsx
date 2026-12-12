"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { api, clearTokens, hasAccessToken, saveTokens, type CurrentUser } from "@/lib/api";

type AuthContextValue = {
  user: CurrentUser | null;
  loading: boolean;
  signIn: (identifier: string, password: string, rememberMe: boolean) => Promise<CurrentUser>;
  signOut: () => Promise<void>;
  reloadUser: () => Promise<CurrentUser | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const reloadUser = useCallback(async () => {
    if (!hasAccessToken()) {
      setUser(null);
      return null;
    }
    try {
      const current = await api.auth.me();
      setUser(current);
      return current;
    } catch (error) {
      clearTokens();
      setUser(null);
      throw error;
    }
  }, []);

  useEffect(() => {
    let active = true;
    if (!hasAccessToken()) {
      Promise.resolve().then(() => {
        if (active) setLoading(false);
      });
      return;
    }
    api.auth.me()
      .then((current) => {
        if (active) setUser(current);
      })
      .catch(() => {
        clearTokens();
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (
    identifier: string,
    password: string,
    rememberMe: boolean,
  ) => {
    const tokens = await api.auth.login(identifier, password, rememberMe);
    saveTokens(tokens.access, tokens.refresh);
    try {
      const current = await api.auth.me();
      setUser(current);
      return current;
    } catch (error) {
      clearTokens();
      setUser(null);
      throw error;
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      if (hasAccessToken()) await api.auth.logout();
    } finally {
      clearTokens();
      setUser(null);
      router.push("/login");
    }
  }, [router]);

  const value = useMemo(
    () => ({ user, loading, signIn, signOut, reloadUser }),
    [user, loading, signIn, signOut, reloadUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider.");
  return context;
}
