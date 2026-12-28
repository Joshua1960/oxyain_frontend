"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  DAILY_CHALLENGES,
  OXYAIN_GAMES,
  SCHOLAR_LEADERBOARD,
  type LeaderboardScholar,
} from "@/lib/oxyain-data";
import { challengesApi, isBackendReachable } from "@/lib/api";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { ArenaSportArtwork } from "@/components/games/ArenaSportArt";
import {
  SFCheckSealIcon,
  SFChevronRightIcon,
  SFFlameIcon,
  SFSearchIcon,
  SFTrophyIcon,
} from "@/components/icons/SFSymbols";

const HERO_SPORTS = [
  {
    id: "racing" as const,
    href: "/play",
    title: "Car Racing",
    subtitle: "Scale up your speedometer.",
    gradientClass:
      "bg-[linear-gradient(135deg,#3A125C_0%,#240C42_55%,#120624_100%)]",
  },
  {
    id: "sprinting" as const,
    href: "/play",
    title: "Sprints",
    subtitle: "Test your reflexes down the running track.",
    gradientClass:
      "bg-[linear-gradient(135deg,#0D46C4_0%,#082E85_55%,#051745_100%)]",
  },
  {
    id: "bike" as const,
    href: "/play",
    title: "Bike Racing",
    subtitle: "Fast, consecutive answers unlock win streaks.",
    gradientClass:
      "bg-[linear-gradient(135deg,#139E54_0%,#0C6034_55%,#072B1A_100%)]",
  },
];

const FEATURED_LOGIC_CARDS = [
  {
    slug: "code-breaker",
    title: "Code Breaker",
    description: "Deductive logic puzzles and binary rule induction.",
    bgClass:
      "bg-[linear-gradient(160deg,#141C30_0%,#0B101C_100%)] border border-white/10",
    renderArt: () => (
      <svg aria-hidden="true" viewBox="0 0 120 110" className="w-24 h-20 drop-shadow-[0_14px_24px_rgba(0,0,0,0.45)]">
        {[
          { x: 60, y: 18, c: "#E5E7EB" },
          { x: 40, y: 29, c: "#5B5CE6" },
          { x: 80, y: 29, c: "#5B5CE6" },
          { x: 60, y: 40, c: "#FFFFFF" },
          { x: 46, y: 58, c: "#6366F1" },
          { x: 74, y: 58, c: "#E5E7EB" },
          { x: 60, y: 68, c: "#4F46E5" },
          { x: 40, y: 78, c: "#E5E7EB" },
          { x: 80, y: 78, c: "#6366F1" },
        ].map((b, i) => (
          <g key={i} transform={`translate(${b.x}, ${b.y})`}>
            <polygon points="0,-10 12,-3 0,4 -12,-3" fill={b.c} />
            <polygon points="-12,-3 0,4 0,16 -12,9" fill={b.c} opacity="0.72" />
            <polygon points="12,-3 0,4 0,16 12,9" fill={b.c} opacity="0.52" />
          </g>
        ))}
      </svg>
    ),
  },
  {
    slug: "number-rush",
    title: "Number Rush",
    description: "Solve rapid arithmetic chains against the clock.",
    bgClass:
      "bg-[linear-gradient(160deg,#7B78FF_0%,#5B58E6_100%)] border border-white/15",
    renderArt: () => (
      <Image
        src="/images/crhox/calculator-3d.png"
        alt=""
        width={120}
        height={120}
        aria-hidden="true"
        className="w-24 h-24 object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.3)]"
      />
    ),
  },
  {
    slug: "recall-grid",
    title: "Recall Grid",
    description: "Sharpen visual-spatial memory with timed recall.",
    bgClass:
      "bg-[linear-gradient(160deg,#00A88A_0%,#007865_100%)] border border-white/15",
    renderArt: () => (
      <svg aria-hidden="true" viewBox="0 0 112 112" className="w-24 h-24 drop-shadow-[0_14px_24px_rgba(0,0,0,0.35)]">
        <g transform="rotate(-10 56 56)">
          <rect x="10" y="10" width="92" height="92" rx="18" fill="#062B26" />
          {[0, 1, 2].flatMap((r) =>
            [0, 1, 2].map((c) => {
              const lit = (r === 0 && c === 0) || (r === 2 && c === 2);
              const center = r === 1 && c === 1;
              return (
                <rect
                  key={`${r}-${c}`}
                  x={18 + c * 26}
                  y={18 + r * 26}
                  width="22"
                  height="22"
                  rx="6"
                  fill={lit ? "#FFB800" : center ? "#10B981" : "#0D4F49"}
                  stroke={lit ? "#FFE082" : "#2DD4BF"}
                  strokeWidth="1.5"
                />
              );
            }),
          )}
        </g>
      </svg>
    ),
  },
  {
    slug: "letter-memory",
    title: "Letter Memory",
    description: "Track flashing letter sequences in exact order.",
    bgClass:
      "bg-[linear-gradient(160deg,#FF7A45_0%,#E84F1E_100%)] border border-white/15",
    renderArt: () => (
      <div aria-hidden="true" className="flex items-center gap-2 drop-shadow-[0_14px_24px_rgba(0,0,0,0.28)]">
        <span className="h-14 w-12 -rotate-6 rounded-xl bg-white text-[#2563EB] font-mono text-[1.625rem] font-extrabold flex items-center justify-center">
          M
        </span>
        <span className="h-14 w-12 rotate-6 rounded-xl bg-white text-[#0EA5E9] font-mono text-[1.625rem] font-extrabold flex items-center justify-center">
          K
        </span>
      </div>
    ),
  },
];

