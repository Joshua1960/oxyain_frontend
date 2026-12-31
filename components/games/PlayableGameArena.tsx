"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { scaleGameXp, type OxyainGame, type QuizQuestion } from "@/lib/oxyain-data";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { generateUnique } from "@/lib/game/random-deck";
import { getSessionQuizDeck } from "@/lib/game/subject-banks";
import { soundFX } from "@/lib/game/sound";
import { useGamePaused } from "@/components/games/GamePauseContext";
import { triggerHaptic } from "@/lib/pwa/haptics";
import type { Game3DVariant } from "@/components/games/Game3DObjectStage";
import {
  SFBoltIcon,
  SFCheckSealIcon,
  SFClockIcon,
  SFFlameIcon,
  SFPlayIcon,
  SFTrophyIcon,
  SFXMarkIcon,
} from "@/components/icons/SFSymbols";

const MemoryCube3DArena = dynamic(
  () =>
    import("@/components/games/MemoryCube3DArena").then(
      (m) => m.MemoryCube3DArena,
    ),
  { ssr: false },
);

const Game3DObjectStage = dynamic(
  () =>
    import("@/components/games/Game3DObjectStage").then(
      (m) => m.Game3DObjectStage,
    ),
  { ssr: false },
);

const IqMemoryGamesArena = dynamic(
  () =>
    import("@/components/games/IqMemoryGamesArena").then(
      (m) => m.IqMemoryGamesArena,
    ),
);

const OxyainGamesArena = dynamic(
  () =>
    import("@/components/games/OxyainGamesArena").then(
      (m) => m.OxyainGamesArena,
    ),
);

interface PlayableGameArenaProps {
  game: OxyainGame;
  autoStart?: boolean;
  onExit?: () => void;
  exitHref?: string;
}

type ArenaPhase = "ready" | "playing" | "finished";

