"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import type { LeaderboardScholar } from "@/lib/oxyain-data";
import { SFPlayIcon, SFTrophyIcon } from "@/components/icons/SFSymbols";

interface OledLeaderboardCardProps {
  scholars: LeaderboardScholar[];
  loading?: boolean;
  currentUserName?: string;
  currentUserXp?: number;
  isSignedIn?: boolean;
  emptySubtitle?: string;
  headerSlot?: React.ReactNode;
}

const RANK_BADGE_COLORS: Record<number, string> = {
  2: "#F3D5FF",
  3: "#FDE68A",
  4: "#E9D5FF",
  5: "#E0F2FE",
  6: "#BBF7D0",
  7: "#FECDD3",
};

function getRankColor(rank: number): string {
  return RANK_BADGE_COLORS[rank] ?? "#FECDD3";
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function CrownBadge() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 48"
      className="h-10 w-12 -rotate-[8deg] drop-shadow-[0_6px_12px_rgba(250,204,21,0.35)]"
    >
      <path
        d="M8 38 L4 14 L20 26 L32 8 L44 26 L60 14 L56 38 Z"
        fill="#FACC15"
        stroke="#EAB308"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <rect x="8" y="36" width="48" height="7" rx="3.5" fill="#FDE047" />
      <circle cx="4" cy="13" r="3.5" fill="#FEF08A" />
      <circle cx="32" cy="7" r="4" fill="#FEF08A" />
      <circle cx="60" cy="13" r="3.5" fill="#FEF08A" />
    </svg>
  );
}

function GoldMedalOne() {
  return (
    <div
      aria-hidden="true"
      className="absolute -bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center"
    >
      <span className="relative z-10 h-8 w-8 rounded-full bg-[#FDE047] border-2 border-[#EAB308] text-[#0B0D12] text-[0.875rem] font-extrabold inline-flex items-center justify-center tabular-nums">
        1
      </span>
      <svg viewBox="0 0 28 14" className="w-7 h-3.5 -mt-2">
        <path d="M2 0 H12 L10 14 L6 10 L2 14 Z" fill="#FACC15" />
        <path d="M16 0 H26 L26 14 L22 10 L18 14 Z" fill="#FDE047" />
      </svg>
    </div>
  );
}

