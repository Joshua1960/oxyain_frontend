"use client";

import React from "react";
import { type OxyainGame } from "@/lib/oxyain-data";
import {
  SFArrowCounterClockwiseIcon,
  SFTrophyIcon,
} from "@/components/icons/SFSymbols";

export interface IqMemoryGamesArenaProps {
  game: OxyainGame;
  autoStart?: boolean;
  onExit?: () => void;
}

export type RunPhase = "ready" | "playing" | "finished";

export const TOTAL_PUZZLE_ROUNDS = 8;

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

export function makeNumericOptions(answer: number, spread = 6): number[] {
  const set = new Set<number>([answer]);
  while (set.size < 4) {
    const delta = randInt(1, spread) * (Math.random() < 0.5 ? -1 : 1);
    const candidate = answer + delta;
    if (candidate !== answer) set.add(candidate);
  }
  return shuffle(Array.from(set));
}

export function FinishCard({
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
    <div className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
      <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--ios-accent-tint)] text-[var(--ios-accent)]">
        <SFTrophyIcon className="w-7 h-7" />
      </span>
      <div>
        <h2 className="font-display text-[1.5rem] sm:text-[1.75rem] font-bold tracking-tight text-[var(--ios-label)]">
          {title}
        </h2>
        <p className="mt-1 text-[0.9375rem] text-[var(--ios-label-secondary)]">
          +{earnedXp} XP added to your profile.
        </p>
      </div>
      <div className="mx-auto max-w-sm grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-[var(--ios-elevated-secondary)] p-3.5">
          <p className="text-[0.75rem] font-medium text-[var(--ios-label-tertiary)]">
            Score
          </p>
          <p className="mt-0.5 text-[1.5rem] font-bold tabular-nums text-[var(--ios-label)]">
            {score}
          </p>
        </div>
        <div className="rounded-2xl bg-[var(--ios-elevated-secondary)] p-3.5">
          <p className="text-[0.75rem] font-medium text-[var(--ios-label-tertiary)]">
            {secondaryLabel}
          </p>
          <p className="mt-0.5 text-[1.5rem] font-bold tabular-nums text-[var(--ios-accent)]">
            {secondaryValue}
          </p>
        </div>
      </div>
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <button
          type="button"
          onClick={onRestart}
          className="oxyain-btn-play ios-touch w-full sm:w-auto text-[0.9375rem] px-7 min-h-[48px] cursor-pointer"
        >
          <SFArrowCounterClockwiseIcon className="w-4 h-4" />
          <span>Play Again</span>
        </button>
        {onExit && (
          <button
            type="button"
            onClick={onExit}
            className="oxyain-btn-secondary ios-touch w-full sm:w-auto text-[0.9375rem] px-7 min-h-[48px] cursor-pointer"
          >
            Back to Games
          </button>
        )}
      </div>
    </div>
  );
}
