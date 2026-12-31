"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { scaleGameXp, type OxyainGame } from "@/lib/oxyain-data";
import { rememberSignature } from "@/lib/game/random-deck";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { soundFX } from "@/lib/game/sound";
import { useGamePaused } from "@/components/games/GamePauseContext";
import {
  SFArrowCounterClockwiseIcon,
  SFCheckSealIcon,
  SFFlameIcon,
  SFPlayIcon,
  SFTrophyIcon,
  SFXMarkIcon,
} from "@/components/icons/SFSymbols";
import {
  makeNumericOptions,
  randInt,
  type RunPhase,
} from "./iq-shared";

// ============================================================
// 1. NUMBER SERIES GENERATOR (Easy / Intermediate / Hard)
// ============================================================
type SeriesDifficulty = "easy" | "intermediate" | "hard";

const SERIES_DIFFICULTY_META: Record<
  SeriesDifficulty,
  { label: string; timeSec: number; multiplier: number; desc: string }
> = {
  easy: {
    label: "Easy",
    timeSec: 15,
    multiplier: 1,
    desc: "Steady addition, subtraction, and simple doubling.",
  },
  intermediate: {
    label: "Intermediate",
    timeSec: 12,
    multiplier: 1.5,
    desc: "Geometric, alternating, growing steps, and Fibonacci.",
  },
  hard: {
    label: "Hard",
    timeSec: 10,
    multiplier: 2,
    desc: "Squares, multiply-and-add, quadratic steps, and alternating ops.",
  },
};

interface SeriesPuzzle {
  terms: number[];
  answer: number;
  options: number[];
  rule: string;
  family: number;
}

function generateSeriesPuzzle(
  difficulty: SeriesDifficulty,
  seenSignatures?: Set<string>,
  lastFamily?: number,
): SeriesPuzzle {
  let puzzle: SeriesPuzzle | null = null;
  let signature = "";

  for (let attempt = 0; attempt < 28; attempt += 1) {
    let family = randInt(0, 3);
    if (lastFamily !== undefined && family === lastFamily) {
      family = (family + randInt(1, 3)) % 4;
    }
    if (difficulty === "easy") {
      if (family === 0) {
        const start = randInt(1, 25);
        const step = randInt(2, 9);
        const terms = Array.from({ length: 5 }, (_, i) => start + step * i);
        const answer = start + step * 5;
        puzzle = {
          family,
          terms,
          answer,
          options: makeNumericOptions(answer, Math.max(4, step + 2)),
          rule: `Add +${step} each step.`,
        };
      } else if (family === 1) {
        const step = randInt(2, 8);
        const start = step * 6 + randInt(2, 20);
        const terms = Array.from({ length: 5 }, (_, i) => start - step * i);
        const answer = start - step * 5;
        puzzle = {
          family,
          terms,
          answer,
          options: makeNumericOptions(answer, Math.max(4, step + 2)),
          rule: `Subtract −${step} each step.`,
        };
      } else if (family === 2) {
        const start = randInt(1, 6);
        const terms = Array.from({ length: 5 }, (_, i) => start * 2 ** i);
        const answer = start * 2 ** 5;
        puzzle = {
          family,
          terms,
          answer,
          options: makeNumericOptions(answer, Math.max(6, Math.round(answer * 0.2))),
          rule: "Double (×2) each step.",
        };
      } else {
        const start = randInt(1, 10) * 2;
        const step = randInt(1, 3) * 2;
        const terms = Array.from({ length: 5 }, (_, i) => start + step * i);
        const answer = start + step * 5;
        puzzle = {
          family,
          terms,
          answer,
          options: makeNumericOptions(answer, Math.max(4, step + 2)),
          rule: `Skip count by +${step}.`,
        };
      }
    } else if (difficulty === "intermediate") {
      if (family === 0) {
        const start = randInt(1, 5);
        const ratio = randInt(2, 3);
        const terms = Array.from({ length: 5 }, (_, i) => start * ratio ** i);
        const answer = start * ratio ** 5;
        puzzle = {
          family,
          terms,
          answer,
          options: makeNumericOptions(answer, Math.max(8, Math.round(answer * 0.18))),
          rule: `Geometric rule: multiply by ×${ratio} each step.`,
        };
      } else if (family === 1) {
        const start = randInt(12, 30);
        const up = randInt(4, 11);
        const down = randInt(2, up - 1);
        const terms = [start];
        for (let i = 0; i < 4; i += 1) {
          terms.push(terms[i] + (i % 2 === 0 ? up : -down));
        }
        const answer = terms[4] + up;
        puzzle = {
          family,
          terms,
          answer,
          options: makeNumericOptions(answer, Math.max(5, up)),
          rule: `Alternating rule: +${up}, then −${down}.`,
        };
      } else if (family === 2) {
        const start = randInt(2, 16);
        const firstStep = randInt(1, 5);
        const terms = [start];
        for (let i = 0; i < 4; i += 1) {
          terms.push(terms[i] + firstStep + i);
        }
        const nextStep = firstStep + 4;
        const answer = terms[4] + nextStep;
        puzzle = {
          family,
          terms,
          answer,
          options: makeNumericOptions(answer, Math.max(5, nextStep)),
          rule: `Growing step: +${firstStep}, +${firstStep + 1}, +${firstStep + 2}, +${firstStep + 3}, +${nextStep}.`,
        };
      } else {
        const a = randInt(1, 6);
        const b = randInt(2, 7);
        const terms = [a, b];
        for (let i = 2; i < 5; i += 1) {
          terms.push(terms[i - 1] + terms[i - 2]);
        }
        const answer = terms[4] + terms[3];
        puzzle = {
          family,
          terms,
          answer,
          options: makeNumericOptions(answer, Math.max(5, Math.round(answer * 0.18))),
          rule: "Fibonacci rule: each term is the sum of the previous two.",
        };
      }
    } else {
      if (family === 0) {
        const offset = randInt(-3, 9);
        const startN = randInt(1, 4);
        const terms = Array.from({ length: 5 }, (_, i) => (startN + i) ** 2 + offset);
        const answer = (startN + 5) ** 2 + offset;
        puzzle = {
          family,
          terms,
          answer,
          options: makeNumericOptions(answer, Math.max(7, Math.round(answer * 0.15))),
          rule: `Quadratic rule: n² ${offset >= 0 ? `+ ${offset}` : `− ${Math.abs(offset)}`}.`,
        };
      } else if (family === 1) {
        const mult = randInt(2, 3);
        const add = randInt(1, 5);
        const start = randInt(1, 4);
        const terms = [start];
        for (let i = 0; i < 4; i += 1) {
          terms.push(terms[i] * mult + add);
        }
        const answer = terms[4] * mult + add;
        puzzle = {
          family,
          terms,
          answer,
          options: makeNumericOptions(answer, Math.max(8, Math.round(answer * 0.12))),
          rule: `Rule: multiply by ${mult}, then add ${add}.`,
        };
      } else if (family === 2) {
        const start = randInt(2, 12);
        const d = randInt(2, 4);
        const terms = [start];
        for (let i = 0; i < 4; i += 1) {
          terms.push(terms[i] + d * (i + 1));
        }
        const answer = terms[4] + d * 5;
        puzzle = {
          family,
          terms,
          answer,
          options: makeNumericOptions(answer, Math.max(6, d * 3)),
          rule: `Second-order step: add +${d}, +${d * 2}, +${d * 3}, +${d * 4}, +${d * 5}.`,
        };
      } else {
        const start = randInt(2, 5);
        const add = randInt(3, 9);
        const terms = [start];
        for (let i = 0; i < 4; i += 1) {
          terms.push(i % 2 === 0 ? terms[i] * 2 : terms[i] + add);
        }
        const answer = terms[4] * 2;
        puzzle = {
          family,
          terms,
          answer,
          options: makeNumericOptions(answer, Math.max(8, Math.round(answer * 0.15))),
          rule: `Alternating ops: ×2, then +${add}.`,
        };
      }
    }

    signature = `${difficulty}:${puzzle.terms.join(",")}`;
    if (
      (!seenSignatures || !seenSignatures.has(signature)) &&
      rememberSignature("number-series", signature, 260)
    ) {
      break;
    }
  }

  const finalPuzzle = puzzle!;
  if (seenSignatures) {
    if (seenSignatures.size > 150) seenSignatures.clear();
    seenSignatures.add(signature);
  }
  return finalPuzzle;
}

