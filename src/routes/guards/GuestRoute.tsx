
import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../features/auth/hooks/useAuth";

type GuestRouteProps = {
  children: ReactNode;
  redirectTo: string;
};

export default function GuestRoute({
  children,
  redirectTo,
}: GuestRouteProps) {
  const { isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return <div role="status">Checking authentication...</div>;
  }

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  return <>{children}</>;
}
