"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import type { OxyainGame, QuizQuestion } from "@/lib/oxyain-data";
import { useOxyain } from "@/components/providers/OxyainProvider";
import type { SubjectWorldTheme } from "@/components/games/SubjectWorld3DArena";

function ArenaLoadingFallback() {
  return (
    <div
      role="status"
      aria-label="Loading game arena"
      className="rounded-[26px] border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] min-h-[280px] flex items-center justify-center p-6"
    >
      <div className="h-7 w-7 rounded-full border-2 border-[var(--ios-accent)] border-t-transparent animate-spin" />
    </div>
  );
}

const ThreeTournamentArena = dynamic(
  () =>
    import("@/components/games/ThreeTournamentArena").then(
      (m) => m.ThreeTournamentArena,
    ),
  { ssr: false, loading: ArenaLoadingFallback },
);

const IqMemoryGamesArena = dynamic(
  () =>
    import("@/components/games/IqMemoryGamesArena").then(
      (m) => m.IqMemoryGamesArena,
    ),
  { loading: ArenaLoadingFallback },
);

const MemoryCube3DArena = dynamic(
  () =>
    import("@/components/games/MemoryCube3DArena").then(
      (m) => m.MemoryCube3DArena,
    ),
  { ssr: false, loading: ArenaLoadingFallback },
);

const MathRunner3DArena = dynamic(
  () =>
    import("@/components/games/MathRunner3DArena").then(
      (m) => m.MathRunner3DArena,
    ),
  { ssr: false, loading: ArenaLoadingFallback },
);

const SubjectWorld3DArena = dynamic(
  () =>
    import("@/components/games/SubjectWorld3DArena").then(
      (m) => m.SubjectWorld3DArena,
    ),
  { ssr: false, loading: ArenaLoadingFallback },
);
import type { SubjectId } from "@/lib/game/questions";
import {
  SFBoltIcon,
  SFCheckSealIcon,
  SFClockIcon,
  SFFlameIcon,
  SFPlayIcon,
  SFSparklesIcon,
  SFTrophyIcon,
} from "@/components/icons/SFSymbols";

interface PlayableGameArenaProps {
  game: OxyainGame;
  autoStart?: boolean;
  onExit?: () => void;
  exitHref?: string;
}

type ArenaPhase = "ready" | "playing" | "finished";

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

function mapCategoryToWorldTheme(
  category: OxyainGame["category"]
): SubjectWorldTheme {
  switch (category) {
    case "Science":
      return "science";
    case "Logic":
      return "logic";
    case "Geography":
      return "geography";
    default:
      return "word";
  }
}

