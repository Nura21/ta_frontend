"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { DigitalBookIcon } from "@/components/brand/DigitalBookLogo";

export default function HomePage() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    router.replace(isAuthenticated ? "/dashboard" : "/login");
  }, [isAuthenticated, isLoading, router]);

  return (
    <main className="auth-backdrop flex min-h-screen flex-col items-center justify-center p-6 text-center">
      <div className="animate-rune-pulse flex flex-col items-center gap-3">
        <DigitalBookIcon size={56} theme="dark" />
        <p className="font-arcane text-lg font-bold tracking-[0.06em] text-white">
          Digital Book
        </p>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#38BDF8]">
          ✦ Opening the Great Library...
        </p>
      </div>
    </main>
  );
}
