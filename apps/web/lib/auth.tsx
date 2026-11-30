"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { isStaff, type AuthUser, type LoginInput } from "@webtivora/shared";
import { api, setCsrfToken } from "@/lib/api";

type Ctx = { user: AuthUser | null; loading: boolean; login: (i: LoginInput) => Promise<AuthUser>; logout: () => Promise<void> };
const AuthContext = createContext<Ctx | null>(null);
type Session = { success: true; data: { user: AuthUser; csrfToken: string } };

export const homeFor = (u: AuthUser) => (isStaff(u.role) ? "/admin" : "/dashboard");

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<Session>("/auth/me")
      .then((r) => { setCsrfToken(r.data.csrfToken); setUser(r.data.user); })
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (input: LoginInput) => {
    const r = await api<Session>("/auth/login", { method: "POST", body: JSON.stringify(input) });
    setCsrfToken(r.data.csrfToken); setUser(r.data.user);
    return r.data.user;
  }, []);
  const logout = useCallback(async () => {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    setCsrfToken(null); setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, login, logout }), [user, loading, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => { const c = useContext(AuthContext); if (!c) throw new Error("useAuth must be used inside AuthProvider"); return c; };

// UX-only guard. The API enforces real authorisation on every request.
export function RequireAuth({ staffOnly, children }: { staffOnly?: boolean; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const wrongArea = !!user && (staffOnly ? !isStaff(user.role) : isStaff(user.role));
  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
    else if (wrongArea) router.replace(homeFor(user));
  }, [loading, user, wrongArea, router]);
  if (loading || !user || wrongArea) return <p role="status" className="p-10 text-muted-foreground">Loading…</p>;
  return <>{children}</>;
}
