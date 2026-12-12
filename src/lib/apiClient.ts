import type { ApiErrorResponse } from "@/types/api";

export const TOKEN_STORAGE_KEY = "digital_book_jwt_token";
const BACKEND_MODE_KEY = "digital_book_backend_mode";
const LOCAL_SQLITE_API_BASE = "/api";

export type BackendMode = "laravel" | "sqlite";
export type UnauthorizedHandler = (message: string) => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;
let runtimeBackendMode: BackendMode = "laravel";
let healthProbeCompleted = false;
let healthProbePromise: Promise<BackendMode> | null = null;

export function registerUnauthorizedHandler(
  handler: UnauthorizedHandler | null
): void {
  unauthorizedHandler = handler;
}

function isLocalhostUrl(url: string): boolean {
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(url);
}

function isBrowserOnRemoteHost(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return Boolean(host) && host !== "localhost" && host !== "127.0.0.1";
}

function getConfiguredApiBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (raw) {
    return raw.replace(/\/+$/, "");
  }
  return "http://127.0.0.1:8000/api";
}

function readStoredBackendMode(): BackendMode {
  if (typeof window === "undefined") return runtimeBackendMode;
  try {
    const saved = window.sessionStorage.getItem(BACKEND_MODE_KEY);
    if (saved === "sqlite") return "sqlite";
  } catch {
    // Ignore storage access errors
  }
  return runtimeBackendMode;
}

function setBackendMode(mode: BackendMode): void {
  runtimeBackendMode = mode;
  if (typeof window === "undefined") return;
  try {
    if (mode === "sqlite") {
      window.sessionStorage.setItem(BACKEND_MODE_KEY, "sqlite");
    } else {
      window.sessionStorage.removeItem(BACKEND_MODE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function resetBackendMode(): void {
  healthProbeCompleted = false;
  healthProbePromise = null;
  setBackendMode("laravel");
}

export async function ensureBackendDetected(): Promise<BackendMode> {
  // Skip live /api/health-check probe during Jest unit tests
  if (typeof window === "undefined" || process.env.NODE_ENV === "test") {
    return getBackendMode();
  }

  if (healthProbeCompleted) {
    return getBackendMode();
  }

  const configured = getConfiguredApiBaseUrl();
  if (isBrowserOnRemoteHost() && isLocalhostUrl(configured)) {
    healthProbeCompleted = true;
    setBackendMode("sqlite");
    return "sqlite";
  }

  if (!healthProbePromise) {
    healthProbePromise = (async () => {
      try {
        const res = await fetch("/up", {
          method: "GET",
          cache: "no-store",
        });
        if (res.ok) {
          const data = (await res.json()) as { mode?: BackendMode };
          const detected: BackendMode =
            data.mode === "laravel" ? "laravel" : "sqlite";
          setBackendMode(detected);
          healthProbeCompleted = true;
          return detected;
        }
      } catch {
        // Ignore probe errors and fall back to runtime request check
      }
      healthProbeCompleted = true;
      return getBackendMode();
    })();
  }

  return healthProbePromise;
}

export function getBackendMode(): BackendMode {
  if (readStoredBackendMode() === "sqlite") {
    return "sqlite";
  }
  const configured = getConfiguredApiBaseUrl();
  if (isBrowserOnRemoteHost() && isLocalhostUrl(configured)) {
    return "sqlite";
  }
  return "laravel";
}

export function getApiBaseUrl(): string {
  if (getBackendMode() === "sqlite") {
    return LOCAL_SQLITE_API_BASE;
  }
  return getConfiguredApiBaseUrl();
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}

export function clearStoredToken(): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage failures
  }
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly errors: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    code = "API_ERROR",
    errors: Record<string, string[]> = {}
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.errors = errors;
  }

  public getFieldError(field: string): string | undefined {
    return this.errors[field]?.[0];
  }
}

export function extractFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError)) {
    return {};
  }
  const flat: Record<string, string> = {};
  for (const [key, messages] of Object.entries(error.errors)) {
    if (Array.isArray(messages) && messages.length > 0) {
      flat[key] = messages[0];
    }
  }
  return flat;
}

