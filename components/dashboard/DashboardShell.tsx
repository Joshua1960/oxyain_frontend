"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { OxyainLogo } from "@/components/brand/OxyainLogo";
import {
  SFArrowUpRightIcon,
  SFBoltIcon,
  SFBooksIcon,
  SFBrainIcon,
  SFChevronRightIcon,
  SFFlameIcon,
  SFHouseIcon,
  SFMoonIcon,
  SFSidebarIcon,
  SFSunIcon,
  SFXMarkIcon,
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
    href: "/streaks",
    label: "Daily Streaks",
    Icon: SFFlameIcon,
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
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [resendStatus, setResendStatus] = useState<"idle" | "sending" | "sent">(
    "idle",
  );

  // Drawer: close on Escape, lock background scroll, auto-close when resized to desktop.
  useEffect(() => {
    if (!mobileSheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileSheetOpen(false);
    };
    const mq = window.matchMedia("(min-width: 1024px)");
    const onResize = () => {
      if (mq.matches) setMobileSheetOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    mq.addEventListener("change", onResize);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onResize);
    };
  }, [mobileSheetOpen]);

  const renderSidebarContent = (isCompact: boolean, isMobileSheet = false) => (
    <div className="flex flex-col h-full">
      {/* Top Bar of Sidebar (Image 2 style: collapse icon + 3 top tab pills) */}
      <div
        className={`flex items-center gap-2 px-3 py-3 border-b border-[var(--ios-separator)] ${
          isCompact ? "justify-center" : "justify-between"
        } ${isMobileSheet ? "pt-safe" : ""}`}
      >
        {!isMobileSheet ? (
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
        ) : (
          <span className="inline-flex items-center font-display font-extrabold tracking-[0.02em] text-[17px] text-[var(--ios-label)] px-1">
            <OxyainLogo />
          </span>
        )}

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
              Rewards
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
                  onClick={() => setMobileSheetOpen(false)}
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
                    onClick={() => setMobileSheetOpen(false)}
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
      <div className={`p-2.5 border-t border-[var(--ios-separator)] space-y-2 ${isMobileSheet ? "pb-safe" : ""}`}>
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
    <div className="min-h-dvh bg-[var(--ios-bg-app)] text-[var(--ios-label)] flex flex-col lg:flex-row">
      {/* Desktop Split Sidebar (lg and up) */}
      <aside
        aria-label="Oxyain Application Sidebar"
        className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-dvh bg-[var(--ios-bg-sidebar)] border-r border-[var(--ios-separator)] transition-[width] duration-300 ios-spring ${
          collapsed ? "w-[76px]" : "w-[244px]"
        }`}
      >
        {renderSidebarContent(collapsed)}
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col pb-[max(24px,env(safe-area-inset-bottom))] lg:pb-10">
        {/* Top App Bar — mobile & tablet only (below lg) */}
        <header className="lg:hidden sticky top-0 z-30 pt-[env(safe-area-inset-top)] bg-[var(--ios-bg-app)]/80 backdrop-blur-2xl backdrop-saturate-150 border-b border-[var(--ios-separator)]">
          <div className="mx-auto max-w-[1220px] ios-px-responsive h-14 sm:h-16 grid grid-cols-[44px_1fr_44px] items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileSheetOpen(true)}
              aria-label="Open Oxyain menu"
              aria-expanded={mobileSheetOpen}
              aria-controls="oxyain-nav-drawer"
              className="ios-touch -ml-2 inline-flex items-center justify-center rounded-full text-[var(--ios-label)] hover:bg-[var(--ios-elevated)] transition-transform duration-200 ios-spring active:scale-90 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ios-accent)]"
            >
              <SFSidebarIcon className="w-[22px] h-[22px]" />
            </button>

            <Link
              href="/dashboard"
              aria-label="Oxyain Hub"
              className="justify-self-center ios-touch inline-flex items-center font-display font-extrabold tracking-[0.02em] text-[17px] sm:text-[19px] text-[var(--ios-label)]"
            >
              <OxyainLogo />
            </Link>

            <span aria-hidden="true" />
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
        <main className="flex-1 mx-auto w-full max-w-[1220px] ios-px-responsive py-4 sm:py-6">
          {children}
        </main>
      </div>

      {/* Mobile & Tablet Slide-Over Drawer for Sidebar Links */}
      {mobileSheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-black/55 backdrop-blur-sm animate-[oxyain-fade_200ms_ease-out]"
          />
          <div
            id="oxyain-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Oxyain Navigation Drawer"
            className="relative w-[84vw] max-w-[320px] h-dvh bg-[var(--ios-bg-sidebar)] border-r border-[var(--ios-separator)] shadow-2xl pl-[env(safe-area-inset-left)] animate-[oxyain-drawer-in_320ms_cubic-bezier(0.22,1,0.36,1)]"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent(false, true)}
          </div>
        </div>
      )}
    </div>
  );
}
