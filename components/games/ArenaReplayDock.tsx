"use client";

import React from "react";
import {
  formatDisciplineSpeed,
  type ReplayEvent,
  type SportDiscipline,
} from "@/lib/game/rules";
import {
  SFBackwardEndIcon,
  SFCheckSealIcon,
  SFForwardEndIcon,
  SFPauseIcon,
  SFPlayIcon,
  SFXMarkIcon,
} from "@/components/icons/SFSymbols";

interface ArenaReplayTopBarProps {
  activeEvent?: ReplayEvent;
  onExitReplay: () => void;
}

export function ArenaReplayTopBar({
  activeEvent,
  onExitReplay,
}: ArenaReplayTopBarProps) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-2 sm:p-4 pt-safe">
      <header className="pointer-events-auto w-full max-w-2xl mx-auto rounded-full bg-[#090F1A]/92 border border-white/15 px-3 py-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-2 w-2 rounded-full bg-[#0A84FF] shrink-0" />
          <p className="text-[12px] xs:text-[13px] font-bold text-white truncate">
            3D Replay
          </p>
          {activeEvent && (
            <span className="text-[11px] font-semibold tabular-nums text-white/60">
              {activeEvent.timestampSec.toFixed(1)}s
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onExitReplay}
          className="min-h-[44px] inline-flex items-center justify-center rounded-full bg-white/12 hover:bg-white/20 px-3 text-[12px] font-bold text-white transition-colors cursor-pointer shrink-0"
        >
          Done
        </button>
      </header>
    </div>
  );
}

interface ArenaReplayDockProps {
  events: ReplayEvent[];
  currentStep: number;
  isAutoPlaying: boolean;
  playbackRate: 0.5 | 1 | 2;
  discipline?: SportDiscipline;
  onSelectStep: (stepIndex: number) => void;
  onToggleAutoPlay: () => void;
  onCycleRate: () => void;
}

/**
 * Docked bottom 3D replay controller rendered BELOW the 3D viewport.
 */
