"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { scaleGameXp, type OxyainGame } from "@/lib/oxyain-data";
import { generateUnique } from "@/lib/game/random-deck";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { soundFX } from "@/lib/game/sound";
import {
  SFArrowCounterClockwiseIcon,
  SFTrophyIcon,
} from "@/components/icons/SFSymbols";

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

export function LetterMemoryTaskArena({
  game,
  autoStart = false,
  onExit,
}: {
  game: OxyainGame;
  autoStart?: boolean;
  onExit?: () => void;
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
    const xp = scaleGameXp(
      Math.max(25, Math.round(game.xpReward * 0.35 + correctAnswers * 3)),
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
      <div className="mx-auto w-full max-w-[480px] rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4 sm:p-8 text-center space-y-5">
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
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={startGame}
            className="oxyain-btn-play ios-touch w-full sm:flex-1 text-[0.9375rem] min-h-[48px] cursor-pointer"
          >
            <SFArrowCounterClockwiseIcon className="w-4 h-4" />
            <span>Play Again</span>
          </button>
          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="oxyain-btn-secondary ios-touch w-full sm:flex-1 text-[0.9375rem] min-h-[48px] cursor-pointer"
            >
              Back to Games
            </button>
          )}
        </div>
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
    <div className="mx-auto w-full max-w-[480px] rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4 sm:p-8 text-center">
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
            className="oxyain-btn-primary flex-1 min-h-[48px] px-5 text-[0.9375rem] cursor-pointer"
          >
            Start Task
          </button>
        )}

        {gameActive && isWarmupPhase && (
          <button
            type="button"
            onClick={handleWarmupNext}
            className="oxyain-btn-primary flex-1 min-h-[48px] px-5 text-[0.9375rem] cursor-pointer"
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
  return generateUnique(
    `backward-span-${mode}-${length}`,
    () => {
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
    },
    (seq) => seq.join(""),
  );
}

export function BackwardSpanArena({
  game,
  autoStart = false,
  onExit,
}: {
  game: OxyainGame;
  autoStart?: boolean;
  onExit?: () => void;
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
        const xp = scaleGameXp(
          score > 0 ? Math.max(30, Math.round(game.xpReward * 0.4 + score / 4)) : 10,
        );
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
    <div className="mx-auto w-full max-w-[500px] rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 sm:p-8 text-center">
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
              className={`flex-1 min-h-[44px] px-1.5 sm:px-2.5 py-2 text-[0.8125rem] font-semibold rounded-lg border transition-all cursor-pointer ${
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
            className="oxyain-btn-primary flex-1 min-h-[48px] px-5 text-[0.9375rem] cursor-pointer"
          >
            {phase === "gameover" ? "Play Again" : "Start Game"}
          </button>
        )}

        {(phase === "input" || phase === "feedback") && (
          <button
            type="button"
            disabled={phase !== "input"}
            onClick={checkAnswer}
            className="oxyain-btn-primary flex-1 min-h-[48px] px-5 text-[0.9375rem] cursor-pointer"
          >
            Check Answer
          </button>
        )}

        {phase !== "idle" && (
          <button
            type="button"
            onClick={() => startNewGame(mode)}
            className="oxyain-btn-secondary flex-1 min-h-[48px] px-5 text-[0.9375rem] cursor-pointer"
          >
            Restart
          </button>
        )}

        {phase === "gameover" && onExit && (
          <button
            type="button"
            onClick={onExit}
            className="oxyain-btn-secondary flex-1 min-h-[48px] px-5 text-[0.9375rem] cursor-pointer"
          >
            Back to Games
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
