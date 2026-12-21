"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { OxyainLogo } from "@/components/brand/OxyainLogo";
import { SFPersonIcon } from "@/components/icons/SFSymbols";

function MailIcon({ className = "w-[18px] h-[18px]" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="M3 7.5l9 6 9-6" />
    </svg>
  );
}

function LockIcon({ className = "w-[18px] h-[18px]" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="5" y="11" width="14" height="10" rx="2.5" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

function EyeIcon({
  off = false,
  className = "w-[18px] h-[18px]",
}: {
  off?: boolean;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M2.5 12S6.5 5 12 5s9.5 7 9.5 7-4 7-9.5 7S2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.8" />
      {off && <path d="M4 4l16 16" />}
    </svg>
  );
}

export function AuthView({
  initialMode = "signin",
}: {
  initialMode?: "signin" | "signup";
}) {
  const router = useRouter();
  const { login, register } = useOxyain();

  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isSignUp = mode === "signup";

  const switchMode = (next: "signin" | "signup") => {
    setMode(next);
    setErrorMsg(null);
    router.replace(`/auth?mode=${next}`, { scroll: false });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes("@")) {
      setErrorMsg("Enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);

    const derivedName =
      fullName.trim() || email.split("@")[0] || "Oxyain Scholar";

    try {
      if (isSignUp) {
        await register(derivedName, email.trim(), password);
        router.push("/verify-email");
      } else {
        await login(email.trim(), password);
        router.push("/dashboard");
      }
    } catch (err) {
      if (err instanceof ApiError) {
        const firstFieldError = err.errors
          ? Object.values(err.errors)[0]?.[0]
          : undefined;
        setErrorMsg(firstFieldError || err.message);
      } else {
        setErrorMsg(
          "Unable to reach the Oxyain server. Check your connection and try again."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#020A0D] text-white flex flex-col">
      {/* Moody Teal Atmospheric Background & Overhead Light Rays */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_50%_0%,rgba(26,112,118,0.42),transparent_65%),radial-gradient(ellipse_50%_45%_at_20%_70%,rgba(14,72,78,0.3),transparent_70%),radial-gradient(ellipse_55%_45%_at_80%_75%,rgba(16,84,88,0.28),transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-[420px] w-[720px] opacity-30 blur-3xl bg-[conic-gradient(from_180deg_at_50%_0%,transparent_0deg,rgba(190,245,248,0.55)_24deg,transparent_48deg,rgba(130,225,230,0.45)_68deg,transparent_96deg)]"
      />

      {/* Top Bar: Oxyain Logo */}
      <header className="relative z-10 w-full max-w-[1280px] mx-auto ios-px-responsive pt-[max(12px,env(safe-area-inset-top))] pb-1 flex items-center justify-between shrink-0">
        <Link
          href="/"
          aria-label="Oxyain Home"
          className="ios-touch inline-flex items-center text-[17px] sm:text-[19px] font-extrabold text-white hover:opacity-90 transition-opacity"
        >
          <OxyainLogo forceDark />
        </Link>

        <Link
          href="/dashboard"
          className="text-[0.8125rem] font-medium text-white/65 hover:text-white transition-colors min-h-[40px] inline-flex items-center"
        >
          Continue as Guest
        </Link>
      </header>

      {/* Center Stage */}
      <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center ios-px-responsive py-2 sm:py-4">
        {/* Custom Gradient Headline */}
        <div className="text-center max-w-xl mb-4 sm:mb-6">
          <h1 className="font-display font-bold tracking-tight leading-[1.08] text-[clamp(1.5rem,3.6vw,2.45rem)]">
            <span className="block bg-gradient-to-b from-white via-[#D8F3F4] to-[#58AEB3] bg-clip-text text-transparent">
              Play with Focus
            </span>
            <span className="block bg-gradient-to-r from-[#22B8CF] via-[#3CD2D8] to-[#1FA3A8] bg-clip-text text-transparent">
              Master Every Mind
            </span>
          </h1>
        </div>

        {/* Auth Card + Subtle Flanking Circuit Lines */}
        <div className="relative w-full max-w-[368px] flex items-center justify-center">
          {/* Left decorative line */}
          <svg
            aria-hidden="true"
            viewBox="0 0 180 220"
            className="hidden md:block pointer-events-none absolute right-full top-1/2 -translate-y-1/2 w-[160px] lg:w-[220px] h-auto text-teal-400/28"
          >
            <path
              d="M0 110 H148 Q166 110 166 92 V20"
              fill="none"
              stroke="url(#authLineLeft)"
              strokeWidth="1.2"
            />
            <path
              d="M148 110 Q166 110 166 128 V200"
              fill="none"
              stroke="url(#authLineLeft)"
              strokeWidth="1.2"
            />
            <defs>
              <linearGradient id="authLineLeft" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="rgba(45,212,191,0)" />
                <stop offset="100%" stopColor="rgba(45,212,191,0.45)" />
              </linearGradient>
            </defs>
          </svg>

          {/* Right decorative line */}
          <svg
            aria-hidden="true"
            viewBox="0 0 180 220"
            className="hidden md:block pointer-events-none absolute left-full top-1/2 -translate-y-1/2 w-[160px] lg:w-[220px] h-auto text-teal-400/28"
          >
            <path
              d="M180 110 H32 Q14 110 14 92 V20"
              fill="none"
              stroke="url(#authLineRight)"
              strokeWidth="1.2"
            />
            <path
              d="M32 110 Q14 110 14 128 V200"
              fill="none"
              stroke="url(#authLineRight)"
              strokeWidth="1.2"
            />
            <defs>
              <linearGradient id="authLineRight" x1="1" y1="0" x2="0" y2="0">
                <stop offset="0%" stopColor="rgba(45,212,191,0)" />
                <stop offset="100%" stopColor="rgba(45,212,191,0.45)" />
              </linearGradient>
            </defs>
          </svg>

          {/* Card */}
          <form
            onSubmit={handleSubmit}
            className="w-full rounded-[22px] bg-[#0B1014]/92 backdrop-blur-xl border border-teal-400/22 shadow-[0_24px_80px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.06)] p-5 sm:p-6 space-y-3"
          >
            <div className="text-center space-y-0.5 pb-1">
              <h2 className="font-display text-[1.25rem] sm:text-[1.375rem] font-bold tracking-tight text-white">
                {isSignUp ? "Create Account" : "Welcome Back"}
              </h2>
              <p className="text-[0.75rem] text-white/60">
                {isSignUp
                  ? "Join Oxyain to save XP, streaks & compete"
                  : "Login to your account to continue"}
              </p>
            </div>

            {isSignUp && (
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-name"
                  className="block text-[0.75rem] font-medium text-white/75"
                >
                  Full Name
                </label>
                <div className="flex items-center gap-2.5 min-h-[42px] rounded-[11px] bg-[#182026]/90 border border-white/10 px-3 focus-within:border-[#1BB5BA] transition-colors">
                  <SFPersonIcon className="w-[18px] h-[18px] text-white/50 shrink-0" />
                  <input
                    id="auth-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full bg-transparent text-[0.9375rem] text-white placeholder:text-white/35 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="auth-email"
                className="block text-[0.75rem] font-medium text-white/75"
              >
                Email
              </label>
              <div className="flex items-center gap-2.5 min-h-[42px] rounded-[11px] bg-[#182026]/90 border border-white/10 px-3 focus-within:border-[#1BB5BA] transition-colors">
                <MailIcon className="w-[18px] h-[18px] text-white/50 shrink-0" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full bg-transparent text-[0.9375rem] text-white placeholder:text-white/35 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="auth-password"
                className="block text-[0.75rem] font-medium text-white/75"
              >
                Password
              </label>
              <div className="flex items-center gap-2.5 min-h-[42px] rounded-[11px] bg-[#182026]/90 border border-white/10 px-3 focus-within:border-[#1BB5BA] transition-colors">
                <LockIcon className="w-[18px] h-[18px] text-white/50 shrink-0" />
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-transparent text-[0.9375rem] text-white placeholder:text-white/35 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="text-white/50 hover:text-white transition-colors cursor-pointer shrink-0 p-1"
                >
                  <EyeIcon off={!showPassword} />
                </button>
              </div>
              {!isSignUp && (
                <div className="flex justify-end pt-0.5">
                  <Link
                    href="/reset-password"
                    className="text-[0.75rem] font-medium text-white/70 hover:text-[#3CD2D8] transition-colors"
                  >
                    Forgot password?
                  </Link>
                </div>
              )}
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="rounded-xl bg-red-500/15 border border-red-400/35 px-3.5 py-2 text-[0.8125rem] font-medium text-red-300"
              >
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="ios-touch w-full min-h-[42px] rounded-[11px] bg-[#14A3A8] hover:bg-[#19B8BE] disabled:opacity-60 text-white font-semibold text-[0.875rem] shadow-[0_10px_28px_rgba(20,163,168,0.35)] transition-transform duration-200 ios-spring active:scale-[0.98] cursor-pointer mt-0.5"
            >
              {submitting
                ? "Connecting…"
                : isSignUp
                ? "Sign Up"
                : "Login"}
            </button>

            <p className="pt-1 text-center text-[0.8125rem] text-white/55">
              {isSignUp ? "Already have an account?" : "Don’t have an account?"}{" "}
              <button
                type="button"
                onClick={() => switchMode(isSignUp ? "signin" : "signup")}
                className="font-semibold text-[#3CD2D8] hover:underline cursor-pointer"
              >
                {isSignUp ? "Login" : "Sign up"}
              </button>
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}
