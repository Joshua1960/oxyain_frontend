"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { OxyainLogo } from "@/components/brand/OxyainLogo";
import {
  SFAppleLogoIcon,
  SFFaceIdIcon,
  SFGoogleIcon,
  SFShieldCheckIcon,
} from "@/components/icons/SFSymbols";

export function AuthView({
  initialMode = "signup",
}: {
  initialMode?: "signin" | "signup";
}) {
  const router = useRouter();
  const { signInDemo } = useOxyain();

  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const completeDemoAuth = (displayName?: string) => {
    signInDemo(displayName || "Alex Rivera");
    router.push("/dashboard");
  };

  const handleSubmit = (e: React.FormEvent) => {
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
    const derivedName =
      fullName.trim() || email.split("@")[0] || "Oxyain Scholar";
    completeDemoAuth(derivedName);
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

      <div className="space-y-2.5">
        <button
          type="button"
          onClick={() => completeDemoAuth("Alex Rivera")}
          className="ios-touch w-full rounded-2xl bg-white hover:bg-white/90 text-black font-semibold text-[15px] px-4 py-3 flex items-center justify-center gap-2.5 shadow-sm cursor-pointer transition-transform active:scale-[0.99]"
        >
          <SFAppleLogoIcon className="w-5 h-5" />
          <span>Continue with Apple</span>
        </button>

        <div className="grid grid-cols-1 xxs:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => completeDemoAuth("Maya Chen")}
            className="ios-touch rounded-2xl bg-[var(--ios-elevated)] hover:bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] text-[var(--ios-label)] font-semibold text-[14px] px-3 py-2.5 flex items-center justify-center gap-2 cursor-pointer"
          >
            <SFGoogleIcon className="w-4 h-4" />
            <span>Google</span>
          </button>

          <button
            type="button"
            onClick={() => completeDemoAuth("Scholar Passkey")}
            className="ios-touch rounded-2xl bg-[var(--ios-elevated)] hover:bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] text-[var(--ios-label)] font-semibold text-[14px] px-3 py-2.5 flex items-center justify-center gap-2 cursor-pointer"
          >
            <SFFaceIdIcon className="w-4 h-4 text-[var(--ios-accent)]" />
            <span>Passkey</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3 text-[12px] text-[var(--ios-label-tertiary)]">
        <span className="h-px flex-1 bg-[var(--ios-separator)]" />
        <span>or email</span>
        <span className="h-px flex-1 bg-[var(--ios-separator)]" />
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
              placeholder="Laylo Karimova"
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
          <label
            htmlFor="auth-password"
            className="block text-[12px] font-semibold text-[var(--ios-label-secondary)] mb-1"
          >
            Password
          </label>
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
          className="ios-touch w-full rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold text-[15px] py-3 cursor-pointer transition-transform active:scale-[0.99]"
        >
          {mode === "signup" ? "Create Account" : "Sign In"}
        </button>

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--ios-label-tertiary)] pt-1">
          <SFShieldCheckIcon className="w-3.5 h-3.5 text-[var(--ios-green)]" />
          <span>Protected by Passkey</span>
        </p>
      </form>

      <div className="text-center">
        <Link
          href="/dashboard"
          className="text-[13px] font-semibold text-[var(--ios-accent)] hover:underline"
        >
          Continue as Guest →
        </Link>
      </div>
    </div>
  );
}
