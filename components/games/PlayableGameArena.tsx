"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { scaleGameXp, type OxyainGame, type QuizQuestion } from "@/lib/oxyain-data";
import { useOxyain } from "@/components/providers/OxyainProvider";
import type { SubjectId } from "@/lib/game/questions";
import { generateUnique, rememberSignature } from "@/lib/game/random-deck";
import { getSessionQuizDeck } from "@/lib/game/subject-banks";
import {
  SFBoltIcon,
  SFCheckSealIcon,
  SFClockIcon,
  SFFlameIcon,
  SFPlayIcon,
  SFTrophyIcon,
} from "@/components/icons/SFSymbols";

const ThreeTournamentArena = dynamic(
  () =>
    import("@/components/games/ThreeTournamentArena").then(
      (m) => m.ThreeTournamentArena,
    ),
  { ssr: false },
);

const IqMemoryGamesArena = dynamic(
  () =>
    import("@/components/games/IqMemoryGamesArena").then(
      (m) => m.IqMemoryGamesArena,
    ),
);

const AzTestGamesArena = dynamic(
  () =>
    import("@/components/games/AzTestGamesArena").then(
      (m) => m.AzTestGamesArena,
    ),
);

interface PlayableGameArenaProps {
  game: OxyainGame;
  autoStart?: boolean;
  onExit?: () => void;
  exitHref?: string;
}

type ArenaPhase = "ready" | "playing" | "finished";

const MEMORY_MAX_LEVEL = 100;

