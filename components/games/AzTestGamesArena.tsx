"use client";

import React from "react";
import dynamic from "next/dynamic";
import type { AzTestGamesArenaProps } from "./aztest/az-shared";

function ArenaFallback() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading game"
      className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] min-h-[320px] animate-pulse"
    />
  );
}

const MentalRotationEngine = dynamic(
  () => import("./aztest/SpatialVisualArenas").then((m) => m.MentalRotationEngine),
  { ssr: false, loading: ArenaFallback },
);
const AbstractMatricesEngine = dynamic(
  () => import("./aztest/SpatialVisualArenas").then((m) => m.AbstractMatricesEngine),
  { ssr: false, loading: ArenaFallback },
);
const CubeFoldingEngine = dynamic(
  () => import("./aztest/SpatialVisualArenas").then((m) => m.CubeFoldingEngine),
  { ssr: false, loading: ArenaFallback },
);
const PaperFoldingEngine = dynamic(
  () => import("./aztest/SpatialVisualArenas").then((m) => m.PaperFoldingEngine),
  { ssr: false, loading: ArenaFallback },
);
const ChimpTestEngine = dynamic(
  () => import("./aztest/SpeedFocusArenas").then((m) => m.ChimpTestEngine),
  { ssr: false, loading: ArenaFallback },
);
const ReactionSpeedEngine = dynamic(
  () => import("./aztest/SpeedFocusArenas").then((m) => m.ReactionSpeedEngine),
  { ssr: false, loading: ArenaFallback },
);
const StroopFocusEngine = dynamic(
  () => import("./aztest/SpeedFocusArenas").then((m) => m.StroopFocusEngine),
  { ssr: false, loading: ArenaFallback },
);
const VerbalAnalogiesEngine = dynamic(
  () => import("./aztest/SubjectAptitudeArenas").then((m) => m.VerbalAnalogiesEngine),
  { ssr: false, loading: ArenaFallback },
);
const MechanicalAptitudeEngine = dynamic(
  () => import("./aztest/SubjectAptitudeArenas").then((m) => m.MechanicalAptitudeEngine),
  { ssr: false, loading: ArenaFallback },
);
const CalcudokuEngine = dynamic(
  () => import("./aztest/GridDecisionArenas").then((m) => m.CalcudokuEngine),
  { ssr: false, loading: ArenaFallback },
);
const BalloonRiskEngine = dynamic(
  () => import("./aztest/GridDecisionArenas").then((m) => m.BalloonRiskEngine),
  { ssr: false, loading: ArenaFallback },
);
const SkyscrapersEngine = dynamic(
  () => import("./aztest/GridDecisionArenas").then((m) => m.SkyscrapersEngine),
  { ssr: false, loading: ArenaFallback },
);
const PeekDecisionEngine = dynamic(
  () => import("./aztest/GridDecisionArenas").then((m) => m.PeekDecisionEngine),
  { ssr: false, loading: ArenaFallback },
);

export function AzTestGamesArena({ game, autoStart = false, onExit }: AzTestGamesArenaProps) {
  switch (game.engineType) {
    case "mental-rotation":
      return <MentalRotationEngine game={game} autoStart={autoStart} onExit={onExit} />;
    case "abstract-matrices":
      return <AbstractMatricesEngine game={game} autoStart={autoStart} onExit={onExit} />;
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
    case "cube-folding":
      return <CubeFoldingEngine game={game} autoStart={autoStart} onExit={onExit} />;
    case "calcudoku-grid":
      return <CalcudokuEngine game={game} autoStart={autoStart} onExit={onExit} />;
    case "balloon-risk":
      return <BalloonRiskEngine game={game} autoStart={autoStart} onExit={onExit} />;
    case "skyscrapers":
      return <SkyscrapersEngine game={game} autoStart={autoStart} onExit={onExit} />;
    case "peek-decision":
      return <PeekDecisionEngine game={game} autoStart={autoStart} onExit={onExit} />;
    case "paper-folding":
      return <PaperFoldingEngine game={game} autoStart={autoStart} onExit={onExit} />;
    default:
      return null;
  }
}
