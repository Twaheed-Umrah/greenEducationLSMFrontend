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
  impersonating: boolean;
  signIn: (identifier: string, password: string, rememberMe: boolean, totpCode?: string) => Promise<CurrentUser>;
  signOut: () => Promise<void>;
  beginImpersonation: (accessToken: string) => Promise<CurrentUser>;
  endImpersonation: () => Promise<void>;
  reloadUser: () => Promise<CurrentUser | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const IMPERSONATION_RESTORE_KEY = "lms.impersonation.restore";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [impersonating, setImpersonating] = useState(false);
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
    Promise.resolve().then(() => {
      if (active) setImpersonating(Boolean(sessionStorage.getItem(IMPERSONATION_RESTORE_KEY)));
    });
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

  const beginImpersonation = useCallback(async (accessToken: string) => {
    const previousAccess = window.localStorage.getItem("lms.access");
    const previousRefresh = window.localStorage.getItem("lms.refresh");
    if (!previousAccess) throw new Error("Your administrator session is not available.");
    sessionStorage.setItem(IMPERSONATION_RESTORE_KEY, JSON.stringify({
      access: previousAccess,
      refresh: previousRefresh,
    }));
    clearTokens();
    saveTokens(accessToken);
    try {
      const current = await api.auth.me();
      setUser(current);
      setImpersonating(true);
      return current;
    } catch (error) {
      clearTokens();
      saveTokens(previousAccess, previousRefresh ?? undefined);
      sessionStorage.removeItem(IMPERSONATION_RESTORE_KEY);
      throw error;
    }
  }, []);

  const endImpersonation = useCallback(async () => {
    const saved = sessionStorage.getItem(IMPERSONATION_RESTORE_KEY);
    if (!saved) throw new Error("The administrator session to restore is unavailable in this tab.");
    await api.auth.endImpersonation();
    let tokens: { access: string; refresh: string | null };
    try {
      tokens = JSON.parse(saved) as { access: string; refresh: string | null };
    } catch {
      throw new Error("The saved administrator session could not be restored.");
    }
    if (!tokens.access) throw new Error("The saved administrator access token is missing.");
    clearTokens();
    saveTokens(tokens.access, tokens.refresh ?? undefined);
    sessionStorage.removeItem(IMPERSONATION_RESTORE_KEY);
    setImpersonating(false);
    const current = await api.auth.me();
    setUser(current);
    router.replace("/admin/users");
  }, [router]);

  const signIn = useCallback(async (
    identifier: string,
    password: string,
    rememberMe: boolean,
    totpCode = "",
  ) => {
    const tokens = await api.auth.login(identifier, password, rememberMe, totpCode);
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
      if (hasAccessToken()) {
        const saved = sessionStorage.getItem(IMPERSONATION_RESTORE_KEY);
        if (saved) {
          await api.auth.endImpersonation();
          let tokens: { access: string; refresh: string | null };
          try {
            tokens = JSON.parse(saved) as { access: string; refresh: string | null };
          } catch {
            throw new Error("Unable to restore the administrator session.");
          }
          clearTokens();
          saveTokens(tokens.access, tokens.refresh ?? undefined);
          sessionStorage.removeItem(IMPERSONATION_RESTORE_KEY);
          setImpersonating(false);
        }
        await api.auth.logout();
      }
    } finally {
      clearTokens();
      sessionStorage.removeItem(IMPERSONATION_RESTORE_KEY);
      setImpersonating(false);
      setUser(null);
      router.push("/login");
    }
  }, [router]);

  const value = useMemo(
    () => ({ user, loading, impersonating, signIn, signOut, beginImpersonation, endImpersonation, reloadUser }),
    [user, loading, impersonating, signIn, signOut, beginImpersonation, endImpersonation, reloadUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider.");
  return context;
}
