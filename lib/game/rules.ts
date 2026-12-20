import {
  getQuestionsForMatch,
  synthesizeUniqueAcademicQuestion,
  type QuestionDifficultyId,
  type QuestionItem,
  type SubjectId,
} from "./questions";

export type SportDiscipline = "racing" | "sprinting" | "hurdles";
export type MatchLengthId = "sprint" | "grand-prix" | "endurance";
export type CompetitorCount = 2 | 4 | 6 | 8;
export type RivalDifficulty = "easy" | "normal" | "elite";
export type VelocityPreset = "cruise" | "standard" | "turbo";

export const BASE_SPEED_KMH = 100;
export const MIN_SPEED_KMH = 40;
export const MAX_SPEED_KMH = 380;
export const CORRECT_SPEED_DELTA = 20;
export const STREAK_SPEED_DELTA = 30;
export const WRONG_SPEED_DELTA = -15;

export interface SportConfig {
  id: SportDiscipline;
  title: string;
  subtitle: string;
  description: string;
  kmhToMpsFactor: number;
  unitLabel: string;
  accentHex: string;
}

export const SPORT_CONFIGS: Record<SportDiscipline, SportConfig> = {
  racing: {
    id: "racing",
    title: "Grand Prix Formula",
    subtitle: "380 km/h telemetry sprint",
    description:
      "Pilot a carbon aero Formula car on a floodlit circuit. Every answer surges boost velocity.",
    kmhToMpsFactor: 0.2778,
    unitLabel: "km/h",
    accentHex: "#0A84FF",
  },
  sprinting: {
    id: "sprinting",
    title: "Stadium Track Sprint",
    subtitle: "Articulated 3D biomechanics",
    description:
      "Accelerate down an Olympic Mondo track where knowledge directly powers stride cadence.",
    kmhToMpsFactor: 0.145,
    unitLabel: "km/h",
    accentHex: "#30D158",
  },
  hurdles: {
    id: "hurdles",
    title: "Championship Hurdles",
    subtitle: "Precision parabolic leaps",
    description:
      "Clear track barriers cleanly with fast streak accuracy and dynamic lane positioning.",
    kmhToMpsFactor: 0.14,
    unitLabel: "km/h",
    accentHex: "#FF9F0A",
  },
};

export const MATCH_LENGTHS: Record<
  MatchLengthId,
  {
    id: MatchLengthId;
    label: string;
    shortLabel: string;
    trackDistanceM: number;
    initialQuestions: number;
    durationHint: string;
  }
> = {
  sprint: {
    id: "sprint",
    label: "Quick Sprint",
    shortLabel: "Sprint",
    trackDistanceM: 850,
    initialQuestions: 10,
    durationHint: "~1.5 min",
  },
  "grand-prix": {
    id: "grand-prix",
    label: "Grand Prix",
    shortLabel: "Grand Prix",
    trackDistanceM: 1450,
    initialQuestions: 16,
    durationHint: "~2.5 min",
  },
  endurance: {
    id: "endurance",
    label: "Endurance",
    shortLabel: "Endurance",
    trackDistanceM: 2200,
    initialQuestions: 24,
    durationHint: "~4 min",
  },
};

export const COMPETITOR_LIVERIES: ReadonlyArray<{
  name: string;
  colorHex: string;
  accentHex: string;
  carNumber: number;
}> = [
  { name: "Laylo K.", colorHex: "#FF453A", accentHex: "#FF9F0A", carNumber: 7 },
  { name: "Soren L.", colorHex: "#30D158", accentHex: "#64D2FF", carNumber: 14 },
  { name: "Amira M.", colorHex: "#BF5AF2", accentHex: "#FFFFFF", carNumber: 22 },
  { name: "Devon T.", colorHex: "#FF9F0A", accentHex: "#1C1C1E", carNumber: 33 },
  { name: "Nadia O.", colorHex: "#64D2FF", accentHex: "#0A84FF", carNumber: 44 },
  { name: "Tariq S.", colorHex: "#FF375F", accentHex: "#FFD60A", carNumber: 55 },
  { name: "Elena R.", colorHex: "#FFD60A", accentHex: "#1C1C1E", carNumber: 77 },
];

