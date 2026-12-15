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
import { useQueryClient } from "@tanstack/react-query";
import type { PublicUser } from "@/shared";
import { api, setSessionListener } from "@/lib/api";

type AuthState = {
  user: PublicUser | null;
  /** true until the first silent refresh finishes - guards must wait for it */
  loading: boolean;
  setUser: (u: PublicUser | null) => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, storeUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const session = useRef<PublicUser | null>(null);
  const queryClient = useQueryClient();

  const setUser = useCallback(
    (next: PublicUser | null) => {
      const current = session.current;
      if (current && (!next || current.id !== next.id || current.role !== next.role))
        queryClient.clear();
      session.current = next;
      storeUser(next);
    },
    [queryClient],
  );

  useEffect(() => {
    setSessionListener((s) => setUser(s?.user ?? null));
    // Access token lives only in memory, so restore the session from the httpOnly refresh cookie.
    void api.refresh().finally(() => setLoading(false));
  }, [setUser]);

  const logout = useCallback(async () => {
    await api.auth.logout().catch(() => undefined);
    setUser(null);
  }, [setUser]);

  const value = useMemo(
    () => ({ user, loading, setUser, logout }),
    [user, loading, setUser, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
