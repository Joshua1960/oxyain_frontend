"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { ThreeRaceViewport } from "@/components/games/ThreeRaceViewport";
import {
  ArenaQuestionDock,
  ArenaViewportHud,
} from "@/components/games/ArenaHudAndQuizDeck";
import { ArenaStatusSheet } from "@/components/games/ArenaStatusSheet";
import {
  ArenaReplayDock,
  ArenaReplayTopBar,
} from "@/components/games/ArenaReplayDock";
import {
  DIFFICULTY_METADATA,
  SUBJECT_METADATA,
  type QuestionDifficultyId,
  type SubjectId,
} from "@/lib/game/questions";
import {
  createMatchState,
  MATCH_LENGTHS,
  reconstructMatchAtReplayStep,
  recordLaneAdjustmentEvent,
  SPORT_CONFIGS,
  stepMatchSimulation,
  submitMatchAnswer,
  type CompetitorCount,
  type MatchLengthId,
  type MatchState,
  type RivalDifficulty,
  type SportDiscipline,
  type VelocityPreset,
} from "@/lib/game/rules";
import { soundFX } from "@/lib/game/sound";
import {
  SFBoltIcon,
  SFBrainIcon,
  SFPlayIcon,
  SFSparklesIcon,
  SFTrophyIcon,
} from "@/components/icons/SFSymbols";

interface ThreeTournamentArenaProps {
  defaultDiscipline?: SportDiscipline;
  defaultSubject?: SubjectId;
  gameSlug?: string;
  xpReward?: number;
}

const DISCIPLINES: SportDiscipline[] = ["racing", "sprinting", "hurdles"];
const SUBJECTS: SubjectId[] = [
  "all",
  "stem",
  "literature",
  "social",
  "business",
  "general",
];
const DIFFICULTIES: QuestionDifficultyId[] = [
  "adaptive",
  "foundation",
  "olympiad",
];
const RACER_COUNTS: CompetitorCount[] = [2, 4, 6, 8];
const MATCH_LENGTH_IDS: MatchLengthId[] = ["sprint", "grand-prix", "endurance"];
const RIVAL_DIFFICULTIES: RivalDifficulty[] = ["easy", "normal", "elite"];
const VELOCITY_PRESETS: VelocityPreset[] = ["cruise", "standard", "turbo"];

