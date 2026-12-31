"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { getGameGroup, OXYAIN_GAMES } from "@/lib/oxyain-data";
import { StreaksView } from "@/components/rewards/StreaksView";
import { FriendGroupsPanel } from "@/components/profile/FriendGroupsPanel";
import {
  SFBoltIcon,
  SFBooksIcon,
  SFBrainIcon,
  SFChartBarIcon,
  SFCheckSealIcon,
  SFCrownIcon,
  SFFlameIcon,
  SFMoonIcon,
  SFPlayIcon,
  SFStarIcon,
  SFSunIcon,
  SFTrophyIcon,
} from "@/components/icons/SFSymbols";

const AVATAR_OPTIONS = [
  { id: "klash", src: "/images/klash.png", label: "Klash avatar" },
  { id: "mario", src: "/images/mario.png", label: "Dash avatar" },
] as const;

const QUICK_TRACKS = [
  {
    href: "/play",
    label: "3D Race",
    sub: "3 arenas",
    bgClass: "bg-[#FF7A45]/18 border-[#FF7A45]/30 text-[#FF7A45]",
    Icon: SFBoltIcon,
  },
  {
    href: "/games/logic-memory",
    label: "Logic",
    sub: `${OXYAIN_GAMES.filter((g) => getGameGroup(g) === "logic-memory").length} games`,
    bgClass: "bg-[#8B5CF6]/18 border-[#8B5CF6]/30 text-[#A78BFA]",
    Icon: SFBrainIcon,
  },
  {
    href: "/games/subject",
    label: "Subjects",
    sub: `${OXYAIN_GAMES.filter((g) => getGameGroup(g) === "subject").length} quests`,
    bgClass: "bg-[#38BDF8]/18 border-[#38BDF8]/30 text-[#38BDF8]",
    Icon: SFBooksIcon,
  },
  {
    href: "/dashboard",
    label: "Ranks",
    sub: "Global",
    bgClass: "bg-[#FBBF24]/18 border-[#FBBF24]/30 text-[#FBBF24]",
    Icon: SFTrophyIcon,
  },
];

