"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import {
  COGNITIVE_PILLARS,
  FAN_DECK_CARDS,
  SUBJECT_DISCIPLINES,
} from "@/lib/oxyain-data";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { IOSTabBar } from "@/components/navigation/IOSTabBar";
import { OxyainLogo } from "@/components/brand/OxyainLogo";
import { Focus3DIcon } from "@/components/icons/Focus3DIcon";
import { CognitiveLabSection } from "@/components/landing/CognitiveLabSection";
import {
  SFArrowUpRightIcon,
  SFChevronLeftIcon,
  SFChevronRightIcon,
  SFFlameIcon,
  SFGameControllerIcon,
  SFJoyConIcon,
  SFJoystickIcon,
  SFPlayIcon,
  SFSearchIcon,
} from "@/components/icons/SFSymbols";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/subjects", label: "Subjects" },
  { href: "/games", label: "Games" },
  { href: "/waitlist", label: "Waitlist" },
  { href: "/about", label: "About" },
];

export function LandingView() {
  const { setSpotlightOpen, user } = useOxyain();
  const [activeFanIdx, setActiveFanIdx] = useState(2);
  const [activePillarId, setActivePillarId] = useState("math");
  const [selectedHeroCard, setSelectedHeroCard] = useState<
    "left" | "center" | "right"
  >("center");

  const activeFanCard = FAN_DECK_CARDS[activeFanIdx] ?? FAN_DECK_CARDS[2];
  const activePillar =
    COGNITIVE_PILLARS.find((p) => p.id === activePillarId) ??
    COGNITIVE_PILLARS[3];

  const stepFan = (dir: -1 | 1) => {
    setActiveFanIdx(
      (prev) => (prev + dir + FAN_DECK_CARDS.length) % FAN_DECK_CARDS.length
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#000000] text-white flex flex-col pb-24 md:pb-0 selection:bg-[#0A84FF]/40">
        {/* ==================== TOP BAR (Image 1 Layout) ==================== */}
        <header className="sticky top-0 z-30 pt-safe bg-[#000000]/80 backdrop-blur-2xl border-b border-white/[0.06]">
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

            {/* Center: Floating Apple Glass Pill Nav */}
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-1 rounded-full bg-[#1C1C1E]/90 border border-white/[0.1] px-1.5 py-1 shadow-[0_8px_30px_rgba(0,0,0,0.45)]"
            >
              {NAV_LINKS.map((link) => {
                const isHome = link.href === "/";
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={isHome ? "page" : undefined}
                    className={`rounded-full px-5 py-1.5 text-[13px] font-medium transition-colors ${
                      isHome
                        ? "bg-white/[0.12] text-white"
                        : "text-white/70 hover:text-white hover:bg-white/[0.06]"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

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
                className="inline-flex items-center justify-center rounded-full bg-white hover:bg-white/90 text-[#000000] font-semibold text-[12px] sm:text-[13px] px-3 xs:px-4 min-h-[38px] sm:min-h-[40px] transition-transform active:scale-95 whitespace-nowrap"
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

        <main className="flex-1">
          {/* ==================== HERO SECTION (Image 1 Composition) ==================== */}
          <section className="relative overflow-hidden pt-10 sm:pt-14 pb-10 sm:pb-16">
            <div
              aria-hidden="true"
              className="pointer-events-none mx-auto max-w-[1120px] absolute inset-0"
            >
              <SFJoystickIcon className="hidden xs:block sm:block absolute top-10 left-[6%] sm:left-[12%] w-10 h-10 sm:w-14 sm:h-14 text-white/[0.1] -rotate-12 animate-oxyain-float" />
              <SFJoyConIcon className="absolute top-8 right-[5%] sm:right-[11%] w-10 h-10 sm:w-14 sm:h-14 text-white/[0.1] rotate-[14deg]" />
              <SFGameControllerIcon className="absolute top-[135px] sm:top-[165px] left-[3%] sm:left-[7%] w-11 h-11 sm:w-16 sm:h-16 text-white/[0.09] -rotate-[18deg]" />
              <SFJoystickIcon className="hidden sm:block absolute top-[185px] right-[20%] w-12 h-12 text-white/[0.08] rotate-[10deg]" />
              <SFGameControllerIcon className="absolute top-[200px] sm:top-[225px] right-[3%] sm:right-[5%] w-11 h-11 sm:w-16 sm:h-16 text-white/[0.09] -rotate-[16deg]" />
            </div>

            <div className="relative z-10 mx-auto max-w-[1200px] ios-px-responsive text-center">
              <motion.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="font-display font-semibold tracking-[-0.03em] leading-[0.98] text-[clamp(2.2rem,9.2vw,4.9rem)] text-white"
              >
                FUN GAMES
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.55,
                  delay: 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="font-display font-normal tracking-[-0.015em] leading-[1.14] text-[clamp(1.2rem,4.6vw,2.3rem)] text-white/90 mt-1 sm:mt-1.5"
              >
                EDUCATIVE MIND
              </motion.p>
              <p className="mx-auto max-w-[440px] mt-3 sm:mt-4 text-[14px] sm:text-[16px] leading-relaxed text-white/60">
                Turn every subject into an interactive adventure.
              </p>

              {/* Primary Hero Call to Action */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.5,
                  delay: 0.14,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="mt-6 sm:mt-7 flex flex-col xs:flex-row items-center justify-center gap-3"
              >
                <Link
                  href={user.isSignedIn ? "/dashboard" : "/auth?mode=signup"}
                  className="ios-touch w-full xs:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#0A84FF] hover:bg-[#2E96FF] text-white font-semibold text-[0.9375rem] sm:text-[1rem] px-7 min-h-[48px] shadow-[0_12px_32px_rgba(10,132,255,0.4)] transition-transform duration-200 ios-spring active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <SFPlayIcon className="w-4 h-4" />
                  <span>Start Playing</span>
                </Link>

                <Link
                  href="/play"
                  className="ios-touch w-full xs:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-white/[0.1] hover:bg-white/[0.16] border border-white/[0.16] text-white font-semibold text-[0.9375rem] px-6 min-h-[48px] backdrop-blur-md transition-transform duration-200 ios-spring active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span>3D Racing Games</span>
                  <SFArrowUpRightIcon className="w-4 h-4 text-white/75" />
                </Link>
              </motion.div>

              {/* 3-Card Character Showcase */}
              <div className="mt-8 sm:mt-10 mx-auto max-w-[700px]">
                <div className="flex items-end justify-center gap-1.5 sm:gap-3 pt-6 sm:pt-8">
                  <button
                    type="button"
                    onClick={() => setSelectedHeroCard("left")}
                    aria-label="Preview Number Rush math game"
                    className={`group relative w-[30%] max-w-[196px] aspect-[4/4.35] rounded-tl-[20px] rounded-tr-[20px] sm:rounded-tl-[28px] sm:rounded-tr-[28px] rounded-bl-[10px] rounded-br-[6px] bg-gradient-to-b from-[#FF6574] to-[#E63D4F] -rotate-[7deg] translate-y-2 transition-all duration-300 ios-spring cursor-pointer focus-visible:outline-2 focus-visible:outline-white ${
                      selectedHeroCard === "left"
                        ? "ring-2 ring-white/80 scale-[1.03] z-20"
                        : "hover:scale-[1.02] z-10"
                    }`}
                  >
                    <div className="relative w-full h-full overflow-hidden rounded-[inherit]">
                      <div className="absolute -inset-x-2 -top-3 bottom-0">
                        <Image
                          src="/images/mario.png"
                          alt="Number Rush character"
                          fill
                          loading="eager"
                          sizes="(max-width: 640px) 120px, 200px"
                          className="object-contain object-bottom scale-105 drop-shadow-[0_12px_20px_rgba(0,0,0,0.35)]"
                        />
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedHeroCard("center")}
                    aria-label="Preview Pattern Pulse memory arena"
                    className={`group relative w-[36%] max-w-[228px] aspect-[4/4.85] rounded-t-[24px] sm:rounded-t-[32px] rounded-b-[10px] bg-gradient-to-b from-[#33D1FA] to-[#119FE8] transition-all duration-300 ios-spring cursor-pointer focus-visible:outline-2 focus-visible:outline-white ${
                      selectedHeroCard === "center"
                        ? "z-30 ring-2 ring-white/85 -translate-y-1 shadow-[0_24px_60px_rgba(41,199,245,0.3)]"
                        : "z-20 hover:-translate-y-1 shadow-[0_20px_50px_rgba(41,199,245,0.2)]"
                    }`}
                  >
                    <div className="relative w-full h-full flex items-center justify-center">
                      <div className="relative w-[96%] h-[96%] -mt-6 sm:-mt-8">
                        <Image
                          src="/images/klash.png"
                          alt="Pattern Pulse character"
                          fill
                          loading="eager"
                          fetchPriority="high"
                          sizes="(max-width: 640px) 150px, 240px"
                          className="object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.35)]"
                        />
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedHeroCard("right")}
                    aria-label="Preview Geo Atlas quest"
                    className={`group relative w-[30%] max-w-[196px] aspect-[4/4.35] rounded-tl-[20px] rounded-tr-[20px] sm:rounded-tl-[28px] sm:rounded-tr-[28px] rounded-br-[10px] rounded-bl-[6px] bg-gradient-to-b from-[#38DFC3] to-[#1AB79D] rotate-[7deg] translate-y-2 transition-all duration-300 ios-spring cursor-pointer focus-visible:outline-2 focus-visible:outline-white ${
                      selectedHeroCard === "right"
                        ? "ring-2 ring-white/80 scale-[1.03] z-20"
                        : "hover:scale-[1.02] z-10"
                    }`}
                  >
                    <div className="relative w-full h-full overflow-hidden rounded-[inherit]">
                      <div className="absolute -inset-x-2 -top-3 bottom-0">
                        <Image
                          src="/images/mario.png"
                          alt="Geo Atlas character"
                          fill
                          loading="eager"
                          sizes="(max-width: 640px) 120px, 200px"
                          className="object-contain object-bottom scale-105 -scale-x-105 drop-shadow-[0_12px_20px_rgba(0,0,0,0.35)]"
                        />
                      </div>
                    </div>
                  </button>
                </div>

                <div className="mt-5 flex justify-center">
                  <Link
                    href={
                      selectedHeroCard === "left"
                        ? "/games/number-rush"
                        : selectedHeroCard === "right"
                        ? "/games/geo-atlas-sprint"
                        : "/dashboard"
                    }
                    className="ios-touch max-w-full inline-flex items-center gap-2 rounded-full bg-[#1C1C1E]/95 border border-white/10 px-4 sm:px-5 py-2 text-[12px] sm:text-[13px] font-medium text-white hover:bg-[#2C2C2E] transition-colors"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#30D158] shrink-0" />
                    <span className="truncate">
                      {selectedHeroCard === "left"
                        ? "Number Rush · Math Speed"
                        : selectedHeroCard === "right"
                        ? "Geo Atlas · World Quests"
                        : "Open Arena · 42,168 Playing"}
                    </span>
                    <SFArrowUpRightIcon className="w-3.5 h-3.5 text-[#0A84FF] shrink-0" />
                  </Link>
                </div>
              </div>
            </div>
          </section>

          {/* ==================== SECTION 2: 3 DARK ELEVATED CARDS + BESPOKE 3D ICONS ==================== */}
          <section
            aria-label="Core Features"
            className="mx-auto max-w-[1160px] ios-px-responsive py-8 sm:py-16"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6 items-center">
              <article className="order-2 sm:order-1 rounded-[28px] bg-[#0B1018] border border-white/[0.09] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] p-6 min-h-[290px] sm:min-h-[360px] flex flex-col justify-between">
                <div>
                  <div className="relative h-20 w-20 -ml-2 mb-3 overflow-hidden rounded-2xl">
                    <Image
                      src="/images/icons/brain-3d.jpg"
                      alt="3D neural sphere representing daily brain training"
                      fill
                      sizes="80px"
                      className="object-cover [mask-image:radial-gradient(circle,black_55%,transparent_100%)]"
                    />
                  </div>
                  <h2 className="text-[20px] sm:text-[22px] font-bold tracking-tight text-white">
                    Train Daily
                  </h2>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-white/60">
                    Sharpen memory, logic, and speed in short focused sessions.
                  </p>
                </div>

                <div className="mt-5 space-y-2.5">
                  {[
                    { label: "Memory", pct: "92%" },
                    { label: "Logic", pct: "88%" },
                    { label: "Speed", pct: "95%" },
                  ].map((metric) => (
                    <div key={metric.label}>
                      <div className="flex justify-between text-[11px] font-semibold text-white/65 mb-1">
                        <span>{metric.label}</span>
                        <span>{metric.pct}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#0A84FF]"
                          style={{ width: metric.pct }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </article>

              <div className="order-1 sm:order-2 relative pb-7 sm:pb-8">
                <article className="rounded-[30px] bg-[#111722] border border-white/[0.14] p-6 sm:p-7 min-h-[325px] sm:min-h-[410px] flex flex-col justify-between shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_28px_70px_rgba(0,0,0,0.8)]">
                  <div>
                    <div className="relative h-22 w-22 -ml-2 mb-3 overflow-hidden rounded-2xl">
                      <Image
                        src="/images/icons/play-3d.jpg"
                        alt="3D crystal play prism representing interactive games"
                        fill
                        sizes="88px"
                        className="object-cover [mask-image:radial-gradient(circle,black_56%,transparent_100%)]"
                      />
                    </div>
                    <h2 className="text-[22px] sm:text-[26px] font-bold tracking-tight leading-tight text-white">
                      Play. Learn. Grow.
                    </h2>
                    <p className="mt-2 text-[14px] sm:text-[15px] leading-relaxed text-white/65">
                      Quizzes, speed drills, and memory grids built for mastery.
                    </p>
                  </div>

                  <div className="mt-5 rounded-2xl bg-white/[0.05] border border-white/[0.08] p-3.5 flex items-center gap-3 mb-4">
                    <div className="relative h-11 w-11 shrink-0 rounded-xl bg-[#0A84FF]/15 overflow-hidden">
                      <Image
                        src="/images/klash.png"
                        alt="Oxyain Hub preview"
                        fill
                        sizes="44px"
                        className="object-contain p-1"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-white truncate">
                        Oxyain Hub
                      </p>
                      <p className="text-[12px] text-white/55 truncate">
                        8 games · 6 subjects
                      </p>
                    </div>
                  </div>
                </article>

                <Link
                  href="/dashboard"
                  aria-label="Open Oxyain Dashboard"
                  className="group absolute left-1/2 bottom-0 -translate-x-1/2 h-[64px] w-[64px] sm:h-[68px] sm:w-[68px] rounded-full bg-[#17202E] border-[4px] border-[#000000] text-white flex items-center justify-center shadow-[0_12px_30px_rgba(0,0,0,0.85)] hover:bg-[#0A84FF] transition-all duration-200 active:scale-95"
                >
                  <SFPlayIcon className="w-6 h-6 translate-x-0.5" />
                </Link>
              </div>

              <article className="order-3 rounded-[28px] bg-[#0B1018] border border-white/[0.09] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] p-6 min-h-[290px] sm:min-h-[360px] flex flex-col justify-between">
                <div>
                  <div className="relative h-20 w-20 -ml-2 mb-3 overflow-hidden rounded-2xl">
                    <Image
                      src="/images/icons/trophy-3d.jpg"
                      alt="3D brushed-titanium trophy representing streaks and leagues"
                      fill
                      sizes="80px"
                      className="object-cover [mask-image:radial-gradient(circle,black_55%,transparent_100%)]"
                    />
                  </div>
                  <h2 className="text-[20px] sm:text-[22px] font-bold tracking-tight text-white">
                    Earn &amp; Compete
                  </h2>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-white/60">
                    Keep daily streaks alive and climb the Scholar Leagues.
                  </p>
                </div>

                <div className="mt-5 space-y-2">
                  <div className="flex items-center justify-between rounded-xl bg-white/[0.06] border border-white/[0.07] px-3.5 py-2.5 text-[13px] font-semibold text-white">
                    <span className="flex items-center gap-1.5">
                      <SFFlameIcon className="w-4 h-4 text-[#0A84FF]" />
                      Daily Streak
                    </span>
                    <span>12 Days</span>
                  </div>
                  <Link
                    href="/challenges"
                    className="ios-touch flex items-center justify-between rounded-xl bg-white/[0.1] hover:bg-[#0A84FF] text-white px-3.5 py-2.5 text-[13px] font-semibold transition-colors"
                  >
                    <span>Leaderboard</span>
                    <SFArrowUpRightIcon className="w-4 h-4" />
                  </Link>
                </div>
              </article>
            </div>
          </section>

          {/* ==================== SECTION 3: WIDE, BIG, ARTISTICALLY ANIMATED 5-CARD FAN ==================== */}
          <section
            aria-label="Choose your mode"
            className="mx-auto max-w-[1380px] ios-px-responsive py-16 sm:py-24 text-center overflow-hidden"
          >
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="mb-10 sm:mb-14"
            >
              <h2 className="font-display text-[clamp(1.85rem,5.5vw,3.1rem)] font-semibold tracking-tight text-white">
                Choose your mode
              </h2>
              <p className="mt-2 text-[14px] sm:text-[16px] text-white/55">
                Pick a discipline to bring it into the spotlight.
              </p>
            </motion.div>

            {/* Wide Theatrical 5-Card Spring Arc */}
            <div className="relative mx-auto flex items-center justify-center h-[215px] xs:h-[255px] sm:h-[345px] lg:h-[410px] w-full max-w-[1260px]">
              {/* Ambient Glow Behind Active Spotlight Card */}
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
                  <motion.button
                    key={card.id}
                    type="button"
                    onClick={() => setActiveFanIdx(idx)}
                    aria-label={`Select ${card.title}`}
                    aria-pressed={isCenter}
                    initial={false}
                    animate={{
                      x: `${clampedOffset * 62}%`,
                      y: isCenter ? -10 : translateY,
                      rotate: rotateDeg,
                      scale: isCenter ? 1.08 : 0.9,
                      opacity: Math.abs(offset) > 2 ? 0 : 1,
                    }}
                    whileHover={{
                      scale: isCenter ? 1.1 : 0.95,
                      y: isCenter ? -14 : translateY - 6,
                    }}
                    whileTap={{ scale: 0.98 }}
                    transition={{
                      type: "spring",
                      stiffness: 240,
                      damping: 23,
                      mass: 0.9,
                    }}
                    style={{
                      zIndex: isCenter ? 30 : 20 - Math.abs(clampedOffset),
                    }}
                    className={`absolute w-[98px] h-[126px] xs:w-[128px] xs:h-[164px] sm:w-[200px] sm:h-[246px] lg:w-[244px] lg:h-[296px] rounded-[20px] sm:rounded-[28px] lg:rounded-[32px] p-3 sm:p-5 lg:p-6 flex flex-col justify-between text-left cursor-pointer ${
                      isCenter
                        ? "bg-[#151C28] border border-white/[0.26] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_32px_80px_rgba(0,0,0,0.92)]"
                        : "bg-[#0B0F17] border border-white/[0.09] text-white/70 hover:bg-[#111722] shadow-[0_20px_50px_rgba(0,0,0,0.75)]"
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
                  </motion.button>
                );
              })}
            </div>

            {/* Fan Navigation + Animated Active Summary + CTA */}
            <div className="mt-6 sm:mt-8 flex flex-col items-center gap-4">
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => stepFan(-1)}
                  aria-label="Previous mode"
                  className="ios-touch inline-flex items-center justify-center rounded-full bg-[#111722] border border-white/12 text-white hover:bg-white/12 cursor-pointer transition-colors"
                >
                  <SFChevronLeftIcon className="w-4 h-4" />
                </button>

                <AnimatePresence mode="wait">
                  <motion.p
                    key={activeFanCard.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22 }}
                    className="text-[13px] xs:text-[14px] sm:text-[16px] text-white/70 flex-1 min-w-0 max-w-[320px] sm:min-w-[280px] px-1 xs:px-2"
                  >
                    <strong className="text-white">{activeFanCard.title}</strong>{" "}
                    — {activeFanCard.tagline}
                  </motion.p>
                </AnimatePresence>

                <button
                  type="button"
                  onClick={() => stepFan(1)}
                  aria-label="Next mode"
                  className="ios-touch inline-flex items-center justify-center rounded-full bg-[#111722] border border-white/12 text-white hover:bg-white/12 cursor-pointer transition-colors"
                >
                  <SFChevronRightIcon className="w-4 h-4" />
                </button>
              </div>

              <Link
                href={`/games?category=${encodeURIComponent(activeFanCard.category)}`}
                className="ios-touch inline-flex items-center justify-center gap-2 rounded-full bg-[#151B26] hover:bg-[#0A84FF] border border-white/[0.15] hover:border-[#0A84FF] text-white font-semibold text-[14px] sm:text-[15px] px-9 py-3.5 transition-all active:scale-95"
              >
                <span>Play {activeFanCard.title}</span>
                <SFArrowUpRightIcon className="w-4 h-4" />
              </Link>
            </div>
          </section>

          {/* ==================== SECTION 4: WIDE, BIG, LIVING "Learn and play" WAVEFORM ==================== */}
          <section
            aria-label="Learn and play"
            className="mx-auto max-w-[1380px] ios-px-responsive py-14 sm:py-24 text-center"
          >
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="mb-10 sm:mb-16"
            >
              <h2 className="font-display text-[clamp(2.1rem,7.5vw,3.85rem)] font-semibold tracking-tight text-white">
                Learn and play
              </h2>
              <p className="mt-2 text-[14px] sm:text-[16px] text-white/55">
                Seven cognitive pillars working in harmony.
              </p>
            </motion.div>

            {/* Wide, Tall, Staggered Living Capsules */}
            <div className="flex lg:grid lg:grid-cols-7 items-center gap-3 sm:gap-5 lg:gap-6 overflow-x-auto no-scrollbar py-10 sm:py-14 px-2 snap-x snap-mandatory">
              {COGNITIVE_PILLARS.map((pillar, idx) => {
                const isSelected = pillar.id === activePillarId;
                return (
                  <motion.div
                    key={pillar.id}
                    initial={{ opacity: 0, y: 36 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.65,
                      delay: idx * 0.06,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className={`snap-center shrink-0 lg:w-full ${pillar.capsuleOffsetClass}`}
                  >
                    <motion.button
                      type="button"
                      onClick={() => setActivePillarId(pillar.id)}
                      aria-pressed={isSelected}
                      animate={{
                        y: isSelected ? -10 : [0, -7, 0],
                        scale: isSelected ? 1.04 : 1,
                      }}
                      whileHover={{ scale: isSelected ? 1.06 : 1.03, y: -10 }}
                      whileTap={{ scale: 0.97 }}
                      transition={
                        isSelected
                          ? { type: "spring", stiffness: 280, damping: 22 }
                          : {
                              y: {
                                duration: 3.8 + (idx % 3) * 0.6,
                                repeat: Infinity,
                                ease: "easeInOut",
                                delay: idx * 0.25,
                              },
                              scale: { duration: 0.25 },
                            }
                      }
                      className={`relative w-[80px] xs:w-[88px] sm:w-[118px] lg:w-full ${pillar.capsuleHeightClass} rounded-full p-3 sm:p-4 flex flex-col items-center justify-between cursor-pointer border transition-colors ${
                        isSelected
                          ? "bg-[#161E2B] text-white border-[#0A84FF]/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_24px_60px_rgba(10,132,255,0.28)]"
                          : "bg-[#0B1018] text-white/80 border-white/[0.09] hover:bg-[#111722] hover:text-white shadow-[0_18px_40px_rgba(0,0,0,0.6)]"
                      }`}
                    >
                      <div className="relative h-12 w-12 sm:h-16 sm:w-16 lg:h-[74px] lg:w-[74px] rounded-full overflow-hidden bg-[#0A111A] border border-white/[0.12] shrink-0 flex items-center justify-center">
                        {pillar.iconImage ? (
                          <Image
                            src={pillar.iconImage}
                            alt={`${pillar.label} 3D icon`}
                            fill
                            sizes="(max-width: 640px) 48px, 74px"
                            className="object-cover"
                          />
                        ) : (
                          <Focus3DIcon className="w-full h-full" />
                        )}
                      </div>

                      <span className="text-[12px] sm:text-[14px] lg:text-[15px] font-bold tracking-tight">
                        {pillar.shortLabel}
                      </span>

                      <span
                        className={`h-2 w-2 rounded-full transition-colors ${
                          isSelected ? "bg-[#0A84FF]" : "bg-white/25"
                        }`}
                      />
                    </motion.button>
                  </motion.div>
                );
              })}
            </div>

            {/* Animated Detail Card Underneath */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activePillar.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="mt-4 sm:mt-8 mx-auto max-w-2xl rounded-[26px] ios-glass p-4 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-left"
              >
                <div className="min-w-0 text-center sm:text-left">
                  <div className="flex items-center justify-center sm:justify-start gap-2.5">
                    <span className="text-[16px] sm:text-[18px] font-bold text-white">
                      {activePillar.label}
                    </span>
                    <span className="rounded-full bg-white/10 px-3 py-0.5 text-[11px] font-medium text-white/75">
                      {activePillar.metric}
                    </span>
                  </div>
                  <p className="mt-1 text-[13px] sm:text-[15px] text-white/65">
                    {activePillar.description}
                  </p>
                </div>

                <Link
                  href={`/games/${activePillar.gameSlug}`}
                  className="ios-touch shrink-0 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0A84FF] hover:bg-[#2E96FF] text-white font-semibold text-[14px] px-6 py-2.5 transition-transform active:scale-95"
                >
                  <span>Play</span>
                  <SFArrowUpRightIcon className="w-4 h-4" />
                </Link>
              </motion.div>
            </AnimatePresence>
          </section>

          {/* ==================== NEW SECTION: APPLE BENTO COGNITIVE LAB ==================== */}
          <CognitiveLabSection />

          {/* ==================== SUBJECTS SHOWCASE WITH 3D ARTWORK ==================== */}
          <section
            aria-label="Subjects Showcase"
            className="mx-auto max-w-[1240px] ios-px-responsive pt-4 pb-16 sm:pb-24"
          >
            <div className="flex items-center justify-between gap-3 mb-5">
              <h2 className="text-[20px] sm:text-[24px] font-semibold tracking-tight text-white">
                Subjects
              </h2>
              <Link
                href="/subjects"
                className="text-[13px] font-semibold text-[#0A84FF] hover:underline py-2"
              >
                All Subjects →
              </Link>
            </div>

            <div className="flex gap-3 sm:gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1">
              {SUBJECT_DISCIPLINES.map((sub) => (
                <Link
                  key={sub.id}
                  href={`/games/${sub.featuredGameSlug}`}
                  className="group snap-start shrink-0 w-[160px] xs:w-[178px] sm:w-[204px] rounded-[22px] bg-[#0B1018] border border-white/[0.09] overflow-hidden hover:border-white/25 transition-colors"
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
        <footer className="border-t border-white/10 pt-8 overflow-hidden bg-[#000000]">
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
                <Link href="/community" className="hover:text-white py-1">
                  Community
                </Link>
                <Link href="/dashboard" className="hover:text-white py-1">
                  Dashboard
                </Link>
                <Link href="/waitlist" className="hover:text-white py-1">
                  Waitlist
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
                    href="/community"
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

        <IOSTabBar hideAt="md" />
      </div>
    </MotionConfig>
  );
}
