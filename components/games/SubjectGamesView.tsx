"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { getGameGroup, OXYAIN_GAMES } from "@/lib/oxyain-data";
import {
  SFBooksIcon,
  SFSearchIcon,
} from "@/components/icons/SFSymbols";

const SUBJECT_FILTER_CHIPS = ["All", "Science", "Word", "Geography", "Math"] as const;

const SUBJECT_ARTWORK: Record<string, () => React.ReactNode> = {
  "quantum-quiz": () => (
    <svg aria-hidden="true" viewBox="0 0 140 140" className="w-16 h-16 sm:w-24 sm:h-24 shrink-0 drop-shadow-lg">
      <ellipse cx="70" cy="70" rx="54" ry="20" fill="none" stroke="#7DD3FC" strokeWidth="5.5" />
      <ellipse cx="70" cy="70" rx="54" ry="20" fill="none" stroke="#E0F2FE" strokeWidth="5.5" transform="rotate(60 70 70)" />
      <ellipse cx="70" cy="70" rx="54" ry="20" fill="none" stroke="#38BDF8" strokeWidth="5.5" transform="rotate(-60 70 70)" />
      <circle cx="70" cy="70" r="13" fill="#FFFFFF" />
      <circle cx="70" cy="70" r="7" fill="#0EA5E9" />
    </svg>
  ),
  "lexicon-duel": () => (
    <Image
      src="/images/crhox/open-book.png"
      alt=""
      width={120}
      height={120}
      aria-hidden="true"
      className="w-16 h-16 sm:w-24 sm:h-24 shrink-0 object-contain drop-shadow-lg"
    />
  ),
  "geo-atlas-sprint": () => (
    <svg aria-hidden="true" viewBox="0 0 140 140" className="w-16 h-16 sm:w-24 sm:h-24 shrink-0 drop-shadow-lg">
      <circle cx="70" cy="70" r="52" fill="#0EA5E9" stroke="#BAE6FD" strokeWidth="4.5" />
      <path d="M36 52 C48 40, 62 46, 68 58 C74 68, 60 80, 50 76 C40 72, 28 62, 36 52 Z" fill="#22C55E" />
      <path d="M84 36 C96 42, 108 56, 100 72 C94 84, 80 80, 78 66 C76 52, 74 32, 84 36 Z" fill="#4ADE80" />
      <path d="M52 94 C64 88, 86 92, 92 104 C82 114, 58 116, 48 106 Z" fill="#16A34A" />
      <ellipse cx="70" cy="70" rx="25" ry="52" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
    </svg>
  ),
  "algebra-velocity": () => (
    <Image
      src="/images/crhox/calculator-3d.png"
      alt=""
      width={120}
      height={120}
      aria-hidden="true"
      className="w-16 h-16 sm:w-24 sm:h-24 shrink-0 object-contain drop-shadow-lg"
    />
  ),
  "verbal-analogies": () => (
    <div aria-hidden="true" className="w-16 h-16 sm:w-24 sm:h-24 shrink-0 flex flex-col items-center justify-center gap-1.5 font-mono font-extrabold">
      <span className="rounded-xl bg-black/15 px-2.5 py-0.5 sm:px-3 sm:py-1 text-[0.75rem] sm:text-[0.9375rem]">A : B</span>
      <span className="rounded-xl bg-[#FFA365] text-[#0B0D12] px-2.5 py-0.5 sm:px-3 sm:py-1 text-[0.75rem] sm:text-[0.9375rem]">C : ?</span>
    </div>
  ),
  "mechanical-aptitude": () => (
    <svg aria-hidden="true" viewBox="0 0 140 140" className="w-16 h-16 sm:w-24 sm:h-24 shrink-0">
      <circle cx="52" cy="64" r="28" fill="#1E293B" stroke="#FFA365" strokeWidth="7" strokeDasharray="11 6" />
      <circle cx="52" cy="64" r="9" fill="#FFA365" />
      <circle cx="98" cy="84" r="22" fill="#1E293B" stroke="#38BDF8" strokeWidth="6" strokeDasharray="9 5" />
      <circle cx="98" cy="84" r="7" fill="#38BDF8" />
    </svg>
  ),
};