export interface PlayerRaceState {
  id: string;
  name: string;
  isHuman: boolean;
  /** True for other real players synced over a shared multiplayer room (skips AI turns). */
  isRemote?: boolean;
  colorHex: string;
  accentHex: string;
  carNumber: number;
  lane: number;
  targetLane: number;
  distanceM: number;
  speedKmh: number;
  peakSpeedKmh: number;
  streak: number;
  bestStreak: number;
  correctCount: number;
  answeredCount: number;
  isBoosting: boolean;
  boostTimerSec: number;
  stumbleTimerSec: number;
  jumpPhase: number;
  finished: boolean;
  finishTimeSec: number | null;
  rank: number;
  nextAiThinkTimerSec: number;
}

export interface ReplayPlayerSnapshot {
  id: string;
  distanceM: number;
  lane: number;
  speedKmh: number;
  isBoosting: boolean;
  stumbleTimerSec: number;
  rank: number;
}

export interface ReplayEvent {
  stepIndex: number;
  timestampSec: number;
  type: "start" | "answer" | "lane" | "finish";
  actorId: string;
  actorName: string;
  lane: number;
  speedKmh: number;
  deltaKmh: number;
  distanceM: number;
  isCorrect?: boolean;
  questionPrompt?: string;
  selectedOption?: string;
  correctOption?: string;
  snapshotPlayers: ReplayPlayerSnapshot[];
}

export interface AnswerFeedback {
  isCorrect: boolean;
  explanation: string;
  deltaKmh: number;
  streak: number;
  selectedIndex: number;
  correctIndex: number;
}

export interface MatchConfig {
  discipline: SportDiscipline;
  subject: SubjectId;
  difficulty: QuestionDifficultyId;
  matchLength: MatchLengthId;
  competitorCount: CompetitorCount;
  rivalDifficulty: RivalDifficulty;
  velocityPreset: VelocityPreset;
  playerName?: string;
  seed?: number;
  /** Optional explicit roster for shared-room multiplayer races. */
  customPlayers?: Array<{
    id: string;
    name: string;
    isHuman: boolean;
    isRemote?: boolean;
    colorHex: string;
    accentHex: string;
    carNumber: number;
  }>;
}

export interface MatchState {
  discipline: SportDiscipline;
  subject: SubjectId;
  difficulty: QuestionDifficultyId;
  matchLength: MatchLengthId;
  rivalDifficulty: RivalDifficulty;
  velocityPreset: VelocityPreset;
  seed: number;
  trackDistanceM: number;
  laneCount: number;
  elapsedSec: number;
  status: "playing" | "paused" | "finished";
  players: PlayerRaceState[];
  questions: QuestionItem[];
  currentQuestionIndex: number;
  lastAnswerFeedback: AnswerFeedback | null;
  replayEvents: ReplayEvent[];
  hurdlePositionsM: number[];
}

const VELOCITY_MULTIPLIER: Record<VelocityPreset, number> = {
  cruise: 0.78,
  standard: 1.0,
  turbo: 1.28,
};

function computeHurdlePositions(
  discipline: SportDiscipline,
  trackDistanceM: number
): number[] {
  if (discipline !== "hurdles") return [];
  const positions: number[] = [];
  for (let d = 110; d < trackDistanceM - 55; d += 120) {
    positions.push(d);
  }
  return positions;
}

function captureSnapshot(players: PlayerRaceState[]): ReplayPlayerSnapshot[] {
  return players.map((p) => ({
    id: p.id,
    distanceM: p.distanceM,
    lane: p.lane,
    speedKmh: p.speedKmh,
    isBoosting: p.isBoosting,
    stumbleTimerSec: p.stumbleTimerSec,
    rank: p.rank,
  }));
}

