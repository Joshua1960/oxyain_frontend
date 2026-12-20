"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { getGameGroup, OXYAIN_GAMES } from "@/lib/oxyain-data";
import { SFSearchIcon } from "@/components/icons/SFSymbols";

interface SubjectVisual {
  bgClass: string;
  renderArt: () => React.ReactNode;
}

const SUBJECT_VISUALS: Record<string, SubjectVisual> = {
  "quantum-quiz": {
    bgClass:
      "bg-[linear-gradient(160deg,#0E8AB8_0%,#074363_100%)] border border-white/15",
    renderArt: () => (
      <svg
        aria-hidden="true"
        viewBox="0 0 140 140"
        className="w-[78%] h-auto max-w-[176px] drop-shadow-[0_18px_28px_rgba(0,0,0,0.38)]"
      >
        <ellipse cx="70" cy="70" rx="56" ry="22" fill="none" stroke="#7DD3FC" strokeWidth="5" />
        <ellipse cx="70" cy="70" rx="56" ry="22" fill="none" stroke="#E0F2FE" strokeWidth="5" transform="rotate(60 70 70)" />
        <ellipse cx="70" cy="70" rx="56" ry="22" fill="none" stroke="#38BDF8" strokeWidth="5" transform="rotate(-60 70 70)" />
        <circle cx="70" cy="70" r="14" fill="#FFFFFF" />
        <circle cx="70" cy="70" r="8" fill="#0EA5E9" />
      </svg>
    ),
  },
  "lexicon-duel": {
    bgClass:
      "bg-[linear-gradient(160deg,#D62839_0%,#85131E_100%)] border border-white/15",
    renderArt: () => (
      <Image
        src="/images/crhox/open-book.png"
        alt=""
        width={180}
        height={180}
        aria-hidden="true"
        className="w-[74%] h-auto max-w-[168px] object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.36)]"
      />
    ),
  },
  "geo-atlas-sprint": {
    bgClass:
      "bg-[linear-gradient(160deg,#1D56D8_0%,#0B2466_100%)] border border-white/15",
    renderArt: () => (
      <svg
        aria-hidden="true"
        viewBox="0 0 140 140"
        className="w-[76%] h-auto max-w-[172px] drop-shadow-[0_18px_28px_rgba(0,0,0,0.38)]"
      >
        <circle cx="70" cy="70" r="54" fill="#0EA5E9" stroke="#BAE6FD" strokeWidth="4" />
        <path
          d="M36 52 C48 40, 62 46, 68 58 C74 68, 60 80, 50 76 C40 72, 28 62, 36 52 Z"
          fill="#22C55E"
        />
        <path
          d="M84 36 C96 42, 108 56, 100 72 C94 84, 80 80, 78 66 C76 52, 74 32, 84 36 Z"
          fill="#4ADE80"
        />
        <path
          d="M52 94 C64 88, 86 92, 92 104 C82 114, 58 116, 48 106 Z"
          fill="#16A34A"
        />
        <circle cx="70" cy="70" r="54" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
        <ellipse cx="70" cy="70" rx="26" ry="54" fill="none" stroke="rgba(255,255,255,0.24)" strokeWidth="2" />
        <line x1="16" y1="70" x2="124" y2="70" stroke="rgba(255,255,255,0.24)" strokeWidth="2" />
      </svg>
    ),
  },
  "algebra-velocity": {
    bgClass:
      "bg-[linear-gradient(160deg,#F5A623_0%,#BD6E00_100%)] border border-white/15",
    renderArt: () => (
      <Image
        src="/images/crhox/calculator-3d.png"
        alt=""
        width={180}
        height={180}
        aria-hidden="true"
        className="w-[74%] h-auto max-w-[168px] object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.34)]"
      />
    ),
  },
};

const DISPLAY_ORDER = [
  "quantum-quiz",
  "lexicon-duel",
  "geo-atlas-sprint",
  "algebra-velocity",
];

export function SubjectGamesView() {
  const [query, setQuery] = useState("");

  const games = useMemo(() => {
    const groupGames = OXYAIN_GAMES.filter((g) => getGameGroup(g) === "subject");
    const sorted = [...groupGames].sort((a, b) => {
      const ia = DISPLAY_ORDER.indexOf(a.slug);
      const ib = DISPLAY_ORDER.indexOf(b.slug);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    const q = query.trim().toLowerCase();
    if (!q) return sorted;
    return sorted.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <div className="space-y-6 sm:space-y-7 pb-4">
      {/* Header Row matching Logic & Memory Games */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-0.5">
          <h1 className="font-display text-[1.75rem] sm:text-[2.125rem] font-bold tracking-tight text-[var(--ios-label)] leading-tight">
            Subject Games
          </h1>
          <p className="text-[0.875rem] text-[var(--ios-label-secondary)]">
            {games.length} curriculum adventures across science, language, geography &amp; math
          </p>
        </div>

        <label className="relative flex items-center w-full sm:w-80 min-h-[44px] rounded-full bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-4 gap-2.5 focus-within:border-[var(--ios-accent)] transition-colors shrink-0">
          <SFSearchIcon className="w-4 h-4 text-[var(--ios-label-tertiary)] shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search subject games"
            aria-label="Search Subject games"
            className="w-full bg-transparent text-[0.9375rem] text-[var(--ios-label)] placeholder:text-[var(--ios-label-tertiary)] focus:outline-none"
          />
        </label>
      </div>

      {/* 4-Column 9:16 Portrait Card Grid */}
      {games.length === 0 ? (
        <div className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] py-12 px-5 text-center space-y-3">
          <p className="text-[1.0625rem] font-semibold text-[var(--ios-label)]">
            No subject games match &ldquo;{query}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="ios-touch inline-flex items-center justify-center rounded-full bg-[var(--ios-accent)] text-white px-6 text-[0.9375rem] font-semibold cursor-pointer"
          >
            Clear Search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {games.map((game) => {
            const visual =
              SUBJECT_VISUALS[game.slug] ?? SUBJECT_VISUALS["quantum-quiz"];
            return (
              <Link
                key={game.slug}
                href={`/games/${game.slug}`}
                className={`group aspect-[9/16] rounded-[22px] p-5 sm:p-6 flex flex-col justify-between text-center shadow-[0_16px_40px_rgba(0,0,0,0.26)] transition-transform duration-300 ios-spring hover:-translate-y-1 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ios-label)] ${visual.bgClass}`}
              >
                <div className="space-y-1">
                  <h2 className="font-display text-[1.25rem] font-bold tracking-tight text-white leading-tight">
                    {game.title}
                  </h2>
                  <p className="text-[0.75rem] font-medium text-white/75">
                    {game.category} · +{game.xpReward} XP
                  </p>
                </div>

                <div className="my-auto py-4 flex items-center justify-center transition-transform duration-300 ios-spring group-hover:scale-105">
                  {visual.renderArt()}
                </div>

                <p className="text-[0.8125rem] leading-relaxed text-white/85 text-left line-clamp-3">
                  {game.description}
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
