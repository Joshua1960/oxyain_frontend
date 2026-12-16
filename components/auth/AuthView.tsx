"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { OxyainLogo } from "@/components/brand/OxyainLogo";
import { SFShieldCheckIcon } from "@/components/icons/SFSymbols";

export function AuthView({
  initialMode = "signup",
}: {
  initialMode?: "signin" | "signup";
}) {
  const router = useRouter();
  const { login, register } = useOxyain();

  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
      if (mode === "signup") {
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
    <div className="max-w-md mx-auto py-4 sm:py-8 space-y-5">
      <div className="text-center space-y-2.5">
        <div className="flex justify-center">
          <OxyainLogo className="text-[24px] font-extrabold tracking-[0.02em] text-[var(--ios-label)]" />
        </div>
        <h1 className="font-display text-[26px] sm:text-[30px] font-bold tracking-tight text-[var(--ios-label)]">
          {mode === "signup" ? "Create Account" : "Sign In"}
        </h1>
        <p className="text-[14px] text-[var(--ios-label-secondary)]">
          Sync your streaks, XP, and progress across devices.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Authentication mode"
        className="grid grid-cols-2 rounded-2xl bg-[var(--ios-elevated)] p-1 border border-[var(--ios-glass-border)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          onClick={() => {
            setMode("signup");
            setErrorMsg(null);
          }}
          className={`min-h-[40px] rounded-xl text-[13px] font-semibold cursor-pointer transition-colors ${
            mode === "signup"
              ? "bg-[var(--ios-accent)] text-white"
              : "text-[var(--ios-label-secondary)]"
          }`}
        >
          Sign Up
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signin"}
          onClick={() => {
            setMode("signin");
            setErrorMsg(null);
          }}
          className={`min-h-[40px] rounded-xl text-[13px] font-semibold cursor-pointer transition-colors ${
            mode === "signin"
              ? "bg-[var(--ios-accent)] text-white"
              : "text-[var(--ios-label-secondary)]"
          }`}
        >
          Sign In
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-[22px] xs:rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-3.5 xs:p-4 sm:p-5 space-y-3.5"
      >
        {mode === "signup" && (
          <div>
            <label
              htmlFor="auth-name"
              className="block text-[12px] font-semibold text-[var(--ios-label-secondary)] mb-1"
            >
              Name
            </label>
            <input
              id="auth-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
              className="w-full min-h-[44px] rounded-xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-3.5 text-[15px] text-[var(--ios-label)] placeholder:text-[var(--ios-label-tertiary)] focus:outline-none focus:border-[var(--ios-accent)]"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="block text-[12px] font-semibold text-[var(--ios-label-secondary)] mb-1"
          >
            Email
          </label>
          <input
            id="auth-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full min-h-[44px] rounded-xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-3.5 text-[15px] text-[var(--ios-label)] placeholder:text-[var(--ios-label-tertiary)] focus:outline-none focus:border-[var(--ios-accent)]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label
              htmlFor="auth-password"
              className="block text-[12px] font-semibold text-[var(--ios-label-secondary)]"
            >
              Password
            </label>
            {mode === "signin" && (
              <Link
                href="/reset-password"
                className="text-[12px] font-semibold text-[var(--ios-accent)] hover:underline"
              >
                Forgot password?
              </Link>
            )}
          </div>
          <input
            id="auth-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            className="w-full min-h-[44px] rounded-xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-3.5 text-[15px] text-[var(--ios-label)] placeholder:text-[var(--ios-label-tertiary)] focus:outline-none focus:border-[var(--ios-accent)]"
          />
        </div>

        {errorMsg && (
          <p role="alert" className="text-[13px] font-medium text-[var(--ios-red)]">
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="ios-touch w-full rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] disabled:opacity-60 text-white font-semibold text-[15px] py-3 cursor-pointer transition-transform active:scale-[0.99]"
        >
          {submitting
            ? "Connecting..."
            : mode === "signup"
              ? "Create Account"
              : "Sign In"}
        </button>

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--ios-label-tertiary)] pt-1">
          <SFShieldCheckIcon className="w-3.5 h-3.5 text-[var(--ios-green)]" />
          <span>Secured by HttpOnly Session &amp; Email Verification</span>
        </p>
      </form>

      <div className="flex items-center justify-between text-[13px] px-1">
        <Link
          href="/dashboard"
          className="font-semibold text-[var(--ios-accent)] hover:underline"
        >
          Continue as Guest →
        </Link>
        <Link
          href="/admin/login"
          className="font-medium text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
        >
          Admin Console
        </Link>
      </div>
    </div>
  );
}
