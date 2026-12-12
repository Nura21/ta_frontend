"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Sidebar } from "@/components/layout/Sidebar";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { DigitalBookIcon } from "@/components/brand/DigitalBookLogo";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close mobile drawer on Escape
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="auth-backdrop flex min-h-screen flex-col items-center justify-center p-6 text-center">
        <div className="animate-rune-pulse flex flex-col items-center gap-3">
          <div className="flex items-center justify-center rounded-2xl bg-[#090F1E]/70 p-1.5 ring-1 ring-amber-300/25 shadow-[0_0_24px_rgba(37,99,235,0.35)]">
            <DigitalBookIcon size={64} theme="dark" />
          </div>
          <p className="font-arcane text-lg font-bold tracking-[0.05em] text-white">
            Digital Book
          </p>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FDE68A]">
            ✦ Verifying Library Seal...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="shell-parchment flex min-h-screen w-full overflow-x-clip">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <Navbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 p-3.5 sm:space-y-6 sm:p-6">
          {children}
        </main>

        <Footer />
      </div>
    </div>
  );
}