export function createMatchState(config: MatchConfig): MatchState {
  const lengthMeta = MATCH_LENGTHS[config.matchLength];
  const seed = config.seed ?? 1;
  const laneCount = Math.max(3, config.competitorCount);
  const humanCenterLane = Math.floor(laneCount / 2);

  const players: PlayerRaceState[] = [];
  const aiCadenceBase =
    config.rivalDifficulty === "elite"
      ? 2.9
      : config.rivalDifficulty === "normal"
      ? 4.0
      : 5.4;

  if (config.customPlayers && config.customPlayers.length > 0) {
    config.customPlayers.forEach((cp, lane) => {
      players.push({
        id: cp.id,
        name: cp.name,
        isHuman: cp.isHuman,
        isRemote: cp.isRemote,
        colorHex: cp.colorHex,
        accentHex: cp.accentHex,
        carNumber: cp.carNumber,
        lane,
        targetLane: lane,
        distanceM: 0,
        speedKmh: BASE_SPEED_KMH,
        peakSpeedKmh: BASE_SPEED_KMH,
        streak: 0,
        bestStreak: 0,
        correctCount: 0,
        answeredCount: 0,
        isBoosting: false,
        boostTimerSec: 0,
        stumbleTimerSec: 0,
        jumpPhase: 0,
        finished: false,
        finishTimeSec: null,
        rank: lane + 1,
        nextAiThinkTimerSec: 999,
      });
    });
  } else {
    let aiIdx = 0;
    for (let lane = 0; lane < config.competitorCount; lane += 1) {
      if (lane === humanCenterLane) {
        players.push({
          id: "human-1",
          name: config.playerName?.trim() || "You",
          isHuman: true,
          colorHex: "#0A84FF",
          accentHex: "#FFFFFF",
          carNumber: 1,
          lane,
          targetLane: lane,
          distanceM: 0,
          speedKmh: BASE_SPEED_KMH,
          peakSpeedKmh: BASE_SPEED_KMH,
          streak: 0,
          bestStreak: 0,
          correctCount: 0,
          answeredCount: 0,
          isBoosting: false,
          boostTimerSec: 0,
          stumbleTimerSec: 0,
          jumpPhase: 0,
          finished: false,
          finishTimeSec: null,
          rank: lane + 1,
          nextAiThinkTimerSec: 999,
        });
      } else {
        const livery = COMPETITOR_LIVERIES[aiIdx % COMPETITOR_LIVERIES.length];
        const variance = ((aiIdx * 7 + seed * 3) % 5) * 0.28;
        aiIdx += 1;
        players.push({
          id: `ai-${aiIdx}`,
          name: livery.name,
          isHuman: false,
          colorHex: livery.colorHex,
          accentHex: livery.accentHex,
          carNumber: livery.carNumber,
          lane,
          targetLane: lane,
          distanceM: 0,
          speedKmh: BASE_SPEED_KMH,
          peakSpeedKmh: BASE_SPEED_KMH,
          streak: 0,
          bestStreak: 0,
          correctCount: 0,
          answeredCount: 0,
          isBoosting: false,
          boostTimerSec: 0,
          stumbleTimerSec: 0,
          jumpPhase: 0,
          finished: false,
          finishTimeSec: null,
          rank: lane + 1,
          nextAiThinkTimerSec: aiCadenceBase * 0.75 + variance,
        });
      }
    }
  }

  const questions = getQuestionsForMatch(
    config.subject,
    config.difficulty,
    lengthMeta.initialQuestions,
    seed
  );

  const initialEvent: ReplayEvent = {
    stepIndex: 0,
    timestampSec: 0,
    type: "start",
    actorId: "human-1",
    actorName: players.find((p) => p.isHuman)?.name || "You",
    lane: humanCenterLane,
    speedKmh: BASE_SPEED_KMH,
    deltaKmh: 0,
    distanceM: 0,
    snapshotPlayers: captureSnapshot(players),
  };

  return {
    discipline: config.discipline,
    subject: config.subject,
    difficulty: config.difficulty,
    matchLength: config.matchLength,
    rivalDifficulty: config.rivalDifficulty,
    velocityPreset: config.velocityPreset,
    seed,
    trackDistanceM: lengthMeta.trackDistanceM,
    laneCount: config.competitorCount,
    elapsedSec: 0,
    status: "playing",
    players,
    questions,
    currentQuestionIndex: 0,
    lastAnswerFeedback: null,
    replayEvents: [initialEvent],
    hurdlePositionsM: computeHurdlePositions(
      config.discipline,
      lengthMeta.trackDistanceM
    ),
  };
}

