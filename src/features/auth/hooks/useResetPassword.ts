import { useCallback, useState } from "react";
import {
  toAuthError,
  useAuth,
  type AuthError,
  type ResetPasswordPayload,
  type ResetPasswordResponse,
} from "./useAuth";

export interface UseResetPasswordResult {
  resetPassword: (
    payload: ResetPasswordPayload,
  ) => Promise<ResetPasswordResponse>;
  isLoading: boolean;
  error: AuthError | null;
  message: string | null;
  isSuccess: boolean;
  reset: () => void;
}

/**
 * Handles `POST /api/auth/password` with isolated request status.
 */
export function useResetPassword(): UseResetPasswordResult {
  const { resetPassword: contextResetPassword, clearError } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<AuthError | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const resetPassword = useCallback(
    async (payload: ResetPasswordPayload): Promise<ResetPasswordResponse> => {
      setIsLoading(true);
      setError(null);
      setMessage(null);
      setIsSuccess(false);

      try {
        const response = await contextResetPassword(payload);
        setIsSuccess(true);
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
    [contextResetPassword],
  );

  const reset = useCallback(() => {
    setError(null);
    setMessage(null);
    setIsSuccess(false);
    clearError();
  }, [clearError]);

  return {
    resetPassword,
    isLoading,
    error,
    message,
    isSuccess,
    reset,
  };
}

export default useResetPassword;