export function ArenaReplayDock({
  events,
  currentStep,
  isAutoPlaying,
  playbackRate,
  discipline = "racing",
  onSelectStep,
  onToggleAutoPlay,
  onCycleRate,
}: ArenaReplayDockProps) {
  const safeStep = Math.max(0, Math.min(events.length - 1, currentStep));
  const activeEvent = events[safeStep];
  const eventSpeed = activeEvent
    ? formatDisciplineSpeed(activeEvent.speedKmh, discipline)
    : null;
  const eventDelta = activeEvent
    ? formatDisciplineSpeed(Math.abs(activeEvent.deltaKmh), discipline)
    : null;

  return (
    <section
      aria-label="3D Replay Timeline Scrubber"
      className="shrink-0 w-full bg-[#090F1A] border-t border-white/14 px-3 sm:px-5 pt-2.5 pb-safe text-white space-y-2.5"
    >
      <div className="max-w-2xl mx-auto space-y-2">
        {activeEvent && (
          <div className="rounded-xl bg-white/6 border border-white/10 px-3 py-2 flex items-center justify-between gap-2">
            <div className="min-w-0 flex items-center gap-1.5 text-[12px] font-bold">
              {activeEvent.type === "answer" &&
                (activeEvent.isCorrect ? (
                  <SFCheckSealIcon className="w-4 h-4 text-[#30D158] shrink-0" />
                ) : (
                  <SFXMarkIcon className="w-4 h-4 text-[#FF453A] shrink-0" />
                ))}
              <span className="truncate">
                {activeEvent.type === "start" && "Grid Launch"}
                {activeEvent.type === "lane" &&
                  `Lane ${activeEvent.lane + 1}`}
                {activeEvent.type === "boost" &&
                  `Nitro Boost Pad (+${eventDelta?.value ?? activeEvent.deltaKmh} ${eventDelta?.unit ?? "km/h"})`}
                {activeEvent.type === "answer" &&
                  (activeEvent.isCorrect
                    ? `Correct (+${eventDelta?.value ?? activeEvent.deltaKmh} ${eventDelta?.unit ?? "km/h"})`
                    : `Missed (-${eventDelta?.value ?? Math.abs(activeEvent.deltaKmh)} ${eventDelta?.unit ?? "km/h"})`)}
                {activeEvent.type === "finish" && "Crossed Finish"}
              </span>
            </div>

            <span className="text-[12px] font-bold tabular-nums text-[#64D2FF] shrink-0">
              {eventSpeed?.full ?? `${Math.round(activeEvent.speedKmh)} km/h`} •{" "}
              {Math.round(activeEvent.distanceM)}m
            </span>
          </div>
        )}

        {/* Horizontally Scrollable Node Dots */}
        <div
          aria-label="Replay step nodes"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5"
        >
          {events.map((ev, idx) => {
            const active = idx === safeStep;
            const dotColor =
              ev.type === "answer"
                ? ev.isCorrect
                  ? "bg-[#30D158]"
                  : "bg-[#FF453A]"
                : ev.type === "boost"
                ? "bg-[#FFA365]"
                : ev.type === "finish"
                ? "bg-white"
                : "bg-[#0A84FF]";
            return (
              <button
                key={`step-${ev.stepIndex}-${idx}`}
                type="button"
                onClick={() => onSelectStep(idx)}
                aria-label={`Jump to step ${idx + 1}`}
                className={`h-6 min-w-[26px] rounded-full flex items-center justify-center border transition-all cursor-pointer shrink-0 ${
                  active
                    ? "bg-white/20 border-white scale-110"
                    : "bg-white/5 border-white/10 hover:bg-white/12"
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${dotColor}`} />
              </button>
            );
          })}
        </div>

        {/* Transport Controls */}
        <div className="flex items-center justify-between gap-2 pb-0.5">
          <span className="text-[11px] font-semibold tabular-nums text-white/60">
            {safeStep + 1}/{Math.max(1, events.length)}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelectStep(0)}
              disabled={safeStep === 0}
              aria-label="First step"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full bg-white/10 hover:bg-white/18 disabled:opacity-35 text-white cursor-pointer"
            >
              <SFBackwardEndIcon className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onSelectStep(Math.max(0, safeStep - 1))}
              disabled={safeStep === 0}
              aria-label="Previous step"
              className="min-h-[44px] min-w-[44px] px-3 inline-flex items-center justify-center rounded-full bg-white/10 hover:bg-white/18 disabled:opacity-35 text-white text-[12px] font-semibold cursor-pointer"
            >
              Prev
            </button>

            <button
              type="button"
              onClick={onToggleAutoPlay}
              aria-label={isAutoPlaying ? "Pause auto-step" : "Auto-step replay"}
              className="min-h-[44px] min-w-[44px] px-4 inline-flex items-center justify-center rounded-full bg-[#0A84FF] hover:bg-[#2E96FF] text-white cursor-pointer"
            >
              {isAutoPlaying ? (
                <SFPauseIcon className="w-4 h-4" />
              ) : (
                <SFPlayIcon className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                onSelectStep(Math.min(events.length - 1, safeStep + 1))
              }
              disabled={safeStep >= events.length - 1}
              aria-label="Next step"
              className="min-h-[44px] min-w-[44px] px-3 inline-flex items-center justify-center rounded-full bg-white/10 hover:bg-white/18 disabled:opacity-35 text-white text-[12px] font-semibold cursor-pointer"
            >
              Next
            </button>

            <button
              type="button"
              onClick={() => onSelectStep(Math.max(0, events.length - 1))}
              disabled={safeStep >= events.length - 1}
              aria-label="Last step"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full bg-white/10 hover:bg-white/18 disabled:opacity-35 text-white cursor-pointer"
            >
              <SFForwardEndIcon className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onCycleRate}
            aria-label="Cycle playback speed"
            className="min-h-[44px] min-w-[44px] rounded-full bg-white/10 hover:bg-white/18 border border-white/12 px-2.5 text-[11px] font-bold tabular-nums text-white cursor-pointer"
          >
            {playbackRate}×
          </button>
        </div>
      </div>
    </section>
  );
}