// ============================================================
// 2. NUMERICAL MATRIX GENERATOR (3x3 — Easy / Intermediate / Hard)
// ============================================================
type MatrixDifficulty = "easy" | "intermediate" | "hard";

const MATRIX_DIFFICULTY_META: Record<
  MatrixDifficulty,
  { label: string; timeSec: number; multiplier: number; desc: string }
> = {
  easy: {
    label: "Easy",
    timeSec: 20,
    multiplier: 1,
    desc: "Row sums and steady row or column addition steps.",
  },
  intermediate: {
    label: "Intermediate",
    timeSec: 15,
    multiplier: 1.5,
    desc: "Row products, column sums, differences, and 2× weights.",
  },
  hard: {
    label: "Hard",
    timeSec: 12,
    multiplier: 2,
    desc: "Products with offsets, squares, and multi-step row/col rules.",
  },
};

interface MatrixPuzzle {
  grid: Array<number | null>;
  answer: number;
  options: number[];
  rule: string;
  family: number;
}

function generateMatrixPuzzle(
  difficulty: MatrixDifficulty,
  seenSignatures?: Set<string>,
  lastFamily?: number,
): MatrixPuzzle {
  let puzzle: MatrixPuzzle | null = null;
  let signature = "";

  for (let attempt = 0; attempt < 28; attempt += 1) {
    const rows: number[][] = [];
    let rule = "";
    const maxFamily = difficulty === "easy" ? 2 : 3;
    let family = randInt(0, maxFamily);
    if (lastFamily !== undefined && family === lastFamily) {
      family = (family + 1) % (maxFamily + 1);
    }

    if (difficulty === "easy") {
      if (family === 0) {
        for (let r = 0; r < 3; r += 1) {
          const a = randInt(2, 15);
          const b = randInt(2, 14);
          rows.push([a, b, a + b]);
        }
        rule = "Row sum rule: Column 1 + Column 2 = Column 3.";
      } else if (family === 1) {
        const colStep = randInt(2, 8);
        const starts = [randInt(2, 12), randInt(4, 15), randInt(6, 18)];
        for (let r = 0; r < 3; r += 1) {
          rows.push(starts.map((s) => s + r * colStep));
        }
        rule = `Column rule: add +${colStep} moving down each column.`;
      } else {
        const rowStep = randInt(2, 9);
        for (let r = 0; r < 3; r += 1) {
          const s = randInt(2, 16);
          rows.push([s, s + rowStep, s + rowStep * 2]);
        }
        rule = `Row step rule: add +${rowStep} moving across each row.`;
      }
    } else if (difficulty === "intermediate") {
      if (family === 0) {
        for (let r = 0; r < 3; r += 1) {
          const a = randInt(2, 9);
          const b = randInt(2, 9);
          rows.push([a, b, a * b]);
        }
        rule = "Row product rule: Column 1 × Column 2 = Column 3.";
      } else if (family === 1) {
        const r1 = [randInt(3, 14), randInt(3, 14), randInt(3, 14)];
        const r2 = [randInt(2, 12), randInt(2, 12), randInt(2, 12)];
        rows.push(r1, r2, [r1[0] + r2[0], r1[1] + r2[1], r1[2] + r2[2]]);
        rule = "Column sum rule: Row 1 + Row 2 = Row 3.";
      } else if (family === 2) {
        for (let r = 0; r < 3; r += 1) {
          const a = randInt(2, 10);
          const b = randInt(1, 9);
          rows.push([a, b, a * 2 + b]);
        }
        rule = "Weighted row rule: (2 × Column 1) + Column 2 = Column 3.";
      } else {
        for (let r = 0; r < 3; r += 1) {
          const b = randInt(2, 12);
          const c = randInt(2, 16);
          rows.push([b + c, b, c]);
        }
        rule = "Row difference rule: Column 1 − Column 2 = Column 3.";
      }
    } else {
      if (family === 0) {
        const offset = randInt(1, 6);
        for (let r = 0; r < 3; r += 1) {
          const a = randInt(2, 8);
          const b = randInt(2, 8);
          rows.push([a, b, a * b + offset]);
        }
        rule = `Product + offset: (Column 1 × Column 2) + ${offset} = Column 3.`;
      } else if (family === 1) {
        for (let r = 0; r < 3; r += 1) {
          const a = randInt(2, 7);
          const b = randInt(1, 9);
          rows.push([a, b, a * a + b]);
        }
        rule = "Quadratic row rule: (Column 1)² + Column 2 = Column 3.";
      } else if (family === 2) {
        const offset = randInt(1, 5);
        const r1 = [randInt(2, 7), randInt(2, 7), randInt(2, 7)];
        const r2 = [randInt(2, 6), randInt(2, 6), randInt(2, 6)];
        rows.push(r1, r2, [
          r1[0] * r2[0] + offset,
          r1[1] * r2[1] + offset,
          r1[2] * r2[2] + offset,
        ]);
        rule = `Column rule: (Row 1 × Row 2) + ${offset} = Row 3.`;
      } else {
        for (let r = 0; r < 3; r += 1) {
          const a = randInt(3, 9);
          const b = randInt(1, 6);
          rows.push([a, b, a * 3 - b]);
        }
        rule = "Weighted rule: (3 × Column 1) − Column 2 = Column 3.";
      }
    }

    const flat = rows.flat();
    const answer = flat[8];
    const grid: Array<number | null> = flat.map((v, idx) => (idx === 8 ? null : v));

    puzzle = {
      family,
      grid,
      answer,
      options: makeNumericOptions(answer, Math.max(5, Math.round(answer * 0.22))),
      rule,
    };
    signature = `${difficulty}:${flat.join(",")}`;
    if (
      (!seenSignatures || !seenSignatures.has(signature)) &&
      rememberSignature("numerical-matrix", signature, 260)
    ) {
      break;
    }
  }

  const finalPuzzle = puzzle!;
  if (seenSignatures) {
    if (seenSignatures.size > 150) seenSignatures.clear();
    seenSignatures.add(signature);
  }
  return finalPuzzle;
}