function mapCategoryToSubject(category: OxyainGame["category"]): SubjectId {
  switch (category) {
    case "Math":
    case "Science":
      return "stem";
    case "Word":
      return "literature";
    case "Geography":
      return "social";
    case "Memory":
      return "general";
    default:
      return "all";
  }
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffleNumbers(values: number[]): number[] {
  const arr = [...values];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function makeChoices(answer: number, spread = 6): number[] {
  const set = new Set<number>([answer]);
  while (set.size < 4) {
    const delta = randInt(1, spread) * (Math.random() < 0.5 ? -1 : 1);
    const candidate = Math.max(0, answer + delta);
    if (candidate !== answer) set.add(candidate);
  }
  return shuffleNumbers(Array.from(set));
}

export function PlayableGameArena({
  game,
  autoStart = false,
  onExit,
  exitHref,
}: PlayableGameArenaProps) {
  const router = useRouter();
  const { recordGameSession } = useOxyain();
  const [phase, setPhase] = useState<ArenaPhase>(autoStart ? "playing" : "ready");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [xpAwarded, setXpAwarded] = useState(false);

  const resolvedOnExit = useCallback(() => {
    if (onExit) {
      onExit();
    } else if (exitHref) {
      router.push(exitHref);
    }
  }, [exitHref, onExit, router]);

  const finishGame = useCallback(
    (finalScore: number) => {
      setPhase("finished");
      if (!xpAwarded) {
        const earned = scaleGameXp(
          Math.max(40, Math.round(game.xpReward * 0.6 + finalScore / 15)),
        );
        void recordGameSession({
          slug: game.slug,
          mode: "drill",
          score: finalScore,
          bestStreak,
          xpEarned: earned,
        });
        setXpAwarded(true);
      }
    },
    [bestStreak, game.slug, game.xpReward, recordGameSession, xpAwarded],
  );

  const resetArena = useCallback(() => {
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setFeedback(null);
    setXpAwarded(false);
    setPhase("playing");
  }, []);

  if (
    game.engineType === "number-series" ||
    game.engineType === "numerical-matrix" ||
    game.engineType === "backward-span" ||
    game.engineType === "letter-memory" ||
    game.engineType === "number-analogies" ||
    game.engineType === "odd-one-out"
  ) {
    return (
      <IqMemoryGamesArena
        game={game}
        autoStart={autoStart}
        onExit={onExit || exitHref ? resolvedOnExit : undefined}
      />
    );
  }

  if (
    game.engineType === "mental-rotation" ||
    game.engineType === "abstract-matrices" ||
    game.engineType === "chimp-test" ||
    game.engineType === "reaction-speed" ||
    game.engineType === "stroop-focus" ||
    game.engineType === "verbal-analogies" ||
    game.engineType === "mechanical-aptitude" ||
    game.engineType === "cube-folding" ||
    game.engineType === "calcudoku-grid" ||
    game.engineType === "balloon-risk" ||
    game.engineType === "skyscrapers" ||
    game.engineType === "peek-decision" ||
    game.engineType === "paper-folding"
  ) {
    return (
      <AzTestGamesArena
        game={game}
        autoStart={autoStart}
        onExit={onExit || exitHref ? resolvedOnExit : undefined}
      />
    );
  }

  if (game.engineType === "3d-arena") {
    return (
      <ThreeTournamentArena
        defaultDiscipline={game.defaultSport ?? "racing"}
        defaultSubject={game.defaultSubject ?? mapCategoryToSubject(game.category)}
        gameSlug={game.slug}
        xpReward={game.xpReward}
      />
    );
  }

  return (
    <section
      aria-label={`${game.title} arena`}
      className="rounded-[24px] border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--ios-separator)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--ios-accent)] text-[var(--ios-accent-ink)]">
            <SFBoltIcon className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
              Arena
            </p>
            <h2 className="text-[17px] sm:text-[19px] font-bold tracking-tight text-[var(--ios-label)] truncate">
              {game.title}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ios-elevated-secondary)] px-3 py-1.5 text-[13px] font-semibold text-[var(--ios-label)]">
            <SFTrophyIcon className="w-4 h-4 text-[var(--ios-accent)]" />
            <span>{score} pts</span>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ios-elevated-secondary)] px-3 py-1.5 text-[13px] font-semibold text-[var(--ios-label)]">
            <SFFlameIcon className="w-4 h-4 text-[var(--ios-accent)]" />
            <span>{streak}×</span>
          </div>
        </div>
      </div>

      {phase === "ready" && (
        <div className="py-8 sm:py-10 text-center max-w-md mx-auto">
          <h3 className="text-[22px] sm:text-[26px] font-bold tracking-tight text-[var(--ios-label)] mb-2">
            Ready to play?
          </h3>
          <p className="text-[14px] sm:text-[15px] leading-relaxed text-[var(--ios-label-secondary)] mb-6">
            {game.description}
          </p>
          <button
            type="button"
            onClick={resetArena}
            className="oxyain-btn-primary ios-touch px-7 text-[15px] cursor-pointer"
          >
            <SFPlayIcon className="w-4 h-4" />
            <span>Start</span>
          </button>
        </div>
      )}

      {phase === "playing" && (
        <div className="pt-5">
          {game.engineType === "math-sprint" && (
            <MathSprintEngine
              variant={game.slug === "algebra-velocity" ? "algebra" : "arithmetic"}
              onScore={(pts, nextStreak, msg) => {
                setScore((s) => s + pts);
                setStreak(nextStreak);
                setBestStreak((b) => Math.max(b, nextStreak));
                setFeedback(msg);
              }}
              onFinish={finishGame}
              currentScore={score}
            />
          )}

          {game.engineType === "memory-matrix" && (
            <MemoryMatrixEngine
              onScore={(pts, nextStreak, msg) => {
                setScore((s) => s + pts);
                setStreak(nextStreak);
                setBestStreak((b) => Math.max(b, nextStreak));
                setFeedback(msg);
              }}
              onFinish={finishGame}
              currentScore={score}
            />
          )}

          {game.engineType === "quiz-arena" && (
            <QuizArenaEngine
              gameSlug={game.slug}
              questions={game.questions ?? []}
              onScore={(pts, nextStreak, msg) => {
                setScore((s) => s + pts);
                setStreak(nextStreak);
                setBestStreak((b) => Math.max(b, nextStreak));
                setFeedback(msg);
              }}
              onFinish={finishGame}
              currentScore={score}
            />
          )}

          {feedback && (
            <p
              role="status"
              aria-live="polite"
              className="mt-4 text-center text-[13px] font-medium text-[var(--ios-label-secondary)]"
            >
              {feedback}
            </p>
          )}
        </div>
      )}

      {phase === "finished" && (
        <div className="py-8 text-center max-w-md mx-auto">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--ios-green)]/20 text-[var(--ios-green)]">
            <SFCheckSealIcon className="w-8 h-8" />
          </div>
          <h3 className="text-[24px] font-bold tracking-tight text-[var(--ios-label)] mb-1">
            Complete
          </h3>
          <p className="text-[14px] text-[var(--ios-label-secondary)] mb-5">
            XP added to your Oxyain profile.
          </p>

          <div className="grid grid-cols-3 gap-1.5 xs:gap-2.5 mb-6">
            <div className="rounded-2xl bg-[var(--ios-elevated-secondary)] p-2 xs:p-3">
              <p className="text-[11px] font-medium text-[var(--ios-label-tertiary)]">
                Score
              </p>
              <p className="text-[16px] xs:text-[20px] font-bold text-[var(--ios-label)]">
                {score}
              </p>
            </div>
            <div className="rounded-2xl bg-[var(--ios-elevated-secondary)] p-2 xs:p-3">
              <p className="text-[11px] font-medium text-[var(--ios-label-tertiary)]">
                Streak
              </p>
              <p className="text-[16px] xs:text-[20px] font-bold text-[var(--ios-accent)]">
                {bestStreak}×
              </p>
            </div>
            <div className="rounded-2xl bg-[var(--ios-elevated-secondary)] p-2 xs:p-3">
              <p className="text-[11px] font-medium text-[var(--ios-label-tertiary)]">
                XP
              </p>
              <p className="text-[16px] xs:text-[20px] font-bold text-[var(--ios-green)]">
                +{scaleGameXp(Math.max(40, Math.round(game.xpReward * 0.6 + score / 15)))}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={resetArena}
              className="oxyain-btn-primary ios-touch w-full sm:w-auto px-6 text-[15px] cursor-pointer"
            >
              Play Again
            </button>
            {onExit || exitHref ? (
              <button
                type="button"
                onClick={resolvedOnExit}
                className="oxyain-btn-secondary ios-touch w-full sm:w-auto px-6 text-[15px] cursor-pointer"
              >
                Back to Games
              </button>
            ) : (
              <Link
                href="/dashboard"
                className="oxyain-btn-secondary ios-touch w-full sm:w-auto px-6 text-[15px]"
              >
                Dashboard
              </Link>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

/* ---------------- 1. Math Sprint Engine (Arithmetic + Algebra) ---------------- */

interface MathProblem {
  prompt: string;
  answer: number;
  choices: number[];
}

function createMathProblem(
  round: number,
  variant: "arithmetic" | "algebra",
): MathProblem {
  const key = variant === "algebra" ? "math-sprint-alg" : "math-sprint-arith";
  return generateUnique(
    key,
    () => {
      if (variant === "algebra") {
        const mode = randInt(0, 4);
        if (mode === 0) {
          const a = randInt(2, 7 + Math.floor(round / 3));
          const x = randInt(2, 14);
          const b = randInt(2, 18);
          const c = a * x + b;
          return { prompt: `Solve for x:  ${a}x + ${b} = ${c}`, answer: x, choices: makeChoices(x, 6) };
        }
        if (mode === 1) {
          const a = randInt(2, 8 + Math.floor(round / 3));
          const x = randInt(3, 15);
          const b = randInt(2, 16);
          const c = a * x - b;
          return { prompt: `Solve for x:  ${a}x − ${b} = ${c}`, answer: x, choices: makeChoices(x, 6) };
        }
        if (mode === 2) {
          const d = randInt(2, 6);
          const q = randInt(2, 11);
          const b = randInt(1, 12);
          const c = q + b;
          const answer = d * q;
          return { prompt: `Solve for x:  x / ${d} + ${b} = ${c}`, answer, choices: makeChoices(answer, d * 2 + 2) };
        }
        if (mode === 3) {
          const a = randInt(2, 6);
          const b = randInt(1, 9);
          const x = randInt(2, 12);
          const c = a * (x + b);
          return { prompt: `Solve for x:  ${a}(x + ${b}) = ${c}`, answer: x, choices: makeChoices(x, 5) };
        }
        const a = randInt(4, 9);
        const c = randInt(2, a - 1);
        const x = randInt(2, 11);
        const b = randInt(1, 12);
        const d = (a - c) * x + b;
        return { prompt: `Solve for x:  ${a}x + ${b} = ${c}x + ${d}`, answer: x, choices: makeChoices(x, 5) };
      }

      const opIndex = randInt(0, 5);
      if (opIndex === 0) {
        const a = randInt(8, 38 + round * 3);
        const b = randInt(6, 32 + round * 2);
        const answer = a + b;
        return { prompt: `${a} + ${b} = ?`, answer, choices: makeChoices(answer, 11) };
      }
      if (opIndex === 1) {
        const big = randInt(22, 68 + round * 3);
        const small = randInt(6, big - 5);
        const answer = big - small;
        return { prompt: `${big} − ${small} = ?`, answer, choices: makeChoices(answer, 11) };
      }
      if (opIndex === 2) {
        const m1 = randInt(3, 12 + Math.floor(round / 3));
        const m2 = randInt(3, 11 + Math.floor(round / 4));
        const answer = m1 * m2;
        return { prompt: `${m1} × ${m2} = ?`, answer, choices: makeChoices(answer, 14) };
      }
      if (opIndex === 3) {
        const d = randInt(2, 11);
        const q = randInt(3, 14);
        return { prompt: `${d * q} ÷ ${d} = ?`, answer: q, choices: makeChoices(q, 6) };
      }
      if (opIndex === 4) {
        const n = randInt(4, 15);
        const answer = n * n;
        return { prompt: `${n}² = ?`, answer, choices: makeChoices(answer, 16) };
      }
      const a = randInt(2, 9);
      const b = randInt(2, 9);
      const c = randInt(3, 18);
      const answer = a * b + c;
      return { prompt: `${a} × ${b} + ${c} = ?`, answer, choices: makeChoices(answer, 12) };
    },
    (p) => p.prompt,
  );
}

function MathSprintEngine({
  variant,
  onScore,
  onFinish,
  currentScore,
}: {
  variant: "arithmetic" | "algebra";
  onScore: (pts: number, nextStreak: number, msg: string) => void;
  onFinish: (finalScore: number) => void;
  currentScore: number;
}) {
  const totalRounds = variant === "algebra" ? 10 : 12;
  const [round, setRound] = useState(1);
  const [streak, setStreak] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(45);
  const [selected, setSelected] = useState<number | null>(null);
  const [problem, setProblem] = useState<MathProblem | null>(null);

  useEffect(() => {
    const next = createMathProblem(round, variant);
    queueMicrotask(() => setProblem(next));
  }, [round, variant]);

  useEffect(() => {
    if (secondsLeft <= 0) {
      onFinish(currentScore);
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((t) => t - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft, currentScore, onFinish]);

  const handlePick = (val: number) => {
    if (!problem || selected !== null) return;
    setSelected(val);
    const correct = val === problem.answer;
    const nextStreak = correct ? streak + 1 : 0;
    const pts = correct ? 100 + nextStreak * 20 : 0;
    setStreak(nextStreak);
    onScore(
      pts,
      nextStreak,
      correct ? `+${pts} pts` : `Answer: ${problem.answer}`,
    );

    setTimeout(() => {
      setSelected(null);
      if (round >= totalRounds) {
        onFinish(currentScore + pts);
      } else {
        setRound((r) => r + 1);
      }
    }, 420);
  };

  if (!problem) {
    return (
      <div className="py-10 text-center text-[14px] text-[var(--ios-label-secondary)]">
        Preparing sprint…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between text-[13px] font-semibold text-[var(--ios-label-secondary)]">
        <span>
          Round {round} / {totalRounds}
        </span>
        <span className="inline-flex items-center gap-1.5 text-[var(--ios-accent)] tabular-nums">
          <SFClockIcon className="w-4 h-4" />
          {secondsLeft}s
        </span>
      </div>

      <div className="rounded-2xl bg-[var(--ios-elevated-secondary)]/80 border border-[var(--ios-separator)] py-7 px-4 text-center">
        <p className="text-[24px] sm:text-[36px] font-extrabold tracking-tight text-[var(--ios-label)] font-mono">
          {problem.prompt}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {problem.choices.map((choice) => {
          const isChosen = selected === choice;
          const isCorrect = choice === problem.answer;
          let tone =
            "bg-[var(--ios-elevated-secondary)] hover:bg-[var(--ios-accent-tint)] text-[var(--ios-label)] border-[var(--ios-separator)]";
          if (selected !== null) {
            if (isCorrect) {
              tone = "bg-[var(--ios-green)] text-black border-[var(--ios-green)]";
            } else if (isChosen) {
              tone = "bg-[var(--ios-red)] text-white border-[var(--ios-red)]";
            }
          }
          return (
            <button
              key={choice}
              type="button"
              onClick={() => handlePick(choice)}
              className={`ios-touch rounded-2xl border py-4 px-3 text-[20px] font-bold font-mono transition-all active:scale-95 cursor-pointer ${tone}`}
            >
              {choice}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- 2. Memory Matrix Engine (100 Levels, 1 Mistake) ---------------- */

function generateRandomMatrixRound(
  levelIdx: number,
  seen: Set<string>,
): { gridSize: 3 | 4; tiles: number[] } {
  const gridSize: 3 | 4 = levelIdx < 2 ? 3 : 4;
  const total = gridSize * gridSize;
  const targetCount = Math.min(total - 2, 3 + Math.floor(levelIdx * 0.45));

  let tiles: number[] = [];
  let sig = "";

  for (let attempt = 0; attempt < 48; attempt += 1) {
    const pool = Array.from({ length: total }, (_, i) => i);
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    tiles = pool.slice(0, targetCount);
    sig = `${gridSize}:${[...tiles].sort((a, b) => a - b).join("-")}`;
    if (!seen.has(sig) && rememberSignature("recall-grid", sig, 240)) break;
  }

  if (seen.size > 180) seen.clear();
  seen.add(sig);
  return { gridSize, tiles };
}

function MemoryMatrixEngine({
  onScore,
  onFinish,
  currentScore,
}: {
  onScore: (pts: number, nextStreak: number, msg: string) => void;
  onFinish: (finalScore: number) => void;
  currentScore: number;
}) {
  const seenRef = useRef<Set<string>>(new Set());
  const [levelIdx, setLevelIdx] = useState(0);
  const [round, setRound] = useState<{ gridSize: 3 | 4; tiles: number[] }>(() =>
    generateRandomMatrixRound(0, new Set()),
  );
  const [showingPattern, setShowingPattern] = useState(true);
  const [picked, setPicked] = useState<number[]>([]);
  const [wrongTile, setWrongTile] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);

  const targetTiles = round.tiles;
  const totalCells = round.gridSize * round.gridSize;

  useEffect(() => {
    if (!showingPattern) return;
    const durationMs = Math.max(800, 1500 - levelIdx * 12);
    const timer = setTimeout(() => {
      setShowingPattern(false);
    }, durationMs);
    return () => clearTimeout(timer);
  }, [levelIdx, showingPattern]);

  const handleTileTap = (tile: number) => {
    if (showingPattern || wrongTile !== null || picked.includes(tile)) return;

    if (!targetTiles.includes(tile)) {
      setWrongTile(tile);
      setStreak(0);
      onScore(0, 0, "Wrong tile — Game Over!");
      setTimeout(() => {
        onFinish(currentScore);
      }, 700);
      return;
    }

    const nextPicked = [...picked, tile];
    setPicked(nextPicked);

    if (nextPicked.length === targetTiles.length) {
      const nextStreak = streak + 1;
      const pts = 150 + levelIdx * 50;
      setStreak(nextStreak);
      onScore(pts, nextStreak, `+${pts} pts`);

      if (levelIdx + 1 >= MEMORY_MAX_LEVEL) {
        setTimeout(() => {
          onFinish(currentScore + pts);
        }, 650);
        return;
      }

      setTimeout(() => {
        const nextLevel = levelIdx + 1;
        setLevelIdx(nextLevel);
        setRound(generateRandomMatrixRound(nextLevel, seenRef.current));
        setPicked([]);
        setShowingPattern(true);
      }, 650);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-[13px] font-semibold">
        <span className="text-[var(--ios-label-secondary)] tabular-nums">
          Level {levelIdx + 1} / {MEMORY_MAX_LEVEL} • {round.gridSize}×{round.gridSize}
        </span>
        <span
          className={
            wrongTile !== null
              ? "text-[var(--ios-red)]"
              : showingPattern
                ? "text-[var(--ios-accent)]"
                : "text-[var(--ios-green)]"
          }
        >
          {wrongTile !== null
            ? "Game Over!"
            : showingPattern
              ? "Watch pattern..."
              : `Tap ${targetTiles.length - picked.length} more`}
        </span>
      </div>

      <div
        className={`grid gap-2.5 sm:gap-3 w-full max-w-[300px] sm:max-w-[360px] mx-auto ${round.gridSize === 4 ? "grid-cols-4" : "grid-cols-3"
          }`}
      >
        {Array.from({ length: totalCells }).map((_, idx) => {
          const isTarget = targetTiles.includes(idx);
          const isPicked = picked.includes(idx);
          const isWrong = wrongTile === idx;
          const lit = (showingPattern && isTarget) || isPicked;
          return (
            <button
              key={idx}
              type="button"
              aria-label={`Memory tile ${idx + 1}`}
              disabled={showingPattern || wrongTile !== null}
              onClick={() => handleTileTap(idx)}
              className={`aspect-square min-h-[60px] sm:min-h-[72px] rounded-2xl border transition-all duration-200 cursor-pointer active:scale-95 disabled:cursor-default ${isWrong
                ? "bg-[#FF453A] border-white/60"
                : lit
                  ? "bg-[var(--ios-accent)] border-white/60"
                  : "bg-[var(--ios-elevated-secondary)] border-[var(--ios-separator)] hover:border-white/30"
                }`}
            />
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- 3. Quiz Engine ---------------- */

function QuizArenaEngine({
  gameSlug,
  questions,
  onScore,
  onFinish,
  currentScore,
}: {
  gameSlug: string;
  questions: QuizQuestion[];
  onScore: (pts: number, nextStreak: number, msg: string) => void;
  onFinish: (finalScore: number) => void;
  currentScore: number;
}) {
  const [deck, setDeck] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    const fresh = getSessionQuizDeck(gameSlug, questions, 8);
    queueMicrotask(() => {
      setDeck(fresh);
      setIndex(0);
      setSelected(null);
      setStreak(0);
    });
  }, [gameSlug, questions]);

  const q = deck[index];
  if (!q) {
    return (
      <div className="py-6 text-center text-[var(--ios-label-secondary)]">
        Preparing randomized questions…
      </div>
    );
  }

  const handleAnswer = (optIdx: number) => {
    if (selected !== null) return;
    setSelected(optIdx);
    const correct = optIdx === q.correctIndex;
    const nextStreak = correct ? streak + 1 : 0;
    const pts = correct ? 140 + nextStreak * 25 : 20;
    setStreak(nextStreak);
    onScore(pts, nextStreak, correct ? `+${pts} pts` : q.explanation);
  };

  const handleNext = () => {
    if (index + 1 >= deck.length) {
      onFinish(currentScore);
    } else {
      setSelected(null);
      setIndex((i) => i + 1);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-[13px] font-semibold text-[var(--ios-label-secondary)]">
        <span>
          Question {index + 1} / {deck.length}
        </span>
        <span className="text-[var(--ios-accent)] tabular-nums">
          {Math.round(((index + 1) / deck.length) * 100)}%
        </span>
      </div>

      <div className="h-1.5 w-full rounded-full bg-[var(--ios-elevated-secondary)] overflow-hidden">
        <div
          className="h-full rounded-full bg-[var(--ios-accent)] transition-all duration-300"
          style={{ width: `${((index + 1) / deck.length) * 100}%` }}
        />
      </div>

      <h3 className="text-[18px] sm:text-[21px] font-bold leading-snug text-[var(--ios-label)] pt-1">
        {q.prompt}
      </h3>

      <div className="space-y-2.5">
        {q.options.map((opt, idx) => {
          const isChosen = selected === idx;
          const isCorrect = idx === q.correctIndex;
          let classes =
            "bg-[var(--ios-elevated-secondary)] border-[var(--ios-separator)] text-[var(--ios-label)] hover:border-[var(--ios-accent)]/60";
          if (selected !== null) {
            if (isCorrect) {
              classes =
                "bg-[var(--ios-green)]/18 border-[var(--ios-green)] text-[var(--ios-label)]";
            } else if (isChosen) {
              classes =
                "bg-[var(--ios-red)]/18 border-[var(--ios-red)] text-[var(--ios-label)]";
            }
          }

          return (
            <button
              key={opt}
              type="button"
              onClick={() => handleAnswer(idx)}
              className={`ios-touch w-full text-left rounded-2xl border px-4 py-3 text-[15px] sm:text-[16px] font-medium transition-all flex items-center justify-between gap-3 cursor-pointer ${classes}`}
            >
              <span>{opt}</span>
              {selected !== null && isCorrect && (
                <span className="text-[12px] font-bold text-[var(--ios-green)] shrink-0">
                  Correct
                </span>
              )}
            </button>
          );
        })}
      </div>

      {selected !== null && (
        <div className="rounded-2xl bg-[var(--ios-elevated-secondary)]/70 border border-[var(--ios-separator)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-[13px] leading-relaxed text-[var(--ios-label-secondary)]">
            {q.explanation}
          </p>
          <button
            type="button"
            onClick={handleNext}
            className="oxyain-btn-primary ios-touch shrink-0 px-5 text-[14px] cursor-pointer"
          >
            {index + 1 >= deck.length ? "Finish" : "Next"}
          </button>
        </div>
      )}
    </div>
  );
}
