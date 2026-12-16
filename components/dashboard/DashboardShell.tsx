"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { IOSTabBar } from "@/components/navigation/IOSTabBar";
import { OxyainLogo } from "@/components/brand/OxyainLogo";
import {
  SFArrowUpRightIcon,
  SFBoltIcon,
  SFBooksIcon,
  SFBrainIcon,
  SFChartBarIcon,
  SFChatBubbleIcon,
  SFChevronRightIcon,
  SFFlameIcon,
  SFGameControllerIcon,
  SFHouseIcon,
  SFInfoCircleIcon,
  SFMoonIcon,
  SFPersonIcon,
  SFSearchIcon,
  SFShieldCheckIcon,
  SFSidebarIcon,
  SFSparklesIcon,
  SFSunIcon,
  SFTrophyIcon,
  SFUsersIcon,
  SFXMarkIcon,
} from "@/components/icons/SFSymbols";

interface DashboardShellProps {
  children: React.ReactNode;
  pageTitle?: string;
}

const PRIMARY_SIDEBAR_LINKS = [
  {
    href: "/play",
    label: "3D Arena",
    Icon: SFBoltIcon,
    hasChevron: true,
  },
  {
    href: "/games",
    label: "Arcade Games",
    Icon: SFGameControllerIcon,
    hasChevron: true,
  },
  {
    href: "/subjects",
    label: "Subject Quests",
    Icon: SFBooksIcon,
    hasChevron: true,
  },
];

const REWARDS_SIDEBAR_LINKS = [
  {
    href: "/streaks",
    label: "Daily Streaks",
    Icon: SFFlameIcon,
    hasChevron: true,
  },
  {
    href: "/challenges",
    label: "Challenges",
    Icon: SFTrophyIcon,
    hasChevron: false,
  },
  {
    href: "/mastery",
    label: "Mastery Club",
    Icon: SFSparklesIcon,
    hasChevron: false,
  },
];

const INSIDE_OXYAIN_LINKS = [
  {
    href: "/invite",
    label: "Invite Friends",
    Icon: SFUsersIcon,
    external: false,
    hasChevron: false,
  },
  {
    href: "/teams",
    label: "School Teams",
    Icon: SFChartBarIcon,
    external: false,
    hasChevron: true,
  },
  {
    href: "/wellbeing",
    label: "Healthy Play",
    Icon: SFShieldCheckIcon,
    external: false,
    hasChevron: false,
  },
  {
    href: "/blog",
    label: "Learning Blog",
    Icon: SFBrainIcon,
    external: false,
    hasChevron: false,
  },
  {
    href: "/community",
    label: "Community",
    Icon: SFChatBubbleIcon,
    external: true,
    hasChevron: false,
  },
  {
    href: "/support",
    label: "Live Tutor",
    Icon: SFInfoCircleIcon,
    external: false,
    hasChevron: false,
  },
];

