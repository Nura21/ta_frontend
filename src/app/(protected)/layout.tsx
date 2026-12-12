"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Sidebar } from "@/components/layout/Sidebar";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { OwlCompanion } from "@/components/magic/OwlCompanion";
import { DigitalBookIcon } from "@/components/brand/DigitalBookLogo";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="auth-backdrop flex min-h-screen flex-col items-center justify-center p-6 text-center">
        <div className="animate-rune-pulse flex flex-col items-center gap-3">
          <DigitalBookIcon size={54} theme="dark" />
          <p className="font-arcane text-lg font-bold tracking-[0.05em] text-white">
            Restricted Section
          </p>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FDE68A]">
            ✦ Verifying Library Seal...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="shell-parchment flex min-h-screen w-full">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <Navbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 sm:p-6">
          {children}
        </main>

        <Footer />
      </div>

      <OwlCompanion />
    </div>
  );
}
