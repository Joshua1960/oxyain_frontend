"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { scaleGameXp } from "@/lib/oxyain-data";
import { drawNonRepeatingDeck, generateUnique } from "@/lib/game/random-deck";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { useGamePaused } from "@/components/games/GamePauseContext";
import { soundFX } from "@/lib/game/sound";
import { triggerHaptic } from "@/lib/pwa/haptics";
import { SFClockIcon, SFPlayIcon } from "@/components/icons/SFSymbols";
import {
  FinishPanel,
  HudBar,
  randInt,
  shuffle,
  type OxyainGamesArenaProps,
  type RunPhase,
} from "./oxyain-shared";

/* =========================================================================
   3. CHIMP MEMORY TEST (Oxyain classic sequential mask test)
   ========================================================================= */

function createChimpBoard(count: number): Record<number, number> {
  return generateUnique(
    `chimp-test-${count}`,
    () => {
      const slots = shuffle(Array.from({ length: 20 }, (_, i) => i)).slice(0, count);
      const map: Record<number, number> = {};
      slots.forEach((slot, idx) => {
        map[slot] = idx + 1;
      });
      return map;
    },
    (m) => Object.entries(m).sort(([a], [b]) => Number(a) - Number(b)).map(([k, v]) => `${k}:${v}`).join(","),
    40,
    260,
  );
}

