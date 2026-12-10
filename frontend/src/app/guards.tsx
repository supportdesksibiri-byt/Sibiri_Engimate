import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { Role } from "@/shared";
import { useAuth } from "@/features/auth/AuthProvider";
import { homeFor } from "./roles";

export function ProtectedRoute() {
  const { user, loading } = useAuth();
  const loc = useLocation();
  const { t } = useTranslation();
  if (loading) return <p className="p-8 text-mute">{t("common.loading")}</p>;
  const login = loc.pathname.startsWith("/admin") ? "/admin/login" : "/login";
  if (!user) return <Navigate to={login} replace state={{ from: loc.pathname }} />;
  return <Outlet />;
}

/** Client-side convenience only - the API enforces roles on every request. */
export function RoleRoute({ roles }: { roles: Role[] }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return <Outlet />;
}
