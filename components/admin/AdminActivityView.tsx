"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  adminApi,
  type AdminActivityLogItem,
  type AdminAuditLogItem,
} from "@/lib/api";

export function AdminActivityView() {
  const [tab, setTab] = useState<"activity" | "audit">("activity");
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [severity, setSeverity] = useState("all");

  const [activities, setActivities] = useState<AdminActivityLogItem[]>([]);
  const [activityMeta, setActivityMeta] = useState({
    currentPage: 1,
    lastPage: 1,
    total: 0,
  });
  const [audits, setAudits] = useState<AdminAuditLogItem[]>([]);
  const [auditMeta, setAuditMeta] = useState({
    currentPage: 1,
    lastPage: 1,
    total: 0,
  });
  const [loading, setLoading] = useState(true);

  const loadActivities = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const res = await adminApi.activities({
          q: q.trim() || undefined,
          category,
          status,
          page,
        });
        setActivities(res.data);
        setActivityMeta(res.meta);
      } finally {
        setLoading(false);
      }
    },
    [category, q, status]
  );

  const loadAudits = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const res = await adminApi.auditLogs({
          q: q.trim() || undefined,
          severity,
          page,
        });
        setAudits(res.data);
        setAuditMeta(res.meta);
      } finally {
        setLoading(false);
      }
    },
    [q, severity]
  );

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        if (tab === "activity") {
          const res = await adminApi.activities({
            q: q.trim() || undefined,
            category,
            status,
            page: 1,
          });
          if (!cancelled) {
            setActivities(res.data);
            setActivityMeta(res.meta);
          }
        } else {
          const res = await adminApi.auditLogs({
            q: q.trim() || undefined,
            severity,
            page: 1,
          });
          if (!cancelled) {
            setAudits(res.data);
            setAuditMeta(res.meta);
          }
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
  }, [category, q, severity, status, tab]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">
            Activity &amp; Immutable Audit Logs
          </h1>
          <p className="text-[13px] text-[var(--ios-label-secondary)]">
            Operational application stream and tamper-evident security audit records.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-1 text-[12px] font-semibold">
          <button
            type="button"
            onClick={() => setTab("activity")}
            className={`rounded-md px-3 py-1.5 cursor-pointer ${
              tab === "activity"
                ? "bg-[var(--ios-accent)] text-white"
                : "text-[var(--ios-label-secondary)]"
            }`}
          >
            Activity Stream ({activityMeta.total})
          </button>
          <button
            type="button"
            onClick={() => setTab("audit")}
            className={`rounded-md px-3 py-1.5 cursor-pointer ${
              tab === "audit"
                ? "bg-[var(--ios-accent)] text-white"
                : "text-[var(--ios-label-secondary)]"
            }`}
          >
            Immutable Audit ({auditMeta.total})
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Filter by action, event, email, IP…"
          className="min-h-[36px] w-64 rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] px-3 text-[13px] focus:outline-none focus:border-[var(--ios-accent)]"
        />
        {tab === "activity" ? (
          <>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter category"
              className="min-h-[36px] rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] px-2.5 text-[13px]"
            >
              <option value="all">All Categories</option>
              <option value="auth">Auth</option>
              <option value="gameplay">Gameplay</option>
              <option value="progression">Progression</option>
              <option value="wellbeing">Wellbeing</option>
              <option value="community">Community</option>
              <option value="account">Account</option>
              <option value="security">Security</option>
              <option value="system">System</option>
              <option value="admin">Admin</option>
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Filter status"
              className="min-h-[36px] rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] px-2.5 text-[13px]"
            >
              <option value="all">All Outcomes</option>
              <option value="success">Success</option>
              <option value="failure">Failure</option>
            </select>
          </>
        ) : (
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            aria-label="Filter severity"
            className="min-h-[36px] rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] px-2.5 text-[13px]"
          >
            <option value="all">All Severities</option>
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="critical">Critical</option>
          </select>
        )}
      </div>

      {tab === "activity" ? (
        <div className="rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr className="border-b border-[var(--ios-separator)] text-[11px] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
                <th className="py-2.5 px-3.5">Timestamp</th>
                <th className="py-2.5 px-3">Category / Action</th>
                <th className="py-2.5 px-3">Actor</th>
                <th className="py-2.5 px-3">Description</th>
                <th className="py-2.5 px-3">IP</th>
                <th className="py-2.5 px-3.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ios-separator)]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[var(--ios-label-secondary)]">
                    Loading activity logs…
                  </td>
                </tr>
              ) : activities.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[var(--ios-label-secondary)]">
                    No matching activity records.
                  </td>
                </tr>
              ) : (
                activities.map((item) => (
                  <tr key={item.id} className="hover:bg-[var(--ios-elevated-secondary)]/40">
                    <td className="py-2.5 px-3.5 font-mono text-[11px] text-[var(--ios-label-tertiary)] whitespace-nowrap">
                      {new Date(item.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="rounded border border-[var(--ios-glass-border)] px-1.5 py-0.5 text-[10px] font-mono mr-1.5">
                        {item.category}
                      </span>
                      <span className="font-mono font-semibold">{item.action}</span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px]">
                      {item.userEmail ?? item.actorType}
                    </td>
                    <td className="py-2.5 px-3 text-[var(--ios-label-secondary)]">
                      {item.description}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px]">
                      {item.ipAddress ?? "—"}
                    </td>
                    <td className="py-2.5 px-3.5 text-right">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-mono uppercase ${
                          item.status === "failure"
                            ? "bg-[var(--ios-red)]/15 text-[var(--ios-red)]"
                            : "bg-[var(--ios-green)]/15 text-[var(--ios-green)]"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {activityMeta.lastPage > 1 && (
            <div className="px-3.5 py-2.5 border-t border-[var(--ios-separator)] flex items-center justify-between text-[12px]">
              <span>
                Page {activityMeta.currentPage} of {activityMeta.lastPage}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={activityMeta.currentPage <= 1}
                  onClick={() => void loadActivities(activityMeta.currentPage - 1)}
                  className="rounded border border-[var(--ios-glass-border)] px-2.5 py-1 disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={activityMeta.currentPage >= activityMeta.lastPage}
                  onClick={() => void loadActivities(activityMeta.currentPage + 1)}
                  className="rounded border border-[var(--ios-glass-border)] px-2.5 py-1 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr className="border-b border-[var(--ios-separator)] text-[11px] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
                <th className="py-2.5 px-3.5">Timestamp</th>
                <th className="py-2.5 px-3">Severity / Event</th>
                <th className="py-2.5 px-3">Actor</th>
                <th className="py-2.5 px-3">Description &amp; Diff</th>
                <th className="py-2.5 px-3.5">Integrity Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ios-separator)]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[var(--ios-label-secondary)]">
                    Loading immutable audit logs…
                  </td>
                </tr>
              ) : audits.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[var(--ios-label-secondary)]">
                    No matching audit records.
                  </td>
                </tr>
              ) : (
                audits.map((item) => (
                  <tr key={item.id} className="hover:bg-[var(--ios-elevated-secondary)]/40 align-top">
                    <td className="py-2.5 px-3.5 font-mono text-[11px] text-[var(--ios-label-tertiary)] whitespace-nowrap">
                      {new Date(item.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-mono uppercase mr-1.5 ${
                          item.severity === "critical"
                            ? "bg-[var(--ios-red)]/15 text-[var(--ios-red)]"
                            : item.severity === "warning"
                              ? "bg-[var(--ios-orange)]/15 text-[var(--ios-orange)]"
                              : "bg-[var(--ios-elevated-secondary)] text-[var(--ios-label-secondary)]"
                        }`}
                      >
                        {item.severity}
                      </span>
                      <span className="font-mono font-semibold">{item.event}</span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px]">
                      {item.actorEmail ?? item.actorRole}
                    </td>
                    <td className="py-2.5 px-3 space-y-1">
                      <p className="text-[var(--ios-label-secondary)]">
                        {item.description}
                      </p>
                      {(item.beforeState || item.afterState) && (
                        <p className="font-mono text-[10px] text-[var(--ios-label-tertiary)]">
                          {item.beforeState ? `before=${JSON.stringify(item.beforeState)} ` : ""}
                          {item.afterState ? `after=${JSON.stringify(item.afterState)}` : ""}
                        </p>
                      )}
                    </td>
                    <td className="py-2.5 px-3.5 font-mono text-[10px] text-[var(--ios-label-tertiary)]">
                      {item.integrityHash.slice(0, 16)}…
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {auditMeta.lastPage > 1 && (
            <div className="px-3.5 py-2.5 border-t border-[var(--ios-separator)] flex items-center justify-between text-[12px]">
              <span>
                Page {auditMeta.currentPage} of {auditMeta.lastPage}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={auditMeta.currentPage <= 1}
                  onClick={() => void loadAudits(auditMeta.currentPage - 1)}
                  className="rounded border border-[var(--ios-glass-border)] px-2.5 py-1 disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={auditMeta.currentPage >= auditMeta.lastPage}
                  onClick={() => void loadAudits(auditMeta.currentPage + 1)}
                  className="rounded border border-[var(--ios-glass-border)] px-2.5 py-1 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
