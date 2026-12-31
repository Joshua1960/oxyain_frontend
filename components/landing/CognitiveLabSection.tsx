"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useOxyain } from "@/components/providers/OxyainProvider";
import {
  SFChartBarIcon,
  SFStarIcon,
  SFTrophyIcon,
} from "@/components/icons/SFSymbols";

const LEADERBOARD_DATA = {
  friends: [
    { name: "Alex", xp: "245", initials: "A", accent: true },
    { name: "Emma", xp: "198", initials: "E", accent: false },
    { name: "Noah", xp: "176", initials: "N", accent: true },
    { name: "Lily", xp: "142", initials: "L", accent: false },
    { name: "Ethan", xp: "123", initials: "E", accent: false },
  ],
  global: [
    { name: "Zara", xp: "842", initials: "Z", accent: true },
    { name: "Tobi", xp: "790", initials: "T", accent: false },
    { name: "Maya", xp: "725", initials: "M", accent: true },
    { name: "Liam", xp: "680", initials: "L", accent: false },
    { name: "Amira", xp: "615", initials: "A", accent: false },
  ],
} as const;

const RANK_PILL_STYLES = [
  "bg-[#FFA365] text-[#000000]",
  "bg-white text-[#000000]",
  "bg-white/15 text-white",
  "bg-white/12 text-white/85",
  "bg-white/12 text-white/85",
] as const;

const MIND_LENSES = [
  {
    id: "racing",
    label: "3D Race",
    headline: "3D Racing Arenas",
    summary:
      "Race cars, sprinters, and superbikes by answering fast across STEM, words, and general knowledge.",
    rings: [
      { label: "Car", pct: 94, color: "#FFA365" },
      { label: "Sprint", pct: 88, color: "#FFFFFF" },
      { label: "Bike", pct: 91, color: "rgba(255,163,101,0.5)" },
    ],
    delta: "3 Arenas",
    centerStat: "3",
    centerLabel: "Arenas",
  },
  {
    id: "logic",
    label: "Logic",
    headline: "12 Brain Drills",
    summary:
      "Short, randomized puzzles covering memory grids, sequences, chimp recall, and focus.",
    rings: [
      { label: "Memory", pct: 92, color: "#FFA365" },
      { label: "Logic", pct: 87, color: "#FFFFFF" },
      { label: "Speed", pct: 95, color: "rgba(255,163,101,0.5)" },
    ],
    delta: "12 Games",
    centerStat: "12",
    centerLabel: "Games",
  },
  {
    id: "subjects",
    label: "Subjects",
    headline: "6 Subject Quests",
    summary:
      "Core Science, Word, Geography, and Math quests built for quick mobile rounds and replayability.",
    rings: [
      { label: "Science", pct: 90, color: "#FFA365" },
      { label: "Word", pct: 86, color: "#FFFFFF" },
      { label: "Math", pct: 93, color: "rgba(255,163,101,0.5)" },
    ],
    delta: "6 Quests",
    centerStat: "6",
    centerLabel: "Quests",
  },
];

