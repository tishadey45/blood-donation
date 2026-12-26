"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ApiError,
  getAuthSession,
  signOut,
  type AuthSession,
} from "../../lib/api";

interface AuthContextValue {
  session: AuthSession | null;
  loading: boolean;
  refresh: () => Promise<AuthSession | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);
  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    const requestId = ++requestIdRef.current;
    let active = true;

    async function initialize() {
      try {
        const nextSession = await getAuthSession();
        if (!active || requestId !== requestIdRef.current || !mountedRef.current) {
          return;
        }
        setSession(nextSession);
      } catch {
        if (!active || requestId !== requestIdRef.current || !mountedRef.current) {
          return;
        }
        setSession(null);
      } finally {
        if (active && mountedRef.current) {
          setLoading(false);
        }
      }
    }

    void initialize();

    return () => {
      active = false;
      mountedRef.current = false;
    };
  }, []);

  const refresh = useCallback(async (): Promise<AuthSession | null> => {
    const requestId = ++requestIdRef.current;
    const nextSession = await getAuthSession();
    if (mountedRef.current && requestId === requestIdRef.current) {
      setSession(nextSession);
    }
    return nextSession;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    const requestId = ++requestIdRef.current;
    try {
      await signOut();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        if (mountedRef.current && requestId === requestIdRef.current) {
          setSession(null);
        }
        return;
      }
      throw error;
    }

    if (mountedRef.current && requestId === requestIdRef.current) {
      setSession(null);
    }
  }, []);

  const value = useMemo(
    () => ({ session, loading, refresh, logout }),
    [session, loading, refresh, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
