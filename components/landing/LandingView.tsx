"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { FAN_DECK_CARDS, SUBJECT_DISCIPLINES } from "@/lib/oxyain-data";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { IOSTabBar } from "@/components/navigation/IOSTabBar";
import { OxyainLogo } from "@/components/brand/OxyainLogo";
import {
  SFArrowUpRightIcon,
  SFBoltIcon,
  SFBooksIcon,
  SFBrainIcon,
  SFChartBarIcon,
  SFChevronLeftIcon,
  SFChevronRightIcon,
  SFCrownIcon,
  SFFlameIcon,
  SFPlayIcon,
  SFSearchIcon,
  SFSparklesIcon,
  SFTrophyIcon,
} from "@/components/icons/SFSymbols";

const Landing3DBackground = dynamic(
  () =>
    import("@/components/landing/Landing3DBackground").then(
      (m) => m.Landing3DBackground,
    ),
  { ssr: false },
);

const CognitiveLabSection = dynamic(
  () =>
    import("@/components/landing/CognitiveLabSection").then(
      (m) => m.CognitiveLabSection,
    ),
  { ssr: false },
);

const HERO_STATS = [
  {
    value: "14+",
    label: "Brain Games",
    color: "text-[#FF9F0A]",
    tint: "bg-[#FF9F0A]/16",
    Icon: SFFlameIcon,
  },
  {
    value: "3D",
    label: "Racing Arenas",
    color: "text-[#0A84FF]",
    tint: "bg-[#0A84FF]/16",
    Icon: SFBoltIcon,
  },
  {
    value: "100",
    label: "Recall Levels",
    color: "text-[#8B5CF6]",
    tint: "bg-[#8B5CF6]/16",
    Icon: SFChartBarIcon,
  },
  {
    value: "6",
    label: "Core Subjects",
    color: "text-[#FBBF24]",
    tint: "bg-[#FBBF24]/16",
    Icon: SFCrownIcon,
  },
] as const;

const QUICK_SUBJECT_TILES = [
  {
    title: "Math",
    meta: "12 drills",
    href: "/games/number-rush",
    tint: "bg-[#FF7A45]/18",
    border: "border-[#FF7A45]/28",
    color: "text-[#FF9166]",
    Icon: SFBoltIcon,
  },
  {
    title: "Logic",
    meta: "10 drills",
    href: "/games/code-breaker",
    tint: "bg-[#8B5CF6]/18",
    border: "border-[#8B5CF6]/28",
    color: "text-[#B49AFF]",
    Icon: SFBrainIcon,
  },
  {
    title: "Memory",
    meta: "8 drills",
    href: "/games/recall-grid",
    tint: "bg-[#0A84FF]/18",
    border: "border-[#0A84FF]/28",
    color: "text-[#64B5FF]",
    Icon: SFSparklesIcon,
  },
  {
    title: "Science",
    meta: "10 drills",
    href: "/games/quantum-quiz",
    tint: "bg-[#FBBF24]/18",
    border: "border-[#FBBF24]/28",
    color: "text-[#FCD34D]",
    Icon: SFBooksIcon,
  },
] as const;

