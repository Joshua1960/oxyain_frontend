"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  SFArrowUpRightIcon,
  SFChartBarIcon,
  SFCheckSealIcon,
  SFChevronRightIcon,
  SFStarIcon,
  SFTrophyIcon,
} from "@/components/icons/SFSymbols";

const LEADERBOARD_DATA = {
  friends: [
    { name: "Alex", xp: "2,450", initials: "A", bg: "bg-[#FF8243]" },
    { name: "Emma", xp: "1,980", initials: "E", bg: "bg-[#8B5CF6]" },
    { name: "Noah", xp: "1,760", initials: "N", bg: "bg-[#0A84FF]" },
    { name: "Lily", xp: "1,420", initials: "L", bg: "bg-[#30D158]" },
    { name: "Ethan", xp: "1,230", initials: "E", bg: "bg-[#FBBF24]" },
  ],
  global: [
    { name: "Zara", xp: "14,820", initials: "Z", bg: "bg-[#FF8243]" },
    { name: "Tobi", xp: "13,940", initials: "T", bg: "bg-[#0A84FF]" },
    { name: "Maya", xp: "12,610", initials: "M", bg: "bg-[#8B5CF6]" },
    { name: "Liam", xp: "11,480", initials: "L", bg: "bg-[#30D158]" },
    { name: "Amira", xp: "10,950", initials: "A", bg: "bg-[#FBBF24]" },
  ],
} as const;

const RANK_PILL_STYLES = [
  "bg-[#FBBF24] text-[#0B0D12]",
  "bg-[#CBD5E1] text-[#0B0D12]",
  "bg-[#FB923C] text-[#0B0D12]",
  "bg-white/[0.12] text-white/80",
  "bg-white/[0.12] text-white/80",
] as const;

const MIND_LENSES = [
  {
    id: "reflex",
    label: "Reflex",
    headline: "Faster Calculation Speed",
    summary: "Short timed rounds sharpen split-second mental recall.",
    rings: [
      { label: "Speed", pct: 94, color: "#0A84FF" },
      { label: "Focus", pct: 86, color: "#30D158" },
      { label: "Accuracy", pct: 91, color: "#FF9F0A" },
    ],
    delta: "+18% this week",
  },
  {
    id: "recall",
    label: "Recall",
    headline: "Deeper Spatial Memory",
    summary: "Progressive pattern sequences expand working memory span.",
    rings: [
      { label: "Memory", pct: 92, color: "#0A84FF" },
      { label: "Retention", pct: 89, color: "#30D158" },
      { label: "Calm", pct: 84, color: "#FF9F0A" },
    ],
    delta: "8-node span",
  },
  {
    id: "reason",
    label: "Reasoning",
    headline: "Structured Problem Solving",
    summary: "Deduction grids and science puzzles build analytical clarity.",
    rings: [
      { label: "Logic", pct: 96, color: "#0A84FF" },
      { label: "STEM", pct: 88, color: "#30D158" },
      { label: "Streak", pct: 90, color: "#FF9F0A" },
    ],
    delta: "12-day streak",
  },
];

