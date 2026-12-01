import axios from "axios";
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type UserRole = string;

export type AuthStatus = "initializing" | "authenticated" | "unauthenticated";

export interface AuthUser {
  userId: string;
  firstName: string;
  lastName: string;
  email?: string;
  role?: UserRole;
  roles?: UserRole[];
  permissions?: string[];
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  accessToken?: string;
  accessTokenExpiresAt?: string;
  userId?: string;
  firstName?: string;
  lastName?: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ForgotPasswordResponse {
  message: string;
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
}

export interface ResetPasswordResponse {
  success: boolean;
  message: string;
}

export interface RefreshTokenResponse {
  accessToken: string;
  accessTokenExpiresAt?: string;
}

export interface LogoutResponse {
  message: string;
}

export interface AuthError {
  message: string;
  code?: string;
  status?: number;
}

export interface AuthService {
  login: (credentials: Required<LoginCredentials>) => Promise<LoginResponse>;
  forgotPassword: (
    payload: ForgotPasswordPayload,
  ) => Promise<ForgotPasswordResponse>;
  resetPassword: (
    payload: ResetPasswordPayload,
  ) => Promise<ResetPasswordResponse>;
  refreshAccessToken: () => Promise<RefreshTokenResponse>;
  logout: (accessToken?: string | null) => Promise<LogoutResponse | void>;
}

export interface AuthSessionStorage {
  getUser: () => AuthUser | null;
  setUser: (user: AuthUser, rememberMe?: boolean) => void;
  clear: () => void;
}

export interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  accessTokenExpiresAt: string | null;
  status: AuthStatus;
  isAuthenticated: boolean;
  isInitializing: boolean;
  isLoading: boolean;
  error: AuthError | null;
  login: (credentials: LoginCredentials) => Promise<LoginResponse>;
  logout: () => Promise<LogoutResponse | void>;
  refreshAccessToken: () => Promise<string | null>;
  forgotPassword: (
    payload: ForgotPasswordPayload,
  ) => Promise<ForgotPasswordResponse>;
  resetPassword: (
    payload: ResetPasswordPayload,
  ) => Promise<ResetPasswordResponse>;
  getAuthHeader: () => { Authorization: string } | Record<string, never>;
  setUser: (user: AuthUser | null) => void;
  clearError: () => void;
  hasRole: (role: UserRole | UserRole[]) => boolean;
  hasPermission: (permission: string) => boolean;
}

export interface AuthProviderProps {
  children: ReactNode;
  service?: AuthService;
  storage?: AuthSessionStorage | null;
  skipInitialRefresh?: boolean;
}

const AUTH_ENDPOINTS = {
  LOGIN: "/api/auth/login/web",
  FORGOT_PASSWORD: "/api/auth/forgot-password",
  RESET_PASSWORD: "/api/auth/password",
  REFRESH: "/api/auth/refresh",
  LOGOUT: "/api/auth/logout",
} as const;

const AUTH_USER_STORAGE_KEY = "smart_port_auth_user";
const AUTH_LOGOUT_EVENT_KEY = "smart_port_auth_logout_at";

function resolveApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (typeof configured === "string" && configured.trim().length > 0) {
    return configured
      .trim()
      .replace(/\/+$/, "")
      .replace(/\/api$/i, "");
  }

  return "http://localhost:5000";
}