export function applyAnswerToPlayer(
  player: PlayerRaceState,
  isCorrect: boolean
): { updated: PlayerRaceState; deltaKmh: number } {
  const nextAnswered = player.answeredCount + 1;
  if (isCorrect) {
    const nextStreak = player.streak + 1;
    const deltaKmh =
      nextStreak >= 2 ? STREAK_SPEED_DELTA : CORRECT_SPEED_DELTA;
    const nextSpeed = Math.min(MAX_SPEED_KMH, player.speedKmh + deltaKmh);
    return {
      deltaKmh,
      updated: {
        ...player,
        answeredCount: nextAnswered,
        correctCount: player.correctCount + 1,
        streak: nextStreak,
        bestStreak: Math.max(player.bestStreak, nextStreak),
        speedKmh: nextSpeed,
        peakSpeedKmh: Math.max(player.peakSpeedKmh, nextSpeed),
        isBoosting: true,
        boostTimerSec: 1.6,
        stumbleTimerSec: 0,
      },
    };
  }

  const deltaKmh = WRONG_SPEED_DELTA;
  const nextSpeed = Math.max(MIN_SPEED_KMH, player.speedKmh + deltaKmh);
  return {
    deltaKmh,
    updated: {
      ...player,
      answeredCount: nextAnswered,
      streak: 0,
      speedKmh: nextSpeed,
      isBoosting: false,
      boostTimerSec: 0,
      stumbleTimerSec: 1.15,
    },
  };
}

function appendReplayEvent(
  events: ReplayEvent[],
  next: Omit<ReplayEvent, "stepIndex">
): ReplayEvent[] {
  const stepIndex = events.length;
  const combined = [...events, { ...next, stepIndex }];
  return flushReplayMemory(combined);
}

/**
 * Keeps replay history crisp and bounded while always preserving the start frame and recent milestones.
 */
export function flushReplayMemory(events: ReplayEvent[]): ReplayEvent[] {
  const MAX_EVENTS = 160;
  if (events.length <= MAX_EVENTS) {
    return events;
  }
  const head = events[0];
  const tail = events.slice(events.length - (MAX_EVENTS - 1));
  return [head, ...tail].map((ev, idx) => ({ ...ev, stepIndex: idx }));
}

export function submitMatchAnswer(
  state: MatchState,
  optionIndex: number
): MatchState {
  if (state.status !== "playing") {
    return state;
  }

  const question = state.questions[state.currentQuestionIndex];
  if (!question) {
    return state;
  }

  const isCorrect = optionIndex === question.correctIndex;
  let humanActor: PlayerRaceState | undefined;
  let deltaKmh = 0;

  const updatedPlayers = state.players.map((p) => {
    if (!p.isHuman) return p;
    const res = applyAnswerToPlayer(p, isCorrect);
    humanActor = res.updated;
    deltaKmh = res.deltaKmh;
    return res.updated;
  });

  const nextQuestionIdx = state.currentQuestionIndex + 1;
  let nextQuestions = state.questions;
  if (nextQuestionIdx >= nextQuestions.length) {
    nextQuestions = [
      ...nextQuestions,
      synthesizeUniqueAcademicQuestion(
        state.subject,
        state.difficulty,
        state.seed * 1000 + nextQuestionIdx
      ),
    ];
  }

  const replayEvents = humanActor
    ? appendReplayEvent(state.replayEvents, {
        timestampSec: state.elapsedSec,
        type: "answer",
        actorId: humanActor.id,
        actorName: humanActor.name,
        lane: Math.round(humanActor.targetLane),
        speedKmh: humanActor.speedKmh,
        deltaKmh,
        distanceM: humanActor.distanceM,
        isCorrect,
        questionPrompt: question.prompt,
        selectedOption: question.options[optionIndex] ?? "",
        correctOption: question.options[question.correctIndex],
        snapshotPlayers: captureSnapshot(updatedPlayers),
      })
    : state.replayEvents;

  return {
    ...state,
    players: updatedPlayers,
    questions: nextQuestions,
    currentQuestionIndex: nextQuestionIdx,
    lastAnswerFeedback: {
      isCorrect,
      explanation: question.explanation,
      deltaKmh,
      streak: humanActor?.streak ?? 0,
      selectedIndex: optionIndex,
      correctIndex: question.correctIndex,
    },
    replayEvents,
  };
}