export function LandingView() {
  const { setSpotlightOpen, user } = useOxyain();
  const [activeFanIdx, setActiveFanIdx] = useState(2);
  const [selectedHeroCard, setSelectedHeroCard] = useState<
    "left" | "center" | "right"
  >("center");

  const activeFanCard = FAN_DECK_CARDS[activeFanIdx] ?? FAN_DECK_CARDS[2];
  const stepFan = (dir: -1 | 1) => {
    setActiveFanIdx(
      (prev) => (prev + dir + FAN_DECK_CARDS.length) % FAN_DECK_CARDS.length,
    );
  };

  return (
    <div className="relative isolate min-h-screen bg-[#06080d] text-white flex flex-col pb-[calc(76px+env(safe-area-inset-bottom))] lg:pb-0 selection:bg-[#0A84FF]/40">
      <Landing3DBackground />

      {/* ==================== TOP BAR ==================== */}
      <header className="sticky top-0 z-30 pt-safe bg-[#06080d]/70 backdrop-blur-2xl border-b border-white/[0.06]">
        <div className="mx-auto max-w-[1280px] ios-px-responsive h-16 flex items-center justify-between gap-2">
          {/* Left: OXYAIN wordmark + subtle dots */}
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              aria-label="Oxyain Home"
              className="ios-touch inline-flex items-center font-display font-extrabold tracking-[0.02em] text-[16px] xxs:text-[18px] sm:text-[20px] text-white shrink-0"
            >
              <OxyainLogo forceDark />
            </Link>
            <div
              aria-hidden="true"
              className="hidden lg:flex items-center gap-2 text-white/35"
            >
              <span className="h-1 w-1 rounded-full bg-current" />
              <span className="h-1 w-1 rounded-full bg-current" />
              <span className="h-1 w-1 rounded-full bg-current" />
            </div>
          </div>

          {/* Right: Dots + Dashboard link + Signup pill + Search */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <div
              aria-hidden="true"
              className="hidden lg:flex items-center gap-2 text-white/35 mr-1"
            >
              <span className="h-1 w-1 rounded-full bg-current" />
              <span className="h-1 w-1 rounded-full bg-current" />
              <span className="h-1 w-1 rounded-full bg-current" />
            </div>

            <Link
              href="/dashboard"
              className="hidden sm:inline-flex items-center px-3 py-2 text-[13px] font-medium text-white/75 hover:text-white transition-colors min-h-[40px]"
            >
              Dashboard
            </Link>

            <Link
              href={user.isSignedIn ? "/dashboard" : "/auth?mode=signup"}
              className="inline-flex items-center justify-center rounded-full bg-white hover:bg-white/90 text-[#000000] font-semibold text-[12px] sm:text-[13px] px-3 xs:px-4 min-h-[44px] sm:min-h-[40px] transition-transform active:scale-95 whitespace-nowrap"
            >
              {user.isSignedIn ? `Lv.${user.level}` : "Signup"}
            </Link>

            <button
              type="button"
              onClick={() => setSpotlightOpen(true)}
              aria-label="Search games and subjects"
              className="ios-touch inline-flex items-center justify-center rounded-full text-white/75 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
            >
              <SFSearchIcon className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1">
        {/* ==================== HERO SECTION (Ref Phone 1) ==================== */}
        <section className="relative overflow-hidden pt-10 sm:pt-14 pb-10 sm:pb-16">
          <div className="relative z-10 mx-auto max-w-[1200px] ios-px-responsive text-center">
            <h1 className="font-poster uppercase tracking-[0.02em] leading-[0.86] text-[clamp(3.35rem,16vw,10.5rem)] text-white transition-all duration-500">
              FUN GAMES
            </h1>
            <p className="font-poster uppercase tracking-[0.03em] leading-[0.94] text-[clamp(2rem,9.2vw,5.6rem)] text-white/92 mt-2 sm:mt-2.5">
              EDUCATIVE MIND
            </p>

            {/* Primary Hero Call to Action */}
            <div className="mt-6 sm:mt-7 flex flex-col items-center justify-center gap-2.5">
              <Link
                href={user.isSignedIn ? "/dashboard" : "/auth?mode=signup"}
                className="oxyain-btn-primary ios-touch w-full xs:w-auto text-[0.9375rem] sm:text-[1rem] px-9 min-h-[50px]"
              >
                <SFPlayIcon className="w-4 h-4" />
                <span>{user.isSignedIn ? "Open Dashboard" : "Get Started"}</span>
                <SFChevronRightIcon className="w-4 h-4" />
              </Link>

              {!user.isSignedIn && (
                <p className="text-[13px] text-white/60">
                  Already have an account?{" "}
                  <Link
                    href="/auth?mode=signin"
                    className="font-semibold text-[#FF9F0A] hover:underline"
                  >
                    Sign In
                  </Link>
                </p>
              )}
            </div>

            {/* 3-Card 3D Racing Showcase */}
            <div className="mt-10 sm:mt-12 mx-auto max-w-[920px]">
              <div className="flex items-end justify-center gap-2 sm:gap-4 pt-6 sm:pt-8">
                <button
                  type="button"
                  onClick={() => setSelectedHeroCard("left")}
                  aria-label="Preview Car Racing 3D game"
                  className={`group relative overflow-hidden w-[32%] max-w-[270px] aspect-[4/4.2] rounded-tl-[22px] rounded-tr-[22px] sm:rounded-tl-[32px] sm:rounded-tr-[32px] rounded-bl-[12px] rounded-br-[8px] bg-[linear-gradient(135deg,#3A125C_0%,#240C42_55%,#120624_100%)] -rotate-[6deg] translate-y-2 transition-all duration-300 ios-spring cursor-pointer focus-visible:outline-2 focus-visible:outline-white ${
                    selectedHeroCard === "left"
                      ? "ring-2 ring-white/85 scale-[1.03] z-20 shadow-[0_24px_55px_rgba(90,30,150,0.4)]"
                      : "hover:scale-[1.02] z-10 border border-white/10"
                  }`}
                >
                  <Image
                    src="/images/crhox/confetti.png"
                    alt=""
                    fill
                    sizes="260px"
                    aria-hidden="true"
                    className="object-contain opacity-75 pointer-events-none"
                  />
                  <div
                    className="animate-oxyain-float absolute inset-2 sm:inset-3 will-change-transform"
                    style={{ animationDelay: "0s" }}
                  >
                    <Image
                      src="/images/crhox/car-racing.png"
                      alt="Car Racing 3D illustration"
                      fill
                      loading="eager"
                      sizes="(max-width: 640px) 150px, 260px"
                      className="object-contain drop-shadow-[0_16px_24px_rgba(0,0,0,0.45)]"
                    />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedHeroCard("center")}
                  aria-label="Preview Sprints 3D game"
                  className={`group relative overflow-hidden w-[36%] max-w-[310px] aspect-[4/4.6] rounded-t-[26px] sm:rounded-t-[36px] rounded-b-[12px] bg-[linear-gradient(135deg,#0D46C4_0%,#082E85_55%,#051745_100%)] transition-all duration-300 ios-spring cursor-pointer focus-visible:outline-2 focus-visible:outline-white ${
                    selectedHeroCard === "center"
                      ? "z-30 ring-2 ring-white/90 -translate-y-1 shadow-[0_28px_65px_rgba(13,70,196,0.45)]"
                      : "z-20 hover:-translate-y-1 border border-white/10 shadow-[0_20px_50px_rgba(13,70,196,0.28)]"
                  }`}
                >
                  <Image
                    src="/images/crhox/confetti.png"
                    alt=""
                    fill
                    sizes="300px"
                    aria-hidden="true"
                    className="object-contain opacity-80 pointer-events-none"
                  />
                  <div
                    className="animate-oxyain-float absolute inset-2 sm:inset-3 will-change-transform"
                    style={{ animationDelay: "0.35s" }}
                  >
                    <Image
                      src="/images/crhox/sprints.png"
                      alt="Sprints 3D illustration"
                      fill
                      loading="eager"
                      fetchPriority="high"
                      sizes="(max-width: 640px) 180px, 300px"
                      className="object-contain drop-shadow-[0_20px_30px_rgba(0,0,0,0.45)]"
                    />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedHeroCard("right")}
                  aria-label="Preview Bike Racing 3D game"
                  className={`group relative overflow-hidden w-[32%] max-w-[270px] aspect-[4/4.2] rounded-tl-[22px] rounded-tr-[22px] sm:rounded-tl-[32px] sm:rounded-tr-[32px] rounded-br-[12px] rounded-bl-[8px] bg-[linear-gradient(135deg,#139E54_0%,#0C6034_55%,#072B1A_100%)] rotate-[6deg] translate-y-2 transition-all duration-300 ios-spring cursor-pointer focus-visible:outline-2 focus-visible:outline-white ${
                    selectedHeroCard === "right"
                      ? "ring-2 ring-white/85 scale-[1.03] z-20 shadow-[0_24px_55px_rgba(19,158,84,0.4)]"
                      : "hover:scale-[1.02] z-10 border border-white/10"
                  }`}
                >
                  <Image
                    src="/images/crhox/confetti.png"
                    alt=""
                    fill
                    sizes="260px"
                    aria-hidden="true"
                    className="object-contain opacity-75 pointer-events-none"
                  />
                  <div
                    className="animate-oxyain-float absolute inset-2 sm:inset-3 will-change-transform"
                    style={{ animationDelay: "0.7s" }}
                  >
                    <Image
                      src="/images/crhox/bike-racing.png"
                      alt="Bike Racing 3D illustration"
                      fill
                      loading="eager"
                      sizes="(max-width: 640px) 150px, 260px"
                      className="object-contain drop-shadow-[0_16px_24px_rgba(0,0,0,0.45)]"
                    />
                  </div>
                </button>
              </div>

              <div className="mt-6 flex justify-center">
                <Link
                  href="/play"
                  className="ios-touch max-w-full inline-flex items-center gap-2 rounded-full bg-[#1C1C1E]/95 border border-white/10 px-4 sm:px-5 py-2 text-[12px] sm:text-[13px] font-medium text-white hover:bg-[#2C2C2E] transition-colors"
                >
                  <span className="h-2 w-2 rounded-full bg-[#30D158] shrink-0" />
                  <span className="truncate">
                    {selectedHeroCard === "left"
                      ? "Car Racing · Scale Up Your Speed"
                      : selectedHeroCard === "right"
                        ? "Bike Racing · Lean & Boost"
                        : "Sprints · Test Your Reflexes"}
                  </span>
                  <SFArrowUpRightIcon className="w-3.5 h-3.5 text-[#0A84FF] shrink-0" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== GAMIFIED HUB (Ref Phone 2) ==================== */}
        <section
          aria-label="Oxyain Learning Hub"
          className="mx-auto max-w-[1200px] ios-px-responsive py-10 sm:py-16 space-y-5 [content-visibility:auto] [contain-intrinsic-size:auto_580px]"
        >
          {/* 4-Tile Stat Row (Streak / Games / Levels / Subjects style) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {HERO_STATS.map(({ value, label, color, tint, Icon }) => (
              <div
                key={label}
                className="rounded-[22px] bg-[#0B1018]/92 md:bg-[#0B1018]/85 md:backdrop-blur-md border border-white/[0.1] px-4 py-3.5 flex items-center gap-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
              >
                <span
                  className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${tint} ${color}`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-[1.25rem] sm:text-[1.45rem] font-extrabold leading-tight tabular-nums text-white truncate">
                    {value}
                  </p>
                  <p className="text-[12px] font-medium text-white/60 truncate">
                    {label}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* 2-Column Showcase: Organic-Wave Quest Banner + 4 Pastel Subject Tiles & Today's Challenge */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Left: Warm Orange Organic-Wave Quest Hero Card */}
            <article className="lg:col-span-6 relative overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,#FFB86B_0%,#FF8243_58%,#F25C2A_100%)] p-6 sm:p-7 text-[#141416] shadow-[0_18px_48px_rgba(255,130,67,0.28)] flex flex-col justify-between min-h-[290px]">
              {/* Organic curved vector wave background */}
              <svg
                aria-hidden="true"
                viewBox="0 0 420 260"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 w-full h-full opacity-55"
              >
                <path
                  d="M240,0 C285,68 250,152 420,185 L420,0 Z"
                  fill="#FFFFFF"
                  fillOpacity="0.28"
                />
                <path
                  d="M0,180 C95,132 170,228 295,260 L0,260 Z"
                  fill="#FFFFFF"
                  fillOpacity="0.2"
                />
              </svg>

              <div className="relative z-10 flex items-start justify-between gap-3">
                <div className="space-y-2 max-w-[62%]">
                  <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#0B0D12]/75">
                    Continue Your Quest
                  </p>
                  <h2 className="font-poster uppercase text-[2.25rem] sm:text-[2.75rem] leading-[0.94] text-[#0B0D12]">
                    BRAIN
                    <br />
                    ADVENTURE
                  </h2>
                  <p className="text-[14px] sm:text-[15px] font-medium text-[#0B0D12]/80">
                    Math, Logic &amp; Speed Made Fun
                  </p>
                </div>

                <div className="relative h-28 w-28 sm:h-36 sm:w-36 shrink-0 -mt-2 -mr-2">
                  <Image
                    src="/images/mario.png"
                    alt="Oxyain quest mascot"
                    fill
                    sizes="144px"
                    className="object-contain object-bottom drop-shadow-[0_14px_20px_rgba(0,0,0,0.3)]"
                  />
                </div>
              </div>

              {/* Circular arrow CTA + daily progress bar */}
              <div className="relative z-10 mt-6 flex items-center gap-3.5">
                <Link
                  href="/games/number-rush"
                  aria-label="Start Brain Adventure"
                  className="ios-touch h-12 w-12 shrink-0 rounded-full bg-[#0B0D12] hover:bg-[#1E222B] text-white inline-flex items-center justify-center shadow-lg transition-transform duration-200 ios-spring active:scale-95"
                >
                  <SFChevronRightIcon className="w-5 h-5" />
                </Link>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="h-2.5 w-full rounded-full bg-[#0B0D12]/18 overflow-hidden">
                    <div className="h-full w-3/5 rounded-full bg-[#0B0D12]" />
                  </div>
                  <div className="flex items-center justify-between text-[12px] font-bold text-[#0B0D12]/80">
                    <span>Daily drills</span>
                    <span>3 / 5</span>
                  </div>
                </div>
              </div>
            </article>

            {/* Right: 4 Pastel Subject Tiles + Today's Challenge Card */}
            <div className="lg:col-span-6 flex flex-col justify-between gap-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3 flex-1">
                {QUICK_SUBJECT_TILES.map(
                  ({ title, meta, href, tint, border, color, Icon }) => (
                    <Link
                      key={title}
                      href={href}
                      className={`group rounded-[22px] bg-[#0B1018]/92 md:bg-[#0B1018]/85 md:backdrop-blur-md border ${border} hover:border-white/30 p-4 flex items-center gap-3.5 transition-all duration-200 ios-spring hover:-translate-y-0.5`}
                    >
                      <span
                        className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${tint} ${color}`}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[15px] font-bold text-white truncate">
                          {title}
                        </p>
                        <p className="text-[12px] text-white/60 truncate">
                          {meta}
                        </p>
                      </div>
                    </Link>
                  ),
                )}
              </div>

              {/* Today's Challenge Row */}
              <Link
                href="/games/number-rush"
                className="group rounded-[22px] bg-[#0B1018]/92 md:bg-[#0B1018]/88 md:backdrop-blur-md border border-white/[0.12] hover:border-[#FF9F0A]/55 p-4 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FF9F0A]/18 text-[#FF9F0A]">
                    <SFTrophyIcon className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#FF9F0A]">
                      Today&apos;s Challenge
                    </p>
                    <p className="text-[15px] font-bold text-white truncate">
                      Solve 5 speed puzzles
                    </p>
                    <p className="text-[12px] text-white/60 truncate">
                      Earn 150 XP bonus
                    </p>
                  </div>
                </div>
                <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-white/[0.08] border border-white/[0.1] px-3 py-1.5 text-[12px] font-bold tabular-nums text-white group-hover:bg-[#FF9F0A] group-hover:text-[#0B0D12] transition-colors">
                  0/5
                  <SFChevronRightIcon className="w-3.5 h-3.5" />
                </span>
              </Link>
            </div>
          </div>
        </section>

        {/* ==================== CHOOSE YOUR MODE (5-CARD FAN DECK) ==================== */}
        <section
          aria-label="Choose your mode"
          className="mx-auto max-w-[1380px] ios-px-responsive py-14 sm:py-22 text-center overflow-hidden [content-visibility:auto] [contain-intrinsic-size:auto_560px]"
        >
          <div className="mb-10 sm:mb-14">
            <h2 className="font-poster uppercase tracking-[0.02em] text-[clamp(2rem,6vw,3.4rem)] leading-none text-white">
              Choose your mode
            </h2>
            <p className="mt-2.5 text-[14px] sm:text-[16px] text-white/60">
              Pick a discipline to bring it into the spotlight.
            </p>
          </div>

          <div className="relative mx-auto flex items-center justify-center h-[215px] xs:h-[255px] sm:h-[345px] lg:h-[410px] w-full max-w-[1260px]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute h-56 w-56 sm:h-80 sm:w-80 rounded-full bg-[#0A84FF]/16 blur-3xl"
            />

            {FAN_DECK_CARDS.map((card, idx) => {
              const offset = idx - activeFanIdx;
              const clampedOffset = Math.max(-2, Math.min(2, offset));
              const isCenter = idx === activeFanIdx;
              const rotateDeg = clampedOffset * 9.5;
              const translateY =
                Math.abs(clampedOffset) * Math.abs(clampedOffset) * 10;

              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setActiveFanIdx(idx)}
                  aria-label={`Select ${card.title}`}
                  aria-pressed={isCenter}
                  style={{
                    zIndex: isCenter ? 30 : 20 - Math.abs(clampedOffset),
                    transform: `translateX(${clampedOffset * 62}%) translateY(${isCenter ? -10 : translateY}px) rotate(${rotateDeg}deg) scale(${isCenter ? 1.08 : 0.9})`,
                    opacity: Math.abs(offset) > 2 ? 0 : 1,
                  }}
                  className={`absolute w-[98px] h-[126px] xs:w-[128px] xs:h-[164px] sm:w-[200px] sm:h-[246px] lg:w-[244px] lg:h-[296px] rounded-[20px] sm:rounded-[28px] lg:rounded-[32px] p-3 sm:p-5 lg:p-6 flex flex-col justify-between text-left cursor-pointer transition-all duration-500 ios-spring active:scale-[0.98] ${
                    isCenter
                      ? "bg-[#151C28]/95 md:bg-[#151C28]/90 md:backdrop-blur-md border border-white/[0.26] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_32px_80px_rgba(0,0,0,0.92)]"
                      : "bg-[#0B0F17]/92 md:bg-[#0B0F17]/85 md:backdrop-blur-md border border-white/[0.09] text-white/70 hover:bg-[#111722] shadow-[0_20px_50px_rgba(0,0,0,0.75)]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="relative h-10 w-10 xs:h-12 xs:w-12 sm:h-16 sm:w-16 lg:h-20 lg:w-20 rounded-xl sm:rounded-2xl overflow-hidden bg-[#0A111A] shrink-0">
                      <Image
                        src={card.iconImage}
                        alt={`${card.title} 3D icon`}
                        fill
                        sizes="(max-width: 640px) 48px, 80px"
                        className="object-cover [mask-image:radial-gradient(circle,black_62%,transparent_100%)]"
                      />
                    </div>
                    <span className="hidden sm:inline text-[11px] font-medium text-white/45 truncate">
                      {card.stat}
                    </span>
                  </div>

                  <div>
                    <p className="text-[14px] xs:text-[15px] sm:text-[21px] lg:text-[24px] font-bold tracking-tight leading-tight text-white">
                      {card.title}
                    </p>
                    <p className="hidden sm:block mt-1.5 text-[12px] lg:text-[13px] leading-snug text-white/60 line-clamp-2">
                      {card.tagline}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-6 sm:mt-8 flex flex-col items-center gap-4">
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => stepFan(-1)}
                aria-label="Previous mode"
                className="ios-touch inline-flex items-center justify-center rounded-full bg-[#111722]/90 border border-white/12 text-white hover:bg-white/12 cursor-pointer transition-colors"
              >
                <SFChevronLeftIcon className="w-4 h-4" />
              </button>

              <p
                key={activeFanCard.id}
                className="text-[13px] xs:text-[14px] sm:text-[16px] text-white/70 flex-1 min-w-0 max-w-[320px] sm:min-w-[280px] px-1 xs:px-2 transition-opacity duration-200"
              >
                <strong className="text-white">{activeFanCard.title}</strong> —{" "}
                {activeFanCard.tagline}
              </p>

              <button
                type="button"
                onClick={() => stepFan(1)}
                aria-label="Next mode"
                className="ios-touch inline-flex items-center justify-center rounded-full bg-[#111722]/90 border border-white/12 text-white hover:bg-white/12 cursor-pointer transition-colors"
              >
                <SFChevronRightIcon className="w-4 h-4" />
              </button>
            </div>

            <Link
              href={`/games?category=${encodeURIComponent(activeFanCard.category)}`}
              className="oxyain-btn-primary ios-touch px-9 min-h-[48px] text-[0.9375rem]"
            >
              <span>Play {activeFanCard.title}</span>
              <SFArrowUpRightIcon className="w-4 h-4" />
            </Link>
          </div>
        </section>

        {/* ==================== LEADERBOARD & COGNITIVE LAB (Ref Phone 3) ==================== */}
        <CognitiveLabSection />

        {/* ==================== SUBJECTS SHOWCASE ==================== */}
        <section
          aria-label="Subjects Showcase"
          className="mx-auto max-w-[1240px] ios-px-responsive pt-6 pb-16 sm:pb-24 [content-visibility:auto] [contain-intrinsic-size:auto_320px]"
        >
          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 className="font-poster uppercase tracking-[0.02em] text-[clamp(1.6rem,4vw,2.25rem)] leading-none text-white">
              Explore Subjects
            </h2>
            <Link
              href="/games/subject"
              className="text-[13px] font-semibold text-[#0A84FF] hover:underline py-2 whitespace-nowrap"
            >
              All Subjects →
            </Link>
          </div>

          <div className="flex gap-3 sm:gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1">
            {SUBJECT_DISCIPLINES.map((sub) => (
              <Link
                key={sub.id}
                href={`/games/${sub.featuredGameSlug}`}
                className="group snap-start shrink-0 w-[160px] xs:w-[178px] sm:w-[204px] rounded-[22px] bg-[#0B1018]/92 md:bg-[#0B1018]/85 md:backdrop-blur-md border border-white/[0.09] overflow-hidden hover:border-white/25 transition-colors"
              >
                <div className="relative aspect-square w-full bg-[#0A111A] overflow-hidden">
                  <Image
                    src={sub.image}
                    alt={`${sub.name} 3D artwork`}
                    fill
                    sizes="(max-width: 640px) 180px, 210px"
                    className="object-cover transition-transform duration-500 ios-spring group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0B1018] to-transparent"
                  />
                </div>
                <div className="px-3.5 pb-3.5 pt-1">
                  <p className="text-[14px] font-bold text-white truncate">
                    {sub.name}
                  </p>
                  <p className="text-[12px] text-white/55 truncate">
                    {sub.modulesCount} modules
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      {/* ==================== FOOTER + GIANT OXYAIN WORDMARK ==================== */}
      <footer className="relative z-10 border-t border-white/10 pt-8 overflow-hidden bg-[#06080d]/90 md:bg-[#06080d]/75 md:backdrop-blur-md">
        <div className="mx-auto max-w-[1240px] ios-px-responsive">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-5 pb-6">
            <nav
              aria-label="Footer links"
              className="flex flex-wrap items-center justify-center sm:justify-start gap-x-6 gap-y-2 text-[13px] text-white/70"
            >
              <Link href="/about" className="hover:text-white py-1">
                Contact
              </Link>
              <Link href="/about#terms" className="hover:text-white py-1">
                Terms and Conditions
              </Link>
              <Link href="/dashboard" className="hover:text-white py-1">
                Dashboard
              </Link>
              <Link href="/challenges" className="hover:text-white py-1">
                Challenges
              </Link>
            </nav>

            <div className="flex items-center gap-2">
              {[
                {
                  label: "TikTok",
                  path: "M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5",
                },
                {
                  label: "Facebook",
                  path: "M15 3h-3a4 4 0 0 0-4 4v3H5v4h3v7h4v-7h3l1-4h-4V7a1 1 0 0 1 1-1h3V3Z",
                },
                {
                  label: "LinkedIn",
                  path: "M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6ZM2 9h4v12H2zM4 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z",
                },
                {
                  label: "Instagram",
                  path: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm5.2-1.2a.8.8 0 1 0 0 1.6.8.8 0 0 0 0-1.6Z",
                },
              ].map((social) => (
                <Link
                  key={social.label}
                  href="/about"
                  aria-label={`Oxyain on ${social.label}`}
                  className="ios-touch inline-flex items-center justify-center rounded-full text-white/75 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-[18px] h-[18px]"
                  >
                    <path d={social.path} />
                  </svg>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div
          className="w-full overflow-hidden pt-4 pb-2 select-none flex justify-center"
          aria-hidden="true"
        >
          <OxyainLogo
            forceDark
            className="font-black text-white tracking-[-0.03em] leading-[0.86] text-[clamp(2.85rem,17.5vw,15rem)] whitespace-nowrap"
            markClassName="h-[1.35em] w-[1.06em] -mx-[0.12em]"
          />
        </div>
      </footer>

      <IOSTabBar hideAt="lg" />
    </div>
  );
}
