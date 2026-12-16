"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { OxyainLogo } from "@/components/brand/OxyainLogo";
import {
  SFCheckSealIcon,
  SFInfoCircleIcon,
  SFShieldCheckIcon,
} from "@/components/icons/SFSymbols";

interface VerifyEmailViewProps {
  id?: string;
  hash?: string;
  expires?: string;
  signature?: string;
  verifiedParam?: string;
  errorParam?: string;
}

function mapErrorParam(code?: string): string | null {
  switch (code) {
    case "invalid_signature":
      return "This verification link is invalid or has expired. Request a fresh email below.";
    case "invalid_hash":
      return "This verification link does not match your email address.";
    case "invalid_user":
      return "We could not find the account for this verification link.";
    default:
      return null;
  }
}

export function VerifyEmailView({
  id,
  hash,
  expires,
  signature,
  verifiedParam,
  errorParam,
}: VerifyEmailViewProps) {
  const router = useRouter();
  const {
    user,
    authHydrated,
    verifyEmailCode,
    verifyEmailLink,
    resendVerificationEmail,
  } = useOxyain();

  const hasSignedParams = Boolean(id && hash && expires && signature);

  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [linkVerifying, setLinkVerifying] = useState(hasSignedParams);
  const [linkSuccess, setLinkSuccess] = useState(verifiedParam === "1");
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(() =>
    mapErrorParam(errorParam)
  );

  useEffect(() => {
    if (!hasSignedParams || !id || !hash || !expires || !signature) return;
    let cancelled = false;

    const verify = async () => {
      try {
        await verifyEmailLink({ id, hash, expires, signature });
        if (!cancelled) {
          setLinkSuccess(true);
          setErrorMsg(null);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            err instanceof ApiError
              ? err.message
              : "Could not verify your email link. Please request a new one."
          );
        }
      } finally {
        if (!cancelled) {
          setLinkVerifying(false);
        }
      }
    };

    void verify();
    return () => {
      cancelled = true;
    };
  }, [expires, hash, hasSignedParams, id, signature, verifyEmailLink]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const isVerified = linkSuccess || user.emailVerified;

  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.replace(/\D/g, "").slice(0, 6);
    if (cleaned.length !== 6) {
      setErrorMsg("Enter the 6-digit code sent to your email.");
      return;
    }

    setErrorMsg(null);
    setStatusMsg(null);
    setSubmitting(true);

    try {
      await verifyEmailCode(cleaned);
      setLinkSuccess(true);
      setCode("");
    } catch (err) {
      if (err instanceof ApiError) {
        const firstField = err.errors
          ? Object.values(err.errors)[0]?.[0]
          : undefined;
        setErrorMsg(firstField || err.message);
      } else {
        setErrorMsg("Unable to verify code right now. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (resending || cooldown > 0) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setResending(true);

    try {
      const msg = await resendVerificationEmail();
      setStatusMsg(msg);
      setCooldown(30);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.message
          : "Sign in to resend your verification email."
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-4 sm:py-8 space-y-5">
      <div className="text-center space-y-2.5">
        <div className="flex justify-center">
          <OxyainLogo className="text-[24px] font-extrabold tracking-[0.02em] text-[var(--ios-label)]" />
        </div>
        <h1 className="font-display text-[26px] sm:text-[30px] font-bold tracking-tight text-[var(--ios-label)]">
          {isVerified ? "Email Verified" : "Verify Your Email"}
        </h1>
        <p className="text-[14px] text-[var(--ios-label-secondary)]">
          {isVerified
            ? "Your Oxyain scholar account is verified and synced."
            : user.email
              ? `We sent a verification link and 6-digit code to ${user.email}.`
              : "Click the link in your email or enter your 6-digit verification code."}
        </p>
      </div>

      {linkVerifying ? (
        <div className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-7 text-center space-y-3">
          <div className="mx-auto h-7 w-7 rounded-full border-2 border-[var(--ios-accent)]/30 border-t-[var(--ios-accent)] animate-spin" />
          <p className="text-[14px] font-medium text-[var(--ios-label-secondary)]">
            Confirming your verification link…
          </p>
        </div>
      ) : isVerified ? (
        <section
          aria-live="polite"
          className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 text-center space-y-4"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--ios-green)]/20 text-[var(--ios-green)]">
            <SFCheckSealIcon className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h2 className="text-[19px] font-bold text-[var(--ios-label)]">
              You&apos;re all set
            </h2>
            <p className="text-[13px] text-[var(--ios-label-secondary)]">
              Streaks, XP, and peer invites are now active on your account.
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="ios-touch w-full rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold text-[15px] py-3 cursor-pointer"
          >
            Continue to Dashboard
          </button>
        </section>
      ) : (
        <section className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4 sm:p-6 space-y-4">
          {authHydrated && !user.isSignedIn ? (
            <div className="space-y-3 text-center">
              <p className="text-[14px] text-[var(--ios-label-secondary)]">
                Sign in to enter your 6-digit code or request a new verification email.
              </p>
              <Link
                href="/auth?mode=signin"
                className="ios-touch inline-flex w-full items-center justify-center rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold text-[15px] py-3"
              >
                Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleCodeSubmit} className="space-y-3.5">
              <div>
                <label
                  htmlFor="verify-code"
                  className="block text-[12px] font-semibold text-[var(--ios-label-secondary)] mb-1.5"
                >
                  6-Digit Verification Code
                </label>
                <input
                  id="verify-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="123456"
                  className="w-full min-h-[48px] rounded-xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-4 text-center font-mono text-[22px] tracking-[0.35em] font-bold text-[var(--ios-label)] placeholder:text-[var(--ios-label-tertiary)] focus:outline-none focus:border-[var(--ios-accent)]"
                />
              </div>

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
                {submitting ? "Verifying..." : "Verify Email"}
              </button>

              <button
                type="button"
                disabled={resending || cooldown > 0}
                onClick={() => void handleResend()}
                className="ios-touch w-full rounded-full bg-[var(--ios-elevated-secondary)] hover:bg-[var(--ios-elevated-card-hover)] disabled:opacity-60 border border-[var(--ios-glass-border)] text-[var(--ios-label)] font-semibold text-[14px] py-2.5 cursor-pointer"
              >
                {resending
                  ? "Sending..."
                  : cooldown > 0
                    ? `Resend available in ${cooldown}s`
                    : "Resend Verification Email"}
              </button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--ios-label-tertiary)] pt-1">
                <SFShieldCheckIcon className="w-3.5 h-3.5 text-[var(--ios-green)]" />
                <span>Secured by HttpOnly Session Cookie</span>
              </p>
            </form>
          )}
        </section>
      )}

      <div className="text-center">
        <Link
          href="/dashboard"
          className="text-[13px] font-semibold text-[var(--ios-accent)] hover:underline"
        >
          Go to Dashboard →
        </Link>
      </div>
    </div>
  );
}
