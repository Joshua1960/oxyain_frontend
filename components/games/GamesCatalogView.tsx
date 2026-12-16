"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  OXYAIN_GAMES,
  type GameCategory,
  type OxyainGame,
} from "@/lib/oxyain-data";
import { catalogApi } from "@/lib/api";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { GameCoverArtwork } from "@/components/games/GameCoverArtwork";
import {
  SFBoltIcon,
  SFGameControllerIcon,
  SFSearchIcon,
} from "@/components/icons/SFSymbols";

const CATEGORIES: GameCategory[] = [
  "All",
  "Math",
  "Memory",
  "Science",
  "Logic",
  "Word",
  "Geography",
];

const DIFFICULTIES = ["All", "Beginner", "Challenger", "Master"] as const;

export function GamesCatalogView({
  initialCategory = "All",
}: {
  initialCategory?: string;
}) {
  const { offlineSimulated } = useOxyain();
  const validInitial = CATEGORIES.includes(initialCategory as GameCategory)
    ? (initialCategory as GameCategory)
    : "All";

  const [games, setGames] = useState<OxyainGame[]>(OXYAIN_GAMES);
  const [category, setCategory] = useState<GameCategory>(validInitial);
  const [difficulty, setDifficulty] =
    useState<(typeof DIFFICULTIES)[number]>("All");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (offlineSimulated) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await catalogApi.getGames();
        if (!cancelled && res.games.length > 0) {
          setGames(res.games);
        }
      } catch {
        // Keep bundled fallback catalog
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [offlineSimulated]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return games.filter((g) => {
      if (category !== "All" && g.category !== category) return false;
      if (difficulty !== "All" && g.difficulty !== difficulty) return false;
      if (
        q &&
        !g.title.toLowerCase().includes(q) &&
        !g.subtitle.toLowerCase().includes(q) &&
        !g.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [games, category, difficulty, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[28px] sm:text-[34px] font-bold tracking-tight text-[var(--ios-label)] leading-tight">
            Games
          </h1>
          <p className="mt-1 text-[14px] sm:text-[16px] text-[var(--ios-label-secondary)]">
            Tap any game to play and earn XP.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          <Link
            href="/play"
            className="ios-touch inline-flex items-center gap-1.5 rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white px-4 py-2 text-[13px] font-bold shadow-sm transition-colors"
          >
            <SFBoltIcon className="w-4 h-4" />
            <span>3D Arena</span>
          </Link>
          <div className="inline-flex items-center gap-2 rounded-full bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-4 py-2 text-[13px] font-semibold text-[var(--ios-label)]">
            <SFGameControllerIcon className="w-4 h-4 text-[var(--ios-accent)]" />
            <span>{filtered.length} games</span>
          </div>
        </div>
      </div>

      <div className="rounded-[22px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 flex items-center gap-2.5 rounded-xl bg-[var(--ios-elevated-secondary)]/70 border border-[var(--ios-glass-border)] px-3.5 min-h-[44px]">
            <SFSearchIcon className="w-4 h-4 text-[var(--ios-label-tertiary)] shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search games..."
              aria-label="Search games library"
              className="w-full bg-transparent text-[14px] text-[var(--ios-label)] placeholder:text-[var(--ios-label-tertiary)] focus:outline-none"
            />
          </div>

          <div
            role="group"
            aria-label="Filter by difficulty"
            className="grid grid-cols-2 xs:grid-cols-4 gap-1 rounded-xl bg-[var(--ios-elevated-secondary)] p-1 border border-[var(--ios-glass-border)]"
          >
            {DIFFICULTIES.map((diff) => {
              const active = difficulty === diff;
              return (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setDifficulty(diff)}
                  className={`min-h-[36px] rounded-lg px-2 text-[11px] xs:text-[12px] font-semibold transition-colors cursor-pointer truncate ${active
                    ? "bg-[var(--ios-accent)] text-white shadow-sm"
                    : "text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
                    }`}
                >
                  {diff}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[36px] shrink-0 rounded-full px-3.5 py-1.5 text-[12px] sm:text-[13px] font-semibold transition-colors cursor-pointer ${active
                  ? "bg-[var(--ios-accent)] text-white"
                  : "bg-[var(--ios-elevated-secondary)]/70 text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
                  }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] py-12 px-4 text-center space-y-3">
          <p className="text-[18px] font-bold text-[var(--ios-label)]">
            No games match these filters
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory("All");
              setDifficulty("All");
              setQuery("");
            }}
            className="ios-touch inline-flex items-center justify-center rounded-full bg-[var(--ios-accent)] text-white px-6 py-2.5 text-[14px] font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 min-[310px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 xs:gap-3 sm:gap-5">
          {filtered.map((game) => (
            <Link
              key={game.slug}
              href={`/games/${game.slug}`}
              className="group rounded-[22px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-2.5 sm:p-3 flex flex-col gap-2.5 hover:border-[var(--ios-accent)]/60 transition-all"
            >
              <GameCoverArtwork game={game} />
              <div className="px-1 space-y-1">
                <div className="flex items-center justify-between gap-1 text-[11px] font-semibold text-[var(--ios-label-tertiary)]">
                  <span className="truncate">{game.difficulty}</span>
                  <span className="text-[var(--ios-accent)] shrink-0">
                    +{game.xpReward} XP
                  </span>
                </div>
                <p className="text-[12px] text-[var(--ios-label-secondary)] line-clamp-1">
                  {game.subtitle}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