export function recordLaneAdjustmentEvent(
  state: MatchState,
  deltaLane: -1 | 1
): MatchState {
  if (state.status !== "playing") {
    return state;
  }

  let changedHuman: PlayerRaceState | null = null;
  const players = state.players.map((p) => {
    if (!p.isHuman) return p;
    const nextTarget = Math.max(
      0,
      Math.min(state.laneCount - 1, Math.round(p.targetLane + deltaLane))
    );
    if (nextTarget === p.targetLane) {
      return p;
    }
    const updated = { ...p, targetLane: nextTarget };
    changedHuman = updated;
    return updated;
  });

  if (!changedHuman) {
    return state;
  }

  const actor: PlayerRaceState = changedHuman;
  const replayEvents = appendReplayEvent(state.replayEvents, {
    timestampSec: state.elapsedSec,
    type: "lane",
    actorId: actor.id,
    actorName: actor.name,
    lane: actor.targetLane,
    speedKmh: actor.speedKmh,
    deltaKmh: 0,
    distanceM: actor.distanceM,
    snapshotPlayers: captureSnapshot(players),
  });

  return {
    ...state,
    players,
    replayEvents,
  };
}

function getAiAccuracyProb(difficulty: RivalDifficulty, idx: number): number {
  const base =
    difficulty === "elite" ? 0.87 : difficulty === "normal" ? 0.72 : 0.56;
  return Math.max(0.45, Math.min(0.92, base - (idx % 3) * 0.03));
}