const DISPLAY_ORDER = [
  "quantum-quiz",
  "lexicon-duel",
  "geo-atlas-sprint",
  "algebra-velocity",
  "mechanical-aptitude",
  "verbal-analogies",
];

export function SubjectGamesView() {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] =
    useState<(typeof SUBJECT_FILTER_CHIPS)[number]>("All");

  const games = useMemo(() => {
    const groupGames = OXYAIN_GAMES.filter((g) => getGameGroup(g) === "subject");
    const sorted = [...groupGames].sort((a, b) => {
      const ia = DISPLAY_ORDER.indexOf(a.slug);
      const ib = DISPLAY_ORDER.indexOf(b.slug);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    const q = query.trim().toLowerCase();
    return sorted.filter((g) => {
      if (activeCategory !== "All" && g.category !== activeCategory) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, query]);

  return (
    <div className="space-y-5 sm:space-y-6 pb-4">
      {/* Warm Tangerine Hero Header matching primary #FFA365 */}
      <section className="relative overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,#FFB885_0%,#FFA365_55%,#E68647_100%)] p-5 sm:p-7 text-[#0B0D12] ios-type-free">
        {/* Decorative mortarboard & star line art */}
        <svg
          aria-hidden="true"
          viewBox="0 0 240 160"
          className="pointer-events-none absolute -right-4 top-2 h-40 w-auto opacity-30 sm:opacity-45"
        >
          <path d="M20 75 L120 35 L220 75 L120 115 Z" fill="#7C7AE6" stroke="#0B0D12" strokeWidth="3" />
          <path d="M62 94 L62 128 C62 142 178 142 178 128 L178 94" fill="none" stroke="#0B0D12" strokeWidth="3" />
          <path d="M206 82 L206 132" stroke="#0B0D12" strokeWidth="3" strokeLinecap="round" />
          <circle cx="206" cy="136" r="6" fill="#FDE68A" stroke="#0B0D12" strokeWidth="2.5" />
          <path d="M36 28l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#FDE68A" />
        </svg>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-3">
            <h1 className="font-display text-[1.875rem] sm:text-[2.375rem] font-extrabold tracking-tight leading-[1.04] text-[#0B0D12]">
              Subject Games
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B0D12] text-white px-4 py-2 text-[0.8125rem] font-bold">
                <SFBooksIcon className="w-4 h-4" />
                4 Subjects
              </span>
              <span className="inline-flex items-center rounded-full bg-white/35 border border-[#0B0D12]/10 text-[#0B0D12] px-4 py-2 text-[0.8125rem] font-bold">
                {games.length} Quests
              </span>
            </div>
          </div>

          <label className="relative flex items-center w-full lg:w-76 min-h-[44px] rounded-full bg-white/90 border border-[#0B0D12]/12 px-4 gap-2.5 focus-within:ring-2 focus-within:ring-[#0B0D12]/40">
            <SFSearchIcon className="w-4 h-4 text-[#0B0D12]/55 shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search subject games"
              aria-label="Search Subject games"
              className="w-full bg-transparent text-[0.9375rem] text-[#0B0D12] placeholder:text-[#0B0D12]/50 focus:outline-none"
            />
          </label>
        </div>
      </section>

      {/* Scrollable iOS Category Filter Chips */}
      <div
        role="group"
        aria-label="Filter subject category"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
      >
        {SUBJECT_FILTER_CHIPS.map((chip) => {
          const active = activeCategory === chip;
          return (
            <button
              key={chip}
              type="button"
              onClick={() => setActiveCategory(chip)}
              className={`min-h-[44px] shrink-0 rounded-full px-5 text-[0.875rem] font-semibold border transition-colors cursor-pointer ${
                active
                  ? "bg-[var(--ios-label)] text-[var(--ios-bg)] border-transparent"
                  : "bg-[var(--ios-elevated)] text-[var(--ios-label-secondary)] border-[var(--ios-glass-border)] hover:text-[var(--ios-label)]"
              }`}
            >
              {chip}
            </button>
          );
        })}
      </div>

      {/* Alternating Matte Charcoal & Soft Periwinkle Course Cards (Ref Image 4 Screen 2) */}
      {games.length === 0 ? (
        <div className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] py-12 px-5 text-center space-y-3">
          <p className="text-[1.0625rem] font-semibold text-[var(--ios-label)]">
            No subject games match your filter
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveCategory("All");
            }}
            className="oxyain-btn-primary text-[0.9375rem] px-6 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 ios-type-free">
          {games.map((game, idx) => {
            const isDarkCard = idx % 2 === 0;
            const renderArt =
              SUBJECT_ARTWORK[game.slug] ?? SUBJECT_ARTWORK["quantum-quiz"];
            return (
              <Link
                key={game.slug}
                href={`/games/${game.slug}`}
                className={`group relative overflow-hidden rounded-[28px] p-4 sm:p-6 min-h-[208px] sm:min-h-[224px] flex flex-col justify-between gap-3 sm:gap-4 transition-transform duration-300 ios-spring hover:-translate-y-1 active:scale-[0.98] ${
                  isDarkCard
                    ? "bg-[#14151B] text-white border border-white/[0.1]"
                    : "bg-[#C4C7FD] text-[#0B0D12] border border-[#0B0D12]/10"
                }`}
              >
                {/* Decorative organic curved stroke */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 260 180"
                  className="pointer-events-none absolute -right-8 -bottom-6 h-48 w-auto opacity-20"
                >
                  <path
                    d="M30 160 C90 20, 180 200, 240 40"
                    fill="none"
                    stroke={isDarkCard ? "#FA9B5A" : "#3730A3"}
                    strokeWidth="22"
                    strokeLinecap="round"
                  />
                </svg>

                <div className="relative z-10 flex items-center justify-between gap-3">
                  <span
                    className={`inline-flex items-center rounded-full px-3 py-1 text-[0.75rem] font-bold uppercase tracking-wider ${
                      isDarkCard
                        ? "bg-[#FA9B5A]/20 text-[#FA9B5A]"
                        : "bg-[#0B0D12]/12 text-[#312E81]"
                    }`}
                  >
                    {game.category}
                  </span>
                </div>

                <div className="relative z-10 flex items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <h2 className="font-display text-[1.4375rem] sm:text-[1.625rem] font-extrabold tracking-tight leading-tight">
                      {game.title}
                    </h2>
                    <p
                      className={`text-[0.875rem] leading-relaxed line-clamp-2 ${
                        isDarkCard ? "text-white/75" : "text-[#0B0D12]/75"
                      }`}
                    >
                      {game.description}
                    </p>
                  </div>
                  <div className="transition-transform duration-300 ios-spring group-hover:scale-105">
                    {renderArt()}
                  </div>
                </div>

                <div className="relative z-10 flex items-center justify-between gap-3 pt-1">
                  <span
                    className={`inline-flex items-center rounded-full px-3.5 py-1.5 text-[0.75rem] font-bold ${
                      isDarkCard
                        ? "bg-white/10 text-white/85"
                        : "bg-white/60 text-[#0B0D12]"
                    }`}
                  >
                    {game.durationLabel}
                  </span>

                  <span
                    className={`inline-flex items-center justify-center rounded-full px-5 min-h-[40px] text-[0.8125rem] font-bold transition-transform duration-200 ios-spring group-hover:scale-[1.03] ${
                      isDarkCard
                        ? "bg-white text-[#0B0D12]"
                        : "bg-[#0B0D12] text-white"
                    }`}
                  >
                    Play
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
