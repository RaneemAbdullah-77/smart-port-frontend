import axios from "axios";

// Get the API Base URL from environment variables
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

// Store the access token in memory
let accessToken: string | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

// Create Axios instance
const apiClient = axios.create({
  baseURL: resolveApiBaseUrl(),
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request Interceptor
apiClient.interceptors.request.use(
  (config) => {
    if (accessToken) {
      config.headers.set("Authorization", `Bearer ${accessToken}`);
    }

    return config;
  },
  (error: unknown) => Promise.reject(error),
);

// Response Interceptor
apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(error),
);

export default apiClient;