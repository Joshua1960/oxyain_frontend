"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  DAILY_CHALLENGES,
  OXYAIN_GAMES,
  SUBJECT_DISCIPLINES,
  type DailyChallenge,
  type GameCategory,
  type OxyainGame,
  type SubjectDiscipline,
} from "@/lib/oxyain-data";
import { catalogApi, challengesApi } from "@/lib/api";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { GameCoverArtwork } from "@/components/games/GameCoverArtwork";
import {
  SFBooksIcon,
  SFBrainIcon,
  SFChartBarIcon,
  SFCheckSealIcon,
  SFChevronLeftIcon,
  SFChevronRightIcon,
  SFFlameIcon,
  SFGameControllerIcon,
  SFSearchIcon,
  SFTrophyIcon,
} from "@/components/icons/SFSymbols";

const CATEGORY_CHIPS: GameCategory[] = [
  "All",
  "Math",
  "Memory",
  "Science",
  "Logic",
  "Word",
  "Geography",
];

export function DashboardView() {
  const {
    user,
    claimedChallenges,
    claimChallenge,
    setSpotlightOpen,
    offlineSimulated,
  } = useOxyain();

  const [games, setGames] = useState<OxyainGame[]>(OXYAIN_GAMES);
  const [subjects, setSubjects] = useState<SubjectDiscipline[]>(SUBJECT_DISCIPLINES);
  const [challenges, setChallenges] = useState<DailyChallenge[]>(DAILY_CHALLENGES);
  const [arcadePlaying, setArcadePlaying] = useState(0);
  const [questsLearning, setQuestsLearning] = useState(0);

  const [modeFilter, setModeFilter] = useState<"All" | "Arcade" | "Quests">(
    "All"
  );
  const [categoryFilter, setCategoryFilter] = useState<GameCategory>("All");
  const [inlineQuery, setInlineQuery] = useState("");
  const carouselRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (offlineSimulated) return;
    let cancelled = false;
    const load = async () => {
      const [gamesRes, subjectsRes, challengesRes] = await Promise.allSettled([
        catalogApi.getGames(),
        catalogApi.getSubjects(),
        challengesApi.getChallenges(),
      ]);
      if (cancelled) return;
      if (gamesRes.status === "fulfilled" && gamesRes.value.games.length > 0) {
        setGames(gamesRes.value.games);
        setArcadePlaying(gamesRes.value.meta.arcadePlaying);
        setQuestsLearning(gamesRes.value.meta.questsLearning);
      }
      if (
        subjectsRes.status === "fulfilled" &&
        subjectsRes.value.subjects.length > 0
      ) {
        setSubjects(subjectsRes.value.subjects);
      }
      if (
        challengesRes.status === "fulfilled" &&
        challengesRes.value.challenges.length > 0
      ) {
        setChallenges(challengesRes.value.challenges);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [offlineSimulated, user.isSignedIn]);

  const filteredGames = useMemo(() => {
    const q = inlineQuery.trim().toLowerCase();
    return games.filter((game) => {
      if (modeFilter !== "All" && game.mode !== modeFilter) return false;
      if (categoryFilter !== "All" && game.category !== categoryFilter)
        return false;
      if (
        q &&
        !game.title.toLowerCase().includes(q) &&
        !game.subtitle.toLowerCase().includes(q) &&
        !game.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [games, modeFilter, categoryFilter, inlineQuery]);

  const scrollCarousel = (dir: "left" | "right") => {
    const el = carouselRef.current;
    if (!el) return;
    const step = Math.max(220, el.clientWidth * 0.7);
    el.scrollBy({
      left: dir === "left" ? -step : step,
      behavior: "smooth",
    });
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* ==================== HERO BANNER (Image 2 Layout) ==================== */}
      <section
        aria-label="Oxyain Arena Overview"
        className="relative overflow-hidden rounded-[22px] sm:rounded-[26px] border border-white/15 bg-[linear-gradient(125deg,#0B63C7_0%,#0B3573_48%,#091E3C_100%)] shadow-[0_20px_60px_rgba(0,0,0,0.32)] min-h-[260px] sm:min-h-[305px] flex items-center justify-center px-4 py-7 sm:px-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-[#38D1FA]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-[#0A84FF]/25 blur-3xl"
        />

        {/* Left Showcase */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-8 sm:left-2 bottom-0 h-[175px] w-[145px] sm:h-[255px] sm:w-[220px] opacity-25 sm:opacity-95 transition-opacity"
        >
          <Image
            src="/images/mario.png"
            alt=""
            fill
            sizes="(max-width: 640px) 145px, 220px"
            className="object-contain object-bottom drop-shadow-[0_18px_28px_rgba(0,0,0,0.45)]"
          />
        </div>

        {/* Right Showcase */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-6 sm:right-4 bottom-1 h-[165px] w-[145px] sm:h-[245px] sm:w-[220px] opacity-25 sm:opacity-95 transition-opacity"
        >
          <Image
            src="/images/klash.png"
            alt=""
            fill
            sizes="(max-width: 640px) 145px, 220px"
            className="object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.45)]"
          />
        </div>

        {/* Center Card */}
        <div className="relative z-10 max-w-md w-full text-center rounded-3xl bg-[#07162B]/48 backdrop-blur-md border border-white/10 px-4 py-5 sm:px-7 sm:py-6 shadow-xl">
          {user.isSignedIn ? (
            <>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3 py-1 text-[12px] font-semibold text-white mb-3">
                <SFFlameIcon className="w-4 h-4 text-white" />
                <span>
                  Lv.{user.level} · {user.streakDays}d Streak · IQ {user.iqScore}
                </span>
              </div>
              <h1 className="font-display text-[clamp(1.3rem,4.5vw,2rem)] font-bold tracking-tight leading-tight text-white">
                Welcome back, {user.name}
              </h1>
              <p className="mt-2 text-[13px] sm:text-[14px] text-white/80">
                Pick up a fast brain sprint or daily subject quest.
              </p>
              <div className="mt-5 flex flex-col xs:flex-row items-center justify-center gap-2.5">
                <Link
                  href="/games/pattern-pulse"
                  className="ios-touch w-full xs:w-auto inline-flex items-center justify-center rounded-xl bg-[#0A84FF] hover:bg-[#2E96FF] text-white font-semibold text-[14px] sm:text-[15px] px-6 py-2.5 shadow-lg transition-transform active:scale-95"
                >
                  Continue Playing
                </Link>
                <Link
                  href="/challenges"
                  className="ios-touch w-full xs:w-auto inline-flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/20 text-white font-semibold text-[14px] px-5 py-2.5"
                >
                  Challenges
                </Link>
              </div>
            </>
          ) : (
            <>
              <h1 className="font-display text-[clamp(1.35rem,4.4vw,2rem)] font-bold tracking-tight leading-tight text-white">
                Play Smarter. Learn Faster.
              </h1>
              <p className="mt-1.5 text-[13px] sm:text-[14px] text-white/75">
                Games, subject quests, and daily challenges.
              </p>

              <div className="mt-4 flex flex-col xs:flex-row items-center justify-center gap-2.5">
                <Link
                  href="/auth?mode=signup"
                  className="ios-touch w-full xs:w-auto inline-flex items-center justify-center rounded-xl bg-[#0A84FF] hover:bg-[#2E96FF] text-white font-semibold text-[15px] px-6 py-2.5 shadow-[0_10px_25px_rgba(10,132,255,0.4)] transition-transform active:scale-95"
                >
                  Register
                </Link>
                <Link
                  href="/auth?mode=signin"
                  className="ios-touch w-full xs:w-auto inline-flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/20 text-white font-semibold text-[15px] px-6 py-2.5 transition-colors"
                >
                  Sign In
                </Link>
              </div>
            </>
          )}
        </div>
      </section>

      {/* ==================== TWO LIVE MODE CARDS ==================== */}
      <section
        aria-label="Game Modes"
        className="grid grid-cols-1 sm:grid-cols-2 gap-3"
      >
        <button
          type="button"
          onClick={() =>
            setModeFilter((prev) => (prev === "Arcade" ? "All" : "Arcade"))
          }
          aria-pressed={modeFilter === "Arcade"}
          className={`ios-touch rounded-2xl border px-4 py-3.5 flex items-center justify-between gap-3 transition-all cursor-pointer text-left ${modeFilter === "Arcade"
            ? "bg-[var(--ios-elevated-secondary)] border-[var(--ios-accent)]"
            : "bg-[var(--ios-elevated)] border-[var(--ios-glass-border)] hover:bg-[var(--ios-elevated-secondary)]/65"
            }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <SFGameControllerIcon className="w-5 h-5 text-[var(--ios-accent)] shrink-0" />
            <span className="text-[15px] font-bold text-[var(--ios-label)] truncate">
              Arcade Games
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[12px] sm:text-[13px] font-semibold text-[var(--ios-label-secondary)] shrink-0">
            <span className="h-2 w-2 rounded-full bg-[var(--ios-green)]" />
            <span>{arcadePlaying} active (24h)</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            setModeFilter((prev) => (prev === "Quests" ? "All" : "Quests"))
          }
          aria-pressed={modeFilter === "Quests"}
          className={`ios-touch rounded-2xl border px-4 py-3.5 flex items-center justify-between gap-3 transition-all cursor-pointer text-left ${modeFilter === "Quests"
            ? "bg-[var(--ios-elevated-secondary)] border-[var(--ios-accent)]"
            : "bg-[var(--ios-elevated)] border-[var(--ios-glass-border)] hover:bg-[var(--ios-elevated-secondary)]/65"
            }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <SFBooksIcon className="w-5 h-5 text-[var(--ios-accent)] shrink-0" />
            <span className="text-[15px] font-bold text-[var(--ios-label)] truncate">
              Subject Quests
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[12px] sm:text-[13px] font-semibold text-[var(--ios-label-secondary)] shrink-0">
            <span className="h-2 w-2 rounded-full bg-[var(--ios-green)]" />
            <span>{questsLearning} active (24h)</span>
          </span>
        </button>
      </section>

      {/* ==================== SEARCH BAR WITH CTRL+K ==================== */}
      <section aria-label="Search">
        <div className="flex items-center gap-2.5 rounded-2xl bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-3.5 sm:px-4 min-h-[48px] focus-within:border-[var(--ios-accent)] transition-colors">
          <SFSearchIcon className="w-4 h-4 text-[var(--ios-label-tertiary)] shrink-0" />
          <input
            type="search"
            value={inlineQuery}
            onChange={(e) => setInlineQuery(e.target.value)}
            placeholder="Search games or subjects..."
            aria-label="Filter games"
            className="w-full bg-transparent text-[14px] sm:text-[15px] text-[var(--ios-label)] placeholder:text-[var(--ios-label-tertiary)] focus:outline-none py-2.5"
          />
          {inlineQuery ? (
            <button
              type="button"
              onClick={() => setInlineQuery("")}
              className="text-[12px] font-semibold text-[var(--ios-accent)] px-2 py-1 cursor-pointer shrink-0"
            >
              Clear
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSpotlightOpen(true)}
              aria-label="Open Spotlight Search"
              className="hidden sm:inline-flex items-center rounded-lg bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-2.5 py-1 text-[11px] font-mono font-semibold text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)] shrink-0 cursor-pointer"
            >
              Ctrl + K
            </button>
          )}
        </div>

        {/* Restrained Single-Accent Category Filter Pills */}
        <div className="mt-3 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORY_CHIPS.map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[36px] shrink-0 rounded-full px-3.5 py-1.5 text-[12px] sm:text-[13px] font-semibold transition-colors cursor-pointer ${active
                  ? "bg-[var(--ios-accent)] text-white"
                  : "bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
                  }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </section>

      {/* ==================== TRENDING GAMES CAROUSEL ==================== */}
      <section aria-label="Trending Games">
        <div className="flex items-center justify-between gap-2 mb-3">
          <Link
            href="/games"
            className="inline-flex items-center gap-2 text-[17px] sm:text-[20px] font-bold tracking-tight text-[var(--ios-label)] hover:opacity-85 min-h-[44px]"
          >
            <SFChartBarIcon className="w-5 h-5 text-[var(--ios-accent)]" />
            <span>Trending Games</span>
            <SFChevronRightIcon className="w-4 h-4 text-[var(--ios-label-tertiary)]" />
          </Link>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollCarousel("left")}
              aria-label="Scroll left"
              className="ios-touch inline-flex items-center justify-center rounded-full bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] text-[var(--ios-label)] hover:bg-[var(--ios-elevated-secondary)] cursor-pointer"
            >
              <SFChevronLeftIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollCarousel("right")}
              aria-label="Scroll right"
              className="ios-touch inline-flex items-center justify-center rounded-full bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] text-[var(--ios-label)] hover:bg-[var(--ios-elevated-secondary)] cursor-pointer"
            >
              <SFChevronRightIcon className="w-4 h-4" />
            </button>
          </div>
        </div>

        {filteredGames.length === 0 ? (
          <div className="rounded-[22px] border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] py-10 px-4 text-center space-y-3">
            <p className="text-[16px] font-bold text-[var(--ios-label)]">
              No games match that filter
            </p>
            <button
              type="button"
              onClick={() => {
                setModeFilter("All");
                setCategoryFilter("All");
                setInlineQuery("");
              }}
              className="ios-touch inline-flex items-center justify-center rounded-full bg-[var(--ios-accent)] text-white px-5 py-2 text-[14px] font-semibold cursor-pointer"
            >
              Show All Games
            </button>
          </div>
        ) : (
          <div
            ref={carouselRef}
            className="flex gap-3 sm:gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2"
          >
            {filteredGames.map((game) => (
              <Link
                key={game.slug}
                href={`/games/${game.slug}`}
                className="group snap-start shrink-0 w-[144px] xs:w-[160px] sm:w-[182px] flex flex-col gap-2"
              >
                <GameCoverArtwork game={game} />
                <div className="px-1 flex items-center justify-between gap-2 text-[11px] sm:text-[12px] font-medium text-[var(--ios-label-secondary)]">
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--ios-green)] shrink-0" />
                    {game.playersOnline.toLocaleString()}
                  </span>
                  <span className="text-[var(--ios-label-tertiary)] shrink-0">
                    +{game.xpReward} XP
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ==================== SUBJECTS WITH ARTWORK + DAILY CHALLENGES ==================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-1">
        <div className="lg:col-span-7 rounded-[24px] border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <SFBrainIcon className="w-5 h-5 text-[var(--ios-accent)]" />
              <h2 className="text-[17px] font-bold tracking-tight text-[var(--ios-label)]">
                Subjects
              </h2>
            </div>
            <Link
              href="/subjects"
              className="text-[13px] font-semibold text-[var(--ios-accent)] hover:underline"
            >
              All Subjects
            </Link>
          </div>

          <div className="grid grid-cols-1 xs:grid-cols-2 gap-2.5">
            {subjects.slice(0, 4).map((sub) => (
              <Link
                key={sub.id}
                href={`/games/${sub.featuredGameSlug}`}
                className="rounded-2xl bg-[var(--ios-elevated-secondary)]/65 hover:bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] p-3 flex items-center gap-3 transition-colors"
              >
                <div className="relative h-12 w-12 shrink-0 rounded-xl overflow-hidden bg-[#0A111A]">
                  <Image
                    src={sub.image}
                    alt={sub.name}
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="text-[14px] font-bold text-[var(--ios-label)] truncate">
                    {sub.name}
                  </h3>
                  <p className="text-[12px] text-[var(--ios-label-secondary)] truncate">
                    {sub.modulesCount} modules
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-[24px] border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <SFTrophyIcon className="w-5 h-5 text-[var(--ios-accent)]" />
              <h2 className="text-[17px] font-bold tracking-tight text-[var(--ios-label)]">
                Daily Challenges
              </h2>
            </div>
            <Link
              href="/challenges"
              className="text-[13px] font-semibold text-[var(--ios-accent)] hover:underline"
            >
              Leaderboard
            </Link>
          </div>

          <div className="space-y-2.5">
            {challenges.slice(0, 3).map((ch) => {
              const claimed = claimedChallenges.includes(ch.id);
              const pct = Math.min(
                100,
                Math.round((ch.progress / ch.target) * 100)
              );
              return (
                <div
                  key={ch.id}
                  className="rounded-2xl bg-[var(--ios-elevated-secondary)]/65 border border-[var(--ios-glass-border)] p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-bold text-[var(--ios-label)] truncate">
                      {ch.title}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-black/20 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--ios-accent)]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-semibold text-[var(--ios-label-tertiary)] shrink-0">
                        {ch.progress}/{ch.target}
                      </span>
                    </div>
                  </div>

                  {claimed ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ios-green)]/15 text-[var(--ios-green)] px-3 py-1.5 text-[11px] font-bold shrink-0">
                      <SFCheckSealIcon className="w-3.5 h-3.5" />
                      Done
                    </span>
                  ) : user.isSignedIn && ch.progress >= ch.target ? (
                    <button
                      type="button"
                      onClick={() => claimChallenge(ch.id, ch.xpReward)}
                      className="min-h-[38px] rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white px-3.5 py-1 text-[12px] font-semibold shrink-0 cursor-pointer"
                    >
                      +{ch.xpReward} XP
                    </button>
                  ) : (
                    <Link
                      href={`/games/${ch.gameSlug}`}
                      className="min-h-[38px] inline-flex items-center rounded-full bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)] px-3.5 py-1 text-[12px] font-semibold shrink-0"
                    >
                      Play
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