export function CognitiveLabSection() {
  const [boardTab, setBoardTab] = useState<"friends" | "global">("friends");
  const [lensId, setLensId] = useState("reflex");
  const [warmupAnswer, setWarmupAnswer] = useState<number | null>(null);

  const activeLens =
    MIND_LENSES.find((l) => l.id === lensId) ?? MIND_LENSES[0];
  const entries = LEADERBOARD_DATA[boardTab];

  return (
    <section
      aria-label="Leaderboard and Cognitive Growth"
      className="mx-auto max-w-[1200px] ios-px-responsive py-12 sm:py-20 [content-visibility:auto] [contain-intrinsic-size:auto_620px]"
    >
      <div className="text-center max-w-2xl mx-auto mb-9 sm:mb-12">
        <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#FF9F0A] mb-2">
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
        {/* Left: "YOU'RE AMAZING!" Leaderboard Card (Ref Phone 3) */}
        <article className="lg:col-span-6 rounded-[28px] overflow-hidden border border-white/[0.1] bg-[#0B0D14]/96 md:bg-[#0B0D14]/92 md:backdrop-blur-md shadow-[0_24px_65px_rgba(0,0,0,0.55)] flex flex-col">
          {/* Warm Orange Curved-Wave Header */}
          <div className="relative overflow-hidden bg-[linear-gradient(135deg,#FFB86B_0%,#FF8243_58%,#F25C2A_100%)] px-5 pt-5 pb-8 sm:px-6 sm:pt-6 sm:pb-9 text-[#0B0D12]">
            <svg
              aria-hidden="true"
              viewBox="0 0 420 180"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 w-full h-full opacity-55"
            >
              <path
                d="M235,0 C285,55 260,120 420,145 L420,0 Z"
                fill="#FFFFFF"
                fillOpacity="0.28"
              />
              <path
                d="M0,128 C95,90 165,168 290,180 L0,180 Z"
                fill="#FFFFFF"
                fillOpacity="0.2"
              />
            </svg>

            <div className="relative z-10 flex items-center justify-between gap-2 mb-3">
              <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#0B0D12]/80">
                Leaderboard
              </span>
              <span className="rounded-full bg-[#0B0D12]/16 px-3 py-1 text-[11px] font-bold text-[#0B0D12] whitespace-nowrap">
                This Week
              </span>
            </div>

            <div className="relative z-10 flex items-center justify-between gap-3">
              <div className="space-y-1.5">
                <h3 className="font-poster uppercase text-[2rem] sm:text-[2.45rem] leading-[0.94] text-[#0B0D12]">
                  YOU&apos;RE
                  <br />
                  AMAZING!
                </h3>
                <p className="text-[13px] sm:text-[14px] font-medium text-[#0B0D12]/80">
                  Keep learning and climb higher!
                </p>
              </div>

              <span
                aria-hidden="true"
                className="inline-flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-[22px] bg-[#0B0D12]/14 text-[#0B0D12] shadow-inner"
              >
                <SFTrophyIcon className="w-9 h-9 sm:w-11 sm:h-11" />
              </span>
            </div>
          </div>

          {/* Overlapping Rounded Dark Sheet Body */}
          <div className="relative z-10 -mt-4 flex-1 rounded-t-[24px] bg-[#0B0D14] px-5 pt-5 pb-5 space-y-3.5 flex flex-col">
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
                        ? "bg-[#FF8243] text-[#0B0D12] shadow-sm"
                        : "text-white/65 hover:text-white"
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            {/* 5 Ranked Scholar Rows */}
            <ol className="space-y-2 flex-1">
              {entries.map((entry, idx) => (
                <li
                  key={`${boardTab}-${entry.name}`}
                  className={`flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 border transition-colors ${
                    idx === 0
                      ? "bg-[#FBBF24]/[0.1] border-[#FBBF24]/30"
                      : "bg-white/[0.04] border-white/[0.07]"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`h-7 w-7 shrink-0 rounded-full text-[12px] font-extrabold inline-flex items-center justify-center tabular-nums ${
                        RANK_PILL_STYLES[idx] ?? RANK_PILL_STYLES[4]
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`h-8 w-8 shrink-0 rounded-full ${entry.bg} text-[#0B0D12] font-extrabold text-[13px] inline-flex items-center justify-center`}
                    >
                      {entry.initials}
                    </span>
                    <span className="text-[14px] font-bold text-white truncate">
                      {entry.name}
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1.5 text-[14px] font-extrabold tabular-nums text-white shrink-0">
                    {entry.xp}
                    <SFStarIcon className="w-4 h-4 text-[#FBBF24]" />
                  </span>
                </li>
              ))}
            </ol>

            <div className="pt-1 space-y-2 text-center">
              <Link
                href="/dashboard"
                className="oxyain-btn-primary ios-touch w-full min-h-[48px] text-[0.9375rem]"
              >
                <SFChartBarIcon className="w-4 h-4" />
                <span>Keep Learning</span>
                <SFChevronRightIcon className="w-4 h-4" />
              </Link>
              <p className="text-[12px] text-white/50">
                Complete more challenges to climb the leaderboard!
              </p>
            </div>
          </div>
        </article>

        {/* Right: Stacked Mind Rings + Interactive Quick Warmup */}
        <div className="lg:col-span-6 flex flex-col gap-5">
          {/* Mind Rings Card */}
          <div className="flex-1 rounded-[28px] bg-[#0B1018]/92 md:bg-[#0B1018]/85 md:backdrop-blur-md border border-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[12px] font-semibold text-[#0A84FF]">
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
                          ? "bg-[#0A84FF] text-white shadow-sm"
                          : "text-white/65 hover:text-white"
                      }`}
                    >
                      {lens.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-center">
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
                    Index
                  </span>
                  <span className="text-[24px] font-extrabold tracking-tight text-white tabular-nums">
                    136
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
                      className="flex items-center justify-between rounded-xl bg-white/[0.04] border border-white/[0.06] px-3.5 py-2"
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
          </div>

          {/* Interactive Quick Warmup */}
          <div className="rounded-[28px] bg-[#111824]/88 backdrop-blur-md border border-white/[0.13] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] font-bold uppercase tracking-wider text-[#30D158]">
                Quick Warmup
              </span>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0A84FF] hover:underline whitespace-nowrap"
              >
                <span>Open Dashboard</span>
                <SFArrowUpRightIcon className="w-3.5 h-3.5" />
              </Link>
            </div>

            <p className="text-[20px] sm:text-[22px] font-extrabold tracking-tight text-white font-mono">
              14 × 6 − 9 = ?
            </p>

            <div className="grid grid-cols-3 gap-2.5">
              {[73, 75, 79].map((val) => {
                const isChosen = warmupAnswer === val;
                const isCorrect = val === 75;
                let style =
                  "bg-white/[0.07] border-white/[0.1] text-white hover:bg-white/[0.14]";
                if (warmupAnswer !== null) {
                  if (isCorrect) {
                    style = "bg-[#30D158] border-[#30D158] text-black";
                  } else if (isChosen) {
                    style = "bg-[#FF453A] border-[#FF453A] text-white";
                  }
                }
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setWarmupAnswer(val)}
                    className={`ios-touch rounded-xl border font-mono font-bold text-[16px] transition-all active:scale-95 cursor-pointer ${style}`}
                  >
                    {val}
                  </button>
                );
              })}
            </div>

            {warmupAnswer !== null && (
              <p className="text-[12px] text-white/75 flex items-center gap-1.5">
                <SFCheckSealIcon className="w-4 h-4 text-[#30D158] shrink-0" />
                <span>
                  {warmupAnswer === 75
                    ? "Spot on! 14 × 6 = 84, minus 9 = 75."
                    : "Close — 14 × 6 = 84, and 84 − 9 = 75."}
                </span>
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
