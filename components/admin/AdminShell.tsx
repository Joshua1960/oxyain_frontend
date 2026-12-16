"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { adminApi, type ApiUserProfile } from "@/lib/api";
import { OxyainLogo } from "@/components/brand/OxyainLogo";
import {
  SFBoltIcon,
  SFChartBarIcon,
  SFGameControllerIcon,
  SFShieldCheckIcon,
  SFUsersIcon,
} from "@/components/icons/SFSymbols";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", Icon: SFChartBarIcon },
  { href: "/admin/users", label: "Users", Icon: SFUsersIcon },
  { href: "/admin/activity", label: "Activity & Audit", Icon: SFBoltIcon },
  { href: "/admin/games", label: "Games & Content", Icon: SFGameControllerIcon },
  { href: "/admin/settings", label: "Settings & 2FA", Icon: SFShieldCheckIcon },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [adminUser, setAdminUser] = useState<ApiUserProfile | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const checkAuth = async () => {
      try {
        const res = await adminApi.auth.me();
        if (cancelled) return;
        if (!res.authenticated || !res.isSuperAdmin || !res.twoFactorVerified) {
          router.replace("/admin/login");
          return;
        }
        setAdminUser(res.user);
      } catch {
        if (!cancelled) {
          router.replace("/admin/login");
        }
      } finally {
        if (!cancelled) {
          setChecking(false);
        }
      }
    };

    void checkAuth();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await adminApi.auth.logout();
    } catch {
      // Ignore network errors on logout
    } finally {
      router.replace("/admin/login");
    }
  };

  if (checking || !adminUser) {
    return (
      <div className="min-h-screen bg-[var(--ios-bg-app)] text-[var(--ios-label)] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-[13px] text-[var(--ios-label-secondary)]">
          <span className="h-4 w-4 rounded-full border-2 border-[var(--ios-accent)]/30 border-t-[var(--ios-accent)] animate-spin" />
          <span>Verifying Super Admin session…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--ios-bg-app)] text-[var(--ios-label)] flex flex-col md:flex-row">
      <aside className="md:w-60 shrink-0 bg-[var(--ios-bg-sidebar)] border-b md:border-b-0 md:border-r border-[var(--ios-separator)] flex flex-col">
        <div className="px-4 h-14 border-b border-[var(--ios-separator)] flex items-center justify-between">
          <Link href="/admin" className="inline-flex items-center gap-2">
            <OxyainLogo className="text-[16px] font-extrabold tracking-[0.02em]" />
            <span className="rounded border border-[var(--ios-separator)] px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-wider text-[var(--ios-label-secondary)]">
              Admin
            </span>
          </Link>
        </div>

        <nav
          aria-label="Super Admin navigation"
          className="p-2 flex md:flex-col gap-1 overflow-x-auto md:overflow-visible"
        >
          {NAV_ITEMS.map(({ href, label, Icon }) => {
            const active =
              href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`inline-flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium whitespace-nowrap transition-colors ${
                  active
                    ? "bg-[var(--ios-elevated-secondary)] text-[var(--ios-label)] border border-[var(--ios-glass-border)]"
                    : "text-[var(--ios-label-secondary)] hover:bg-[var(--ios-elevated)] hover:text-[var(--ios-label)]"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0 text-[var(--ios-accent)]" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:block mt-auto p-3 border-t border-[var(--ios-separator)] space-y-2 text-[12px]">
          <div className="px-1">
            <p className="font-semibold text-[var(--ios-label)] truncate">
              {adminUser.name}
            </p>
            <p className="text-[11px] font-mono text-[var(--ios-label-tertiary)] truncate">
              {adminUser.email}
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--ios-green)] px-1">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--ios-green)]" />
            <span>2FA Verified Session</span>
          </div>
          <div className="flex gap-2 pt-1">
            <Link
              href="/dashboard"
              className="flex-1 text-center rounded-lg border border-[var(--ios-glass-border)] py-1.5 text-[12px] font-medium text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
            >
              App
            </Link>
            <button
              type="button"
              disabled={signingOut}
              onClick={() => void handleLogout()}
              className="flex-1 rounded-lg bg-[var(--ios-elevated)] hover:bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] py-1.5 text-[12px] font-medium text-[var(--ios-label)] cursor-pointer"
            >
              {signingOut ? "…" : "Sign Out"}
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 border-b border-[var(--ios-separator)] px-4 sm:px-6 flex items-center justify-between gap-3 bg-[var(--ios-bg-app)]">
          <span className="text-[12px] font-mono text-[var(--ios-label-secondary)] truncate">
            OXYAIN Super Admin Console
          </span>
          <div className="flex items-center gap-3 md:hidden">
            <Link
              href="/dashboard"
              className="text-[12px] font-medium text-[var(--ios-accent)]"
            >
              App
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="text-[12px] font-medium text-[var(--ios-label-secondary)] cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1360px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
