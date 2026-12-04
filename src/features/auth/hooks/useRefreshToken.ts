import { useCallback, useState } from "react";
import { toAuthError, useAuth, type AuthError } from "./useAuth";

export interface UseRefreshTokenResult {
  refreshAccessToken: () => Promise<string | null>;
  accessToken: string | null;
  accessTokenExpiresAt: string | null;
  isLoading: boolean;
  error: AuthError | null;
  reset: () => void;
}

/**
 * Handles `POST /api/auth/refresh` using the HttpOnly refresh cookie and
 * exposes the current in-memory Bearer access token.
 */
export function useRefreshToken(): UseRefreshTokenResult {
  const {
    refreshAccessToken: contextRefreshAccessToken,
    accessToken,
    accessTokenExpiresAt,
    clearError,
  } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<AuthError | null>(null);

  const refreshAccessToken = useCallback(async (): Promise<string | null> => {
    setIsLoading(true);
    setError(null);

    try {
      return await contextRefreshAccessToken();
    } catch (err) {
      setError(toAuthError(err));
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [contextRefreshAccessToken]);

  const reset = useCallback(() => {
    setError(null);
    clearError();
  }, [clearError]);

  return {
    refreshAccessToken,
    accessToken,
    accessTokenExpiresAt,
    isLoading,
    error,
    reset,
  };
}

export default useRefreshToken;
