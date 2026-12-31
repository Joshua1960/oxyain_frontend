"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { OxyainGame } from "@/lib/oxyain-data";
import { getLogicMemoryInstructions } from "@/lib/game/instructions";
import { PlayableGameArena } from "@/components/games/PlayableGameArena";
import { GamePauseProvider } from "@/components/games/GamePauseContext";
import { soundFX } from "@/lib/game/sound";
import {
  SFInfoCircleIcon,
  SFPauseIcon,
  SFPlayIcon,
  SFSpeakerSlashIcon,
  SFSpeakerWaveIcon,
  SFXMarkIcon,
} from "@/components/icons/SFSymbols";

interface LogicMemoryGameFlowProps {
  game: OxyainGame;
  backHref: string;
}

const STEP_BADGE_STYLES = [
  "bg-[#FFA365]/22 text-[var(--ios-label)] border border-[#FFA365]/40",
  "bg-[var(--ios-elevated-secondary)] text-[var(--ios-label)] border border-[var(--ios-glass-border)]",
  "bg-[#FFA365]/22 text-[var(--ios-label)] border border-[#FFA365]/40",
] as const;

export function LogicMemoryGameFlow({
  game,
  backHref,
}: LogicMemoryGameFlowProps) {
  const router = useRouter();
  const [showRules, setShowRules] = useState(true);
  const [hasStarted, setHasStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => soundFX.isMuted());
  const spec = getLogicMemoryInstructions(game.slug);

  useEffect(() => {
    queueMicrotask(() => setMuted(soundFX.isMuted()));
    return soundFX.subscribeMute((nextMuted) => setMuted(nextMuted));
  }, []);

  const handleToggleMute = useCallback(() => {
    const next = !soundFX.isMuted();
    soundFX.setMuted(next);
    setMuted(next);
  }, []);

  const handleStartOrClose = useCallback(() => {
    setHasStarted(true);
    setShowRules(false);
    setPaused(false);
  }, []);

  const handleArenaExit = useCallback(() => {
    soundFX.stopRaceAudio();
    setHasStarted(false);
    setPaused(false);
    setShowRules(false);
    router.replace(backHref);
  }, [backHref, router]);

  useEffect(() => {
    return () => {
      soundFX.stopRaceAudio();
    };
  }, []);

  // Auto-pause when tab/app goes to background (mobile calls or notifications)
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && hasStarted && !showRules) {
        setPaused(true);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [hasStarted, showRules]);

  // Quick P (pause) and M (mute) keyboard shortcuts outside text inputs
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inField =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (inField) return;

      const key = e.key.toLowerCase();
      if (key === "m") {
        handleToggleMute();
      } else if (key === "p" && hasStarted && !showRules) {
        e.preventDefault();
        soundFX.playSoftTick();
        setPaused((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleToggleMute, hasStarted, showRules]);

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
      document.body.style.overflow = prevOverflow || "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showRules, handleStartOrClose]);

  return (
    <>
      {/* Underlying Game Arena (mounted only after modal dismissal so timers wait) */}
      <div className="flex-1 min-h-0 flex flex-col gap-2">
        <div className="shrink-0 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleArenaExit}
            className="ios-touch min-h-[44px] shrink-0 inline-flex items-center justify-center rounded-full bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-3.5 text-[0.8125rem] font-semibold text-[var(--ios-label)] hover:border-[var(--ios-accent)]/60 whitespace-nowrap transition-colors cursor-pointer"
          >
            Exit
          </button>

          <h1 className="font-display text-[1.0625rem] sm:text-[1.25rem] font-semibold tracking-tight text-[var(--ios-label)] truncate text-center min-w-0">
            {game.title}
          </h1>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? "Unmute game sound" : "Mute game sound"}
              aria-pressed={!muted}
              className={`ios-touch min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full border transition-colors cursor-pointer ${
                muted
                  ? "bg-[var(--ios-elevated)] border-[var(--ios-glass-border)] text-[var(--ios-label-tertiary)]"
                  : "bg-[#FFA365]/18 border-[#FFA365]/50 text-[#FFA365]"
              }`}
            >
              {muted ? (
                <SFSpeakerSlashIcon className="w-4 h-4 shrink-0" />
              ) : (
                <SFSpeakerWaveIcon className="w-4 h-4 shrink-0" />
              )}
            </button>

            {hasStarted && (
              <button
                type="button"
                onClick={() => {
                  soundFX.playSoftTick();
                  setPaused(true);
                }}
                aria-label="Pause game"
                className="ios-touch min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] text-[var(--ios-label)] hover:border-[var(--ios-accent)]/60 transition-colors cursor-pointer"
              >
                <SFPauseIcon className="w-4 h-4 shrink-0" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setPaused(true);
                setShowRules(true);
              }}
              aria-label="Show game rules"
              className="ios-touch min-h-[44px] shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-3 text-[0.8125rem] font-semibold text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)] whitespace-nowrap transition-colors cursor-pointer"
            >
              <SFInfoCircleIcon className="w-4 h-4 text-[var(--ios-accent)] shrink-0" />
              <span className="hidden sm:inline">Rules</span>
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {hasStarted ? (
            <GamePauseProvider paused={paused || showRules}>
              <PlayableGameArena
                game={game}
                autoStart
                onExit={handleArenaExit}
                exitHref={backHref}
              />
            </GamePauseProvider>
          ) : (
            <div
              aria-hidden="true"
              className="flex-1 min-h-0 rounded-[26px] border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)]"
            />
          )}
        </div>
      </div>

      {/* Pause Overlay (keeps timed games safe during calls/interruptions) */}
      {paused && !showRules && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="game-paused-title"
          className="fixed inset-0 md:left-[76px] lg:left-[var(--oxyain-sidebar-w,244px)] z-40 flex items-center justify-center px-[8vw] py-4 bg-black/65 backdrop-blur-md animate-[oxyain-fade_160ms_ease-out]"
        >
          <div className="w-full max-w-[360px] rounded-[26px] bg-[var(--ios-bg-secondary)] border border-[var(--ios-glass-border)] p-6 text-center space-y-4">
            <div>
              <p className="text-[0.75rem] font-bold uppercase tracking-[0.14em] text-[#FFA365]">
                Paused
              </p>
              <h2
                id="game-paused-title"
                className="mt-1 font-display text-[1.5rem] font-semibold tracking-tight text-[var(--ios-label)]"
              >
                {game.title}
              </h2>
              <p className="mt-1 text-[0.875rem] text-[var(--ios-label-secondary)]">
                Timers are paused while you step away.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundFX.playSoftTick();
                  setPaused(false);
                }}
                className="oxyain-btn-primary ios-touch w-full min-h-[48px] text-[0.9375rem] cursor-pointer"
              >
                <SFPlayIcon className="w-4 h-4 shrink-0" />
                <span>Resume Game</span>
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                aria-pressed={!muted}
                className="oxyain-btn-secondary ios-touch w-full min-h-[44px] text-[0.875rem] cursor-pointer"
              >
                {muted ? (
                  <SFSpeakerSlashIcon className="w-4 h-4 shrink-0" />
                ) : (
                  <SFSpeakerWaveIcon className="w-4 h-4 text-[#FFA365] shrink-0" />
                )}
                <span>{muted ? "Sound Off" : "Sound On"}</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setShowRules(true)}
                  className="oxyain-btn-secondary ios-touch min-h-[44px] px-3 text-[0.875rem] cursor-pointer"
                >
                  Rules
                </button>
                <button
                  type="button"
                  onClick={handleArenaExit}
                  className="oxyain-btn-secondary ios-touch min-h-[44px] px-3 text-[0.875rem] cursor-pointer"
                >
                  End Game
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Playful iOS Quick Rules Overlay Modal (sidebar stays visible, theme-aware sheet, <= 75vh) */}
      {showRules && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-rules-title"
          className="fixed inset-0 md:left-[76px] lg:left-[var(--oxyain-sidebar-w,244px)] z-40 flex items-center justify-center px-[8vw] py-4 lg:p-6 bg-black/65 backdrop-blur-md animate-[oxyain-fade_180ms_ease-out]"
        >
          <div className="w-full max-w-[380px] sm:max-w-[760px] lg:max-w-[840px] max-h-[68dvh] sm:max-h-[75dvh] flex flex-col overflow-hidden rounded-[22px] sm:rounded-[28px] bg-[var(--ios-bg-secondary)] border border-[var(--ios-glass-border)] text-[var(--ios-label)]">
            {/* Organic-Vector Playful Hero Header */}
            <div className="shrink-0 relative overflow-hidden bg-[linear-gradient(135deg,#FFB885_0%,#FFA365_55%,#E68647_100%)] px-4 pt-3 pb-5 sm:px-7 sm:pt-4 sm:pb-8 text-[#0B0D12]">
              <svg
                aria-hidden="true"
                viewBox="0 0 600 180"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 w-full h-full"
              >
                <path
                  d="M360,0 C420,62 390,130 600,152 L600,0 Z"
                  fill="#FFFFFF"
                  fillOpacity="0.22"
                />
                <path
                  d="M0,126 C115,92 215,172 350,180 L0,180 Z"
                  fill="#FFFFFF"
                  fillOpacity="0.14"
                />
              </svg>

              {/* Top Nav Row */}
              <div className="relative z-10 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleArenaExit}
                  className="h-9 shrink-0 rounded-full bg-black/15 hover:bg-black/25 border border-black/15 px-3 text-[0.75rem] font-bold text-[#0B0D12] inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  Back
                </button>

                <span className="rounded-full bg-black/12 border border-black/15 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-[#0B0D12] whitespace-nowrap">
                  Logic &amp; Memory
                </span>

                <button
                  type="button"
                  onClick={handleStartOrClose}
                  aria-label="Close Quick Rules"
                  className="h-9 w-9 shrink-0 rounded-full bg-black/15 hover:bg-black/25 border border-black/15 text-[#0B0D12] inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <SFXMarkIcon className="w-4 h-4" />
                </button>
              </div>

              {/* Bold Poster Title */}
              <div className="relative z-10 mt-2 sm:mt-2.5 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div className="min-w-0">
                  <h2
                    id="quick-rules-title"
                    className="font-poster uppercase tracking-[0.02em] text-[1.45rem] sm:text-[2.15rem] leading-[0.96] text-[#0B0D12]"
                  >
                    {game.title}
                  </h2>
                  <p className="text-[0.75rem] sm:text-[0.8125rem] font-medium text-[#0B0D12]/80 mt-0.5 sm:mt-1 truncate">
                    {spec.badge}
                  </p>
                </div>
              </div>
            </div>

            {/* Overlapping Rounded Theme-Aware Sheet Body */}
            <div className="relative z-10 -mt-3.5 sm:-mt-4 flex-1 min-h-0 overflow-y-auto rounded-t-[20px] sm:rounded-t-[24px] bg-[var(--ios-bg-secondary)] px-4 pt-3.5 pb-3 sm:px-7 sm:pt-5 sm:pb-4 space-y-2 sm:space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-[0.875rem] sm:text-[1rem] font-medium tracking-[-0.015em] text-[var(--ios-label)]">
                  How to Play
                </h3>
                <span className="rounded-full bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-2.5 py-0.5 text-[0.6875rem] sm:text-[0.7rem] font-medium uppercase tracking-wider text-[var(--ios-label-secondary)] whitespace-nowrap">
                  3 Quick Steps
                </span>
              </div>

              <ol className="space-y-1.5 sm:space-y-2">
                {spec.steps.map((step, index) => (
                  <li
                    key={step}
                    className="flex items-center gap-2.5 sm:gap-3.5 rounded-[14px] sm:rounded-[18px] bg-[var(--ios-elevated-card)] border border-[var(--ios-glass-border)] px-3 py-2 sm:px-4 sm:py-2.5"
                  >
                    <span
                      aria-hidden="true"
                      className={`h-7 w-7 sm:h-8 sm:w-8 shrink-0 rounded-full text-[0.75rem] sm:text-[0.8125rem] font-semibold inline-flex items-center justify-center tabular-nums ${
                        STEP_BADGE_STYLES[index] ?? STEP_BADGE_STYLES[1]
                      }`}
                    >
                      {index + 1}
                    </span>
                    <p className="text-[0.8125rem] sm:text-[0.9375rem] leading-snug text-[var(--ios-label)]">
                      {step}
                    </p>
                  </li>
                ))}
              </ol>

              {spec.controlsHint && (
                <p className="text-[0.75rem] font-normal text-[var(--ios-label-secondary)] text-center">
                  {spec.controlsHint}
                </p>
              )}
            </div>

            {/* Footer Pill Action Bar */}
            <div className="shrink-0 px-4 py-2.5 sm:px-7 sm:py-3.5 border-t border-[var(--ios-separator)] bg-[var(--ios-bg-secondary)] flex items-center justify-center sm:justify-end">
              <button
                type="button"
                onClick={handleStartOrClose}
                className="oxyain-btn-primary ios-touch w-full sm:w-auto min-h-[44px] sm:min-h-[46px] px-7 text-[0.9375rem] cursor-pointer"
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
