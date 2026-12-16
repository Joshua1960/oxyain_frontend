"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ApiError, adminApi, type AdminSessionItem } from "@/lib/api";

interface SettingMeta {
  key: string;
  value: boolean | number | string;
  group: string;
  description: string | null;
  updatedAt: string | null;
}

const BOOLEAN_KEYS = new Set([
  "registration_enabled",
  "require_email_verification",
  "maintenance_mode",
]);

const SETTING_LABELS: Record<string, string> = {
  registration_enabled: "Allow New User Registrations",
  require_email_verification: "Require Verified Email for Gameplay",
  maintenance_mode: "Maintenance Mode",
  xp_multiplier: "Global XP Multiplier (0.5 – 5.0)",
  max_daily_xp_cap: "Daily XP Cap per User",
  admin_lockout_attempts: "Failed Logins Before Account Lockout",
  admin_lockout_minutes: "Account Lockout Duration (Minutes)",
};

export function AdminSettingsView() {
  const [items, setItems] = useState<SettingMeta[]>([]);
  const [draft, setDraft] = useState<Record<string, boolean | number>>({});
  const [sessions, setSessions] = useState<AdminSessionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  const [passwordForCodes, setPasswordForCodes] = useState("");
  const [regeneratedCodes, setRegeneratedCodes] = useState<string[] | null>(
    null
  );
  const [regenerating, setRegenerating] = useState(false);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [settingsRes, sessionsRes] = await Promise.all([
        adminApi.settings.get(),
        adminApi.auth.sessions(),
      ]);
      setItems(settingsRes.items);
      const nextDraft: Record<string, boolean | number> = {};
      for (const item of settingsRes.items) {
        if (BOOLEAN_KEYS.has(item.key)) {
          nextDraft[item.key] = Boolean(item.value);
        } else {
          nextDraft[item.key] = Number(item.value);
        }
      }
      setDraft(nextDraft);
      setSessions(sessionsRes.sessions);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Failed to load platform settings and sessions."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const [settingsRes, sessionsRes] = await Promise.all([
          adminApi.settings.get(),
          adminApi.auth.sessions(),
        ]);
        if (cancelled) return;
        setItems(settingsRes.items);
        const nextDraft: Record<string, boolean | number> = {};
        for (const item of settingsRes.items) {
          if (BOOLEAN_KEYS.has(item.key)) {
            nextDraft[item.key] = Boolean(item.value);
          } else {
            nextDraft[item.key] = Number(item.value);
          }
        }
        setDraft(nextDraft);
        setSessions(sessionsRes.sessions);
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : "Failed to load platform settings and sessions."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.settings.update(draft);
      setFeedback("Platform settings saved and logged to immutable audit trail.");
      await loadAll();
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : "Failed to save settings."
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleRegenerateCodes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordForCodes) return;
    setRegenerating(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      const res = await adminApi.auth.regenerateRecoveryCodes(passwordForCodes);
      setRegeneratedCodes(res.recoveryCodes);
      setPasswordForCodes("");
      setFeedback(
        "New recovery codes generated. Previous recovery codes are now invalid."
      );
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.message
          : "Could not regenerate recovery codes."
      );
    } finally {
      setRegenerating(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.auth.revokeSession(sessionId);
      setFeedback("Session revoked.");
      const res = await adminApi.auth.sessions();
      setSessions(res.sessions);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : "Failed to revoke session."
      );
    }
  };

  const copyRecoveryCodes = async () => {
    if (!regeneratedCodes) return;
    try {
      await navigator.clipboard.writeText(regeneratedCodes.join("\n"));
      setFeedback("Recovery codes copied to clipboard.");
    } catch {
      setErrorMsg("Clipboard write unavailable in this browser.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-bold tracking-tight">
          Platform Settings &amp; 2FA Security
        </h1>
        <p className="text-[13px] text-[var(--ios-label-secondary)]">
          Control runtime platform flags, XP limits, 2FA recovery codes, and
          active Super Admin sessions.
        </p>
      </div>

      {feedback && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-[13px] text-emerald-600 dark:text-emerald-400">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-[13px] text-red-500">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleSaveSettings}
          className="lg:col-span-7 rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-5 space-y-4"
        >
          <div className="border-b border-[var(--ios-separator)] pb-2.5">
            <h2 className="text-[15px] font-semibold">
              Platform Controls &amp; Limits
            </h2>
            <p className="text-[12px] text-[var(--ios-label-secondary)]">
              Changes take effect immediately across all user and API routes.
            </p>
          </div>

          {loading ? (
            <p className="text-[13px] text-[var(--ios-label-secondary)]">
              Loading settings…
            </p>
          ) : (
            <div className="divide-y divide-[var(--ios-separator)]">
              {items.map((item) => {
                const isBool = BOOLEAN_KEYS.has(item.key);
                const val = draft[item.key];
                return (
                  <div
                    key={item.key}
                    className="py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium">
                        {SETTING_LABELS[item.key] ?? item.key}
                      </p>
                      {item.description && (
                        <p className="text-[11px] text-[var(--ios-label-secondary)]">
                          {item.description}
                        </p>
                      )}
                    </div>

                    {isBool ? (
                      <label className="inline-flex items-center gap-2 text-[12px] font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(val)}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              [item.key]: e.target.checked,
                            }))
                          }
                        />
                        <span>{Boolean(val) ? "Enabled" : "Disabled"}</span>
                      </label>
                    ) : (
                      <input
                        type="number"
                        step={item.key === "xp_multiplier" ? "0.1" : "1"}
                        value={typeof val === "number" ? val : 0}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            [item.key]: Number(e.target.value),
                          }))
                        }
                        aria-label={SETTING_LABELS[item.key] ?? item.key}
                        className="w-28 rounded-md border border-[var(--ios-glass-border)] bg-[var(--ios-bg)] px-2.5 py-1.5 text-[13px] text-right tabular-nums"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading || savingSettings}
              className="rounded-md bg-[var(--ios-accent)] px-4 py-2 text-[13px] font-semibold text-white disabled:opacity-50"
            >
              {savingSettings ? "Saving…" : "Save Platform Settings"}
            </button>
          </div>
        </form>

        <div className="lg:col-span-5 rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-5 space-y-4">
          <div className="border-b border-[var(--ios-separator)] pb-2.5">
            <h2 className="text-[15px] font-semibold">
              Two-Factor Recovery Codes
            </h2>
            <p className="text-[12px] text-[var(--ios-label-secondary)]">
              Recovery codes are stored strictly as HMAC-SHA256 hashes. Regenerate
              a fresh set if codes are lost or consumed.
            </p>
          </div>

          <form onSubmit={handleRegenerateCodes} className="space-y-3">
            <div>
              <label
                htmlFor="regen-password"
                className="block text-[11px] font-medium text-[var(--ios-label-secondary)] mb-1"
              >
                Confirm Super Admin Password
              </label>
              <input
                id="regen-password"
                type="password"
                required
                value={passwordForCodes}
                onChange={(e) => setPasswordForCodes(e.target.value)}
                placeholder="Enter current password"
                className="w-full rounded-md border border-[var(--ios-glass-border)] bg-[var(--ios-bg)] px-3 py-1.5 text-[13px]"
              />
            </div>
            <button
              type="submit"
              disabled={regenerating || !passwordForCodes}
              className="rounded-md border border-[var(--ios-glass-border)] bg-[var(--ios-elevated-secondary)] px-3.5 py-1.5 text-[12px] font-semibold hover:border-[var(--ios-accent)] disabled:opacity-50"
            >
              {regenerating ? "Generating…" : "Regenerate Recovery Codes"}
            </button>
          </form>

          {regeneratedCodes && (
            <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-500">
                  Save These One-Time Codes Now
                </span>
                <button
                  type="button"
                  onClick={() => void copyRecoveryCodes()}
                  className="text-[11px] font-medium underline"
                >
                  Copy All
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5 font-mono text-[12px]">
                {regeneratedCodes.map((code) => (
                  <div
                    key={code}
                    className="rounded bg-[var(--ios-bg)] px-2 py-1 text-center"
                  >
                    {code}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] overflow-x-auto">
        <div className="border-b border-[var(--ios-separator)] px-4 py-3 flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-semibold">
              Active Super Admin Sessions
            </h2>
            <p className="text-[12px] text-[var(--ios-label-secondary)]">
              Devices currently authenticated against this Super Admin account.
            </p>
          </div>
          <span className="text-[12px] font-mono text-[var(--ios-label-tertiary)]">
            {sessions.length} active
          </span>
        </div>

        <table className="w-full text-left border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-[var(--ios-separator)] text-[11px] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
              <th className="py-2.5 px-4">IP Address</th>
              <th className="py-2.5 px-3">Device / User Agent</th>
              <th className="py-2.5 px-3">Last Activity</th>
              <th className="py-2.5 px-4 text-right">Session</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--ios-separator)]">
            {sessions.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="py-6 text-center text-[var(--ios-label-secondary)]"
                >
                  No database-tracked sessions found for the current driver.
                </td>
              </tr>
            ) : (
              sessions.map((s) => (
                <tr key={s.id}>
                  <td className="py-2.5 px-4 font-mono text-[12px]">
                    {s.ipAddress ?? "—"}
                    {s.isCurrent && (
                      <span className="ml-2 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-sans font-semibold text-emerald-500">
                        Current
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-[12px] text-[var(--ios-label-secondary)] max-w-md truncate">
                    {s.userAgent ?? "Unknown client"}
                  </td>
                  <td className="py-2.5 px-3 text-[12px] tabular-nums">
                    {new Date(s.lastActiveAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    {s.isCurrent ? (
                      <span className="text-[11px] text-[var(--ios-label-tertiary)]">
                        Active browser
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleRevokeSession(s.id)}
                        className="rounded border border-red-500/30 px-2.5 py-1 text-[11px] font-medium text-red-500 hover:bg-red-500/10"
                      >
                        Revoke
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