function mapQuiz3DVariant(slug: string): Game3DVariant {
  if (slug === "quantum-quiz") return "atom";
  if (slug === "geo-atlas-sprint") return "globe";
  if (slug === "lexicon-duel") return "prism";
  return "cryptex";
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

  if (game.engineType === "memory-matrix") {
    return (
      <MemoryCube3DArena
        gameSlug={game.slug}
        gameTitle={game.title}
        xpReward={game.xpReward}
        autoStart={autoStart}
        onExit={onExit || exitHref ? resolvedOnExit : undefined}
      />
    );
  }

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
    game.engineType === "chimp-test" ||
    game.engineType === "reaction-speed" ||
    game.engineType === "stroop-focus" ||
    game.engineType === "verbal-analogies" ||
    game.engineType === "mechanical-aptitude"
  ) {
    return (
      <OxyainGamesArena
        game={game}
        autoStart={autoStart}
        onExit={onExit || exitHref ? resolvedOnExit : undefined}
      />
    );
  }

  return (
    <section
      aria-label={`${game.title} arena`}
      className="flex-1 min-h-0 flex flex-col justify-between overflow-y-auto no-scrollbar ios-game-stage rounded-[24px] border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-3.5 sm:p-5 gap-2.5"
    >
      <div className="shrink-0 flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--ios-separator)]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--ios-accent)] text-[var(--ios-accent-ink)]">
            <SFBoltIcon className="w-4 h-4" />
          </span>
          <h2 className="text-[0.9375rem] sm:text-[1.0625rem] font-semibold tracking-tight text-[var(--ios-label)] truncate">
            {game.title}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="inline-flex items-center gap-1 rounded-full bg-[var(--ios-elevated-secondary)] px-2.5 py-1 text-[0.75rem] font-semibold text-[var(--ios-label)] tabular-nums">
            <SFTrophyIcon className="w-3.5 h-3.5 text-[var(--ios-accent)]" />
            <span>{score}</span>
          </div>
          <div className="inline-flex items-center gap-1 rounded-full bg-[var(--ios-elevated-secondary)] px-2.5 py-1 text-[0.75rem] font-semibold text-[var(--ios-label)] tabular-nums">
            <SFFlameIcon className="w-3.5 h-3.5 text-[var(--ios-accent)]" />
            <span>{streak}×</span>
          </div>
        </div>
      </div>

      {phase === "ready" && (
        <div className="flex-1 flex flex-col items-center justify-center py-6 text-center max-w-md mx-auto">
          <h3 className="text-[1.375rem] sm:text-[1.625rem] font-bold tracking-tight text-[var(--ios-label)] mb-2">
            Ready to play?
          </h3>
          <p className="text-[0.875rem] sm:text-[0.9375rem] leading-relaxed text-[var(--ios-label-secondary)] mb-5">
            {game.description}
          </p>
          <button
            type="button"
            onClick={resetArena}
            className="oxyain-btn-primary ios-touch px-7 text-[0.9375rem] cursor-pointer"
          >
            <SFPlayIcon className="w-4 h-4" />
            <span>Start</span>
          </button>
        </div>
      )}

      {phase === "playing" && (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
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
              className="shrink-0 text-center text-[0.75rem] font-medium text-[var(--ios-label-secondary)] truncate"
            >
              {feedback}
            </p>
          )}
        </div>
      )}

      {phase === "finished" && (
        <div className="flex-1 flex flex-col items-center justify-center py-4 text-center max-w-md mx-auto">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--ios-green)]/20 text-[var(--ios-green)]">
            <SFCheckSealIcon className="w-7 h-7" />
          </div>
          <h3 className="text-[1.375rem] font-bold tracking-tight text-[var(--ios-label)] mb-1">
            Complete
          </h3>
          <p className="text-[0.8125rem] text-[var(--ios-label-secondary)] mb-4">
            XP added to your Oxyain profile.
          </p>

          <div className="grid grid-cols-3 gap-2 w-full mb-5">
            <div className="rounded-2xl bg-[var(--ios-elevated-secondary)] p-2.5">
              <p className="text-[0.7rem] font-medium text-[var(--ios-label-tertiary)]">
                Score
              </p>
              <p className="text-[1.125rem] font-bold text-[var(--ios-label)] tabular-nums">
                {score}
              </p>
            </div>
            <div className="rounded-2xl bg-[var(--ios-elevated-secondary)] p-2.5">
              <p className="text-[0.7rem] font-medium text-[var(--ios-label-tertiary)]">
                Streak
              </p>
              <p className="text-[1.125rem] font-bold text-[var(--ios-accent)] tabular-nums">
                {bestStreak}×
              </p>
            </div>
            <div className="rounded-2xl bg-[var(--ios-elevated-secondary)] p-2.5">
              <p className="text-[0.7rem] font-medium text-[var(--ios-label-tertiary)]">
                XP
              </p>
              <p className="text-[1.125rem] font-bold text-[var(--ios-green)] tabular-nums">
                +{scaleGameXp(Math.max(40, Math.round(game.xpReward * 0.6 + score / 15)))}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 w-full">
            <button
              type="button"
              onClick={resetArena}
              className="oxyain-btn-primary ios-touch w-full sm:w-auto px-6 text-[0.9375rem] cursor-pointer"
            >
              Play Again
            </button>
            {onExit || exitHref ? (
              <button
                type="button"
                onClick={resolvedOnExit}
                className="oxyain-btn-secondary ios-touch w-full sm:w-auto px-6 text-[0.9375rem] cursor-pointer"
              >
                Back to Games
              </button>
            ) : (
              <Link
                href="/dashboard"
                className="oxyain-btn-secondary ios-touch w-full sm:w-auto px-6 text-[0.9375rem]"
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

/* ---------------- 1. Math Sprint Engine (Multilevel + Timed + 3D Core) ---------------- */

type SprintDifficulty = "easy" | "medium" | "hard";

const SPRINT_DIFF_META: Record<
  SprintDifficulty,
  { label: string; seconds: number; multiplier: number; rounds: number }
> = {
  easy: { label: "Easy", seconds: 60, multiplier: 1, rounds: 10 },
  medium: { label: "Medium", seconds: 45, multiplier: 1.5, rounds: 12 },
  hard: { label: "Hard", seconds: 35, multiplier: 2, rounds: 14 },
};

interface MathProblem {
  prompt: string;
  answer: number;
  choices: number[];
}

function createMathProblem(
  level: number,
  variant: "arithmetic" | "algebra",
): MathProblem {
  const key = variant === "algebra" ? "math-sprint-alg" : "math-sprint-arith";
  return generateUnique(
    key,
    () => {
      if (variant === "algebra") {
        const mode = randInt(0, level === 1 ? 1 : level === 2 ? 3 : 4);
        if (mode === 0) {
          const a = randInt(2, 5 + level * 2);
          const x = randInt(2, 10 + level * 3);
          const b = randInt(2, 16);
          return { prompt: `${a}x + ${b} = ${a * x + b}`, answer: x, choices: makeChoices(x, 6) };
        }
        if (mode === 1) {
          const a = randInt(2, 6 + level * 2);
          const x = randInt(3, 12 + level * 2);
          const b = randInt(2, 14);
          return { prompt: `${a}x − ${b} = ${a * x - b}`, answer: x, choices: makeChoices(x, 6) };
        }
        if (mode === 2) {
          const d = randInt(2, 5);
          const q = randInt(2, 10);
          const b = randInt(1, 10);
          const answer = d * q;
          return { prompt: `x / ${d} + ${b} = ${q + b}`, answer, choices: makeChoices(answer, d * 2 + 2) };
        }
        if (mode === 3) {
          const a = randInt(2, 6);
          const b = randInt(1, 9);
          const x = randInt(2, 12);
          return { prompt: `${a}(x + ${b}) = ${a * (x + b)}`, answer: x, choices: makeChoices(x, 5) };
        }
        const a = randInt(4, 9);
        const c = randInt(2, a - 1);
        const x = randInt(2, 11);
        const b = randInt(1, 12);
        return { prompt: `${a}x + ${b} = ${c}x + ${(a - c) * x + b}`, answer: x, choices: makeChoices(x, 5) };
      }

      const maxOp = level === 1 ? 2 : level === 2 ? 4 : 5;
      const opIndex = randInt(0, maxOp);
      if (opIndex === 0) {
        const a = randInt(6, 28 + level * 14);
        const b = randInt(5, 24 + level * 12);
        const answer = a + b;
        return { prompt: `${a} + ${b} = ?`, answer, choices: makeChoices(answer, 11) };
      }
      if (opIndex === 1) {
        const big = randInt(18, 52 + level * 18);
        const small = randInt(5, big - 4);
        const answer = big - small;
        return { prompt: `${big} − ${small} = ?`, answer, choices: makeChoices(answer, 11) };
      }
      if (opIndex === 2) {
        const m1 = randInt(2, 8 + level * 2);
        const m2 = randInt(2, 8 + level * 2);
        const answer = m1 * m2;
        return { prompt: `${m1} × ${m2} = ?`, answer, choices: makeChoices(answer, 14) };
      }
      if (opIndex === 3) {
        const d = randInt(2, 10);
        const q = randInt(3, 13);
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
    40,
    260,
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
  const paused = useGamePaused();
  const [difficulty, setDifficulty] = useState<SprintDifficulty>("medium");
  const meta = SPRINT_DIFF_META[difficulty];
  const [round, setRound] = useState(1);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(meta.seconds);
  const [selected, setSelected] = useState<number | null>(null);
  const [pulse, setPulse] = useState<"idle" | "correct" | "wrong">("idle");
  const [problem, setProblem] = useState<MathProblem | null>(null);

  const stageLevel = Math.min(3, 1 + Math.floor(correctCount / 4));

  useEffect(() => {
    const next = createMathProblem(stageLevel, variant);
    queueMicrotask(() => setProblem(next));
  }, [round, stageLevel, variant]);

  useEffect(() => {
    if (paused) return;
    if (secondsLeft <= 0) {
      onFinish(currentScore);
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((t) => t - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [paused, secondsLeft, currentScore, onFinish]);

  const changeDifficulty = (nextDiff: SprintDifficulty) => {
    setDifficulty(nextDiff);
    setRound(1);
    setCorrectCount(0);
    setStreak(0);
    setSelected(null);
    setPulse("idle");
    setSecondsLeft(SPRINT_DIFF_META[nextDiff].seconds);
  };

  const handlePick = useCallback((val: number) => {
    if (!problem || selected !== null || paused) return;
    setSelected(val);
    const correct = val === problem.answer;
    const nextStreak = correct ? streak + 1 : 0;
    const pts = correct ? Math.round((100 + nextStreak * 20) * meta.multiplier * (1 + (stageLevel - 1) * 0.25)) : 0;
    setStreak(nextStreak);
    if (correct) {
      soundFX.playCorrectBoost(nextStreak);
      setCorrectCount((c) => c + 1);
      setPulse("correct");
      triggerHaptic("light");
    } else {
      soundFX.playWrongStumble();
      setPulse("wrong");
      triggerHaptic("medium");
    }
    onScore(
      pts,
      nextStreak,
      correct ? `+${pts} pts · Level ${stageLevel}` : `Answer: ${problem.answer}`,
    );

    setTimeout(() => {
      setSelected(null);
      setPulse("idle");
      if (round >= meta.rounds) {
        onFinish(currentScore + pts);
      } else {
        setRound((r) => r + 1);
      }
    }, 380);
  }, [currentScore, meta.multiplier, meta.rounds, onFinish, onScore, paused, problem, round, selected, stageLevel, streak]);

  useEffect(() => {
    if (!problem || selected !== null || paused) return;
    const onKey = (e: KeyboardEvent) => {
      const idx = ["1", "2", "3", "4"].indexOf(e.key);
      if (idx !== -1 && problem.choices[idx] !== undefined) {
        e.preventDefault();
        handlePick(problem.choices[idx]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handlePick, paused, problem, selected]);

  const pct = Math.max(0, Math.min(100, (secondsLeft / meta.seconds) * 100));

  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
      <div
        role="radiogroup"
        aria-label="Difficulty level"
        className="grid grid-cols-3 gap-1.5 p-1 rounded-[12px] border border-[var(--ios-glass-border)] bg-[var(--ios-elevated-secondary)] shrink-0"
      >
        {(["easy", "medium", "hard"] as const).map((tier) => {
          const active = difficulty === tier;
          return (
            <button
              key={tier}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => changeDifficulty(tier)}
              className={`min-h-[38px] rounded-[9px] text-[0.75rem] sm:text-[0.8125rem] font-semibold transition-all cursor-pointer ${
                active
                  ? "bg-[#FFA365] text-[#0B0D12] font-bold border-2 border-[var(--ios-label)]"
                  : "border-2 border-transparent text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
              }`}
            >
              {SPRINT_DIFF_META[tier].label}
            </button>
          );
        })}
      </div>

      {/* Responsive Split-View on Tablet/Desktop (Single column lower thumb zone on phone) */}
      <div className="flex-1 min-h-0 flex flex-col md:grid md:grid-cols-12 md:items-center gap-2.5 md:gap-5">
        <div className="flex flex-col gap-2.5 md:col-span-5">
          <Game3DObjectStage
            variant="math-core"
            streak={streak}
            pulse={pulse}
            label={`Level ${stageLevel} · ${round}/${meta.rounds}`}
          />

          <div
            className={`rounded-2xl bg-[var(--ios-elevated-secondary)]/80 border border-[var(--ios-separator)] py-4 sm:py-5 px-3 text-center ${
              pulse === "correct"
                ? "oxyain-pop-soft border-[var(--ios-green)]"
                : pulse === "wrong"
                  ? "oxyain-shake border-[var(--ios-red)]"
                  : ""
            }`}
          >
            <p className="text-[1.375rem] sm:text-[2rem] font-extrabold tracking-tight text-[var(--ios-label)] font-mono tabular-nums">
              {problem ? problem.prompt : "…"}
            </p>
          </div>
        </div>

        <div className="mt-auto md:mt-0 flex flex-col gap-2.5 md:col-span-7">
          <div className="space-y-1.5 shrink-0">
            <div className="flex items-center justify-between text-[0.75rem] font-semibold text-[var(--ios-label-secondary)]">
              <span className="tabular-nums">
                Round {round} / {meta.rounds}
              </span>
              <span className="inline-flex items-center gap-1 text-[var(--ios-accent)] tabular-nums">
                <SFClockIcon className="w-3.5 h-3.5" />
                {secondsLeft}s
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[var(--ios-elevated-secondary)] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  secondsLeft <= 8 ? "bg-[var(--ios-red)]" : "bg-[var(--ios-accent)]"
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {(problem?.choices ?? []).map((choice, choiceIdx) => {
              const isChosen = selected === choice;
              const isCorrect = problem !== null && choice === problem.answer;
              let tone =
                "bg-[var(--ios-elevated-secondary)] hover:bg-[var(--ios-accent-tint)] text-[var(--ios-label)] border-[var(--ios-separator)]";
              if (selected !== null) {
                if (isCorrect) {
                  tone = "bg-[var(--ios-green)] text-black border-[var(--ios-green)] oxyain-pop-soft";
                } else if (isChosen) {
                  tone = "bg-[var(--ios-red)] text-white border-[var(--ios-red)] oxyain-shake";
                }
              }
              return (
                <button
                  key={choice}
                  type="button"
                  onClick={() => handlePick(choice)}
                  className={`ios-touch min-h-[54px] rounded-2xl border py-3 px-3 text-[1.125rem] sm:text-[1.25rem] font-bold font-mono tabular-nums transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-2 ${tone}`}
                >
                  <kbd className="hidden md:inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-current/25 text-[0.6875rem] font-semibold opacity-65">
                    {choiceIdx + 1}
                  </kbd>
                  <span>{choice}</span>
                  {selected !== null && isCorrect && (
                    <SFCheckSealIcon className="w-4 h-4 shrink-0" />
                  )}
                  {selected !== null && isChosen && !isCorrect && (
                    <SFXMarkIcon className="w-4 h-4 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          <p className="hidden md:flex items-center justify-center gap-2 text-[0.75rem] text-[var(--ios-label-tertiary)]">
            <kbd className="rounded border border-[var(--ios-glass-border)] px-1.5 py-0.5 font-mono text-[0.6875rem]">1–4</kbd> Answer
            <span aria-hidden="true">·</span>
            <kbd className="rounded border border-[var(--ios-glass-border)] px-1.5 py-0.5 font-mono text-[0.6875rem]">P</kbd> Pause
            <span aria-hidden="true">·</span>
            <kbd className="rounded border border-[var(--ios-glass-border)] px-1.5 py-0.5 font-mono text-[0.6875rem]">M</kbd> Mute
          </p>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 2. Quiz Engine (3 Progressive Levels + Timed + 3D Stage) ---------------- */

function getQuizLevelMeta(questionIdx: number): { level: 1 | 2 | 3; limitSec: number } {
  if (questionIdx < 3) return { level: 1, limitSec: 18 };
  if (questionIdx < 6) return { level: 2, limitSec: 14 };
  return { level: 3, limitSec: 11 };
}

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
  const paused = useGamePaused();
  const [deck, setDeck] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [streak, setStreak] = useState(0);
  const [pulse, setPulse] = useState<"idle" | "correct" | "wrong">("idle");
  const [timeLeft, setTimeLeft] = useState(18);

  const levelMeta = getQuizLevelMeta(index);

  useEffect(() => {
    const fresh = getSessionQuizDeck(gameSlug, questions, 8);
    queueMicrotask(() => {
      setDeck(fresh);
      setIndex(0);
      setSelected(null);
      setTimedOut(false);
      setStreak(0);
      setTimeLeft(getQuizLevelMeta(0).limitSec);
    });
  }, [gameSlug, questions]);

  useEffect(() => {
    if (paused || deck.length === 0 || selected !== null || timedOut) return;
    if (timeLeft <= 0) {
      queueMicrotask(() => {
        setTimedOut(true);
        setSelected(-1);
        setStreak(0);
        setPulse("wrong");
        soundFX.playWrongStumble();
        triggerHaptic("medium");
        onScore(0, 0, "Time's up!");
      });
      return;
    }
    const id = window.setInterval(() => {
      setTimeLeft((t) => Math.max(0, t - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [deck.length, onScore, paused, selected, timeLeft, timedOut]);

  const q = deck[index];

  const handleAnswer = useCallback((optIdx: number) => {
    if (!q || selected !== null || paused) return;
    setSelected(optIdx);
    const correct = optIdx === q.correctIndex;
    const nextStreak = correct ? streak + 1 : 0;
    const speedBonus = correct ? timeLeft * 6 : 0;
    const pts = correct ? 140 + nextStreak * 25 + speedBonus : 0;
    setStreak(nextStreak);
    setPulse(correct ? "correct" : "wrong");
    if (correct) {
      soundFX.playCorrectBoost(nextStreak);
    } else {
      soundFX.playWrongStumble();
    }
    triggerHaptic(correct ? "light" : "medium");
    onScore(pts, nextStreak, correct ? `+${pts} pts (+${speedBonus} speed)` : q.explanation);
  }, [onScore, paused, q, selected, streak, timeLeft]);

  const handleNext = useCallback(() => {
    if (index + 1 >= deck.length) {
      onFinish(currentScore);
    } else {
      const nextIdx = index + 1;
      setSelected(null);
      setTimedOut(false);
      setPulse("idle");
      setIndex(nextIdx);
      setTimeLeft(getQuizLevelMeta(nextIdx).limitSec);
    }
  }, [currentScore, deck.length, index, onFinish]);

  useEffect(() => {
    if (!q || paused) return;
    const onKey = (e: KeyboardEvent) => {
      if (selected === null) {
        const idx = ["1", "2", "3", "4"].indexOf(e.key);
        if (idx !== -1 && q.options[idx] !== undefined) {
          e.preventDefault();
          handleAnswer(idx);
        }
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleAnswer, handleNext, paused, q, selected]);

  if (!q) {
    return (
      <div className="flex-1 flex items-center justify-center text-[0.875rem] text-[var(--ios-label-secondary)]">
        Preparing randomized questions…
      </div>
    );
  }

  const timePct = Math.max(0, Math.min(100, (timeLeft / levelMeta.limitSec) * 100));

  return (
    <div className="flex-1 min-h-0 flex flex-col md:grid md:grid-cols-12 md:items-center gap-2.5 md:gap-5">
      <div className="flex flex-col gap-2.5 md:col-span-5">
        <Game3DObjectStage
          variant={mapQuiz3DVariant(gameSlug)}
          streak={streak}
          pulse={pulse}
          label={`Level ${levelMeta.level} · Q${index + 1}/${deck.length}`}
        />

        <h3 className="text-[1rem] sm:text-[1.1875rem] font-semibold leading-snug text-[var(--ios-label)] shrink-0">
          {q.prompt}
        </h3>
      </div>

      <div className="mt-auto md:mt-0 flex flex-col gap-2.5 md:col-span-7">
        <div className="space-y-1 shrink-0">
          <div className="flex items-center justify-between text-[0.75rem] font-semibold text-[var(--ios-label-secondary)]">
            <span className="tabular-nums">
              Level {levelMeta.level} · Question {index + 1} / {deck.length}
            </span>
            <span className="inline-flex items-center gap-1 text-[var(--ios-accent)] tabular-nums">
              <SFClockIcon className="w-3.5 h-3.5" />
              {timeLeft}s
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[var(--ios-elevated-secondary)] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                timeLeft <= 4 ? "bg-[var(--ios-red)]" : "bg-[var(--ios-accent)]"
              }`}
              style={{ width: `${timePct}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {q.options.map((opt, idx) => {
            const isChosen = selected === idx;
            const isCorrect = idx === q.correctIndex;
            let classes =
              "bg-[var(--ios-elevated-secondary)] border-[var(--ios-separator)] text-[var(--ios-label)] hover:border-[var(--ios-accent)]/60";
            if (selected !== null) {
              if (isCorrect) {
                classes =
                  "bg-[var(--ios-green)]/18 border-[var(--ios-green)] text-[var(--ios-label)] oxyain-pop-soft";
              } else if (isChosen) {
                classes =
                  "bg-[var(--ios-red)]/18 border-[var(--ios-red)] text-[var(--ios-label)] oxyain-shake";
              }
            }

            return (
              <button
                key={opt}
                type="button"
                onClick={() => handleAnswer(idx)}
                className={`ios-touch min-h-[48px] w-full text-left rounded-2xl border px-3.5 py-2.5 text-[0.875rem] sm:text-[0.9375rem] font-medium transition-all flex items-center justify-between gap-2 cursor-pointer ${classes}`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <kbd className="hidden md:inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[var(--ios-glass-border)] text-[0.6875rem] font-semibold text-[var(--ios-label-secondary)]">
                    {idx + 1}
                  </kbd>
                  <span className="leading-snug">{opt}</span>
                </span>
                {selected !== null && isCorrect && (
                  <span className="inline-flex items-center gap-1 text-[0.7rem] font-bold text-[var(--ios-green)] shrink-0">
                    <SFCheckSealIcon className="w-3.5 h-3.5" />
                    Correct
                  </span>
                )}
                {selected !== null && isChosen && !isCorrect && (
                  <span className="inline-flex items-center gap-1 text-[0.7rem] font-bold text-[var(--ios-red)] shrink-0">
                    <SFXMarkIcon className="w-3.5 h-3.5" />
                    Wrong
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {selected !== null && (
          <div className="shrink-0 rounded-2xl bg-[var(--ios-elevated-secondary)]/75 border border-[var(--ios-separator)] px-3.5 py-2.5 flex items-center justify-between gap-3">
            <p className="text-[0.75rem] sm:text-[0.8125rem] leading-snug text-[var(--ios-label-secondary)] line-clamp-2 min-w-0">
              {timedOut ? "Time's up! " : ""}
              {q.explanation}
            </p>
            <button
              type="button"
              onClick={handleNext}
              className="oxyain-btn-primary ios-touch shrink-0 min-h-[42px] px-5 text-[0.875rem] cursor-pointer"
            >
              {index + 1 >= deck.length ? "Finish" : "Next"}
            </button>
          </div>
        )}

        <p className="hidden md:flex items-center justify-center gap-2 text-[0.75rem] text-[var(--ios-label-tertiary)]">
          <kbd className="rounded border border-[var(--ios-glass-border)] px-1.5 py-0.5 font-mono text-[0.6875rem]">1–4</kbd> Answer
          <span aria-hidden="true">·</span>
          <kbd className="rounded border border-[var(--ios-glass-border)] px-1.5 py-0.5 font-mono text-[0.6875rem]">Enter</kbd> Next
          <span aria-hidden="true">·</span>
          <kbd className="rounded border border-[var(--ios-glass-border)] px-1.5 py-0.5 font-mono text-[0.6875rem]">P</kbd> Pause
        </p>
      </div>
    </div>
  );
}
