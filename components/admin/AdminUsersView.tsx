"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ApiError,
  adminApi,
  type AdminUserDetailResponse,
  type AdminUserListItem,
} from "@/lib/api";

export function AdminUsersView() {
  const [users, setUsers] = useState<AdminUserListItem[]>([]);
  const [meta, setMeta] = useState({ currentPage: 1, lastPage: 1, total: 0 });
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [verifiedFilter, setVerifiedFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState<AdminUserDetailResponse | null>(null);
  const [statusReason, setStatusReason] = useState("");
  const [xpDelta, setXpDelta] = useState("0");
  const [xpReason, setXpReason] = useState("");
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);

  const loadUsers = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const res = await adminApi.users.list({
          q: q.trim() || undefined,
          status: statusFilter,
          verified: verifiedFilter,
          page,
        });
        setUsers(res.data);
        setMeta(res.meta);
      } finally {
        setLoading(false);
      }
    },
    [q, statusFilter, verifiedFilter]
  );

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const res = await adminApi.users.list({
          q: q.trim() || undefined,
          status: statusFilter,
          verified: verifiedFilter,
          page: 1,
        });
        if (!cancelled) {
          setUsers(res.data);
          setMeta(res.meta);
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
  }, [q, statusFilter, verifiedFilter]);

  const inspectUser = async (id: number) => {
    setActionMsg(null);
    setActionErr(null);
    try {
      const detail = await adminApi.users.show(id);
      setSelected(detail);
      setStatusReason(detail.user.suspendedReason ?? "");
    } catch (err) {
      setActionErr(
        err instanceof Error ? err.message : "Could not load user detail."
      );
    }
  };

  const handleStatusChange = async (
    nextStatus: "active" | "restricted" | "suspended"
  ) => {
    if (!selected) return;
    setActionMsg(null);
    setActionErr(null);
    try {
      await adminApi.users.updateStatus(selected.user.id, {
        status: nextStatus,
        reason: statusReason.trim() || undefined,
      });
      setActionMsg(`Account status updated to ${nextStatus}.`);
      await inspectUser(selected.user.id);
      await loadUsers(meta.currentPage);
    } catch (err) {
      setActionErr(
        err instanceof ApiError ? err.message : "Status update failed."
      );
    }
  };

  const handleAdjustXp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const delta = parseInt(xpDelta, 10);
    if (Number.isNaN(delta) || !xpReason.trim()) {
      setActionErr("Provide an XP delta and audit reason.");
      return;
    }

    setActionMsg(null);
    setActionErr(null);
    try {
      await adminApi.users.adjustProgression(selected.user.id, {
        xpDelta: delta,
        reason: xpReason.trim(),
      });
      setActionMsg("Progression adjusted and recorded in audit log.");
      setXpDelta("0");
      setXpReason("");
      await inspectUser(selected.user.id);
      await loadUsers(meta.currentPage);
    } catch (err) {
      setActionErr(
        err instanceof ApiError ? err.message : "Progression update failed."
      );
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">Users</h1>
          <p className="text-[13px] text-[var(--ios-label-secondary)]">
            {meta.total.toLocaleString()} total accounts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, email, handle…"
            className="min-h-[36px] w-56 rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] px-3 text-[13px] focus:outline-none focus:border-[var(--ios-accent)]"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="min-h-[36px] rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] px-2.5 text-[13px]"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="restricted">Restricted</option>
            <option value="suspended">Suspended</option>
          </select>
          <select
            value={verifiedFilter}
            onChange={(e) => setVerifiedFilter(e.target.value)}
            aria-label="Filter by verification"
            className="min-h-[36px] rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] px-2.5 text-[13px]"
          >
            <option value="all">All Emails</option>
            <option value="true">Verified</option>
            <option value="false">Unverified</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div
          className={`${
            selected ? "xl:col-span-7" : "xl:col-span-12"
          } rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] overflow-x-auto`}
        >
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[var(--ios-separator)] text-[11px] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
                <th className="py-2.5 px-3.5">User</th>
                <th className="py-2.5 px-3">Role / Status</th>
                <th className="py-2.5 px-3">Progress</th>
                <th className="py-2.5 px-3">Sessions</th>
                <th className="py-2.5 px-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ios-separator)]">
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-[var(--ios-label-secondary)]"
                  >
                    Loading users…
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-[var(--ios-label-secondary)]"
                  >
                    No accounts match your current filters.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr
                    key={u.id}
                    className="hover:bg-[var(--ios-elevated-secondary)]/50"
                  >
                    <td className="py-2.5 px-3.5">
                      <p className="font-medium">{u.name}</p>
                      <p className="text-[11px] font-mono text-[var(--ios-label-secondary)]">
                        {u.email}
                      </p>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded border border-[var(--ios-glass-border)] px-1.5 py-0.5 text-[10px] font-mono">
                          {u.role}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-mono uppercase ${
                            u.status === "suspended"
                              ? "bg-[var(--ios-red)]/15 text-[var(--ios-red)]"
                              : u.status === "restricted"
                                ? "bg-[var(--ios-orange)]/15 text-[var(--ios-orange)]"
                                : "bg-[var(--ios-green)]/15 text-[var(--ios-green)]"
                          }`}
                        >
                          {u.status}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[12px]">
                      Lv.{u.level} · {u.xp} XP
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[12px]">
                      {u.gameSessionsCount}
                    </td>
                    <td className="py-2.5 px-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => void inspectUser(u.id)}
                        className="rounded-md border border-[var(--ios-glass-border)] bg-[var(--ios-elevated-secondary)] px-2.5 py-1 text-[12px] font-medium hover:border-[var(--ios-accent)] cursor-pointer"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {meta.lastPage > 1 && (
            <div className="px-3.5 py-2.5 border-t border-[var(--ios-separator)] flex items-center justify-between text-[12px]">
              <span className="text-[var(--ios-label-secondary)]">
                Page {meta.currentPage} of {meta.lastPage}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={meta.currentPage <= 1}
                  onClick={() => void loadUsers(meta.currentPage - 1)}
                  className="rounded border border-[var(--ios-glass-border)] px-2.5 py-1 disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={meta.currentPage >= meta.lastPage}
                  onClick={() => void loadUsers(meta.currentPage + 1)}
                  className="rounded border border-[var(--ios-glass-border)] px-2.5 py-1 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        {selected && (
          <section className="xl:col-span-5 rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-4 space-y-4">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[var(--ios-separator)]">
              <div>
                <h2 className="text-[16px] font-bold">{selected.user.name}</h2>
                <p className="text-[12px] font-mono text-[var(--ios-label-secondary)]">
                  {selected.user.email} · {selected.user.handle}
                </p>
                <p className="text-[11px] text-[var(--ios-label-tertiary)] mt-1">
                  Active sessions: {selected.user.activeSessionsCount} · Last IP:{" "}
                  {selected.user.lastLoginIp ?? "—"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-[12px] text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)] cursor-pointer"
              >
                Close
              </button>
            </div>

            {actionErr && (
              <p className="rounded border border-[var(--ios-red)]/35 bg-[var(--ios-red)]/10 px-3 py-2 text-[12px] text-[var(--ios-red)]">
                {actionErr}
              </p>
            )}
            {actionMsg && (
              <p className="rounded border border-[var(--ios-green)]/35 bg-[var(--ios-green)]/10 px-3 py-2 text-[12px] text-[var(--ios-green)]">
                {actionMsg}
              </p>
            )}

            <div className="space-y-2">
              <p className="text-[12px] font-semibold text-[var(--ios-label-secondary)]">
                Account Status Control
              </p>
              <input
                type="text"
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
                placeholder="Reason (optional for active, recommended for suspend)"
                className="w-full min-h-[36px] rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated-secondary)] px-3 text-[12px]"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleStatusChange("active")}
                  className="rounded-md bg-[var(--ios-green)]/15 text-[var(--ios-green)] border border-[var(--ios-green)]/30 px-3 py-1.5 text-[12px] font-semibold cursor-pointer"
                >
                  Activate
                </button>
                <button
                  type="button"
                  onClick={() => void handleStatusChange("restricted")}
                  className="rounded-md bg-[var(--ios-orange)]/15 text-[var(--ios-orange)] border border-[var(--ios-orange)]/30 px-3 py-1.5 text-[12px] font-semibold cursor-pointer"
                >
                  Restrict
                </button>
                <button
                  type="button"
                  onClick={() => void handleStatusChange("suspended")}
                  className="rounded-md bg-[var(--ios-red)]/15 text-[var(--ios-red)] border border-[var(--ios-red)]/30 px-3 py-1.5 text-[12px] font-semibold cursor-pointer"
                >
                  Suspend
                </button>
              </div>
            </div>

            <form
              onSubmit={handleAdjustXp}
              className="space-y-2 pt-3 border-t border-[var(--ios-separator)]"
            >
              <p className="text-[12px] font-semibold text-[var(--ios-label-secondary)]">
                Audited XP Adjustment
              </p>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  value={xpDelta}
                  onChange={(e) => setXpDelta(e.target.value)}
                  placeholder="XP delta"
                  className="min-h-[36px] rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated-secondary)] px-2.5 text-[12px] font-mono"
                />
                <input
                  type="text"
                  value={xpReason}
                  onChange={(e) => setXpReason(e.target.value)}
                  placeholder="Audit reason"
                  className="col-span-2 min-h-[36px] rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated-secondary)] px-2.5 text-[12px]"
                />
              </div>
              <button
                type="submit"
                className="rounded-md bg-[var(--ios-accent)] text-white px-3 py-1.5 text-[12px] font-semibold cursor-pointer"
              >
                Apply Adjustment
              </button>
            </form>

            <div className="space-y-2 pt-3 border-t border-[var(--ios-separator)]">
              <p className="text-[12px] font-semibold text-[var(--ios-label-secondary)]">
                Recent Game Sessions ({selected.recentGameSessions.length})
              </p>
              {selected.recentGameSessions.length === 0 ? (
                <p className="text-[12px] text-[var(--ios-label-tertiary)]">
                  No completed sessions.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto text-[12px]">
                  {selected.recentGameSessions.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between rounded bg-[var(--ios-elevated-secondary)] px-2.5 py-1.5"
                    >
                      <span>
                        {s.gameTitle} ({s.mode})
                      </span>
                      <span className="font-mono">
                        {s.score} pts · +{s.xpEarned} XP
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2 pt-3 border-t border-[var(--ios-separator)]">
              <p className="text-[12px] font-semibold text-[var(--ios-label-secondary)]">
                Recent Account Activity ({selected.recentActivities.length})
              </p>
              {selected.recentActivities.length === 0 ? (
                <p className="text-[12px] text-[var(--ios-label-tertiary)]">
                  No activity records.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-44 overflow-y-auto text-[11px]">
                  {selected.recentActivities.map((a) => (
                    <div
                      key={a.id}
                      className="rounded bg-[var(--ios-elevated-secondary)] px-2.5 py-1.5"
                    >
                      <div className="flex justify-between font-mono">
                        <span>{a.action}</span>
                        <span className="text-[var(--ios-label-tertiary)]">
                          {a.ipAddress ?? "—"}
                        </span>
                      </div>
                      <p className="text-[var(--ios-label-secondary)] mt-0.5">
                        {a.description}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
