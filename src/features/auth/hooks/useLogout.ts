import { useCallback, useState } from "react";
import {
  toAuthError,
  useAuth,
  type AuthError,
  type LogoutResponse,
} from "./useAuth";

export interface UseLogoutResult {
  logout: () => Promise<LogoutResponse | void>;
  isLoading: boolean;
  error: AuthError | null;
  message: string | null;
  reset: () => void;
}

/**
 * Handles `POST /api/auth/logout`, clearing in-memory access token state,
 * basic profile storage, and triggering backend cookie revocation.
 */
export function useLogout(): UseLogoutResult {
  const { logout: contextLogout, clearError } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<AuthError | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const logout = useCallback(async (): Promise<LogoutResponse | void> => {
    setIsLoading(true);
    setError(null);
    setMessage(null);

    try {
      const response = await contextLogout();
      if (response?.message) {
        setMessage(response.message);
      }
      return response;
    } catch (err) {
      setError(toAuthError(err));
      return undefined;
    } finally {
      setIsLoading(false);
    }
  }, [contextLogout]);

  const reset = useCallback(() => {
    setError(null);
    setMessage(null);
    clearError();
  }, [clearError]);

  return {
    logout,
    isLoading,
    error,
    message,
    reset,
  };
}

export default useLogout;