export function NumberSeriesArena({
  game,
  autoStart = false,
  onExit,
}: {
  game: OxyainGame;
  autoStart?: boolean;
  onExit?: () => void;
}) {
  const { recordGameSession } = useOxyain();
  const paused = useGamePaused();
  const seenRef = useRef<Set<string>>(new Set());

  const [difficulty, setDifficulty] = useState<SeriesDifficulty>("easy");
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [puzzle, setPuzzle] = useState<SeriesPuzzle>(() =>
    generateSeriesPuzzle("easy")
  );
  const [selected, setSelected] = useState<number | null>(null);
  const [gameOverReason, setGameOverReason] = useState<
    "mistake" | "timeout" | null
  >(null);
  const [timeLeftMs, setTimeLeftMs] = useState(
    SERIES_DIFFICULTY_META.easy.timeSec * 1000
  );
  const [earnedXp, setEarnedXp] = useState(0);

  const nextTimerRef = useRef<number | null>(null);
  const timeLeftMsRef = useRef(SERIES_DIFFICULTY_META.easy.timeSec * 1000);
  useEffect(() => {
    timeLeftMsRef.current = timeLeftMs;
  }, [timeLeftMs]);
  const meta = SERIES_DIFFICULTY_META[difficulty];
  const totalTimeMs = meta.timeSec * 1000;

  useEffect(() => {
    return () => {
      if (nextTimerRef.current !== null) window.clearTimeout(nextTimerRef.current);
    };
  }, []);

  const triggerGameOver = useCallback(
    (
      reason: "mistake" | "timeout",
      finalScore: number,
      finalCorrect: number,
      finalBestStreak: number,
    ) => {
      setGameOverReason(reason);
      const xp = scaleGameXp(
        finalCorrect > 0
          ? Math.max(
              30,
              Math.round(game.xpReward * 0.35 + finalCorrect * 14 * meta.multiplier),
            )
          : 10,
      );
      setEarnedXp(xp);
      setPhase("finished");
      void recordGameSession({
        slug: game.slug,
        mode: "drill",
        score: finalScore,
        accuracy:
          finalCorrect + 1 > 0
            ? Math.round((finalCorrect / (finalCorrect + 1)) * 100)
            : 0,
        bestStreak: finalBestStreak,
        xpEarned: xp,
      });
    },
    [game.slug, game.xpReward, meta.multiplier, recordGameSession],
  );

  const start = useCallback(
    (targetDifficulty: SeriesDifficulty = difficulty) => {
      if (nextTimerRef.current !== null) window.clearTimeout(nextTimerRef.current);
      setDifficulty(targetDifficulty);
      setRound(0);
      setScore(0);
      setStreak(0);
      setBestStreak(0);
      setCorrectCount(0);
      setSelected(null);
      setGameOverReason(null);
      setTimeLeftMs(SERIES_DIFFICULTY_META[targetDifficulty].timeSec * 1000);
      timeLeftMsRef.current = SERIES_DIFFICULTY_META[targetDifficulty].timeSec * 1000;
      setPuzzle(generateSeriesPuzzle(targetDifficulty, seenRef.current, puzzle.family));
      setPhase("playing");
    },
    [difficulty, puzzle.family],
  );

  // Per-question countdown timer (pauses cleanly & resumes from remaining ms)
  useEffect(() => {
    if (paused || phase !== "playing" || selected !== null || gameOverReason !== null) {
      return;
    }

    const startMs = performance.now();
    const deadlineMs = startMs + Math.max(0, timeLeftMsRef.current);
    const intervalId = window.setInterval(() => {
      const remaining = Math.max(0, deadlineMs - performance.now());
      timeLeftMsRef.current = remaining;
      setTimeLeftMs(remaining);
      if (remaining <= 0) {
        window.clearInterval(intervalId);
        soundFX.playWrongStumble();
        setStreak(0);
        setGameOverReason("timeout");
        nextTimerRef.current = window.setTimeout(() => {
          triggerGameOver("timeout", score, correctCount, bestStreak);
        }, 1200);
      }
    }, 100);

    return () => window.clearInterval(intervalId);
  }, [bestStreak, correctCount, gameOverReason, paused, phase, round, score, selected, totalTimeMs, triggerGameOver]);

  const answer = useCallback((choice: number) => {
    if (paused || selected !== null || gameOverReason !== null) return;
    setSelected(choice);
    const isCorrect = choice === puzzle.answer;

    if (isCorrect) {
      const nextStreak = streak + 1;
      const speedBonus = Math.round((timeLeftMs / totalTimeMs) * 40);
      const pts = Math.round((100 + streak * 25 + speedBonus) * meta.multiplier);
      const nextScore = score + pts;
      const nextBest = Math.max(bestStreak, nextStreak);
      const nextCorrect = correctCount + 1;

      soundFX.playCorrectBoost(nextStreak);
      setScore(nextScore);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setCorrectCount(nextCorrect);

      nextTimerRef.current = window.setTimeout(() => {
        setRound((r) => r + 1);
        setSelected(null);
        timeLeftMsRef.current = totalTimeMs;
        setTimeLeftMs(totalTimeMs);
        setPuzzle(generateSeriesPuzzle(difficulty, seenRef.current, puzzle.family));
      }, 900);
    } else {
      soundFX.playWrongStumble();
      setStreak(0);
      setGameOverReason("mistake");
      nextTimerRef.current = window.setTimeout(() => {
        triggerGameOver("mistake", score, correctCount, bestStreak);
      }, 1200);
    }
  }, [bestStreak, correctCount, difficulty, gameOverReason, meta.multiplier, paused, puzzle.answer, puzzle.family, score, selected, streak, timeLeftMs, totalTimeMs, triggerGameOver]);

  useEffect(() => {
    if (paused) return;
    const onKey = (e: KeyboardEvent) => {
      if (phase === "playing" && selected === null && gameOverReason === null) {
        const idx = ["1", "2", "3", "4"].indexOf(e.key);
        if (idx !== -1 && puzzle.options[idx] !== undefined) {
          e.preventDefault();
          answer(puzzle.options[idx]);
        }
      } else if ((phase === "ready" || phase === "finished") && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        start(difficulty);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answer, difficulty, gameOverReason, paused, phase, puzzle.options, selected, start]);

  const DifficultyPicker = (
    <div
      role="radiogroup"
      aria-label="Select difficulty"
      className="inline-flex w-full max-w-sm rounded-xl bg-[var(--ios-elevated-secondary)] p-1 border border-[var(--ios-glass-border)]"
    >
      {(["easy", "intermediate", "hard"] as SeriesDifficulty[]).map((lvl) => {
        const active = difficulty === lvl;
        return (
          <button
            key={lvl}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => {
              if (phase === "playing") {
                start(lvl);
              } else {
                setDifficulty(lvl);
                setTimeLeftMs(SERIES_DIFFICULTY_META[lvl].timeSec * 1000);
              }
            }}
            className={`flex-1 min-h-[44px] rounded-lg px-2 text-[0.8125rem] font-semibold transition-all cursor-pointer ${
              active
                ? "bg-[#FF9F0A] text-[#0B0D12]"
                : "text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
            }`}
          >
            {SERIES_DIFFICULTY_META[lvl].label}
          </button>
        );
      })}
    </div>
  );

  if (phase === "ready") {
    return (
      <div className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
        <div className="mx-auto flex items-center justify-center gap-2 font-mono text-[1.25rem] font-bold">
          {["2", "6", "18", "54", "?"].map((n, i) => (
            <span
              key={i}
              className={`h-11 w-11 inline-flex items-center justify-center rounded-xl ${
                n === "?"
                  ? "bg-[var(--ios-accent)] text-white"
                  : "bg-[var(--ios-elevated-secondary)] text-[var(--ios-label)]"
              }`}
            >
              {n}
            </span>
          ))}
        </div>
        <div>
          <h2 className="font-display text-[1.375rem] font-bold text-[var(--ios-label)]">
            {game.title}
          </h2>
          <p className="mt-1 text-[0.9375rem] text-[var(--ios-label-secondary)] max-w-md mx-auto">
            {meta.desc} One mistake or timeout ends the game.
          </p>
        </div>

        <div className="flex flex-col items-center gap-2">
          {DifficultyPicker}
          <span className="text-[0.75rem] font-semibold text-[var(--ios-label-tertiary)] tabular-nums">
            {meta.timeSec}s per question • {meta.multiplier}× score multiplier
          </span>
        </div>

        <button
          type="button"
          onClick={() => start(difficulty)}
          className="oxyain-btn-play ios-touch text-[0.9375rem] px-8 min-h-[48px] cursor-pointer"
        >
          <SFPlayIcon className="w-4 h-4" />
          <span>Start {meta.label}</span>
        </button>
      </div>
    );
  }

  if (phase === "finished") {
    return (
      <div className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
        <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FF453A]/20 text-[#FF453A]">
          <SFTrophyIcon className="w-7 h-7" />
        </span>
        <div>
          <h2 className="font-display text-[1.5rem] sm:text-[1.75rem] font-bold tracking-tight text-[var(--ios-label)]">
            Game Over
          </h2>
          <p className="mt-1 text-[0.9375rem] text-[var(--ios-label-secondary)]">
            {gameOverReason === "timeout"
              ? "Time ran out!"
              : "Wrong answer — run ended."}{" "}
            +{earnedXp} XP added to your profile.
          </p>
        </div>
        <div className="mx-auto max-w-md grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-[var(--ios-elevated-secondary)] p-3.5">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-wide text-[var(--ios-label-tertiary)]">
              Level
            </p>
            <p className="mt-1 text-[1.125rem] font-extrabold text-[#FF9F0A]">
              {meta.label}
            </p>
          </div>
          <div className="rounded-2xl bg-[var(--ios-elevated-secondary)] p-3.5">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-wide text-[var(--ios-label-tertiary)]">
              Score
            </p>
            <p className="mt-1 text-[1.375rem] font-extrabold tabular-nums text-[var(--ios-label)]">
              {score}
            </p>
          </div>
          <div className="rounded-2xl bg-[var(--ios-elevated-secondary)] p-3.5">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-wide text-[var(--ios-label-tertiary)]">
              Solved
            </p>
            <p className="mt-1 text-[1.375rem] font-extrabold tabular-nums text-[var(--ios-accent)]">
              {correctCount}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-center gap-3">
          {DifficultyPicker}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => start(difficulty)}
              className="oxyain-btn-play ios-touch w-full sm:w-auto text-[0.9375rem] px-7 min-h-[48px] cursor-pointer"
            >
              <SFArrowCounterClockwiseIcon className="w-4 h-4" />
              <span>Play Again ({meta.label})</span>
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
      </div>
    );
  }

  const timeLeftSec = Math.ceil(timeLeftMs / 1000);
  const timerPct = Math.max(0, Math.min(100, (timeLeftMs / totalTimeMs) * 100));
  const timerBarColor =
    timeLeftSec <= 3
      ? "bg-[#FF453A]"
      : timeLeftSec <= 5
      ? "bg-[#FF9F0A]"
      : "bg-[var(--ios-accent)]";

  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between overflow-y-auto no-scrollbar ios-game-stage rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-3.5 sm:p-5 gap-3">
      {/* Level switcher + stats */}
      <div className="flex flex-col items-center gap-3">
        {DifficultyPicker}
        <div className="w-full flex items-center justify-between gap-2 text-[0.875rem] font-semibold">
          <span className="text-[var(--ios-label-secondary)] tabular-nums">
            Q{round + 1} • {meta.label}
          </span>
          <div className="flex items-center gap-3 tabular-nums">
            <span
              className={`font-mono font-bold ${
                timeLeftSec <= 3
                  ? "text-[#FF453A]"
                  : timeLeftSec <= 5
                  ? "text-[#FF9F0A]"
                  : "text-[var(--ios-label)]"
              }`}
            >
              {timeLeftSec}s
            </span>
            <span className="inline-flex items-center gap-1 text-[var(--ios-orange)]">
              <SFFlameIcon className="w-4 h-4" />
              {streak}×
            </span>
            <span className="text-[var(--ios-label)]">{score} pts</span>
          </div>
        </div>
      </div>

      {/* Countdown Progress Bar */}
      <div
        aria-hidden="true"
        className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ios-elevated-secondary)]"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-100 ease-linear ${timerBarColor}`}
          style={{ width: `${timerPct}%` }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 py-3">
        {puzzle.terms.map((term, i) => (
          <span
            key={`${round}-${i}`}
            className="min-w-[48px] sm:min-w-[54px] h-12 sm:h-14 px-2.5 sm:px-3 inline-flex items-center justify-center rounded-2xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] font-mono text-[1.125rem] sm:text-[1.375rem] font-bold text-[var(--ios-label)] tabular-nums"
          >
            {term}
          </span>
        ))}
        <span className="min-w-[48px] sm:min-w-[54px] h-12 sm:h-14 px-2.5 sm:px-3 inline-flex items-center justify-center rounded-2xl bg-[var(--ios-accent-tint)] border-2 border-[var(--ios-accent)] font-mono text-[1.25rem] sm:text-[1.375rem] font-extrabold text-[var(--ios-accent)]">
          {selected !== null || gameOverReason === "timeout" ? puzzle.answer : "?"}
        </span>
      </div>

      <div className="mt-auto md:mt-0 grid grid-cols-2 gap-3">
        {puzzle.options.map((opt, optIdx) => {
          const isPicked = selected === opt;
          const isRight = opt === puzzle.answer;
          const reveal = selected !== null || gameOverReason === "timeout";
          let tone =
            "bg-[var(--ios-elevated-secondary)] border-[var(--ios-glass-border)] text-[var(--ios-label)] hover:border-[var(--ios-accent)]";
          if (reveal) {
            if (isRight) {
              tone =
                "bg-[var(--ios-green)]/20 border-[var(--ios-green)] text-[var(--ios-green)] oxyain-pop-soft";
            } else if (isPicked) {
              tone =
                "bg-[var(--ios-red)]/20 border-[var(--ios-red)] text-[var(--ios-red)] oxyain-shake";
            } else {
              tone =
                "bg-[var(--ios-elevated-secondary)]/50 border-[var(--ios-glass-border)] text-[var(--ios-label-tertiary)]";
            }
          }
          return (
            <button
              key={opt}
              type="button"
              disabled={reveal}
              onClick={() => answer(opt)}
              className={`min-h-[56px] rounded-2xl border font-mono text-[1.125rem] font-bold tabular-nums transition-all duration-200 ios-spring active:scale-[0.97] cursor-pointer flex items-center justify-center gap-2 ${tone}`}
            >
              <kbd className="hidden md:inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-current/25 text-[0.6875rem] font-semibold opacity-65">
                {optIdx + 1}
              </kbd>
              <span>{opt}</span>
              {reveal && isRight && <SFCheckSealIcon className="w-4 h-4 shrink-0" />}
              {reveal && isPicked && !isRight && <SFXMarkIcon className="w-4 h-4 shrink-0" />}
            </button>
          );
        })}
      </div>

      {(selected !== null || gameOverReason === "timeout") && (
        <p className="rounded-xl bg-[var(--ios-elevated-secondary)]/70 px-4 py-2.5 text-center text-[0.875rem] font-medium text-[var(--ios-label-secondary)]">
          {gameOverReason === "timeout"
            ? `Time's up! Answer: ${puzzle.answer}. ${puzzle.rule}`
            : puzzle.rule}
        </p>
      )}
    </div>
  );
}

