"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { getGameGroup, OXYAIN_GAMES } from "@/lib/oxyain-data";
import { SFBrainIcon, SFSearchIcon } from "@/components/icons/SFSymbols";

interface CardVisual {
  bgClass: string;
  renderArt: () => React.ReactNode;
}

const CARD_VISUALS: Record<string, CardVisual> = {
  "code-breaker": {
    bgClass: "bg-[linear-gradient(160deg,#141C30_0%,#0B101C_100%)] border border-white/10",
    renderArt: () => (
      <svg aria-hidden="true" viewBox="0 0 120 110" className="w-[78%] h-auto max-w-[180px] drop-shadow-[0_18px_28px_rgba(0,0,0,0.5)]">
        {[
          { x: 60, y: 18, c: "#E5E7EB" },
          { x: 40, y: 29, c: "#5B5CE6" },
          { x: 80, y: 29, c: "#5B5CE6" },
          { x: 60, y: 40, c: "#FFFFFF" },
          { x: 26, y: 48, c: "#E5E7EB" },
          { x: 94, y: 48, c: "#4F46E5" },
          { x: 46, y: 58, c: "#6366F1" },
          { x: 74, y: 58, c: "#E5E7EB" },
          { x: 60, y: 68, c: "#4F46E5" },
          { x: 40, y: 78, c: "#E5E7EB" },
          { x: 80, y: 78, c: "#6366F1" },
          { x: 60, y: 88, c: "#FFFFFF" },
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
  "number-rush": {
    bgClass: "bg-[linear-gradient(160deg,#7B78FF_0%,#5B58E6_100%)] border border-white/15",
    renderArt: () => (
      <Image
        src="/images/crhox/calculator-3d.png"
        alt=""
        width={180}
        height={180}
        aria-hidden="true"
        className="w-[74%] h-auto max-w-[172px] object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.32)]"
      />
    ),
  },
  "recall-grid": {
    bgClass: "bg-[linear-gradient(160deg,#00A88A_0%,#007865_100%)] border border-white/15",
    renderArt: () => (
      <svg aria-hidden="true" viewBox="0 0 112 112" className="w-[76%] h-auto max-w-[176px] drop-shadow-[0_18px_28px_rgba(0,0,0,0.38)]">
        <g transform="rotate(-10 56 56)">
          <rect x="10" y="10" width="92" height="92" rx="18" fill="#062B26" />
          {[0, 1, 2].flatMap((r) =>
            [0, 1, 2].map((c) => {
              const x = 18 + c * 26;
              const y = 18 + r * 26;
              const lit = (r === 0 && c === 0) || (r === 2 && c === 2);
              const center = r === 1 && c === 1;
              return (
                <rect
                  key={`${r}-${c}`}
                  x={x}
                  y={y}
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
          <circle cx="56" cy="56" r="6" fill="#FFFFFF" opacity="0.92" />
        </g>
      </svg>
    ),
  },
  "letter-memory": {
    bgClass: "bg-[linear-gradient(160deg,#FF7A45_0%,#E84F1E_100%)] border border-white/15",
    renderArt: () => (
      <svg aria-hidden="true" viewBox="0 0 124 108" className="w-[82%] h-auto max-w-[186px] drop-shadow-[0_16px_24px_rgba(0,0,0,0.32)]">
        <circle cx="62" cy="40" r="22" fill="#FFD1DC" />
        <circle cx="48" cy="42" r="14" fill="#FFC0CF" />
        <circle cx="76" cy="42" r="14" fill="#FFC0CF" />
        <circle cx="56" cy="39" r="2.2" fill="#4A2B36" />
        <circle cx="68" cy="39" r="2.2" fill="#4A2B36" />
        <path d="M58 45 Q62 49 66 45" stroke="#4A2B36" strokeWidth="2" strokeLinecap="round" fill="none" />
        <polygon points="62,4 65,12 73,12 67,17 69,25 62,20 55,25 57,17 51,12 59,12" fill="#FFD60A" />
        <g transform="rotate(-12 40 76)">
          <rect x="20" y="54" width="38" height="46" rx="8" fill="#FFFFFF" />
          <rect x="24" y="58" width="30" height="38" rx="5" fill="#2563EB" />
          <text x="39" y="84" textAnchor="middle" fontSize="22" fontWeight="800" fill="#FFFFFF">M</text>
        </g>
        <g transform="rotate(10 84 76)">
          <rect x="64" y="54" width="38" height="46" rx="8" fill="#FFFFFF" />
          <rect x="68" y="58" width="30" height="38" rx="5" fill="#0EA5E9" />
          <text x="83" y="84" textAnchor="middle" fontSize="22" fontWeight="800" fill="#FFFFFF">K</text>
        </g>
      </svg>
    ),
  },
  "number-series": {
    bgClass: "bg-[linear-gradient(160deg,#F5A623_0%,#C97600_100%)] border border-white/15",
    renderArt: () => (
      <div aria-hidden="true" className="grid grid-cols-2 gap-1.5 sm:gap-3 drop-shadow-[0_14px_22px_rgba(0,0,0,0.3)]">
        {["2", "6", "18", "?"].map((n, i) => (
          <span
            key={i}
            className={`h-10 w-10 sm:h-16 sm:w-16 rounded-xl sm:rounded-2xl flex items-center justify-center font-mono text-[1rem] sm:text-[1.625rem] font-extrabold ${
              n === "?"
                ? "bg-white text-[#C97600]"
                : "bg-black/25 text-white border border-white/25"
            }`}
          >
            {n}
          </span>
        ))}
      </div>
    ),
  },
  "numerical-matrix": {
    bgClass: "bg-[linear-gradient(160deg,#2D6DF6_0%,#153B96_100%)] border border-white/15",
    renderArt: () => (
      <div aria-hidden="true" className="grid grid-cols-3 gap-1 sm:gap-2 drop-shadow-[0_14px_22px_rgba(0,0,0,0.32)]">
        {["3", "5", "8", "4", "6", "10", "7", "2", "?"].map((v, i) => (
          <span
            key={i}
            className={`h-7 w-7 sm:h-11 sm:w-11 rounded-md sm:rounded-xl flex items-center justify-center font-mono text-[0.75rem] sm:text-[1.125rem] font-extrabold ${
              v === "?"
                ? "bg-[#FFD60A] text-[#0B1620]"
                : "bg-white/20 text-white border border-white/20"
            }`}
          >
            {v}
          </span>
        ))}
      </div>
    ),
  },
  "backward-span": {
    bgClass: "bg-[linear-gradient(160deg,#8A4EC2_0%,#52257D_100%)] border border-white/15",
    renderArt: () => (
      <div aria-hidden="true" className="flex flex-col items-center gap-1.5 sm:gap-3 drop-shadow-[0_14px_22px_rgba(0,0,0,0.32)]">
        <div className="flex items-center gap-1 sm:gap-2">
          {["9", "4", "7"].map((d, i) => (
            <span
              key={i}
              className="h-8 w-8 sm:h-12 sm:w-12 rounded-lg sm:rounded-2xl bg-white text-[#52257D] font-mono text-[0.9375rem] sm:text-[1.5rem] font-extrabold flex items-center justify-center"
            >
              {d}
            </span>
          ))}
        </div>
        <span className="text-[0.875rem] sm:text-[1.375rem] font-bold tracking-widest text-white/90">
          ← ← ←
        </span>
      </div>
    ),
  },
  "number-analogies": {
    bgClass: "bg-[linear-gradient(160deg,#0EA5E9_0%,#0369A1_100%)] border border-white/15",
    renderArt: () => (
      <div aria-hidden="true" className="flex flex-col items-center gap-1.5 sm:gap-2.5 drop-shadow-[0_14px_22px_rgba(0,0,0,0.3)]">
        <div className="flex items-center gap-1 sm:gap-2 font-mono font-extrabold">
          <span className="h-8 w-8 sm:h-12 sm:w-12 rounded-lg sm:rounded-2xl bg-white/20 border border-white/25 text-white text-[0.9375rem] sm:text-[1.375rem] flex items-center justify-center">3</span>
          <span className="text-white/80 text-[1rem] sm:text-[1.5rem]">:</span>
          <span className="h-8 w-8 sm:h-12 sm:w-12 rounded-lg sm:rounded-2xl bg-white text-[#0369A1] text-[0.9375rem] sm:text-[1.375rem] flex items-center justify-center">9</span>
        </div>
        <div className="flex items-center gap-1 sm:gap-2 font-mono font-extrabold">
          <span className="h-8 w-8 sm:h-12 sm:w-12 rounded-lg sm:rounded-2xl bg-white/20 border border-white/25 text-white text-[0.9375rem] sm:text-[1.375rem] flex items-center justify-center">5</span>
          <span className="text-white/80 text-[1rem] sm:text-[1.5rem]">:</span>
          <span className="h-8 w-8 sm:h-12 sm:w-12 rounded-lg sm:rounded-2xl bg-[#FFD60A] text-[#0B1620] text-[0.9375rem] sm:text-[1.375rem] flex items-center justify-center">?</span>
        </div>
      </div>
    ),
  },
  "odd-one-out": {
    bgClass: "bg-[linear-gradient(160deg,#EC4899_0%,#9D174D_100%)] border border-white/15",
    renderArt: () => (
      <div aria-hidden="true" className="grid grid-cols-2 gap-1.5 sm:gap-3 drop-shadow-[0_14px_22px_rgba(0,0,0,0.3)]">
        <span className="h-9 w-9 sm:h-14 sm:w-14 rounded-full bg-white/25 border border-white/30" />
        <span className="h-9 w-9 sm:h-14 sm:w-14 rounded-full bg-white/25 border border-white/30" />
        <span className="h-9 w-9 sm:h-14 sm:w-14 rounded-full bg-white/25 border border-white/30" />
        <span className="h-9 w-9 sm:h-14 sm:w-14 rounded-xl sm:rounded-2xl bg-[#FFD60A] border-2 border-white rotate-12" />
      </div>
    ),
  },
  "skyscrapers": {
    bgClass: "bg-[linear-gradient(160deg,#1E3A8A_0%,#0F172A_100%)] border border-white/15",
    renderArt: () => (
      <svg aria-hidden="true" viewBox="0 0 120 120" className="w-[74%] h-auto max-w-[165px]">
        <rect x="20" y="64" width="18" height="40" rx="4" fill="#38BDF8" />
        <rect x="44" y="42" width="18" height="62" rx="4" fill="#FFFFFF" />
        <rect x="68" y="20" width="18" height="84" rx="4" fill="#FFA365" />
        <rect x="92" y="54" width="18" height="50" rx="4" fill="#30D158" />
      </svg>
    ),
  },
  "peek-decision": {
    bgClass: "bg-[linear-gradient(160deg,#111827_0%,#030712_100%)] border border-white/15",
    renderArt: () => (
      <div aria-hidden="true" className="grid grid-cols-2 gap-2.5 w-[68%] max-w-[150px]">
        <span className="aspect-square rounded-2xl bg-[#FFA365]/25 border-2 border-[#FFA365] flex items-center justify-center">
          <span className="h-6 w-6 rounded-full bg-[#FFA365]" />
        </span>
        <span className="aspect-square rounded-2xl bg-white/8 border-2 border-white/20 flex items-center justify-center font-mono text-[1.25rem] font-extrabold text-white/50">?</span>
        <span className="aspect-square rounded-2xl bg-[#38BDF8]/25 border-2 border-[#38BDF8] flex items-center justify-center">
          <span className="h-6 w-6 rounded-full bg-[#38BDF8]" />
        </span>
        <span className="aspect-square rounded-2xl bg-[#FFA365]/25 border-2 border-[#FFA365] flex items-center justify-center">
          <span className="h-6 w-6 rounded-full bg-[#FFA365]" />
        </span>
      </div>
    ),
  },
  "paper-folding": {
    bgClass: "bg-[linear-gradient(160deg,#6D28D9_0%,#3B0764_100%)] border border-white/15",
    renderArt: () => (
      <svg aria-hidden="true" viewBox="0 0 120 120" className="w-[74%] h-auto max-w-[160px]">
        <rect x="16" y="16" width="88" height="88" rx="16" fill="#0B0D12" stroke="rgba(255,255,255,0.28)" strokeWidth="3" />
        <line x1="60" y1="18" x2="60" y2="102" stroke="#FFA365" strokeDasharray="5 4" strokeWidth="2.5" />
        <line x1="18" y1="60" x2="102" y2="60" stroke="#FFA365" strokeDasharray="5 4" strokeWidth="2.5" />
        <circle cx="38" cy="38" r="8" fill="#FFA365" />
        <circle cx="82" cy="38" r="8" fill="#FFA365" />
        <circle cx="38" cy="82" r="8" fill="#38BDF8" />
        <circle cx="82" cy="82" r="8" fill="#38BDF8" />
      </svg>
    ),
  },
  "mental-rotation": {
    bgClass: "bg-[linear-gradient(160deg,#0F4C81_0%,#0B2E52_100%)] border border-white/15",
    renderArt: () => (
      <svg aria-hidden="true" viewBox="0 0 120 120" className="w-[74%] h-auto max-w-[165px]">
        <g transform="rotate(-14 60 60)">
          <rect x="28" y="28" width="22" height="22" rx="5" fill="#FFA365" />
          <rect x="52" y="28" width="22" height="22" rx="5" fill="#FFD1AD" />
          <rect x="76" y="28" width="22" height="22" rx="5" fill="#FFA365" />
          <rect x="52" y="52" width="22" height="22" rx="5" fill="#FFFFFF" />
          <rect x="52" y="76" width="22" height="22" rx="5" fill="#FFA365" />
          <rect x="28" y="76" width="22" height="22" rx="5" fill="#38BDF8" />
        </g>
      </svg>
    ),
  },
  "abstract-matrices": {
    bgClass: "bg-[linear-gradient(160deg,#4C1D95_0%,#2E1065_100%)] border border-white/15",
    renderArt: () => (
      <svg aria-hidden="true" viewBox="0 0 120 120" className="w-[74%] h-auto max-w-[165px]">
        <rect x="14" y="14" width="92" height="92" rx="18" fill="#1E1B4B" stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" />
        <circle cx="38" cy="38" r="11" fill="#FFA365" />
        <rect x="52" y="27" width="20" height="20" rx="4" fill="#38BDF8" />
        <polygon points="88,27 98,47 78,47" fill="#30D158" />
        <polygon points="38,52 49,63 38,74 27,63" fill="#FDE047" />
        <circle cx="62" cy="63" r="10" fill="none" stroke="#FFFFFF" strokeWidth="3.5" />
        <rect x="78" y="53" width="20" height="20" rx="4" fill="#FFA365" />
        <polygon points="38,79 48,97 28,97" fill="#38BDF8" />
        <circle cx="62" cy="88" r="10" fill="#30D158" />
        <text x="88" y="95" fill="#FFA365" fontSize="22" fontWeight="800" textAnchor="middle">?</text>
      </svg>
    ),
  },
  "chimp-test": {
    bgClass: "bg-[linear-gradient(160deg,#B45309_0%,#78350F_100%)] border border-white/15",
    renderArt: () => (
      <div aria-hidden="true" className="grid grid-cols-2 gap-2.5 w-[72%] max-w-[155px]">
        {["1", "2", "3", "4"].map((n, i) => (
          <span
            key={n}
            className={`aspect-square rounded-2xl flex items-center justify-center font-mono text-[1.6rem] font-extrabold ${
              i === 0 ? "bg-[#FFA365] text-[#0B0D12]" : "bg-white/90 text-[#0B0D12]"
            }`}
          >
            {n}
          </span>
        ))}
      </div>
    ),
  },
  "reaction-speed": {
    bgClass: "bg-[linear-gradient(160deg,#047857_0%,#064E3B_100%)] border border-white/15",
    renderArt: () => (
      <svg aria-hidden="true" viewBox="0 0 120 120" className="w-[74%] h-auto max-w-[165px]">
        <circle cx="60" cy="60" r="44" fill="#052E16" stroke="#30D158" strokeWidth="6" />
        <path d="M64 26 L40 66 H58 L54 96 L82 54 H63 Z" fill="#FFA365" />
      </svg>
    ),
  },
  "stroop-focus": {
    bgClass: "bg-[linear-gradient(160deg,#1F2937_0%,#090A0F_100%)] border border-white/15",
    renderArt: () => (
      <div aria-hidden="true" className="flex flex-col items-center gap-1.5 font-display font-extrabold tracking-wide text-[1.35rem] leading-none">
        <span className="text-[#38BDF8]">RED</span>
        <span className="text-[#FFA365]">GREEN</span>
        <span className="text-[#FF453A]">BLUE</span>
      </div>
    ),
  },
  "cube-folding": {
    bgClass: "bg-[linear-gradient(160deg,#3730A3_0%,#1E1B4B_100%)] border border-white/15",
    renderArt: () => (
      <svg aria-hidden="true" viewBox="0 0 120 120" className="w-[74%] h-auto max-w-[165px]">
        <rect x="49" y="14" width="22" height="22" rx="4" fill="#FFA365" />
        <rect x="25" y="38" width="22" height="22" rx="4" fill="#38BDF8" />
        <rect x="49" y="38" width="22" height="22" rx="4" fill="#FFFFFF" />
        <rect x="73" y="38" width="22" height="22" rx="4" fill="#30D158" />
        <rect x="49" y="62" width="22" height="22" rx="4" fill="#FACC15" />
        <rect x="49" y="86" width="22" height="22" rx="4" fill="#F472B6" />
      </svg>
    ),
  },
  "calcudoku-grid": {
    bgClass: "bg-[linear-gradient(160deg,#0E7490_0%,#164E63_100%)] border border-white/15",
    renderArt: () => (
      <div aria-hidden="true" className="grid grid-cols-3 gap-1.5 w-[72%] max-w-[155px]">
        {[
          { v: "3+", n: "2", c: "#FFA365" },
          { v: "", n: "1", c: "#FFA365" },
          { v: "6×", n: "3", c: "#38BDF8" },
          { v: "", n: "3", c: "#30D158" },
          { v: "1−", n: "2", c: "#30D158" },
          { v: "", n: "1", c: "#38BDF8" },
          { v: "4+", n: "1", c: "#A78BFA" },
          { v: "", n: "3", c: "#A78BFA" },
          { v: "", n: "2", c: "#38BDF8" },
        ].map((cell, i) => (
          <span
            key={i}
            style={{ borderColor: cell.c }}
            className="aspect-square rounded-lg bg-[#0B0D12] border-2 flex items-center justify-center font-mono text-[0.95rem] font-extrabold text-white"
          >
            {cell.n}
          </span>
        ))}
      </div>
    ),
  },
  "balloon-risk": {
    bgClass: "bg-[linear-gradient(160deg,#EA580C_0%,#7C2D12_100%)] border border-white/15",
    renderArt: () => (
      <svg aria-hidden="true" viewBox="0 0 120 120" className="w-[72%] h-auto max-w-[160px]">
        <line x1="60" y1="78" x2="60" y2="108" stroke="rgba(255,255,255,0.65)" strokeWidth="2.5" />
        <circle cx="60" cy="48" r="30" fill="#FFA365" stroke="#FFFFFF" strokeWidth="3" />
        <circle cx="48" cy="36" r="7" fill="#FFFFFF" fillOpacity="0.55" />
        <text x="60" y="54" fill="#0B0D12" fontSize="14" fontWeight="800" textAnchor="middle">+90</text>
      </svg>
    ),
  },
};

const LOGIC_CATEGORY_CHIPS = [
  "All",
  "Math",
  "Logic",
  "Memory",
  "Spatial",
  "Abstract",
  "Chimp",
  "Reaction",
  "Attention",
  "Spatial 3D",
  "Grid Logic",
  "Decision",
] as const;

const DISPLAY_ORDER = [
  "code-breaker",
  "number-rush",
  "recall-grid",
  "letter-memory",
  "number-series",
  "numerical-matrix",
  "backward-span",
  "number-analogies",
  "odd-one-out",
  "skyscrapers",
  "peek-decision",
  "paper-folding",
  "mental-rotation",
  "abstract-matrices",
  "chimp-test",
  "reaction-speed",
  "stroop-focus",
  "cube-folding",
  "calcudoku-grid",
  "balloon-risk",
];

export function LogicMemoryView() {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] =
    useState<(typeof LOGIC_CATEGORY_CHIPS)[number]>("All");

  const games = useMemo(() => {
    const groupGames = OXYAIN_GAMES.filter((g) => getGameGroup(g) === "logic-memory");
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
    <div className="space-y-6 sm:space-y-7 pb-4">
      {/* Warm #FFA365 Hero Header matching Subject Games */}
      <section className="relative overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,#FFB885_0%,#FFA365_55%,#E68647_100%)] p-5 sm:p-7 text-[#0B0D12] ios-type-free">
        {/* Decorative isometric cognitive cubes & sparkle line art */}
        <svg
          aria-hidden="true"
          viewBox="0 0 240 160"
          className="pointer-events-none absolute -right-4 top-2 h-40 w-auto opacity-30 sm:opacity-45"
        >
          <path d="M90 36 L130 16 L170 36 L130 56 Z" fill="#FFFFFF" fillOpacity="0.65" stroke="#0B0D12" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M90 36 L90 78 L130 98 L130 56 Z" fill="#0B0D12" fillOpacity="0.16" stroke="#0B0D12" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M170 36 L170 78 L130 98 L130 56 Z" fill="#0B0D12" fillOpacity="0.28" stroke="#0B0D12" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M150 86 L184 70 L218 86 L184 102 Z" fill="#FDE68A" fillOpacity="0.7" stroke="#0B0D12" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M150 86 L150 120 L184 136 L184 102 Z" fill="#0B0D12" fillOpacity="0.14" stroke="#0B0D12" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M218 86 L218 120 L184 136 L184 102 Z" fill="#0B0D12" fillOpacity="0.26" stroke="#0B0D12" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M46 32l3.5 9 9 3.5-9 3.5-3.5 9-3.5-9-9-3.5 9-3.5z" fill="#FDE68A" stroke="#0B0D12" strokeWidth="1.8" />
          <circle cx="62" cy="112" r="5" fill="#FFFFFF" stroke="#0B0D12" strokeWidth="2" />
        </svg>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-3">
            <h1 className="font-display text-[1.875rem] sm:text-[2.375rem] font-extrabold tracking-tight leading-[1.04] text-[#0B0D12]">
              Logic &amp; Memory Games
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B0D12] text-white px-4 py-2 text-[0.8125rem] font-bold">
                <SFBrainIcon className="w-4 h-4" />
                {games.length} Games
              </span>
              <span className="inline-flex items-center rounded-full bg-white/35 border border-[#0B0D12]/10 text-[#0B0D12] px-4 py-2 text-[0.8125rem] font-bold">
                {LOGIC_CATEGORY_CHIPS.length - 1} Categories
              </span>
            </div>
          </div>

          <label className="relative flex items-center w-full lg:w-76 min-h-[44px] rounded-full bg-white/90 border border-[#0B0D12]/12 px-4 gap-2.5 focus-within:ring-2 focus-within:ring-[#0B0D12]/40">
            <SFSearchIcon className="w-4 h-4 text-[#0B0D12]/55 shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search games"
              aria-label="Search Logic and Memory games"
              className="w-full bg-transparent text-[0.9375rem] text-[#0B0D12] placeholder:text-[#0B0D12]/50 focus:outline-none"
            />
          </label>
        </div>
      </section>

      {/* Scrollable Category Filter Chips (13 Cognitive Categories) */}
      <div
        role="group"
        aria-label="Filter logic and memory category"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
      >
        {LOGIC_CATEGORY_CHIPS.map((chip) => {
          const active = activeCategory === chip;
          return (
            <button
              key={chip}
              type="button"
              onClick={() => setActiveCategory(chip)}
              className={`min-h-[44px] shrink-0 rounded-full px-4 text-[0.8125rem] sm:text-[0.875rem] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? "bg-[var(--ios-accent)] text-[var(--ios-accent-ink)] border-[var(--ios-accent)]"
                  : "bg-[var(--ios-elevated)] text-[var(--ios-label-secondary)] border-[var(--ios-glass-border)] hover:text-[var(--ios-label)]"
              }`}
            >
              {chip}
            </button>
          );
        })}
      </div>

      {/* 4-Column 9:16 Portrait Card Grid */}
      {games.length === 0 ? (
        <div className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] py-12 px-5 text-center space-y-3">
          <p className="text-[1.0625rem] font-semibold text-[var(--ios-label)]">
            No games match &ldquo;{query}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveCategory("All");
            }}
            className="ios-touch inline-flex items-center justify-center rounded-full bg-[var(--ios-accent)] text-[var(--ios-accent-ink)] px-6 text-[0.9375rem] font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {games.map((game) => {
            const visual = CARD_VISUALS[game.slug] ?? CARD_VISUALS["code-breaker"];
            return (
              <Link
                key={game.slug}
                href={`/games/${game.slug}`}
                className={`group min-h-[224px] sm:min-h-0 sm:aspect-[9/16] rounded-[20px] sm:rounded-[22px] p-4 sm:p-6 flex flex-col justify-between text-center transition-transform duration-300 ios-spring hover:-translate-y-1 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${visual.bgClass}`}
              >
                <div className="space-y-0.5">
                  <h2 className="font-display text-[1.0625rem] sm:text-[1.25rem] font-bold tracking-tight text-white leading-tight">
                    {game.title}
                  </h2>
                  <p className="text-[0.75rem] font-medium text-white/75">
                    {game.category}
                  </p>
                </div>

                <div className="my-auto py-2 sm:py-4 flex items-center justify-center transition-transform duration-300 ios-spring group-hover:scale-105">
                  {visual.renderArt()}
                </div>

                <p className="text-[0.75rem] sm:text-[0.8125rem] leading-relaxed text-white/85 text-left line-clamp-3">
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
