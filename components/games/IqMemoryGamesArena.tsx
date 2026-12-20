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
// 1. NUMBER SERIES GENERATOR
// ============================================================
interface SeriesPuzzle {
  terms: number[];
  answer: number;
  options: number[];
  rule: string;
}

function generateSeriesPuzzle(round: number): SeriesPuzzle {
  const family = round % 5;
  if (family === 0) {
    const start = randInt(2, 18);
    const step = randInt(3, 9 + Math.min(round, 6));
    const terms = Array.from({ length: 5 }, (_, i) => start + step * i);
    const answer = start + step * 5;
    return {
      terms,
      answer,
      options: makeNumericOptions(answer, Math.max(4, Math.round(step * 1.4))),
      rule: `Arithmetic rule: add +${step} each step.`,
    };
  }
  if (family === 1) {
    const start = randInt(1, 5);
    const ratio = randInt(2, 3);
    const terms = Array.from({ length: 5 }, (_, i) => start * ratio ** i);
    const answer = start * ratio ** 5;
    return {
      terms,
      answer,
      options: makeNumericOptions(answer, Math.max(8, Math.round(answer * 0.2))),
      rule: `Geometric rule: multiply by ×${ratio} each step.`,
    };
  }
  if (family === 2) {
    const start = randInt(10, 26);
    const up = randInt(4, 9);
    const down = randInt(2, up - 1);
    const terms = [start];
    for (let i = 0; i < 4; i += 1) {
      terms.push(terms[i] + (i % 2 === 0 ? up : -down));
    }
    const answer = terms[4] + up;
    return {
      terms,
      answer,
      options: makeNumericOptions(answer, Math.max(4, up)),
      rule: `Alternating rule: +${up}, then −${down}.`,
    };
  }
  if (family === 3) {
    const start = randInt(2, 12);
    const firstStep = randInt(1, 4);
    const terms = [start];
    for (let i = 0; i < 4; i += 1) {
      terms.push(terms[i] + firstStep + i);
    }
    const nextStep = firstStep + 4;
    const answer = terms[4] + nextStep;
    return {
      terms,
      answer,
      options: makeNumericOptions(answer, Math.max(4, nextStep)),
      rule: `Growing step: +${firstStep}, +${firstStep + 1}, +${firstStep + 2}, +${firstStep + 3}, +${nextStep}.`,
    };
  }
  const a = randInt(1, 5);
  const b = randInt(2, 6);
  const terms = [a, b];
  for (let i = 2; i < 5; i += 1) {
    terms.push(terms[i - 1] + terms[i - 2]);
  }
  const answer = terms[4] + terms[3];
  return {
    terms,
    answer,
    options: makeNumericOptions(answer, Math.max(5, Math.round(answer * 0.2))),
    rule: "Fibonacci rule: each term is the sum of the previous two.",
  };
}

// ============================================================
// 2. NUMERICAL MATRIX GENERATOR (3x3)
// ============================================================
interface MatrixPuzzle {
  grid: Array<number | null>;
  answer: number;
  options: number[];
  rule: string;
}