export function ChimpTestEngine({ game, autoStart, onExit }: OxyainGamesArenaProps) {
  const { recordGameSession } = useOxyain();
  const paused = useGamePaused();
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [levelCount, setLevelCount] = useState(4);
  const [bestCount, setBestCount] = useState(0);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [board, setBoard] = useState<Record<number, number>>(() => createChimpBoard(4));
  const [nextExpected, setNextExpected] = useState(1);
  const [masked, setMasked] = useState(false);
  const [cleared, setCleared] = useState<number[]>([]);
  const [wrongSlot, setWrongSlot] = useState<number | null>(null);
  const [earnedXp, setEarnedXp] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (paused || phase !== "playing" || wrongSlot !== null) return;
    const id = window.setInterval(() => setElapsedSec((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [paused, phase, wrongSlot]);

  const setupRound = useCallback((count: number) => {
    setBoard(createChimpBoard(count));
    setNextExpected(1);
    setMasked(false);
    setCleared([]);
    setWrongSlot(null);
    setElapsedSec(0);
  }, []);

  const start = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setLevelCount(4);
    setBestCount(0);
    setLives(3);
    setScore(0);
    setupRound(4);
    setPhase("playing");
  };

  const tapSlot = (slot: number) => {
    if (wrongSlot !== null || cleared.includes(slot)) return;
    const val = board[slot];
    if (val === undefined) return;

    if (val === nextExpected) {
      soundFX.playCorrectBoost(val);
      triggerHaptic("light");
      const nextCleared = [...cleared, slot];
      setCleared(nextCleared);
      if (val === 1 && levelCount >= 4) {
        setMasked(true);
      }

      if (val === levelCount) {
        const nextBest = Math.max(bestCount, levelCount);
        const speedBonus = Math.max(0, 20 - elapsedSec) * 5;
        const nextScore = score + levelCount * 40 + speedBonus;
        setBestCount(nextBest);
        setScore(nextScore);
        triggerHaptic("success");

        if (levelCount >= 14) {
          const xp = scaleGameXp(Math.max(70, Math.round(game.xpReward * 0.6 + nextBest * 20)));
          setEarnedXp(xp);
          setPhase("finished");
          void recordGameSession({
            slug: game.slug,
            mode: "drill",
            score: nextScore,
            bestStreak: nextBest,
            xpEarned: xp,
          });
          return;
        }

        const nextLen = levelCount + 1;
        setLevelCount(nextLen);
        timerRef.current = window.setTimeout(() => setupRound(nextLen), 550);
      } else {
        setNextExpected(val + 1);
      }
    } else {
      soundFX.playWrongStumble();
      triggerHaptic("medium");
      setWrongSlot(slot);
      setMasked(false);
      const nextLives = lives - 1;
      setLives(nextLives);

      if (nextLives <= 0) {
        const xp = scaleGameXp(Math.max(40, Math.round(game.xpReward * 0.4 + bestCount * 18)));
        setEarnedXp(xp);
        timerRef.current = window.setTimeout(() => {
          setPhase("finished");
          void recordGameSession({
            slug: game.slug,
            mode: "drill",
            score,
            bestStreak: bestCount,
            xpEarned: xp,
          });
        }, 700);
      } else {
        timerRef.current = window.setTimeout(() => setupRound(levelCount), 850);
      }
    }
  };

  if (phase === "ready") {
    return (
      <div className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
        <div className="mx-auto flex items-center justify-center gap-2">
          {[1, 2, 3, 4].map((n) => (
            <span
              key={n}
              className={`h-12 w-12 rounded-xl inline-flex items-center justify-center font-mono text-[1.25rem] font-extrabold ${
                n === 1 ? "bg-[#FFA365] text-[#0B0D12]" : "bg-[var(--ios-elevated-secondary)] text-[var(--ios-label)] border border-[var(--ios-glass-border)]"
              }`}
            >
              {n}
            </span>
          ))}
        </div>
        <p className="text-[0.9375rem] text-[var(--ios-label-secondary)] max-w-md mx-auto">
          {game.description}
        </p>
        <button type="button" onClick={start} className="oxyain-btn-primary ios-touch px-8 cursor-pointer">
          <SFPlayIcon className="w-4 h-4" />
          <span>Start Chimp Test</span>
        </button>
      </div>
    );
  }

  if (phase === "finished") {
    return (
      <FinishPanel
        title="Chimp Test Complete"
        score={score}
        secondaryLabel="Max Tiles"
        secondaryValue={String(bestCount || levelCount)}
        earnedXp={earnedXp}
        onRestart={start}
        onExit={onExit}
      />
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between overflow-y-auto no-scrollbar ios-game-stage rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-3.5 sm:p-5 gap-3">
      <HudBar
        leftLabel={`Tiles: ${levelCount} · Tap #${nextExpected}`}
        score={score}
        rightExtra={
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ios-elevated-secondary)] px-2.5 py-1 text-[0.75rem] font-semibold text-[var(--ios-accent)] tabular-nums">
              <SFClockIcon className="w-3.5 h-3.5" />
              {elapsedSec}s
            </span>
            <span className="inline-flex items-center rounded-full bg-[var(--ios-red)]/15 text-[var(--ios-red)] px-2.5 py-1 text-[0.75rem] font-bold tabular-nums">
              {lives} {lives === 1 ? "Life" : "Lives"}
            </span>
          </div>
        }
      />

      <div className="grid grid-cols-5 gap-2 sm:gap-2.5 max-w-[400px] w-full mx-auto my-auto">
        {Array.from({ length: 20 }).map((_, slot) => {
          const val = board[slot];
          const isCleared = cleared.includes(slot);
          const isWrong = wrongSlot === slot;
          if (val === undefined || isCleared) {
            return <div key={slot} className="aspect-square" />;
          }

          return (
            <button
              key={slot}
              type="button"
              onClick={() => tapSlot(slot)}
              className={`aspect-square min-h-[48px] rounded-xl font-mono text-[1.25rem] sm:text-[1.5rem] font-extrabold border-2 transition-transform active:scale-95 cursor-pointer flex items-center justify-center ${
                isWrong
                  ? "bg-[#FF453A] border-white text-white"
                  : masked
                    ? "bg-[#FFA365] border-[#FFA365] text-transparent"
                    : "bg-[var(--ios-elevated-secondary)] border-white/25 text-[var(--ios-label)] hover:border-[#FFA365]"
              }`}
            >
              {val}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* =========================================================================
   4. REACTION SPEED (5 trials, millisecond latency)
   ========================================================================= */

function buildReactionDelays(): number[] {
  return shuffle([
    randInt(1350, 1750),
    randInt(1800, 2200),
    randInt(2250, 2700),
    randInt(2750, 3200),
    randInt(3250, 3750),
  ]);
}

export function ReactionSpeedEngine({ game, autoStart, onExit }: OxyainGamesArenaProps) {
  const { recordGameSession } = useOxyain();
  const TOTAL_TRIALS = 5;
  const [stage, setStage] = useState<"idle" | "waiting" | "go" | "tooEarly" | "result" | "finished">(
    autoStart ? "waiting" : "idle",
  );
  const [times, setTimes] = useState<number[]>([]);
  const [lastMs, setLastMs] = useState<number | null>(null);
  const [earnedXp, setEarnedXp] = useState(0);
  const startTsRef = useRef<number>(0);
  const waitTimerRef = useRef<number | null>(null);
  const delayQueueRef = useRef<number[]>(buildReactionDelays());

  const scheduleGo = useCallback(() => {
    if (waitTimerRef.current !== null) window.clearTimeout(waitTimerRef.current);
    if (delayQueueRef.current.length === 0) {
      delayQueueRef.current = buildReactionDelays();
    }
    const delay = delayQueueRef.current.shift() ?? randInt(1400, 3600);
    waitTimerRef.current = window.setTimeout(() => {
      startTsRef.current = performance.now();
      setStage("go");
    }, delay);
  }, []);

  useEffect(() => {
    if (autoStart) {
      scheduleGo();
    }
    return () => {
      if (waitTimerRef.current !== null) window.clearTimeout(waitTimerRef.current);
    };
  }, [autoStart, scheduleGo]);

  const startFresh = () => {
    delayQueueRef.current = buildReactionDelays();
    setTimes([]);
    setLastMs(null);
    setStage("waiting");
    scheduleGo();
  };

  const handleTapStage = () => {
    if (stage === "idle" || stage === "tooEarly" || stage === "result") {
      setStage("waiting");
      scheduleGo();
      return;
    }

    if (stage === "waiting") {
      if (waitTimerRef.current !== null) window.clearTimeout(waitTimerRef.current);
      soundFX.playWrongStumble();
      setStage("tooEarly");
      return;
    }

    if (stage === "go") {
      const elapsed = Math.max(80, Math.round(performance.now() - startTsRef.current));
      soundFX.playCorrectBoost(1);
      const nextTimes = [...times, elapsed];
      setTimes(nextTimes);
      setLastMs(elapsed);

      if (nextTimes.length >= TOTAL_TRIALS) {
        const avg = Math.round(nextTimes.reduce((a, b) => a + b, 0) / nextTimes.length);
        const speedScore = Math.max(100, 1000 - avg);
        const xp = scaleGameXp(Math.max(45, Math.round(game.xpReward * 0.5 + speedScore / 8)));
        setEarnedXp(xp);
        setStage("finished");
        void recordGameSession({
          slug: game.slug,
          mode: "drill",
          score: speedScore,
          bestStreak: Math.min(...nextTimes),
          xpEarned: xp,
        });
      } else {
        setStage("result");
      }
    }
  };

  if (stage === "finished") {
    const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
    const best = Math.min(...times);
    return (
      <FinishPanel
        title={`Avg: ${avg} ms`}
        score={Math.max(100, 1000 - avg)}
        secondaryLabel="Best Trial"
        secondaryValue={`${best} ms`}
        earnedXp={earnedXp}
        onRestart={startFresh}
        onExit={onExit}
      />
    );
  }

  const panelBg =
    stage === "go"
      ? "bg-[#22C55E] text-[#052E16]"
      : stage === "waiting"
        ? "bg-[#FFA365] text-[#0B0D12]"
        : stage === "tooEarly"
          ? "bg-[#EF4444] text-white"
          : "bg-[var(--ios-elevated-secondary)] text-[var(--ios-label)]";

  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between overflow-y-auto no-scrollbar ios-game-stage rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-3.5 sm:p-5 gap-3">
      <HudBar
        leftLabel={`Trial ${Math.min(TOTAL_TRIALS, times.length + (stage === "result" ? 0 : 1))} / ${TOTAL_TRIALS}`}
        score={times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0}
        rightExtra={
          <span className="text-[0.75rem] font-semibold text-[var(--ios-label-tertiary)]">
            Avg (ms)
          </span>
        }
      />

      <button
        type="button"
        onPointerDown={handleTapStage}
        className={`w-full flex-1 min-h-[200px] sm:min-h-[240px] rounded-[22px] border border-white/10 p-5 flex flex-col items-center justify-center gap-2 text-center select-none cursor-pointer transition-colors ${panelBg}`}
      >
        <p className="font-display text-[2rem] sm:text-[2.5rem] font-extrabold tracking-tight leading-none">
          {stage === "idle" && "Tap to Start"}
          {stage === "waiting" && "Wait for Green…"}
          {stage === "go" && "TAP NOW!"}
          {stage === "tooEarly" && "Too Early!"}
          {stage === "result" && `${lastMs} ms`}
        </p>
        <p className="text-[0.9375rem] font-semibold opacity-80">
          {stage === "idle" && "5 rapid trials measure your visual reflex speed."}
          {stage === "waiting" && "Keep your finger ready — do not tap yet."}
          {stage === "go" && "React instantly!"}
          {stage === "tooEarly" && "Tap to retry this trial."}
          {stage === "result" && "Tap to launch the next trial."}
        </p>
      </button>

      {times.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {times.map((ms, i) => (
            <span
              key={i}
              className="rounded-full bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-3 py-1 text-[0.75rem] font-bold tabular-nums text-[var(--ios-label)]"
            >
              #{i + 1}: {ms} ms
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   5. STROOP COLOR FOCUS (Selective Attention / Inhibition)
   ========================================================================= */

const STROOP_COLORS = [
  { name: "RED", hex: "#FF453A" },
  { name: "BLUE", hex: "#38BDF8" },
  { name: "GREEN", hex: "#30D158" },
  { name: "ORANGE", hex: "#FFA365" },
  { name: "PURPLE", hex: "#A78BFA" },
] as const;

interface StroopTrial {
  id: string;
  word: string;
  inkName: string;
  inkHex: string;
}

const STROOP_TRIAL_POOL: StroopTrial[] = STROOP_COLORS.flatMap((word) =>
  STROOP_COLORS.filter((ink) => ink.name !== word.name).map((ink) => ({
    id: `${word.name}|${ink.name}`,
    word: word.name,
    inkName: ink.name,
    inkHex: ink.hex,
  })),
);

function buildStroopDeck(count: number): StroopTrial[] {
  return drawNonRepeatingDeck("stroop-focus", STROOP_TRIAL_POOL, count);
}

export function StroopFocusEngine({ game, autoStart, onExit }: OxyainGamesArenaProps) {
  const { recordGameSession } = useOxyain();
  const paused = useGamePaused();
  const TOTAL = 12;
  const TIME_PER_ROUND_MS = 3500;
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [deck, setDeck] = useState<StroopTrial[]>(() => buildStroopDeck(TOTAL));
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [timeLeftMs, setTimeLeftMs] = useState(TIME_PER_ROUND_MS);
  const trial = deck[round] ?? STROOP_TRIAL_POOL[0];

  const advance = useCallback(
    (ok: boolean) => {
      const nextStreak = ok ? streak + 1 : 0;
      const nextScore = ok ? score + 100 + streak * 15 : score;
      const nextBest = Math.max(bestStreak, nextStreak);
      const nextCorrect = ok ? correctCount + 1 : correctCount;

      if (ok) {
        soundFX.playCorrectBoost(nextStreak);
        setScore(nextScore);
        setStreak(nextStreak);
        setBestStreak(nextBest);
        setCorrectCount(nextCorrect);
      } else {
        soundFX.playWrongStumble();
        setStreak(0);
      }

      if (round + 1 >= TOTAL) {
        const xp = scaleGameXp(Math.max(50, Math.round(game.xpReward * 0.5 + nextCorrect * 14)));
        setPhase("finished");
        void recordGameSession({
          slug: game.slug,
          mode: "drill",
          score: nextScore,
          accuracy: Math.round((nextCorrect / TOTAL) * 100),
          bestStreak: nextBest,
          xpEarned: xp,
        });
      } else {
        setRound((r) => r + 1);
        setTimeLeftMs(TIME_PER_ROUND_MS);
      }
    },
    [bestStreak, correctCount, game.slug, game.xpReward, recordGameSession, round, score, streak],
  );

  useEffect(() => {
    if (paused || phase !== "playing") return;
    const id = window.setInterval(() => {
      setTimeLeftMs((prev) => {
        if (prev <= 100) {
          window.clearInterval(id);
          advance(false);
          return TIME_PER_ROUND_MS;
        }
        return prev - 100;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [paused, phase, round, advance]);

  useEffect(() => {
    if (paused || phase !== "playing") return;
    const onKey = (e: KeyboardEvent) => {
      const idx = ["1", "2", "3", "4", "5"].indexOf(e.key);
      if (idx !== -1 && STROOP_COLORS[idx]) {
        e.preventDefault();
        advance(STROOP_COLORS[idx].name === trial.inkName);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [advance, paused, phase, trial.inkName]);

  const start = () => {
    setDeck(buildStroopDeck(TOTAL));
    setRound(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setTimeLeftMs(TIME_PER_ROUND_MS);
    setPhase("playing");
  };

  if (phase === "ready") {
    return (
      <div className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
        <p className="font-display text-[2.5rem] font-extrabold tracking-wide text-[#38BDF8]">
          ORANGE
        </p>
        <p className="text-[0.9375rem] text-[var(--ios-label-secondary)] max-w-md mx-auto">
          {game.description}
        </p>
        <button type="button" onClick={start} className="oxyain-btn-primary ios-touch px-8 cursor-pointer">
          <SFPlayIcon className="w-4 h-4" />
          <span>Start Focus Test</span>
        </button>
      </div>
    );
  }

  if (phase === "finished") {
    const xp = scaleGameXp(Math.max(50, Math.round(game.xpReward * 0.5 + correctCount * 14)));
    return (
      <FinishPanel
        title="Focus Test Complete"
        score={score}
        secondaryLabel="Accuracy"
        secondaryValue={`${Math.round((correctCount / TOTAL) * 100)}%`}
        earnedXp={xp}
        onRestart={start}
        onExit={onExit}
      />
    );
  }

  const pct = Math.max(0, Math.min(100, (timeLeftMs / TIME_PER_ROUND_MS) * 100));

  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between overflow-y-auto no-scrollbar ios-game-stage rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-3.5 sm:p-5 gap-3">
      <HudBar leftLabel={`Trial ${round + 1} / ${TOTAL}`} score={score} streak={streak} />

      <div className="h-1.5 w-full rounded-full bg-[var(--ios-elevated-secondary)] overflow-hidden shrink-0">
        <div
          className="h-full bg-[#FFA365] transition-all duration-100"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="rounded-[22px] bg-[#0B0D12] border border-white/[0.12] py-7 sm:py-9 px-4 text-center space-y-1.5">
        <p className="text-[0.75rem] font-semibold uppercase tracking-wider text-white/50">
          Tap the INK Color
        </p>
        <p
          className="font-display text-[2.75rem] sm:text-[3.5rem] font-extrabold tracking-wider select-none"
          style={{ color: trial.inkHex }}
        >
          {trial.word}
        </p>
      </div>

      <div className="mt-auto md:mt-0 grid grid-cols-2 gap-3">
        {STROOP_COLORS.map((c, idx) => (
          <button
            key={c.name}
            type="button"
            onClick={() => advance(c.name === trial.inkName)}
            className="ios-touch min-h-[54px] rounded-2xl border-2 border-white/15 font-display text-[1rem] font-extrabold tracking-wider text-[#0B0D12] transition-transform active:scale-95 cursor-pointer flex items-center justify-center gap-2"
            style={{ backgroundColor: c.hex }}
          >
            <kbd className="hidden md:inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-black/25 bg-black/10 font-mono text-[0.6875rem] font-bold">
              {idx + 1}
            </kbd>
            <span>{c.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