export function OledLeaderboardCard({
  scholars,
  loading = false,
  currentUserName,
  currentUserXp = 0,
  isSignedIn = false,
  emptySubtitle,
  headerSlot,
}: OledLeaderboardCardProps) {
  const champion = scholars[0] ?? null;
  const runnerUp = scholars[1] ?? null;
  const restScholars = scholars.slice(2);

  return (
    <div className="relative overflow-hidden rounded-[28px] bg-[var(--ios-elevated-card)] border border-[var(--ios-glass-border)] px-4 py-6 sm:px-6 sm:py-7 text-[var(--ios-label)] ios-type-free">
      {/* Decorative pastel edge confetti matching reference */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-4 top-16 h-11 w-9 rounded-r-full bg-[#F3D5FF]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-7 top-40 h-2.5 w-2.5 rounded-full bg-[#D8F3FF]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-2.5 top-56 h-10 w-10 rounded-full bg-[#D8F3FF]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-4 top-12 h-11 w-9 rounded-l-full bg-[#CCFCE0]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-8 top-28 h-2.5 w-2.5 rounded-full bg-[#CCFCE0]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-10 top-52 h-2.5 w-2.5 rounded-full bg-[#FDE68A]"
      />

      {/* Centered Leaderboard Title */}
      <div className="relative z-10 flex flex-col items-center gap-3 mb-5">
        <div className="inline-flex items-center justify-center gap-2">
          <h3 className="font-display text-[1.1875rem] sm:text-[1.3125rem] font-medium tracking-[-0.02em] text-[var(--ios-label)]">
            Leaderboard
          </h3>
          <SFTrophyIcon className="w-5 h-5 text-[#FBBF24]" />
        </div>
        {headerSlot}
      </div>

      {loading ? (
        <div className="relative z-10 py-14 text-center text-[0.875rem] text-[var(--ios-label-secondary)] animate-pulse">
          Loading rankings…
        </div>
      ) : !champion ? (
        <div className="relative z-10 flex flex-col items-center text-center pt-4 pb-2 space-y-4">
          <div className="relative mt-2 mb-1">
            <span className="absolute -top-8 left-1/2 -translate-x-1/2">
              <CrownBadge />
            </span>
            <div className="relative h-24 w-24 rounded-full bg-[#F3D5FF] overflow-hidden border-2 border-[var(--ios-glass-border)]">
              <Image
                src="/images/klash.png"
                alt=""
                fill
                sizes="96px"
                aria-hidden="true"
                className="object-contain object-bottom p-1"
              />
            </div>
            <GoldMedalOne />
          </div>

          <div className="pt-2 space-y-2">
            <p className="font-display text-[1.125rem] font-medium tracking-[-0.015em] text-[var(--ios-label)]">
              {isSignedIn && currentUserName
                ? currentUserName
                : "Claim #1 Spot"}
            </p>
            <span className="inline-block rotate-[2deg] rounded-full bg-[#C7F9CC] text-[#0B0D12] px-4 py-1 text-[0.8125rem] font-medium tabular-nums">
              {isSignedIn
                ? `${currentUserXp.toLocaleString()} XP`
                : "Play to rank"}
            </span>
          </div>

          <p className="max-w-xs text-[0.8125rem] text-[var(--ios-label-secondary)] leading-relaxed">
            {emptySubtitle ??
              (isSignedIn
                ? "Keep playing games to climb onto the global podium."
                : "Sign in and play games to earn XP and appear on the leaderboard.")}
          </p>

          <Link
            href="/play"
            className="oxyain-btn-primary text-[0.875rem] px-6 min-h-[44px]"
          >
            <SFPlayIcon className="w-4 h-4" />
            <span>Play Now</span>
          </Link>
        </div>
      ) : (
        <div className="relative z-10">
          {/* #1 Crowned Champion Spotlight */}
          <div className="flex flex-col items-center text-center pt-5 pb-6">
            <div className="relative mb-3">
              <span className="absolute -top-8 left-1/2 -translate-x-1/2">
                <CrownBadge />
              </span>
              <div className="h-24 w-24 rounded-full bg-[#F3D5FF] text-[#0B0D12] font-display text-[1.75rem] font-medium inline-flex items-center justify-center border-2 border-[var(--ios-glass-border)]">
                {getInitials(champion.name)}
              </div>
              <GoldMedalOne />
            </div>

            <p className="mt-2 text-[1.125rem] font-medium tracking-[-0.015em] text-[var(--ios-label)]">
              {champion.name}
            </p>
            <span className="mt-2 inline-block rotate-[2deg] rounded-full bg-[#C7F9CC] text-[#0B0D12] px-4 py-1 text-[0.8125rem] font-medium tabular-nums">
              {champion.xp.toLocaleString()} XP
            </span>
          </div>

          {/* Ranked List Rows */}
          <div className="space-y-2.5 max-w-xl mx-auto">
            {runnerUp && (
              <div className="rounded-[22px] bg-[var(--ios-pill-active-bg)] text-[var(--ios-pill-active-fg)] px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    style={{ backgroundColor: getRankColor(2) }}
                    className="h-11 w-11 shrink-0 rounded-full text-[#0B0D12] text-[0.875rem] font-semibold inline-flex items-center justify-center"
                  >
                    {getInitials(runnerUp.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[0.9375rem] font-medium leading-snug truncate">
                      {runnerUp.name}
                    </p>
                    <p className="text-[0.75rem] opacity-65 truncate tabular-nums">
                      {runnerUp.xp.toLocaleString()} XP · {runnerUp.league}
                    </p>
                  </div>
                </div>
                <span
                  style={{ backgroundColor: getRankColor(2) }}
                  className="h-8 w-8 shrink-0 rounded-full text-[#0B0D12] text-[0.8125rem] font-semibold inline-flex items-center justify-center tabular-nums"
                >
                  {runnerUp.rank}
                </span>
              </div>
            )}

            {restScholars.map((scholar) => {
              const pastel = getRankColor(scholar.rank);
              return (
                <div
                  key={`${scholar.handle}-${scholar.rank}`}
                  className="rounded-[22px] bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-4 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      style={{ backgroundColor: pastel }}
                      className="h-11 w-11 shrink-0 rounded-full text-[#0B0D12] text-[0.875rem] font-semibold inline-flex items-center justify-center"
                    >
                      {getInitials(scholar.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[0.9375rem] font-medium text-[var(--ios-label)] leading-snug truncate">
                        {scholar.name}
                      </p>
                      <p className="text-[0.75rem] text-[var(--ios-label-secondary)] truncate tabular-nums">
                        {scholar.xp.toLocaleString()} XP · {scholar.league}
                      </p>
                    </div>
                  </div>
                  <span
                    style={{ backgroundColor: pastel }}
                    className="h-8 w-8 shrink-0 rounded-full text-[#0B0D12] text-[0.8125rem] font-semibold inline-flex items-center justify-center tabular-nums"
                  >
                    {scholar.rank}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
