import type { ReactNode } from "react";
import {
  AuthProvider,
  type AuthService,
  type AuthSessionStorage,
} from "../../features/auth/context/AuthContext";

type AppProvidersProps = {
  children: ReactNode;
  authService?: AuthService;
  authStorage?: AuthSessionStorage | null;
  skipInitialRefresh?: boolean;
};

/**
 * Root application providers wrapper.
 * Uses the built-in Smart Port Auth API client by default, or accepts a custom
 * `authService` once `src/features/auth/services/authService.ts` is wired.
 */
export default function AppProviders({
  children,
  authService,
  authStorage,
  skipInitialRefresh,
}: AppProvidersProps) {
  return (
    <AuthProvider
      service={authService}
      storage={authStorage}
      skipInitialRefresh={skipInitialRefresh}
    >
      {children}
    </AuthProvider>
  );
}
