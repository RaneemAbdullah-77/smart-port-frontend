import { useCallback, useState } from "react";
import {
  toAuthError,
  useAuth,
  type AuthError,
  type LoginCredentials,
  type LoginResponse,
} from "./useAuth";

export interface UseLoginResult {
  login: (credentials: LoginCredentials) => Promise<LoginResponse>;
  isLoading: boolean;
  error: AuthError | null;
  data: LoginResponse | null;
  message: string | null;
  reset: () => void;
}

/**
 * Handles `POST /api/auth/login/web` with isolated form loading/error state
 * while syncing the authenticated session in `AuthContext`.
 */
export function useLogin(): UseLoginResult {
  const { login: contextLogin, clearError } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<AuthError | null>(null);
  const [data, setData] = useState<LoginResponse | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const login = useCallback(
    async (credentials: LoginCredentials): Promise<LoginResponse> => {
      setIsLoading(true);
      setError(null);
      setMessage(null);

      try {
        const response = await contextLogin(credentials);
        setData(response);
        setMessage(response.message);
        return response;
      } catch (err) {
        const normalized = toAuthError(err);
        setError(normalized);
        setMessage(normalized.message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [contextLogin],
  );

  const reset = useCallback(() => {
    setError(null);
    setData(null);
    setMessage(null);
    clearError();
  }, [clearError]);

  return {
    login,
    isLoading,
    error,
    data,
    message,
    reset,
  };
}

export default useLogin;