export function DashboardShell({ children }: DashboardShellProps) {
  const pathname = usePathname();
  const {
    theme,
    toggleTheme,
    user,
    signOutDemo,
    resendVerificationEmail,
    setSpotlightOpen,
    offlineSimulated,
    setOfflineSimulated,
  } = useOxyain();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [resendStatus, setResendStatus] = useState<"idle" | "sending" | "sent">("idle");

  const renderSidebarContent = (isCompact: boolean, isMobileSheet = false) => (
    <div className="flex flex-col h-full">
      {/* Top Bar of Sidebar (Image 2 style: collapse icon + 3 top tab pills) */}
      <div className="flex items-center justify-between gap-2 px-3 py-3 border-b border-[var(--ios-separator)]">
        {!isMobileSheet ? (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="ios-touch inline-flex items-center justify-center rounded-xl text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)] hover:bg-[var(--ios-elevated)] transition-colors cursor-pointer shrink-0"
          >
            <SFSidebarIcon className="w-5 h-5" />
          </button>
        ) : (
          <span className="inline-flex items-center font-display font-extrabold tracking-[0.02em] text-[17px] text-[var(--ios-label)] px-1">
            <OxyainLogo />
          </span>
        )}

        {!isCompact && !isMobileSheet && (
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
        )}

        {isMobileSheet && (
          <button
            type="button"
            onClick={() => setMobileSheetOpen(false)}
            aria-label="Close navigation menu"
            className="ios-touch inline-flex items-center justify-center rounded-full text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)] cursor-pointer"
          >
            <SFXMarkIcon className="w-5 h-5" />
          </button>
        )}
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
                onClick={() => setMobileSheetOpen(false)}
                title={isCompact ? label : undefined}
                className={`ios-touch flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors ${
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
              Rewards
            </p>
          )}
          <div className="space-y-1 rounded-2xl bg-[var(--ios-elevated)]/55 p-1 border border-[var(--ios-glass-border)]">
            {REWARDS_SIDEBAR_LINKS.map(({ href, label, Icon, hasChevron }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileSheetOpen(false)}
                  title={isCompact ? label : undefined}
                  className={`ios-touch flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-[14px] font-medium transition-colors ${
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
        <div>
          {!isCompact && (
            <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
              Inside Oxyain
            </p>
          )}
          <div className="space-y-1 rounded-2xl bg-[var(--ios-elevated)]/55 p-1 border border-[var(--ios-glass-border)]">
            {INSIDE_OXYAIN_LINKS.map(
              ({ href, label, Icon, external, hasChevron }) => {
                const active = pathname === href || pathname.startsWith(`${href}/`);
                return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileSheetOpen(false)}
                  title={isCompact ? label : undefined}
                  className={`ios-touch flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-[14px] font-medium transition-colors ${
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
              }
            )}
          </div>
        </div>
      </div>

      {/* Bottom Controls: Appearance (Light/Dark) + Landing Link */}
      <div className="p-2.5 border-t border-[var(--ios-separator)] space-y-2">
        <button
          type="button"
          onClick={toggleTheme}
          title={isCompact ? "Toggle Light/Dark Appearance" : undefined}
          className="ios-touch w-full flex items-center justify-between gap-2 rounded-xl bg-[var(--ios-elevated)] hover:bg-[var(--ios-elevated-secondary)] px-3 py-2 text-[13px] font-semibold text-[var(--ios-label)] transition-colors cursor-pointer"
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

        {!isCompact && (
          <Link
            href="/"
            onClick={() => setMobileSheetOpen(false)}
            className="ios-touch w-full flex items-center justify-center rounded-xl border border-[var(--ios-glass-border)] text-[13px] font-medium text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)] py-2"
          >
            ← Home
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--ios-bg-app)] text-[var(--ios-label)] flex flex-col md:flex-row">
      {/* Desktop / iPad Split Sidebar */}
      <aside
        aria-label="Oxyain Application Sidebar"
        className={`hidden md:flex flex-col shrink-0 sticky top-0 h-screen bg-[var(--ios-bg-sidebar)] border-r border-[var(--ios-separator)] transition-[width] duration-300 ios-spring ${
          collapsed ? "w-[74px]" : "w-[244px]"
        }`}
      >
        {renderSidebarContent(collapsed)}
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col pb-24 md:pb-10">
        {/* Top App Bar (Image 2 Top Bar) */}
        <header className="sticky top-0 z-30 pt-safe bg-[var(--ios-bg-app)]/85 backdrop-blur-2xl border-b border-[var(--ios-separator)]">
          <div className="mx-auto max-w-[1220px] ios-px-responsive h-16 flex items-center justify-between gap-2">
            {/* Left: Mobile Sheet Trigger + Brand Wordmark */}
            <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileSheetOpen(true)}
                aria-label="Open Oxyain menu"
                className="md:hidden ios-touch inline-flex items-center justify-center rounded-xl text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)] hover:bg-[var(--ios-elevated)] cursor-pointer shrink-0"
              >
                <SFSidebarIcon className="w-5 h-5" />
              </button>

              <Link
                href="/"
                aria-label="Oxyain Home"
                className="ios-touch inline-flex items-center font-display font-extrabold tracking-[0.02em] text-[15px] xxs:text-[17px] xs:text-[19px] sm:text-[21px] text-[var(--ios-label)] shrink-0"
              >
                <OxyainLogo />
              </Link>
            </div>

            {/* Right: Search Trigger + Sign In / Register (or User XP Pill) */}
            <div className="flex items-center gap-1 xs:gap-1.5 sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setSpotlightOpen(true)}
                aria-label="Open Spotlight Search"
                className="ios-touch inline-flex items-center justify-center rounded-full bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)] cursor-pointer"
              >
                <SFSearchIcon className="w-[18px] h-[18px]" />
              </button>

              {user.isSignedIn ? (
                <div className="flex items-center gap-1.5">
                  <Link
                    href="/challenges"
                    className="ios-touch inline-flex items-center gap-1.5 rounded-full bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-3 py-1.5 text-[12px] sm:text-[13px] font-semibold text-[var(--ios-label)]"
                  >
                    <SFFlameIcon className="w-4 h-4 text-[var(--ios-accent)]" />
                    <span className="hidden xs:inline">{user.xp} XP</span>
                    <span className="xs:hidden">Lv.{user.level}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={signOutDemo}
                    aria-label="Sign out"
                    title="Sign out"
                    className="ios-touch inline-flex items-center justify-center rounded-full bg-[var(--ios-accent)]/15 text-[var(--ios-accent)] px-3 text-[12px] font-semibold cursor-pointer"
                  >
                    <SFPersonIcon className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <>
                  <Link
                    href="/auth?mode=signin"
                    className="hidden xs:inline-flex items-center justify-center rounded-xl bg-[var(--ios-elevated-secondary)] hover:opacity-90 text-[var(--ios-label)] font-semibold text-[12px] sm:text-[14px] px-3 sm:px-4 min-h-[40px] sm:min-h-[42px] whitespace-nowrap transition-opacity active:scale-95"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/auth?mode=signup"
                    className="inline-flex items-center justify-center rounded-xl bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold text-[11px] xs:text-[12px] sm:text-[14px] px-2.5 xs:px-3 sm:px-4 min-h-[40px] sm:min-h-[42px] whitespace-nowrap shadow-sm transition-transform active:scale-95"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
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
                className="rounded-full bg-[var(--ios-accent)] text-white px-4 py-1.5 text-[12px] font-semibold cursor-pointer min-h-[36px]"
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
                    className="rounded-full bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] text-[var(--ios-label)] px-3.5 py-1.5 text-[12px] font-semibold cursor-pointer min-h-[34px] disabled:opacity-60"
                  >
                    {resendStatus === "sending"
                      ? "Sending..."
                      : resendStatus === "sent"
                        ? "Email Sent"
                        : "Resend"}
                  </button>
                  <Link
                    href="/verify-email"
                    className="rounded-full bg-[var(--ios-accent)] text-white px-4 py-1.5 text-[12px] font-semibold min-h-[34px] inline-flex items-center"
                  >
                    Verify Email
                  </Link>
                </div>
              </div>
            </div>
          )}

        {/* Main View Content */}
        <main className="flex-1 mx-auto w-full max-w-[1220px] ios-px-responsive py-5 sm:py-6">
          {children}
        </main>
      </div>

      {/* Mobile iOS Slide-Over Sheet for Sidebar Links */}
      {mobileSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Oxyain Navigation Drawer"
          className="md:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            className="w-[82vw] max-w-[300px] h-full bg-[var(--ios-bg-sidebar)] border-r border-[var(--ios-separator)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent(false, true)}
          </div>
        </div>
      )}

      <IOSTabBar />
    </div>
  );
}
