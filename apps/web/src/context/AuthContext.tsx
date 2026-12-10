import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_FEATURE_FLAGS,
  type AuthSessionResponse,
  type AuthUser,
  type FeatureFlags,
} from "@bantukos/shared";
import { fetchSession, logoutSession } from "../lib/api";

interface AuthContextValue {
  user: AuthUser | null;
  demoMode: boolean;
  serverDateIso: string | null;
  features: FeatureFlags;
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
  const [features, setFeatures] = useState<FeatureFlags>(DEFAULT_FEATURE_FLAGS);
  const [loading, setLoading] = useState(true);

  const applySession = useCallback((session: AuthSessionResponse) => {
    setUser(session.user);
    setDemoMode(session.demoMode);
    setServerDateIso(session.serverDateIso);
    setFeatures(session.features ?? DEFAULT_FEATURE_FLAGS);
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const session = await fetchSession();
      if (session) {
        applySession(session);
        return session;
      }
      setUser(null);
      setFeatures(DEFAULT_FEATURE_FLAGS);
      return null;
    } catch {
      setUser(null);
      setFeatures(DEFAULT_FEATURE_FLAGS);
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
      setFeatures(DEFAULT_FEATURE_FLAGS);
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
      features,
      loading,
      refreshSession,
      applySession,
      logout,
    }),
    [user, demoMode, serverDateIso, features, loading, refreshSession, applySession, logout]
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
