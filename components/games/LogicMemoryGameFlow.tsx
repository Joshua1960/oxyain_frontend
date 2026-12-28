"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { OxyainGame } from "@/lib/oxyain-data";
import { getLogicMemoryInstructions } from "@/lib/game/instructions";
import { PlayableGameArena } from "@/components/games/PlayableGameArena";
import {
  SFChevronLeftIcon,
  SFInfoCircleIcon,
  SFPlayIcon,
  SFSparklesIcon,
  SFXMarkIcon,
} from "@/components/icons/SFSymbols";

interface LogicMemoryGameFlowProps {
  game: OxyainGame;
  backHref: string;
}

export function LogicMemoryGameFlow({
  game,
  backHref,
}: LogicMemoryGameFlowProps) {
  const [showRules, setShowRules] = useState(true);
  const [hasStarted, setHasStarted] = useState(false);
  const spec = getLogicMemoryInstructions(game.slug);

  const handleStartOrClose = useCallback(() => {
    setHasStarted(true);
    setShowRules(false);
  }, []);

  const handleArenaExit = useCallback(() => {
    setHasStarted(false);
    setShowRules(true);
  }, []);

  useEffect(() => {
    if (!showRules) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleStartOrClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showRules, handleStartOrClose]);

  return (
    <>
      {/* Underlying Game Arena (mounted only after modal dismissal so timers wait) */}
      <div className="space-y-3">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setShowRules(true)}
            className="ios-touch min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-3.5 text-[0.8125rem] font-semibold text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)] whitespace-nowrap transition-colors cursor-pointer"
          >
            <SFInfoCircleIcon className="w-4 h-4 text-[var(--ios-accent)] shrink-0" />
            <span>Quick Rules</span>
          </button>
        </div>

        {hasStarted ? (
          <PlayableGameArena game={game} autoStart onExit={handleArenaExit} />
        ) : (
          <div
            aria-hidden="true"
            className="rounded-[26px] border border-white/[0.08] bg-[#000000] min-h-[340px]"
          />
        )}
      </div>

      {/* Quick Rules Overlay Modal Card (keeps desktop sidebar visible, strict #000000 black, max 75vh) */}
      {showRules && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-rules-title"
          className="fixed inset-0 lg:left-[var(--oxyain-sidebar-w,244px)] z-40 flex items-center justify-center p-3 sm:p-6 bg-[#000000]/88 backdrop-blur-md animate-[oxyain-fade_180ms_ease-out]"
        >
          <div className="w-full max-w-[780px] lg:max-w-[840px] max-h-[75vh] flex flex-col overflow-hidden rounded-[22px] bg-[#000000] border border-white/[0.12] shadow-[0_28px_90px_rgba(0,0,0,0.95)] text-white">
            {/* Modal Header */}
            <div className="px-5 pt-4 pb-3 sm:px-7 sm:pt-4 sm:pb-3.5 border-b border-white/[0.1] shrink-0">
              <div className="flex items-center justify-between gap-3">
                <Link
                  href={backHref}
                  className="inline-flex items-center gap-1 text-[0.875rem] font-medium text-[#0A84FF] hover:text-[#2E96FF] transition-colors whitespace-nowrap min-h-[36px]"
                >
                  <SFChevronLeftIcon className="w-4 h-4 shrink-0" />
                  <span>Logic &amp; Memory</span>
                </Link>

                <button
                  type="button"
                  onClick={handleStartOrClose}
                  aria-label="Close Quick Rules"
                  className="h-9 w-9 shrink-0 rounded-full inline-flex items-center justify-center text-white/55 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
                >
                  <SFXMarkIcon className="w-5 h-5" />
                </button>
              </div>

              <h2
                id="quick-rules-title"
                className="mt-0.5 font-display text-[1.375rem] sm:text-[1.625rem] font-bold tracking-tight text-white leading-tight"
              >
                {game.title}
              </h2>
            </div>

            {/* Modal Body */}
            <div className="px-5 py-3.5 sm:px-7 sm:py-4 space-y-2.5 overflow-y-auto">
              <h3 className="text-[0.9375rem] sm:text-[1rem] font-semibold text-white">
                Quick Rules
              </h3>

              <ol className="space-y-2.5">
                {spec.steps.map((step, index) => (
                  <li
                    key={step}
                    className="flex items-start gap-3 rounded-[13px] bg-[#0B0B0D] border border-white/[0.1] px-3.5 py-2.5 sm:px-4 sm:py-3"
                  >
                    <span
                      aria-hidden="true"
                      className="h-6 w-6 shrink-0 rounded-[7px] bg-[#0A84FF] text-white text-[0.75rem] font-bold inline-flex items-center justify-center tabular-nums mt-0.5"
                    >
                      {index + 1}
                    </span>
                    <p className="text-[0.875rem] sm:text-[0.9375rem] leading-snug text-white/85">
                      {step}
                    </p>
                  </li>
                ))}
              </ol>

              <div className="rounded-[13px] bg-[#0A84FF]/[0.1] border border-[#0A84FF]/35 px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-start gap-2.5">
                <SFSparklesIcon className="w-4 h-4 shrink-0 mt-0.5 text-[#0A84FF]" />
                <p className="text-[0.8125rem] sm:text-[0.875rem] leading-snug text-[#8EC5FF]">
                  <strong className="font-semibold text-[#BBD9FF]">
                    Tip:{" "}
                  </strong>
                  {spec.tip}
                </p>
              </div>

              {spec.controlsHint && (
                <p className="text-[0.8125rem] text-white/50 text-center">
                  {spec.controlsHint}
                </p>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3.5 sm:px-7 sm:py-3.5 border-t border-white/[0.1] flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-center gap-3 shrink-0">
              <Link
                href={backHref}
                className="oxyain-btn-secondary ios-touch min-h-[44px] px-5 text-[0.875rem]"
              >
                <SFChevronLeftIcon className="w-4 h-4 shrink-0" />
                <span>Back to Games</span>
              </Link>

              <button
                type="button"
                onClick={handleStartOrClose}
                className="oxyain-btn-primary ios-touch min-h-[44px] px-6 text-[0.875rem] cursor-pointer"
              >
                <SFPlayIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{hasStarted ? "Resume Game" : "Start Game"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
