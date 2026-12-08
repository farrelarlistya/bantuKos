import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { AuthSessionResponse, AuthUser } from "@bantukos/shared";
import { fetchSession, logoutSession } from "../lib/api";

interface AuthContextValue {
  user: AuthUser | null;
  demoMode: boolean;
  serverDateIso: string | null;
  loading: boolean;
  refreshSession: () => Promise<AuthSessionResponse | null>;
  applySession: (session: AuthSessionResponse) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [demoMode, setDemoMode] = useState(true);
  const [serverDateIso, setServerDateIso] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const applySession = useCallback((session: AuthSessionResponse) => {
    setUser(session.user);
    setDemoMode(session.demoMode);
    setServerDateIso(session.serverDateIso);
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const session = await fetchSession();
      if (session) {
        applySession(session);
        return session;
      }
      setUser(null);
      return null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [applySession]);

  const logout = useCallback(async () => {
    try {
      await logoutSession();
    } finally {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const value = useMemo(
    () => ({
      user,
      demoMode,
      serverDateIso,
      loading,
      refreshSession,
      applySession,
      logout,
    }),
    [user, demoMode, serverDateIso, loading, refreshSession, applySession, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth harus dipanggil di dalam AuthProvider");
  }
  return ctx;
}