export function ProfileView() {
  const router = useRouter();
  const { user, theme, toggleTheme, signOutDemo, isOffline, pendingSyncCount } = useOxyain();
  const [signingOut, setSigningOut] = useState(false);
  const [avatarIdx, setAvatarIdx] = useState(0);

  const firstName = user.isSignedIn ? user.name.split(" ")[0] : "Player";
  const avatar = AVATAR_OPTIONS[avatarIdx];
  const dateLabel = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "long",
  }).format(new Date());

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOutDemo();
      router.push("/dashboard");
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="relative w-full space-y-4">
      {/* Greeting Header Row (matching reference "Hey, Alex!") */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={() =>
              setAvatarIdx((prev) => (prev + 1) % AVATAR_OPTIONS.length)
            }
            title="Tap to switch avatar"
            aria-label={`Switch player avatar (currently ${avatar.label})`}
            className="relative h-14 w-14 sm:h-16 sm:w-16 shrink-0 rounded-full overflow-hidden bg-[linear-gradient(135deg,#FF9F0A_0%,#FF6B35_100%)] border-2 border-[var(--ios-glass-border)] transition-transform duration-200 ios-spring active:scale-95 cursor-pointer"
          >
            <Image
              src={avatar.src}
              alt={avatar.label}
              fill
              loading="eager"
              sizes="64px"
              className="object-contain object-bottom p-0.5"
            />
          </button>

          <div className="min-w-0">
            <p className="text-[0.75rem] font-normal text-[var(--ios-label-secondary)] leading-tight">
              {dateLabel}
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-[1.5rem] sm:text-[1.875rem] font-medium tracking-[-0.03em] text-[var(--ios-label)] leading-tight truncate">
                Hello {firstName}
              </h1>
              {user.isSignedIn && user.emailVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ios-green)]/15 text-[var(--ios-green)] px-2 py-0.5 text-[0.75rem] font-medium shrink-0">
                  <SFCheckSealIcon className="w-3.5 h-3.5" />
                  Verified
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!user.isSignedIn && (
            <>
              <Link
                href="/auth?mode=signup"
                className="ios-touch inline-flex items-center justify-center rounded-full bg-[#FF9F0A] hover:bg-[#FFB340] text-[#0B0D12] font-bold text-[0.875rem] px-4 min-h-[42px] transition-transform duration-200 ios-spring active:scale-95"
              >
                Register
              </Link>
              <Link
                href="/auth?mode=signin"
                className="ios-touch inline-flex items-center justify-center rounded-full bg-[var(--ios-elevated)] hover:bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] text-[var(--ios-label)] font-semibold text-[0.875rem] px-4 min-h-[42px]"
              >
                Sign In
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            className="hidden lg:inline-flex ios-touch items-center justify-center rounded-full bg-[var(--ios-elevated)] hover:bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] text-[var(--ios-accent)] transition-transform duration-200 ios-spring active:scale-90 cursor-pointer"
          >
            {theme === "dark" ? (
              <SFMoonIcon className="w-5 h-5" />
            ) : (
              <SFSunIcon className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Offline & Pending Sync Status */}
      {(isOffline || pendingSyncCount > 0) && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl bg-[var(--ios-elevated)] border border-[#FFA365]/45 px-4 py-2.5 flex items-center justify-between gap-2 text-[0.8125rem] font-medium text-[var(--ios-label)]"
        >
          <span className="flex items-center gap-2 min-w-0">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#FFA365] shrink-0" />
            <span className="truncate">
              Saved locally — will sync when online
              {pendingSyncCount > 0 ? ` (${pendingSyncCount} pending)` : ""}
            </span>
          </span>
        </div>
      )}

      {/* 4-Column Stat Tiles (matching reference Streak / Coins / Level / Badges row) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          {
            label: "Day Streak",
            value: String(user.streakDays),
            color: "text-[#FF6B35]",
            tint: "bg-[#FF6B35]/15",
            Icon: SFFlameIcon,
          },
          {
            label: "Total XP",
            value: user.xp.toLocaleString(),
            color: "text-[#FBBF24]",
            tint: "bg-[#FBBF24]/15",
            Icon: SFStarIcon,
          },
          {
            label: "Level",
            value: `Lv.${user.level}`,
            color: "text-[#8B5CF6]",
            tint: "bg-[#8B5CF6]/15",
            Icon: SFChartBarIcon,
          },
          {
            label: "IQ Score",
            value: String(user.iqScore),
            color: "text-[#38BDF8]",
            tint: "bg-[#38BDF8]/15",
            Icon: SFCrownIcon,
          },
        ].map(({ label, value, color, tint, Icon }) => (
          <div
            key={label}
            className="rounded-[20px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-3 py-2.5 sm:px-3.5 sm:py-3 flex items-center gap-2.5"
          >
            <span
              className={`inline-flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-2xl ${tint} ${color}`}
            >
              <Icon className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="font-display text-[1.25rem] sm:text-[1.375rem] font-normal sm:font-medium tracking-[-0.03em] leading-tight tabular-nums text-[var(--ios-label)] truncate">
                {value}
              </p>
              <p className="text-[0.75rem] font-normal text-[var(--ios-label-secondary)] truncate">
                {label}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Balanced 2-Column Desktop Grid (fits cleanly inside 100vh) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left Column: Quest Hero Banner + 4 Pastel Quick Tracks + Sign Out */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          {/* Playful Organic Vector Banner Card */}
          <section
            aria-label="Continue your quest"
            className="relative flex-1 flex flex-col justify-center overflow-hidden rounded-[26px] bg-[linear-gradient(135deg,#FFB86B_0%,#FF8243_58%,#F25C2A_100%)] p-4 sm:p-5 text-[#141416]"
          >
            {/* Organic curved vector blob background */}
            <svg
              aria-hidden="true"
              viewBox="0 0 360 180"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 w-full h-full opacity-45"
            >
              <path
                d="M210,0 C250,48 220,120 360,145 L360,0 Z"
                fill="#FFFFFF"
                fillOpacity="0.28"
              />
              <path
                d="M0,128 C70,98 130,170 215,180 L0,180 Z"
                fill="#FFFFFF"
                fillOpacity="0.22"
              />
            </svg>

            <div className="relative z-10 flex items-center justify-between gap-3">
              <div className="space-y-2.5 max-w-[65%]">
                <p className="text-[0.75rem] font-bold uppercase tracking-wider text-[#141416]/75">
                  Continue Your Quest
                </p>
                <h2 className="font-poster uppercase text-[1.875rem] sm:text-[2.125rem] leading-[0.94] text-[#0B0D12]">
                  BRAIN
                  <br />
                  ADVENTURE
                </h2>
                <Link
                  href="/games/logic-memory"
                  className="oxyain-btn-play px-5 min-h-[42px] text-[0.875rem]"
                >
                  <SFPlayIcon className="w-3.5 h-3.5" />
                  <span>Play Game</span>
                </Link>
              </div>

              <div className="relative h-24 w-24 sm:h-32 sm:w-32 shrink-0 -mb-4 -mr-2">
                <Image
                  src={avatar.src}
                  alt=""
                  fill
                  loading="eager"
                  sizes="128px"
                  aria-hidden="true"
                  className="object-contain object-bottom"
                />
              </div>
            </div>
          </section>

          {/* 4-Tile Quick Tracks (2x2 on mobile, 4-across from sm up) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {QUICK_TRACKS.map(({ href, label, sub, bgClass, Icon }) => (
              <Link
                key={href}
                href={href}
                className={`group rounded-[18px] border p-3 flex flex-col items-center justify-center text-center gap-1 transition-transform duration-200 ios-spring hover:-translate-y-0.5 active:scale-95 ${bgClass}`}
              >
                <Icon className="w-6 h-6 transition-transform duration-200 ios-spring group-hover:scale-110" />
                <span className="text-[0.8125rem] font-bold text-[var(--ios-label)] leading-tight truncate max-w-full">
                  {label}
                </span>
                <span className="text-[0.75rem] text-[var(--ios-label-secondary)] leading-none truncate max-w-full">
                  {sub}
                </span>
              </Link>
            ))}
          </div>

          {user.isSignedIn && (
            <button
              type="button"
              disabled={signingOut}
              onClick={() => void handleSignOut()}
              className="w-full min-h-[46px] rounded-2xl bg-[var(--ios-elevated)] hover:bg-[var(--ios-red)]/12 border border-[var(--ios-glass-border)] text-[0.9375rem] font-semibold text-[var(--ios-red)] transition-colors cursor-pointer disabled:opacity-50"
            >
              {signingOut ? "Signing out…" : "Sign Out"}
            </button>
          )}
        </div>

        {/* Right Column: Embedded Daily Streaks Card + Streak Freeze */}
        <section aria-label="Daily Streaks" className="lg:col-span-7 flex flex-col">
          <StreaksView embedded />
        </section>
      </div>

      {/* Friends Group & Private Leaderboard */}
      <FriendGroupsPanel />
    </div>
  );
}