export function ThreeTournamentArena({
  defaultDiscipline = "racing",
  defaultSubject = "all",
  gameSlug = "grand-prix-racing",
  xpReward = 220,
}: ThreeTournamentArenaProps) {
  const { user, recordGameSession } = useOxyain();

  // Lobby Config State
  const [discipline, setDiscipline] =
    useState<SportDiscipline>(defaultDiscipline);
  const [subject, setSubject] = useState<SubjectId>(defaultSubject);
  const [difficulty, setDifficulty] =
    useState<QuestionDifficultyId>("adaptive");
  const [competitorCount, setCompetitorCount] = useState<CompetitorCount>(6);
  const [matchLength, setMatchLength] = useState<MatchLengthId>("grand-prix");
  const [rivalDifficulty, setRivalDifficulty] =
    useState<RivalDifficulty>("normal");
  const [velocityPreset, setVelocityPreset] =
    useState<VelocityPreset>("standard");

  // Active Match & Replay State
  const [phase, setPhase] = useState<"lobby" | "active" | "replay">("lobby");
  const [matchUi, setMatchUi] = useState<MatchState | null>(null);
  const [matchInstanceKey, setMatchInstanceKey] = useState(1);
  const [muted, setMuted] = useState(false);
  const [earnedXp, setEarnedXp] = useState(0);

  // Replay State
  const [replayStep, setReplayStep] = useState(0);
  const [isAutoStepping, setIsAutoStepping] = useState(false);
  const [replayRate, setReplayRate] = useState<0.5 | 1 | 2>(1);

  const matchRef = useRef<MatchState | null>(null);
  const recordedFinishStateRef = useRef<MatchState | null>(null);
  const seedCounterRef = useRef(1);
  const xpAwardedThisRunRef = useRef(false);

  const buildAndLaunchMatch = useCallback(() => {
    seedCounterRef.current += 1;
    xpAwardedThisRunRef.current = false;
    setEarnedXp(0);
    setIsAutoStepping(false);
    setReplayStep(0);

    const fresh = createMatchState({
      discipline,
      subject,
      difficulty,
      matchLength,
      competitorCount,
      rivalDifficulty,
      velocityPreset,
      playerName: user.isSignedIn ? user.name.split(" ")[0] : "You",
      seed: seedCounterRef.current,
    });

    matchRef.current = fresh;
    recordedFinishStateRef.current = null;
    setMatchUi(fresh);
    setMatchInstanceKey((k) => k + 1);
    setPhase("active");
  }, [
    competitorCount,
    difficulty,
    discipline,
    matchLength,
    rivalDifficulty,
    subject,
    user.name,
    user.isSignedIn,
    velocityPreset,
  ]);

  const handleAnswer = useCallback(
    (optionIndex: number) => {
      const current = matchRef.current;
      if (!current || current.status !== "playing") return;

      const updated = submitMatchAnswer(current, optionIndex);
      matchRef.current = updated;
      setMatchUi(updated);

      if (updated.lastAnswerFeedback?.isCorrect) {
        soundFX.playCorrectBoost(updated.lastAnswerFeedback.streak);
      } else {
        soundFX.playWrongStumble();
      }
    },
    []
  );

  const handleShiftLane = useCallback((delta: -1 | 1) => {
    const current = matchRef.current;
    if (!current || current.status !== "playing") return;

    const updated = recordLaneAdjustmentEvent(current, delta);
    if (updated !== current) {
      matchRef.current = updated;
      setMatchUi(updated);
      soundFX.playLaneShift();
    }
  }, []);

  const handleTogglePause = useCallback(() => {
    const current = matchRef.current;
    if (!current || current.status === "finished") return;

    const nextStatus = current.status === "paused" ? "playing" : "paused";
    const updated: MatchState = { ...current, status: nextStatus };
    matchRef.current = updated;
    setMatchUi(updated);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFX.setMuted(next);
      return next;
    });
  }, []);

  const handleQuitToLobby = useCallback(() => {
    setIsAutoStepping(false);
    matchRef.current = null;
    setMatchUi(null);
    setPhase("lobby");
  }, []);

  const handleEnterReplay = useCallback(() => {
    const recorded = recordedFinishStateRef.current ?? matchRef.current;
    if (!recorded) return;
    recordedFinishStateRef.current = recorded;

    const stepZeroState = reconstructMatchAtReplayStep(recorded, 0);
    matchRef.current = stepZeroState;
    setReplayStep(0);
    setIsAutoStepping(true);
    setPhase("replay");
  }, []);

  const handleSelectReplayStep = useCallback((stepIndex: number) => {
    const recorded = recordedFinishStateRef.current;
    if (!recorded) return;
    const clamped = Math.max(
      0,
      Math.min(recorded.replayEvents.length - 1, stepIndex)
    );
    setReplayStep(clamped);
    matchRef.current = reconstructMatchAtReplayStep(recorded, clamped);
  }, []);

  const handleExitReplay = useCallback(() => {
    setIsAutoStepping(false);
    if (recordedFinishStateRef.current) {
      matchRef.current = recordedFinishStateRef.current;
      setMatchUi(recordedFinishStateRef.current);
    }
    setPhase("active");
  }, []);

  // Live 60fps simulation ticker while phase === "active"
  useEffect(() => {
    if (phase !== "active") return;

    let rafId = 0;
    let lastFrameMs = performance.now();
    let lastUiSyncMs = 0;

    const tick = (nowMs: number) => {
      rafId = requestAnimationFrame(tick);
      const dtSec = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
      lastFrameMs = nowMs;

      const current = matchRef.current;
      if (!current || current.status !== "playing") return;

      const { nextState, humanJustFinished } = stepMatchSimulation(
        current,
        dtSec
      );
      matchRef.current = nextState;

      if (humanJustFinished) {
        recordedFinishStateRef.current = nextState;
        setMatchUi(nextState);

        const human =
          nextState.players.find((p) => p.isHuman) ?? nextState.players[0];
        soundFX.playVictoryFanfare(human.rank === 1);

        if (!xpAwardedThisRunRef.current) {
          xpAwardedThisRunRef.current = true;
          const rankBonus = human.rank === 1 ? 80 : human.rank <= 3 ? 40 : 15;
          const accuracyBonus =
            human.answeredCount > 0
              ? Math.round((human.correctCount / human.answeredCount) * 60)
              : 0;
          const totalXp = Math.max(80, xpReward + rankBonus + accuracyBonus - 80);
          setEarnedXp(totalXp);
          void recordGameSession({
            slug: gameSlug,
            mode: "race3d",
            score: human.correctCount * 150,
            accuracy:
              human.answeredCount > 0
                ? Math.round((human.correctCount / human.answeredCount) * 100)
                : undefined,
            xpEarned: totalXp,
          });
        }
        return;
      }

      if (nowMs - lastUiSyncMs >= 75) {
        lastUiSyncMs = nowMs;
        setMatchUi(nextState);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [gameSlug, phase, recordGameSession, xpReward]);

  // Replay Auto-Step Interval
  useEffect(() => {
    if (phase !== "replay" || !isAutoStepping) return;
    const recorded = recordedFinishStateRef.current;
    if (!recorded) return;

    const intervalMs = Math.round(1350 / replayRate);
    const id = window.setInterval(() => {
      setReplayStep((prev) => {
        const next = prev + 1;
        if (next >= recorded.replayEvents.length) {
          setIsAutoStepping(false);
          return prev;
        }
        matchRef.current = reconstructMatchAtReplayStep(recorded, next);
        return next;
      });
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [isAutoStepping, phase, replayRate]);

  // Global Keyboard Shortcuts while playing
  useEffect(() => {
    if (phase !== "active") return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.key === "1" || e.key === "2" || e.key === "3" || e.key === "4") {
        e.preventDefault();
        handleAnswer(Number(e.key) - 1);
      } else if (e.key === "a" || e.key === "A" || e.key === "ArrowLeft") {
        e.preventDefault();
        handleShiftLane(-1);
      } else if (e.key === "d" || e.key === "D" || e.key === "ArrowRight") {
        e.preventDefault();
        handleShiftLane(1);
      } else if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        handleToggleMute();
      } else if (e.key === "p" || e.key === "P" || e.key === "Escape") {
        e.preventDefault();
        handleTogglePause();
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        buildAndLaunchMatch();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    buildAndLaunchMatch,
    handleAnswer,
    handleShiftLane,
    handleToggleMute,
    handleTogglePause,
    phase,
  ]);

  // Swipe lane change handler for mobile touchscreens
  const swipeStartXRef = useRef<number | null>(null);

  // ==================== IMMERSIVE SPLIT 3D STAGE ====================
  if (phase !== "lobby" && matchUi) {
    const activeEvent = matchUi.replayEvents[replayStep];

    return (
      <div className="fixed inset-0 z-50 h-[100dvh] ios-game-stage bg-[#060B14] flex flex-col overflow-hidden">
        {/* Upper Zone: Unobstructed 3D Race Viewport */}
        <div
          className="relative flex-1 min-h-[180px] w-full overflow-hidden"
          onPointerDown={(e) => {
            swipeStartXRef.current = e.clientX;
          }}
          onPointerUp={(e) => {
            if (swipeStartXRef.current === null) return;
            const dx = e.clientX - swipeStartXRef.current;
            swipeStartXRef.current = null;
            if (phase === "active" && Math.abs(dx) >= 34) {
              handleShiftLane(dx > 0 ? 1 : -1);
            }
          }}
        >
          <ThreeRaceViewport
            matchRef={matchRef}
            discipline={matchUi.discipline}
            trackDistanceM={matchUi.trackDistanceM}
            laneCount={matchUi.laneCount}
            hurdlePositionsM={matchUi.hurdlePositionsM}
            isReplayMode={phase === "replay"}
            matchInstanceKey={matchInstanceKey}
          />

          {phase === "active" ? (
            <ArenaViewportHud
              match={matchUi}
              muted={muted}
              onToggleMute={handleToggleMute}
              onPause={handleTogglePause}
              onRestart={buildAndLaunchMatch}
              onQuitToLobby={handleQuitToLobby}
              onShiftLane={handleShiftLane}
            />
          ) : (
            <ArenaReplayTopBar
              activeEvent={activeEvent}
              onExitReplay={handleExitReplay}
            />
          )}
        </div>

        {/* Lower Zone: Docked Compact Apple Question Sheet / Replay Scrubber (Never covers cars) */}
        {phase === "active" ? (
          <ArenaQuestionDock
            match={matchUi}
            onSubmitAnswer={handleAnswer}
          />
        ) : (
          <ArenaReplayDock
            events={matchUi.replayEvents}
            currentStep={replayStep}
            isAutoPlaying={isAutoStepping}
            playbackRate={replayRate}
            onSelectStep={(idx) => {
              setIsAutoStepping(false);
              handleSelectReplayStep(idx);
            }}
            onToggleAutoPlay={() => setIsAutoStepping((v) => !v)}
            onCycleRate={() =>
              setReplayRate((r) => (r === 1 ? 2 : r === 2 ? 0.5 : 1))
            }
          />
        )}

        {phase === "active" && (
          <ArenaStatusSheet
            match={matchUi}
            earnedXp={earnedXp}
            onResume={handleTogglePause}
            onWatchReplay={handleEnterReplay}
            onPlayAgain={buildAndLaunchMatch}
            onQuitToLobby={handleQuitToLobby}
          />
        )}
      </div>
    );
  }

  // ==================== APPLE HIG LOBBY CONFIGURATOR ====================
  const activeSport = SPORT_CONFIGS[discipline];

  return (
    <section
      aria-label="3D Tournament Configurator"
      className="rounded-[26px] border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-4 xs:p-5 sm:p-7 shadow-xl space-y-6"
    >
      {/* Lobby Title Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--ios-separator)]">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--ios-accent)] text-white shadow-md">
            <SFBoltIcon className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ios-accent)]">
              3D WebGL Arena
            </p>
            <h2 className="text-[19px] sm:text-[22px] font-extrabold tracking-tight text-[var(--ios-label)] truncate">
              {activeSport.title}
            </h2>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ios-accent-tint)] px-3 py-1.5 text-[12px] font-bold text-[var(--ios-accent)]">
          <SFSparklesIcon className="w-4 h-4" />
          <span>+{xpReward} XP Base</span>
        </div>
      </div>

      {/* Discipline Picker (Formula / Sprint / Hurdles) */}
      <div>
        <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)] mb-2.5">
          Select Sport Discipline
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {DISCIPLINES.map((id) => {
            const meta = SPORT_CONFIGS[id];
            const selected = discipline === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setDiscipline(id)}
                className={`text-left rounded-[20px] p-4 border transition-all cursor-pointer ${
                  selected
                    ? "bg-[var(--ios-accent-tint)] border-[var(--ios-accent)] shadow-sm"
                    : "bg-[var(--ios-elevated-secondary)]/65 border-[var(--ios-glass-border)] hover:border-[var(--ios-label-tertiary)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[15px] font-bold text-[var(--ios-label)]">
                    {meta.title}
                  </span>
                  <span
                    className={`h-3 w-3 rounded-full shrink-0 ${
                      selected
                        ? "bg-[var(--ios-accent)] ring-4 ring-[var(--ios-accent)]/25"
                        : "bg-[var(--ios-separator)]"
                    }`}
                  />
                </div>
                <p className="text-[12px] font-semibold text-[var(--ios-accent)] mb-1">
                  {meta.subtitle}
                </p>
                <p className="text-[12px] leading-relaxed text-[var(--ios-label-secondary)]">
                  {meta.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Subject Deck Selection */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
            Academic Question Deck
          </p>
          <span className="text-[12px] font-medium text-[var(--ios-label-secondary)] hidden sm:inline">
            {SUBJECT_METADATA[subject].description}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {SUBJECTS.map((subId) => {
            const sub = SUBJECT_METADATA[subId];
            const selected = subject === subId;
            return (
              <button
                key={subId}
                type="button"
                onClick={() => setSubject(subId)}
                className={`ios-touch rounded-2xl px-3.5 py-2.5 text-left border transition-colors cursor-pointer ${
                  selected
                    ? "bg-[var(--ios-accent)] border-[var(--ios-accent)] text-white"
                    : "bg-[var(--ios-elevated-secondary)]/65 border-[var(--ios-glass-border)] text-[var(--ios-label)] hover:bg-[var(--ios-elevated-secondary)]"
                }`}
              >
                <p className="text-[13px] font-bold truncate">{sub.label}</p>
                <p
                  className={`text-[11px] truncate ${
                    selected ? "text-white/80" : "text-[var(--ios-label-tertiary)]"
                  }`}
                >
                  {sub.shortLabel} Deck
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Apple Grouped Settings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Question Difficulty */}
        <div className="rounded-2xl bg-[var(--ios-elevated-secondary)]/60 border border-[var(--ios-glass-border)] p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--ios-label-secondary)]">
            <SFBrainIcon className="w-4 h-4 text-[var(--ios-accent)]" />
            <span>Difficulty Tier</span>
          </div>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--ios-bg-secondary)]/60 p-1">
            {DIFFICULTIES.map((tier) => {
              const active = difficulty === tier;
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setDifficulty(tier)}
                  className={`min-h-[38px] rounded-lg px-2 text-[12px] font-semibold transition-colors cursor-pointer truncate ${
                    active
                      ? "bg-[var(--ios-accent)] text-white shadow-sm"
                      : "text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
                  }`}
                >
                  {DIFFICULTY_METADATA[tier].label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Race Length */}
        <div className="rounded-2xl bg-[var(--ios-elevated-secondary)]/60 border border-[var(--ios-glass-border)] p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--ios-label-secondary)]">
            <SFTrophyIcon className="w-4 h-4 text-[var(--ios-accent)]" />
            <span>Tournament Distance</span>
          </div>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--ios-bg-secondary)]/60 p-1">
            {MATCH_LENGTH_IDS.map((lenId) => {
              const active = matchLength === lenId;
              return (
                <button
                  key={lenId}
                  type="button"
                  onClick={() => setMatchLength(lenId)}
                  className={`min-h-[38px] rounded-lg px-2 text-[12px] font-semibold transition-colors cursor-pointer truncate ${
                    active
                      ? "bg-[var(--ios-accent)] text-white shadow-sm"
                      : "text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
                  }`}
                >
                  {MATCH_LENGTHS[lenId].shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Grid Racers */}
        <div className="rounded-2xl bg-[var(--ios-elevated-secondary)]/60 border border-[var(--ios-glass-border)] p-3.5 space-y-2">
          <span className="block text-[12px] font-semibold text-[var(--ios-label-secondary)]">
            Grid Competitors (Lanes)
          </span>
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-[var(--ios-bg-secondary)]/60 p-1">
            {RACER_COUNTS.map((cnt) => {
              const active = competitorCount === cnt;
              return (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setCompetitorCount(cnt)}
                  className={`min-h-[40px] rounded-lg text-[13px] font-bold tabular-nums transition-colors cursor-pointer ${
                    active
                      ? "bg-[var(--ios-accent)] text-white shadow-sm"
                      : "text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
                  }`}
                >
                  {cnt}
                </button>
              );
            })}
          </div>
        </div>

        {/* Speed & Rival Pace */}
        <div className="rounded-2xl bg-[var(--ios-elevated-secondary)]/60 border border-[var(--ios-glass-border)] p-3.5 space-y-2">
          <span className="block text-[12px] font-semibold text-[var(--ios-label-secondary)]">
            Rival AI Pace & Telemetry Speed
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--ios-bg-secondary)]/60 p-1">
              {RIVAL_DIFFICULTIES.map((rv) => (
                <button
                  key={rv}
                  type="button"
                  onClick={() => setRivalDifficulty(rv)}
                  className={`min-h-[40px] rounded-lg px-1.5 text-[11px] xs:text-[12px] font-semibold capitalize transition-colors cursor-pointer truncate ${
                    rivalDifficulty === rv
                      ? "bg-[var(--ios-accent)] text-white"
                      : "text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
                  }`}
                >
                  {rv}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--ios-bg-secondary)]/60 p-1">
              {VELOCITY_PRESETS.map((vp) => (
                <button
                  key={vp}
                  type="button"
                  onClick={() => setVelocityPreset(vp)}
                  className={`min-h-[40px] rounded-lg px-1.5 text-[11px] xs:text-[12px] font-semibold capitalize transition-colors cursor-pointer truncate ${
                    velocityPreset === vp
                      ? "bg-[var(--ios-accent)] text-white"
                      : "text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
                  }`}
                >
                  {vp}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Controls Quick Hint + Launch Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-[var(--ios-separator)]">
        <p className="text-[12px] text-[var(--ios-label-secondary)] leading-relaxed">
          Keys <span className="font-bold text-[var(--ios-label)]">1–4</span> answer,{" "}
          <span className="font-bold text-[var(--ios-label)]">A / D</span> weave lanes,{" "}
          <span className="font-bold text-[var(--ios-label)]">P</span> pause. Full 3D Replay available on finish.
        </p>

        <button
          type="button"
          onClick={buildAndLaunchMatch}
          className="ios-touch inline-flex items-center justify-center gap-2 rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-bold text-[15px] px-7 py-3.5 shadow-[0_10px_30px_rgba(10,132,255,0.35)] active:scale-[0.98] transition-all cursor-pointer shrink-0"
        >
          <SFPlayIcon className="w-4 h-4" />
          <span>Launch 3D Arena</span>
        </button>
      </div>
    </section>
  );
}
