"use client";

import React from "react";
import { type OxyainGame } from "@/lib/oxyain-data";
import {
  SFArrowCounterClockwiseIcon,
  SFCheckSealIcon,
  SFFlameIcon,
  SFTrophyIcon,
} from "@/components/icons/SFSymbols";

export interface AzTestGamesArenaProps {
  game: OxyainGame;
  autoStart?: boolean;
  onExit?: () => void;
}

export type RunPhase = "ready" | "playing" | "finished";
export type Cell = [number, number];

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function FinishPanel({
  title,
  score,
  secondaryLabel,
  secondaryValue,
  earnedXp,
  onRestart,
  onExit,
}: {
  title: string;
  score: number;
  secondaryLabel: string;
  secondaryValue: string;
  earnedXp: number;
  onRestart: () => void;
  onExit?: () => void;
}) {
  return (
    <div className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--ios-green)]/20 text-[var(--ios-green)]">
        <SFCheckSealIcon className="w-8 h-8" />
      </div>
      <div className="space-y-1">
        <h3 className="font-display text-[1.5rem] font-bold tracking-tight text-[var(--ios-label)]">
          {title}
        </h3>
        <p className="text-[0.875rem] text-[var(--ios-label-secondary)]">
          XP saved to your Oxyain profile.
        </p>
      </div>
      <div className="grid grid-cols-3 gap-2.5 max-w-md mx-auto">
        <div className="rounded-2xl bg-[var(--ios-elevated-secondary)] p-3">
          <p className="text-[0.75rem] font-medium text-[var(--ios-label-tertiary)]">
            Score
          </p>
          <p className="text-[1.125rem] sm:text-[1.25rem] font-bold text-[var(--ios-label)] tabular-nums">
            {score}
          </p>
        </div>
        <div className="rounded-2xl bg-[var(--ios-elevated-secondary)] p-3">
          <p className="text-[0.75rem] font-medium text-[var(--ios-label-tertiary)]">
            {secondaryLabel}
          </p>
          <p className="text-[1.125rem] sm:text-[1.25rem] font-bold text-[var(--ios-accent)] tabular-nums">
            {secondaryValue}
          </p>
        </div>
        <div className="rounded-2xl bg-[var(--ios-elevated-secondary)] p-3">
          <p className="text-[0.75rem] font-medium text-[var(--ios-label-tertiary)]">
            XP
          </p>
          <p className="text-[1.125rem] sm:text-[1.25rem] font-bold text-[var(--ios-green)] tabular-nums">
            +{earnedXp}
          </p>
        </div>
      </div>
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <button
          type="button"
          onClick={onRestart}
          className="oxyain-btn-primary ios-touch w-full sm:w-auto px-7 text-[0.9375rem] cursor-pointer"
        >
          <SFArrowCounterClockwiseIcon className="w-4 h-4" />
          <span>Play Again</span>
        </button>
        {onExit && (
          <button
            type="button"
            onClick={onExit}
            className="oxyain-btn-secondary ios-touch w-full sm:w-auto px-7 text-[0.9375rem] cursor-pointer"
          >
            Back to Games
          </button>
        )}
      </div>
    </div>
  );
}

export function HudBar({
  leftLabel,
  score,
  streak,
  rightExtra,
}: {
  leftLabel: string;
  score: number;
  streak?: number;
  rightExtra?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--ios-separator)]">
      <span className="text-[0.8125rem] font-semibold text-[var(--ios-label-secondary)] tabular-nums">
        {leftLabel}
      </span>
      <div className="flex items-center gap-2">
        {rightExtra}
        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ios-elevated-secondary)] px-3 py-1 text-[0.8125rem] font-bold text-[var(--ios-label)] tabular-nums">
          <SFTrophyIcon className="w-3.5 h-3.5 text-[var(--ios-accent)]" />
          {score}
        </span>
        {streak !== undefined && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ios-elevated-secondary)] px-3 py-1 text-[0.8125rem] font-bold text-[var(--ios-label)] tabular-nums">
            <SFFlameIcon className="w-3.5 h-3.5 text-[var(--ios-accent)]" />
            {streak}×
          </span>
        )}
      </div>
    </div>
  );
}