// ============================================================
// NUMERICAL MATRIX ARENA (3x3 — Leveled, Timed, Game Over on Mistake)
// ============================================================
export function NumericalMatrixArena({
  game,
  autoStart = false,
  onExit,
}: {
  game: OxyainGame;
  autoStart?: boolean;
  onExit?: () => void;
}) {
  const { recordGameSession } = useOxyain();
  const paused = useGamePaused();
  const seenRef = useRef<Set<string>>(new Set());

  const [difficulty, setDifficulty] = useState<MatrixDifficulty>("easy");
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [puzzle, setPuzzle] = useState<MatrixPuzzle>(() =>
    generateMatrixPuzzle("easy")
  );
  const [selected, setSelected] = useState<number | null>(null);
  const [gameOverReason, setGameOverReason] = useState<
    "mistake" | "timeout" | null
  >(null);
  const [timeLeftMs, setTimeLeftMs] = useState(
    MATRIX_DIFFICULTY_META.easy.timeSec * 1000
  );
  const [earnedXp, setEarnedXp] = useState(0);

  const nextTimerRef = useRef<number | null>(null);
  const timeLeftMsRef = useRef(MATRIX_DIFFICULTY_META.easy.timeSec * 1000);
  useEffect(() => {
    timeLeftMsRef.current = timeLeftMs;
  }, [timeLeftMs]);
  const meta = MATRIX_DIFFICULTY_META[difficulty];
  const totalTimeMs = meta.timeSec * 1000;

  useEffect(() => {
    return () => {
      if (nextTimerRef.current !== null) window.clearTimeout(nextTimerRef.current);
    };
  }, []);

  const triggerGameOver = useCallback(
    (
      reason: "mistake" | "timeout",
      finalScore: number,
      finalCorrect: number,
      finalBestStreak: number,
    ) => {
      setGameOverReason(reason);
      const xp = scaleGameXp(
        finalCorrect > 0
          ? Math.max(
              35,
              Math.round(game.xpReward * 0.35 + finalCorrect * 16 * meta.multiplier),
            )
          : 10,
      );
      setEarnedXp(xp);
      setPhase("finished");
      void recordGameSession({
        slug: game.slug,
        mode: "drill",
        score: finalScore,
        accuracy:
          finalCorrect + 1 > 0
            ? Math.round((finalCorrect / (finalCorrect + 1)) * 100)
            : 0,
        bestStreak: finalBestStreak,
        xpEarned: xp,
      });
    },
    [game.slug, game.xpReward, meta.multiplier, recordGameSession],
  );

  const start = useCallback(
    (targetDifficulty: MatrixDifficulty = difficulty) => {
      if (nextTimerRef.current !== null) window.clearTimeout(nextTimerRef.current);
      setDifficulty(targetDifficulty);
      setRound(0);
      setScore(0);
      setStreak(0);
      setBestStreak(0);
      setCorrectCount(0);
      setSelected(null);
      setGameOverReason(null);
      setTimeLeftMs(MATRIX_DIFFICULTY_META[targetDifficulty].timeSec * 1000);
      timeLeftMsRef.current = MATRIX_DIFFICULTY_META[targetDifficulty].timeSec * 1000;
      setPuzzle(generateMatrixPuzzle(targetDifficulty, seenRef.current, puzzle.family));
      setPhase("playing");
    },
    [difficulty, puzzle.family],
  );

  // Per-question countdown timer (pauses cleanly & resumes from remaining ms)
  useEffect(() => {
    if (paused || phase !== "playing" || selected !== null || gameOverReason !== null) {
      return;
    }

    const startMs = performance.now();
    const deadlineMs = startMs + Math.max(0, timeLeftMsRef.current);
    const intervalId = window.setInterval(() => {
      const remaining = Math.max(0, deadlineMs - performance.now());
      timeLeftMsRef.current = remaining;
      setTimeLeftMs(remaining);
      if (remaining <= 0) {
        window.clearInterval(intervalId);
        soundFX.playWrongStumble();
        setStreak(0);
        setGameOverReason("timeout");
        nextTimerRef.current = window.setTimeout(() => {
          triggerGameOver("timeout", score, correctCount, bestStreak);
        }, 1200);
      }
    }, 100);

    return () => window.clearInterval(intervalId);
  }, [bestStreak, correctCount, gameOverReason, paused, phase, round, score, selected, totalTimeMs, triggerGameOver]);

  const answer = useCallback((choice: number) => {
    if (paused || selected !== null || gameOverReason !== null) return;
    setSelected(choice);
    const isCorrect = choice === puzzle.answer;

    if (isCorrect) {
      const nextStreak = streak + 1;
      const speedBonus = Math.round((timeLeftMs / totalTimeMs) * 50);
      const pts = Math.round((120 + streak * 30 + speedBonus) * meta.multiplier);
      const nextScore = score + pts;
      const nextBest = Math.max(bestStreak, nextStreak);
      const nextCorrect = correctCount + 1;

      soundFX.playCorrectBoost(nextStreak);
      setScore(nextScore);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setCorrectCount(nextCorrect);

      nextTimerRef.current = window.setTimeout(() => {
        setRound((r) => r + 1);
        setSelected(null);
        timeLeftMsRef.current = totalTimeMs;
        setTimeLeftMs(totalTimeMs);
        setPuzzle(generateMatrixPuzzle(difficulty, seenRef.current, puzzle.family));
      }, 950);
    } else {
      soundFX.playWrongStumble();
      setStreak(0);
      setGameOverReason("mistake");
      nextTimerRef.current = window.setTimeout(() => {
        triggerGameOver("mistake", score, correctCount, bestStreak);
      }, 1200);
    }
  }, [bestStreak, correctCount, difficulty, gameOverReason, meta.multiplier, paused, puzzle.answer, puzzle.family, score, selected, streak, timeLeftMs, totalTimeMs, triggerGameOver]);

  useEffect(() => {
    if (paused) return;
    const onKey = (e: KeyboardEvent) => {
      if (phase === "playing" && selected === null && gameOverReason === null) {
        const idx = ["1", "2", "3", "4"].indexOf(e.key);
        if (idx !== -1 && puzzle.options[idx] !== undefined) {
          e.preventDefault();
          answer(puzzle.options[idx]);
        }
      } else if ((phase === "ready" || phase === "finished") && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        start(difficulty);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answer, difficulty, gameOverReason, paused, phase, puzzle.options, selected, start]);

  const DifficultyPicker = (
    <div
      role="radiogroup"
      aria-label="Select difficulty"
      className="inline-flex w-full max-w-sm rounded-xl bg-[var(--ios-elevated-secondary)] p-1 border border-[var(--ios-glass-border)]"
    >
      {(["easy", "intermediate", "hard"] as MatrixDifficulty[]).map((lvl) => {
        const active = difficulty === lvl;
        return (
          <button
            key={lvl}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => {
              if (phase === "playing") {
                start(lvl);
              } else {
                setDifficulty(lvl);
                setTimeLeftMs(MATRIX_DIFFICULTY_META[lvl].timeSec * 1000);
              }
            }}
            className={`flex-1 min-h-[44px] rounded-lg px-2 text-[0.8125rem] font-semibold transition-all cursor-pointer ${
              active
                ? "bg-[#FF9F0A] text-[#0B0D12]"
                : "text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
            }`}
          >
            {MATRIX_DIFFICULTY_META[lvl].label}
          </button>
        );
      })}
    </div>
  );

  if (phase === "ready") {
    return (
      <div className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
        <div className="mx-auto w-fit grid grid-cols-3 gap-2 font-mono font-bold">
          {["4", "7", "11", "6", "5", "11", "9", "3", "?"].map((v, i) => (
            <span
              key={i}
              className={`h-11 w-11 inline-flex items-center justify-center rounded-xl ${
                v === "?"
                  ? "bg-[var(--ios-accent)] text-white"
                  : "bg-[var(--ios-elevated-secondary)] text-[var(--ios-label)]"
              }`}
            >
              {v}
            </span>
          ))}
        </div>
        <div>
          <h2 className="font-display text-[1.375rem] font-bold text-[var(--ios-label)]">
            {game.title}
          </h2>
          <p className="mt-1 text-[0.9375rem] text-[var(--ios-label-secondary)] max-w-md mx-auto">
            {meta.desc} One mistake or timeout ends the game.
          </p>
        </div>

        <div className="flex flex-col items-center gap-2">
          {DifficultyPicker}
          <span className="text-[0.75rem] font-semibold text-[var(--ios-label-tertiary)] tabular-nums">
            {meta.timeSec}s per matrix • {meta.multiplier}× score multiplier
          </span>
        </div>

        <button
          type="button"
          onClick={() => start(difficulty)}
          className="oxyain-btn-play ios-touch text-[0.9375rem] px-8 min-h-[48px] cursor-pointer"
        >
          <SFPlayIcon className="w-4 h-4" />
          <span>Start {meta.label}</span>
        </button>
      </div>
    );
  }

  if (phase === "finished") {
    return (
      <div className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
        <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FF453A]/20 text-[#FF453A]">
          <SFTrophyIcon className="w-7 h-7" />
        </span>
        <div>
          <h2 className="font-display text-[1.5rem] sm:text-[1.75rem] font-bold tracking-tight text-[var(--ios-label)]">
            Game Over
          </h2>
          <p className="mt-1 text-[0.9375rem] text-[var(--ios-label-secondary)]">
            {gameOverReason === "timeout"
              ? "Time ran out!"
              : "Wrong answer — run ended."}{" "}
            +{earnedXp} XP added to your profile.
          </p>
        </div>
        <div className="mx-auto max-w-md grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-[var(--ios-elevated-secondary)] p-3.5">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-wide text-[var(--ios-label-tertiary)]">
              Level
            </p>
            <p className="mt-1 text-[1.125rem] font-extrabold text-[#FF9F0A]">
              {meta.label}
            </p>
          </div>
          <div className="rounded-2xl bg-[var(--ios-elevated-secondary)] p-3.5">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-wide text-[var(--ios-label-tertiary)]">
              Score
            </p>
            <p className="mt-1 text-[1.375rem] font-extrabold tabular-nums text-[var(--ios-label)]">
              {score}
            </p>
          </div>
          <div className="rounded-2xl bg-[var(--ios-elevated-secondary)] p-3.5">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-wide text-[var(--ios-label-tertiary)]">
              Solved
            </p>
            <p className="mt-1 text-[1.375rem] font-extrabold tabular-nums text-[var(--ios-accent)]">
              {correctCount}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-center gap-3">
          {DifficultyPicker}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => start(difficulty)}
              className="oxyain-btn-play ios-touch w-full sm:w-auto text-[0.9375rem] px-7 min-h-[48px] cursor-pointer"
            >
              <SFArrowCounterClockwiseIcon className="w-4 h-4" />
              <span>Play Again ({meta.label})</span>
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
      </div>
    );
  }

  const timeLeftSec = Math.ceil(timeLeftMs / 1000);
  const timerPct = Math.max(0, Math.min(100, (timeLeftMs / totalTimeMs) * 100));
  const timerBarColor =
    timeLeftSec <= 3
      ? "bg-[#FF453A]"
      : timeLeftSec <= 5
      ? "bg-[#FF9F0A]"
      : "bg-[var(--ios-accent)]";

  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between overflow-y-auto no-scrollbar ios-game-stage rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-3.5 sm:p-5 gap-3">
      <div className="flex flex-col items-center gap-3">
        {DifficultyPicker}
        <div className="w-full flex items-center justify-between gap-2 text-[0.875rem] font-semibold">
          <span className="text-[var(--ios-label-secondary)] tabular-nums">
            M{round + 1} • {meta.label}
          </span>
          <div className="flex items-center gap-3 tabular-nums">
            <span
              className={`font-mono font-bold ${
                timeLeftSec <= 3
                  ? "text-[#FF453A]"
                  : timeLeftSec <= 5
                  ? "text-[#FF9F0A]"
                  : "text-[var(--ios-label)]"
              }`}
            >
              {timeLeftSec}s
            </span>
            <span className="inline-flex items-center gap-1 text-[var(--ios-orange)]">
              <SFFlameIcon className="w-4 h-4" />
              {streak}×
            </span>
            <span className="text-[var(--ios-label)]">{score} pts</span>
          </div>
        </div>
      </div>

      {/* Countdown Progress Bar */}
      <div
        aria-hidden="true"
        className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ios-elevated-secondary)]"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-100 ease-linear ${timerBarColor}`}
          style={{ width: `${timerPct}%` }}
        />
      </div>

      <div className="flex-1 min-h-0 flex flex-col md:grid md:grid-cols-12 md:items-center gap-3 md:gap-6">
        <div className="md:col-span-6 flex items-center justify-center">
          <div className="mx-auto w-fit grid grid-cols-3 gap-2.5 sm:gap-3">
            {puzzle.grid.map((cell, idx) => (
              <div
                key={`${round}-${idx}`}
                className={`h-16 w-16 sm:h-20 sm:w-20 rounded-2xl flex items-center justify-center font-mono text-[1.375rem] sm:text-[1.625rem] font-bold tabular-nums border ${
                  cell === null
                    ? "bg-[var(--ios-accent-tint)] border-2 border-[var(--ios-accent)] text-[var(--ios-accent)]"
                    : "bg-[var(--ios-elevated-secondary)] border-[var(--ios-glass-border)] text-[var(--ios-label)]"
                }`}
              >
                {cell === null
                  ? selected !== null || gameOverReason === "timeout"
                    ? puzzle.answer
                    : "?"
                  : cell}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-auto md:mt-0 md:col-span-6 flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            {puzzle.options.map((opt, optIdx) => {
              const isPicked = selected === opt;
              const isRight = opt === puzzle.answer;
              const reveal = selected !== null || gameOverReason === "timeout";
              let tone =
                "bg-[var(--ios-elevated-secondary)] border-[var(--ios-glass-border)] text-[var(--ios-label)] hover:border-[var(--ios-accent)]";
              if (reveal) {
                if (isRight) {
                  tone =
                    "bg-[var(--ios-green)]/20 border-[var(--ios-green)] text-[var(--ios-green)] oxyain-pop-soft";
                } else if (isPicked) {
                  tone =
                    "bg-[var(--ios-red)]/20 border-[var(--ios-red)] text-[var(--ios-red)] oxyain-shake";
                } else {
                  tone =
                    "bg-[var(--ios-elevated-secondary)]/50 border-[var(--ios-glass-border)] text-[var(--ios-label-tertiary)]";
                }
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={reveal}
                  onClick={() => answer(opt)}
                  className={`min-h-[56px] rounded-2xl border font-mono text-[1.125rem] font-bold tabular-nums transition-all duration-200 ios-spring active:scale-[0.97] cursor-pointer flex items-center justify-center gap-2 ${tone}`}
                >
                  <kbd className="hidden md:inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-current/25 text-[0.6875rem] font-semibold opacity-65">
                    {optIdx + 1}
                  </kbd>
                  <span>{opt}</span>
                  {reveal && isRight && <SFCheckSealIcon className="w-4 h-4 shrink-0" />}
                  {reveal && isPicked && !isRight && <SFXMarkIcon className="w-4 h-4 shrink-0" />}
                </button>
              );
            })}
          </div>

          {(selected !== null || gameOverReason === "timeout") && (
            <p className="rounded-xl bg-[var(--ios-elevated-secondary)]/70 px-4 py-2.5 text-center text-[0.875rem] font-medium text-[var(--ios-label-secondary)]">
              {gameOverReason === "timeout"
                ? `Time's up! Answer: ${puzzle.answer}. ${puzzle.rule}`
                : puzzle.rule}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