export function DashboardView() {
  const { user, claimedChallenges, claimChallenge, setSpotlightOpen } =
    useOxyain();
  const [query, setQuery] = useState("");
  const [scholars, setScholars] = useState<LeaderboardScholar[]>([]);
  const [loadingBoard, setLoadingBoard] = useState(true);

  useEffect(() => {
    const fallbackRanked = [...SCHOLAR_LEADERBOARD]
      .sort((a, b) => b.xp - a.xp)
      .slice(0, 5)
      .map((s, idx) => ({ ...s, rank: idx + 1 }));

    if (!isBackendReachable()) {
      queueMicrotask(() => {
        setScholars(fallbackRanked);
        setLoadingBoard(false);
      });
      return;
    }

    let active = true;
    (async () => {
      try {
        const res = await challengesApi.getLeaderboard("All");
        if (!active) return;
        const source =
          res.scholars && res.scholars.length > 0
            ? res.scholars
            : SCHOLAR_LEADERBOARD;
        const ranked = [...source]
          .sort((a, b) => b.xp - a.xp)
          .slice(0, 5)
          .map((s, idx) => ({ ...s, rank: idx + 1 }));
        setScholars(ranked);
      } catch {
        if (active) setScholars(fallbackRanked);
      } finally {
        if (active) setLoadingBoard(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return OXYAIN_GAMES.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.subtitle.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q),
    ).slice(0, 6);
  }, [query]);

  return (
    <div className="space-y-6 pb-4">
      {/* ==================== TOP HEADER + SEARCH ==================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="font-display text-[1.375rem] sm:text-[2.125rem] font-bold tracking-tight text-[var(--ios-label)] leading-tight truncate">
              {user.isSignedIn ? `Welcome back, ${user.name.split(" ")[0]}` : "Oxyain Hub"}
            </h1>
            {user.isSignedIn && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ios-orange)]/15 text-[var(--ios-orange)] px-2.5 py-0.5 text-[0.75rem] font-bold shrink-0">
                <SFFlameIcon className="w-3.5 h-3.5" />
                {user.streakDays}d · Lv.{user.level}
              </span>
            )}
          </div>
          <p className="text-[0.875rem] text-[var(--ios-label-secondary)]">
            Jump straight into 3D racing, logic drills, or subject quests.
          </p>
        </div>

        <label className="relative flex items-center w-full sm:w-80 min-h-[44px] rounded-full bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-4 gap-2.5 focus-within:border-[#FF9F0A] transition-colors shrink-0">
          <SFSearchIcon className="w-4 h-4 text-[var(--ios-label-tertiary)] shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search games"
            aria-label="Search games"
            className="w-full bg-transparent text-[0.9375rem] text-[var(--ios-label)] placeholder:text-[var(--ios-label-tertiary)] focus:outline-none"
          />
          {!query && (
            <button
              type="button"
              onClick={() => setSpotlightOpen(true)}
              aria-label="Open Spotlight Search"
              className="hidden md:inline-flex items-center rounded-md bg-[var(--ios-elevated-secondary)] px-2 py-0.5 text-[0.6875rem] font-mono font-semibold text-[var(--ios-label-tertiary)] hover:text-[var(--ios-label)] shrink-0 cursor-pointer"
            >
              ⌘K
            </button>
          )}
        </label>
      </div>

      {/* Live Instant Search Results */}
      {query.trim().length > 0 && (
        <section aria-label="Search results" className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[0.875rem] font-semibold text-[var(--ios-label-secondary)]">
              {searchResults.length} result{searchResults.length === 1 ? "" : "s"} for &ldquo;{query}&rdquo;
            </h2>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="text-[0.8125rem] font-semibold text-[var(--ios-orange)] cursor-pointer"
            >
              Clear
            </button>
          </div>
          {searchResults.length === 0 ? (
            <p className="rounded-2xl bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-4 py-6 text-center text-[0.875rem] text-[var(--ios-label-secondary)]">
              No games matched that search.
            </p>
          ) : (
            <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {searchResults.map((game) => (
                <Link
                  key={game.slug}
                  href={`/games/${game.slug}`}
                  className="rounded-2xl bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] hover:border-[#FF9F0A]/70 px-4 py-3.5 flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-[0.9375rem] font-bold text-[var(--ios-label)] truncate">
                      {game.title}
                    </p>
                    <p className="text-[0.75rem] text-[var(--ios-label-secondary)] truncate">
                      {game.category} · +{game.xpReward} XP
                    </p>
                  </div>
                  <SFChevronRightIcon className="w-4 h-4 text-[var(--ios-label-tertiary)] shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Retain Login / Sign In Prompt for Guests (matches Profile Quest Banner) */}
      {!user.isSignedIn && (
        <section
          aria-label="Sign in prompt"
          className="relative overflow-hidden rounded-[26px] bg-[linear-gradient(135deg,#FFB86B_0%,#FF8243_58%,#F25C2A_100%)] p-5 sm:p-6 text-[#141416] shadow-[0_14px_38px_rgba(255,130,67,0.28)] ios-type-free"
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

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2 min-w-0 max-w-xl">
              <p className="text-[0.75rem] font-bold uppercase tracking-wider text-[#141416]/75">
                Start Your Quest
              </p>
              <h2 className="font-poster uppercase text-[1.75rem] sm:text-[2.125rem] leading-[0.94] tracking-[0.01em] text-[#0B0D12]">
                Play Smarter. Learn Faster.
              </h2>
              <p className="text-[0.875rem] sm:text-[0.9375rem] font-medium text-[#141416]/85 leading-relaxed">
                Sign in or create a free account to save XP, track streaks, and climb the leaderboard.
              </p>
            </div>

            <div className="flex flex-col xs:flex-row items-stretch xs:items-center gap-2.5 shrink-0">
              <Link
                href="/auth?mode=signup"
                className="ios-touch inline-flex items-center justify-center rounded-full bg-[#0B0D12] hover:bg-[#1D2028] text-white font-bold text-[0.9375rem] px-6 min-h-[44px] shadow-md transition-transform duration-200 ios-spring active:scale-95 whitespace-nowrap"
              >
                Register
              </Link>
              <Link
                href="/auth?mode=signin"
                className="ios-touch inline-flex items-center justify-center rounded-full bg-white/85 hover:bg-white border border-[#0B0D12]/12 text-[#0B0D12] font-semibold text-[0.9375rem] px-6 min-h-[44px] transition-colors whitespace-nowrap"
              >
                Sign In
              </Link>
              <div className="hidden md:block relative h-24 w-24 shrink-0 -my-3 -mr-1">
                <Image
                  src="/images/mario.png"
                  alt=""
                  fill
                  loading="eager"
                  sizes="96px"
                  aria-hidden="true"
                  className="object-contain object-bottom drop-shadow-[0_12px_18px_rgba(0,0,0,0.3)]"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ==================== 3D RACING GAMES (from /play reference) ==================== */}
      <section aria-labelledby="home-3d-heading" className="space-y-3">
        <div className="flex items-end justify-between gap-2 px-0.5">
          <h2
            id="home-3d-heading"
            className="font-display text-[1.25rem] sm:text-[1.5rem] font-bold tracking-tight text-[var(--ios-label)]"
          >
            3D Racing Games
          </h2>
          <Link
            href="/play"
            className="inline-flex items-center gap-1 text-[0.875rem] font-semibold text-[var(--ios-orange)] hover:opacity-85 min-h-[44px]"
          >
            <span>Open Arena</span>
            <SFChevronRightIcon className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {HERO_SPORTS.map((sport) => (
            <Link
              key={sport.id}
              href={sport.href}
              className={`group relative overflow-hidden rounded-[14px] min-h-[154px] sm:min-h-[168px] p-5 flex flex-col justify-center border border-white/10 shadow-[0_12px_30px_rgba(0,0,0,0.3)] transition-transform duration-200 ios-spring hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${sport.gradientClass}`}
            >
              <div className="relative z-10 max-w-[60%] space-y-1.5">
                <h3 className="font-display text-[1.375rem] sm:text-[1.5rem] font-bold tracking-tight text-white leading-tight">
                  {sport.title}
                </h3>
                <p className="text-[0.75rem] leading-snug text-white/80">
                  {sport.subtitle}
                </p>
              </div>
              <ArenaSportArtwork discipline={sport.id} />
            </Link>
          ))}
        </div>
      </section>

      {/* ==================== LOGIC & MEMORY GAMES (from /games/logic-memory reference) ==================== */}
      <section aria-labelledby="home-logic-heading" className="space-y-3">
        <div className="flex items-end justify-between gap-2 px-0.5">
          <h2
            id="home-logic-heading"
            className="font-display text-[1.25rem] sm:text-[1.5rem] font-bold tracking-tight text-[var(--ios-label)]"
          >
            Logic &amp; Memory Games
          </h2>
          <Link
            href="/games/logic-memory"
            className="inline-flex items-center gap-1 text-[0.875rem] font-semibold text-[var(--ios-orange)] hover:opacity-85 min-h-[44px]"
          >
            <span>See all 12</span>
            <SFChevronRightIcon className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURED_LOGIC_CARDS.map((card) => (
            <Link
              key={card.slug}
              href={`/games/${card.slug}`}
              className={`group rounded-[18px] min-h-[248px] sm:min-h-[272px] p-5 flex flex-col justify-between text-center shadow-[0_14px_34px_rgba(0,0,0,0.25)] transition-transform duration-300 ios-spring hover:-translate-y-1 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${card.bgClass}`}
            >
              <h3 className="font-display text-[1.125rem] font-bold tracking-tight text-white">
                {card.title}
              </h3>

              <div className="my-3 flex-1 flex items-center justify-center transition-transform duration-300 ios-spring group-hover:scale-105">
                {card.renderArt()}
              </div>

              <p className="text-[0.75rem] leading-relaxed text-white/85 text-left line-clamp-2">
                {card.description}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* ==================== GLOBAL LEADERBOARD & DAILY CHALLENGES ==================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section aria-labelledby="leaderboard-heading" className="xl:col-span-7">
          <div className="flex items-end justify-between gap-2 mb-2.5 px-0.5">
            <h2
              id="leaderboard-heading"
              className="font-display text-[1.25rem] font-bold tracking-tight text-[var(--ios-label)]"
            >
              Global Leaderboard
            </h2>
            <Link
              href="/challenges"
              className="inline-flex items-center gap-1 text-[0.875rem] font-semibold text-[var(--ios-orange)] hover:opacity-85 min-h-[44px]"
            >
              <span>See All</span>
              <SFChevronRightIcon className="w-4 h-4" />
            </Link>
          </div>

          <div className="rounded-[20px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] overflow-hidden">
            {loadingBoard ? (
              <div className="p-6 text-center text-[0.875rem] text-[var(--ios-label-secondary)]">
                Loading global rankings…
              </div>
            ) : scholars.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <span className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--ios-accent-tint)] text-[var(--ios-accent)]">
                  <SFTrophyIcon className="w-5 h-5" />
                </span>
                <p className="text-[0.875rem] text-[var(--ios-label-secondary)]">
                  {user.isSignedIn
                    ? `You have ${user.xp.toLocaleString()} XP. Keep playing to climb the global leaderboard!`
                    : "Sign in and play games to earn XP and appear on the global leaderboard."}
                </p>
              </div>
            ) : (
              <ul>
                {scholars.map((s, i) => {
                  const rankBadgeClass =
                    s.rank === 1
                      ? "bg-[#FFD60A]/20 text-[#FFD60A] border-[#FFD60A]/40"
                      : s.rank === 2
                      ? "bg-slate-300/20 text-slate-300 border-slate-300/35"
                      : s.rank === 3
                      ? "bg-[#FF9F0A]/20 text-[#FF9F0A] border-[#FF9F0A]/35"
                      : "bg-[var(--ios-elevated-secondary)] text-[var(--ios-label-secondary)] border-[var(--ios-glass-border)]";
                  const initials = s.name
                    .split(" ")
                    .map((p) => p[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <li
                      key={`${s.handle}-${s.rank}`}
                      className="flex items-center gap-3 px-3.5 min-h-[64px]"
                    >
                      <span
                        className={`h-8 w-8 shrink-0 rounded-full border text-[0.8125rem] font-extrabold tabular-nums inline-flex items-center justify-center ${rankBadgeClass}`}
                      >
                        {s.rank}
                      </span>

                      <div
                        className={`flex-1 min-w-0 self-stretch flex items-center gap-3 py-2.5 ${
                          i > 0 ? "border-t border-[var(--ios-separator)]" : ""
                        }`}
                      >
                        <div className="h-9 w-9 shrink-0 rounded-full bg-[var(--ios-accent-tint)] border border-[var(--ios-accent)]/25 text-[var(--ios-accent)] text-[0.75rem] font-bold inline-flex items-center justify-center">
                          {initials}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-[0.9375rem] font-semibold text-[var(--ios-label)] truncate">
                            {s.name}
                          </p>
                          <p className="text-[0.75rem] text-[var(--ios-label-secondary)] truncate">
                            {s.league} League
                            {s.streak > 0 ? ` • ${s.streak}d streak` : ""}
                          </p>
                        </div>

                        <div className="shrink-0 text-right tabular-nums">
                          <p className="text-[0.9375rem] font-extrabold text-[var(--ios-label)]">
                            {s.xp.toLocaleString()}
                          </p>
                          <p className="text-[0.6875rem] font-semibold uppercase tracking-wide text-[#FF9F0A]">
                            XP
                          </p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        <section aria-labelledby="challenges-heading" className="xl:col-span-5">
          <div className="flex items-end justify-between gap-2 mb-2.5 px-0.5">
            <h2
              id="challenges-heading"
              className="font-display text-[1.25rem] font-bold tracking-tight text-[var(--ios-label)]"
            >
              Daily Challenges
            </h2>
            <Link
              href="/challenges"
              className="inline-flex items-center gap-1 text-[0.875rem] font-semibold text-[var(--ios-orange)] hover:opacity-85 min-h-[44px]"
            >
              <span>Leaderboard</span>
              <SFChevronRightIcon className="w-4 h-4" />
            </Link>
          </div>

          <ul className="rounded-[20px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] overflow-hidden">
            {DAILY_CHALLENGES.slice(0, 3).map((ch, i) => {
              const claimed = claimedChallenges.includes(ch.id);
              const pct = Math.min(
                100,
                Math.round((ch.progress / ch.target) * 100),
              );
              const complete = ch.progress >= ch.target;
              return (
                <li
                  key={ch.id}
                  className="flex items-center gap-3 pl-3.5 min-h-[72px]"
                >
                  <span
                    aria-hidden="true"
                    className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] ${
                      claimed
                        ? "bg-[var(--ios-green)]/15 text-[var(--ios-green)]"
                        : "bg-[var(--ios-orange)]/15 text-[var(--ios-orange)]"
                    }`}
                  >
                    {claimed ? (
                      <SFCheckSealIcon className="w-5 h-5" />
                    ) : complete ? (
                      <SFTrophyIcon className="w-5 h-5" />
                    ) : (
                      <SFFlameIcon className="w-5 h-5" />
                    )}
                  </span>

                  <div
                    className={`flex-1 min-w-0 self-stretch flex items-center gap-3 pr-3 ${
                      i > 0 ? "border-t border-[var(--ios-separator)]" : ""
                    }`}
                  >
                    <div className="flex-1 min-w-0 py-3">
                      <p className="text-[1rem] font-semibold leading-snug text-[var(--ios-label)] truncate">
                        {ch.title}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div
                          role="progressbar"
                          aria-label={`${ch.title} progress`}
                          aria-valuemin={0}
                          aria-valuemax={ch.target}
                          aria-valuenow={Math.min(ch.progress, ch.target)}
                          className="flex-1 h-1 rounded-full bg-[var(--ios-separator)] overflow-hidden"
                        >
                          <div
                            className={`h-full rounded-full ${
                              claimed ? "bg-[var(--ios-green)]" : "bg-[#FF9F0A]"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[0.75rem] font-medium tabular-nums text-[var(--ios-label-tertiary)] shrink-0">
                          {ch.progress}/{ch.target}
                        </span>
                      </div>
                    </div>

                    {claimed ? (
                      <span className="inline-flex items-center rounded-full bg-[var(--ios-green)]/15 text-[var(--ios-green)] px-3 py-1.5 text-[0.75rem] font-semibold shrink-0">
                        Done
                      </span>
                    ) : user.isSignedIn && complete ? (
                      <button
                        type="button"
                        onClick={() => claimChallenge(ch.id, ch.xpReward)}
                        className="oxyain-btn-play min-h-[40px] px-4 text-[0.8125rem] shrink-0 cursor-pointer"
                      >
                        Claim +{ch.xpReward}
                      </button>
                    ) : (
                      <Link
                        href={`/games/${ch.gameSlug}`}
                        className="oxyain-btn-play min-h-[40px] px-4 text-[0.8125rem] shrink-0"
                      >
                        Play
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
