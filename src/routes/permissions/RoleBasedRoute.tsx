
import type { ReactNode } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../features/auth/hooks/useAuth";
import type { UserRole } from "../../features/auth/context/AuthContext";

type RoleBasedRouteProps = {
  allowedRoles: UserRole[];
  unauthorizedTo: string;
  children?: ReactNode;
};

export default function RoleBasedRoute({
  allowedRoles,
  unauthorizedTo,
  children,
}: RoleBasedRouteProps) {
  const { isAuthenticated, isInitializing, hasRole } = useAuth();

  if (isInitializing) {
    return <div role="status">Checking permissions...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!hasRole(allowedRoles)) {
    return <Navigate to={unauthorizedTo} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}
