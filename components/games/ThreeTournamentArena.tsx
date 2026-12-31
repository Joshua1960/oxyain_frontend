"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { scaleGameXp } from "@/lib/oxyain-data";

const ThreeRaceViewport = dynamic(
  () =>
    import("@/components/games/ThreeRaceViewport").then(
      (m) => m.ThreeRaceViewport
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full bg-[#5BA3E0] flex items-center justify-center">
        <span className="rounded-full bg-[#0B1220]/75 px-4 py-2 text-[13px] font-semibold text-white">
          Oxyain...
        </span>
      </div>
    ),
  }
);
import {
  ArenaQuestionDock,
  ArenaViewportHud,
  type AnswerRevealState,
} from "@/components/games/ArenaHudAndQuizDeck";
import { ArenaStatusSheet } from "@/components/games/ArenaStatusSheet";
import { MultiplayerWaitingRoom } from "@/components/games/MultiplayerWaitingRoom";
import {
  ArenaSportArtwork,
  CompassBadgeIcon,
  MicroscopeBadgeIcon,
} from "@/components/games/ArenaSportArt";
import {
  ArenaReplayDock,
  ArenaReplayTopBar,
} from "@/components/games/ArenaReplayDock";
import {
  getOrCreateLocalPlayerId,
  multiplayerRoomClient,
  normalizeRoomCode,
  type RoomProgressUpdate,
  type RoomState,
} from "@/lib/game/multiplayer-room";
import { preloadRaceModel } from "@/lib/game/race-models";
import {
  SUBJECT_METADATA,
  type QuestionDifficultyId,
  type SubjectId,
} from "@/lib/game/questions";
import {
  createMatchState,
  MATCH_LENGTHS,
  reconstructMatchAtReplayStep,
  recordLaneAdjustmentEvent,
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
  SFPlayIcon,
  SFUsersIcon,
} from "@/components/icons/SFSymbols";

interface ThreeTournamentArenaProps {
  defaultDiscipline?: SportDiscipline;
  defaultSubject?: SubjectId;
  gameSlug?: string;
  xpReward?: number;
}

const SPORT_CARDS: Array<{
  id: SportDiscipline;
  title: string;
  subtitle: string;
  gradientClass: string;
}> = [
  {
    id: "racing",
    title: "Car Racing",
    subtitle: "Scale up your speedometer.",
    gradientClass: "bg-[linear-gradient(135deg,#3A125C_0%,#240C42_55%,#120624_100%)]",
  },
  {
    id: "sprinting",
    title: "Sprints",
    subtitle: "Test your reflexes down the running track.",
    gradientClass: "bg-[linear-gradient(135deg,#0D46C4_0%,#082E85_55%,#051745_100%)]",
  },
  {
    id: "bike",
    title: "Bike Racing",
    subtitle: "Fast, consecutive answers unlock win streaks.",
    gradientClass: "bg-[linear-gradient(135deg,#139E54_0%,#0C6034_55%,#072B1A_100%)]",
  },
];

const CATEGORY_CARDS: Array<{
  id: SubjectId;
  label: string;
  bgClass: string;
  iconSrc?: string;
  iconType?: "compass" | "microscope";
  comingSoon?: boolean;
}> = [
  { id: "all", label: "All Disciplines", bgClass: "bg-[#F26430]" },
  {
    id: "stem",
    label: "STEM & Maths",
    bgClass: "bg-[#FF9F0A]",
    iconSrc: "/images/crhox/calculator-3d.png",
  },
  {
    id: "social",
    label: "History & Geography",
    bgClass: "bg-[#0B2763]",
    iconType: "compass",
  },
  {
    id: "general",
    label: "Medicine",
    bgClass: "bg-[#0B7299]",
    iconType: "microscope",
  },
  {
    id: "literature",
    label: "Language & Literature",
    bgClass: "bg-[#B91414]",
    iconSrc: "/images/crhox/open-book.png",
  },
  {
    id: "business",
    label: "Custom",
    bgClass: "bg-[#6E6BF2]",
    comingSoon: true,
  },
];

const DIFFICULTY_TIERS: Array<{
  id: QuestionDifficultyId;
  rival: RivalDifficulty;
  label: string;
}> = [
  { id: "foundation", rival: "easy", label: "Easy" },
  { id: "adaptive", rival: "normal", label: "Medium" },
  { id: "olympiad", rival: "elite", label: "Elite" },
];