function generateMatrixPuzzle(round: number): MatrixPuzzle {
  const family = round % 4;
  const rows: number[][] = [];
  let rule = "";

  if (family === 0) {
    for (let r = 0; r < 3; r += 1) {
      const a = randInt(3, 15);
      const b = randInt(2, 14);
      rows.push([a, b, a + b]);
    }
    rule = "Row sum rule: Column 1 + Column 2 = Column 3.";
  } else if (family === 1) {
    for (let r = 0; r < 3; r += 1) {
      const a = randInt(2, 9);
      const b = randInt(2, 9);
      rows.push([a, b, a * b]);
    }
    rule = "Row product rule: Column 1 × Column 2 = Column 3.";
  } else if (family === 2) {
    const colStep = randInt(3, 9);
    const starts = [randInt(2, 10), randInt(4, 14), randInt(6, 18)];
    for (let r = 0; r < 3; r += 1) {
      rows.push(starts.map((s) => s + r * colStep));
    }
    rule = `Column rule: add +${colStep} moving down each column.`;
  } else {
    for (let r = 0; r < 3; r += 1) {
      const a = randInt(2, 10);
      const b = randInt(1, 9);
      rows.push([a, b, a * 2 + b]);
    }
    rule = "Weighted row rule: (2 × Column 1) + Column 2 = Column 3.";
  }

  const flat = rows.flat();
  const answer = flat[8];
  const grid: Array<number | null> = flat.map((v, idx) => (idx === 8 ? null : v));

  return {
    grid,
    answer,
    options: makeNumericOptions(answer, Math.max(5, Math.round(answer * 0.25))),
    rule,
  };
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
        className="ios-touch inline-flex items-center justify-center gap-2 rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold text-[0.9375rem] px-7 min-h-[48px] transition-transform duration-200 ios-spring active:scale-95 cursor-pointer"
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
    return (
      <SequenceSpanArena
        game={game}
        mode="backward-digits"
        autoStart={autoStart}
      />
    );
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
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [puzzle, setPuzzle] = useState<SeriesPuzzle>(() => generateSeriesPuzzle(0));
  const [selected, setSelected] = useState<number | null>(null);
  const [earnedXp, setEarnedXp] = useState(0);
  const nextTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (nextTimerRef.current !== null) window.clearTimeout(nextTimerRef.current);
    };
  }, []);

  const start = useCallback(() => {
    if (nextTimerRef.current !== null) window.clearTimeout(nextTimerRef.current);
    setRound(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setSelected(null);
    setPuzzle(generateSeriesPuzzle(0));
    setPhase("playing");
  }, []);

  const answer = (choice: number) => {
    if (selected !== null) return;
    setSelected(choice);
    const isCorrect = choice === puzzle.answer;
    const nextStreak = isCorrect ? streak + 1 : 0;
    const nextScore = isCorrect ? score + 100 + streak * 25 : score;
    const nextBest = Math.max(bestStreak, nextStreak);
    const nextCorrect = isCorrect ? correctCount + 1 : correctCount;

    if (isCorrect) {
      soundFX.playCorrectBoost(nextStreak);
      setScore(nextScore);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setCorrectCount(nextCorrect);
    } else {
      soundFX.playWrongStumble();
      setStreak(0);
    }

    nextTimerRef.current = window.setTimeout(() => {
      const nextRound = round + 1;
      if (nextRound >= TOTAL_PUZZLE_ROUNDS) {
        const xp = Math.max(50, Math.round(game.xpReward * 0.5 + nextCorrect * 18));
        setEarnedXp(xp);
        setPhase("finished");
        void recordGameSession({
          slug: game.slug,
          mode: "drill",
          score: nextScore,
          accuracy: Math.round((nextCorrect / TOTAL_PUZZLE_ROUNDS) * 100),
          bestStreak: nextBest,
          xpEarned: xp,
        });
      } else {
        setRound(nextRound);
        setSelected(null);
        setPuzzle(generateSeriesPuzzle(nextRound));
      }
    }, 1150);
  };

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
            {game.description}
          </p>
        </div>
        <button
          type="button"
          onClick={start}
          className="ios-touch inline-flex items-center justify-center gap-2 rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold text-[0.9375rem] px-8 min-h-[48px] transition-transform duration-200 ios-spring active:scale-95 cursor-pointer"
        >
          <SFPlayIcon className="w-4 h-4" />
          <span>Start Session</span>
        </button>
      </div>
    );
  }

  if (phase === "finished") {
    return (
      <FinishCard
        title="Series Complete"
        score={score}
        secondaryLabel="Accuracy"
        secondaryValue={`${Math.round((correctCount / TOTAL_PUZZLE_ROUNDS) * 100)}%`}
        earnedXp={earnedXp}
        onRestart={start}
      />
    );
  }

  return (
    <div className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 sm:p-7 space-y-6">
      <div className="flex items-center justify-between gap-2 text-[0.875rem] font-semibold">
        <span className="text-[var(--ios-label-secondary)] tabular-nums">
          Round {round + 1} / {TOTAL_PUZZLE_ROUNDS}
        </span>
        <div className="flex items-center gap-3 tabular-nums">
          <span className="inline-flex items-center gap-1 text-[var(--ios-orange)]">
            <SFFlameIcon className="w-4 h-4" />
            {streak}×
          </span>
          <span className="text-[var(--ios-label)]">{score} pts</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 py-4">
        {puzzle.terms.map((term, i) => (
          <span
            key={i}
            className="min-w-[54px] h-14 px-3 inline-flex items-center justify-center rounded-2xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] font-mono text-[1.25rem] sm:text-[1.375rem] font-bold text-[var(--ios-label)] tabular-nums"
          >
            {term}
          </span>
        ))}
        <span className="min-w-[54px] h-14 px-3 inline-flex items-center justify-center rounded-2xl bg-[var(--ios-accent-tint)] border-2 border-[var(--ios-accent)] font-mono text-[1.375rem] font-extrabold text-[var(--ios-accent)]">
          {selected !== null ? puzzle.answer : "?"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {puzzle.options.map((opt) => {
          const isPicked = selected === opt;
          const isRight = opt === puzzle.answer;
          let tone =
            "bg-[var(--ios-elevated-secondary)] border-[var(--ios-glass-border)] text-[var(--ios-label)] hover:border-[var(--ios-accent)]";
          if (selected !== null) {
            if (isRight) tone = "bg-[var(--ios-green)]/20 border-[var(--ios-green)] text-[var(--ios-green)]";
            else if (isPicked) tone = "bg-[var(--ios-red)]/20 border-[var(--ios-red)] text-[var(--ios-red)]";
            else tone = "bg-[var(--ios-elevated-secondary)]/50 border-[var(--ios-glass-border)] text-[var(--ios-label-tertiary)]";
          }
          return (
            <button
              key={opt}
              type="button"
              disabled={selected !== null}
              onClick={() => answer(opt)}
              className={`min-h-[56px] rounded-2xl border font-mono text-[1.125rem] font-bold tabular-nums transition-all duration-200 ios-spring active:scale-[0.97] cursor-pointer ${tone}`}
            >
              {opt}
            </button>
          );
        })}
      </div>

      {selected !== null && (
        <p className="rounded-xl bg-[var(--ios-elevated-secondary)]/70 px-4 py-2.5 text-center text-[0.875rem] font-medium text-[var(--ios-label-secondary)]">
          {puzzle.rule}
        </p>
      )}
    </div>
  );
}

