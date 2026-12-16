"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError, adminApi } from "@/lib/api";
import { OxyainLogo } from "@/components/brand/OxyainLogo";
import {
  SFCheckSealIcon,
  SFInfoCircleIcon,
  SFShieldCheckIcon,
} from "@/components/icons/SFSymbols";

type Stage =
  | "checking"
  | "credentials"
  | "enroll_2fa"
  | "recovery_codes"
  | "challenge_2fa";

export function AdminLoginView() {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>("checking");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [useRecovery, setUseRecovery] = useState(false);

  const [enrollData, setEnrollData] = useState<{
    secret: string;
    otpauthUrl: string;
    qrCodeSvg: string;
  } | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [copiedCodes, setCopiedCodes] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      try {
        const res = await adminApi.auth.me();
        if (cancelled) return;
        if (res.authenticated && res.isSuperAdmin) {
          if (res.twoFactorVerified) {
            router.replace("/admin");
            return;
          }
          if (res.twoFactorEnrolled) {
            setStage("challenge_2fa");
            return;
          }
          const enroll = await adminApi.auth.enroll2fa();
          if (!cancelled) {
            setEnrollData(enroll);
            setStage("enroll_2fa");
          }
          return;
        }
      } catch {
        // Show credential form
      }
      if (!cancelled) {
        setStage("credentials");
      }
    };
    void init();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await adminApi.auth.login({
        email: email.trim(),
        password,
      });

      if (res.status === "two_factor_enrollment_required") {
        const enroll = await adminApi.auth.enroll2fa();
        setEnrollData(enroll);
        setStage("enroll_2fa");
      } else {
        setStage("challenge_2fa");
      }
    } catch (err) {
      if (err instanceof ApiError) {
        const first = err.errors
          ? Object.values(err.errors)[0]?.[0]
          : undefined;
        setErrorMsg(first || err.message);
      } else {
        setErrorMsg("Unable to reach the authentication server.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = totpCode.replace(/\D/g, "").slice(0, 6);
    if (cleaned.length !== 6) {
      setErrorMsg("Enter the 6-digit code from your authenticator app.");
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await adminApi.auth.confirm2fa(cleaned);
      setRecoveryCodes(res.recoveryCodes);
      setTotpCode("");
      setStage("recovery_codes");
    } catch (err) {
      if (err instanceof ApiError) {
        const first = err.errors
          ? Object.values(err.errors)[0]?.[0]
          : undefined;
        setErrorMsg(first || err.message);
      } else {
        setErrorMsg("Could not confirm two-factor code.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      if (useRecovery) {
        await adminApi.auth.verify2fa({ recoveryCode: recoveryCode.trim() });
      } else {
        await adminApi.auth.verify2fa({
          code: totpCode.replace(/\D/g, "").slice(0, 6),
        });
      }
      router.replace("/admin");
    } catch (err) {
      if (err instanceof ApiError) {
        const first = err.errors
          ? Object.values(err.errors)[0]?.[0]
          : undefined;
        setErrorMsg(first || err.message);
      } else {
        setErrorMsg("Verification failed.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const copyRecoveryCodes = async () => {
    try {
      await navigator.clipboard.writeText(recoveryCodes.join("\n"));
      setCopiedCodes(true);
      window.setTimeout(() => setCopiedCodes(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="min-h-screen bg-[var(--ios-bg-app)] text-[var(--ios-label)] flex flex-col justify-center px-4 py-10">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="space-y-2 text-center">
          <div className="inline-flex items-center gap-2">
            <OxyainLogo className="text-[20px] font-extrabold tracking-[0.02em]" />
            <span className="rounded border border-[var(--ios-separator)] px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-[var(--ios-label-secondary)]">
              Super Admin
            </span>
          </div>
          <h1 className="font-display text-[24px] font-bold tracking-tight">
            {stage === "enroll_2fa"
              ? "Mandatory 2FA Enrollment"
              : stage === "recovery_codes"
                ? "Save Recovery Codes"
                : stage === "challenge_2fa"
                  ? "Two-Factor Verification"
                  : "Administrator Sign In"}
          </h1>
          <p className="text-[13px] text-[var(--ios-label-secondary)]">
            {stage === "enroll_2fa"
              ? "Scan this QR code with Google Authenticator or Microsoft Authenticator."
              : stage === "recovery_codes"
                ? "Store these one-time recovery codes securely. They will not be shown again."
                : stage === "challenge_2fa"
                  ? "Enter a 6-digit authenticator code or a single-use recovery code."
                  : "Restricted operational portal. All attempts are audited."}
          </p>
        </div>

        <div className="rounded-xl bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 space-y-4">
          {stage === "checking" && (
            <div className="py-6 flex items-center justify-center gap-2 text-[13px] text-[var(--ios-label-secondary)]">
              <span className="h-4 w-4 rounded-full border-2 border-[var(--ios-accent)]/30 border-t-[var(--ios-accent)] animate-spin" />
              <span>Checking administrator session…</span>
            </div>
          )}

          {stage === "credentials" && (
            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-[12px] font-semibold text-[var(--ios-label-secondary)] mb-1"
                >
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@oxyain.app"
                  className="w-full min-h-[42px] rounded-lg bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-3 text-[14px] text-[var(--ios-label)] focus:outline-none focus:border-[var(--ios-accent)]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-[12px] font-semibold text-[var(--ios-label-secondary)] mb-1"
                >
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[42px] rounded-lg bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-3 text-[14px] text-[var(--ios-label)] focus:outline-none focus:border-[var(--ios-accent)]"
                />
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="flex items-center gap-2 rounded-lg bg-[var(--ios-red)]/10 border border-[var(--ios-red)]/30 px-3 py-2 text-[12px] font-medium text-[var(--ios-red)]"
                >
                  <SFInfoCircleIcon className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[42px] rounded-lg bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] disabled:opacity-60 text-white font-semibold text-[14px] cursor-pointer"
              >
                {submitting ? "Verifying…" : "Continue to 2FA"}
              </button>
            </form>
          )}

          {stage === "enroll_2fa" && enrollData && (
            <form onSubmit={handleConfirmEnroll} className="space-y-4">
              <div className="flex justify-center">
                <div
                  className="rounded-lg bg-white p-3 border border-black/10"
                  dangerouslySetInnerHTML={{ __html: enrollData.qrCodeSvg }}
                />
              </div>

              <div className="rounded-lg bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-3 py-2">
                <p className="text-[11px] text-[var(--ios-label-tertiary)] mb-0.5">
                  Manual Setup Secret
                </p>
                <p className="text-[12px] font-mono break-all select-all text-[var(--ios-label)]">
                  {enrollData.secret}
                </p>
              </div>

              <div>
                <label
                  htmlFor="enroll-totp"
                  className="block text-[12px] font-semibold text-[var(--ios-label-secondary)] mb-1"
                >
                  Confirm 6-Digit Authenticator Code
                </label>
                <input
                  id="enroll-totp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={totpCode}
                  onChange={(e) =>
                    setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="000000"
                  className="w-full min-h-[44px] rounded-lg bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-3 text-center font-mono text-[18px] tracking-[0.3em] focus:outline-none focus:border-[var(--ios-accent)]"
                />
              </div>

              {errorMsg && (
                <p role="alert" className="text-[12px] font-medium text-[var(--ios-red)]">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[42px] rounded-lg bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] disabled:opacity-60 text-white font-semibold text-[14px] cursor-pointer"
              >
                {submitting ? "Activating 2FA…" : "Confirm & Activate 2FA"}
              </button>
            </form>
          )}

          {stage === "recovery_codes" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 rounded-lg bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] p-3 font-mono text-[13px]">
                {recoveryCodes.map((c) => (
                  <div key={c} className="px-2 py-1 text-center">
                    {c}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => void copyRecoveryCodes()}
                className="w-full min-h-[38px] rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated-secondary)] text-[13px] font-medium cursor-pointer"
              >
                {copiedCodes ? "Copied to Clipboard" : "Copy Recovery Codes"}
              </button>

              <button
                type="button"
                onClick={() => router.replace("/admin")}
                className="w-full min-h-[42px] rounded-lg bg-[var(--ios-accent)] text-white font-semibold text-[14px] cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <SFCheckSealIcon className="w-4 h-4" />
                <span>Enter Super Admin Console</span>
              </button>
            </div>
          )}

          {stage === "challenge_2fa" && (
            <form onSubmit={handleVerifyChallenge} className="space-y-4">
              {useRecovery ? (
                <div>
                  <label
                    htmlFor="admin-recovery"
                    className="block text-[12px] font-semibold text-[var(--ios-label-secondary)] mb-1"
                  >
                    Recovery Code
                  </label>
                  <input
                    id="admin-recovery"
                    type="text"
                    required
                    value={recoveryCode}
                    onChange={(e) => setRecoveryCode(e.target.value)}
                    placeholder="XXXXX-XXXXX"
                    className="w-full min-h-[44px] rounded-lg bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-3 font-mono text-[15px] uppercase focus:outline-none focus:border-[var(--ios-accent)]"
                  />
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="admin-totp"
                    className="block text-[12px] font-semibold text-[var(--ios-label-secondary)] mb-1"
                  >
                    6-Digit Authenticator Code
                  </label>
                  <input
                    id="admin-totp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={totpCode}
                    onChange={(e) =>
                      setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="000000"
                    className="w-full min-h-[44px] rounded-lg bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-3 text-center font-mono text-[20px] tracking-[0.35em] focus:outline-none focus:border-[var(--ios-accent)]"
                  />
                </div>
              )}

              {errorMsg && (
                <p role="alert" className="text-[12px] font-medium text-[var(--ios-red)]">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[42px] rounded-lg bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] disabled:opacity-60 text-white font-semibold text-[14px] cursor-pointer"
              >
                {submitting ? "Verifying…" : "Verify & Enter Console"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setUseRecovery((prev) => !prev);
                  setErrorMsg(null);
                }}
                className="w-full text-center text-[12px] font-medium text-[var(--ios-accent)] hover:underline cursor-pointer"
              >
                {useRecovery
                  ? "Use 6-digit authenticator code instead"
                  : "Use a single-use recovery code"}
              </button>
            </form>
          )}
        </div>

        <div className="flex items-center justify-between text-[12px] text-[var(--ios-label-tertiary)]">
          <span className="inline-flex items-center gap-1.5">
            <SFShieldCheckIcon className="w-3.5 h-3.5 text-[var(--ios-green)]" />
            <span>Mandatory TOTP 2FA</span>
          </span>
          <Link href="/" className="hover:text-[var(--ios-label)]">
            ← Return to Oxyain
          </Link>
        </div>
      </div>
    </div>
  );
}
