import { useContext } from "react";
import {
  AuthContext,
  type AuthContextValue,
  type AuthError,
} from "../context/AuthContext";

export type {
  AuthContextValue,
  AuthError,
  AuthProviderProps,
  AuthService,
  AuthSessionStorage,
  AuthStatus,
  AuthUser,
  ForgotPasswordPayload,
  ForgotPasswordResponse,
  LoginCredentials,
  LoginResponse,
  LogoutResponse,
  RefreshTokenResponse,
  ResetPasswordPayload,
  ResetPasswordResponse,
  UserRole,
} from "../context/AuthContext";

/**
 * Normalizes unknown thrown values (Axios responses, Error instances, strings)
 * into a consistent `AuthError` shape for auth hooks.
 */
export function toAuthError(err: unknown): AuthError {
  if (typeof err === "string" && err.trim().length > 0) {
    return { message: err };
  }

  if (typeof err === "object" && err !== null) {
    const record = err as {
      message?: unknown;
      code?: unknown;
      status?: unknown;
      response?: {
        status?: unknown;
        data?: {
          message?: unknown;
          code?: unknown;
        };
      };
    };

    const responseMessage = record.response?.data?.message;
    const responseCode = record.response?.data?.code;
    const responseStatus = record.response?.status;

    const message =
      typeof responseMessage === "string" && responseMessage.trim().length > 0
        ? responseMessage
        : typeof record.message === "string" && record.message.trim().length > 0
          ? record.message
          : "An unexpected authentication error occurred.";

    const code =
      typeof responseCode === "string"
        ? responseCode
        : typeof record.code === "string"
          ? record.code
          : undefined;

    const status =
      typeof responseStatus === "number"
        ? responseStatus
        : typeof record.status === "number"
          ? record.status
          : undefined;

    return {
      message,
      ...(code !== undefined ? { code } : {}),
      ...(status !== undefined ? { status } : {}),
    };
  }

  return { message: "An unexpected authentication error occurred." };
}

/**
 * Returns the current authentication context value.
 * Throws if called outside of an `AuthProvider`.
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}

export default useAuth;
