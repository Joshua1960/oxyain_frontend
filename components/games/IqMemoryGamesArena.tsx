"use client";

import React from "react";
import dynamic from "next/dynamic";
import type { IqMemoryGamesArenaProps } from "./iq/iq-shared";

function ArenaFallback() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading game"
      className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] min-h-[320px] animate-pulse"
    />
  );
}

const NumberSeriesArena = dynamic(
  () => import("./iq/NumberSeriesMatrixArenas").then((m) => m.NumberSeriesArena),
  { ssr: false, loading: ArenaFallback },
);
const NumericalMatrixArena = dynamic(
  () => import("./iq/NumberSeriesMatrixArenas").then((m) => m.NumericalMatrixArena),
  { ssr: false, loading: ArenaFallback },
);
const NumberAnalogiesArena = dynamic(
  () => import("./iq/PatternAnalogiesArenas").then((m) => m.NumberAnalogiesArena),
  { ssr: false, loading: ArenaFallback },
);
const OddOneOutArena = dynamic(
  () => import("./iq/PatternAnalogiesArenas").then((m) => m.OddOneOutArena),
  { ssr: false, loading: ArenaFallback },
);
const BackwardSpanArena = dynamic(
  () => import("./iq/MemorySpanArenas").then((m) => m.BackwardSpanArena),
  { ssr: false, loading: ArenaFallback },
);
const LetterMemoryTaskArena = dynamic(
  () => import("./iq/MemorySpanArenas").then((m) => m.LetterMemoryTaskArena),
  { ssr: false, loading: ArenaFallback },
);

export function IqMemoryGamesArena({
  game,
  autoStart = false,
  onExit,
}: IqMemoryGamesArenaProps) {
  if (game.engineType === "number-series") {
    return <NumberSeriesArena game={game} autoStart={autoStart} onExit={onExit} />;
  }
  if (game.engineType === "numerical-matrix") {
    return <NumericalMatrixArena game={game} autoStart={autoStart} onExit={onExit} />;
  }
  if (game.engineType === "number-analogies") {
    return <NumberAnalogiesArena game={game} autoStart={autoStart} onExit={onExit} />;
  }
  if (game.engineType === "odd-one-out") {
    return <OddOneOutArena game={game} autoStart={autoStart} onExit={onExit} />;
  }
  if (game.engineType === "backward-span") {
    return <BackwardSpanArena game={game} autoStart={autoStart} onExit={onExit} />;
  }
  return <LetterMemoryTaskArena game={game} autoStart={autoStart} onExit={onExit} />;
}
