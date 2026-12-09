"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  SFArrowUpRightIcon,
  SFCheckSealIcon,
  SFSparklesIcon,
} from "@/components/icons/SFSymbols";

const MIND_LENSES = [
  {
    id: "reflex",
    label: "Reflex",
    headline: "Faster Calculation Speed",
    summary: "Short timed rounds sharpen split-second mental recall.",
    rings: [
      { label: "Speed", pct: 94, color: "#0A84FF" },
      { label: "Focus", pct: 86, color: "#30D158" },
      { label: "Accuracy", pct: 91, color: "#5AC8FA" },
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
      { label: "Calm", pct: 84, color: "#5AC8FA" },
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
      { label: "Streak", pct: 90, color: "#5AC8FA" },
    ],
    delta: "12-day streak",
  },
];

const FORMAT_MODES = [
  {
    id: "quiz",
    label: "Quiz",
    title: "Interactive Trivia",
    detail: "Instant explanations turn every miss into a quick insight.",
    sample: "Which particle defines an element's atomic number?",
  },
  {
    id: "arcade",
    label: "Arcade",
    title: "Timed Combo Sprint",
    detail: "Chain answers cleanly to build streak multipliers.",
    sample: "12 × 8 − 14 = ? · 1.2s target",
  },
  {
    id: "grid",
    label: "Grid",
    title: "Spatial Pattern Matrix",
    detail: "Watch luminous tiles flash, then reconstruct the sequence.",
    sample: "Level 4 · 5 glowing nodes",
  },
];

export function CognitiveLabSection() {
  const [lensId, setLensId] = useState("reflex");
  const [formatId, setFormatId] = useState("quiz");
  const [warmupAnswer, setWarmupAnswer] = useState<number | null>(null);

  const activeLens =
    MIND_LENSES.find((l) => l.id === lensId) ?? MIND_LENSES[0];
  const activeFormat =
    FORMAT_MODES.find((f) => f.id === formatId) ?? FORMAT_MODES[0];

  return (
    <section
      aria-label="Cognitive Growth Showcase"
      className="mx-auto max-w-[1240px] ios-px-responsive py-14 sm:py-22"
    >
      <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
        <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#0A84FF] mb-2">
          Built for Real Growth
        </p>
        <h2 className="font-display text-[clamp(1.75rem,5vw,2.85rem)] font-semibold tracking-tight text-white leading-tight">
          Measurable cognitive gains.
        </h2>
        <p className="mt-2.5 text-[14px] sm:text-[16px] text-white/60">
          Every game adapts to your pace and turns daily practice into visible
          progress.
        </p>
      </div>

      {/* Apple Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Left Main Bento: Animated Apple-Watch-Inspired Mind Rings */}
        <div className="lg:col-span-7 rounded-[28px] bg-[#0B1018] border border-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] p-5 sm:p-8 flex flex-col justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[12px] font-semibold text-[#0A84FF]">
                {activeLens.delta}
              </span>
              <h3 className="text-[22px] sm:text-[26px] font-bold tracking-tight text-white mt-0.5">
                {activeLens.headline}
              </h3>
            </div>

            {/* Apple Segmented Lens Control */}
            <div
              role="tablist"
              aria-label="Cognitive lens"
              className="grid grid-cols-3 rounded-full bg-white/[0.06] border border-white/[0.08] p-1 self-start sm:self-auto"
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
                    className="relative px-3.5 py-1.5 text-[12px] font-semibold rounded-full cursor-pointer transition-colors min-h-[36px]"
                  >
                    {active && (
                      <motion.span
                        layoutId="labLensPill"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 30,
                        }}
                        className="absolute inset-0 rounded-full bg-[#0A84FF]"
                      />
                    )}
                    <span
                      className={`relative z-10 ${
                        active ? "text-white" : "text-white/65 hover:text-white"
                      }`}
                    >
                      {lens.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center py-2">
            {/* Concentric Animated Rings */}
            <div className="relative mx-auto w-[180px] h-[180px] sm:w-[210px] sm:h-[210px] flex items-center justify-center">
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
                      <motion.circle
                        cx="100"
                        cy="100"
                        r={radius}
                        fill="none"
                        stroke={ring.color}
                        strokeWidth="13"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        initial={false}
                        animate={{ strokeDashoffset: targetOffset }}
                        transition={{
                          type: "spring",
                          stiffness: 120,
                          damping: 20,
                        }}
                      />
                    </g>
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
                  Index
                </span>
                <span className="text-[26px] font-extrabold tracking-tight text-white">
                  136
                </span>
              </div>
            </div>

            {/* Ring Legend + Description */}
            <div className="space-y-4">
              <p className="text-[14px] sm:text-[15px] leading-relaxed text-white/65">
                {activeLens.summary}
              </p>

              <div className="space-y-2.5">
                {activeLens.rings.map((ring) => (
                  <div
                    key={ring.label}
                    className="flex items-center justify-between rounded-xl bg-white/[0.04] border border-white/[0.06] px-3.5 py-2.5"
                  >
                    <span className="flex items-center gap-2 text-[13px] font-semibold text-white">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: ring.color }}
                      />
                      {ring.label}
                    </span>
                    <span className="text-[13px] font-bold text-white/85">
                      {ring.pct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Two Stacked Apple Bento Panels */}
        <div className="lg:col-span-5 flex flex-col gap-4 sm:gap-5">
          {/* Top Panel: Multi-Format Switcher */}
          <div className="flex-1 rounded-[28px] bg-[#0F1520] border border-white/[0.11] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SFSparklesIcon className="w-4 h-4 text-[#0A84FF]" />
                <span className="text-[13px] font-bold text-white">
                  One Lesson, Every Format
                </span>
              </div>
              <div className="flex items-center gap-1 rounded-full bg-white/[0.06] p-1">
                {FORMAT_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setFormatId(m.id)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                      formatId === m.id
                        ? "bg-white text-black"
                        : "text-white/65 hover:text-white"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeFormat.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="space-y-2"
              >
                <h3 className="text-[19px] font-bold text-white">
                  {activeFormat.title}
                </h3>
                <p className="text-[13px] text-white/60 leading-relaxed">
                  {activeFormat.detail}
                </p>
                <div className="rounded-xl bg-black/40 border border-white/[0.08] px-3.5 py-2.5 text-[12px] font-mono text-[#5AC8FA]">
                  {activeFormat.sample}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Bottom Panel: Instant Interactive Warmup */}
          <div className="rounded-[28px] bg-[#111824] border border-white/[0.13] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[#30D158]">
                Quick Warmup
              </span>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0A84FF] hover:underline"
              >
                <span>Open Dashboard</span>
                <SFArrowUpRightIcon className="w-3.5 h-3.5" />
              </Link>
            </div>

            <p className="text-[20px] sm:text-[22px] font-extrabold tracking-tight text-white font-mono">
              14 × 6 − 9 = ?
            </p>

            <div className="grid grid-cols-3 gap-2">
              {[73, 75, 79].map((val) => {
                const isChosen = warmupAnswer === val;
                const isCorrect = val === 75;
                let style =
                  "bg-white/[0.07] border-white/[0.1] text-white hover:bg-white/[0.14]";
                if (warmupAnswer !== null) {
                  if (isCorrect) {
                    style =
                      "bg-[#30D158] border-[#30D158] text-black";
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
