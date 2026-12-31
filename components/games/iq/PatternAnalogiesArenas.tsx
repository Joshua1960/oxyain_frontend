"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { scaleGameXp, type OxyainGame } from "@/lib/oxyain-data";
import { generateUnique } from "@/lib/game/random-deck";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { soundFX } from "@/lib/game/sound";
import { useGamePaused } from "@/components/games/GamePauseContext";
import { triggerHaptic } from "@/lib/pwa/haptics";
import {
  SFCheckSealIcon,
  SFClockIcon,
  SFFlameIcon,
  SFPlayIcon,
  SFXMarkIcon,
} from "@/components/icons/SFSymbols";
import {
  FinishCard,
  TOTAL_PUZZLE_ROUNDS,
  makeNumericOptions,
  randInt,
  shuffle,
  type RunPhase,
} from "./iq-shared";

type Tier = "easy" | "medium" | "hard";

const TIER_META: Record<Tier, { label: string; seconds: number; multiplier: number }> = {
  easy: { label: "Easy", seconds: 15, multiplier: 1 },
  medium: { label: "Medium", seconds: 12, multiplier: 1.5 },
  hard: { label: "Hard", seconds: 10, multiplier: 2 },
};

// ============================================================
// NUMBER ANALOGIES ARENA (A : B :: C : ?) — 3 Levels & Timed
// ============================================================
interface AnalogyPuzzle {
  a: number;
  b: number;
  c: number;
  answer: number;
  options: number[];
  rule: string;
}

