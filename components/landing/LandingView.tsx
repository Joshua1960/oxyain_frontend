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
  SFPlayIcon,
} from "@/components/icons/SFSymbols";
import {
  BikeRacing3DSvg,
  CarRacing3DSvg,
  SprintRunner3DSvg,
} from "@/components/icons/Racing3DIllustrations";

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

export function LandingView() {
  const { user } = useOxyain();
  const [activeFanIdx, setActiveFanIdx] = useState(1);
  const [selectedHeroCard, setSelectedHeroCard] = useState<
    "left" | "center" | "right"
  >("center");

  const activeFanCard = FAN_DECK_CARDS[activeFanIdx] ?? FAN_DECK_CARDS[0];
  const stepFan = (dir: -1 | 1) => {
    setActiveFanIdx(
      (prev) => (prev + dir + FAN_DECK_CARDS.length) % FAN_DECK_CARDS.length,
    );
  };

  return (
    <div className="relative isolate min-h-screen bg-[#000000] text-white flex flex-col pb-[calc(92px+env(safe-area-inset-bottom))] lg:pb-0 selection:bg-[#FFA365]/35">
      <Landing3DBackground />

      {/* ==================== TOP BAR ==================== */}
      <header className="sticky top-0 z-30 pt-safe bg-[#000000]/75 backdrop-blur-2xl border-b border-white/[0.08]">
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

          {/* Right: Dots + Get Started pill */}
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
              href={user.isSignedIn ? "/dashboard" : "/auth?mode=signup"}
              className="inline-flex items-center justify-center rounded-full bg-white hover:bg-white/90 text-[#000000] font-semibold text-[12px] sm:text-[13px] px-3.5 xs:px-4 min-h-[44px] sm:min-h-[40px] transition-transform active:scale-95 whitespace-nowrap"
            >
              {user.isSignedIn ? `Lv.${user.level}` : "Get Started"}
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1">
        {/* ==================== HERO SECTION (Ref Phone 1) ==================== */}
        <section className="relative overflow-hidden pt-10 sm:pt-14 pb-10 sm:pb-16">
          <div className="relative z-10 mx-auto max-w-[1200px] ios-px-responsive text-center">
            <h1 className="font-poster uppercase tracking-[0.02em] leading-[0.86] text-[clamp(2.75rem,13.2vw,10.5rem)] text-white transition-all duration-500">
              FUN GAMES
            </h1>
            <p className="font-poster uppercase tracking-[0.03em] leading-[0.94] text-[clamp(1.65rem,7.8vw,5.6rem)] text-white/92 mt-2 sm:mt-2.5">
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
              </Link>

              {!user.isSignedIn && (
                <p className="text-[13px] text-white/60">
                  Already have an account?{" "}
                  <Link
                    href="/auth?mode=signin"
                    className="font-semibold text-[#FFA365] hover:underline"
                  >
                    Sign In
                  </Link>
                </p>
              )}
            </div>

            {/* 3-Card 3D Racing SVG Showcase */}
            <div className="mt-9 sm:mt-11 mx-auto max-w-[760px]">
              <div className="flex items-end justify-center -space-x-4 xs:-space-x-5 sm:-space-x-6 pt-5 sm:pt-7">
                <button
                  type="button"
                  onClick={() => setSelectedHeroCard("left")}
                  aria-label="Preview Car Racing 3D game"
                  className={`group relative overflow-hidden w-[34%] max-w-[250px] aspect-[4/4.2] rounded-tl-[22px] rounded-tr-[22px] sm:rounded-tl-[32px] sm:rounded-tr-[32px] rounded-bl-[12px] rounded-br-[8px] bg-[linear-gradient(160deg,#18181B_0%,#0B0B0D_60%,#000000_100%)] -rotate-[6deg] translate-y-2 transition-all duration-300 ios-spring cursor-pointer focus-visible:outline-2 focus-visible:outline-white ${
                    selectedHeroCard === "left"
                      ? "ring-2 ring-[#FFA365] scale-[1.03] z-20"
                      : "hover:scale-[1.02] z-10 border border-white/12"
                  }`}
                >
                  <div
                    className="animate-oxyain-float absolute inset-2 sm:inset-3 flex items-center justify-center will-change-transform"
                    style={{ animationDelay: "0s" }}
                  >
                    <CarRacing3DSvg className="w-full h-full" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedHeroCard("center")}
                  aria-label="Preview Sprints 3D game"
                  className={`group relative overflow-hidden w-[38%] max-w-[285px] aspect-[4/4.6] rounded-t-[26px] sm:rounded-t-[36px] rounded-b-[12px] bg-[linear-gradient(160deg,rgba(255,163,101,0.34)_0%,#141416_62%,#000000_100%)] transition-all duration-300 ios-spring cursor-pointer focus-visible:outline-2 focus-visible:outline-white ${
                    selectedHeroCard === "center"
                      ? "z-30 ring-2 ring-[#FFA365] -translate-y-1"
                      : "z-20 hover:-translate-y-1 border border-[#FFA365]/40"
                  }`}
                >
                  <div
                    className="animate-oxyain-float absolute inset-2 sm:inset-3 flex items-center justify-center will-change-transform"
                    style={{ animationDelay: "0.35s" }}
                  >
                    <SprintRunner3DSvg className="w-full h-full" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedHeroCard("right")}
                  aria-label="Preview Bike Racing 3D game"
                  className={`group relative overflow-hidden w-[34%] max-w-[250px] aspect-[4/4.2] rounded-tl-[22px] rounded-tr-[22px] sm:rounded-tl-[32px] sm:rounded-tr-[32px] rounded-br-[12px] rounded-bl-[8px] bg-[linear-gradient(160deg,#18181B_0%,#0B0B0D_60%,#000000_100%)] rotate-[6deg] translate-y-2 transition-all duration-300 ios-spring cursor-pointer focus-visible:outline-2 focus-visible:outline-white ${
                    selectedHeroCard === "right"
                      ? "ring-2 ring-[#FFA365] scale-[1.03] z-20"
                      : "hover:scale-[1.02] z-10 border border-white/12"
                  }`}
                >
                  <div
                    className="animate-oxyain-float absolute inset-2 sm:inset-3 flex items-center justify-center will-change-transform"
                    style={{ animationDelay: "0.7s" }}
                  >
                    <BikeRacing3DSvg className="w-full h-full" />
                  </div>
                </button>
              </div>

              <div className="mt-6 flex justify-center">
                <Link
                  href={
                    selectedHeroCard === "left"
                      ? "/play?sport=racing"
                      : selectedHeroCard === "right"
                        ? "/play?sport=bike"
                        : "/play?sport=sprinting"
                  }
                  className="ios-touch max-w-full inline-flex items-center gap-2 rounded-full bg-[#121214]/95 border border-white/15 px-4 sm:px-5 py-2 text-[12px] sm:text-[13px] font-medium text-white hover:bg-white/10 transition-colors"
                >
                  <span className="h-2 w-2 rounded-full bg-[#FFA365] shrink-0" />
                  <span className="truncate">
                    {selectedHeroCard === "left"
                      ? "Car Racing · Answer Fast to Boost"
                      : selectedHeroCard === "right"
                        ? "Bike Racing · Lean & Win Streaks"
                        : "Sprints · 3D Track Reflex Race"}
                  </span>
                </Link>
              </div>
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
              className="pointer-events-none absolute h-56 w-56 sm:h-80 sm:w-80 rounded-full bg-[#FFA365]/16 blur-3xl"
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
                      ? "bg-[#141416]/95 md:bg-[#141416]/90 md:backdrop-blur-md border border-[#FFA365]/45 text-white"
                      : "bg-[#0B0B0D]/92 md:bg-[#0B0B0D]/85 md:backdrop-blur-md border border-white/[0.1] text-white/70 hover:bg-[#141416]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="relative h-10 w-10 xs:h-12 xs:w-12 sm:h-16 sm:w-16 lg:h-20 lg:w-20 rounded-xl sm:rounded-2xl overflow-hidden bg-[#000000] shrink-0">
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
                className="ios-touch inline-flex items-center justify-center rounded-full bg-[#121214]/90 border border-white/12 px-4 text-[12px] font-semibold text-white hover:bg-white/12 cursor-pointer transition-colors"
              >
                Prev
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
                className="ios-touch inline-flex items-center justify-center rounded-full bg-[#121214]/90 border border-white/12 px-4 text-[12px] font-semibold text-white hover:bg-white/12 cursor-pointer transition-colors"
              >
                Next
              </button>
            </div>

            <Link
              href={activeFanCard.href}
              className="oxyain-btn-primary ios-touch px-9 min-h-[48px] text-[0.9375rem]"
            >
              <span>Play {activeFanCard.title}</span>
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
              className="text-[13px] font-semibold text-[#FFA365] hover:underline py-2 whitespace-nowrap"
            >
              All {SUBJECT_DISCIPLINES.length} Subjects
            </Link>
          </div>

          <div className="flex gap-3 sm:gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-px-[8vw] pb-1">
            {SUBJECT_DISCIPLINES.map((sub) => (
              <Link
                key={sub.id}
                href={`/games/${sub.featuredGameSlug}`}
                className="group snap-start shrink-0 w-[164px] xs:w-[182px] sm:w-[208px] rounded-none bg-[#0C0C0E]/92 md:bg-[#0C0C0E]/85 md:backdrop-blur-md border border-white/[0.1] overflow-hidden hover:border-[#FFA365]/50 transition-colors"
              >
                <div className="relative aspect-[5/4] w-full bg-[#141416] flex items-center justify-center p-5 border-b border-white/[0.06]">
                  <span className="absolute top-2.5 left-2.5 rounded-full bg-[#000000]/80 border border-white/15 px-2.5 py-0.5 text-[11px] font-bold text-[#FFA365]">
                    {sub.learnersCount}
                  </span>
                  <div className="mt-3 transition-transform duration-300 ios-spring group-hover:scale-105">
                    {sub.id === "quantum-quiz" && (
                      <svg aria-hidden="true" viewBox="0 0 120 120" className="w-16 h-16 sm:w-20 sm:h-20">
                        <ellipse cx="60" cy="60" rx="46" ry="17" fill="none" stroke="#FFFFFF" strokeWidth="5" />
                        <ellipse cx="60" cy="60" rx="46" ry="17" fill="none" stroke="#FFA365" strokeWidth="5" transform="rotate(60 60 60)" />
                        <ellipse cx="60" cy="60" rx="46" ry="17" fill="none" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="5" transform="rotate(-60 60 60)" />
                        <circle cx="60" cy="60" r="10" fill="#FFA365" />
                      </svg>
                    )}
                    {sub.id === "mechanical-aptitude" && (
                      <svg aria-hidden="true" viewBox="0 0 120 120" className="w-16 h-16 sm:w-20 sm:h-20">
                        <circle cx="44" cy="54" r="24" fill="#000000" stroke="#FFA365" strokeWidth="6" strokeDasharray="10 5" />
                        <circle cx="44" cy="54" r="8" fill="#FFA365" />
                        <circle cx="84" cy="74" r="18" fill="#000000" stroke="#FFFFFF" strokeWidth="5" strokeDasharray="8 5" />
                        <circle cx="84" cy="74" r="6" fill="#FFFFFF" />
                      </svg>
                    )}
                    {sub.id === "lexicon-duel" && (
                      <svg aria-hidden="true" viewBox="0 0 120 120" className="w-16 h-16 sm:w-20 sm:h-20">
                        <path d="M18 34 C34 26, 48 28, 60 38 L60 92 C48 84, 34 82, 18 88 Z" fill="#FFFFFF" fillOpacity="0.14" stroke="#FFFFFF" strokeWidth="4.5" strokeLinejoin="round" />
                        <path d="M102 34 C86 26, 72 28, 60 38 L60 92 C72 84, 86 82, 102 88 Z" fill="#FFA365" fillOpacity="0.2" stroke="#FFA365" strokeWidth="4.5" strokeLinejoin="round" />
                        <path d="M30 50 H48 M30 64 H48" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
                        <path d="M72 50 H90 M72 64 H84" stroke="#FFA365" strokeWidth="4" strokeLinecap="round" />
                      </svg>
                    )}
                    {sub.id === "verbal-analogies" && (
                      <div aria-hidden="true" className="flex flex-col items-center justify-center gap-2 font-mono font-extrabold">
                        <span className="rounded-xl bg-white/12 border border-white/25 px-3.5 py-1 text-[15px] text-white">
                          A : B
                        </span>
                        <span className="rounded-xl bg-[#FFA365] px-3.5 py-1 text-[15px] text-[#000000]">
                          C : ?
                        </span>
                      </div>
                    )}
                    {sub.id === "geo-atlas-sprint" && (
                      <svg aria-hidden="true" viewBox="0 0 120 120" className="w-16 h-16 sm:w-20 sm:h-20">
                        <circle cx="60" cy="60" r="42" fill="#000000" stroke="#FFFFFF" strokeWidth="4.5" />
                        <ellipse cx="60" cy="60" rx="20" ry="42" fill="none" stroke="#FFA365" strokeWidth="4" />
                        <path d="M18 60 H102" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="3.5" />
                        <path d="M24 41 Q60 50 96 41" fill="none" stroke="#FFA365" strokeWidth="3.5" />
                        <path d="M24 79 Q60 70 96 79" fill="none" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="3.5" />
                      </svg>
                    )}
                    {sub.id === "algebra-velocity" && (
                      <div aria-hidden="true" className="rounded-2xl bg-[#000000] border-2 border-[#FFA365]/65 px-4 py-3 text-center font-mono">
                        <p className="text-[18px] sm:text-[20px] font-extrabold leading-none text-white">
                          x² + y
                        </p>
                        <p className="mt-1.5 text-[14px] font-bold leading-none text-[#FFA365]">
                          = 12
                        </p>
                      </div>
                    )}
                  </div>
                </div>
                <div className="px-3.5 py-3">
                  <p className="text-[14px] font-bold text-white truncate">
                    {sub.name}
                  </p>
                  <p className="text-[12px] text-white/55 truncate mt-0.5">
                    {sub.formats[1] ?? sub.tagline}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      {/* ==================== FOOTER + GIANT OXYAIN WORDMARK ==================== */}
      <footer className="relative z-10 border-t border-white/10 pt-8 overflow-hidden bg-[#000000]/90 md:bg-[#000000]/80 md:backdrop-blur-md">
        <div className="mx-auto max-w-[1240px] ios-px-responsive">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-5 pb-6">
            <nav
              aria-label="Footer links"
              className="flex flex-wrap items-center justify-center sm:justify-start gap-x-6 gap-y-2 text-[13px] text-white/70"
            >
              <Link href="/play" className="hover:text-white py-1">
                3D Racing
              </Link>
              <Link href="/games/logic-memory" className="hover:text-white py-1">
                Logic &amp; Memory
              </Link>
              <Link href="/games/subject" className="hover:text-white py-1">
                Subjects
              </Link>
              <Link href="/challenges" className="hover:text-white py-1">
                Challenges
              </Link>
            </nav>

            <div className="flex items-center gap-2">
              {[
                {
                  label: "TikTok",
                  href: "/play",
                  path: "M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5",
                },
                {
                  label: "Facebook",
                  href: "/games/logic-memory",
                  path: "M15 3h-3a4 4 0 0 0-4 4v3H5v4h3v7h4v-7h3l1-4h-4V7a1 1 0 0 1 1-1h3V3Z",
                },
                {
                  label: "LinkedIn",
                  href: "/games/subject",
                  path: "M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6ZM2 9h4v12H2zM4 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z",
                },
                {
                  label: "Instagram",
                  href: "/challenges",
                  path: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm5.2-1.2a.8.8 0 1 0 0 1.6.8.8 0 0 0 0-1.6Z",
                },
              ].map((social) => (
                <Link
                  key={social.label}
                  href={social.href}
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
