"use client";

import React from "react";
import {
  SPORT_CONFIGS,
  formatDisciplineSpeed,
  type MatchState,
} from "@/lib/game/rules";
import {
  SFArrowCounterClockwiseIcon,
  SFPlayIcon,
  SFSpeakerSlashIcon,
  SFSpeakerWaveIcon,
  SFSparklesIcon,
} from "@/components/icons/SFSymbols";

interface ArenaStatusSheetProps {
  match: MatchState;
  earnedXp: number;
  muted?: boolean;
  onToggleMute?: () => void;
  onResume: () => void;
  onWatchReplay: () => void;
  onPlayAgain: () => void;
  onQuitToLobby: () => void;
}

export function ArenaStatusSheet({
  match,
  earnedXp,
  muted = false,
  onToggleMute,
  onResume,
  onWatchReplay,
  onPlayAgain,
  onQuitToLobby,
}: ArenaStatusSheetProps) {
  if (match.status !== "paused" && match.status !== "finished") {
    return null;
  }

  const isFinished = match.status === "finished";
  const human = match.players.find((p) => p.isHuman) ?? match.players[0];
  const accuracy =
    human.answeredCount > 0
      ? Math.round((human.correctCount / human.answeredCount) * 100)
      : 100;

  const sortedStandings = [...match.players].sort((a, b) => a.rank - b.rank);
  const isWinner = human.rank === 1;
  const peakSpeedDisplay = formatDisciplineSpeed(
    human.peakSpeedKmh,
    match.discipline
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isFinished ? "Tournament Results" : "Match Paused"}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/68 backdrop-blur-md p-3 xs:p-4"
    >
      <div className="w-full max-w-lg max-h-[88dvh] overflow-y-auto no-scrollbar rounded-[28px] bg-[#000000] border border-white/16 p-5 sm:p-6 text-white">
        {/* Header */}
        <div className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-white/55">
            {SPORT_CONFIGS[match.discipline].title}
          </p>

          <h2 className="mt-1 font-display text-[22px] sm:text-[26px] font-extrabold tracking-tight text-white">
            {isFinished
              ? isWinner
                ? "1st Place Victory!"
                : `Finished #${human.rank}`
              : "Match Paused"}
          </h2>

          {isFinished && earnedXp > 0 && (
            <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#30D158]/18 border border-[#30D158]/40 px-3 py-1 text-[12px] font-bold text-[#5CE67E]">
              <SFSparklesIcon className="w-4 h-4" />
              <span>+{earnedXp} XP Earned</span>
            </div>
          )}
        </div>

        {/* 3-Card Telemetry Summary */}
        <div className="mt-5 grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-white/6 border border-white/10 p-3 text-center">
            <p className="text-[12px] font-semibold uppercase tracking-wide text-white/55">
              Peak Speed
            </p>
            <p className="mt-1 text-[17px] xs:text-[19px] font-extrabold tabular-nums text-white">
              {peakSpeedDisplay.value}
            </p>
            <p className="text-[12px] text-white/45">{peakSpeedDisplay.unit}</p>
          </div>

          <div className="rounded-2xl bg-white/6 border border-white/10 p-3 text-center">
            <p className="text-[12px] font-semibold uppercase tracking-wide text-white/55">
              Accuracy
            </p>
            <p className="mt-1 text-[17px] xs:text-[19px] font-extrabold tabular-nums text-white">
              {accuracy}%
            </p>
            <p className="text-[12px] text-white/45">
              {human.correctCount}/{human.answeredCount}
            </p>
          </div>

          <div className="rounded-2xl bg-white/6 border border-white/10 p-3 text-center">
            <p className="text-[12px] font-semibold uppercase tracking-wide text-white/55">
              Best Streak
            </p>
            <p className="mt-1 text-[17px] xs:text-[19px] font-extrabold tabular-nums text-white">
              {human.bestStreak}×
            </p>
            <p className="text-[12px] text-white/45">combo</p>
          </div>
        </div>

        {/* Standings List */}
        <div className="mt-4 rounded-2xl bg-white/5 border border-white/10 p-3 space-y-1.5">
          <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-white/50">
            Track Standings
          </p>
          <div className="max-h-44 overflow-y-auto space-y-1 pr-1">
            {sortedStandings.map((racer) => {
              const racerAcc =
                racer.answeredCount > 0
                  ? Math.round((racer.correctCount / racer.answeredCount) * 100)
                  : 100;
              return (
                <div
                  key={racer.id}
                  className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-[13px] ${
                    racer.isHuman
                      ? "bg-[#0A84FF]/20 border border-[#0A84FF]/45"
                      : "bg-white/4"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 text-[12px] font-bold tabular-nums text-white/65">
                      #{racer.rank}
                    </span>
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: racer.colorHex }}
                    />
                    <span className="font-semibold truncate text-white">
                      {racer.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0 text-[12px] tabular-nums text-white/75">
                    <span>{racerAcc}%</span>
                    <span className="font-semibold text-white">
                      {racer.finishTimeSec != null
                        ? `${racer.finishTimeSec.toFixed(1)}s`
                        : `${Math.round(racer.distanceM)}m`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* HIG Action Footer */}
        <div className="mt-5 flex flex-col gap-2.5">
          {!isFinished ? (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onResume}
                className="ios-touch w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0A84FF] hover:bg-[#2E96FF] text-white font-bold text-[15px] py-3 transition-colors cursor-pointer"
              >
                <SFPlayIcon className="w-4 h-4" />
                <span>Resume Match</span>
              </button>
              {onToggleMute && (
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-pressed={!muted}
                  className="ios-touch w-full inline-flex items-center justify-center gap-2 rounded-full bg-white/10 hover:bg-white/16 border border-white/14 text-white font-semibold text-[14px] py-2.5 transition-colors cursor-pointer"
                >
                  {muted ? (
                    <SFSpeakerSlashIcon className="w-4 h-4 text-white/75" />
                  ) : (
                    <SFSpeakerWaveIcon className="w-4 h-4 text-[#FFA365]" />
                  )}
                  <span>{muted ? "Sound Off" : "Sound On"}</span>
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onWatchReplay}
              className="ios-touch w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0A84FF] hover:bg-[#2E96FF] text-white font-bold text-[15px] py-3 transition-colors cursor-pointer"
            >
              <SFPlayIcon className="w-4 h-4" />
              <span>Watch 3D Replay</span>
            </button>
          )}

          <div className="grid grid-cols-1 xs:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onPlayAgain}
              className="ios-touch w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-white/10 hover:bg-white/16 border border-white/12 text-white font-semibold text-[14px] py-2.5 transition-colors cursor-pointer"
            >
              <SFArrowCounterClockwiseIcon className="w-4 h-4" />
              <span>Play Again</span>
            </button>

            <button
              type="button"
              onClick={onQuitToLobby}
              className="ios-touch w-full inline-flex items-center justify-center rounded-full bg-white/6 hover:bg-white/12 border border-white/10 text-white/85 font-semibold text-[14px] py-2.5 transition-colors cursor-pointer"
            >
              Exit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

