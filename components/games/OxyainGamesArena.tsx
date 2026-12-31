"use client";

import React from "react";
import dynamic from "next/dynamic";
import type { OxyainGamesArenaProps } from "./oxyain/oxyain-shared";

function ArenaFallback() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading game"
      className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] min-h-[320px] animate-pulse"
    />
  );
}

const ChimpTestEngine = dynamic(
  () => import("./oxyain/SpeedFocusArenas").then((m) => m.ChimpTestEngine),
  { ssr: false, loading: ArenaFallback },
);
const ReactionSpeedEngine = dynamic(
  () => import("./oxyain/SpeedFocusArenas").then((m) => m.ReactionSpeedEngine),
  { ssr: false, loading: ArenaFallback },
);
const StroopFocusEngine = dynamic(
  () => import("./oxyain/SpeedFocusArenas").then((m) => m.StroopFocusEngine),
  { ssr: false, loading: ArenaFallback },
);
const VerbalAnalogiesEngine = dynamic(
  () => import("./oxyain/SubjectAptitudeArenas").then((m) => m.VerbalAnalogiesEngine),
  { ssr: false, loading: ArenaFallback },
);
const MechanicalAptitudeEngine = dynamic(
  () => import("./oxyain/SubjectAptitudeArenas").then((m) => m.MechanicalAptitudeEngine),
  { ssr: false, loading: ArenaFallback },
);

export function OxyainGamesArena({ game, autoStart = false, onExit }: OxyainGamesArenaProps) {
  switch (game.engineType) {
    case "chimp-test":
      return <ChimpTestEngine game={game} autoStart={autoStart} onExit={onExit} />;
    case "reaction-speed":
      return <ReactionSpeedEngine game={game} autoStart={autoStart} onExit={onExit} />;
    case "stroop-focus":
      return <StroopFocusEngine game={game} autoStart={autoStart} onExit={onExit} />;
    case "verbal-analogies":
      return <VerbalAnalogiesEngine game={game} autoStart={autoStart} onExit={onExit} />;
    case "mechanical-aptitude":
      return <MechanicalAptitudeEngine game={game} autoStart={autoStart} onExit={onExit} />;
    default:
      return null;
  }
}
