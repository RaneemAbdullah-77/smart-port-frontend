import { useCallback, useState } from "react";
import {
  toAuthError,
  useAuth,
  type AuthError,
  type ForgotPasswordPayload,
  type ForgotPasswordResponse,
} from "./useAuth";

export interface UseForgotPasswordResult {
  forgotPassword: (
    payload: ForgotPasswordPayload,
  ) => Promise<ForgotPasswordResponse>;
  isLoading: boolean;
  error: AuthError | null;
  message: string | null;
  isSuccess: boolean;
  reset: () => void;
}

/**
 * Handles `POST /api/auth/forgot-password` with isolated request status.
 */
export function useForgotPassword(): UseForgotPasswordResult {
  const { forgotPassword: contextForgotPassword, clearError } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<AuthError | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const forgotPassword = useCallback(
    async (
      payload: ForgotPasswordPayload,
    ): Promise<ForgotPasswordResponse> => {
      setIsLoading(true);
      setError(null);
      setMessage(null);
      setIsSuccess(false);

      try {
        const response = await contextForgotPassword(payload);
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
    [contextForgotPassword],
  );

  const reset = useCallback(() => {
    setError(null);
    setMessage(null);
    setIsSuccess(false);
    clearError();
  }, [clearError]);

  return {
    forgotPassword,
    isLoading,
    error,
    message,
    isSuccess,
    reset,
  };
}

export default useForgotPassword;