const defaultHttpClient = axios.create({
  baseURL: resolveApiBaseUrl(),
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

const defaultAuthService: AuthService = {
  login: async (credentials) => {
    const { data } = await defaultHttpClient.post<LoginResponse>(
      AUTH_ENDPOINTS.LOGIN,
      credentials,
    );
    return data;
  },
  forgotPassword: async (payload) => {
    const { data } = await defaultHttpClient.post<ForgotPasswordResponse>(
      AUTH_ENDPOINTS.FORGOT_PASSWORD,
      payload,
    );
    return data;
  },
  resetPassword: async (payload) => {
    const { data } = await defaultHttpClient.post<ResetPasswordResponse>(
      AUTH_ENDPOINTS.RESET_PASSWORD,
      payload,
    );
    return data;
  },
  refreshAccessToken: async () => {
    const { data } = await defaultHttpClient.post<RefreshTokenResponse>(
      AUTH_ENDPOINTS.REFRESH,
    );
    return data;
  },
  logout: async (accessToken) => {
    const { data } = await defaultHttpClient.post<LogoutResponse>(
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

function parseStoredUser(raw: string | null): AuthUser | null {
  if (!raw) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === "object" && parsed !== null) {
      const candidate = parsed as Partial<AuthUser>;
      if (
        typeof candidate.userId === "string" &&
        typeof candidate.firstName === "string" &&
        typeof candidate.lastName === "string"
      ) {
        return candidate as AuthUser;
      }
    }
  } catch {
    // Ignore malformed JSON in browser storage.
  }

  return null;
}

const browserProfileStorage: AuthSessionStorage = {
  getUser: () => {
    if (typeof window === "undefined") {
      return null;
    }

    try {
      const fromLocal = parseStoredUser(
        window.localStorage.getItem(AUTH_USER_STORAGE_KEY),
      );
      if (fromLocal) {
        return fromLocal;
      }

      return parseStoredUser(
        window.sessionStorage.getItem(AUTH_USER_STORAGE_KEY),
      );
    } catch {
      return null;
    }
  },
  setUser: (user, rememberMe = false) => {
    if (typeof window === "undefined") {
      return;
    }

    try {
      const sanitizedProfile: AuthUser = {
        userId: user.userId,
        firstName: user.firstName,
        lastName: user.lastName,
        ...(user.email !== undefined ? { email: user.email } : {}),
        ...(user.role !== undefined ? { role: user.role } : {}),
        ...(user.roles !== undefined ? { roles: user.roles } : {}),
        ...(user.permissions !== undefined
          ? { permissions: user.permissions }
          : {}),
      };
      const serialized = JSON.stringify(sanitizedProfile);

      if (rememberMe) {
        window.sessionStorage.removeItem(AUTH_USER_STORAGE_KEY);
        window.localStorage.setItem(AUTH_USER_STORAGE_KEY, serialized);
      } else {
        window.localStorage.removeItem(AUTH_USER_STORAGE_KEY);
        window.sessionStorage.setItem(AUTH_USER_STORAGE_KEY, serialized);
      }
    } catch {
      // Ignore storage quota or privacy-mode errors.
    }
  },
  clear: () => {
    if (typeof window === "undefined") {
      return;
    }

    try {
      window.localStorage.removeItem(AUTH_USER_STORAGE_KEY);
      window.sessionStorage.removeItem(AUTH_USER_STORAGE_KEY);
    } catch {
      // Ignore storage access errors.
    }
  },
};

function normalizeAuthError(err: unknown): AuthError {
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

// oxlint-disable-next-line react/only-export-components
export const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Provides Smart Port authentication state and actions aligned with the
 * HttpOnly refresh-cookie + in-memory Bearer access-token model.
 */
export function AuthProvider({
  children,
  service = defaultAuthService,
  storage = browserProfileStorage,
  skipInitialRefresh = false,
}: AuthProviderProps) {
  const [user, setUserState] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [accessTokenExpiresAt, setAccessTokenExpiresAt] = useState<
    string | null
  >(null);
  const [status, setStatus] = useState<AuthStatus>(
    skipInitialRefresh ? "unauthenticated" : "initializing",
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<AuthError | null>(null);

  const inFlightRefreshRef = useRef<Promise<RefreshTokenResponse> | null>(null);

  const fetchRefreshDeduplicated = useCallback(() => {
    if (!inFlightRefreshRef.current) {
      inFlightRefreshRef.current = service.refreshAccessToken().finally(() => {
        inFlightRefreshRef.current = null;
      });
    }

    return inFlightRefreshRef.current;
  }, [service]);

  useEffect(() => {
    if (skipInitialRefresh) {
      return;
    }

    let isActive = true;

    async function bootstrapSession() {
      try {
        const refreshed = await fetchRefreshDeduplicated();
        if (!isActive) {
          return;
        }

        if (
          typeof refreshed.accessToken === "string" &&
          refreshed.accessToken.length > 0
        ) {
          const restoredUser = storage?.getUser() ?? null;
          setAccessToken(refreshed.accessToken);
          setAccessTokenExpiresAt(refreshed.accessTokenExpiresAt ?? null);
          setUserState(restoredUser);
          setStatus("authenticated");
          return;
        }
      } catch {
        if (!isActive) {
          return;
        }
      }

      storage?.clear();
      setAccessToken(null);
      setAccessTokenExpiresAt(null);
      setUserState(null);
      setStatus("unauthenticated");
    }

    void bootstrapSession();

    return () => {
      isActive = false;
    };
  }, [fetchRefreshDeduplicated, skipInitialRefresh, storage]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const handleStorageChange = (event: StorageEvent) => {
      if (
        event.key === AUTH_LOGOUT_EVENT_KEY ||
        (event.key === AUTH_USER_STORAGE_KEY && event.newValue === null)
      ) {
        setAccessToken(null);
        setAccessTokenExpiresAt(null);
        setUserState(null);
        setStatus("unauthenticated");
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  const login = useCallback(
    async (credentials: LoginCredentials): Promise<LoginResponse> => {
      setIsLoading(true);
      setError(null);

      try {
        const rememberMe = credentials.rememberMe ?? false;
        const response = await service.login({
          email: credentials.email,
          password: credentials.password,
          rememberMe,
        });

        if (
          !response.success ||
          !response.accessToken ||
          !response.userId
        ) {
          const failureMessage = response.message || "Login failed.";
          setError({ message: failureMessage });
          throw new Error(failureMessage);
        }

        const nextUser: AuthUser = {
          userId: response.userId,
          firstName: response.firstName ?? "",
          lastName: response.lastName ?? "",
          email: credentials.email,
        };

        storage?.setUser(nextUser, rememberMe);
        setAccessToken(response.accessToken);
        setAccessTokenExpiresAt(response.accessTokenExpiresAt ?? null);
        setUserState(nextUser);
        setStatus("authenticated");

        return response;
      } catch (err) {
        setError(normalizeAuthError(err));
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [service, storage],
  );

  const logout = useCallback(async (): Promise<LogoutResponse | void> => {
    setIsLoading(true);
    setError(null);

    try {
      return await service.logout(accessToken);
    } catch (err) {
      setError(normalizeAuthError(err));
      return undefined;
    } finally {
      storage?.clear();
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(AUTH_LOGOUT_EVENT_KEY, String(Date.now()));
        } catch {
          // Ignore storage access errors.
        }
      }
      setAccessToken(null);
      setAccessTokenExpiresAt(null);
      setUserState(null);
      setStatus("unauthenticated");
      setIsLoading(false);
    }
  }, [accessToken, service, storage]);

  const refreshAccessToken = useCallback(async (): Promise<string | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const refreshed = await fetchRefreshDeduplicated();

      if (
        typeof refreshed.accessToken === "string" &&
        refreshed.accessToken.length > 0
      ) {
        setAccessToken(refreshed.accessToken);
        if (refreshed.accessTokenExpiresAt !== undefined) {
          setAccessTokenExpiresAt(refreshed.accessTokenExpiresAt);
        }
        setUserState((prev) => prev ?? storage?.getUser() ?? null);
        setStatus("authenticated");
        return refreshed.accessToken;
      }

      storage?.clear();
      setAccessToken(null);
      setAccessTokenExpiresAt(null);
      setUserState(null);
      setStatus("unauthenticated");
      return null;
    } catch (err) {
      storage?.clear();
      setAccessToken(null);
      setAccessTokenExpiresAt(null);
      setUserState(null);
      setStatus("unauthenticated");
      setError(normalizeAuthError(err));
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [fetchRefreshDeduplicated, storage]);

  const forgotPassword = useCallback(
    async (
      payload: ForgotPasswordPayload,
    ): Promise<ForgotPasswordResponse> => {
      setIsLoading(true);
      setError(null);

      try {
        return await service.forgotPassword(payload);
      } catch (err) {
        setError(normalizeAuthError(err));
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [service],
  );

  const resetPassword = useCallback(
    async (payload: ResetPasswordPayload): Promise<ResetPasswordResponse> => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await service.resetPassword(payload);
        if (!response.success) {
          const failureMessage = response.message || "Password reset failed.";
          setError({ message: failureMessage });
          throw new Error(failureMessage);
        }
        return response;
      } catch (err) {
        setError(normalizeAuthError(err));
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [service],
  );

  const getAuthHeader = useCallback(():
    | { Authorization: string }
    | Record<string, never> => {
    return accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
  }, [accessToken]);

  const setUser = useCallback((nextUser: AuthUser | null) => {
    setUserState(nextUser);
    if (!nextUser) {
      setStatus("unauthenticated");
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const hasRole = useCallback(
    (role: UserRole | UserRole[]): boolean => {
      if (!user) {
        return false;
      }

      const userRoles = new Set<UserRole>([
        ...(user.role ? [user.role] : []),
        ...(user.roles ?? []),
      ]);

      return Array.isArray(role)
        ? role.some((requiredRole) => userRoles.has(requiredRole))
        : userRoles.has(role);
    },
    [user],
  );

  const hasPermission = useCallback(
    (permission: string): boolean => {
      return Boolean(user?.permissions?.includes(permission));
    },
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      accessToken,
      accessTokenExpiresAt,
      status,
      isAuthenticated: status === "authenticated" && accessToken !== null,
      isInitializing: status === "initializing",
      isLoading,
      error,
      login,
      logout,
      refreshAccessToken,
      forgotPassword,
      resetPassword,
      getAuthHeader,
      setUser,
      clearError,
      hasRole,
      hasPermission,
    }),
    [
      user,
      accessToken,
      accessTokenExpiresAt,
      status,
      isLoading,
      error,
      login,
      logout,
      refreshAccessToken,
      forgotPassword,
      resetPassword,
      getAuthHeader,
      setUser,
      clearError,
      hasRole,
      hasPermission,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