export function stepMatchSimulation(
  state: MatchState,
  rawDtSec: number
): { nextState: MatchState; humanJustFinished: boolean } {
  if (state.status !== "playing") {
    return { nextState: state, humanJustFinished: false };
  }

  const dtSec = Math.min(0.08, Math.max(0.001, rawDtSec));
  const nextElapsed = state.elapsedSec + dtSec;
  const sport = SPORT_CONFIGS[state.discipline];
  const presetFactor = VELOCITY_MULTIPLIER[state.velocityPreset];
  let humanJustFinished = false;
  let newFinishActor: PlayerRaceState | null = null;

  const updatedPlayers = state.players.map((p, idx) => {
    if (p.finished) {
      // Coast gracefully past the finish line while match wraps
      return {
        ...p,
        boostTimerSec: Math.max(0, p.boostTimerSec - dtSec),
        isBoosting: false,
        stumbleTimerSec: 0,
      };
    }

    let working = { ...p };

    // Smooth lateral lane interpolation
    const laneDiff = working.targetLane - working.lane;
    if (Math.abs(laneDiff) > 0.004) {
      working.lane += laneDiff * Math.min(1, dtSec * 10);
    } else {
      working.lane = working.targetLane;
    }

    // Timers decay
    working.boostTimerSec = Math.max(0, working.boostTimerSec - dtSec);
    working.isBoosting = working.boostTimerSec > 0.02;
    working.stumbleTimerSec = Math.max(0, working.stumbleTimerSec - dtSec);

    // Gentle aerodynamic drag above base speed when idle
    if (!working.isBoosting && working.speedKmh > BASE_SPEED_KMH + 8) {
      working.speedKmh = Math.max(
        BASE_SPEED_KMH,
        working.speedKmh - dtSec * 4.5
      );
    }

    // Deterministic AI rival quiz turns (skip human and synced remote players)
    if (!working.isHuman && !working.isRemote) {
      working.nextAiThinkTimerSec -= dtSec;
      if (working.nextAiThinkTimerSec <= 0) {
        const cadence =
          state.rivalDifficulty === "elite"
            ? 2.85
            : state.rivalDifficulty === "normal"
            ? 3.9
            : 5.2;
        const jitter =
          ((Math.floor(nextElapsed * 17) + idx * 13 + state.seed * 7) % 10) /
          10;
        working.nextAiThinkTimerSec = cadence + jitter;

        const prob = getAiAccuracyProb(state.rivalDifficulty, idx);
        const roll =
          ((working.answeredCount * 37 + idx * 19 + state.seed * 23) % 100) /
          100;
        const aiCorrect = roll < prob;
        working = applyAnswerToPlayer(working, aiCorrect).updated;
        working.nextAiThinkTimerSec = cadence + jitter;
      }
    }

    // Advance forward along track
    const prevDist = working.distanceM;
    const mps = working.speedKmh * sport.kmhToMpsFactor * presetFactor;
    const nextDist = Math.min(state.trackDistanceM, prevDist + mps * dtSec);
    working.distanceM = nextDist;

    // Parabolic hurdle jump phase
    if (state.discipline === "hurdles" && state.hurdlePositionsM.length > 0) {
      let nearestJump = 0;
      for (const hPos of state.hurdlePositionsM) {
        const delta = nextDist - hPos;
        if (delta >= -7 && delta <= 7) {
          const norm = 1 - Math.abs(delta) / 7;
          nearestJump = Math.max(nearestJump, Math.sin(norm * Math.PI * 0.5));
        }
      }
      working.jumpPhase = nearestJump;
    } else {
      working.jumpPhase = 0;
    }

    if (nextDist >= state.trackDistanceM && !working.finished) {
      working.finished = true;
      working.finishTimeSec = nextElapsed;
      working.isBoosting = false;
      if (working.isHuman) {
        humanJustFinished = true;
        newFinishActor = working;
      }
    }

    return working;
  });

  // Rank calculation: finished racers sorted by finishTimeSec first, then live distanceM descending
  const sortedForRank = [...updatedPlayers].sort((a, b) => {
    if (a.finished && b.finished) {
      return (a.finishTimeSec ?? 9999) - (b.finishTimeSec ?? 9999);
    }
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.distanceM - a.distanceM;
  });

  const rankById = new Map<string, number>();
  sortedForRank.forEach((p, idx) => rankById.set(p.id, idx + 1));

  const rankedPlayers = updatedPlayers.map((p) => ({
    ...p,
    rank: rankById.get(p.id) ?? p.rank,
  }));

  let replayEvents = state.replayEvents;
  if (newFinishActor) {
    const fin: PlayerRaceState = newFinishActor;
    replayEvents = appendReplayEvent(replayEvents, {
      timestampSec: nextElapsed,
      type: "finish",
      actorId: fin.id,
      actorName: fin.name,
      lane: Math.round(fin.lane),
      speedKmh: fin.speedKmh,
      deltaKmh: 0,
      distanceM: state.trackDistanceM,
      snapshotPlayers: captureSnapshot(rankedPlayers),
    });
  }

  return {
    humanJustFinished,
    nextState: {
      ...state,
      elapsedSec: nextElapsed,
      status: humanJustFinished ? "finished" : state.status,
      players: rankedPlayers,
      replayEvents,
    },
  };
}

/**
 * Reconstructs the exact 3D arena state for any recorded replay keyframe index.
 */
export function reconstructMatchAtReplayStep(
  baseState: MatchState,
  stepIndex: number
): MatchState {
  const clamped = Math.max(
    0,
    Math.min(baseState.replayEvents.length - 1, stepIndex)
  );
  const event = baseState.replayEvents[clamped];
  if (!event) {
    return baseState;
  }

  const snapById = new Map(event.snapshotPlayers.map((s) => [s.id, s]));
  const players = baseState.players.map((p) => {
    const snap = snapById.get(p.id);
    if (!snap) return p;
    return {
      ...p,
      distanceM: snap.distanceM,
      lane: snap.lane,
      targetLane: snap.lane,
      speedKmh: snap.speedKmh,
      isBoosting: snap.isBoosting,
      stumbleTimerSec: snap.stumbleTimerSec,
      rank: snap.rank,
      jumpPhase: 0,
    };
  });

  return {
    ...baseState,
    elapsedSec: event.timestampSec,
    players,
  };
}

