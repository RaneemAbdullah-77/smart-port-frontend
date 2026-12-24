
import apiClient from "../../../services/api/apiClient";

import type {
  AuthService,
  LoginResponse,
  ForgotPasswordPayload,
  ForgotPasswordResponse,
  ResetPasswordPayload,
  ResetPasswordResponse,
  RefreshTokenResponse,
  LogoutResponse,
  LoginCredentials,
} from "../context/AuthContext";

const AUTH_ENDPOINTS = {
  LOGIN: "/api/auth/login/web",
  FORGOT_PASSWORD: "/api/auth/forgot-password",
  RESET_PASSWORD: "/api/auth/password",
  REFRESH: "/api/auth/refresh",
  LOGOUT: "/api/auth/logout",
} as const;

const authService: AuthService = {
  // Login
  login: async (
    credentials: Required<LoginCredentials>,
  ): Promise<LoginResponse> => {
    const { data } = await apiClient.post<LoginResponse>(
      AUTH_ENDPOINTS.LOGIN,
      credentials,
    );

    return data;
  },

  // Forgot Password
  forgotPassword: async (
    payload: ForgotPasswordPayload,
  ): Promise<ForgotPasswordResponse> => {
    const { data } = await apiClient.post<ForgotPasswordResponse>(
      AUTH_ENDPOINTS.FORGOT_PASSWORD,
      payload,
    );

    return data;
  },

  // Reset Password
  resetPassword: async (
    payload: ResetPasswordPayload,
  ): Promise<ResetPasswordResponse> => {
    const { data } = await apiClient.post<ResetPasswordResponse>(
      AUTH_ENDPOINTS.RESET_PASSWORD,
      payload,
    );

    return data;
  },

  // Refresh Access Token
  refreshAccessToken: async (): Promise<RefreshTokenResponse> => {
    const { data } = await apiClient.post<RefreshTokenResponse>(
      AUTH_ENDPOINTS.REFRESH,
    );

    return data;
  },

  // Logout
  logout: async (
    accessToken?: string | null,
  ): Promise<LogoutResponse> => {
    const { data } = await apiClient.post<LogoutResponse>(
      AUTH_ENDPOINTS.LOGOUT,
      undefined,
      accessToken
        ? {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          }
        : undefined,
    );

    return data;
  },
};

export default authService;
