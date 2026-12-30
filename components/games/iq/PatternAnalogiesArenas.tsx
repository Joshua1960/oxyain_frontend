"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { scaleGameXp, type OxyainGame } from "@/lib/oxyain-data";
import { generateUnique } from "@/lib/game/random-deck";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { soundFX } from "@/lib/game/sound";
import {
  SFFlameIcon,
  SFPlayIcon,
} from "@/components/icons/SFSymbols";
import {
  FinishCard,
  TOTAL_PUZZLE_ROUNDS,
  makeNumericOptions,
  randInt,
  shuffle,
  type RunPhase,
} from "./iq-shared";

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

function generateAnalogyPuzzle(lastFamily?: number): AnalogyPuzzle & { family: number } {
  return generateUnique(
    "number-analogies",
    () => {
      let family = randInt(0, 6);
      if (lastFamily !== undefined && family === lastFamily) {
        family = (family + randInt(1, 6)) % 7;
      }
      if (family === 0) {
        const k = randInt(2, 6);
        const a = randInt(2, 9);
        const c = a + randInt(2, 6);
        const b = a * k;
        const answer = c * k;
        return {
          family, a, b, c, answer,
          options: makeNumericOptions(answer, Math.max(4, k * 2)),
          rule: `Multiply by ${k}: ${a} × ${k} = ${b}, so ${c} × ${k} = ${answer}.`,
        };
      }
      if (family === 1) {
        const a = randInt(2, 8);
        let c = randInt(3, 10);
        if (c === a) c += 1;
        const b = a * a;
        const answer = c * c;
        return {
          family, a, b, c, answer,
          options: makeNumericOptions(answer, Math.max(6, Math.round(answer * 0.25))),
          rule: `Square the number: ${a}² = ${b}, so ${c}² = ${answer}.`,
        };
      }
      if (family === 2) {
        const add = randInt(2, 9);
        const a = randInt(2, 10);
        const c = a + randInt(2, 6);
        const b = a * 2 + add;
        const answer = c * 2 + add;
        return {
          family, a, b, c, answer,
          options: makeNumericOptions(answer, 6),
          rule: `Double then add ${add}: (${a} × 2) + ${add} = ${b}, so (${c} × 2) + ${add} = ${answer}.`,
        };
      }
      if (family === 3) {
        const d = randInt(5, 23);
        const a = randInt(3, 22);
        const c = a + randInt(4, 14);
        const b = a + d;
        const answer = c + d;
        return {
          family, a, b, c, answer,
          options: makeNumericOptions(answer, 6),
          rule: `Add ${d}: ${a} + ${d} = ${b}, so ${c} + ${d} = ${answer}.`,
        };
      }
      if (family === 4) {
        const a = randInt(3, 10);
        const c = a + randInt(2, 6);
        const sub = randInt(1, 5);
        const b = a * 3 - sub;
        const answer = c * 3 - sub;
        return {
          family, a, b, c, answer,
          options: makeNumericOptions(answer, 7),
          rule: `Multiply by 3 then subtract ${sub}: (${a} × 3) − ${sub} = ${b}, so (${c} × 3) − ${sub} = ${answer}.`,
        };
      }
      if (family === 5) {
        const a = randInt(3, 9);
        let c = randInt(4, 10);
        if (c === a) c += 1;
        const off = randInt(1, 4);
        const b = a * a - off;
        const answer = c * c - off;
        return {
          family, a, b, c, answer,
          options: makeNumericOptions(answer, Math.max(6, Math.round(answer * 0.2))),
          rule: `Square then subtract ${off}: ${a}² − ${off} = ${b}, so ${c}² − ${off} = ${answer}.`,
        };
      }
      const d = randInt(2, 4);
      const q1 = randInt(3, 9);
      const q2 = q1 + randInt(2, 6);
      const off = randInt(2, 7);
      const a = q1 * d;
      const c = q2 * d;
      const b = q1 + off;
      const answer = q2 + off;
      return {
        family, a, b, c, answer,
        options: makeNumericOptions(answer, 5),
        rule: `Divide by ${d} then add ${off}: (${a} ÷ ${d}) + ${off} = ${b}, so (${c} ÷ ${d}) + ${off} = ${answer}.`,
      };
    },
    (p) => `${p.a}:${p.b}::${p.c}:${p.answer}`,
  );
}