export function buildQueryString(
  params?: Record<string, string | number | boolean | null | undefined>
): string {
  if (!params) return "";
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      searchParams.set(key, String(value));
    }
  }
  const qs = searchParams.toString();
  return qs ? `?${qs}` : "";
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  skipAuth?: boolean;
  skipAuthRedirect?: boolean;
  disableSqliteFallback?: boolean;
}

export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const {
    body,
    skipAuth = false,
    skipAuthRedirect = false,
    disableSqliteFallback = false,
    headers: customHeaders,
    ...rest
  } = options;

  const normalizedEndpoint = endpoint.startsWith("/")
    ? endpoint
    : `/${endpoint}`;

  if (!disableSqliteFallback) {
    await ensureBackendDetected();
  }

  const primaryBase = getApiBaseUrl();
  const primaryUrl = `${primaryBase}${normalizedEndpoint}`;

  const headers = new Headers(customHeaders);
  headers.set("Accept", "application/json");
  headers.set("Content-Type", "application/json");

  if (!skipAuth) {
    const token = getStoredToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const requestInit: RequestInit = {
    ...rest,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  };

  let response: Response;
  try {
    response = await fetch(primaryUrl, requestInit);
  } catch {
    // Auto-fallback to built-in Next.js SQLite API when primary Laravel API is unreachable
    const canFallback =
      !disableSqliteFallback && primaryBase !== LOCAL_SQLITE_API_BASE;

    if (!canFallback) {
      throw new ApiError(
        "Unable to reach the Great Library backend. Check NEXT_PUBLIC_API_BASE_URL or built-in SQLite API.",
        0,
        "NETWORK_ERROR"
      );
    }

    try {
      const fallbackUrl = `${LOCAL_SQLITE_API_BASE}${normalizedEndpoint}`;
      response = await fetch(fallbackUrl, requestInit);
      setBackendMode("sqlite");
    } catch {
      throw new ApiError(
        "Unable to reach the Great Library backend. Check NEXT_PUBLIC_API_BASE_URL and ensure the API server is running.",
        0,
        "NETWORK_ERROR"
      );
    }
  }

  let payload: unknown = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  } else {
    try {
      const text = await response.text();
      payload = text ? JSON.parse(text) : null;
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const errBody = (payload || {}) as Partial<ApiErrorResponse>;
    const message =
      errBody.message ||
      response.statusText ||
      `Request failed with status ${response.status}`;
    const code = errBody.code || `HTTP_${response.status}`;
    const errors =
      errBody.errors && typeof errBody.errors === "object"
        ? errBody.errors
        : {};

    if (response.status === 401 && !skipAuthRedirect) {
      clearStoredToken();
      if (unauthorizedHandler) {
        unauthorizedHandler(message);
      }
    }

    throw new ApiError(message, response.status, code, errors);
  }

  return payload as T;
}

export function apiGet<T>(
  endpoint: string,
  params?: Record<string, string | number | boolean | null | undefined>,
  options?: ApiRequestOptions
): Promise<T> {
  return apiRequest<T>(`${endpoint}${buildQueryString(params)}`, {
    ...options,
    method: "GET",
  });
}

export function apiPost<T>(
  endpoint: string,
  body?: unknown,
  options?: ApiRequestOptions
): Promise<T> {
  return apiRequest<T>(endpoint, {
    ...options,
    method: "POST",
    body,
  });
}

export function apiPut<T>(
  endpoint: string,
  body?: unknown,
  options?: ApiRequestOptions
): Promise<T> {
  return apiRequest<T>(endpoint, {
    ...options,
    method: "PUT",
    body,
  });
}

export function apiDelete<T>(
  endpoint: string,
  options?: ApiRequestOptions
): Promise<T> {
  return apiRequest<T>(endpoint, {
    ...options,
    method: "DELETE",
  });
}
