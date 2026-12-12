"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  apiGet,
  apiPost,
  clearStoredToken,
  ensureBackendDetected,
  getStoredToken,
  registerUnauthorizedHandler,
  setStoredToken,
} from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/lib/apiEndpoints";
import { useToast } from "@/context/ToastContext";
import type {
  ApiResponse,
  AuthResponseData,
  Author,
  Book,
  CatalogCounts,
  LoginPayload,
  PaginatedResponse,
  Publisher,
  RegisterPayload,
  User,
} from "@/types/api";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  apiOnline: boolean;
  catalogCounts: CatalogCounts;
  login: (payload: LoginPayload) => Promise<ApiResponse<AuthResponseData>>;
  register: (
    payload: RegisterPayload
  ) => Promise<ApiResponse<AuthResponseData>>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<User | null>;
  refreshCatalogCounts: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [apiOnline, setApiOnline] = useState<boolean>(true);
  const [catalogCounts, setCatalogCounts] = useState<CatalogCounts>({
    books: 0,
    authors: 0,
    publishers: 0,
  });

  const router = useRouter();
  const pathname = usePathname();
  const { showToast } = useToast();
  const unauthorizedTriggeredRef = useRef(false);

  const refreshCatalogCounts = useCallback(async () => {
    const activeToken = getStoredToken();
    if (!activeToken) return;
    try {
      const [booksRes, authorsRes, publishersRes] = await Promise.all([
        apiGet<PaginatedResponse<Book>>(API_ENDPOINTS.api_books, {
          per_page: 1,
        }),
        apiGet<PaginatedResponse<Author>>(API_ENDPOINTS.api_authors, {
          per_page: 1,
        }),
        apiGet<PaginatedResponse<Publisher>>(API_ENDPOINTS.api_publishers, {
          per_page: 1,
        }),
      ]);
      setCatalogCounts({
        books: booksRes.meta?.total ?? booksRes.data?.length ?? 0,
        authors: authorsRes.meta?.total ?? authorsRes.data?.length ?? 0,
        publishers: publishersRes.meta?.total ?? publishersRes.data?.length ?? 0,
      });
      setApiOnline(true);
    } catch {
      // Errors handled individually by page views / 401 handler
    }
  }, []);

  const refreshMe = useCallback(async (): Promise<User | null> => {
    const activeToken = getStoredToken();
    if (!activeToken) {
      setUser(null);
      setToken(null);
      return null;
    }

    try {
      const res = await apiGet<ApiResponse<User>>(
        API_ENDPOINTS.api_me,
        undefined,
        {
          skipAuthRedirect: true,
        }
      );
      setUser(res.data);
      setToken(activeToken);
      setApiOnline(true);
      return res.data;
    } catch {
      clearStoredToken();
      setUser(null);
      setToken(null);
      return null;
    }
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler((message: string) => {
      if (unauthorizedTriggeredRef.current) return;
      unauthorizedTriggeredRef.current = true;
      setUser(null);
      setToken(null);
      showToast(message, "error", 3600);
      if (pathname !== "/login") {
        router.replace("/login");
      }
      window.setTimeout(() => {
        unauthorizedTriggeredRef.current = false;
      }, 1000);
    });

    return () => {
      registerUnauthorizedHandler(null);
    };
  }, [pathname, router, showToast]);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      await ensureBackendDetected();
      const stored = getStoredToken();
      if (!stored) {
        if (active) {
          setIsLoading(false);
        }
        return;
      }
      setToken(stored);
      const profile = await refreshMe();
      if (active) {
        setIsLoading(false);
        if (profile) {
          void refreshCatalogCounts();
        }
      }
    }
    void bootstrap();
    return () => {
      active = false;
    };
  }, [refreshMe, refreshCatalogCounts]);

  const login = useCallback(
    async (payload: LoginPayload): Promise<ApiResponse<AuthResponseData>> => {
      const res = await apiPost<ApiResponse<AuthResponseData>>(
        API_ENDPOINTS.api_login,
        payload,
        { skipAuth: true, skipAuthRedirect: true }
      );
      if (res.data?.access_token) {
        setStoredToken(res.data.access_token);
        setToken(res.data.access_token);
      }
      if (res.data?.user) {
        setUser(res.data.user);
      } else {
        await refreshMe();
      }
      setApiOnline(true);
      if (res.message) {
        showToast(res.message, "success");
      }
      void refreshCatalogCounts();
      return res;
    },
    [refreshMe, refreshCatalogCounts, showToast]
  );

  const register = useCallback(
    async (
      payload: RegisterPayload
    ): Promise<ApiResponse<AuthResponseData>> => {
      const res = await apiPost<ApiResponse<AuthResponseData>>(
        API_ENDPOINTS.api_register,
        payload,
        { skipAuth: true, skipAuthRedirect: true }
      );
      if (res.data?.access_token) {
        setStoredToken(res.data.access_token);
        setToken(res.data.access_token);
      }
      if (res.data?.user) {
        setUser(res.data.user);
      } else if (res.data?.access_token) {
        await refreshMe();
      }
      setApiOnline(true);
      if (res.message) {
        showToast(res.message, "success");
      }
      if (res.data?.access_token) {
        void refreshCatalogCounts();
      }
      return res;
    },
    [refreshMe, refreshCatalogCounts, showToast]
  );

  const logout = useCallback(async () => {
    let backendMessage = "Mischief Managed — session sealed.";
    try {
      const res = await apiPost<ApiResponse<null>>(
        API_ENDPOINTS.api_logout,
        undefined,
        {
          skipAuthRedirect: true,
        }
      );
      if (res?.message) {
        backendMessage = res.message;
      }
    } catch {
      // Clear local session even if backend token already expired
    } finally {
      clearStoredToken();
      setUser(null);
      setToken(null);
      setCatalogCounts({ books: 0, authors: 0, publishers: 0 });
      showToast(backendMessage, "info");
      router.replace("/login");
    }
  }, [router, showToast]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isLoading,
      isAuthenticated: Boolean(token && user),
      apiOnline,
      catalogCounts,
      login,
      register,
      logout,
      refreshMe,
      refreshCatalogCounts,
    }),
    [
      user,
      token,
      isLoading,
      apiOnline,
      catalogCounts,
      login,
      register,
      logout,
      refreshMe,
      refreshCatalogCounts,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