export function NumberAnalogiesArena({
  game,
  autoStart = false,
  onExit,
}: {
  game: OxyainGame;
  autoStart?: boolean;
  onExit?: () => void;
}) {
  const { recordGameSession } = useOxyain();
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [puzzle, setPuzzle] = useState<AnalogyPuzzle & { family: number }>(() => generateAnalogyPuzzle());
  const [selected, setSelected] = useState<number | null>(null);
  const [earnedXp, setEarnedXp] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  const start = useCallback(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setRound(0); setScore(0); setStreak(0); setBestStreak(0); setCorrectCount(0);
    setSelected(null); setPuzzle(generateAnalogyPuzzle()); setPhase("playing");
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
        const xp = scaleGameXp(Math.max(55, Math.round(game.xpReward * 0.5 + nextCorrect * 18)));
        setEarnedXp(xp); setPhase("finished");
        void recordGameSession({
          slug: game.slug, mode: "drill", score: nextScore,
          accuracy: Math.round((nextCorrect / TOTAL_PUZZLE_ROUNDS) * 100),
          bestStreak: nextBest, xpEarned: xp,
        });
      } else {
        setRound(nextRound); setSelected(null); setPuzzle(generateAnalogyPuzzle(puzzle.family));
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
    return <FinishCard title="Analogies Complete" score={score} secondaryLabel="Accuracy" secondaryValue={`${Math.round((correctCount / TOTAL_PUZZLE_ROUNDS) * 100)}%`} earnedXp={earnedXp} onRestart={start} onExit={onExit} />;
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

const PRIMES = [7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59];
const SQUARES = [4, 9, 16, 25, 36, 49, 64, 81, 100, 121];
const CUBES = [8, 27, 64, 125, 216];
const POWERS_OF_2 = [4, 8, 16, 32, 64, 128];

function generateOddPuzzle(lastFamily?: number): OddPuzzle & { family: number } {
  return generateUnique(
    "odd-one-out",
    () => {
      let family = randInt(0, 5);
      if (lastFamily !== undefined && family === lastFamily) {
        family = (family + randInt(1, 5)) % 6;
      }
      if (family === 0) {
        const three = shuffle(PRIMES).slice(0, 3);
        const comp = shuffle([15, 21, 25, 27, 33, 35, 39, 45, 49, 51, 55, 57])[0];
        return { family, items: shuffle([...three, comp]), answer: comp, rule: `${comp} is composite; the other three are prime numbers.` };
      }
      if (family === 1) {
        const three = shuffle(SQUARES).slice(0, 3);
        const outlier = shuffle([14, 18, 28, 32, 42, 50, 60, 72, 90, 110])[0];
        return { family, items: shuffle([...three, outlier]), answer: outlier, rule: `${outlier} is not a perfect square; the other three are.` };
      }
      if (family === 2) {
        const k = [3, 4, 5, 6, 7, 8, 9][randInt(0, 6)];
        const mults = shuffle([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3).map((m) => m * k);
        const outlier = mults[0] + randInt(1, k - 1);
        return { family, items: shuffle([...mults, outlier]), answer: outlier, rule: `${outlier} is not divisible by ${k}; the other three are multiples of ${k}.` };
      }
      if (family === 3) {
        const three = shuffle(CUBES).slice(0, 3);
        const outlier = shuffle([12, 24, 36, 54, 96, 108, 150])[0];
        return { family, items: shuffle([...three, outlier]), answer: outlier, rule: `${outlier} is not a perfect cube; the other three are.` };
      }
      if (family === 4) {
        const three = shuffle(POWERS_OF_2).slice(0, 3);
        const outlier = shuffle([6, 12, 24, 48, 96, 100])[0];
        return { family, items: shuffle([...three, outlier]), answer: outlier, rule: `${outlier} is not a power of 2; the other three are.` };
      }
      const evens = shuffle([12, 18, 24, 30, 36, 42, 48, 54, 66, 72]).slice(0, 3);
      const odd = shuffle([15, 21, 27, 33, 39, 45, 51, 57])[0];
      return { family, items: shuffle([...evens, odd]), answer: odd, rule: `${odd} is odd; the other three are even multiples of 6.` };
    },
    (p) => [...p.items].sort((a, b) => a - b).join("-"),
  );
}

export function OddOneOutArena({
  game,
  autoStart = false,
  onExit,
}: {
  game: OxyainGame;
  autoStart?: boolean;
  onExit?: () => void;
}) {
  const { recordGameSession } = useOxyain();
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [puzzle, setPuzzle] = useState<OddPuzzle & { family: number }>(() => generateOddPuzzle());
  const [selected, setSelected] = useState<number | null>(null);
  const [earnedXp, setEarnedXp] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  const start = useCallback(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setRound(0); setScore(0); setStreak(0); setBestStreak(0); setCorrectCount(0);
    setSelected(null); setPuzzle(generateOddPuzzle()); setPhase("playing");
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
        const xp = scaleGameXp(Math.max(50, Math.round(game.xpReward * 0.5 + nextCorrect * 18)));
        setEarnedXp(xp); setPhase("finished");
        void recordGameSession({
          slug: game.slug, mode: "drill", score: nextScore,
          accuracy: Math.round((nextCorrect / TOTAL_PUZZLE_ROUNDS) * 100),
          bestStreak: nextBest, xpEarned: xp,
        });
      } else {
        setRound(nextRound); setSelected(null); setPuzzle(generateOddPuzzle(puzzle.family));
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
    return <FinishCard title="Classification Done" score={score} secondaryLabel="Accuracy" secondaryValue={`${Math.round((correctCount / TOTAL_PUZZLE_ROUNDS) * 100)}%`} earnedXp={earnedXp} onRestart={start} onExit={onExit} />;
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

