"use client";

import React from "react";
import { ToastProvider } from "@/context/ToastContext";
import { OwlProvider } from "@/context/OwlContext";
import { AuthProvider } from "@/context/AuthContext";
import { WandCursorTrail } from "@/components/magic/WandCursorTrail";
import { GoldenSnitchCompanion } from "@/components/magic/GoldenSnitchCompanion";
import { ToastContainer } from "@/components/ui/ToastContainer";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <OwlProvider>
        <AuthProvider>
          <WandCursorTrail />
          <GoldenSnitchCompanion />
          <ToastContainer />
          {children}
        </AuthProvider>
      </OwlProvider>
    </ToastProvider>
  );
}
