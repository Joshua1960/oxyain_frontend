"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { adminApi, type AdminOverviewResponse } from "@/lib/api";

export function AdminOverviewView() {
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await adminApi.overview();
        if (!cancelled) setData(res);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load telemetry."
          );
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <div className="rounded-lg border border-[var(--ios-red)]/35 bg-[var(--ios-red)]/10 p-4 text-[13px] text-[var(--ios-red)]">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="py-12 text-[13px] text-[var(--ios-label-secondary)]">
        Loading platform telemetry…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">
            Platform Overview
          </h1>
          <p className="text-[13px] text-[var(--ios-label-secondary)]">
            Live database telemetry, gameplay volume, and security status.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] px-3 py-1.5 text-[12px] font-mono">
          <span
            className={`h-2 w-2 rounded-full ${
              data.system.database === "connected"
                ? "bg-[var(--ios-green)]"
                : "bg-[var(--ios-red)]"
            }`}
          />
          <span>DB: {data.system.database}</span>
          <span className="text-[var(--ios-label-tertiary)]">·</span>
          <span>{data.system.environment}</span>
        </div>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
            Registered Users
          </p>
          <p className="mt-1 text-[24px] font-bold font-mono">
            {data.users.total.toLocaleString()}
          </p>
          <p className="mt-1 text-[12px] text-[var(--ios-label-secondary)]">
            {data.users.verified} verified · {data.users.new24h} new (24h)
          </p>
        </div>

        <div className="rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
            Active Learners (24h)
          </p>
          <p className="mt-1 text-[24px] font-bold font-mono">
            {data.users.active24h.toLocaleString()}
          </p>
          <p className="mt-1 text-[12px] text-[var(--ios-label-secondary)]">
            {data.users.suspended} suspended accounts
          </p>
        </div>

        <div className="rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
            Game Sessions
          </p>
          <p className="mt-1 text-[24px] font-bold font-mono">
            {data.gameplay.totalSessions.toLocaleString()}
          </p>
          <p className="mt-1 text-[12px] text-[var(--ios-label-secondary)]">
            {data.gameplay.sessions24h} in 24h ·{" "}
            {data.gameplay.totalXpAwarded.toLocaleString()} XP awarded
          </p>
        </div>

        <div className="rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
            System &amp; Security (24h)
          </p>
          <p className="mt-1 text-[24px] font-bold font-mono">
            {data.system.errors24h} / {data.system.criticalSecurity24h}
          </p>
          <p className="mt-1 text-[12px] text-[var(--ios-label-secondary)]">
            errors / critical security · {data.system.pendingJobs} queued jobs
          </p>
        </div>
      </div>

      {/* Top Games & Recent Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-5 rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--ios-separator)] flex items-center justify-between">
            <h2 className="text-[14px] font-semibold">Game Engagement</h2>
            <Link
              href="/admin/games"
              className="text-[12px] font-medium text-[var(--ios-accent)] hover:underline"
            >
              Manage →
            </Link>
          </div>
          <div className="divide-y divide-[var(--ios-separator)]">
            {data.gameplay.topGames.map((g) => (
              <div
                key={g.slug}
                className="px-4 py-2.5 flex items-center justify-between gap-2 text-[13px]"
              >
                <div className="min-w-0">
                  <p className="font-medium truncate">{g.title}</p>
                  <p className="text-[11px] text-[var(--ios-label-tertiary)]">
                    {g.category} · +{g.xpReward} XP base
                  </p>
                </div>
                <span className="font-mono text-[12px] text-[var(--ios-label-secondary)] shrink-0">
                  {g.sessionsCount} runs
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-7 rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--ios-separator)] flex items-center justify-between">
            <h2 className="text-[14px] font-semibold">Recent Security Audit Trail</h2>
            <Link
              href="/admin/activity"
              className="text-[12px] font-medium text-[var(--ios-accent)] hover:underline"
            >
              Full Logs →
            </Link>
          </div>
          {data.recentAuditLogs.length === 0 ? (
            <div className="p-6 text-center text-[13px] text-[var(--ios-label-secondary)]">
              No audit events recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-[var(--ios-separator)]">
              {data.recentAuditLogs.map((log) => (
                <div
                  key={log.id}
                  className="px-4 py-2.5 flex items-start justify-between gap-3 text-[12px]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-mono uppercase ${
                          log.severity === "critical"
                            ? "bg-[var(--ios-red)]/15 text-[var(--ios-red)]"
                            : log.severity === "warning"
                              ? "bg-[var(--ios-orange)]/15 text-[var(--ios-orange)]"
                              : "bg-[var(--ios-elevated-secondary)] text-[var(--ios-label-secondary)]"
                        }`}
                      >
                        {log.severity}
                      </span>
                      <span className="font-mono font-semibold truncate">
                        {log.event}
                      </span>
                    </div>
                    <p className="mt-1 text-[var(--ios-label-secondary)] truncate">
                      {log.description}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-[var(--ios-label-tertiary)] shrink-0">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