// ============================================================
// NUMERICAL MATRIX ARENA (3x3)
// ============================================================
function NumericalMatrixArena({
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
  const [puzzle, setPuzzle] = useState<MatrixPuzzle>(() => generateMatrixPuzzle(0));
  const [selected, setSelected] = useState<number | null>(null);
  const [earnedXp, setEarnedXp] = useState(0);
  const nextTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (nextTimerRef.current !== null) window.clearTimeout(nextTimerRef.current);
    };
  }, []);

  const start = useCallback(() => {
    if (nextTimerRef.current !== null) window.clearTimeout(nextTimerRef.current);
    setRound(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setSelected(null);
    setPuzzle(generateMatrixPuzzle(0));
    setPhase("playing");
  }, []);

  const answer = (choice: number) => {
    if (selected !== null) return;
    setSelected(choice);
    const isCorrect = choice === puzzle.answer;
    const nextStreak = isCorrect ? streak + 1 : 0;
    const nextScore = isCorrect ? score + 120 + streak * 30 : score;
    const nextBest = Math.max(bestStreak, nextStreak);
    const nextCorrect = isCorrect ? correctCount + 1 : correctCount;

    if (isCorrect) {
      soundFX.playCorrectBoost(nextStreak);
      setScore(nextScore);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setCorrectCount(nextCorrect);
    } else {
      soundFX.playWrongStumble();
      setStreak(0);
    }

    nextTimerRef.current = window.setTimeout(() => {
      const nextRound = round + 1;
      if (nextRound >= TOTAL_PUZZLE_ROUNDS) {
        const xp = Math.max(60, Math.round(game.xpReward * 0.5 + nextCorrect * 20));
        setEarnedXp(xp);
        setPhase("finished");
        void recordGameSession({
          slug: game.slug,
          mode: "drill",
          score: nextScore,
          accuracy: Math.round((nextCorrect / TOTAL_PUZZLE_ROUNDS) * 100),
          bestStreak: nextBest,
          xpEarned: xp,
        });
      } else {
        setRound(nextRound);
        setSelected(null);
        setPuzzle(generateMatrixPuzzle(nextRound));
      }
    }, 1200);
  };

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
            {game.description}
          </p>
        </div>
        <button
          type="button"
          onClick={start}
          className="ios-touch inline-flex items-center justify-center gap-2 rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold text-[0.9375rem] px-8 min-h-[48px] transition-transform duration-200 ios-spring active:scale-95 cursor-pointer"
        >
          <SFPlayIcon className="w-4 h-4" />
          <span>Start Matrix</span>
        </button>
      </div>
    );
  }

  if (phase === "finished") {
    return (
      <FinishCard
        title="Matrix Solved"
        score={score}
        secondaryLabel="Accuracy"
        secondaryValue={`${Math.round((correctCount / TOTAL_PUZZLE_ROUNDS) * 100)}%`}
        earnedXp={earnedXp}
        onRestart={start}
      />
    );
  }

  return (
    <div className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 sm:p-7 space-y-6">
      <div className="flex items-center justify-between gap-2 text-[0.875rem] font-semibold">
        <span className="text-[var(--ios-label-secondary)] tabular-nums">
          Matrix {round + 1} / {TOTAL_PUZZLE_ROUNDS}
        </span>
        <div className="flex items-center gap-3 tabular-nums">
          <span className="inline-flex items-center gap-1 text-[var(--ios-orange)]">
            <SFFlameIcon className="w-4 h-4" />
            {streak}×
          </span>
          <span className="text-[var(--ios-label)]">{score} pts</span>
        </div>
      </div>

      <div className="mx-auto w-fit grid grid-cols-3 gap-2.5 sm:gap-3">
        {puzzle.grid.map((cell, idx) => (
          <div
            key={idx}
            className={`h-16 w-16 sm:h-20 sm:w-20 rounded-2xl flex items-center justify-center font-mono text-[1.375rem] sm:text-[1.625rem] font-bold tabular-nums border ${
              cell === null
                ? "bg-[var(--ios-accent-tint)] border-2 border-[var(--ios-accent)] text-[var(--ios-accent)]"
                : "bg-[var(--ios-elevated-secondary)] border-[var(--ios-glass-border)] text-[var(--ios-label)]"
            }`}
          >
            {cell === null ? (selected !== null ? puzzle.answer : "?") : cell}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {puzzle.options.map((opt) => {
          const isPicked = selected === opt;
          const isRight = opt === puzzle.answer;
          let tone =
            "bg-[var(--ios-elevated-secondary)] border-[var(--ios-glass-border)] text-[var(--ios-label)] hover:border-[var(--ios-accent)]";
          if (selected !== null) {
            if (isRight) tone = "bg-[var(--ios-green)]/20 border-[var(--ios-green)] text-[var(--ios-green)]";
            else if (isPicked) tone = "bg-[var(--ios-red)]/20 border-[var(--ios-red)] text-[var(--ios-red)]";
            else tone = "bg-[var(--ios-elevated-secondary)]/50 border-[var(--ios-glass-border)] text-[var(--ios-label-tertiary)]";
          }
          return (
            <button
              key={opt}
              type="button"
              disabled={selected !== null}
              onClick={() => answer(opt)}
              className={`min-h-[56px] rounded-2xl border font-mono text-[1.125rem] font-bold tabular-nums transition-all duration-200 ios-spring active:scale-[0.97] cursor-pointer ${tone}`}
            >
              {opt}
            </button>
          );
        })}
      </div>

      {selected !== null && (
        <p className="rounded-xl bg-[var(--ios-elevated-secondary)]/70 px-4 py-2.5 text-center text-[0.875rem] font-medium text-[var(--ios-label-secondary)]">
          {puzzle.rule}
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
          className="ios-touch inline-flex items-center justify-center gap-2 rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold text-[0.9375rem] px-8 min-h-[48px] transition-transform duration-200 ios-spring active:scale-95 cursor-pointer"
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
              className="ios-touch rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold text-[0.9375rem] disabled:opacity-40 cursor-pointer"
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
      <div className="flex flex-wrap items-center justify-center gap-3 py-4 font-mono text-[1.5rem] sm:text-[1.75rem] font-extrabold">
        <span className="min-w-[58px] h-14 px-3 inline-flex items-center justify-center rounded-2xl bg-[var(--ios-elevated-secondary)] text-[var(--ios-label)]">{puzzle.a}</span>
        <span className="text-[var(--ios-label-tertiary)]">:</span>
        <span className="min-w-[58px] h-14 px-3 inline-flex items-center justify-center rounded-2xl bg-[var(--ios-elevated-secondary)] text-[var(--ios-label)]">{puzzle.b}</span>
        <span className="text-[var(--ios-accent)] mx-1">::</span>
        <span className="min-w-[58px] h-14 px-3 inline-flex items-center justify-center rounded-2xl bg-[var(--ios-elevated-secondary)] text-[var(--ios-label)]">{puzzle.c}</span>
        <span className="text-[var(--ios-label-tertiary)]">:</span>
        <span className="min-w-[58px] h-14 px-3 inline-flex items-center justify-center rounded-2xl bg-[var(--ios-accent-tint)] border-2 border-[var(--ios-accent)] text-[var(--ios-accent)]">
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
// LETTER MEMORY TASK (Running Last-3 Updating Memory, 2s/letter, 100 pts cap)
// ============================================================
const LMT_WINDOW = 3;
const LMT_STIMULUS_MS = 2000;
const LMT_MAX_SCORED = 100;

function generateRunningLetterSequence(scoredCount = LMT_MAX_SCORED): string[] {
  const total = LMT_WINDOW + scoredCount;
  const seq: string[] = [];
  for (let i = 0; i < total; i += 1) {
    if (i < LMT_WINDOW) {
      seq.push(LETTER_POOL[randInt(0, LETTER_POOL.length - 1)]);
      continue;
    }
    const lastThree = seq.slice(i - LMT_WINDOW, i);
    const shouldMatch = Math.random() < 0.45;
    if (shouldMatch) {
      seq.push(lastThree[randInt(0, lastThree.length - 1)]);
    } else {
      const outside = LETTER_POOL.filter((ch) => !lastThree.includes(ch));
      seq.push(outside[randInt(0, outside.length - 1)]);
    }
  }
  return seq;
}

function LetterMemoryTaskArena({
  game,
  autoStart = false,
}: {
  game: OxyainGame;
  autoStart?: boolean;
}) {
  const { recordGameSession } = useOxyain();
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [sequence, setSequence] = useState<string[]>(() =>
    generateRunningLetterSequence(LMT_MAX_SCORED),
  );
  const [index, setIndex] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [judged, setJudged] = useState(0);
  const [lastFeedback, setLastFeedback] = useState<"right" | "wrong" | "missed" | null>(null);
  const [earnedXp, setEarnedXp] = useState(0);

  const stepTimerRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const answeredThisStepRef = useRef(false);

  const clearAllTimers = useCallback(() => {
    if (stepTimerRef.current !== null) {
      window.clearTimeout(stepTimerRef.current);
      stepTimerRef.current = null;
    }
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
  }, []);

  const finishTask = useCallback(
    (finalCorrect: number, finalJudged: number) => {
      clearAllTimers();
      const clampedCorrect = Math.min(LMT_MAX_SCORED, finalCorrect);
      const accuracy =
        finalJudged > 0 ? Math.round((clampedCorrect / finalJudged) * 100) : 0;
      const xp = Math.max(
        35,
        Math.round(game.xpReward * 0.35 + clampedCorrect * 2),
      );
      setEarnedXp(xp);
      setPhase("finished");
      void recordGameSession({
        slug: game.slug,
        mode: "drill",
        score: clampedCorrect,
        accuracy,
        xpEarned: xp,
      });
    },
    [clearAllTimers, game.slug, game.xpReward, recordGameSession],
  );

  const restart = useCallback(() => {
    clearAllTimers();
    answeredThisStepRef.current = false;
    setSequence(generateRunningLetterSequence(LMT_MAX_SCORED));
    setIndex(0);
    setCorrect(0);
    setJudged(0);
    setLastFeedback(null);
    setEarnedXp(0);
    setPhase("playing");
  }, [clearAllTimers]);

  const currentLetter = sequence[index] ?? "";
  const isWarmup = index < LMT_WINDOW;
  const currentWindow = index > 0 ? sequence.slice(Math.max(0, index - LMT_WINDOW), index) : [];
  const isMatch = !isWarmup && currentWindow.includes(currentLetter);

  // Advance timer: every letter stays visible for exactly 2 seconds
  useEffect(() => {
    if (phase !== "playing") return;
    answeredThisStepRef.current = false;
    clearAllTimers();

    stepTimerRef.current = window.setTimeout(() => {
      if (answeredThisStepRef.current) return;
      if (isWarmup) {
        setIndex((i) => i + 1);
      } else {
        const nextJudged = judged + 1;
        setJudged(nextJudged);
        setLastFeedback("missed");
        soundFX.playWrongStumble();
        if (nextJudged >= LMT_MAX_SCORED || index + 1 >= sequence.length) {
          finishTask(correct, nextJudged);
        } else {
          feedbackTimerRef.current = window.setTimeout(() => {
            setLastFeedback(null);
            setIndex((i) => i + 1);
          }, 260);
        }
      }
    }, LMT_STIMULUS_MS);

    return clearAllTimers;
  }, [clearAllTimers, correct, finishTask, index, isWarmup, judged, phase, sequence.length]);

  const submitJudgment = useCallback(
    (playerSaysYes: boolean) => {
      if (phase !== "playing" || isWarmup || answeredThisStepRef.current) return;
      answeredThisStepRef.current = true;
      clearAllTimers();

      const ok = playerSaysYes === isMatch;
      const nextJudged = judged + 1;
      const nextCorrect = Math.min(LMT_MAX_SCORED, ok ? correct + 1 : correct);
      setJudged(nextJudged);
      setCorrect(nextCorrect);
      setLastFeedback(ok ? "right" : "wrong");

      if (ok) {
        soundFX.playCorrectBoost(nextCorrect);
      } else {
        soundFX.playWrongStumble();
      }

      if (nextJudged >= LMT_MAX_SCORED || index + 1 >= sequence.length) {
        feedbackTimerRef.current = window.setTimeout(() => {
          finishTask(nextCorrect, nextJudged);
        }, 320);
      } else {
        feedbackTimerRef.current = window.setTimeout(() => {
          setLastFeedback(null);
          setIndex((i) => i + 1);
        }, 280);
      }
    },
    [clearAllTimers, correct, finishTask, index, isMatch, isWarmup, judged, phase, sequence.length],
  );

  // Keyboard shortcuts: Y / ArrowRight = Yes, N / ArrowLeft = No
  useEffect(() => {
    if (phase !== "playing" || isWarmup) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "y" || e.key === "Y" || e.key === "ArrowRight") {
        e.preventDefault();
        submitJudgment(true);
      } else if (e.key === "n" || e.key === "N" || e.key === "ArrowLeft") {
        e.preventDefault();
        submitJudgment(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isWarmup, phase, submitJudgment]);

  if (phase === "ready") {
    return (
      <div className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
        <div className="mx-auto flex items-center justify-center gap-2 font-mono text-[1.25rem] font-bold">
          {["M", "K", "R", "K"].map((ch, i) => (
            <span
              key={i}
              className={`h-12 w-12 inline-flex items-center justify-center rounded-2xl border ${
                i === 3
                  ? "bg-[#FF9F0A] text-[#0B0D12] border-[#FF9F0A]"
                  : "bg-[var(--ios-accent-tint)] text-[var(--ios-accent)] border-[var(--ios-accent)]/30"
              }`}
            >
              {ch}
            </span>
          ))}
        </div>
        <div className="space-y-1.5">
          <h2 className="font-display text-[1.375rem] font-bold text-[var(--ios-label)]">
            {game.title}
          </h2>
          <p className="text-[0.9375rem] text-[var(--ios-label-secondary)] max-w-md mx-auto">
            Each letter appears for <strong>2 seconds</strong>. Select <strong>Yes</strong> or{" "}
            <strong>No</strong> if it matches one of the <strong>last three</strong> letters seen
            so far. 1 point per correct judgment, capped at 100 points.
          </p>
        </div>
        <button
          type="button"
          onClick={restart}
          className="ios-touch inline-flex items-center justify-center gap-2 rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold text-[0.9375rem] px-8 min-h-[48px] transition-transform duration-200 ios-spring active:scale-95 cursor-pointer"
        >
          <SFPlayIcon className="w-4 h-4" />
          <span>Start Task</span>
        </button>
      </div>
    );
  }

  if (phase === "finished") {
    const pct = judged > 0 ? Math.round((correct / judged) * 100) : 0;
    const missed = Math.max(0, judged - correct);
    return (
      <div className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
        <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--ios-accent-tint)] text-[var(--ios-accent)]">
          <SFTrophyIcon className="w-7 h-7" />
        </span>
        <div>
          <h2 className="font-display text-[1.5rem] sm:text-[1.75rem] font-bold tracking-tight text-[var(--ios-label)]">
            Task Complete
          </h2>
          <p className="mt-1 text-[0.9375rem] text-[var(--ios-label-secondary)]">
            +{earnedXp} XP added to your profile.
          </p>
        </div>
        <div className="mx-auto max-w-md grid grid-cols-3 gap-2.5 sm:gap-3">
          <div className="rounded-2xl bg-[var(--ios-elevated-secondary)] p-3.5">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-wide text-[var(--ios-label-tertiary)]">
              Accuracy
            </p>
            <p className="mt-1 text-[1.5rem] font-extrabold tabular-nums text-[var(--ios-accent)]">
              {pct}%
            </p>
          </div>
          <div className="rounded-2xl bg-[var(--ios-elevated-secondary)] p-3.5">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-wide text-[var(--ios-label-tertiary)]">
              Score
            </p>
            <p className="mt-1 text-[1.5rem] font-extrabold tabular-nums text-[var(--ios-label)]">
              {correct}
              <span className="text-[0.875rem] font-semibold text-[var(--ios-label-tertiary)]">
                /100
              </span>
            </p>
          </div>
          <div className="rounded-2xl bg-[var(--ios-elevated-secondary)] p-3.5">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-wide text-[var(--ios-label-tertiary)]">
              Missed
            </p>
            <p className="mt-1 text-[1.5rem] font-extrabold tabular-nums text-[var(--ios-label)]">
              {missed}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={restart}
          className="ios-touch inline-flex items-center justify-center gap-2 rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold text-[0.9375rem] px-7 min-h-[48px] transition-transform duration-200 ios-spring active:scale-95 cursor-pointer"
        >
          <SFArrowCounterClockwiseIcon className="w-4 h-4" />
          <span>Play Again</span>
        </button>
      </div>
    );
  }

  const accuracyLive = judged > 0 ? Math.round((correct / judged) * 100) : 100;

  return (
    <div className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 sm:p-7 space-y-5">
      {/* Status Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[0.875rem] font-semibold">
        <span className="text-[var(--ios-label-secondary)] tabular-nums">
          {isWarmup
            ? `Warm-up ${index + 1} / ${LMT_WINDOW}`
            : `Letter ${judged + 1} / ${LMT_MAX_SCORED}`}
        </span>
        <div className="flex items-center gap-3 tabular-nums">
          <span className="text-[var(--ios-label-secondary)]">
            {judged > 0 ? `${accuracyLive}%` : "—"}
          </span>
          <span className="rounded-full bg-[var(--ios-accent-tint)] text-[var(--ios-accent)] px-3 py-1 text-[0.8125rem] font-bold">
            {correct} / 100 pts
          </span>
        </div>
      </div>

      {/* 2-Second Stimulus Presentation Bar */}
      <div
        aria-hidden="true"
        className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ios-elevated-secondary)]"
      >
        <div
          key={`bar-${index}`}
          className="h-full w-full origin-left bg-[#FF9F0A] rounded-full animate-[oxyain-countdown-shrink_2000ms_linear_forwards]"
        />
      </div>

      {/* Single Large Letter Stage */}
      <div className="rounded-[24px] bg-[var(--ios-elevated-secondary)]/70 border border-[var(--ios-glass-border)] min-h-[190px] sm:min-h-[220px] flex flex-col items-center justify-center gap-3 p-5">
        <p className="text-[0.8125rem] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
          {isWarmup
            ? "Memorize the first 3 letters"
            : "Is this in the last 3 letters?"}
        </p>

        <div
          key={`letter-${index}`}
          className={`h-24 w-24 sm:h-28 sm:w-28 rounded-[26px] flex items-center justify-center font-mono text-[3.5rem] sm:text-[4rem] font-extrabold shadow-lg transition-colors duration-150 ${
            lastFeedback === "right"
              ? "bg-[#22D65E] text-[#062B14]"
              : lastFeedback === "wrong" || lastFeedback === "missed"
              ? "bg-[#FF453A] text-white"
              : "bg-[var(--ios-accent)] text-white"
          }`}
        >
          {currentLetter}
        </div>

        <p className="text-[0.75rem] font-medium text-[var(--ios-label-tertiary)] min-h-[1.25rem]">
          {lastFeedback === "right"
            ? "Correct (+1 pt)"
            : lastFeedback === "wrong"
            ? "Incorrect"
            : lastFeedback === "missed"
            ? "Time up (2s)"
            : "2 seconds per letter"}
        </p>
      </div>

      {/* Yes / No Recall Buttons */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={isWarmup || lastFeedback !== null}
          onClick={() => submitJudgment(false)}
          className="min-h-[60px] rounded-2xl bg-[var(--ios-elevated-secondary)] hover:bg-[var(--ios-red)]/15 hover:border-[var(--ios-red)] border border-[var(--ios-glass-border)] text-[var(--ios-label)] font-bold text-[1.125rem] transition-all duration-150 ios-spring active:scale-[0.97] disabled:opacity-40 cursor-pointer"
        >
          No
          <span className="hidden sm:inline ml-2 text-[0.75rem] font-mono text-[var(--ios-label-tertiary)]">
            (N)
          </span>
        </button>

        <button
          type="button"
          disabled={isWarmup || lastFeedback !== null}
          onClick={() => submitJudgment(true)}
          className="min-h-[60px] rounded-2xl bg-[var(--ios-elevated-secondary)] hover:bg-[#22D65E]/20 hover:border-[#22D65E] border border-[var(--ios-glass-border)] text-[var(--ios-label)] font-bold text-[1.125rem] transition-all duration-150 ios-spring active:scale-[0.97] disabled:opacity-40 cursor-pointer"
        >
          Yes
          <span className="hidden sm:inline ml-2 text-[0.75rem] font-mono text-[var(--ios-label-tertiary)]">
            (Y)
          </span>
        </button>
      </div>

      {/* Optional early finish so players can view their percentage anytime */}
      {!isWarmup && judged > 0 && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => finishTask(correct, judged)}
            className="text-[0.8125rem] font-semibold text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)] py-1 px-3 cursor-pointer"
          >
            Finish &amp; see percentage
          </button>
        </div>
      )}
    </div>
  );
}