function generateAnalogyPuzzle(tier: Tier, lastFamily?: number): AnalogyPuzzle & { family: number } {
  const pool =
    tier === "easy" ? [0, 3] : tier === "medium" ? [0, 1, 2, 3] : [1, 2, 4, 5, 6];

  return generateUnique(
    `number-analogies-${tier}`,
    () => {
      let family = pool[randInt(0, pool.length - 1)];
      if (lastFamily !== undefined && pool.length > 1 && family === lastFamily) {
        family = pool[(pool.indexOf(family) + 1) % pool.length];
      }
      if (family === 0) {
        const k = randInt(2, tier === "easy" ? 4 : 6);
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
        const d = randInt(5, tier === "easy" ? 15 : 23);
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
    40,
    260,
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
  const paused = useGamePaused();
  const [tier, setTier] = useState<Tier>("medium");
  const meta = TIER_META[tier];
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [puzzle, setPuzzle] = useState<AnalogyPuzzle & { family: number }>(() =>
    generateAnalogyPuzzle("medium"),
  );
  const [selected, setSelected] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(meta.seconds);
  const [earnedXp, setEarnedXp] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  const start = useCallback((nextTier?: Tier) => {
    const useTier = nextTier ?? tier;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setTier(useTier);
    setRound(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setSelected(null);
    setTimeLeft(TIER_META[useTier].seconds);
    setPuzzle(generateAnalogyPuzzle(useTier));
    setPhase("playing");
  }, [tier]);

  const resolveChoice = useCallback(
    (choice: number) => {
      if (selected !== null || paused) return;
      setSelected(choice);
      const ok = choice === puzzle.answer;
      const nextStreak = ok ? streak + 1 : 0;
      const speedBonus = ok ? timeLeft * 8 : 0;
      const nextScore = ok
        ? score + Math.round((110 + streak * 25 + speedBonus) * meta.multiplier)
        : score;
      const nextBest = Math.max(bestStreak, nextStreak);
      const nextCorrect = ok ? correctCount + 1 : correctCount;

      if (ok) {
        soundFX.playCorrectBoost(nextStreak);
        triggerHaptic("light");
        setScore(nextScore);
        setStreak(nextStreak);
        setBestStreak(nextBest);
        setCorrectCount(nextCorrect);
      } else {
        soundFX.playWrongStumble();
        triggerHaptic("medium");
        setStreak(0);
      }

      timerRef.current = window.setTimeout(() => {
        const nextRound = round + 1;
        if (nextRound >= TOTAL_PUZZLE_ROUNDS) {
          const xp = scaleGameXp(
            Math.max(55, Math.round(game.xpReward * 0.5 + nextCorrect * 18 * meta.multiplier)),
          );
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
          setTimeLeft(meta.seconds);
          setPuzzle(generateAnalogyPuzzle(tier, puzzle.family));
        }
      }, 1000);
    },
    [bestStreak, correctCount, game.slug, game.xpReward, meta.multiplier, meta.seconds, paused, puzzle.answer, puzzle.family, recordGameSession, round, score, selected, streak, tier, timeLeft],
  );

  useEffect(() => {
    if (paused || phase !== "playing" || selected !== null) return;
    if (timeLeft <= 0) {
      queueMicrotask(() => resolveChoice(-999999));
      return;
    }
    const id = window.setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => window.clearInterval(id);
  }, [paused, phase, resolveChoice, selected, timeLeft]);

  useEffect(() => {
    if (paused || phase !== "playing" || selected !== null) return;
    const onKey = (e: KeyboardEvent) => {
      const idx = ["1", "2", "3", "4"].indexOf(e.key);
      if (idx !== -1 && puzzle.options[idx] !== undefined) {
        e.preventDefault();
        resolveChoice(puzzle.options[idx]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paused, phase, puzzle.options, resolveChoice, selected]);

  if (phase === "ready") {
    return (
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 text-center space-y-4">
        <p className="font-mono text-[1.5rem] font-extrabold text-[var(--ios-label)]">
          3 : 9 <span className="text-[var(--ios-label-tertiary)] mx-2">::</span> 5 : <span className="text-[var(--ios-accent)]">?</span>
        </p>
        <p className="text-[0.875rem] text-[var(--ios-label-secondary)] max-w-md">{game.description}</p>
        <button type="button" onClick={() => start()} className="oxyain-btn-primary ios-touch px-8 cursor-pointer">
          <SFPlayIcon className="w-4 h-4" /><span>Start Analogies</span>
        </button>
      </div>
    );
  }
  if (phase === "finished") {
    return (
      <div className="flex-1 min-h-0 flex flex-col justify-center">
        <FinishCard title="Analogies Complete" score={score} secondaryLabel="Accuracy" secondaryValue={`${Math.round((correctCount / TOTAL_PUZZLE_ROUNDS) * 100)}%`} earnedXp={earnedXp} onRestart={() => start()} onExit={onExit} />
      </div>
    );
  }

  const pct = Math.max(0, Math.min(100, (timeLeft / meta.seconds) * 100));

  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between overflow-y-auto no-scrollbar ios-game-stage rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-3.5 sm:p-5 gap-3">
      <div
        role="radiogroup"
        aria-label="Select difficulty"
        className="grid grid-cols-3 gap-1.5 p-1 rounded-[12px] border border-[var(--ios-glass-border)] bg-[var(--ios-elevated-secondary)] shrink-0"
      >
        {(["easy", "medium", "hard"] as const).map((t) => {
          const active = tier === t;
          return (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => start(t)}
              className={`min-h-[38px] rounded-[9px] text-[0.75rem] sm:text-[0.8125rem] font-semibold transition-all cursor-pointer ${
                active
                  ? "bg-[#FFA365] text-[#0B0D12] font-bold border-2 border-[var(--ios-label)]"
                  : "border-2 border-transparent text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
              }`}
            >
              {TIER_META[t].label}
            </button>
          );
        })}
      </div>

      <div className="space-y-1.5 shrink-0">
        <div className="flex items-center justify-between text-[0.8125rem] font-semibold">
          <span className="text-[var(--ios-label-secondary)] tabular-nums">Round {round + 1} / {TOTAL_PUZZLE_ROUNDS}</span>
          <div className="flex items-center gap-3 tabular-nums">
            <span className="inline-flex items-center gap-1 text-[var(--ios-accent)]"><SFClockIcon className="w-3.5 h-3.5" />{timeLeft}s</span>
            <span className="inline-flex items-center gap-1 text-[var(--ios-orange)]"><SFFlameIcon className="w-3.5 h-3.5" />{streak}×</span>
            <span className="text-[var(--ios-label)]">{score}</span>
          </div>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[var(--ios-elevated-secondary)] overflow-hidden">
          <div className={`h-full rounded-full transition-all duration-300 ${timeLeft <= 4 ? "bg-[var(--ios-red)]" : "bg-[var(--ios-accent)]"}`} style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 py-3 font-mono text-[1.25rem] sm:text-[1.75rem] font-extrabold">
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

      <div className="mt-auto md:mt-0 grid grid-cols-2 gap-2.5">
        {puzzle.options.map((opt, optIdx) => {
          const isPicked = selected === opt;
          const isRight = opt === puzzle.answer;
          let tone = "bg-[var(--ios-elevated-secondary)] border-[var(--ios-glass-border)] text-[var(--ios-label)] hover:border-[var(--ios-accent)]";
          if (selected !== null) {
            if (isRight) tone = "bg-[var(--ios-green)]/20 border-[var(--ios-green)] text-[var(--ios-green)] oxyain-pop-soft";
            else if (isPicked) tone = "bg-[var(--ios-red)]/20 border-[var(--ios-red)] text-[var(--ios-red)] oxyain-shake";
            else tone = "bg-[var(--ios-elevated-secondary)]/50 border-[var(--ios-glass-border)] text-[var(--ios-label-tertiary)]";
          }
          return (
            <button key={opt} type="button" disabled={selected !== null} onClick={() => resolveChoice(opt)} className={`min-h-[52px] rounded-2xl border font-mono text-[1.125rem] font-bold tabular-nums transition-all ios-spring active:scale-[0.97] cursor-pointer flex items-center justify-center gap-2 ${tone}`}>
              <kbd className="hidden md:inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-current/25 text-[0.6875rem] font-semibold opacity-65">
                {optIdx + 1}
              </kbd>
              <span>{opt}</span>
              {selected !== null && isRight && <SFCheckSealIcon className="w-4 h-4 shrink-0" />}
              {selected !== null && isPicked && !isRight && <SFXMarkIcon className="w-4 h-4 shrink-0" />}
            </button>
          );
        })}
      </div>

      {selected !== null && (
        <p className="rounded-xl bg-[var(--ios-elevated-secondary)]/70 px-3.5 py-2 text-center text-[0.8125rem] font-medium text-[var(--ios-label-secondary)] shrink-0">
          {selected === -999999 ? "Time's up! " : ""}
          {puzzle.rule}
        </p>
      )}
    </div>
  );
}

// ============================================================
// ODD ONE OUT ARENA — 3 Levels & Timed
// ============================================================
interface OddPuzzle {
  items: number[];
  answer: number;
  rule: string;
}

const PRIMES = [7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73];
const SQUARES = [4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144, 169];
const CUBES = [8, 27, 64, 125, 216, 343, 512, 729];
const POWERS_OF_2 = [2, 4, 8, 16, 32, 64, 128, 256, 512];
const PALINDROMES = [11, 22, 33, 44, 55, 66, 77, 88, 99, 101, 111, 121, 131, 141, 151, 202, 212];
const TRIANGULAR = [3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78, 91];

function generateOddPuzzle(tier: Tier, lastFamily?: number): OddPuzzle & { family: number } {
  const pool =
    tier === "easy" ? [2, 5, 6] : tier === "medium" ? [1, 2, 4, 5, 6, 7] : [0, 1, 2, 3, 4, 6, 7];

  return generateUnique(
    `odd-one-out-${tier}`,
    () => {
      let family = pool[randInt(0, pool.length - 1)];
      if (lastFamily !== undefined && pool.length > 1 && family === lastFamily) {
        family = pool[(pool.indexOf(family) + 1) % pool.length];
      }
      if (family === 0) {
        const three = shuffle(PRIMES).slice(0, 3);
        const comp = shuffle([15, 21, 25, 27, 33, 35, 39, 45, 49, 51, 55, 57, 63, 65, 69, 75])[0];
        return { family, items: shuffle([...three, comp]), answer: comp, rule: `${comp} is composite; the other three are prime numbers.` };
      }
      if (family === 1) {
        const three = shuffle(SQUARES).slice(0, 3);
        const outlier = shuffle([14, 18, 28, 32, 42, 50, 60, 72, 90, 110, 130, 150])[0];
        return { family, items: shuffle([...three, outlier]), answer: outlier, rule: `${outlier} is not a perfect square; the other three are.` };
      }
      if (family === 2) {
        const k = [3, 4, 5, 6, 7, 8, 9][randInt(0, tier === "easy" ? 3 : 6)];
        const mults = shuffle([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3).map((m) => m * k);
        const outlier = mults[0] + randInt(1, k - 1);
        return { family, items: shuffle([...mults, outlier]), answer: outlier, rule: `${outlier} is not divisible by ${k}; the other three are multiples of ${k}.` };
      }
      if (family === 3) {
        const three = shuffle(CUBES).slice(0, 3);
        const outlier = shuffle([12, 24, 36, 54, 96, 108, 150, 250, 300, 400])[0];
        return { family, items: shuffle([...three, outlier]), answer: outlier, rule: `${outlier} is not a perfect cube; the other three are.` };
      }
      if (family === 4) {
        const three = shuffle(POWERS_OF_2).slice(0, 3);
        const outlier = shuffle([6, 12, 24, 48, 96, 100, 150, 192, 300])[0];
        return { family, items: shuffle([...three, outlier]), answer: outlier, rule: `${outlier} is not a power of 2; the other three are.` };
      }
      if (family === 6) {
        const three = shuffle(PALINDROMES).slice(0, 3);
        const outlier = shuffle([12, 23, 34, 45, 56, 67, 78, 89, 102, 113, 124, 135, 146, 213])[0];
        return { family, items: shuffle([...three, outlier]), answer: outlier, rule: `${outlier} is not a palindrome; the other three read the same forwards and backwards.` };
      }
      if (family === 7) {
        const three = shuffle(TRIANGULAR).slice(0, 3);
        const outlier = shuffle([5, 8, 12, 18, 25, 32, 40, 50, 60, 72, 85])[0];
        return { family, items: shuffle([...three, outlier]), answer: outlier, rule: `${outlier} is not a triangular number; the other three are.` };
      }
      const evens = shuffle([12, 18, 24, 30, 36, 42, 48, 54, 66, 72, 78, 84]).slice(0, 3);
      const odd = shuffle([15, 21, 27, 33, 39, 45, 51, 57, 63, 69])[0];
      return { family, items: shuffle([...evens, odd]), answer: odd, rule: `${odd} is odd; the other three are even multiples of 6.` };
    },
    (p) => [...p.items].sort((a, b) => a - b).join("-"),
    40,
    260,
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
  const paused = useGamePaused();
  const [tier, setTier] = useState<Tier>("medium");
  const meta = TIER_META[tier];
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [puzzle, setPuzzle] = useState<OddPuzzle & { family: number }>(() =>
    generateOddPuzzle("medium"),
  );
  const [selected, setSelected] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(meta.seconds);
  const [earnedXp, setEarnedXp] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  const start = useCallback((nextTier?: Tier) => {
    const useTier = nextTier ?? tier;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setTier(useTier);
    setRound(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setSelected(null);
    setTimeLeft(TIER_META[useTier].seconds);
    setPuzzle(generateOddPuzzle(useTier));
    setPhase("playing");
  }, [tier]);

  const resolveChoice = useCallback(
    (choice: number) => {
      if (selected !== null || paused) return;
      setSelected(choice);
      const ok = choice === puzzle.answer;
      const nextStreak = ok ? streak + 1 : 0;
      const speedBonus = ok ? timeLeft * 8 : 0;
      const nextScore = ok
        ? score + Math.round((100 + streak * 25 + speedBonus) * meta.multiplier)
        : score;
      const nextBest = Math.max(bestStreak, nextStreak);
      const nextCorrect = ok ? correctCount + 1 : correctCount;

      if (ok) {
        soundFX.playCorrectBoost(nextStreak);
        triggerHaptic("light");
        setScore(nextScore);
        setStreak(nextStreak);
        setBestStreak(nextBest);
        setCorrectCount(nextCorrect);
      } else {
        soundFX.playWrongStumble();
        triggerHaptic("medium");
        setStreak(0);
      }

      timerRef.current = window.setTimeout(() => {
        const nextRound = round + 1;
        if (nextRound >= TOTAL_PUZZLE_ROUNDS) {
          const xp = scaleGameXp(
            Math.max(50, Math.round(game.xpReward * 0.5 + nextCorrect * 18 * meta.multiplier)),
          );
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
          setTimeLeft(meta.seconds);
          setPuzzle(generateOddPuzzle(tier, puzzle.family));
        }
      }, 1050);
    },
    [bestStreak, correctCount, game.slug, game.xpReward, meta.multiplier, meta.seconds, paused, puzzle.answer, puzzle.family, recordGameSession, round, score, selected, streak, tier, timeLeft],
  );

  useEffect(() => {
    if (paused || phase !== "playing" || selected !== null) return;
    if (timeLeft <= 0) {
      queueMicrotask(() => resolveChoice(-999999));
      return;
    }
    const id = window.setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => window.clearInterval(id);
  }, [paused, phase, resolveChoice, selected, timeLeft]);

  useEffect(() => {
    if (paused || phase !== "playing" || selected !== null) return;
    const onKey = (e: KeyboardEvent) => {
      const idx = ["1", "2", "3", "4"].indexOf(e.key);
      if (idx !== -1 && puzzle.items[idx] !== undefined) {
        e.preventDefault();
        resolveChoice(puzzle.items[idx]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paused, phase, puzzle.items, resolveChoice, selected]);

  if (phase === "ready") {
    return (
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 text-center space-y-4">
        <p className="text-[0.9375rem] text-[var(--ios-label-secondary)] max-w-md">{game.description}</p>
        <button type="button" onClick={() => start()} className="oxyain-btn-primary ios-touch px-8 cursor-pointer">
          <SFPlayIcon className="w-4 h-4" /><span>Start Game</span>
        </button>
      </div>
    );
  }
  if (phase === "finished") {
    return (
      <div className="flex-1 min-h-0 flex flex-col justify-center">
        <FinishCard title="Classification Done" score={score} secondaryLabel="Accuracy" secondaryValue={`${Math.round((correctCount / TOTAL_PUZZLE_ROUNDS) * 100)}%`} earnedXp={earnedXp} onRestart={() => start()} onExit={onExit} />
      </div>
    );
  }

  const pct = Math.max(0, Math.min(100, (timeLeft / meta.seconds) * 100));

  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between overflow-y-auto no-scrollbar ios-game-stage rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-3.5 sm:p-5 gap-3">
      <div
        role="radiogroup"
        aria-label="Select difficulty"
        className="grid grid-cols-3 gap-1.5 p-1 rounded-[12px] border border-[var(--ios-glass-border)] bg-[var(--ios-elevated-secondary)] shrink-0"
      >
        {(["easy", "medium", "hard"] as const).map((t) => {
          const active = tier === t;
          return (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => start(t)}
              className={`min-h-[38px] rounded-[9px] text-[0.75rem] sm:text-[0.8125rem] font-semibold transition-all cursor-pointer ${
                active
                  ? "bg-[#FFA365] text-[#0B0D12] font-bold border-2 border-[var(--ios-label)]"
                  : "border-2 border-transparent text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
              }`}
            >
              {TIER_META[t].label}
            </button>
          );
        })}
      </div>

      <div className="space-y-1.5 shrink-0">
        <div className="flex items-center justify-between text-[0.8125rem] font-semibold">
          <span className="text-[var(--ios-label-secondary)] tabular-nums">Round {round + 1} / {TOTAL_PUZZLE_ROUNDS}</span>
          <div className="flex items-center gap-3 tabular-nums">
            <span className="inline-flex items-center gap-1 text-[var(--ios-accent)]"><SFClockIcon className="w-3.5 h-3.5" />{timeLeft}s</span>
            <span className="inline-flex items-center gap-1 text-[var(--ios-orange)]"><SFFlameIcon className="w-3.5 h-3.5" />{streak}×</span>
            <span className="text-[var(--ios-label)]">{score}</span>
          </div>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[var(--ios-elevated-secondary)] overflow-hidden">
          <div className={`h-full rounded-full transition-all duration-300 ${timeLeft <= 4 ? "bg-[var(--ios-red)]" : "bg-[var(--ios-accent)]"}`} style={{ width: `${pct}%` }} />
        </div>
      </div>

      <p className="text-center text-[0.9375rem] font-semibold text-[var(--ios-label)]">Which number does not belong?</p>

      <div className="mt-auto md:mt-0 grid grid-cols-2 gap-3 max-w-md w-full mx-auto">
        {puzzle.items.map((opt, optIdx) => {
          const isPicked = selected === opt;
          const isRight = opt === puzzle.answer;
          let tone = "bg-[var(--ios-elevated-secondary)] border-[var(--ios-glass-border)] text-[var(--ios-label)] hover:border-[var(--ios-accent)]";
          if (selected !== null) {
            if (isRight) tone = "bg-[var(--ios-green)]/20 border-[var(--ios-green)] text-[var(--ios-green)] oxyain-pop-soft";
            else if (isPicked) tone = "bg-[var(--ios-red)]/20 border-[var(--ios-red)] text-[var(--ios-red)] oxyain-shake";
            else tone = "bg-[var(--ios-elevated-secondary)]/50 border-[var(--ios-glass-border)] text-[var(--ios-label-tertiary)]";
          }
          return (
            <button key={opt} type="button" disabled={selected !== null} onClick={() => resolveChoice(opt)} className={`min-h-[64px] rounded-2xl border font-mono text-[1.5rem] font-extrabold tabular-nums transition-all ios-spring active:scale-[0.97] cursor-pointer flex items-center justify-center gap-2 ${tone}`}>
              <kbd className="hidden md:inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-current/25 text-[0.6875rem] font-semibold opacity-65">
                {optIdx + 1}
              </kbd>
              <span>{opt}</span>
              {selected !== null && isRight && <SFCheckSealIcon className="w-4 h-4 shrink-0" />}
              {selected !== null && isPicked && !isRight && <SFXMarkIcon className="w-4 h-4 shrink-0" />}
            </button>
          );
        })}
      </div>

      {selected !== null && (
        <p className="rounded-xl bg-[var(--ios-elevated-secondary)]/70 px-3.5 py-2 text-center text-[0.8125rem] font-medium text-[var(--ios-label-secondary)] shrink-0">
          {selected === -999999 ? "Time's up! " : ""}
          {puzzle.rule}
        </p>
      )}
    </div>
  );
}