export function PlayableGameArena({
  game,
  autoStart = false,
  onExit,
  exitHref,
}: PlayableGameArenaProps) {
  const router = useRouter();
  const { recordGameSession } = useOxyain();
  const [arenaMode, setArenaMode] = useState<"game3d" | "race3d" | "drill">(
    game.engineType === "3d-arena" ? "race3d" : "game3d"
  );
  const [phase, setPhase] = useState<ArenaPhase>(autoStart ? "playing" : "ready");

  const resolvedOnExit = useCallback(() => {
    if (onExit) {
      onExit();
    } else if (exitHref) {
      router.push(exitHref);
    }
  }, [exitHref, onExit, router]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [xpAwarded, setXpAwarded] = useState(false);

  const finishGame = useCallback(
    (finalScore: number) => {
      setPhase("finished");
      if (!xpAwarded) {
        const earned = Math.max(
          40,
          Math.round(game.xpReward * 0.6 + finalScore / 15)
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
    [bestStreak, game.slug, game.xpReward, recordGameSession, xpAwarded]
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
    game.engineType === "digit-span" ||
    game.engineType === "odd-one-out" ||
    game.engineType === "missing-operator"
  ) {
    return <IqMemoryGamesArena game={game} autoStart={autoStart} />;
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
    <div className="space-y-3">
      {/* Apple iOS 3-Way Segmented Mode Switch */}
      <div className="flex justify-end">
        <div
          role="group"
          aria-label="Game presentation mode"
          className="grid w-full sm:w-auto grid-cols-3 gap-1 rounded-xl bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-1"
        >
          <button
            type="button"
            onClick={() => setArenaMode("game3d")}
            className={`min-h-[44px] rounded-lg px-2 xs:px-3.5 text-[13px] font-semibold transition-colors cursor-pointer truncate ${arenaMode === "game3d"
              ? "bg-[var(--ios-accent)] text-white shadow-sm"
              : "text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
              }`}
          >
            3D Studio
          </button>
          <button
            type="button"
            onClick={() => setArenaMode("race3d")}
            className={`min-h-[44px] rounded-lg px-2 xs:px-3.5 text-[13px] font-semibold transition-colors cursor-pointer truncate ${arenaMode === "race3d"
              ? "bg-[var(--ios-accent)] text-white shadow-sm"
              : "text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
              }`}
          >
            3D Race
          </button>
          <button
            type="button"
            onClick={() => setArenaMode("drill")}
            className={`min-h-[44px] rounded-lg px-2 xs:px-3.5 text-[13px] font-semibold transition-colors cursor-pointer truncate ${arenaMode === "drill"
              ? "bg-[var(--ios-accent)] text-white shadow-sm"
              : "text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
              }`}
          >
            Quick 2D
          </button>
        </div>
      </div>

      {arenaMode === "game3d" ? (
        game.engineType === "memory-matrix" ? (
          <MemoryCube3DArena
            gameSlug={game.slug}
            gameTitle={game.title}
            xpReward={game.xpReward}
            variant={game.slug === "recall-grid" ? "recall" : "pattern"}
            autoStart={autoStart}
            onExit={onExit || exitHref ? resolvedOnExit : undefined}
          />
        ) : game.engineType === "math-sprint" ? (
          <MathRunner3DArena
            gameSlug={game.slug}
            gameTitle={game.title}
            xpReward={game.xpReward}
            variant={game.slug === "algebra-velocity" ? "algebra" : "arithmetic"}
            autoStart={autoStart}
            onExit={onExit || exitHref ? resolvedOnExit : undefined}
          />
        ) : (
          <SubjectWorld3DArena
            gameSlug={game.slug}
            gameTitle={game.title}
            xpReward={game.xpReward}
            theme={mapCategoryToWorldTheme(game.category)}
            questions={game.questions ?? []}
            autoStart={autoStart}
            onExit={onExit || exitHref ? resolvedOnExit : undefined}
          />
        )
      ) : arenaMode === "race3d" ? (
        <ThreeTournamentArena
          defaultDiscipline={game.defaultSport ?? "racing"}
          defaultSubject={
            game.defaultSubject ?? mapCategoryToSubject(game.category)
          }
          gameSlug={game.slug}
          xpReward={game.xpReward}
        />
      ) : (
        <section
          aria-label={`${game.title} arena`}
          className="rounded-[24px] border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-4 sm:p-6 shadow-xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--ios-separator)]">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--ios-accent)] text-white">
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
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ios-accent-tint)] text-[var(--ios-accent)] px-3 py-1 text-[12px] font-semibold mb-4">
                <SFSparklesIcon className="w-4 h-4" />
                <span>+{game.xpReward} XP</span>
              </div>
              <h3 className="text-[22px] sm:text-[26px] font-bold tracking-tight text-[var(--ios-label)] mb-2">
                Ready to play?
              </h3>
              <p className="text-[14px] sm:text-[15px] leading-relaxed text-[var(--ios-label-secondary)] mb-6">
                {game.description}
              </p>
              <button
                type="button"
                onClick={resetArena}
                className="ios-touch inline-flex items-center justify-center gap-2 rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold px-7 py-3 text-[15px] transition-transform active:scale-95 cursor-pointer"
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
                    +{Math.max(40, Math.round(game.xpReward * 0.6 + score / 15))}
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={resetArena}
                  className="ios-touch w-full sm:w-auto inline-flex items-center justify-center rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold px-6 py-2.5 text-[15px] cursor-pointer"
                >
                  Play Again
                </button>
                <Link
                  href="/dashboard"
                  className="ios-touch w-full sm:w-auto inline-flex items-center justify-center rounded-full bg-[var(--ios-elevated-secondary)] text-[var(--ios-label)] font-semibold px-6 py-2.5 text-[15px]"
                >
                  Dashboard
                </Link>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

/* ---------------- 1. Math Sprint Engine ---------------- */

interface MathProblem {
  prompt: string;
  answer: number;
  choices: number[];
}

function createMathProblem(round: number): MathProblem {
  const a = 4 + ((round * 7 + 3) % 19);
  const b = 3 + ((round * 5 + 2) % 14);
  const opIndex = round % 3;
  let answer = a + b;
  let prompt = `${a} + ${b}`;
  if (opIndex === 1) {
    const big = Math.max(a, b) + 9;
    const small = Math.min(a, b);
    answer = big - small;
    prompt = `${big} − ${small}`;
  } else if (opIndex === 2) {
    const m1 = 3 + (round % 9);
    const m2 = 4 + ((round * 3) % 8);
    answer = m1 * m2;
    prompt = `${m1} × ${m2}`;
  }

  const offsets = [-6, -2, 3, 7];
  const wrongSet = new Set<number>();
  for (const offset of offsets) {
    const candidate = Math.max(1, answer + offset);
    if (candidate !== answer) wrongSet.add(candidate);
  }
  const pool = [answer, ...Array.from(wrongSet).slice(0, 3)];
  const shift = round % 4;
  const choices = pool.map((_, i) => pool[(i + shift) % pool.length]);
  return { prompt, answer, choices };
}

function MathSprintEngine({
  onScore,
  onFinish,
  currentScore,
}: {
  onScore: (pts: number, nextStreak: number, msg: string) => void;
  onFinish: (finalScore: number) => void;
  currentScore: number;
}) {
  const [round, setRound] = useState(1);
  const [streak, setStreak] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [selected, setSelected] = useState<number | null>(null);

  const problem = useMemo(() => createMathProblem(round), [round]);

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
    if (selected !== null) return;
    setSelected(val);
    const correct = val === problem.answer;
    const nextStreak = correct ? streak + 1 : 0;
    const pts = correct ? 100 + nextStreak * 20 : 0;
    setStreak(nextStreak);
    onScore(
      pts,
      nextStreak,
      correct ? `+${pts} pts` : `Answer: ${problem.answer}`
    );

    setTimeout(() => {
      setSelected(null);
      if (round >= 10) {
        onFinish(currentScore + pts);
      } else {
        setRound((r) => r + 1);
      }
    }, 420);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between text-[13px] font-semibold text-[var(--ios-label-secondary)]">
        <span>Round {round} / 10</span>
        <span className="inline-flex items-center gap-1.5 text-[var(--ios-accent)]">
          <SFClockIcon className="w-4 h-4" />
          {secondsLeft}s
        </span>
      </div>

      <div className="rounded-2xl bg-[var(--ios-elevated-secondary)]/80 border border-[var(--ios-separator)] py-7 px-4 text-center">
        <p className="text-[32px] sm:text-[42px] font-extrabold tracking-tight text-[var(--ios-label)] font-mono">
          {problem.prompt} = ?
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

/* ---------------- 2. Memory Matrix Engine ---------------- */

function generateRandomMatrixRound(
  levelIdx: number,
  seen: Set<string>
): { gridSize: 3 | 4; tiles: number[] } {
  const gridSize: 3 | 4 = levelIdx < 2 ? 3 : 4;
  const total = gridSize * gridSize;
  const targetCount = Math.min(total - 2, 3 + Math.floor(levelIdx * 0.85));

  let tiles: number[] = [];
  let sig = "";

  for (let attempt = 0; attempt < 32; attempt += 1) {
    const pool = Array.from({ length: total }, (_, i) => i);
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    tiles = pool.slice(0, targetCount);
    sig = `${gridSize}:${[...tiles].sort((a, b) => a - b).join("-")}`;
    if (!seen.has(sig)) break;
  }

  if (seen.size > 120) seen.clear();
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
    generateRandomMatrixRound(0, new Set())
  );
  const [showingPattern, setShowingPattern] = useState(true);
  const [picked, setPicked] = useState<number[]>([]);
  const [wrongTile, setWrongTile] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);

  const targetTiles = round.tiles;
  const totalCells = round.gridSize * round.gridSize;

  useEffect(() => {
    if (!showingPattern) return;
    const durationMs = Math.max(900, 1500 - levelIdx * 65);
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
        <span className="text-[var(--ios-label-secondary)]">
          Level {levelIdx + 1} • {round.gridSize}×{round.gridSize}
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
                ? "bg-[#FF453A] border-white/60 shadow-[0_0_24px_rgba(255,69,58,0.55)]"
                : lit
                  ? "bg-[var(--ios-accent)] border-white/60 shadow-[0_0_24px_rgba(10,132,255,0.5)]"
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
  questions,
  onScore,
  onFinish,
  currentScore,
}: {
  questions: QuizQuestion[];
  onScore: (pts: number, nextStreak: number, msg: string) => void;
  onFinish: (finalScore: number) => void;
  currentScore: number;
}) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);

  const q = questions[index];
  if (!q) {
    return (
      <div className="py-6 text-center text-[var(--ios-label-secondary)]">
        No questions found.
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
    if (index + 1 >= questions.length) {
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
          Question {index + 1} / {questions.length}
        </span>
        <span className="text-[var(--ios-accent)]">
          {Math.round(((index + 1) / questions.length) * 100)}%
        </span>
      </div>

      <div className="h-1.5 w-full rounded-full bg-[var(--ios-elevated-secondary)] overflow-hidden">
        <div
          className="h-full rounded-full bg-[var(--ios-accent)] transition-all duration-300"
          style={{ width: `${((index + 1) / questions.length) * 100}%` }}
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
            className="ios-touch shrink-0 rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold px-5 py-2 text-[14px] cursor-pointer"
          >
            {index + 1 >= questions.length ? "Finish" : "Next →"}
          </button>
        </div>
      )}
    </div>
  );
}
