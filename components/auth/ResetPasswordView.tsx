"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError, authApi } from "@/lib/api";
import { OxyainLogo } from "@/components/brand/OxyainLogo";
import {
  SFCheckSealIcon,
  SFInfoCircleIcon,
} from "@/components/icons/SFSymbols";

interface ResetPasswordViewProps {
  token?: string;
  emailParam?: string;
}

export function ResetPasswordView({
  token,
  emailParam,
}: ResetPasswordViewProps) {
  const router = useRouter();
  const isResetMode = Boolean(token);

  const [email, setEmail] = useState(emailParam ?? "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRequestLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    setSubmitting(true);

    try {
      const res = await authApi.forgotPassword(email.trim());
      setStatusMsg(res.message);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.message
          : "Unable to send reset link right now."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setErrorMsg(null);
    setStatusMsg(null);
    setSubmitting(true);

    try {
      const res = await authApi.resetPassword({
        token,
        email: email.trim(),
        password,
        password_confirmation: confirmPassword,
      });
      setStatusMsg(res.message);
      window.setTimeout(() => router.push("/auth?mode=signin"), 1500);
    } catch (err) {
      if (err instanceof ApiError) {
        const firstField = err.errors
          ? Object.values(err.errors)[0]?.[0]
          : undefined;
        setErrorMsg(firstField || err.message);
      } else {
        setErrorMsg("Unable to reset password.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-6 sm:py-10 space-y-5">
      <div className="text-center space-y-2">
        <div className="flex justify-center">
          <OxyainLogo className="text-[24px] font-extrabold tracking-[0.02em] text-[var(--ios-label)]" />
        </div>
        <h1 className="font-display text-[26px] sm:text-[30px] font-bold tracking-tight text-[var(--ios-label)]">
          {isResetMode ? "Set New Password" : "Reset Password"}
        </h1>
        <p className="text-[14px] text-[var(--ios-label-secondary)]">
          {isResetMode
            ? "Choose a new password for your Oxyain account."
            : "Enter your account email to receive a password reset link."}
        </p>
      </div>

      <form
        onSubmit={isResetMode ? handleResetPassword : handleRequestLink}
        className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4 sm:p-6 space-y-4"
      >
        <div>
          <label
            htmlFor="reset-email"
            className="block text-[12px] font-semibold text-[var(--ios-label-secondary)] mb-1"
          >
            Email Address
          </label>
          <input
            id="reset-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full min-h-[44px] rounded-xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-3.5 text-[15px] text-[var(--ios-label)] focus:outline-none focus:border-[var(--ios-accent)]"
          />
        </div>

        {isResetMode && (
          <>
            <div>
              <label
                htmlFor="reset-password"
                className="block text-[12px] font-semibold text-[var(--ios-label-secondary)] mb-1"
              >
                New Password
              </label>
              <input
                id="reset-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full min-h-[44px] rounded-xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-3.5 text-[15px] text-[var(--ios-label)] focus:outline-none focus:border-[var(--ios-accent)]"
              />
            </div>

            <div>
              <label
                htmlFor="reset-password-confirm"
                className="block text-[12px] font-semibold text-[var(--ios-label-secondary)] mb-1"
              >
                Confirm New Password
              </label>
              <input
                id="reset-password-confirm"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="w-full min-h-[44px] rounded-xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-3.5 text-[15px] text-[var(--ios-label)] focus:outline-none focus:border-[var(--ios-accent)]"
              />
            </div>
          </>
        )}

        {errorMsg && (
          <p
            role="alert"
            className="flex items-center gap-2 rounded-xl bg-[var(--ios-red)]/12 border border-[var(--ios-red)]/30 px-3.5 py-2.5 text-[13px] font-medium text-[var(--ios-red)]"
          >
            <SFInfoCircleIcon className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </p>
        )}

        {statusMsg && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-xl bg-[var(--ios-green)]/12 border border-[var(--ios-green)]/30 px-3.5 py-2.5 text-[13px] font-medium text-[var(--ios-green)]"
          >
            <SFCheckSealIcon className="w-4 h-4 shrink-0" />
            <span>{statusMsg}</span>
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="ios-touch w-full rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] disabled:opacity-60 text-white font-semibold text-[15px] py-3 cursor-pointer"
        >
          {submitting
            ? "Submitting..."
            : isResetMode
              ? "Update Password"
              : "Send Reset Link"}
        </button>
      </form>

      <div className="text-center">
        <Link
          href="/auth?mode=signin"
          className="text-[13px] font-semibold text-[var(--ios-accent)] hover:underline"
        >
          ← Back to Sign In
        </Link>
      </div>
    </div>
  );
}
