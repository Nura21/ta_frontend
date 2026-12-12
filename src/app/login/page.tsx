"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Feather,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { AstrolabeIntro } from "@/components/magic/AstrolabeIntro";
import { useAuth } from "@/context/AuthContext";
import { ApiError, extractFieldErrors } from "@/lib/apiClient";
import { loginSchema, registerSchema, validateForm } from "@/lib/validation";

type AuthMode = "login" | "register";

const AMBIENT_STARS = [
  { top: "10%", left: "14%", size: 3, delay: "0s" },
  { top: "18%", left: "82%", size: 2.5, delay: "0.7s" },
  { top: "32%", left: "8%", size: 2, delay: "1.4s" },
  { top: "44%", left: "90%", size: 3, delay: "2.1s" },
  { top: "74%", left: "12%", size: 2.5, delay: "0.9s" },
  { top: "84%", left: "85%", size: 3, delay: "1.7s" },
  { top: "62%", left: "78%", size: 2, delay: "2.6s" },
  { top: "24%", left: "26%", size: 2, delay: "1.1s" },
];

export default function LoginPage() {
  const router = useRouter();
  const { login, register, isAuthenticated, isLoading } = useAuth();

  const [mode, setMode] = useState<AuthMode>("login");
  const [introActive, setIntroActive] = useState<boolean>(true);
  const [introKey, setIntroKey] = useState<number>(0);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [isAuthenticated, isLoading, router]);

  const handleIntroComplete = useCallback(() => {
    setIntroActive(false);
  }, []);

  const handleReplayIntro = () => {
    setIntroKey((k) => k + 1);
    setIntroActive(true);
  };

  const handleToggleMode = () => {
    setMode((prev) => (prev === "login" ? "register" : "login"));
    setFormError(null);
    setFieldErrors({});
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (mode === "login") {
      const validation = validateForm(loginSchema, { email, password });
      if (!validation.success) {
        setFieldErrors(validation.errors);
        return;
      }

      setSubmitting(true);
      try {
        await login(validation.data);
        router.replace("/dashboard");
      } catch (error) {
        if (error instanceof ApiError) {
          setFormError(error.message);
          setFieldErrors(extractFieldErrors(error));
        } else {
          setFormError("An unexpected enchantment error occurred.");
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const validation = validateForm(registerSchema, {
      name,
      email,
      password,
      password_confirmation: passwordConfirmation,
    });
    if (!validation.success) {
      setFieldErrors(validation.errors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await register(validation.data);
      if (res.data?.access_token) {
        router.replace("/dashboard");
      } else {
        setMode("login");
        setPassword("");
        setPasswordConfirmation("");
      }
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
        setFieldErrors(extractFieldErrors(error));
      } else {
        setFormError("An unexpected enchantment error occurred.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-backdrop relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10">
      {/* Subtle Starfield Motes */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        {AMBIENT_STARS.map((star, idx) => (
          <span
            key={idx}
            className="animate-star-twinkle absolute rounded-full bg-[#FDE68A]"
            style={{
              top: star.top,
              left: star.left,
              width: `${star.size}px`,
              height: `${star.size}px`,
              animationDelay: star.delay,
              boxShadow: "0 0 8px rgba(253, 230, 138, 0.8)",
            }}
          />
        ))}
      </div>

      <div className="relative z-10 flex w-full max-w-[440px] flex-col items-center">
        {/* Stage 1 Intro -> Fixed Digital Book Header */}
        <div
          className={`transition-all duration-700 ease-out ${
            introActive ? "my-12" : "mb-6"
          }`}
        >
          <AstrolabeIntro
            key={introKey}
            active={introActive}
            onComplete={handleIntroComplete}
            durationMs={1450}
          />
        </div>

        {/* Stage 2: Enchanted Grimoire Login / Register Card */}
        {!introActive ? (
          <section
            aria-label={mode === "login" ? "Sign in form" : "Register form"}
            className="grimoire-card animate-fade-slide-up relative w-full p-6 sm:p-7"
          >
            {/* Delicate Gold Corner Filigree */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 rounded-tl-sm border-l-2 border-t-2 border-amber-500/45"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 rounded-tr-sm border-r-2 border-t-2 border-amber-500/45"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2.5 left-2.5 h-3.5 w-3.5 rounded-bl-sm border-b-2 border-l-2 border-amber-500/45"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2.5 right-2.5 h-3.5 w-3.5 rounded-br-sm border-b-2 border-r-2 border-amber-500/45"
            />

            {/* Top Wax-Seal Bar + Icon-Only Time-Turner Replay Button */}
            <div className="mb-5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-50/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-900">
                <Sparkles className="h-3 w-3 text-amber-600" />
                <span>Ministry of Archives · Restricted Gate</span>
              </span>

              <button
                type="button"
                onClick={handleReplayIntro}
                title="Replay Astrolabe Intro (Time-Turner)"
                aria-label="Replay Astrolabe Intro"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-50/80 text-amber-800 transition-all hover:rotate-[-25deg] hover:border-amber-500/60 hover:bg-amber-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Heading */}
            <h2 className="font-arcane text-xl font-bold tracking-[0.025em] text-[#0F172A]">
              {mode === "login"
                ? "I Solemnly Swear..."
                : "Enroll in the Library"}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {mode === "login"
                ? "Present your Owl Post & whisper the secret incantation to unseal the library"
                : "Inscribe your name & craft a secret incantation to receive your library seal"}
            </p>

            {/* Backend Error Alert */}
            {formError ? (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-rose-300/70 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-[#9F1239]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{formError}</span>
              </div>
            ) : null}

            {/* Form */}
            <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
              {mode === "register" ? (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-700"
                  >
                    Wizard or Witch Name
                  </label>
                  <input
                    id="auth-name"
                    name="name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    aria-invalid={Boolean(fieldErrors.name)}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (fieldErrors.name) {
                        setFieldErrors((prev) => ({ ...prev, name: "" }));
                      }
                    }}
                    placeholder="e.g. Minerva Vance"
                    className={`grimoire-input ${
                      fieldErrors.name ? "grimoire-input-error" : ""
                    }`}
                  />
                  {fieldErrors.name ? (
                    <p className="mt-1 text-xs font-medium text-[#9F1239]">
                      {fieldErrors.name}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-700"
                >
                  Owl Post Address
                </label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  required
                  maxLength={255}
                  aria-invalid={Boolean(fieldErrors.email)}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: "" }));
                    }
                  }}
                  placeholder="librarian@greatlibrary.edu"
                  className={`grimoire-input ${
                    fieldErrors.email ? "grimoire-input-error" : ""
                  }`}
                />
                {fieldErrors.email ? (
                  <p className="mt-1 text-xs font-medium text-[#9F1239]">
                    {fieldErrors.email}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-700"
                >
                  Secret Incantation
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={mode === "register" ? 8 : 1}
                    maxLength={128}
                    aria-invalid={Boolean(fieldErrors.password)}
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({ ...prev, password: "" }));
                      }
                    }}
                    placeholder="••••••••••••"
                    className={`grimoire-input pr-10 ${
                      fieldErrors.password ? "grimoire-input-error" : ""
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "Hide incantation" : "Reveal incantation"
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-500 transition-colors hover:text-slate-800"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {fieldErrors.password ? (
                  <p className="mt-1 text-xs font-medium text-[#9F1239]">
                    {fieldErrors.password}
                  </p>
                ) : null}
              </div>

              {mode === "register" ? (
                <div>
                  <label
                    htmlFor="auth-password-confirmation"
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-700"
                  >
                    Confirm Secret Incantation
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password-confirmation"
                      name="password_confirmation"
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      minLength={8}
                      maxLength={128}
                      aria-invalid={Boolean(fieldErrors.password_confirmation)}
                      autoComplete="new-password"
                      value={passwordConfirmation}
                      onChange={(e) => {
                        setPasswordConfirmation(e.target.value);
                        if (fieldErrors.password_confirmation) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            password_confirmation: "",
                          }));
                        }
                      }}
                      placeholder="••••••••••••"
                      className={`grimoire-input pr-10 ${
                        fieldErrors.password_confirmation
                          ? "grimoire-input-error"
                          : ""
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={
                        showConfirmPassword
                          ? "Hide confirmation incantation"
                          : "Reveal confirmation incantation"
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-500 transition-colors hover:text-slate-800"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {fieldErrors.password_confirmation ? (
                    <p className="mt-1 text-xs font-medium text-[#9F1239]">
                      {fieldErrors.password_confirmation}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="btn-spell-add mt-2 h-[42px] w-full text-sm"
              >
                <Sparkles className="h-4 w-4 text-[#FDE68A]" />
                <span>
                  {submitting
                    ? mode === "login"
                      ? "Unsealing the Gates..."
                      : "Sealing the Parchment..."
                    : mode === "login"
                    ? "Cast Alohomora"
                    : "Seal the Parchment"}
                </span>
              </button>
            </form>

            {/* Mode Toggle */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-amber-900/12 pt-4 text-xs">
              <span className="text-slate-600">
                {mode === "login"
                  ? "First year at the Great Library?"
                  : "Already inscribed in the Great Library?"}
              </span>
              <button
                type="button"
                onClick={handleToggleMode}
                className="inline-flex items-center gap-1 font-semibold text-[#2563EB] transition-colors hover:text-blue-800"
              >
                <Feather className="h-3.5 w-3.5" />
                <span>
                  {mode === "login"
                    ? "Sign the Parchment"
                    : "Return to the Gate"}
                </span>
              </button>
            </div>

            {/* Footer Motto */}
            <p className="mt-4 text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-800/75">
              ✦ Draco Dormiens Nunquam Titillandus ✦
            </p>
          </section>
        ) : null}
      </div>
    </main>
  );
}
