"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { OxyainLogo } from "@/components/brand/OxyainLogo";
import { IOSTabBar } from "@/components/navigation/IOSTabBar";
import {
  SFArrowUpRightIcon,
  SFBoltIcon,
  SFBooksIcon,
  SFBrainIcon,
  SFChevronRightIcon,
  SFHouseIcon,
  SFMoonIcon,
  SFPersonIcon,
  SFSidebarIcon,
  SFSunIcon,
} from "@/components/icons/SFSymbols";

interface DashboardShellProps {
  children: React.ReactNode;
  pageTitle?: string;
}

interface SidebarLink {
  href: string;
  label: string;
  Icon: (props: { className?: string }) => React.ReactElement;
  hasChevron?: boolean;
  external?: boolean;
}

const PRIMARY_SIDEBAR_LINKS: SidebarLink[] = [
  {
    href: "/dashboard",
    label: "Home",
    Icon: SFHouseIcon,
  },
  {
    href: "/play",
    label: "3D Racing Games",
    Icon: SFBoltIcon,
  },
  {
    href: "/games/logic-memory",
    label: "Logic & Memory Games",
    Icon: SFBrainIcon,
  },
  {
    href: "/games/subject",
    label: "Subject Games",
    Icon: SFBooksIcon,
  },
];

const REWARDS_SIDEBAR_LINKS: SidebarLink[] = [
  {
    href: "/profile",
    label: "Profile",
    Icon: SFPersonIcon,
  },
  // {
  //   href: "/challenges",
  //   label: "Challenges",
  //   Icon: SFTrophyIcon,
  //   hasChevron: false,
  // },
  // {
  //   href: "/mastery",
  //   label: "Mastery Club",
  //   Icon: SFSparklesIcon,
  //   hasChevron: false,
  // },
];

const INSIDE_OXYAIN_LINKS: SidebarLink[] = [
  // {
  //   href: "/invite",
  //   label: "Invite Friends",
  //   Icon: SFUsersIcon,
  //   external: false,
  //   hasChevron: false,
  // },
  // {
  //   href: "/teams",
  //   label: "School Teams",
  //   Icon: SFChartBarIcon,
  //   external: false,
  //   hasChevron: true,
  // },
  // {
  //   href: "/wellbeing",
  //   label: "Healthy Play",
  //   Icon: SFShieldCheckIcon,
  //   external: false,
  //   hasChevron: false,
  // },
  // {
  //   href: "/blog",
  //   label: "Learning Blog",
  //   Icon: SFBrainIcon,
  //   external: false,
  //   hasChevron: false,
  // },
  // {
  //   href: "/community",
  //   label: "Community",
  //   Icon: SFChatBubbleIcon,
  //   external: true,
  //   hasChevron: false,
  // },
];

