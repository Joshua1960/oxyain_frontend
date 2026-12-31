"use client";

import React, { useState } from "react";
import { SUBJECT_METADATA } from "@/lib/game/questions";
import { SPORT_CONFIGS, type MatchState } from "@/lib/game/rules";
import {
  SFArrowCounterClockwiseIcon,
  SFBoltIcon,
  SFCheckSealIcon,
  SFChevronDownIcon,
  SFChevronUpIcon,
  SFFlameIcon,
  SFPauseIcon,
  SFSpeakerSlashIcon,
  SFSpeakerWaveIcon,
  SFXMarkIcon,
} from "@/components/icons/SFSymbols";

interface ArenaViewportHudProps {
  match: MatchState;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onQuitToLobby: () => void;
  onShiftLane: (delta: -1 | 1) => void;
}

/**
 * Slim Apple Liquid Glass HUD anchored inside the unobstructed 3D viewport corners.
 * Designed to fit on one crisp horizontal row down to <320px portrait widths.
 */
export function ArenaViewportHud({
  match,
  muted,
  onToggleMute,
  onPause,
  onRestart,
  onQuitToLobby,
  onShiftLane,
}: ArenaViewportHudProps) {
  const human = match.players.find((p) => p.isHuman) ?? match.players[0];
  const progressPct = Math.min(
    100,
    Math.max(0, Math.round((human.distanceM / match.trackDistanceM) * 100))
  );
  const sport = SPORT_CONFIGS[match.discipline];

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-2 sm:p-4 pt-safe">
      {/* Compact Single-Row Liquid Glass Telemetry Pill */}
      <header className="pointer-events-auto w-full max-w-4xl mx-auto rounded-2xl bg-[#0B1220]/90 border border-white/20 px-2 xs:px-3 py-1.5">
        <div className="flex items-center justify-between gap-1 xs:gap-2">
          {/* Left: Back + Distance */}
          <div className="flex items-center gap-1.5 xs:gap-2 min-w-0">
            <button
              type="button"
              onClick={onQuitToLobby}
              aria-label="End race and exit to lobby"
              className="min-h-[44px] px-3.5 inline-flex items-center justify-center rounded-full bg-white/12 hover:bg-white/22 text-white text-[12px] font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              Exit
            </button>

            <div className="min-w-0 leading-tight">
              <p className="hidden sm:block text-[12px] font-semibold uppercase tracking-wider text-white/65 truncate">
                {sport.title}
              </p>
              <p className="text-[12px] xs:text-[13px] font-bold text-white tabular-nums truncate">
                {Math.round(human.distanceM)}m
                <span className="hidden sm:inline text-white/55 font-medium">
                  {" "}
                  / {match.trackDistanceM}m
                </span>
              </p>
            </div>
          </div>

          {/* Right: Telemetry Pills & Controls */}
          <div className="flex items-center gap-1 xs:gap-1.5 shrink-0">
            <span
              className={`inline-flex items-center gap-0.5 rounded-full px-2 py-1 text-[13px] font-bold tabular-nums border transition-colors whitespace-nowrap ${
                human.isBoosting
                  ? "bg-[#30D158]/26 border-[#30D158]/55 text-[#5CE67E]"
                  : human.stumbleTimerSec > 0
                  ? "bg-[#FF453A]/26 border-[#FF453A]/55 text-[#FF6961]"
                  : "bg-white/12 border-white/16 text-white"
              }`}
            >
              <SFBoltIcon className="w-3 h-3 shrink-0" />
              <span>{Math.round(human.speedKmh)}</span>
              <span className="hidden md:inline text-[12px] font-medium opacity-80">
                km/h
              </span>
            </span>

            <span className="inline-flex items-center gap-0.5 rounded-full bg-white/12 border border-white/16 px-2 py-1 text-[13px] font-bold tabular-nums text-white whitespace-nowrap">
              <SFFlameIcon
                className={`w-3 h-3 shrink-0 ${
                  human.streak >= 2 ? "text-[#FF9F0A]" : "text-white/60"
                }`}
              />
              <span>{human.streak}×</span>
            </span>

            <span className="inline-flex items-center rounded-full bg-[#0A84FF]/34 border border-[#0A84FF]/55 px-2 py-1 text-[13px] font-bold tabular-nums text-white whitespace-nowrap">
              #{human.rank}
              <span className="hidden sm:inline text-white/70 text-[12px] ml-0.5">
                /{match.players.length}
              </span>
            </span>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? "Unmute game sound" : "Mute game sound"}
              aria-pressed={!muted}
              className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] sm:px-3 rounded-full border transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                muted
                  ? "bg-white/10 hover:bg-white/18 border-white/16 text-white/75"
                  : "bg-[#FFA365]/22 hover:bg-[#FFA365]/32 border-[#FFA365]/55 text-[#FFA365]"
              }`}
            >
              {muted ? (
                <SFSpeakerSlashIcon className="w-4 h-4 shrink-0" />
              ) : (
                <SFSpeakerWaveIcon className="w-4 h-4 shrink-0" />
              )}
              <span className="hidden sm:inline text-[12px] font-semibold">
                {muted ? "Muted" : "Sound On"}
              </span>
            </button>

            <button
              type="button"
              onClick={onRestart}
              aria-label="Restart race"
              className="hidden sm:inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/12 hover:bg-white/22 text-white transition-colors cursor-pointer shrink-0"
            >
              <SFArrowCounterClockwiseIcon className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onPause}
              aria-label="Pause match"
              className="h-11 w-11 inline-flex items-center justify-center rounded-full bg-white text-[#0B111C] hover:bg-white/90 transition-colors cursor-pointer shrink-0"
            >
              <SFPauseIcon className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Hairline Gradient Progress Track */}
        <div
          aria-label="Race progress"
          className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/16"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#0A84FF] via-[#38D1FA] to-[#30D158] transition-all duration-150"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Bottom Corner Translucent Lane Steer Buttons (leave center racing line 100% open) */}
      <div className="pointer-events-none flex items-end justify-between gap-2 pb-0.5">
        <button
          type="button"
          onClick={() => onShiftLane(-1)}
          aria-label="Move lane left"
          className="pointer-events-auto ios-touch h-11 w-11 inline-flex items-center justify-center rounded-full bg-[#0B1220]/90 border border-white/22 text-white text-[13px] font-bold hover:bg-[#0B1220] active:scale-90 transition-all cursor-pointer"
        >
          L
        </button>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onShiftLane(1)}
            aria-label="Move lane right"
            className="ios-touch h-11 w-11 inline-flex items-center justify-center rounded-full bg-[#0B1220]/90 border border-white/22 text-white text-[13px] font-bold hover:bg-[#0B1220] active:scale-90 transition-all cursor-pointer"
          >
            R
          </button>
        </div>
      </div>
    </div>
  );
}

interface ArenaQuestionDockProps {
  match: MatchState;
  onSubmitAnswer: (optionIndex: number) => void;
}

/**
 * Compact Apple-styled bottom Question Dock rendered BELOW the 3D Viewport
 * so the player's car/sprinter and track remain completely uncovered on every screen size.
 */
export function ArenaQuestionDock({
  match,
  onSubmitAnswer,
}: ArenaQuestionDockProps) {
  const [deckCollapsed, setDeckCollapsed] = useState(false);

  const currentQuestion = match.questions[match.currentQuestionIndex];
  const feedback = match.lastAnswerFeedback;

  if (!currentQuestion) {
    return null;
  }

  return (
    <section
      aria-label="Tournament Question Deck"
      className="shrink-0 w-full bg-[#0B1220] border-t border-white/18 px-3 xs:px-4 sm:px-5 pt-2 pb-safe"
    >
      <div className="max-w-3xl mx-auto">
        {/* Compact Header Strip + Inline Speed Feedback Pill */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 xs:gap-2 min-w-0">
            <span className="inline-flex items-center rounded-full bg-[#0A84FF]/24 border border-[#0A84FF]/50 px-2 py-0.5 text-[12px] font-bold text-[#64D2FF] tabular-nums shrink-0 whitespace-nowrap">
              Q{match.currentQuestionIndex + 1}
            </span>
            <span className="text-[12px] font-semibold text-white/70 truncate">
              {SUBJECT_METADATA[currentQuestion.subject].shortLabel}
            </span>

            {feedback && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-bold truncate border whitespace-nowrap ${
                  feedback.isCorrect
                    ? "bg-[#30D158]/20 border-[#30D158]/45 text-[#5CE67E]"
                    : "bg-[#FF453A]/20 border-[#FF453A]/45 text-[#FF8A80]"
                }`}
              >
                {feedback.isCorrect ? (
                  <SFCheckSealIcon className="w-3 h-3 shrink-0" />
                ) : (
                  <SFXMarkIcon className="w-3 h-3 shrink-0" />
                )}
                <span className="shrink-0">
                  {feedback.isCorrect
                    ? `+${feedback.deltaKmh}`
                    : `${feedback.deltaKmh}`}{" "}
                  km/h
                </span>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setDeckCollapsed((c) => !c)}
            aria-label={
              deckCollapsed ? "Expand question deck" : "Minimize question deck"
            }
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full bg-white/12 hover:bg-white/22 text-white transition-colors cursor-pointer shrink-0"
          >
            {deckCollapsed ? (
              <SFChevronUpIcon className="w-4 h-4" />
            ) : (
              <SFChevronDownIcon className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Question Prompt & Compact 2x2 Option Grid */}
        {!deckCollapsed && (
          <div className="mt-1.5 space-y-2 pb-1">
            <h2 className="text-[14px] sm:text-[16px] font-bold leading-snug text-white tracking-tight line-clamp-2">
              {currentQuestion.prompt}
            </h2>

            <div className="grid grid-cols-2 gap-2">
              {currentQuestion.options.map((opt, idx) => (
                <button
                  key={`${currentQuestion.id}-opt-${idx}`}
                  type="button"
                  onClick={() => onSubmitAnswer(idx)}
                  className="group min-h-[44px] w-full flex items-center gap-2 rounded-xl bg-white/10 hover:bg-[#0A84FF]/28 border border-white/16 hover:border-[#0A84FF]/65 px-2.5 xs:px-3 py-2 text-left text-white active:scale-[0.98] transition-all cursor-pointer"
                >
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-white/15 group-hover:bg-[#0A84FF] text-[12px] font-bold tabular-nums text-white transition-colors">
                    {idx + 1}
                  </span>
                  <span className="text-[12.5px] sm:text-[13px] font-semibold leading-snug line-clamp-2 break-words">
                    {opt}
                  </span>
                </button>
              ))}
            </div>

            <p className="hidden md:flex items-center justify-center gap-2 pt-0.5 text-[11px] font-medium text-white/50">
              <kbd className="rounded border border-white/20 bg-white/8 px-1.5 py-0.5 font-mono text-[10px]">1–4</kbd> Answer
              <span aria-hidden="true">·</span>
              <kbd className="rounded border border-white/20 bg-white/8 px-1.5 py-0.5 font-mono text-[10px]">←/→</kbd> Steer
              <span aria-hidden="true">·</span>
              <kbd className="rounded border border-white/20 bg-white/8 px-1.5 py-0.5 font-mono text-[10px]">M</kbd> Mute
              <span aria-hidden="true">·</span>
              <kbd className="rounded border border-white/20 bg-white/8 px-1.5 py-0.5 font-mono text-[10px]">P</kbd> Pause
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