const DEFAULT_SOLO_COMPETITORS: CompetitorCount = 5;
const DEFAULT_ROOM_MAX_PLAYERS: CompetitorCount = 8;
const MATCH_LENGTH_IDS: MatchLengthId[] = ["sprint", "grand-prix", "endurance"];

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
  const [subject, setSubject] = useState<SubjectId>(
    defaultSubject === "business" ? "all" : defaultSubject,
  );
  const [showCustomInfo, setShowCustomInfo] = useState(false);
  const [difficulty, setDifficulty] =
    useState<QuestionDifficultyId>("adaptive");
  const [matchLength, setMatchLength] = useState<MatchLengthId>("grand-prix");
  const [rivalDifficulty, setRivalDifficulty] =
    useState<RivalDifficulty>("normal");
  const [velocityPreset] = useState<VelocityPreset>("standard");

  // Play Mode State (Single player vs Shared-room multiplayer)
  const [playMode, setPlayMode] = useState<"single" | "multiplayer">("single");
  const [mobileSetupStep, setMobileSetupStep] = useState<"category" | "options">(
    "category",
  );
  const [localPlayerId] = useState<string>(() => getOrCreateLocalPlayerId());
  const [customDisplayName, setCustomDisplayName] = useState<string | null>(
    null,
  );
  const playerDisplayName =
    customDisplayName ??
    (user.isSignedIn && user.name ? user.name.split(" ")[0] : "Racer");
  const [joinCodeInput, setJoinCodeInput] = useState("");
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [roomBusy, setRoomBusy] = useState(false);
  const [countdownSec, setCountdownSec] = useState<number | null>(null);

  // Active Match & Replay State
  const [phase, setPhase] = useState<"lobby" | "waiting" | "active" | "replay">(
    "lobby",
  );
  const [matchUi, setMatchUi] = useState<MatchState | null>(null);
  const [matchInstanceKey, setMatchInstanceKey] = useState(1);
  const [muted, setMuted] = useState<boolean>(() => soundFX.isMuted());
  const [earnedXp, setEarnedXp] = useState(0);

  // Replay State
  const [replayStep, setReplayStep] = useState(0);
  const [isAutoStepping, setIsAutoStepping] = useState(false);
  const [replayRate, setReplayRate] = useState<0.5 | 1 | 2>(1);

  // Launch Countdown & Answer Reveal Lock
  const [launchStep, setLaunchStep] = useState<3 | 2 | 1 | "GO" | null>(null);
  const [answerReveal, setAnswerReveal] = useState<AnswerRevealState | null>(
    null,
  );

  const matchRef = useRef<MatchState | null>(null);
  const recordedFinishStateRef = useRef<MatchState | null>(null);
  const seedCounterRef = useRef(0);
  const xpAwardedThisRunRef = useRef(false);
  const activeRoomRef = useRef<RoomState | null>(null);
  const launchedRoomSeedRef = useRef<number | null>(null);
  const phaseRef = useRef<"lobby" | "waiting" | "active" | "replay">(phase);
  const mobileSetupStepRef = useRef<"category" | "options">(mobileSetupStep);
  const launchStepRef = useRef<3 | 2 | 1 | "GO" | null>(null);
  const launchTimersRef = useRef<number[]>([]);
  const answerLockTimerRef = useRef<number | null>(null);

  const clearLaunchTimers = useCallback(() => {
    for (const id of launchTimersRef.current) {
      window.clearTimeout(id);
    }
    launchTimersRef.current = [];
  }, []);

  const clearAnswerLock = useCallback(() => {
    if (answerLockTimerRef.current !== null) {
      window.clearTimeout(answerLockTimerRef.current);
      answerLockTimerRef.current = null;
    }
    setAnswerReveal(null);
  }, []);

  const startLaunchCountdown = useCallback(
    (isMultiplayer: boolean) => {
      clearLaunchTimers();
      if (isMultiplayer) {
        launchStepRef.current = "GO";
        setLaunchStep("GO");
        soundFX.playCorrectBoost(2);
        launchTimersRef.current.push(
          window.setTimeout(() => {
            launchStepRef.current = null;
            setLaunchStep(null);
          }, 500),
        );
        return;
      }

      launchStepRef.current = 3;
      setLaunchStep(3);
      soundFX.playSoftTick();

      launchTimersRef.current.push(
        window.setTimeout(() => {
          launchStepRef.current = 2;
          setLaunchStep(2);
          soundFX.playSoftTick();
        }, 550),
        window.setTimeout(() => {
          launchStepRef.current = 1;
          setLaunchStep(1);
          soundFX.playSoftTick();
        }, 1100),
        window.setTimeout(() => {
          launchStepRef.current = "GO";
          setLaunchStep("GO");
          soundFX.playCorrectBoost(2);
        }, 1650),
        window.setTimeout(() => {
          launchStepRef.current = null;
          setLaunchStep(null);
        }, 2150),
      );
    },
    [clearLaunchTimers],
  );

  useEffect(() => {
    activeRoomRef.current = roomState;
  }, [roomState]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    mobileSetupStepRef.current = mobileSetupStep;
  }, [mobileSetupStep]);

  const clearRoomQueryParam = useCallback(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (url.searchParams.has("room")) {
      url.searchParams.delete("room");
      window.history.replaceState(
        { oxyainPlayStage: "lobby" },
        "",
        `${url.pathname}${url.search}${url.hash}`,
      );
    }
  }, []);

  // Eagerly preload the selected .glb model and ThreeRaceViewport chunk immediately on mount
  useEffect(() => {
    preloadRaceModel(discipline);
  }, [discipline]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    void import("@/components/games/ThreeRaceViewport");
  }, []);

  // Pre-select discipline from `?sport=` and pre-fill room code from `?room=CODE` invite links
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const sportParam = params.get("sport");
    const inviteCode = params.get("room");
    if (!sportParam && !inviteCode) return;

    const t = window.setTimeout(() => {
      if (
        sportParam === "racing" ||
        sportParam === "sprinting" ||
        sportParam === "bike"
      ) {
        setDiscipline(sportParam);
        setMobileSetupStep("options");
      }
      if (inviteCode) {
        setPlayMode("multiplayer");
        setJoinCodeInput(normalizeRoomCode(inviteCode));
        setMobileSetupStep("options");
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  // Ensure browser Back / mobile swipe-back from waiting room or match returns to 3D game selection
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onPopState = () => {
      const currentPhase = phaseRef.current;
      if (currentPhase === "waiting") {
        const room = activeRoomRef.current;
        if (room) {
          void multiplayerRoomClient.leaveRoom(room.code, localPlayerId);
        }
        launchedRoomSeedRef.current = null;
        setRoomState(null);
        setRoomError(null);
        setCountdownSec(null);
        setPhase("lobby");
        setMobileSetupStep("category");
        clearRoomQueryParam();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      if (currentPhase === "active" || currentPhase === "replay") {
        soundFX.stopRaceAudio();
        clearLaunchTimers();
        clearAnswerLock();
        launchStepRef.current = null;
        setLaunchStep(null);
        setIsAutoStepping(false);
        matchRef.current = null;
        recordedFinishStateRef.current = null;
        setMatchUi(null);
        setReplayStep(0);
        setEarnedXp(0);
        xpAwardedThisRunRef.current = false;
        if (activeRoomRef.current) {
          void multiplayerRoomClient.leaveRoom(
            activeRoomRef.current.code,
            localPlayerId,
          );
          setRoomState(null);
          launchedRoomSeedRef.current = null;
          setCountdownSec(null);
        }
        setPhase("lobby");
        setMobileSetupStep("category");
        clearRoomQueryParam();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      if (mobileSetupStepRef.current === "options") {
        setMobileSetupStep("category");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [clearAnswerLock, clearLaunchTimers, clearRoomQueryParam, localPlayerId]);

  const buildAndLaunchMatch = useCallback(
    (mpRoom?: RoomState) => {
      seedCounterRef.current += 1;
      clearLaunchTimers();
      clearAnswerLock();
      xpAwardedThisRunRef.current = false;
      setEarnedXp(0);
      setIsAutoStepping(false);
      setReplayStep(0);

      const useRoom = mpRoom ?? null;
      const soloSeed =
        Math.floor(Math.random() * 900_000) + 100 + seedCounterRef.current;
      const customPlayers = useRoom
        ? useRoom.players.map((rp) => ({
            id: rp.id,
            name: rp.name,
            isHuman: rp.id === localPlayerId,
            isRemote: rp.id !== localPlayerId,
            colorHex: rp.colorHex,
            accentHex: rp.accentHex,
            carNumber: rp.carNumber,
          }))
        : undefined;

      const fresh = createMatchState({
        discipline: useRoom ? useRoom.settings.discipline : discipline,
        subject: useRoom ? useRoom.settings.subject : subject,
        difficulty: useRoom ? useRoom.settings.difficulty : difficulty,
        matchLength: useRoom ? useRoom.settings.matchLength : matchLength,
        competitorCount: useRoom
          ? (Math.max(2, useRoom.players.length) as CompetitorCount)
          : DEFAULT_SOLO_COMPETITORS,
        rivalDifficulty: useRoom
          ? useRoom.settings.rivalDifficulty
          : rivalDifficulty,
        velocityPreset: useRoom
          ? useRoom.settings.velocityPreset
          : velocityPreset,
        playerName:
          playerDisplayName.trim() ||
          (user.isSignedIn ? user.name.split(" ")[0] : "You"),
        seed: useRoom ? useRoom.seed : soloSeed,
        customPlayers,
      });

      matchRef.current = fresh;
      recordedFinishStateRef.current = null;
      setMatchUi(fresh);
      setMatchInstanceKey((k) => k + 1);
      setPhase("active");
      startLaunchCountdown(Boolean(useRoom));
    },
    [
      clearAnswerLock,
      clearLaunchTimers,
      difficulty,
      discipline,
      localPlayerId,
      matchLength,
      playerDisplayName,
      rivalDifficulty,
      startLaunchCountdown,
      subject,
      user.name,
      user.isSignedIn,
      velocityPreset,
    ],
  );

  // Room subscription for waiting room & live multiplayer race sync
  useEffect(() => {
    const code = roomState?.code;
    if (!code) return;

    const unsubscribe = multiplayerRoomClient.subscribe(code, {
      onState: (next) => {
        setRoomState(next);
        setRoomError(null);
      },
      onProgress: (update: RoomProgressUpdate) => {
        if (update.playerId === localPlayerId) return;
        const current = matchRef.current;
        if (!current || current.status === "finished") return;
        const updatedPlayers = current.players.map((p) => {
          if (p.id !== update.playerId) return p;
          return {
            ...p,
            distanceM: update.distanceM,
            targetLane: update.lane,
            speedKmh: update.speedKmh,
            peakSpeedKmh: update.peakSpeedKmh,
            streak: update.streak,
            bestStreak: update.bestStreak,
            correctCount: update.correctCount,
            answeredCount: update.answeredCount,
            isBoosting: update.isBoosting,
            stumbleTimerSec: update.stumbleTimerSec,
            finished: update.finished,
            finishTimeSec: update.finishTimeSec,
          };
        });
        matchRef.current = { ...current, players: updatedPlayers };
      },
    });

    return unsubscribe;
  }, [localPlayerId, roomState?.code]);

  // Countdown timer when host starts a shared-room race
  useEffect(() => {
    if (!roomState || roomState.status !== "starting" || !roomState.countdownEndAt) {
      return;
    }

    const endAt = roomState.countdownEndAt;
    const tick = () => {
      const remainingMs = endAt - Date.now();
      const secs = Math.max(0, Math.ceil(remainingMs / 1000));
      setCountdownSec(secs);
      if (remainingMs <= 0 && launchedRoomSeedRef.current !== roomState.seed) {
        launchedRoomSeedRef.current = roomState.seed;
        buildAndLaunchMatch(roomState);
      }
    };

    const initial = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 120);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(id);
    };
  }, [buildAndLaunchMatch, roomState]);

  const handleCreateRoom = useCallback(async () => {
    setRoomBusy(true);
    setRoomError(null);
    launchedRoomSeedRef.current = null;
    try {
      const created = await multiplayerRoomClient.createRoom(
        { id: localPlayerId, name: playerDisplayName.trim() || "Host" },
        {
          discipline,
          subject,
          difficulty,
          matchLength,
          maxPlayers: DEFAULT_ROOM_MAX_PLAYERS,
          rivalDifficulty,
          velocityPreset,
        },
      );
      setRoomState(created);
      setPhase("waiting");
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        url.searchParams.set("room", created.code);
        window.history.pushState(
          { oxyainPlayStage: "waiting", roomCode: created.code },
          "",
          `${url.pathname}${url.search}${url.hash}`,
        );
      }
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : "Could not create room.");
    } finally {
      setRoomBusy(false);
    }
  }, [
    difficulty,
    discipline,
    localPlayerId,
    matchLength,
    playerDisplayName,
    rivalDifficulty,
    subject,
    velocityPreset,
  ]);

  const handleJoinRoom = useCallback(async () => {
    const code = normalizeRoomCode(joinCodeInput);
    if (code.length < 4) {
      setRoomError("Enter a valid 6-character room code.");
      return;
    }
    setRoomBusy(true);
    setRoomError(null);
    launchedRoomSeedRef.current = null;
    try {
      const joined = await multiplayerRoomClient.joinRoom(code, {
        id: localPlayerId,
        name: playerDisplayName.trim() || "Racer",
      });
      setRoomState(joined);
      setPhase("waiting");
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        url.searchParams.set("room", joined.code);
        window.history.pushState(
          { oxyainPlayStage: "waiting", roomCode: joined.code },
          "",
          `${url.pathname}${url.search}${url.hash}`,
        );
      }
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : "Could not join room.");
    } finally {
      setRoomBusy(false);
    }
  }, [joinCodeInput, localPlayerId, playerDisplayName]);

  const handleToggleReady = useCallback(async () => {
    const room = activeRoomRef.current;
    if (!room) return;
    const me = room.players.find((p) => p.id === localPlayerId);
    if (!me) return;
    const updated = await multiplayerRoomClient.setReady(
      room.code,
      localPlayerId,
      !me.isReady,
    );
    if (updated) setRoomState(updated);
  }, [localPlayerId]);

  const handleStartRoomRace = useCallback(async () => {
    const room = activeRoomRef.current;
    if (!room) return;
    setRoomError(null);
    try {
      const updated = await multiplayerRoomClient.startRace(
        room.code,
        localPlayerId,
        3000,
      );
      if (updated) setRoomState(updated);
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : "Could not start race.");
    }
  }, [localPlayerId]);

  const handleLeaveRoom = useCallback(async () => {
    const room = activeRoomRef.current;
    if (room) {
      await multiplayerRoomClient.leaveRoom(room.code, localPlayerId);
    }
    launchedRoomSeedRef.current = null;
    setRoomState(null);
    setRoomError(null);
    setCountdownSec(null);
    setPhase("lobby");
    setMobileSetupStep("category");
    clearRoomQueryParam();
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [clearRoomQueryParam, localPlayerId]);

  const handleAnswer = useCallback((optionIndex: number) => {
    const current = matchRef.current;
    if (!current || current.status !== "playing") return;
    if (
      launchStepRef.current === 3 ||
      launchStepRef.current === 2 ||
      launchStepRef.current === 1
    ) {
      return;
    }
    if (answerLockTimerRef.current !== null) return;

    const currentQuestion = current.questions[current.currentQuestionIndex];
    if (!currentQuestion) return;

    const isCorrect = optionIndex === currentQuestion.correctIndex;
    const human = current.players.find((p) => p.isHuman);
    if (isCorrect) {
      soundFX.playCorrectBoost((human?.streak ?? 0) + 1);
    } else {
      soundFX.playWrongStumble();
    }

    setAnswerReveal({
      questionId: currentQuestion.id,
      selectedIndex: optionIndex,
      correctIndex: currentQuestion.correctIndex,
      isCorrect,
    });

    const lockMs = isCorrect ? 260 : 600;
    answerLockTimerRef.current = window.setTimeout(() => {
      answerLockTimerRef.current = null;
      setAnswerReveal(null);
      const latest = matchRef.current;
      if (!latest || latest.status !== "playing") return;
      const updated = submitMatchAnswer(latest, optionIndex);
      matchRef.current = updated;
      setMatchUi(updated);
    }, lockMs);
  }, []);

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

  const lastAudioSyncMsRef = useRef(0);

  useEffect(() => {
    queueMicrotask(() => setMuted(soundFX.isMuted()));
    return soundFX.subscribeMute((nextMuted) => setMuted(nextMuted));
  }, []);

  useEffect(() => {
    if (phase === "active" && matchUi?.status === "playing") {
      soundFX.startRaceAudio(matchUi.discipline);
    } else if (phase === "active" && matchUi?.status === "paused") {
      soundFX.pauseRaceAudio();
    } else {
      soundFX.stopRaceAudio();
    }
  }, [phase, matchUi?.status, matchUi?.discipline]);

  useEffect(() => {
    return () => {
      clearLaunchTimers();
      clearAnswerLock();
      soundFX.stopRaceAudio();
    };
  }, [clearAnswerLock, clearLaunchTimers]);

  const handleToggleMute = useCallback(() => {
    const next = !soundFX.isMuted();
    soundFX.setMuted(next);
    setMuted(next);
  }, []);

  const handleQuitToLobby = useCallback(() => {
    soundFX.stopRaceAudio();
    clearLaunchTimers();
    clearAnswerLock();
    launchStepRef.current = null;
    setLaunchStep(null);
    setIsAutoStepping(false);
    matchRef.current = null;
    recordedFinishStateRef.current = null;
    setMatchUi(null);
    setReplayStep(0);
    setEarnedXp(0);
    xpAwardedThisRunRef.current = false;
    if (activeRoomRef.current) {
      void multiplayerRoomClient.leaveRoom(
        activeRoomRef.current.code,
        localPlayerId,
      );
      setRoomState(null);
      launchedRoomSeedRef.current = null;
      setCountdownSec(null);
    }
    setPhase("lobby");
    setMobileSetupStep("category");
    clearRoomQueryParam();
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [clearAnswerLock, clearLaunchTimers, clearRoomQueryParam, localPlayerId]);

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
      Math.min(recorded.replayEvents.length - 1, stepIndex),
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

  const lastUiSyncMsRef = useRef(0);
  const lastUiSignatureRef = useRef("");

  // Unified simulation step called directly from ThreeRaceViewport's single rAF loop
  const handleStepFrame = useCallback(
    (dtSec: number, nowMs: number) => {
      if (phase !== "active") return;
      if (
        launchStepRef.current === 3 ||
        launchStepRef.current === 2 ||
        launchStepRef.current === 1
      ) {
        return;
      }
      const current = matchRef.current;
      if (!current || current.status !== "playing") return;

      const { nextState, humanJustFinished, humanHitBoostPad } =
        stepMatchSimulation(current, dtSec);
      matchRef.current = nextState;

      if (humanHitBoostPad) {
        soundFX.playCorrectBoost(1);
      }

      if (humanJustFinished) {
        clearAnswerLock();
        recordedFinishStateRef.current = nextState;
        lastUiSyncMsRef.current = nowMs;
        setMatchUi(nextState);

        const human =
          nextState.players.find((p) => p.isHuman) ?? nextState.players[0];
        soundFX.playVictoryFanfare(human.rank === 1);

        const activeRoom = activeRoomRef.current;
        if (activeRoom) {
          multiplayerRoomClient.broadcastProgress(activeRoom.code, {
            playerId: localPlayerId,
            distanceM: human.distanceM,
            lane: human.lane,
            speedKmh: human.speedKmh,
            peakSpeedKmh: human.peakSpeedKmh,
            streak: human.streak,
            bestStreak: human.bestStreak,
            correctCount: human.correctCount,
            answeredCount: human.answeredCount,
            isBoosting: false,
            stumbleTimerSec: 0,
            finished: true,
            finishTimeSec: human.finishTimeSec,
          });
        }

        if (!xpAwardedThisRunRef.current) {
          xpAwardedThisRunRef.current = true;
          const rankBonus = human.rank === 1 ? 80 : human.rank <= 3 ? 40 : 15;
          const accuracyBonus =
            human.answeredCount > 0
              ? Math.round((human.correctCount / human.answeredCount) * 60)
              : 0;
          const totalXp = scaleGameXp(
            Math.max(80, xpReward + rankBonus + accuracyBonus - 80),
          );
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

      const localRacer = nextState.players.find((p) => p.isHuman);
      if (localRacer && nowMs - lastAudioSyncMsRef.current >= 100) {
        lastAudioSyncMsRef.current = nowMs;
        soundFX.updateRaceTelemetry(localRacer.speedKmh, localRacer.isBoosting);
      }

      const uiSignature = `${nextState.status}:${nextState.currentQuestionIndex}:${localRacer?.rank ?? 0}:${localRacer?.streak ?? 0}`;
      const importantChange = uiSignature !== lastUiSignatureRef.current;

      if (importantChange || nowMs - lastUiSyncMsRef.current >= 220) {
        lastUiSyncMsRef.current = nowMs;
        lastUiSignatureRef.current = uiSignature;
        setMatchUi(nextState);

        const activeRoom = activeRoomRef.current;
        if (activeRoom && localRacer) {
          multiplayerRoomClient.broadcastProgress(activeRoom.code, {
            playerId: localPlayerId,
            distanceM: localRacer.distanceM,
            lane: localRacer.lane,
            speedKmh: localRacer.speedKmh,
            peakSpeedKmh: localRacer.peakSpeedKmh,
            streak: localRacer.streak,
            bestStreak: localRacer.bestStreak,
            correctCount: localRacer.correctCount,
            answeredCount: localRacer.answeredCount,
            isBoosting: localRacer.isBoosting,
            stumbleTimerSec: localRacer.stumbleTimerSec,
            finished: localRacer.finished,
            finishTimeSec: localRacer.finishTimeSec,
          });
        }
      }
    },
    [clearAnswerLock, gameSlug, localPlayerId, phase, recordGameSession, xpReward],
  );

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
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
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

  // ==================== MULTIPLAYER WAITING ROOM ====================
  if (phase === "waiting" && roomState) {
    return (
      <MultiplayerWaitingRoom
        room={roomState}
        localPlayerId={localPlayerId}
        countdownSec={roomState.status === "starting" ? countdownSec : null}
        errorMessage={roomError}
        onToggleReady={() => void handleToggleReady()}
        onStartRace={() => void handleStartRoomRace()}
        onLeaveRoom={() => void handleLeaveRoom()}
      />
    );
  }

  // ==================== IMMERSIVE SPLIT 3D STAGE ====================
  if (phase !== "lobby" && phase !== "waiting" && matchUi) {
    const activeEvent = matchUi.replayEvents[replayStep];

    return (
      <div className="fixed inset-0 z-50 h-[100dvh] ios-game-stage bg-[#5BA3E0] flex flex-col overflow-hidden">
        {/* Upper Zone: Unobstructed 3D Race Viewport */}
        <div
          className="relative flex-1 min-h-[210px] w-full overflow-hidden"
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
            boostPads={matchUi.boostPads}
            isReplayMode={phase === "replay"}
            matchInstanceKey={matchInstanceKey}
            onStepFrame={handleStepFrame}
          />

          {phase === "active" && launchStep !== null && (
            <div
              aria-live="polite"
              aria-label="Race start countdown"
              className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
            >
              <div className="flex flex-col items-center gap-3 rounded-3xl bg-[#0B1220]/88 border border-white/20 px-8 py-5">
                <div className="flex items-center gap-2.5" aria-hidden="true">
                  {[3, 2, 1].map((light) => {
                    const isGo = launchStep === "GO";
                    const isLit = isGo || (typeof launchStep === "number" && launchStep <= light);
                    return (
                      <span
                        key={light}
                        className={`h-4 w-4 rounded-full border border-white/25 transition-colors duration-150 ${
                          isGo
                            ? "bg-[#30D158]"
                            : isLit
                            ? "bg-[#FF453A]"
                            : "bg-white/15"
                        }`}
                      />
                    );
                  })}
                </div>
                <span
                  className={`font-display text-[2.75rem] sm:text-[3.5rem] font-extrabold leading-none tracking-tight tabular-nums ${
                    launchStep === "GO" ? "text-[#30D158]" : "text-white"
                  }`}
                >
                  {launchStep === "GO" ? "GO!" : launchStep}
                </span>
              </div>
            </div>
          )}

          {phase === "active" ? (
            <ArenaViewportHud
              match={matchUi}
              muted={muted}
              onToggleMute={handleToggleMute}
              onPause={handleTogglePause}
              onRestart={() => buildAndLaunchMatch(roomState ?? undefined)}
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
            answerReveal={answerReveal}
            isLaunchLocked={
              launchStep === 3 || launchStep === 2 || launchStep === 1
            }
            onSubmitAnswer={handleAnswer}
          />
        ) : (
          <ArenaReplayDock
            events={matchUi.replayEvents}
            currentStep={replayStep}
            isAutoPlaying={isAutoStepping}
            playbackRate={replayRate}
            discipline={matchUi.discipline}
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
            muted={muted}
            onToggleMute={handleToggleMute}
            onResume={handleTogglePause}
            onWatchReplay={handleEnterReplay}
            onPlayAgain={() => buildAndLaunchMatch(roomState ?? undefined)}
            onQuitToLobby={handleQuitToLobby}
          />
        )}
      </div>
    );
  }

  // ==================== REFERENCE 3D GAMES LOBBY ====================
  const activeSportCard =
    SPORT_CARDS.find((s) => s.id === discipline) ?? SPORT_CARDS[0];

  return (
    <section
      aria-label="3D Games Configurator"
      className="space-y-6 pb-4"
    >
      {/* Top Row: "3D Games" + Single Player / Multi Player Segmented Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4 ios-type-free">
        <h1 className="font-display text-[1.875rem] sm:text-[2.375rem] font-medium tracking-[-0.03em] leading-[1.06] text-[var(--ios-label)]">
          3D Games
        </h1>

        <div
          role="tablist"
          aria-label="Game mode"
          className="grid grid-cols-2 gap-2 p-1.5 rounded-[14px] border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] w-full sm:w-auto sm:min-w-[280px]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={playMode === "single"}
            onClick={() => {
              setPlayMode("single");
              setRoomError(null);
            }}
            className={`min-h-[46px] px-4 sm:px-5 rounded-[10px] text-[0.875rem] font-semibold transition-all cursor-pointer whitespace-nowrap ${
              playMode === "single"
                ? "bg-[#FFA365] text-[#0B0D12] font-bold border-2 border-[var(--ios-label)] ring-2 ring-[#FFA365]/45"
                : "border-2 border-transparent text-[var(--ios-label)] hover:bg-[var(--ios-elevated-secondary)] hover:border-[var(--ios-glass-border)]"
            }`}
          >
            Single Player
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={playMode === "multiplayer"}
            onClick={() => {
              setPlayMode("multiplayer");
              setRoomError(null);
            }}
            className={`min-h-[46px] px-4 sm:px-5 rounded-[10px] text-[0.875rem] font-semibold transition-all cursor-pointer whitespace-nowrap ${
              playMode === "multiplayer"
                ? "bg-[#FFA365] text-[#0B0D12] font-bold border-2 border-[var(--ios-label)] ring-2 ring-[#FFA365]/45"
                : "border-2 border-transparent text-[var(--ios-label)] hover:bg-[var(--ios-elevated-secondary)] hover:border-[var(--ios-glass-border)]"
            }`}
          >
            Multi Player
          </button>
        </div>
      </div>

      {/* Step 1: Select game category (3 Sport Cards: Car Racing | Sprints | Bike Racing) */}
      <div
        className={`space-y-3 ${
          mobileSetupStep === "options" ? "hidden lg:block" : "block"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-[1.125rem] sm:text-[1.25rem] font-bold tracking-tight text-[var(--ios-label)]">
            Select game category
          </h2>
          <span className="lg:hidden text-[0.75rem] font-semibold text-[var(--ios-label-tertiary)]">
            Step 1 of 2
          </span>
        </div>

        <div
          role="radiogroup"
          aria-label="Select game category"
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          {SPORT_CARDS.map((card) => {
            const selected = discipline === card.id;
            return (
              <button
                key={card.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  setDiscipline(card.id);
                  setMobileSetupStep("options");
                  if (typeof window !== "undefined") {
                    window.history.pushState(
                      { oxyainPlayStage: "options" },
                      "",
                      window.location.href,
                    );
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }
                }}
                className={`group relative overflow-hidden rounded-[12px] min-h-[156px] sm:min-h-[168px] p-5 text-left flex flex-col justify-center transition-all duration-200 ios-spring active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${card.gradientClass} ${
                  selected
                    ? "ring-2 ring-[var(--ios-label)] ring-offset-2 ring-offset-[var(--ios-bg-app)]"
                    : "border border-white/10 opacity-92 hover:opacity-100"
                }`}
              >
                {/* Selection dot */}
                {selected && (
                  <span
                    aria-hidden="true"
                    className="absolute top-3.5 right-3.5 z-20 h-2.5 w-2.5 rounded-full bg-white"
                  />
                )}

                <div className="relative z-10 max-w-[60%] space-y-1.5">
                  <h3 className="font-display text-[1.375rem] sm:text-[1.5rem] font-bold tracking-tight text-white leading-tight">
                    {card.title}
                  </h3>
                  <p className="text-[0.75rem] leading-snug text-white/80">
                    {card.subtitle}
                  </p>
                </div>

                <ArenaSportArtwork discipline={card.id} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2 (mobile/tablet) / Always visible (desktop): Subject, Difficulty, Distance & Launch */}
      <div
        className={`space-y-6 ${
          mobileSetupStep === "category" ? "hidden lg:block" : "block"
        }`}
      >
        {/* Mobile/Tablet back to category bar */}
        <div className="lg:hidden flex items-center justify-between gap-2 pb-1">
          <button
            type="button"
            onClick={() => setMobileSetupStep("category")}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-3.5 py-2 text-[0.8125rem] font-semibold text-[var(--ios-label)] active:scale-95 transition-transform cursor-pointer"
          >
            <span>Back · {activeSportCard.title}</span>
          </button>
          <span className="text-[0.75rem] font-semibold text-[var(--ios-label-tertiary)]">
            Step 2 of 2
          </span>
        </div>

        {/* Select game subject (6 vibrant tiles) */}
        <div className="space-y-3">
          <h2 className="font-display text-[1.125rem] sm:text-[1.25rem] font-medium tracking-[-0.02em] text-[var(--ios-label)]">
            Select game subject
          </h2>

          <div
            role="radiogroup"
            aria-label="Select game subject"
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3"
          >
          {CATEGORY_CARDS.map((cat) => {
            const selected = !cat.comingSoon && subject === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={
                  cat.comingSoon
                    ? `${cat.label} — Coming soon: AI question extractor from PDFs, Docs, and web links`
                    : cat.label
                }
                onClick={() => {
                  if (cat.comingSoon) {
                    setShowCustomInfo((prev) => !prev);
                    return;
                  }
                  setShowCustomInfo(false);
                  setSubject(cat.id);
                }}
                className={`relative rounded-[6px] min-h-[104px] p-3.5 text-left flex flex-col justify-end transition-transform duration-200 ios-spring active:scale-[0.97] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${cat.bgClass} ${
                  selected
                    ? "ring-2 ring-[var(--ios-label)] ring-offset-2 ring-offset-[var(--ios-bg-app)]"
                    : cat.comingSoon
                    ? "opacity-90 hover:opacity-100"
                    : "hover:brightness-105"
                }`}
              >
                {cat.comingSoon && (
                  <span className="absolute top-2.5 left-2.5 rounded-full bg-black/45 border border-white/25 px-2.5 py-0.5 text-[0.6875rem] font-medium text-white leading-tight whitespace-nowrap">
                    Coming Soon
                  </span>
                )}

                {/* Top-right: selection dot or 3D subject icon */}
                <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                  {cat.iconSrc && (
                    <Image
                      src={cat.iconSrc}
                      alt=""
                      width={40}
                      height={40}
                      className="w-9 h-9 object-contain pointer-events-none"
                    />
                  )}
                  {cat.iconType === "compass" && (
                    <CompassBadgeIcon className="w-8 h-8" />
                  )}
                  {cat.iconType === "microscope" && (
                    <MicroscopeBadgeIcon className="w-8 h-8" />
                  )}
                  {selected && (
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full bg-white"
                    />
                  )}
                </div>

                <span className="text-[0.875rem] font-semibold leading-tight text-white pr-4">
                  {cat.label}
                </span>
                {cat.comingSoon && (
                  <span className="mt-0.5 text-[0.6875rem] font-normal leading-tight text-white/80">
                    AI PDF, Docs &amp; Links
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {showCustomInfo && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-[20px] bg-[var(--ios-elevated-card)] border border-[var(--ios-glass-border)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[0.9375rem] font-medium text-[var(--ios-label)]">
                  Custom Question Sets
                </p>
                <span className="rounded-full bg-[#6E6BF2]/18 text-[#6E6BF2] border border-[#6E6BF2]/30 px-2.5 py-0.5 text-[0.6875rem] font-medium">
                  Coming Soon
                </span>
              </div>
              <p className="text-[0.8125rem] text-[var(--ios-label-secondary)] leading-relaxed">
                Create your own question sets using our AI extractor from PDFs, Docs, and web links.
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {["PDF", "Docs", "Web Links"].map((format) => (
                <span
                  key={format}
                  className="rounded-full bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-3 py-1 text-[0.75rem] font-medium text-[var(--ios-label-secondary)] whitespace-nowrap"
                >
                  {format}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom 2-Column Controls: Difficulty + Distance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <h2 className="font-display text-[1.125rem] sm:text-[1.25rem] font-medium tracking-[-0.02em] text-[var(--ios-label)]">
            Select game difficulty
          </h2>
          <div
            role="radiogroup"
            aria-label="Select game difficulty"
            className="grid grid-cols-3 gap-2 p-1.5 rounded-[14px] border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)]"
          >
            {DIFFICULTY_TIERS.map((tier) => {
              const active = difficulty === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setDifficulty(tier.id);
                    setRivalDifficulty(tier.rival);
                  }}
                  className={`min-h-[46px] px-2.5 rounded-[10px] text-[0.875rem] font-semibold transition-all cursor-pointer truncate ${
                    active
                      ? "bg-[#FFA365] text-[#0B0D12] font-bold border-2 border-[var(--ios-label)] ring-2 ring-[#FFA365]/45"
                      : "border-2 border-transparent text-[var(--ios-label)] hover:bg-[var(--ios-elevated-secondary)] hover:border-[var(--ios-glass-border)]"
                  }`}
                >
                  {tier.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="font-display text-[1.125rem] sm:text-[1.25rem] font-bold tracking-tight text-[var(--ios-label)]">
            Select race distance
          </h2>
          <div
            role="radiogroup"
            aria-label="Select race distance"
            className="grid grid-cols-3 gap-2 p-1.5 rounded-[14px] border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)]"
          >
            {MATCH_LENGTH_IDS.map((lenId) => {
              const active = matchLength === lenId;
              return (
                <button
                  key={lenId}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setMatchLength(lenId)}
                  className={`min-h-[46px] px-2.5 rounded-[10px] text-[0.875rem] font-semibold transition-all cursor-pointer truncate ${
                    active
                      ? "bg-[#FFA365] text-[#0B0D12] font-bold border-2 border-[var(--ios-label)] ring-2 ring-[#FFA365]/45"
                      : "border-2 border-transparent text-[var(--ios-label)] hover:bg-[var(--ios-elevated-secondary)] hover:border-[var(--ios-glass-border)]"
                  }`}
                >
                  {MATCH_LENGTHS[lenId].shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Multi Player Create / Join Room Panel */}
      {playMode === "multiplayer" && (
        <div className="rounded-[20px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <label
              htmlFor="mp-display-name"
              className="text-[0.875rem] font-semibold text-[var(--ios-label)] shrink-0"
            >
              Your Racer Name
            </label>
            <input
              id="mp-display-name"
              type="text"
              maxLength={20}
              value={playerDisplayName}
              onChange={(e) => setCustomDisplayName(e.target.value)}
              placeholder="Enter your name"
              className="w-full sm:w-64 min-h-[44px] rounded-xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-3.5 text-[0.875rem] text-[var(--ios-label)] placeholder:text-[var(--ios-label-tertiary)] focus:outline-none focus:border-[#FF9F0A]"
            />
          </div>

          {roomError && (
            <p
              role="alert"
              className="rounded-xl bg-[var(--ios-red)]/12 border border-[var(--ios-red)]/35 px-3.5 py-2.5 text-[0.8125rem] font-medium text-[var(--ios-red)]"
            >
              {roomError}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="rounded-2xl bg-[var(--ios-elevated-secondary)]/60 border border-[var(--ios-glass-border)] p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-[1rem] font-bold text-[var(--ios-label)]">
                  Create Room
                </h3>
                <p className="text-[0.8125rem] text-[var(--ios-label-secondary)]">
                  {activeSportCard.title} · {SUBJECT_METADATA[subject].shortLabel} ·{" "}
                  {MATCH_LENGTHS[matchLength].shortLabel}
                </p>
              </div>
              <button
                type="button"
                disabled={roomBusy}
                onClick={() => void handleCreateRoom()}
                className="oxyain-btn-primary ios-touch w-full text-[0.875rem] px-5 cursor-pointer"
              >
                <SFUsersIcon className="w-4 h-4" />
                <span>{roomBusy ? "Creating…" : "Create Room"}</span>
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleJoinRoom();
              }}
              className="rounded-2xl bg-[var(--ios-elevated-secondary)]/60 border border-[var(--ios-glass-border)] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1">
                <h3 className="text-[1rem] font-bold text-[var(--ios-label)]">
                  Join Room
                </h3>
                <p className="text-[0.8125rem] text-[var(--ios-label-secondary)]">
                  Enter a 6-character room code to join the waiting room.
                </p>
              </div>
              <div className="flex flex-col xs:flex-row gap-2">
                <input
                  id="mp-room-code"
                  type="text"
                  maxLength={6}
                  value={joinCodeInput}
                  onChange={(e) =>
                    setJoinCodeInput(normalizeRoomCode(e.target.value))
                  }
                  placeholder="Room code"
                  aria-label="Room code"
                  className="flex-1 min-w-0 min-h-[44px] rounded-full bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-4 text-center xs:text-left font-mono uppercase tracking-[0.2em] text-[0.875rem] font-semibold text-[var(--ios-label)] placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:font-normal placeholder:text-[var(--ios-label-tertiary)] focus:outline-none focus:border-[var(--ios-accent)]"
                />
                <button
                  type="submit"
                  disabled={roomBusy || joinCodeInput.trim().length < 4}
                  className="oxyain-btn-primary ios-touch shrink-0 text-[0.875rem] px-6 cursor-pointer"
                >
                  {roomBusy ? "Joining…" : "Join"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bottom Right Play Game Pill (Single Player) */}
      {playMode === "single" && (
        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={() => buildAndLaunchMatch()}
            className="oxyain-btn-primary ios-touch w-full sm:w-auto text-[0.9375rem] px-8 min-h-[48px] cursor-pointer"
          >
            <SFPlayIcon className="w-4 h-4" />
            <span>Play Game</span>
          </button>
        </div>
      )}
      </div>
    </section>
  );
}