export function DashboardShell({ children }: DashboardShellProps) {
  const pathname = usePathname();
  const {
    theme,
    toggleTheme,
    user,
    resendVerificationEmail,
    offlineSimulated,
    setOfflineSimulated,
  } = useOxyain();

  const [collapsed, setCollapsed] = useState(false);
  const [resendStatus, setResendStatus] = useState<"idle" | "sending" | "sent">(
    "idle",
  );

  const renderSidebarContent = (isCompact: boolean) => (
    <div className="flex flex-col h-full">
      {/* Top Bar of Sidebar */}
      <div
        className={`flex items-center gap-2 px-3 py-3 border-b border-[var(--ios-separator)] ${
          isCompact ? "justify-center" : "justify-between"
        }`}
      >
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          className="ios-touch inline-flex items-center justify-center gap-1 rounded-xl text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)] hover:bg-[var(--ios-elevated)] transition-colors cursor-pointer shrink-0 min-w-0"
        >
          <SFSidebarIcon className="w-5 h-5 shrink-0" />
          {!isCompact && (
            <span className="inline-flex items-center font-display font-extrabold tracking-[0.02em] text-[17px] text-[var(--ios-label)] px-1">
              <OxyainLogo />
            </span>
          )}
        </button>

        {/* {!isCompact && !isMobileSheet && (
          <div className="flex items-center gap-1 rounded-xl bg-[var(--ios-elevated)] p-1 border border-[var(--ios-glass-border)]">
            <Link
              href="/dashboard"
              aria-label="Dashboard Home"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                pathname === "/dashboard"
                  ? "bg-white text-[#0B1620] shadow-sm"
                  : "text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
              }`}
            >
              <SFHouseIcon className="w-4 h-4" />
            </Link>
            <Link
              href="/games"
              aria-label="Games Library"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                pathname.startsWith("/games")
                  ? "bg-white text-[#0B1620] shadow-sm"
                  : "text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
              }`}
            >
              <SFGameControllerIcon className="w-4 h-4" />
            </Link>
            <Link
              href="/subjects"
              aria-label="Subjects Explorer"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                pathname.startsWith("/subjects")
                  ? "bg-white text-[#0B1620] shadow-sm"
                  : "text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
              }`}
            >
              <SFBooksIcon className="w-4 h-4" />
            </Link>
          </div>
        )} */}


      </div>

      {/* Scrollable Navigation Sections */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5 no-scrollbar">
        {/* Primary Modes */}
        <div className="space-y-1">
          {PRIMARY_SIDEBAR_LINKS.map(({ href, label, Icon, hasChevron }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                title={isCompact ? label : undefined}
                className={`ios-touch flex items-center ${isCompact ? "justify-center" : "justify-between"} gap-2.5 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors ${
                  active
                    ? "bg-[var(--ios-elevated-secondary)] text-[var(--ios-label)]"
                    : "text-[var(--ios-label-secondary)] hover:bg-[var(--ios-elevated)] hover:text-[var(--ios-label)]"
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  {!isCompact && <span className="truncate">{label}</span>}
                </span>
                {!isCompact && hasChevron && (
                  <SFChevronRightIcon className="w-3.5 h-3.5 opacity-55 shrink-0" />
                )}
              </Link>
            );
          })}
        </div>

        {/* Rewards & Growth */}
        <div>
          {!isCompact && (
            <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
              Account
            </p>
          )}
          <div className="space-y-1 rounded-2xl bg-[var(--ios-elevated)]/55 p-1 border border-[var(--ios-glass-border)]">
            {REWARDS_SIDEBAR_LINKS.map(({ href, label, Icon, hasChevron }) => {
              const active =
                pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                    title={isCompact ? label : undefined}
                  className={`ios-touch flex items-center ${isCompact ? "justify-center" : "justify-between"} gap-2.5 rounded-xl px-2.5 py-2 text-[14px] font-medium transition-colors ${
                    active
                      ? "bg-[var(--ios-elevated-secondary)] text-[var(--ios-label)]"
                      : "text-[var(--ios-label-secondary)] hover:bg-[var(--ios-elevated-secondary)]/60 hover:text-[var(--ios-label)]"
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                    {!isCompact && <span className="truncate">{label}</span>}
                  </span>
                  {!isCompact && hasChevron && (
                    <SFChevronRightIcon className="w-3.5 h-3.5 opacity-55 shrink-0" />
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Inside Oxyain */}
        {INSIDE_OXYAIN_LINKS.length > 0 && (
        <div>
          {!isCompact && (
            <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
              Inside Oxyain
            </p>
          )}
          <div className="space-y-1 rounded-2xl bg-[var(--ios-elevated)]/55 p-1 border border-[var(--ios-glass-border)]">
            {INSIDE_OXYAIN_LINKS.map(
              ({ href, label, Icon, external, hasChevron }) => {
                const active =
                  pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <Link
                    key={href}
                    href={href}
                        title={isCompact ? label : undefined}
                    className={`ios-touch flex items-center ${isCompact ? "justify-center" : "justify-between"} gap-2.5 rounded-xl px-2.5 py-2 text-[14px] font-medium transition-colors ${
                      active
                        ? "bg-[var(--ios-elevated-secondary)] text-[var(--ios-label)]"
                        : "text-[var(--ios-label-secondary)] hover:bg-[var(--ios-elevated-secondary)]/60 hover:text-[var(--ios-label)]"
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon className="w-[18px] h-[18px] shrink-0" />
                      {!isCompact && <span className="truncate">{label}</span>}
                    </span>
                    {!isCompact && hasChevron && (
                      <SFChevronRightIcon className="w-3.5 h-3.5 opacity-55 shrink-0" />
                    )}
                    {!isCompact && external && (
                      <SFArrowUpRightIcon className="w-3.5 h-3.5 opacity-55 shrink-0" />
                    )}
                  </Link>
                );
              },
            )}
          </div>
        </div>
        )}
      </div>

      {/* Bottom Controls: Appearance (Light/Dark) + Landing Link */}
      <div className="p-2.5 border-t border-[var(--ios-separator)] space-y-2">
        <button
          type="button"
          onClick={toggleTheme}
          title={isCompact ? "Toggle Light/Dark Appearance" : undefined}
          className={`ios-touch w-full flex items-center ${isCompact ? "justify-center" : "justify-between"} gap-2 rounded-xl bg-[var(--ios-elevated)] hover:bg-[var(--ios-elevated-secondary)] px-3 py-2 text-[13px] font-semibold text-[var(--ios-label)] transition-colors cursor-pointer`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            {theme === "dark" ? (
              <SFMoonIcon className="w-4 h-4 text-[var(--ios-accent)] shrink-0" />
            ) : (
              <SFSunIcon className="w-4 h-4 text-[var(--ios-accent)] shrink-0" />
            )}
            {!isCompact && (
              <span className="truncate">
                {theme === "dark" ? "Dark Mode" : "Light Mode"}
              </span>
            )}
          </span>
          {!isCompact && (
            <span className="text-[11px] font-medium text-[var(--ios-label-tertiary)]">
              Switch
            </span>
          )}
        </button>

        {/* {!isCompact && (
          <Link
            href="/"
            onClick={() => setMobileSheetOpen(false)}
            className="ios-touch w-full flex items-center justify-center rounded-xl border border-[var(--ios-glass-border)] text-[13px] font-medium text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)] py-2"
          >
            ← Home
          </Link>
        )} */}
      </div>
    </div>
  );

  return (
    <div
      style={
        {
          "--oxyain-sidebar-w": collapsed ? "76px" : "244px",
        } as React.CSSProperties
      }
      className="min-h-dvh oxyain-gamified-bg text-[var(--ios-label)] flex flex-col lg:flex-row"
    >
      {/* Desktop Split Sidebar (lg and up) */}
      <aside
        aria-label="Oxyain Application Sidebar"
        className={`hidden lg:flex flex-col shrink-0 sticky top-0 z-50 h-dvh bg-[var(--ios-bg-sidebar)] border-r border-[var(--ios-separator)] transition-[width] duration-300 ios-spring ${
          collapsed ? "w-[76px]" : "w-[244px]"
        }`}
      >
        {renderSidebarContent(collapsed)}
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col pb-[calc(76px+env(safe-area-inset-bottom))] lg:pb-10">
        {/* Minimal Mobile & Tablet Brand Header (Logo + theme toggle; bottom tab bar handles nav) */}
        <header className="lg:hidden sticky top-0 z-30 pt-[env(safe-area-inset-top)] bg-[var(--ios-bg-app)]/85 backdrop-blur-2xl border-b border-[var(--ios-separator)]">
          <div className="mx-auto max-w-[1220px] ios-px-responsive h-14 flex items-center justify-between gap-3">
            <Link
              href="/dashboard"
              aria-label="Oxyain Home"
              className="ios-touch inline-flex items-center text-[18px] font-extrabold text-[var(--ios-label)] shrink-0"
            >
              <OxyainLogo />
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
              }
              className="ios-touch inline-flex items-center justify-center rounded-full bg-[var(--ios-elevated)] hover:bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] text-[var(--ios-accent)] transition-transform duration-200 ios-spring active:scale-90 cursor-pointer shrink-0"
            >
              {theme === "dark" ? (
                <SFMoonIcon className="w-[18px] h-[18px]" />
              ) : (
                <SFSunIcon className="w-[18px] h-[18px]" />
              )}
            </button>
          </div>
        </header>

        {/* Offline Recovery Banner */}
        {offlineSimulated && (
          <div
            role="alert"
            className="mx-auto w-full max-w-[1220px] ios-px-responsive pt-3"
          >
            <div className="rounded-2xl bg-[var(--ios-accent-tint)] border border-[var(--ios-accent)]/35 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[13px] font-medium text-[var(--ios-label)]">
                Offline — cached games stay playable.
              </p>
              <button
                type="button"
                onClick={() => setOfflineSimulated(false)}
                className="rounded-full bg-[var(--ios-accent)] text-white px-4 py-1.5 text-[12px] font-semibold cursor-pointer min-h-[44px]"
              >
                Reconnect
              </button>
            </div>
          </div>
        )}

        {/* Email Verification Banner */}
        {user.isSignedIn &&
          !user.emailVerified &&
          pathname !== "/verify-email" && (
            <div
              role="status"
              className="mx-auto w-full max-w-[1220px] ios-px-responsive pt-3"
            >
              <div className="rounded-2xl bg-[var(--ios-elevated)] border border-[var(--ios-accent)]/35 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-[13px] font-medium text-[var(--ios-label)]">
                  Verify{" "}
                  <span className="font-semibold">
                    {user.email || "your email"}
                  </span>{" "}
                  to secure your account and sync across devices.
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={resendStatus !== "idle"}
                    onClick={() => {
                      setResendStatus("sending");
                      void resendVerificationEmail()
                        .then(() => setResendStatus("sent"))
                        .catch(() => setResendStatus("idle"));
                    }}
                    className="rounded-full bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] text-[var(--ios-label)] px-3.5 py-1.5 text-[12px] font-semibold cursor-pointer min-h-[44px] disabled:opacity-60"
                  >
                    {resendStatus === "sending"
                      ? "Sending..."
                      : resendStatus === "sent"
                        ? "Email Sent"
                        : "Resend"}
                  </button>
                  <Link
                    href="/verify-email"
                    className="rounded-full bg-[var(--ios-accent)] text-white px-4 py-1.5 text-[12px] font-semibold min-h-[44px] inline-flex items-center"
                  >
                    Verify Email
                  </Link>
                </div>
              </div>
            </div>
          )}

        {/* Main View Content */}
        <main className="ios-type-scale flex-1 mx-auto w-full max-w-[1220px] ios-px-responsive pt-6 pb-5 sm:pt-8 sm:pb-7">
          {children}
        </main>
      </div>

      <IOSTabBar hideAt="lg" />
    </div>
  );
}
