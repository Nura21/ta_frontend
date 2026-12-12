"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";

export type OwlSizePx = 56 | 76 | 96 | 120;

export const OWL_SIZE_OPTIONS: OwlSizePx[] = [56, 76, 96, 120];

const OWL_ENABLED_KEY = "digital_book_owl_enabled";
const OWL_SIZE_KEY = "digital_book_owl_size";
const OWL_STORE_EVENT = "digital-book-owl-store";

interface OwlContextValue {
  enabled: boolean;
  sizePx: OwlSizePx;
  setEnabled: (enabled: boolean) => void;
  toggleEnabled: () => void;
  setSizePx: (size: OwlSizePx) => void;
}

const OwlContext = createContext<OwlContextValue | undefined>(undefined);

function isValidOwlSize(value: number): value is OwlSizePx {
  return value === 56 || value === 76 || value === 96 || value === 120;
}

function subscribeToOwlStore(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(OWL_STORE_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(OWL_STORE_EVENT, handler);
  };
}

function getEnabledSnapshot(): boolean {
  try {
    const saved = window.localStorage.getItem(OWL_ENABLED_KEY);
    return saved === null ? true : saved === "true";
  } catch {
    return true;
  }
}

function getSizeSnapshot(): OwlSizePx {
  try {
    const saved = window.localStorage.getItem(OWL_SIZE_KEY);
    if (saved !== null) {
      const parsed = Number(saved);
      if (isValidOwlSize(parsed)) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return 120;
}

function notifyOwlStore(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OWL_STORE_EVENT));
  }
}

export function OwlProvider({ children }: { children: React.ReactNode }) {
  const enabled = useSyncExternalStore(
    subscribeToOwlStore,
    getEnabledSnapshot,
    () => true
  );
  const sizePx = useSyncExternalStore(
    subscribeToOwlStore,
    getSizeSnapshot,
    () => 120 as OwlSizePx
  );

  const setEnabled = useCallback((next: boolean) => {
    try {
      window.localStorage.setItem(OWL_ENABLED_KEY, String(next));
      notifyOwlStore();
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleEnabled = useCallback(() => {
    const next = !getEnabledSnapshot();
    try {
      window.localStorage.setItem(OWL_ENABLED_KEY, String(next));
      notifyOwlStore();
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setSizePx = useCallback((next: OwlSizePx) => {
    try {
      window.localStorage.setItem(OWL_SIZE_KEY, String(next));
      notifyOwlStore();
    } catch {
      // Ignore storage errors
    }
  }, []);

  const value = useMemo(
    () => ({ enabled, sizePx, setEnabled, toggleEnabled, setSizePx }),
    [enabled, sizePx, setEnabled, toggleEnabled, setSizePx]
  );

  return <OwlContext.Provider value={value}>{children}</OwlContext.Provider>;
}

export function useOwl(): OwlContextValue {
  const ctx = useContext(OwlContext);
  if (!ctx) {
    throw new Error("useOwl must be used within an OwlProvider");
  }
  return ctx;
}