export function CognitiveLabSection() {
  const { user } = useOxyain();
  const [boardTab, setBoardTab] = useState<"friends" | "global">("friends");
  const [lensId, setLensId] = useState("racing");

  const activeLens =
    MIND_LENSES.find((l) => l.id === lensId) ?? MIND_LENSES[0];
  const entries = LEADERBOARD_DATA[boardTab].slice(0, 3);

  return (
    <section
      aria-label="Leaderboard and Cognitive Growth"
      className="mx-auto max-w-[1200px] ios-px-responsive py-12 sm:py-20 [content-visibility:auto] [contain-intrinsic-size:auto_620px]"
    >
      <div className="text-center max-w-2xl mx-auto mb-9 sm:mb-12">
        <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#FFA365] mb-2">
          Built for Real Growth
        </p>
        <h2 className="font-poster uppercase tracking-[0.02em] text-[clamp(2rem,5.5vw,3.25rem)] leading-[0.95] text-white">
          Climb Higher Every Day
        </h2>
        <p className="mt-2.5 text-[14px] sm:text-[16px] text-white/60">
          Compete on live XP leaderboards and turn daily drills into measurable
          cognitive gains.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Leaderboard Card (Strict 3-colour chamfered silhouette) */}
        <div className="lg:col-span-6 oxyain-clip-chamfer-both bg-white/14 p-[1px] flex flex-col">
        <article className="flex-1 oxyain-clip-chamfer-both overflow-hidden bg-[#0A0A0B] flex flex-col">
          {/* Primary #FFA365 Curved-Wave Header (Compact) */}
          <div className="relative overflow-hidden bg-[#FFA365] px-5 pt-4 pb-4 sm:px-6 sm:pt-4 sm:pb-5 text-[#000000]">
            <svg
              aria-hidden="true"
              viewBox="0 0 420 180"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 w-full h-full opacity-55"
            >
              <path
                d="M235,0 C285,55 260,120 420,145 L420,0 Z"
                fill="#FFFFFF"
                fillOpacity="0.34"
              />
              <path
                d="M0,128 C95,90 165,168 290,180 L0,180 Z"
                fill="#FFFFFF"
                fillOpacity="0.24"
              />
            </svg>

            <div className="relative z-10 flex items-center justify-between gap-2 mb-2">
              <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#000000]/80">
                Leaderboard
              </span>
              <span className="rounded-full bg-[#000000]/14 px-3 py-1 text-[11px] font-bold text-[#000000] whitespace-nowrap tabular-nums">
                {user.isSignedIn ? `Sample · Lv.${user.level}` : "Weekly Sample Rankings"}
              </span>
            </div>

            <div className="relative z-10 flex items-center justify-between gap-3">
              <h3 className="font-poster uppercase text-[1.625rem] sm:text-[1.875rem] leading-[0.95] text-[#000000]">
                YOU&apos;RE AMAZING!
              </h3>

              <span
                aria-hidden="true"
                className="inline-flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center oxyain-clip-hex bg-[#000000]/15 text-[#000000]"
              >
                <SFTrophyIcon className="w-6 h-6 sm:w-7 sm:h-7" />
              </span>
            </div>
          </div>

          {/* Black Sheet Body */}
          <div className="relative z-10 flex-1 rounded-none bg-[#0A0A0B] px-5 pt-4 pb-5 flex flex-col justify-between gap-3.5">
            <div className="space-y-3">
              {/* Friends | Global Segmented Toggle */}
              <div
                role="tablist"
                aria-label="Leaderboard scope"
                className="grid grid-cols-2 rounded-full bg-white/[0.06] border border-white/[0.08] p-1"
              >
                {(["friends", "global"] as const).map((tab) => {
                  const active = boardTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setBoardTab(tab)}
                      className={`min-h-[40px] rounded-full text-[13px] font-semibold capitalize whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? "bg-[#FFA365] text-[#000000]"
                          : "text-white/65 hover:text-white"
                      }`}
                    >
                      {tab === "friends" ? "Friend Groups" : "Global"}
                    </button>
                  );
                })}
              </div>

              {/* Top 3 Ranked Scholar Rows */}
              <ol className="space-y-2">
                {entries.map((entry, idx) => (
                  <li
                    key={`${boardTab}-${entry.name}`}
                    className={`flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2 border transition-colors ${
                      idx === 0
                        ? "bg-[#FFA365]/12 border-[#FFA365]/35"
                        : "bg-white/[0.04] border-white/[0.08]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`h-7 w-7 shrink-0 text-[12px] font-extrabold inline-flex items-center justify-center tabular-nums ${
                          idx === 0 ? "oxyain-clip-hex" : "rounded-full"
                        } ${
                          RANK_PILL_STYLES[idx] ?? RANK_PILL_STYLES[4]
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`h-8 w-8 shrink-0 rounded-full font-extrabold text-[13px] inline-flex items-center justify-center ${
                          entry.accent
                            ? "bg-[#FFA365] text-[#000000]"
                            : "bg-white/15 text-white"
                        }`}
                      >
                        {entry.initials}
                      </span>
                      <span className="text-[14px] font-bold text-white truncate">
                        {entry.name}
                      </span>
                    </div>

                    <span className="inline-flex items-center gap-1.5 text-[14px] font-extrabold tabular-nums text-white shrink-0">
                      {entry.xp}
                      <SFStarIcon className="w-4 h-4 text-[#FFA365]" />
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            <Link
              href="/dashboard"
              className="oxyain-btn-primary ios-touch w-full min-h-[46px] text-[0.9375rem]"
            >
              <SFChartBarIcon className="w-4 h-4" />
              <span>Open Leaderboard</span>
            </Link>
          </div>
        </article>
        </div>

        {/* Right: Equal-Height Game Hubs Rings Card */}
        <div className="lg:col-span-6 oxyain-clip-chamfer-both bg-white/14 p-[1px] flex flex-col">
        <article className="flex-1 oxyain-clip-chamfer-both bg-[#0C0C0E] p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[12px] font-semibold text-[#FFA365]">
                {activeLens.delta}
              </span>
              <h3 className="text-[20px] sm:text-[22px] font-bold tracking-tight text-white mt-0.5">
                {activeLens.headline}
              </h3>
            </div>

            <div
              role="tablist"
              aria-label="Cognitive lens"
              className="grid grid-cols-3 rounded-full bg-white/[0.06] border border-white/[0.08] p-1"
            >
              {MIND_LENSES.map((lens) => {
                const active = lens.id === lensId;
                return (
                  <button
                    key={lens.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setLensId(lens.id)}
                    className={`relative px-2.5 sm:px-3.5 py-1.5 text-[12px] font-semibold whitespace-nowrap rounded-full cursor-pointer transition-colors min-h-[44px] ${
                      active
                        ? "bg-[#FFA365] text-[#000000]"
                        : "text-white/65 hover:text-white"
                    }`}
                  >
                    {lens.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-center flex-1">
            <div className="relative mx-auto w-[156px] h-[156px] sm:w-[172px] sm:h-[172px] flex items-center justify-center">
              <svg
                aria-hidden="true"
                viewBox="0 0 200 200"
                className="w-full h-full -rotate-90"
              >
                {activeLens.rings.map((ring, idx) => {
                  const radius = 82 - idx * 21;
                  const circumference = 2 * Math.PI * radius;
                  const targetOffset =
                    circumference - (ring.pct / 100) * circumference;

                  return (
                    <g key={ring.label}>
                      <circle
                        cx="100"
                        cy="100"
                        r={radius}
                        fill="none"
                        stroke="rgba(255,255,255,0.08)"
                        strokeWidth="13"
                      />
                      <circle
                        cx="100"
                        cy="100"
                        r={radius}
                        fill="none"
                        stroke={ring.color}
                        strokeWidth="13"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={targetOffset}
                        className="transition-[stroke-dashoffset] duration-700 ios-spring"
                      />
                    </g>
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
                  {activeLens.centerLabel}
                </span>
                <span className="text-[24px] font-extrabold tracking-tight text-white tabular-nums">
                  {activeLens.centerStat}
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-[13px] sm:text-[14px] leading-relaxed text-white/65">
                {activeLens.summary}
              </p>

              <div className="space-y-2">
                {activeLens.rings.map((ring) => (
                  <div
                    key={ring.label}
                    className="flex items-center justify-between rounded-xl bg-white/[0.04] border border-white/[0.08] px-3.5 py-2"
                  >
                    <span className="flex items-center gap-2 text-[13px] font-semibold text-white">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: ring.color }}
                      />
                      {ring.label}
                    </span>
                    <span className="text-[13px] font-bold tabular-nums text-white/85">
                      {ring.pct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </article>
        </div>
      </div>
    </section>
  );
}
