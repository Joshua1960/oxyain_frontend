"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { OxyainGame } from "@/lib/oxyain-data";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { soundFX } from "@/lib/game/sound";
import {
  SFArrowCounterClockwiseIcon,
  SFCheckSealIcon,
  SFFlameIcon,
  SFPlayIcon,
  SFTrophyIcon,
} from "@/components/icons/SFSymbols";

interface IqMemoryGamesArenaProps {
  game: OxyainGame;
  autoStart?: boolean;
}

type RunPhase = "ready" | "playing" | "finished";

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function makeNumericOptions(answer: number, spread = 6): number[] {
  const set = new Set<number>([answer]);
  let guard = 0;
  while (set.size < 4 && guard < 40) {
    guard += 1;
    const offset = randInt(1, Math.max(3, spread)) * (Math.random() < 0.5 ? -1 : 1);
    const candidate = answer + offset;
    if (candidate >= 0) set.add(candidate);
  }
  return shuffle([...set]);
}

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
}

function generateSeriesPuzzle(
  difficulty: SeriesDifficulty,
  seenSignatures?: Set<string>,
): SeriesPuzzle {
  let puzzle: SeriesPuzzle | null = null;
  let signature = "";

  for (let attempt = 0; attempt < 24; attempt += 1) {
    if (difficulty === "easy") {
      const family = randInt(0, 3);
      if (family === 0) {
        const start = randInt(1, 25);
        const step = randInt(2, 9);
        const terms = Array.from({ length: 5 }, (_, i) => start + step * i);
        const answer = start + step * 5;
        puzzle = {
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
          terms,
          answer,
          options: makeNumericOptions(answer, Math.max(4, step + 2)),
          rule: `Skip count by +${step}.`,
        };
      }
    } else if (difficulty === "intermediate") {
      const family = randInt(0, 3);
      if (family === 0) {
        const start = randInt(1, 5);
        const ratio = randInt(2, 3);
        const terms = Array.from({ length: 5 }, (_, i) => start * ratio ** i);
        const answer = start * ratio ** 5;
        puzzle = {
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
          terms,
          answer,
          options: makeNumericOptions(answer, Math.max(5, Math.round(answer * 0.18))),
          rule: "Fibonacci rule: each term is the sum of the previous two.",
        };
      }
    } else {
      const family = randInt(0, 3);
      if (family === 0) {
        const offset = randInt(-3, 9);
        const startN = randInt(1, 4);
        const terms = Array.from({ length: 5 }, (_, i) => (startN + i) ** 2 + offset);
        const answer = (startN + 5) ** 2 + offset;
        puzzle = {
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
          terms,
          answer,
          options: makeNumericOptions(answer, Math.max(8, Math.round(answer * 0.15))),
          rule: `Alternating ops: ×2, then +${add}.`,
        };
      }
    }

    signature = `${difficulty}:${puzzle.terms.join(",")}`;
    if (!seenSignatures || !seenSignatures.has(signature)) break;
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
}

function generateMatrixPuzzle(
  difficulty: MatrixDifficulty,
  seenSignatures?: Set<string>,
): MatrixPuzzle {
  let puzzle: MatrixPuzzle | null = null;
  let signature = "";

  for (let attempt = 0; attempt < 24; attempt += 1) {
    const rows: number[][] = [];
    let rule = "";

    if (difficulty === "easy") {
      const family = randInt(0, 2);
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
      const family = randInt(0, 3);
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
      const family = randInt(0, 3);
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
      grid,
      answer,
      options: makeNumericOptions(answer, Math.max(5, Math.round(answer * 0.22))),
      rule,
    };
    signature = `${difficulty}:${flat.join(",")}`;
    if (!seenSignatures || !seenSignatures.has(signature)) break;
  }

  const finalPuzzle = puzzle!;
  if (seenSignatures) {
    if (seenSignatures.size > 150) seenSignatures.clear();
    seenSignatures.add(signature);
  }
  return finalPuzzle;
}

// ============================================================
// 3. SEQUENCE HELPERS (BACKWARD SPAN & LETTER MEMORY)
// ============================================================
const LETTER_POOL = [
  "A", "B", "C", "D", "E", "F", "G", "H", "J", "K",
  "L", "M", "N", "P", "R", "S", "T", "W", "X", "Z",
];

function generateDigitSequence(len: number): string[] {
  const seq: string[] = [];
  for (let i = 0; i < len; i += 1) {
    let digit = String(randInt(1, 9));
    if (i > 0 && digit === seq[i - 1]) {
      digit = String((Number(digit) % 9) + 1);
    }
    seq.push(digit);
  }
  return seq;
}

function generateLetterSequence(len: number): { seq: string[]; choices: string[] } {
  const picked = shuffle(LETTER_POOL).slice(0, len);
  const choiceSet = new Set<string>(picked);
  for (const ch of shuffle(LETTER_POOL)) {
    if (choiceSet.size >= Math.max(10, len + 2)) break;
    choiceSet.add(ch);
  }
  return { seq: picked, choices: [...choiceSet].sort() };
}

// ============================================================
// SHARED RESULT CARD
// ============================================================
function FinishCard({
  title,
  score,
  secondaryLabel,
  secondaryValue,
  earnedXp,
  onRestart,
}: {
  title: string;
  score: number;
  secondaryLabel: string;
  secondaryValue: string;
  earnedXp: number;
  onRestart: () => void;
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
      <button
        type="button"
        onClick={onRestart}
        className="oxyain-btn-play ios-touch text-[0.9375rem] px-7 min-h-[48px] cursor-pointer"
      >
        <SFArrowCounterClockwiseIcon className="w-4 h-4" />
        <span>Play Again</span>
      </button>
    </div>
  );
}

// ============================================================
// MAIN EXPORT
// ============================================================
export function IqMemoryGamesArena({
  game,
  autoStart = false,
}: IqMemoryGamesArenaProps) {
  if (game.engineType === "number-series") {
    return <NumberSeriesArena game={game} autoStart={autoStart} />;
  }
  if (game.engineType === "numerical-matrix") {
    return <NumericalMatrixArena game={game} autoStart={autoStart} />;
  }
  if (game.engineType === "number-analogies") {
    return <NumberAnalogiesArena game={game} autoStart={autoStart} />;
  }
  if (game.engineType === "odd-one-out") {
    return <OddOneOutArena game={game} autoStart={autoStart} />;
  }
  if (game.engineType === "missing-operator") {
    return <MissingOperatorArena game={game} autoStart={autoStart} />;
  }
  if (game.engineType === "backward-span") {
    return <BackwardSpanArena game={game} autoStart={autoStart} />;
  }
  if (game.engineType === "digit-span") {
    return (
      <SequenceSpanArena
        game={game}
        mode="forward-digits"
        autoStart={autoStart}
      />
    );
  }
  return (
    <LetterMemoryTaskArena game={game} autoStart={autoStart} />
  );
}

// ============================================================
// NUMBER SERIES ARENA
// ============================================================
const TOTAL_PUZZLE_ROUNDS = 8;

function NumberSeriesArena({
  game,
  autoStart = false,
}: {
  game: OxyainGame;
  autoStart?: boolean;
}) {
  const { recordGameSession } = useOxyain();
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
      const xp =
        finalCorrect > 0
          ? Math.max(
              30,
              Math.round(game.xpReward * 0.35 + finalCorrect * 14 * meta.multiplier),
            )
          : 10;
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
      setPuzzle(generateSeriesPuzzle(targetDifficulty, seenRef.current));
      setPhase("playing");
    },
    [difficulty],
  );

  // Per-question countdown timer (timeout -> Game Over)
  useEffect(() => {
    if (phase !== "playing" || selected !== null || gameOverReason !== null) {
      return;
    }

    const startMs = performance.now();
    const deadlineMs = startMs + totalTimeMs;
    const intervalId = window.setInterval(() => {
      const remaining = Math.max(0, deadlineMs - performance.now());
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
  }, [bestStreak, correctCount, gameOverReason, phase, round, score, selected, totalTimeMs, triggerGameOver]);

  const answer = (choice: number) => {
    if (selected !== null || gameOverReason !== null) return;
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
        setTimeLeftMs(totalTimeMs);
        setPuzzle(generateSeriesPuzzle(difficulty, seenRef.current));
      }, 900);
    } else {
      soundFX.playWrongStumble();
      setStreak(0);
      setGameOverReason("mistake");
      nextTimerRef.current = window.setTimeout(() => {
        triggerGameOver("mistake", score, correctCount, bestStreak);
      }, 1200);
    }
  };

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
            className={`flex-1 min-h-[38px] rounded-lg px-2 text-[0.8125rem] font-semibold transition-all cursor-pointer ${
              active
                ? "bg-[#FF9F0A] text-[#0B0D12] shadow-sm"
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
          <button
            type="button"
            onClick={() => start(difficulty)}
            className="oxyain-btn-play ios-touch text-[0.9375rem] px-7 min-h-[48px] cursor-pointer"
          >
            <SFArrowCounterClockwiseIcon className="w-4 h-4" />
            <span>Play Again ({meta.label})</span>
          </button>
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
    <div className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 sm:p-7 space-y-5">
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

      <div className="grid grid-cols-2 gap-3">
        {puzzle.options.map((opt) => {
          const isPicked = selected === opt;
          const isRight = opt === puzzle.answer;
          const reveal = selected !== null || gameOverReason === "timeout";
          let tone =
            "bg-[var(--ios-elevated-secondary)] border-[var(--ios-glass-border)] text-[var(--ios-label)] hover:border-[var(--ios-accent)]";
          if (reveal) {
            if (isRight) {
              tone =
                "bg-[var(--ios-green)]/20 border-[var(--ios-green)] text-[var(--ios-green)]";
            } else if (isPicked) {
              tone =
                "bg-[var(--ios-red)]/20 border-[var(--ios-red)] text-[var(--ios-red)]";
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
              className={`min-h-[56px] rounded-2xl border font-mono text-[1.125rem] font-bold tabular-nums transition-all duration-200 ios-spring active:scale-[0.97] cursor-pointer ${tone}`}
            >
              {opt}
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
function NumericalMatrixArena({
  game,
  autoStart = false,
}: {
  game: OxyainGame;
  autoStart?: boolean;
}) {
  const { recordGameSession } = useOxyain();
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
      const xp =
        finalCorrect > 0
          ? Math.max(
              35,
              Math.round(game.xpReward * 0.35 + finalCorrect * 16 * meta.multiplier),
            )
          : 10;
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
      setPuzzle(generateMatrixPuzzle(targetDifficulty, seenRef.current));
      setPhase("playing");
    },
    [difficulty],
  );

  // Per-question countdown timer (timeout -> Game Over)
  useEffect(() => {
    if (phase !== "playing" || selected !== null || gameOverReason !== null) {
      return;
    }

    const startMs = performance.now();
    const deadlineMs = startMs + totalTimeMs;
    const intervalId = window.setInterval(() => {
      const remaining = Math.max(0, deadlineMs - performance.now());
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
  }, [bestStreak, correctCount, gameOverReason, phase, round, score, selected, totalTimeMs, triggerGameOver]);

  const answer = (choice: number) => {
    if (selected !== null || gameOverReason !== null) return;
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
        setTimeLeftMs(totalTimeMs);
        setPuzzle(generateMatrixPuzzle(difficulty, seenRef.current));
      }, 950);
    } else {
      soundFX.playWrongStumble();
      setStreak(0);
      setGameOverReason("mistake");
      nextTimerRef.current = window.setTimeout(() => {
        triggerGameOver("mistake", score, correctCount, bestStreak);
      }, 1200);
    }
  };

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
            className={`flex-1 min-h-[38px] rounded-lg px-2 text-[0.8125rem] font-semibold transition-all cursor-pointer ${
              active
                ? "bg-[#FF9F0A] text-[#0B0D12] shadow-sm"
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
          <button
            type="button"
            onClick={() => start(difficulty)}
            className="oxyain-btn-play ios-touch text-[0.9375rem] px-7 min-h-[48px] cursor-pointer"
          >
            <SFArrowCounterClockwiseIcon className="w-4 h-4" />
            <span>Play Again ({meta.label})</span>
          </button>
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
    <div className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 sm:p-7 space-y-5">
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

      <div className="grid grid-cols-2 gap-3">
        {puzzle.options.map((opt) => {
          const isPicked = selected === opt;
          const isRight = opt === puzzle.answer;
          const reveal = selected !== null || gameOverReason === "timeout";
          let tone =
            "bg-[var(--ios-elevated-secondary)] border-[var(--ios-glass-border)] text-[var(--ios-label)] hover:border-[var(--ios-accent)]";
          if (reveal) {
            if (isRight) {
              tone =
                "bg-[var(--ios-green)]/20 border-[var(--ios-green)] text-[var(--ios-green)]";
            } else if (isPicked) {
              tone =
                "bg-[var(--ios-red)]/20 border-[var(--ios-red)] text-[var(--ios-red)]";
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
              className={`min-h-[56px] rounded-2xl border font-mono text-[1.125rem] font-bold tabular-nums transition-all duration-200 ios-spring active:scale-[0.97] cursor-pointer ${tone}`}
            >
              {opt}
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
// SEQUENCE SPAN ARENA (Backward Digits & Letter Memory)
// ============================================================
function SequenceSpanArena({
  game,
  mode,
  autoStart = false,
}: {
  game: OxyainGame;
  mode: "backward-digits" | "forward-digits" | "letters";
  autoStart?: boolean;
}) {
  const { recordGameSession } = useOxyain();
  const isBackward = mode === "backward-digits";
  const isDigits = mode === "backward-digits" || mode === "forward-digits";

  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const autoStartedRef = useRef(false);
  const [subPhase, setSubPhase] = useState<"showing" | "input" | "feedback">("showing");
  const [span, setSpan] = useState(3);
  const [bestSpan, setBestSpan] = useState(0);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [sequence, setSequence] = useState<string[]>([]);
  const [choices, setChoices] = useState<string[]>([]);
  const [visibleItem, setVisibleItem] = useState<string | null>(null);
  const [visibleStep, setVisibleStep] = useState(-1);
  const [input, setInput] = useState<string[]>([]);
  const [feedbackOk, setFeedbackOk] = useState<boolean | null>(null);
  const [earnedXp, setEarnedXp] = useState(0);

  const timersRef = useRef<number[]>([]);
  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const playSequence = useCallback(
    (length: number) => {
      clearTimers();
      let nextSeq: string[];
      if (isDigits) {
        nextSeq = generateDigitSequence(length);
        setChoices(["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"]);
      } else {
        const gen = generateLetterSequence(length);
        nextSeq = gen.seq;
        setChoices(gen.choices);
      }

      setSequence(nextSeq);
      setInput([]);
      setFeedbackOk(null);
      setSubPhase("showing");
      setVisibleItem(null);
      setVisibleStep(-1);

      const showMs = 760;
      const gapMs = 240;
      nextSeq.forEach((item, idx) => {
        const startAt = 350 + idx * (showMs + gapMs);
        timersRef.current.push(
          window.setTimeout(() => {
            setVisibleItem(item);
            setVisibleStep(idx);
          }, startAt),
        );
        timersRef.current.push(
          window.setTimeout(() => {
            setVisibleItem(null);
          }, startAt + showMs),
        );
      });

      const doneAt = 350 + nextSeq.length * (showMs + gapMs);
      timersRef.current.push(
        window.setTimeout(() => {
          setVisibleItem(null);
          setSubPhase("input");
        }, doneAt),
      );
    },
    [clearTimers, isDigits],
  );

  useEffect(() => {
    if (!autoStart || autoStartedRef.current) return;
    autoStartedRef.current = true;
    const t = window.setTimeout(() => playSequence(3), 0);
    return () => window.clearTimeout(t);
  }, [autoStart, playSequence]);

  const start = useCallback(() => {
    setSpan(3);
    setBestSpan(0);
    setLives(3);
    setScore(0);
    setEarnedXp(0);
    setPhase("playing");
    playSequence(3);
  }, [playSequence]);

  const submit = useCallback(() => {
    if (subPhase !== "input" || input.length !== sequence.length) return;
    const expected = isBackward ? [...sequence].reverse() : sequence;
    const ok = expected.every((v, i) => v === input[i]);
    setSubPhase("feedback");
    setFeedbackOk(ok);

    if (ok) {
      soundFX.playCorrectBoost(span);
      const nextBest = Math.max(bestSpan, span);
      const nextScore = score + span * 60;
      const nextSpan = Math.min(9, span + 1);
      setBestSpan(nextBest);
      setScore(nextScore);
      setSpan(nextSpan);
      timersRef.current.push(
        window.setTimeout(() => playSequence(nextSpan), 1000),
      );
    } else {
      soundFX.playWrongStumble();
      const nextLives = lives - 1;
      setLives(nextLives);
      if (nextLives <= 0) {
        const xp = Math.max(50, Math.round(game.xpReward * 0.45 + bestSpan * 24));
        setEarnedXp(xp);
        timersRef.current.push(
          window.setTimeout(() => {
            setPhase("finished");
            void recordGameSession({
              slug: game.slug,
              mode: "drill",
              score,
              bestStreak: bestSpan,
              xpEarned: xp,
            });
          }, 1250),
        );
      } else {
        timersRef.current.push(
          window.setTimeout(() => playSequence(span), 1250),
        );
      }
    }
  }, [
    bestSpan,
    game.slug,
    game.xpReward,
    input,
    isBackward,
    lives,
    playSequence,
    recordGameSession,
    score,
    sequence,
    span,
    subPhase,
  ]);

  const appendChar = (ch: string) => {
    if (subPhase !== "input" || input.length >= sequence.length) return;
    setInput((prev) => [...prev, ch]);
  };

  if (phase === "ready") {
    return (
      <div className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
        <div className="mx-auto flex items-center justify-center gap-2 font-mono text-[1.25rem] font-bold">
          {(isDigits ? ["7", "2", "9"] : ["M", "K", "R"]).map((ch, i) => (
            <span
              key={i}
              className="h-12 w-12 inline-flex items-center justify-center rounded-2xl bg-[var(--ios-accent-tint)] text-[var(--ios-accent)] border border-[var(--ios-accent)]/30"
            >
              {ch}
            </span>
          ))}
        </div>
        <div>
          <h2 className="font-display text-[1.375rem] font-bold text-[var(--ios-label)]">
            {game.title}
          </h2>
          <p className="mt-1 text-[0.9375rem] text-[var(--ios-label-secondary)] max-w-md mx-auto">
            {isBackward
              ? "Watch the digits flash, then enter them in exact reverse order."
              : isDigits
              ? "Watch the digits flash one by one, then enter them in exact forward order."
              : "Watch the letters flash one by one, then tap them back in exact order."}
          </p>
        </div>
        <button
          type="button"
          onClick={start}
          className="oxyain-btn-play ios-touch text-[0.9375rem] px-8 min-h-[48px] cursor-pointer"
        >
          <SFPlayIcon className="w-4 h-4" />
          <span>Start Span</span>
        </button>
      </div>
    );
  }

  if (phase === "finished") {
    return (
      <FinishCard
        title="Session Complete"
        score={score}
        secondaryLabel="Best Span"
        secondaryValue={`${bestSpan} items`}
        earnedXp={earnedXp}
        onRestart={start}
      />
    );
  }

  const expected = isBackward ? [...sequence].reverse() : sequence;

  return (
    <div className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 sm:p-7 space-y-5">
      {/* Status bar */}
      <div className="flex items-center justify-between gap-2 text-[0.875rem] font-semibold">
        <span className="text-[var(--ios-label-secondary)] tabular-nums">
          Span {sequence.length} ·{" "}
          <span className="text-[var(--ios-label)]">
            {Array.from({ length: 3 })
              .map((_, i) => (i < lives ? "♥" : "♡"))
              .join(" ")}
          </span>
        </span>
        <span className="text-[var(--ios-label)] tabular-nums">{score} pts</span>
      </div>

      {/* Display Stage */}
      <div className="rounded-[22px] bg-[var(--ios-elevated-secondary)]/70 border border-[var(--ios-glass-border)] min-h-[120px] flex flex-col items-center justify-center p-4 gap-2">
        {subPhase === "showing" ? (
          <>
            <p className="text-[0.75rem] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
              Memorize {visibleStep >= 0 ? `${visibleStep + 1} / ${sequence.length}` : "…"}
            </p>
            <div className="h-16 w-16 rounded-2xl bg-[var(--ios-accent)] text-white flex items-center justify-center font-mono text-[2.25rem] font-extrabold shadow-lg transition-transform duration-150">
              {visibleItem ?? ""}
            </div>
          </>
        ) : subPhase === "input" ? (
          <>
            <p className="text-[0.75rem] font-semibold uppercase tracking-wider text-[var(--ios-accent)]">
              {isBackward ? "Enter in REVERSE order" : "Enter in exact order"}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {sequence.map((_, i) => (
                <span
                  key={i}
                  className={`h-12 w-11 inline-flex items-center justify-center rounded-xl font-mono text-[1.25rem] font-bold border ${
                    input[i]
                      ? "bg-[var(--ios-elevated)] border-[var(--ios-accent)] text-[var(--ios-label)]"
                      : "bg-transparent border-dashed border-[var(--ios-separator)] text-[var(--ios-label-tertiary)]"
                  }`}
                >
                  {input[i] ?? "·"}
                </span>
              ))}
            </div>
          </>
        ) : (
          <div className="text-center space-y-1.5">
            <p
              className={`inline-flex items-center gap-1.5 text-[1rem] font-bold ${
                feedbackOk ? "text-[var(--ios-green)]" : "text-[var(--ios-red)]"
              }`}
            >
              {feedbackOk && <SFCheckSealIcon className="w-5 h-5" />}
              {feedbackOk ? "Exact Match!" : `Expected: ${expected.join(" ")}`}
            </p>
          </div>
        )}
      </div>

      {/* Keypad */}
      {subPhase === "input" && (
        <div className="space-y-3">
          <div className="grid grid-cols-5 gap-2">
            {choices.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => appendChar(ch)}
                disabled={input.length >= sequence.length}
                className="min-h-[50px] rounded-2xl bg-[var(--ios-elevated-secondary)] hover:bg-[var(--ios-accent-tint)] border border-[var(--ios-glass-border)] font-mono text-[1.125rem] font-bold text-[var(--ios-label)] transition-transform duration-150 ios-spring active:scale-95 disabled:opacity-45 cursor-pointer"
              >
                {ch}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setInput((prev) => prev.slice(0, -1))}
              disabled={input.length === 0}
              className="ios-touch rounded-full bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] text-[var(--ios-label)] font-semibold text-[0.9375rem] disabled:opacity-40 cursor-pointer"
            >
              Backspace
            </button>
            <button
              type="button"
              onClick={submit}
              disabled={input.length !== sequence.length}
              className="oxyain-btn-play ios-touch text-[0.9375rem] disabled:opacity-40 cursor-pointer"
            >
              Submit
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// NUMBER ANALOGIES ARENA (A : B :: C : ?)
// ============================================================
interface AnalogyPuzzle {
  a: number;
  b: number;
  c: number;
  answer: number;
  options: number[];
  rule: string;
}

function generateAnalogyPuzzle(round: number): AnalogyPuzzle {
  const family = round % 5;
  if (family === 0) {
    const k = randInt(2, 5);
    const a = randInt(2, 8);
    const c = a + randInt(2, 5);
    const b = a * k;
    const answer = c * k;
    return {
      a, b, c, answer,
      options: makeNumericOptions(answer, Math.max(4, k * 2)),
      rule: `Multiply by ${k}: ${a} × ${k} = ${b}, so ${c} × ${k} = ${answer}.`,
    };
  }
  if (family === 1) {
    const a = randInt(2, 7);
    let c = randInt(3, 9);
    if (c === a) c += 1;
    const b = a * a;
    const answer = c * c;
    return {
      a, b, c, answer,
      options: makeNumericOptions(answer, Math.max(6, Math.round(answer * 0.25))),
      rule: `Square the number: ${a}² = ${b}, so ${c}² = ${answer}.`,
    };
  }
  if (family === 2) {
    const add = randInt(2, 7);
    const a = randInt(2, 8);
    const c = a + randInt(2, 5);
    const b = a * 2 + add;
    const answer = c * 2 + add;
    return {
      a, b, c, answer,
      options: makeNumericOptions(answer, 6),
      rule: `Double then add ${add}: (${a} × 2) + ${add} = ${b}, so (${c} × 2) + ${add} = ${answer}.`,
    };
  }
  if (family === 3) {
    const d = randInt(5, 19);
    const a = randInt(3, 18);
    const c = a + randInt(4, 12);
    const b = a + d;
    const answer = c + d;
    return {
      a, b, c, answer,
      options: makeNumericOptions(answer, 6),
      rule: `Add ${d}: ${a} + ${d} = ${b}, so ${c} + ${d} = ${answer}.`,
    };
  }
  const a = randInt(3, 9);
  const c = a + randInt(2, 5);
  const b = a * 3 - 1;
  const answer = c * 3 - 1;
  return {
    a, b, c, answer,
    options: makeNumericOptions(answer, 7),
    rule: `Multiply by 3 then subtract 1: (${a} × 3) − 1 = ${b}, so (${c} × 3) − 1 = ${answer}.`,
  };
}

function NumberAnalogiesArena({
  game,
  autoStart = false,
}: {
  game: OxyainGame;
  autoStart?: boolean;
}) {
  const { recordGameSession } = useOxyain();
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [puzzle, setPuzzle] = useState<AnalogyPuzzle>(() => generateAnalogyPuzzle(0));
  const [selected, setSelected] = useState<number | null>(null);
  const [earnedXp, setEarnedXp] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  const start = useCallback(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setRound(0); setScore(0); setStreak(0); setBestStreak(0); setCorrectCount(0);
    setSelected(null); setPuzzle(generateAnalogyPuzzle(0)); setPhase("playing");
  }, []);

  const answer = (choice: number) => {
    if (selected !== null) return;
    setSelected(choice);
    const ok = choice === puzzle.answer;
    const nextStreak = ok ? streak + 1 : 0;
    const nextScore = ok ? score + 110 + streak * 25 : score;
    const nextBest = Math.max(bestStreak, nextStreak);
    const nextCorrect = ok ? correctCount + 1 : correctCount;
    if (ok) {
      soundFX.playCorrectBoost(nextStreak);
      setScore(nextScore); setStreak(nextStreak); setBestStreak(nextBest); setCorrectCount(nextCorrect);
    } else {
      soundFX.playWrongStumble(); setStreak(0);
    }
    timerRef.current = window.setTimeout(() => {
      const nextRound = round + 1;
      if (nextRound >= TOTAL_PUZZLE_ROUNDS) {
        const xp = Math.max(55, Math.round(game.xpReward * 0.5 + nextCorrect * 18));
        setEarnedXp(xp); setPhase("finished");
        void recordGameSession({
          slug: game.slug, mode: "drill", score: nextScore,
          accuracy: Math.round((nextCorrect / TOTAL_PUZZLE_ROUNDS) * 100),
          bestStreak: nextBest, xpEarned: xp,
        });
      } else {
        setRound(nextRound); setSelected(null); setPuzzle(generateAnalogyPuzzle(nextRound));
      }
    }, 1150);
  };

  if (phase === "ready") {
    return (
      <div className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
        <p className="font-mono text-[1.5rem] font-extrabold text-[var(--ios-label)]">
          3 : 9 <span className="text-[var(--ios-label-tertiary)] mx-2">::</span> 5 : <span className="text-[var(--ios-accent)]">?</span>
        </p>
        <p className="text-[0.9375rem] text-[var(--ios-label-secondary)] max-w-md mx-auto">{game.description}</p>
        <button type="button" onClick={start} className="ios-touch inline-flex items-center justify-center gap-2 rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold px-8 min-h-[48px] cursor-pointer">
          <SFPlayIcon className="w-4 h-4" /><span>Start Analogies</span>
        </button>
      </div>
    );
  }
  if (phase === "finished") {
    return <FinishCard title="Analogies Complete" score={score} secondaryLabel="Accuracy" secondaryValue={`${Math.round((correctCount / TOTAL_PUZZLE_ROUNDS) * 100)}%`} earnedXp={earnedXp} onRestart={start} />;
  }
  return (
    <div className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 sm:p-7 space-y-6">
      <div className="flex items-center justify-between text-[0.875rem] font-semibold">
        <span className="text-[var(--ios-label-secondary)] tabular-nums">Round {round + 1} / {TOTAL_PUZZLE_ROUNDS}</span>
        <div className="flex items-center gap-3 tabular-nums">
          <span className="inline-flex items-center gap-1 text-[var(--ios-orange)]"><SFFlameIcon className="w-4 h-4" />{streak}×</span>
          <span className="text-[var(--ios-label)]">{score} pts</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 py-4 font-mono text-[1.25rem] sm:text-[1.75rem] font-extrabold">
        <span className="min-w-[46px] sm:min-w-[58px] h-12 sm:h-14 px-2 sm:px-3 inline-flex items-center justify-center rounded-2xl bg-[var(--ios-elevated-secondary)] text-[var(--ios-label)]">{puzzle.a}</span>
        <span className="text-[var(--ios-label-tertiary)]">:</span>
        <span className="min-w-[46px] sm:min-w-[58px] h-12 sm:h-14 px-2 sm:px-3 inline-flex items-center justify-center rounded-2xl bg-[var(--ios-elevated-secondary)] text-[var(--ios-label)]">{puzzle.b}</span>
        <span className="text-[var(--ios-accent)] mx-0.5 sm:mx-1">::</span>
        <span className="min-w-[46px] sm:min-w-[58px] h-12 sm:h-14 px-2 sm:px-3 inline-flex items-center justify-center rounded-2xl bg-[var(--ios-elevated-secondary)] text-[var(--ios-label)]">{puzzle.c}</span>
        <span className="text-[var(--ios-label-tertiary)]">:</span>
        <span className="min-w-[46px] sm:min-w-[58px] h-12 sm:h-14 px-2 sm:px-3 inline-flex items-center justify-center rounded-2xl bg-[var(--ios-accent-tint)] border-2 border-[var(--ios-accent)] text-[var(--ios-accent)]">
          {selected !== null ? puzzle.answer : "?"}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {puzzle.options.map((opt) => {
          const isPicked = selected === opt;
          const isRight = opt === puzzle.answer;
          let tone = "bg-[var(--ios-elevated-secondary)] border-[var(--ios-glass-border)] text-[var(--ios-label)] hover:border-[var(--ios-accent)]";
          if (selected !== null) {
            if (isRight) tone = "bg-[var(--ios-green)]/20 border-[var(--ios-green)] text-[var(--ios-green)]";
            else if (isPicked) tone = "bg-[var(--ios-red)]/20 border-[var(--ios-red)] text-[var(--ios-red)]";
            else tone = "bg-[var(--ios-elevated-secondary)]/50 border-[var(--ios-glass-border)] text-[var(--ios-label-tertiary)]";
          }
          return (
            <button key={opt} type="button" disabled={selected !== null} onClick={() => answer(opt)} className={`min-h-[56px] rounded-2xl border font-mono text-[1.125rem] font-bold tabular-nums transition-all ios-spring active:scale-[0.97] cursor-pointer ${tone}`}>
              {opt}
            </button>
          );
        })}
      </div>
      {selected !== null && (
        <p className="rounded-xl bg-[var(--ios-elevated-secondary)]/70 px-4 py-2.5 text-center text-[0.875rem] font-medium text-[var(--ios-label-secondary)]">{puzzle.rule}</p>
      )}
    </div>
  );
}

// ============================================================
// ODD ONE OUT ARENA
// ============================================================
interface OddPuzzle {
  items: number[];
  answer: number;
  rule: string;
}

const PRIMES = [7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43];
const SQUARES = [4, 9, 16, 25, 36, 49, 64, 81];

function generateOddPuzzle(round: number): OddPuzzle {
  const family = round % 4;
  if (family === 0) {
    const three = shuffle(PRIMES).slice(0, 3);
    const comp = [15, 21, 27, 33, 39, 45, 51][randInt(0, 6)];
    return { items: shuffle([...three, comp]), answer: comp, rule: `${comp} is composite; the other three are prime numbers.` };
  }
  if (family === 1) {
    const three = shuffle(SQUARES).slice(0, 3);
    const outlier = [14, 18, 28, 32, 42, 50, 60][randInt(0, 6)];
    return { items: shuffle([...three, outlier]), answer: outlier, rule: `${outlier} is not a perfect square; the other three are.` };
  }
  if (family === 2) {
    const k = [3, 4, 6, 7][randInt(0, 3)];
    const mults = shuffle([2, 3, 4, 5, 6, 7, 8]).slice(0, 3).map((m) => m * k);
    const outlier = mults[0] + 1;
    return { items: shuffle([...mults, outlier]), answer: outlier, rule: `${outlier} is not divisible by ${k}; the other three are multiples of ${k}.` };
  }
  const evens = shuffle([12, 18, 24, 30, 42, 48, 54]).slice(0, 3);
  const odd = [15, 21, 27, 33, 39, 45][randInt(0, 5)];
  return { items: shuffle([...evens, odd]), answer: odd, rule: `${odd} is odd; the other three are even multiples of 6.` };
}

function OddOneOutArena({
  game,
  autoStart = false,
}: {
  game: OxyainGame;
  autoStart?: boolean;
}) {
  const { recordGameSession } = useOxyain();
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [puzzle, setPuzzle] = useState<OddPuzzle>(() => generateOddPuzzle(0));
  const [selected, setSelected] = useState<number | null>(null);
  const [earnedXp, setEarnedXp] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  const start = useCallback(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setRound(0); setScore(0); setStreak(0); setBestStreak(0); setCorrectCount(0);
    setSelected(null); setPuzzle(generateOddPuzzle(0)); setPhase("playing");
  }, []);

  const answer = (choice: number) => {
    if (selected !== null) return;
    setSelected(choice);
    const ok = choice === puzzle.answer;
    const nextStreak = ok ? streak + 1 : 0;
    const nextScore = ok ? score + 100 + streak * 25 : score;
    const nextBest = Math.max(bestStreak, nextStreak);
    const nextCorrect = ok ? correctCount + 1 : correctCount;
    if (ok) {
      soundFX.playCorrectBoost(nextStreak);
      setScore(nextScore); setStreak(nextStreak); setBestStreak(nextBest); setCorrectCount(nextCorrect);
    } else {
      soundFX.playWrongStumble(); setStreak(0);
    }
    timerRef.current = window.setTimeout(() => {
      const nextRound = round + 1;
      if (nextRound >= TOTAL_PUZZLE_ROUNDS) {
        const xp = Math.max(50, Math.round(game.xpReward * 0.5 + nextCorrect * 18));
        setEarnedXp(xp); setPhase("finished");
        void recordGameSession({
          slug: game.slug, mode: "drill", score: nextScore,
          accuracy: Math.round((nextCorrect / TOTAL_PUZZLE_ROUNDS) * 100),
          bestStreak: nextBest, xpEarned: xp,
        });
      } else {
        setRound(nextRound); setSelected(null); setPuzzle(generateOddPuzzle(nextRound));
      }
    }, 1250);
  };

  if (phase === "ready") {
    return (
      <div className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
        <p className="text-[0.9375rem] text-[var(--ios-label-secondary)] max-w-md mx-auto">{game.description}</p>
        <button type="button" onClick={start} className="ios-touch inline-flex items-center justify-center gap-2 rounded-full bg-[var(--ios-accent)] text-white font-semibold px-8 min-h-[48px] cursor-pointer">
          <SFPlayIcon className="w-4 h-4" /><span>Start Game</span>
        </button>
      </div>
    );
  }
  if (phase === "finished") {
    return <FinishCard title="Classification Done" score={score} secondaryLabel="Accuracy" secondaryValue={`${Math.round((correctCount / TOTAL_PUZZLE_ROUNDS) * 100)}%`} earnedXp={earnedXp} onRestart={start} />;
  }
  return (
    <div className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 sm:p-7 space-y-6">
      <div className="flex items-center justify-between text-[0.875rem] font-semibold">
        <span className="text-[var(--ios-label-secondary)] tabular-nums">Round {round + 1} / {TOTAL_PUZZLE_ROUNDS}</span>
        <div className="flex items-center gap-3 tabular-nums">
          <span className="inline-flex items-center gap-1 text-[var(--ios-orange)]"><SFFlameIcon className="w-4 h-4" />{streak}×</span>
          <span className="text-[var(--ios-label)]">{score} pts</span>
        </div>
      </div>
      <p className="text-center text-[1rem] font-semibold text-[var(--ios-label)]">Which number does not belong?</p>
      <div className="grid grid-cols-2 gap-3.5 max-w-md mx-auto">
        {puzzle.items.map((opt) => {
          const isPicked = selected === opt;
          const isRight = opt === puzzle.answer;
          let tone = "bg-[var(--ios-elevated-secondary)] border-[var(--ios-glass-border)] text-[var(--ios-label)] hover:border-[var(--ios-accent)]";
          if (selected !== null) {
            if (isRight) tone = "bg-[var(--ios-green)]/20 border-[var(--ios-green)] text-[var(--ios-green)]";
            else if (isPicked) tone = "bg-[var(--ios-red)]/20 border-[var(--ios-red)] text-[var(--ios-red)]";
            else tone = "bg-[var(--ios-elevated-secondary)]/50 border-[var(--ios-glass-border)] text-[var(--ios-label-tertiary)]";
          }
          return (
            <button key={opt} type="button" disabled={selected !== null} onClick={() => answer(opt)} className={`min-h-[72px] rounded-2xl border font-mono text-[1.5rem] font-extrabold tabular-nums transition-all ios-spring active:scale-[0.97] cursor-pointer ${tone}`}>
              {opt}
            </button>
          );
        })}
      </div>
      {selected !== null && (
        <p className="rounded-xl bg-[var(--ios-elevated-secondary)]/70 px-4 py-2.5 text-center text-[0.875rem] font-medium text-[var(--ios-label-secondary)]">{puzzle.rule}</p>
      )}
    </div>
  );
}

// ============================================================
// MISSING OPERATOR ARENA (a [?] b = result)
// ============================================================
type OpSymbol = "+" | "−" | "×" | "÷";
interface OperatorPuzzle {
  a: number;
  b: number;
  result: number;
  answer: OpSymbol;
}

const OP_LIST: OpSymbol[] = ["+", "−", "×", "÷"];

function generateOperatorPuzzle(): OperatorPuzzle {
  const op = OP_LIST[randInt(0, 3)];
  if (op === "+") {
    const a = randInt(8, 35); const b = randInt(4, 29);
    return { a, b, result: a + b, answer: "+" };
  }
  if (op === "−") {
    const b = randInt(4, 24); const result = randInt(5, 32);
    return { a: b + result, b, result, answer: "−" };
  }
  if (op === "×") {
    const a = randInt(3, 12); const b = randInt(3, 11);
    return { a, b, result: a * b, answer: "×" };
  }
  const b = randInt(2, 9); const result = randInt(3, 12);
  return { a: b * result, b, result, answer: "÷" };
}

const TOTAL_OP_ROUNDS = 10;

function MissingOperatorArena({
  game,
  autoStart = false,
}: {
  game: OxyainGame;
  autoStart?: boolean;
}) {
  const { recordGameSession } = useOxyain();
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [puzzle, setPuzzle] = useState<OperatorPuzzle>(() => generateOperatorPuzzle());
  const [selected, setSelected] = useState<OpSymbol | null>(null);
  const [earnedXp, setEarnedXp] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  const start = useCallback(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setRound(0); setScore(0); setStreak(0); setBestStreak(0); setCorrectCount(0);
    setSelected(null); setPuzzle(generateOperatorPuzzle()); setPhase("playing");
  }, []);

  const answer = (choice: OpSymbol) => {
    if (selected !== null) return;
    setSelected(choice);
    const ok = choice === puzzle.answer;
    const nextStreak = ok ? streak + 1 : 0;
    const nextScore = ok ? score + 90 + streak * 20 : score;
    const nextBest = Math.max(bestStreak, nextStreak);
    const nextCorrect = ok ? correctCount + 1 : correctCount;
    if (ok) {
      soundFX.playCorrectBoost(nextStreak);
      setScore(nextScore); setStreak(nextStreak); setBestStreak(nextBest); setCorrectCount(nextCorrect);
    } else {
      soundFX.playWrongStumble(); setStreak(0);
    }
    timerRef.current = window.setTimeout(() => {
      const nextRound = round + 1;
      if (nextRound >= TOTAL_OP_ROUNDS) {
        const xp = Math.max(50, Math.round(game.xpReward * 0.45 + nextCorrect * 14));
        setEarnedXp(xp); setPhase("finished");
        void recordGameSession({
          slug: game.slug, mode: "drill", score: nextScore,
          accuracy: Math.round((nextCorrect / TOTAL_OP_ROUNDS) * 100),
          bestStreak: nextBest, xpEarned: xp,
        });
      } else {
        setRound(nextRound); setSelected(null); setPuzzle(generateOperatorPuzzle());
      }
    }, 650);
  };

  if (phase === "ready") {
    return (
      <div className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
        <p className="font-mono text-[1.75rem] font-extrabold text-[var(--ios-label)]">
          8 <span className="text-[var(--ios-accent)]">?</span> 4 = 32
        </p>
        <p className="text-[0.9375rem] text-[var(--ios-label-secondary)] max-w-md mx-auto">{game.description}</p>
        <button type="button" onClick={start} className="ios-touch inline-flex items-center justify-center gap-2 rounded-full bg-[var(--ios-accent)] text-white font-semibold px-8 min-h-[48px] cursor-pointer">
          <SFPlayIcon className="w-4 h-4" /><span>Start Game</span>
        </button>
      </div>
    );
  }
  if (phase === "finished") {
    return <FinishCard title="Equations Cleared" score={score} secondaryLabel="Accuracy" secondaryValue={`${Math.round((correctCount / TOTAL_OP_ROUNDS) * 100)}%`} earnedXp={earnedXp} onRestart={start} />;
  }
  return (
    <div className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 sm:p-7 space-y-6">
      <div className="flex items-center justify-between text-[0.875rem] font-semibold">
        <span className="text-[var(--ios-label-secondary)] tabular-nums">Equation {round + 1} / {TOTAL_OP_ROUNDS}</span>
        <div className="flex items-center gap-3 tabular-nums">
          <span className="inline-flex items-center gap-1 text-[var(--ios-orange)]"><SFFlameIcon className="w-4 h-4" />{streak}×</span>
          <span className="text-[var(--ios-label)]">{score} pts</span>
        </div>
      </div>
      <div className="flex items-center justify-center gap-3 sm:gap-4 py-5 font-mono text-[2rem] sm:text-[2.5rem] font-extrabold tabular-nums text-[var(--ios-label)]">
        <span>{puzzle.a}</span>
        <span className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl bg-[var(--ios-accent-tint)] border-2 border-[var(--ios-accent)] text-[var(--ios-accent)] inline-flex items-center justify-center">
          {selected !== null ? puzzle.answer : "?"}
        </span>
        <span>{puzzle.b}</span>
        <span className="text-[var(--ios-label-tertiary)]">=</span>
        <span>{puzzle.result}</span>
      </div>
      <div className="grid grid-cols-4 gap-3 max-w-md mx-auto">
        {OP_LIST.map((op) => {
          const isPicked = selected === op;
          const isRight = op === puzzle.answer;
          let tone = "bg-[var(--ios-elevated-secondary)] border-[var(--ios-glass-border)] text-[var(--ios-label)] hover:border-[var(--ios-accent)]";
          if (selected !== null) {
            if (isRight) tone = "bg-[var(--ios-green)]/20 border-[var(--ios-green)] text-[var(--ios-green)]";
            else if (isPicked) tone = "bg-[var(--ios-red)]/20 border-[var(--ios-red)] text-[var(--ios-red)]";
            else tone = "bg-[var(--ios-elevated-secondary)]/50 border-[var(--ios-glass-border)] text-[var(--ios-label-tertiary)]";
          }
          return (
            <button key={op} type="button" disabled={selected !== null} onClick={() => answer(op)} className={`min-h-[64px] rounded-2xl border font-mono text-[1.75rem] font-extrabold transition-all ios-spring active:scale-95 cursor-pointer ${tone}`}>
              {op}
            </button>
          );
        })}
      </div>
    </div>
  );
}
// ============================================================
// LETTER MEMORY TASK (3-Back Sliding Window Test)
// ============================================================
const LMT_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // Excluded I & O to avoid visual ambiguity
const LMT_WINDOW = 3;
const LMT_STIMULUS_MS = 2000;
const LMT_FEEDBACK_MS = 1100;

function pickNextLetter(history: string[]): string {
  // Once we have 3 letters in history, ~45% chance to pick one of the last 3
  if (history.length >= LMT_WINDOW && Math.random() < 0.45) {
    const lastThree = history.slice(-LMT_WINDOW);
    return lastThree[Math.floor(Math.random() * lastThree.length)];
  }
  return LMT_ALPHABET[Math.floor(Math.random() * LMT_ALPHABET.length)];
}

function LetterMemoryTaskArena({
  game,
  autoStart = false,
}: {
  game: OxyainGame;
  autoStart?: boolean;
}) {
  const { recordGameSession } = useOxyain();
  const [gameActive, setGameActive] = useState(autoStart);
  const [history, setHistory] = useState<string[]>([]);
  const [currentLetter, setCurrentLetter] = useState<string>(() =>
    autoStart ? pickNextLetter([]) : "?",
  );
  const [turnId, setTurnId] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [streak, setStreak] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [stageFlash, setStageFlash] = useState<"none" | "correct" | "wrong">("none");
  const [feedback, setFeedback] = useState<{
    kind: "info" | "correct" | "wrong";
    text: string;
  }>(() =>
    autoStart
      ? { kind: "info", text: "Remember this letter..." }
      : { kind: "info", text: "Press Start to begin" },
  );
  const [finishedSummary, setFinishedSummary] = useState<{
    correct: number;
    total: number;
    accuracy: number;
    xp: number;
  } | null>(null);

  const advanceTimerRef = useRef<number | null>(null);
  const stimulusTimerRef = useRef<number | null>(null);
  const historyRef = useRef<string[]>([]);
  const gameActiveRef = useRef(autoStart);
  const isLockedRef = useRef(false);

  useEffect(() => {
    historyRef.current = history;
  }, [history]);

  useEffect(() => {
    gameActiveRef.current = gameActive;
  }, [gameActive]);

  useEffect(() => {
    isLockedRef.current = isLocked;
  }, [isLocked]);

  const clearAdvanceTimer = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    if (stimulusTimerRef.current !== null) {
      window.clearTimeout(stimulusTimerRef.current);
      stimulusTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearAdvanceTimer, [clearAdvanceTimer]);

  const advanceTurn = useCallback((nextHistory: string[]) => {
    const nextLetter = pickNextLetter(nextHistory);
    setIsLocked(false);
    setStageFlash("none");
    setCurrentLetter(nextLetter);
    setTurnId((t) => t + 1);

    if (nextHistory.length < LMT_WINDOW) {
      setFeedback({ kind: "info", text: "Remember this letter..." });
    } else {
      setFeedback({ kind: "info", text: "Was this in the last 3 letters?" });
    }
  }, []);

  const startGame = useCallback(() => {
    clearAdvanceTimer();
    const empty: string[] = [];
    historyRef.current = empty;
    setHistory(empty);
    setTotalQuestions(0);
    setCorrectAnswers(0);
    setStreak(0);
    setIsLocked(false);
    setFinishedSummary(null);
    setGameActive(true);
    gameActiveRef.current = true;
    advanceTurn(empty);
  }, [advanceTurn, clearAdvanceTimer]);

  const handleWarmupNext = useCallback(() => {
    if (!gameActive || history.length >= LMT_WINDOW) return;
    const nextHistory = [...history, currentLetter];
    historyRef.current = nextHistory;
    setHistory(nextHistory);
    advanceTurn(nextHistory);
  }, [advanceTurn, currentLetter, gameActive, history]);

  const handleGuess = useCallback(
    (userSaidYes: boolean) => {
      if (!gameActive || isLocked || history.length < LMT_WINDOW) return;
      clearAdvanceTimer();
      setIsLocked(true);
      isLockedRef.current = true;

      const lastThree = history.slice(-LMT_WINDOW);
      const isMatch = lastThree.includes(currentLetter);
      const isCorrect = userSaidYes === isMatch;

      const nextTotal = totalQuestions + 1;
      const nextCorrect = isCorrect ? correctAnswers + 1 : correctAnswers;
      const nextStreak = isCorrect ? streak + 1 : 0;

      setTotalQuestions(nextTotal);
      setCorrectAnswers(nextCorrect);
      setStreak(nextStreak);

      if (isCorrect) {
        setStageFlash("correct");
        setFeedback({
          kind: "correct",
          text: `Correct! (Last 3: ${lastThree.join(", ")})`,
        });
        soundFX.playCorrectBoost(nextStreak);
      } else {
        setStageFlash("wrong");
        setFeedback({
          kind: "wrong",
          text: `Incorrect — Last 3 were: ${lastThree.join(", ")}`,
        });
        soundFX.playWrongStumble();
      }

      // Push current letter into history so the sliding window moves forward
      const nextHistory = [...history, currentLetter];
      historyRef.current = nextHistory;
      setHistory(nextHistory);

      // Pause briefly to show result, then automatically show the next letter
      advanceTimerRef.current = window.setTimeout(() => {
        if (gameActiveRef.current) {
          advanceTurn(historyRef.current);
        }
      }, LMT_FEEDBACK_MS);
    },
    [
      advanceTurn,
      clearAdvanceTimer,
      correctAnswers,
      currentLetter,
      gameActive,
      history,
      isLocked,
      streak,
      totalQuestions,
    ],
  );

  // 2-second stimulus timeline: auto-advance warm-up letters or mark trial timed out
  useEffect(() => {
    if (!gameActive || finishedSummary || isLocked) return;

    if (stimulusTimerRef.current !== null) {
      window.clearTimeout(stimulusTimerRef.current);
      stimulusTimerRef.current = null;
    }

    stimulusTimerRef.current = window.setTimeout(() => {
      if (!gameActiveRef.current || isLockedRef.current) return;

      if (history.length < LMT_WINDOW) {
        const nextHistory = [...historyRef.current, currentLetter];
        historyRef.current = nextHistory;
        setHistory(nextHistory);
        advanceTurn(nextHistory);
      } else {
        setIsLocked(true);
        isLockedRef.current = true;

        const lastThree = historyRef.current.slice(-LMT_WINDOW);
        setTotalQuestions((t) => t + 1);
        setStreak(0);
        setStageFlash("wrong");
        setFeedback({
          kind: "wrong",
          text: `Time's up! — Last 3 were: ${lastThree.join(", ")}`,
        });
        soundFX.playWrongStumble();

        const nextHistory = [...historyRef.current, currentLetter];
        historyRef.current = nextHistory;
        setHistory(nextHistory);

        advanceTimerRef.current = window.setTimeout(() => {
          if (gameActiveRef.current) {
            advanceTurn(historyRef.current);
          }
        }, LMT_FEEDBACK_MS);
      }
    }, LMT_STIMULUS_MS);

    return () => {
      if (stimulusTimerRef.current !== null) {
        window.clearTimeout(stimulusTimerRef.current);
        stimulusTimerRef.current = null;
      }
    };
  }, [advanceTurn, currentLetter, finishedSummary, gameActive, history.length, isLocked, turnId]);

  const handleFinishSession = useCallback(() => {
    if (totalQuestions === 0) return;
    clearAdvanceTimer();
    setGameActive(false);
    gameActiveRef.current = false;
    const accuracy = Math.round((correctAnswers / totalQuestions) * 100);
    const xp = Math.max(
      25,
      Math.round(game.xpReward * 0.35 + correctAnswers * 3),
    );
    setFinishedSummary({
      correct: correctAnswers,
      total: totalQuestions,
      accuracy,
      xp,
    });
    void recordGameSession({
      slug: game.slug,
      mode: "drill",
      score: correctAnswers,
      accuracy,
      xpEarned: xp,
    });
  }, [clearAdvanceTimer, correctAnswers, game.slug, game.xpReward, recordGameSession, totalQuestions]);

  // Keyboard shortcuts matching the 3-back reference:
  // Ready: Enter/Space = Start | Warmup: Space/Enter/ArrowRight = Next | Test: Y/ArrowLeft = Yes, N/ArrowRight = No
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (finishedSummary) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          startGame();
        }
        return;
      }

      if (!gameActive) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          startGame();
        }
        return;
      }

      if (history.length < LMT_WINDOW) {
        if (e.key === " " || e.key === "Enter" || e.key === "ArrowRight") {
          e.preventDefault();
          handleWarmupNext();
        }
      } else if (!isLocked) {
        const key = e.key.toLowerCase();
        if (key === "y" || e.key === "ArrowLeft") {
          e.preventDefault();
          handleGuess(true);
        } else if (key === "n" || e.key === "ArrowRight") {
          e.preventDefault();
          handleGuess(false);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [finishedSummary, gameActive, handleGuess, handleWarmupNext, history.length, isLocked, startGame]);

  if (finishedSummary) {
    return (
      <div className="mx-auto w-full max-w-[480px] rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4 sm:p-8 text-center space-y-5 shadow-2xl">
        <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--ios-accent-tint)] text-[var(--ios-accent)]">
          <SFTrophyIcon className="w-7 h-7" />
        </span>
        <div>
          <h2 className="font-display text-[1.5rem] font-bold tracking-tight text-[var(--ios-label)]">
            Session Complete
          </h2>
          <p className="mt-1 text-[0.9375rem] text-[var(--ios-label-secondary)]">
            +{finishedSummary.xp} XP added to your profile.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-[var(--ios-elevated-secondary)] p-3 border border-[var(--ios-glass-border)]">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-wide text-[var(--ios-label-tertiary)]">
              Score
            </p>
            <p className="mt-1 text-[1.25rem] font-extrabold tabular-nums text-[var(--ios-label)]">
              {finishedSummary.correct} / {finishedSummary.total}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--ios-elevated-secondary)] p-3 border border-[var(--ios-glass-border)]">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-wide text-[var(--ios-label-tertiary)]">
              Accuracy
            </p>
            <p className="mt-1 text-[1.25rem] font-extrabold tabular-nums text-[var(--ios-accent)]">
              {finishedSummary.accuracy}%
            </p>
          </div>
          <div className="rounded-xl bg-[var(--ios-elevated-secondary)] p-3 border border-[var(--ios-glass-border)]">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-wide text-[var(--ios-label-tertiary)]">
              XP
            </p>
            <p className="mt-1 text-[1.25rem] font-extrabold tabular-nums text-[#22c55e]">
              +{finishedSummary.xp}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={startGame}
          className="oxyain-btn-play ios-touch w-full text-[0.9375rem] min-h-[48px] cursor-pointer"
        >
          <SFArrowCounterClockwiseIcon className="w-4 h-4" />
          <span>Play Again</span>
        </button>
      </div>
    );
  }

  const accuracy =
    totalQuestions === 0 ? 0 : Math.round((correctAnswers / totalQuestions) * 100);
  // Note: during feedback lock we already pushed currentLetter into history,
  // so check history length excluding the just-pushed letter for UI mode.
  const isWarmupPhase = !isLocked && history.length < LMT_WINDOW;
  const isTestPhase = gameActive && (!isWarmupPhase);

  const stepBadgeText = !gameActive
    ? "Ready"
    : isWarmupPhase
    ? `Memorize (${history.length + 1} of ${LMT_WINDOW})`
    : `Trial #${isLocked ? totalQuestions : totalQuestions + 1}`;

  return (
    <div className="mx-auto w-full max-w-[480px] rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4 sm:p-8 text-center shadow-2xl">
      {/* Header */}
      <div className="mb-6">
        <h2 className="font-display text-[1.5rem] font-bold tracking-tight text-[var(--ios-accent)] mb-1.5">
          {game.title}
        </h2>
        <p className="text-[0.875rem] text-[var(--ios-label-secondary)] leading-relaxed">
          Decide whether the current letter appeared among the{" "}
          <strong className="text-[var(--ios-label)]">last 3 letters</strong>{" "}
          shown before it.
        </p>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-3 gap-3 rounded-xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] p-3 mb-7">
        <div>
          <span className="block text-[0.6875rem] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
            Score
          </span>
          <strong className="text-[1.25rem] font-bold tabular-nums text-[var(--ios-label)]">
            {correctAnswers} / {totalQuestions}
          </strong>
        </div>
        <div>
          <span className="block text-[0.6875rem] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
            Accuracy
          </span>
          <strong className="text-[1.25rem] font-bold tabular-nums text-[var(--ios-label)]">
            {accuracy}%
          </strong>
        </div>
        <div>
          <span className="block text-[0.6875rem] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
            Streak
          </span>
          <strong className="text-[1.25rem] font-bold tabular-nums text-[var(--ios-label)]">
            {streak}
          </strong>
        </div>
      </div>

      {/* 2-Second Stimulus Timeline Bar */}
      {gameActive && (
        <div
          aria-hidden="true"
          className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ios-elevated-secondary)] mb-3"
        >
          {!isLocked && (
            <div
              key={`lmt-timer-${turnId}`}
              className="h-full w-full origin-left bg-[#FF9F0A] rounded-full animate-[oxyain-countdown-shrink_2000ms_linear_forwards]"
            />
          )}
        </div>
      )}

      {/* Main Letter Stage */}
      <div
        className={`relative h-[180px] rounded-2xl bg-[var(--ios-elevated-secondary)] border-2 flex flex-col items-center justify-center mb-6 transition-colors duration-200 ${
          stageFlash === "correct"
            ? "border-[#22c55e]"
            : stageFlash === "wrong"
            ? "border-[#ef4444]"
            : "border-[var(--ios-glass-border)]"
        }`}
      >
        <span className="absolute top-3 right-3.5 text-[0.75rem] font-semibold bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-2.5 py-0.5 rounded-full text-[var(--ios-label-secondary)]">
          {stepBadgeText}
        </span>

        <div
          key={`lmt-letter-${turnId}`}
          className="text-[5rem] leading-none font-extrabold tracking-[2px] select-none text-[var(--ios-label)] transition-transform duration-200"
        >
          {currentLetter}
        </div>

        <div
          className={`min-h-[1.5rem] mt-2 text-[0.875rem] font-semibold ${
            feedback.kind === "correct"
              ? "text-[#22c55e]"
              : feedback.kind === "wrong"
              ? "text-[#ef4444]"
              : "text-[var(--ios-accent)]"
          }`}
        >
          {feedback.text}
        </div>
      </div>

      {/* Controls */}
      <div className="flex gap-3.5 justify-center">
        {!gameActive && (
          <button
            type="button"
            onClick={startGame}
            className="flex-1 min-h-[50px] px-5 rounded-[10px] bg-[var(--ios-accent)] hover:brightness-110 text-white font-bold text-[1rem] transition-all active:scale-[0.97] cursor-pointer"
          >
            Start Task
          </button>
        )}

        {gameActive && isWarmupPhase && (
          <button
            type="button"
            onClick={handleWarmupNext}
            className="flex-1 min-h-[50px] px-5 rounded-[10px] bg-[var(--ios-accent)] hover:brightness-110 text-white font-bold text-[1rem] transition-all active:scale-[0.97] cursor-pointer"
          >
            Next Letter
          </button>
        )}

        {isTestPhase && (
          <>
            <button
              type="button"
              disabled={isLocked}
              onClick={() => handleGuess(true)}
              className="flex-1 min-h-[50px] px-4 rounded-[10px] bg-[#22c55e] hover:bg-[#16a34a] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-[1rem] transition-all active:scale-[0.97] cursor-pointer"
            >
              Yes (Match)
            </button>
            <button
              type="button"
              disabled={isLocked}
              onClick={() => handleGuess(false)}
              className="flex-1 min-h-[50px] px-4 rounded-[10px] bg-[#ef4444] hover:bg-[#dc2626] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-[1rem] transition-all active:scale-[0.97] cursor-pointer"
            >
              No (New)
            </button>
          </>
        )}
      </div>

      {/* Footer Actions */}
      <div className="mt-6 pt-4 border-t border-[var(--ios-glass-border)] flex flex-wrap items-center justify-between gap-2 text-[0.75rem] sm:text-[0.8rem] text-[var(--ios-label-secondary)]">
        <span>
          Keys: <strong className="text-[var(--ios-label)]">Y</strong> = Yes,{" "}
          <strong className="text-[var(--ios-label)]">N</strong> = No,{" "}
          <strong className="text-[var(--ios-label)]">Space</strong> = Next
        </span>
        {gameActive && (
          <div className="flex items-center gap-3">
            {totalQuestions > 0 && (
              <button
                type="button"
                onClick={handleFinishSession}
                className="underline hover:text-[var(--ios-label)] cursor-pointer"
              >
                Finish &amp; Save
              </button>
            )}
            <button
              type="button"
              onClick={startGame}
              className="underline hover:text-[var(--ios-label)] cursor-pointer"
            >
              Restart
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
// BACKWARD SPAN GAME (Digits / Letters / Mixed, 3 Lives)
// ============================================================
type BackwardSpanMode = "digits" | "letters" | "mixed";
type BackwardSpanPhase = "idle" | "showing" | "input" | "feedback" | "gameover";

const BACKWARD_SPAN_POOLS: Record<BackwardSpanMode, string> = {
  digits: "0123456789",
  letters: "ABCDEFGHJKLMNPQRSTUVWXYZ", // Omitted I and O to avoid confusion with 1 and 0
  mixed: "23456789ABCDEFGHJKLMNPQRSTUVWXYZ",
};

const BACKWARD_SHOW_MS = 850;
const BACKWARD_GAP_MS = 250;
const BACKWARD_BEST_KEY = "backward_span_best";

function generateBackwardSpanSequence(
  length: number,
  mode: BackwardSpanMode,
): string[] {
  const pool = BACKWARD_SPAN_POOLS[mode];
  const seq: string[] = [];
  for (let i = 0; i < length; i += 1) {
    let next = "";
    do {
      next = pool[Math.floor(Math.random() * pool.length)];
    } while (seq.length > 0 && next === seq[seq.length - 1]);
    seq.push(next);
  }
  return seq;
}

function BackwardSpanArena({
  game,
  autoStart = false,
}: {
  game: OxyainGame;
  autoStart?: boolean;
}) {
  const { recordGameSession } = useOxyain();

  const [mode, setMode] = useState<BackwardSpanMode>("digits");
  const [spanLength, setSpanLength] = useState(3);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [bestSpan, setBestSpan] = useState(0);
  const [phase, setPhase] = useState<BackwardSpanPhase>("idle");
  const [symbol, setSymbol] = useState("?");
  const [symbolKey, setSymbolKey] = useState(0);
  const [badge, setBadge] = useState("Ready");
  const [progressPct, setProgressPct] = useState(0);
  const [status, setStatus] = useState<{
    text: string;
    tone: "info" | "good" | "bad" | "warn";
  }>({ text: "Choose a mode and press Start", tone: "info" });
  const [stageFlash, setStageFlash] = useState<"none" | "correct" | "wrong">("none");
  const [answerText, setAnswerText] = useState("");
  const [comparison, setComparison] = useState<{
    forward: string;
    expected: string;
    entered: string;
  } | null>(null);
  const [earnedXp, setEarnedXp] = useState(0);

  const sequenceRef = useRef<string[]>([]);
  const timersRef = useRef<number[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const autoStartedRef = useRef(false);

  // Hydrate persisted best span on client mount
  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem(BACKWARD_BEST_KEY) || 0);
      if (Number.isFinite(saved) && saved > 0) {
        queueMicrotask(() => setBestSpan(saved));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const showSymbol = useCallback((char: string) => {
    setSymbol(char);
    setSymbolKey((k) => k + 1);
  }, []);

  const startRound = useCallback(
    (nextSpan: number, targetMode: BackwardSpanMode) => {
      clearTimers();
      const seq = generateBackwardSpanSequence(nextSpan, targetMode);
      sequenceRef.current = seq;

      setPhase("showing");
      setStageFlash("none");
      setComparison(null);
      setAnswerText("");
      setBadge(`Span: ${nextSpan}`);
      setProgressPct(0);
      showSymbol("•");
      setStatus({ text: "Get ready...", tone: "info" });

      let delay = 650;

      seq.forEach((char, idx) => {
        const showTimer = window.setTimeout(() => {
          showSymbol(char);
          setStatus({
            text: `Item ${idx + 1} of ${nextSpan}`,
            tone: "info",
          });
          setProgressPct(((idx + 1) / nextSpan) * 100);
        }, delay);
        timersRef.current.push(showTimer);

        const blankTimer = window.setTimeout(() => {
          showSymbol("");
        }, delay + BACKWARD_SHOW_MS);
        timersRef.current.push(blankTimer);

        delay += BACKWARD_SHOW_MS + BACKWARD_GAP_MS;
      });

      const inputTimer = window.setTimeout(() => {
        setPhase("input");
        showSymbol("↺");
        setBadge("Your Turn");
        setStatus({
          text: `Type all ${nextSpan} items in REVERSE order`,
          tone: "info",
        });
        window.requestAnimationFrame(() => inputRef.current?.focus());
      }, delay);
      timersRef.current.push(inputTimer);
    },
    [clearTimers, showSymbol],
  );

  const startNewGame = useCallback(
    (targetMode: BackwardSpanMode = mode) => {
      clearTimers();
      setMode(targetMode);
      setSpanLength(3);
      setScore(0);
      setLives(3);
      setEarnedXp(0);
      setStageFlash("none");
      setComparison(null);
      startRound(3, targetMode);
    },
    [clearTimers, mode, startRound],
  );

  // Auto-start once if navigated directly from game card
  useEffect(() => {
    if (autoStart && !autoStartedRef.current) {
      autoStartedRef.current = true;
      queueMicrotask(() => startNewGame(mode));
    }
  }, [autoStart, mode, startNewGame]);

  const checkAnswer = useCallback(() => {
    if (phase !== "input") return;

    const userRaw = answerText.replace(/\s+/g, "").toUpperCase();
    if (!userRaw) {
      setStatus({ text: "Enter the reversed sequence first", tone: "warn" });
      inputRef.current?.focus();
      return;
    }

    setPhase("feedback");

    const seq = sequenceRef.current;
    const expected = [...seq].reverse().join("");
    const forward = seq.join("");
    const isCorrect = userRaw === expected;

    setComparison({ forward, expected, entered: userRaw });

    if (isCorrect) {
      const nextScore = score + spanLength * 10;
      const nextSpan = spanLength + 1;
      setScore(nextScore);
      setSpanLength(nextSpan);

      if (spanLength > bestSpan) {
        setBestSpan(spanLength);
        try {
          window.localStorage.setItem(BACKWARD_BEST_KEY, String(spanLength));
        } catch {
          // ignore storage errors
        }
      }

      soundFX.playCorrectBoost(spanLength - 2);
      setStageFlash("correct");
      showSymbol("✓");
      setStatus({
        text: `Correct! Moving to span ${nextSpan}...`,
        tone: "good",
      });

      timersRef.current.push(
        window.setTimeout(() => startRound(nextSpan, mode), 1500),
      );
    } else {
      const nextLives = lives - 1;
      setLives(nextLives);
      soundFX.playWrongStumble();
      setStageFlash("wrong");
      showSymbol("✕");

      if (nextLives <= 0) {
        setPhase("gameover");
        setBadge("Game Over");
        const xp =
          score > 0 ? Math.max(30, Math.round(game.xpReward * 0.4 + score / 4)) : 10;
        setEarnedXp(xp);
        setStatus({
          text: `Out of lives! Final score: ${score} (+${xp} XP)`,
          tone: "bad",
        });
        void recordGameSession({
          slug: game.slug,
          mode: "drill",
          score,
          bestStreak: Math.max(bestSpan, 0),
          xpEarned: xp,
        });
      } else {
        setStatus({
          text: `Not quite. ${nextLives} ${nextLives === 1 ? "life" : "lives"} left — retrying span ${spanLength}...`,
          tone: "bad",
        });
        timersRef.current.push(
          window.setTimeout(() => startRound(spanLength, mode), 1900),
        );
      }
    }
  }, [
    answerText,
    bestSpan,
    game.slug,
    game.xpReward,
    lives,
    mode,
    phase,
    recordGameSession,
    score,
    showSymbol,
    spanLength,
    startRound,
  ]);

  const handleModeSelect = (nextMode: BackwardSpanMode) => {
    setMode(nextMode);
    if (phase !== "idle") {
      startNewGame(nextMode);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[500px] rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 sm:p-8 text-center shadow-2xl">
      {/* Header */}
      <header className="mb-5">
        <h2 className="font-display text-[1.5rem] sm:text-[1.65rem] font-extrabold text-[var(--ios-accent)] mb-1.5">
          {game.title}
        </h2>
        <p className="text-[0.875rem] text-[var(--ios-label-secondary)] leading-relaxed">
          Memorize the randomized sequence shown one by one, then type it{" "}
          <strong className="text-[var(--ios-label)]">in reverse order</strong>.
        </p>
      </header>

      {/* Mode Selector */}
      <div className="flex gap-2 justify-center mb-5">
        {(
          [
            { id: "digits", label: "Digits (0–9)" },
            { id: "letters", label: "Letters (A–Z)" },
            { id: "mixed", label: "Mixed" },
          ] as Array<{ id: BackwardSpanMode; label: string }>
        ).map((m) => {
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => handleModeSelect(m.id)}
              className={`flex-1 min-h-[38px] px-1.5 sm:px-2.5 py-2 text-[0.72rem] sm:text-[0.82rem] font-semibold rounded-lg border transition-all cursor-pointer ${
                active
                  ? "bg-[var(--ios-accent-tint)] border-[var(--ios-accent)] text-[var(--ios-accent)]"
                  : "bg-[var(--ios-elevated-secondary)] border-[var(--ios-glass-border)] text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-4 gap-2 sm:gap-2.5 rounded-xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] p-3 mb-5">
        <div>
          <span className="block text-[0.65rem] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)] mb-0.5">
            Span
          </span>
          <strong className="text-[1.15rem] sm:text-[1.2rem] font-bold tabular-nums text-[var(--ios-label)]">
            {spanLength}
          </strong>
        </div>
        <div>
          <span className="block text-[0.65rem] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)] mb-0.5">
            Score
          </span>
          <strong className="text-[1.15rem] sm:text-[1.2rem] font-bold tabular-nums text-[var(--ios-label)]">
            {score}
          </strong>
        </div>
        <div>
          <span className="block text-[0.65rem] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)] mb-0.5">
            Lives
          </span>
          <strong className="text-[1.15rem] sm:text-[1.2rem] font-bold tabular-nums text-[var(--ios-label)]">
            {lives}
          </strong>
        </div>
        <div>
          <span className="block text-[0.65rem] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)] mb-0.5">
            Best
          </span>
          <strong className="text-[1.15rem] sm:text-[1.2rem] font-bold tabular-nums text-[var(--ios-label)]">
            {bestSpan}
          </strong>
        </div>
      </div>

      {/* Main Stage */}
      <div
        className={`relative h-[185px] rounded-2xl bg-[var(--ios-elevated-secondary)] border-2 flex flex-col items-center justify-center mb-5 overflow-hidden transition-colors duration-200 ${
          stageFlash === "correct"
            ? "border-[#22c55e]"
            : stageFlash === "wrong"
            ? "border-[#ef4444]"
            : "border-[var(--ios-glass-border)]"
        }`}
      >
        <div className="absolute top-0 left-0 w-full h-[5px] bg-black/15 dark:bg-white/10">
          <div
            className="h-full bg-[var(--ios-accent)] transition-[width] duration-200 ease-linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <span className="absolute top-3.5 right-3.5 text-[0.72rem] font-semibold bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] text-[var(--ios-label-secondary)] px-2.5 py-0.5 rounded-full">
          {badge}
        </span>

        <div
          key={`bs-symbol-${symbolKey}`}
          className="text-[4.25rem] sm:text-[4.5rem] font-extrabold tracking-[2px] select-none min-h-[82px] flex items-center justify-center text-[var(--ios-label)]"
        >
          {symbol}
        </div>

        <div
          className={`text-[0.875rem] font-semibold min-h-[22px] px-3 ${
            status.tone === "good"
              ? "text-[#22c55e]"
              : status.tone === "bad"
              ? "text-[#ef4444]"
              : status.tone === "warn"
              ? "text-[#f59e0b]"
              : "text-[var(--ios-accent)]"
          }`}
        >
          {status.text}
        </div>
      </div>

      {/* Answer Input */}
      {(phase === "input" || phase === "feedback") && (
        <div className="flex gap-2.5 mb-3.5">
          <input
            ref={inputRef}
            type="text"
            value={answerText}
            onChange={(e) => setAnswerText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                checkAnswer();
              }
            }}
            maxLength={spanLength}
            disabled={phase !== "input"}
            autoComplete="off"
            spellCheck={false}
            placeholder="Reverse order..."
            aria-label="Reversed sequence input"
            className="flex-1 min-h-[52px] px-3 sm:px-4 text-[1.125rem] sm:text-[1.25rem] font-bold tracking-[3px] sm:tracking-[6px] text-center uppercase rounded-xl border-2 border-[var(--ios-glass-border)] bg-[var(--ios-elevated-secondary)] text-[var(--ios-label)] outline-none focus:border-[var(--ios-accent)] disabled:opacity-50"
          />
        </div>
      )}

      {/* Controls */}
      <div className="flex gap-2.5">
        {(phase === "idle" || phase === "gameover") && (
          <button
            type="button"
            onClick={() => startNewGame(mode)}
            className="flex-1 min-h-[48px] px-5 rounded-[10px] bg-[var(--ios-accent)] hover:brightness-110 text-white font-bold text-[0.96rem] transition-all active:scale-[0.97] cursor-pointer"
          >
            {phase === "gameover" ? "Play Again" : "Start Game"}
          </button>
        )}

        {(phase === "input" || phase === "feedback") && (
          <button
            type="button"
            disabled={phase !== "input"}
            onClick={checkAnswer}
            className="flex-1 min-h-[48px] px-5 rounded-[10px] bg-[var(--ios-accent)] hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-[0.96rem] transition-all active:scale-[0.97] cursor-pointer"
          >
            Check Answer
          </button>
        )}

        {phase !== "idle" && (
          <button
            type="button"
            onClick={() => startNewGame(mode)}
            className="flex-1 min-h-[48px] px-5 rounded-[10px] bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] hover:brightness-110 text-[var(--ios-label)] font-bold text-[0.96rem] transition-all active:scale-[0.97] cursor-pointer"
          >
            Restart
          </button>
        )}
      </div>

      {/* Comparison Box */}
      {comparison && (
        <div className="mt-3.5 p-3 rounded-xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] text-[0.84rem] text-[var(--ios-label-secondary)] leading-relaxed">
          Shown:{" "}
          <strong className="text-[var(--ios-label)] tracking-[3px]">
            {comparison.forward}
          </strong>
          <br />
          Reverse:{" "}
          <strong className="text-[var(--ios-label)] tracking-[3px]">
            {comparison.expected}
          </strong>{" "}
          &nbsp;|&nbsp; You entered:{" "}
          <strong className="text-[var(--ios-label)] tracking-[3px]">
            {comparison.entered}
          </strong>
        </div>
      )}

      {phase === "gameover" && earnedXp > 0 && (
        <p className="mt-2.5 text-[0.8rem] font-semibold text-[#22c55e]">
          +{earnedXp} XP recorded to your profile
        </p>
      )}

      <p className="mt-4 text-[0.78rem] text-[var(--ios-label-tertiary)]">
        Tip: Press <strong className="text-[var(--ios-label-secondary)]">Enter</strong> to submit your reversed sequence.
      </p>
    </div>
  );
}