import type { QuestionDifficultyId, SubjectId } from "@/lib/game/questions";
import {
  isValidRoomProgressUpdate,
  isValidRoomState,
} from "@/lib/validation";
import {
  COMPETITOR_LIVERIES,
  type CompetitorCount,
  type MatchLengthId,
  type RivalDifficulty,
  type SportDiscipline,
  type VelocityPreset,
} from "@/lib/game/rules";

export type RoomStatus = "waiting" | "starting" | "racing";

export interface RoomSettings {
  discipline: SportDiscipline;
  subject: SubjectId;
  difficulty: QuestionDifficultyId;
  matchLength: MatchLengthId;
  maxPlayers: CompetitorCount;
  rivalDifficulty: RivalDifficulty;
  velocityPreset: VelocityPreset;
}

export interface RoomPlayer {
  id: string;
  name: string;
  colorHex: string;
  accentHex: string;
  carNumber: number;
  isHost: boolean;
  isReady: boolean;
  joinedAt: number;
  lastSeenAt: number;
}

export interface RoomState {
  code: string;
  hostId: string;
  status: RoomStatus;
  settings: RoomSettings;
  players: RoomPlayer[];
  seed: number;
  countdownEndAt: number | null;
  startedAt: number | null;
  createdAt: number;
}

export interface RoomProgressUpdate {
  playerId: string;
  distanceM: number;
  lane: number;
  speedKmh: number;
  peakSpeedKmh: number;
  streak: number;
  bestStreak: number;
  correctCount: number;
  answeredCount: number;
  isBoosting: boolean;
  stumbleTimerSec: number;
  finished: boolean;
  finishTimeSec: number | null;
}

export interface RoomSubscriptionHandlers {
  onState: (state: RoomState) => void;
  onProgress: (update: RoomProgressUpdate) => void;
  onError?: (message: string) => void;
}

/**
 * Pluggable transport interface for shared-room multiplayer.
 * Swap `createLocalBroadcastRoomAdapter()` for a REST/WebSocket adapter once
 * backend `/rooms` endpoints are available — the waiting room and arena UI
 * stay unchanged.
 */
export interface MultiplayerRoomAdapter {
  readonly transport: "broadcast" | "remote";
  createRoom(host: { id: string; name: string }, settings: RoomSettings): Promise<RoomState>;
  joinRoom(code: string, player: { id: string; name: string }): Promise<RoomState>;
  leaveRoom(code: string, playerId: string): Promise<void>;
  setReady(code: string, playerId: string, isReady: boolean): Promise<RoomState | null>;
  updateSettings(
    code: string,
    hostId: string,
    patch: Partial<RoomSettings>,
  ): Promise<RoomState | null>;
  startRace(code: string, hostId: string, countdownMs?: number): Promise<RoomState | null>;
  broadcastProgress(code: string, update: RoomProgressUpdate): void;
  subscribe(code: string, handlers: RoomSubscriptionHandlers): () => void;
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const STORAGE_PREFIX = "oxyain:room:";
const CHANNEL_PREFIX = "oxyain:room-channel:";
const PLAYER_ID_KEY = "oxyain:mp-player-id";

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
}

export function generateRoomCode(): string {
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return code;
}

export function getOrCreateLocalPlayerId(): string {
  if (typeof window === "undefined") {
    return `player-${Math.random().toString(36).slice(2, 10)}`;
  }
  try {
    const existing = window.sessionStorage.getItem(PLAYER_ID_KEY);
    if (existing) return existing;
    const id = `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    window.sessionStorage.setItem(PLAYER_ID_KEY, id);
    return id;
  } catch {
    return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }
}

function getLiveryForIndex(index: number) {
  if (index === 0) {
    return { colorHex: "#0A84FF", accentHex: "#FFFFFF", carNumber: 1 };
  }
  const livery = COMPETITOR_LIVERIES[(index - 1) % COMPETITOR_LIVERIES.length];
  return {
    colorHex: livery.colorHex,
    accentHex: livery.accentHex,
    carNumber: livery.carNumber,
  };
}

function readStoredRoom(code: string): RoomState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${code}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!isValidRoomState(parsed)) return null;
    return parsed as RoomState;
  } catch {
    return null;
  }
}

function writeStoredRoom(state: RoomState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${state.code}`, JSON.stringify(state));
  } catch {
    // Storage quota or private mode — BroadcastChannel still syncs live tabs.
  }
}

function removeStoredRoom(code: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(`${STORAGE_PREFIX}${code}`);
  } catch {
    // Ignore
  }
}

type ChannelMessage =
  | { type: "room:state"; state: RoomState }
  | { type: "room:progress"; update: RoomProgressUpdate }
  | { type: "room:sync-request"; requesterId: string };

function openChannel(code: string): BroadcastChannel | null {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
    return null;
  }
  try {
    return new BroadcastChannel(`${CHANNEL_PREFIX}${code}`);
  } catch {
    return null;
  }
}

function postRoomState(state: RoomState): void {
  writeStoredRoom(state);
  const ch = openChannel(state.code);
  if (ch) {
    ch.postMessage({ type: "room:state", state } satisfies ChannelMessage);
    ch.close();
  }
}

/**
 * Local cross-tab adapter using BroadcastChannel + localStorage.
 * Lets two or more players open the same room code in separate browser tabs
 * or windows on the same device, ready up, watch the countdown, and race
 * live with synchronized positions.
 */
export function createLocalBroadcastRoomAdapter(): MultiplayerRoomAdapter {
  const activeChannels = new Map<string, BroadcastChannel>();

  function getOrOpenChannel(code: string): BroadcastChannel | null {
    const existing = activeChannels.get(code);
    if (existing) return existing;
    const ch = openChannel(code);
    if (ch) activeChannels.set(code, ch);
    return ch;
  }

  return {
    transport: "broadcast",

    async createRoom(host, settings) {
      let code = generateRoomCode();
      for (let attempt = 0; attempt < 5 && readStoredRoom(code); attempt += 1) {
        code = generateRoomCode();
      }
      const now = Date.now();
      const livery = getLiveryForIndex(0);
      const state: RoomState = {
        code,
        hostId: host.id,
        status: "waiting",
        settings,
        players: [
          {
            id: host.id,
            name: host.name.trim() || "Host",
            ...livery,
            isHost: true,
            isReady: true,
            joinedAt: now,
            lastSeenAt: now,
          },
        ],
        seed: Math.floor(now % 100000) + 1,
        countdownEndAt: null,
        startedAt: null,
        createdAt: now,
      };
      postRoomState(state);
      return state;
    },

    async joinRoom(rawCode, player) {
      const code = normalizeRoomCode(rawCode);
      if (code.length < 4) {
        throw new Error("Enter a valid 6-character room code.");
      }

      const existing = readStoredRoom(code);
      if (!existing) {
        throw new Error(`No waiting room found for code ${code}.`);
      }

      const now = Date.now();
      const alreadyIn = existing.players.find((p) => p.id === player.id);
      if (alreadyIn) {
        const refreshed: RoomState = {
          ...existing,
          players: existing.players.map((p) =>
            p.id === player.id
              ? { ...p, name: player.name.trim() || p.name, lastSeenAt: now }
              : p,
          ),
        };
        postRoomState(refreshed);
        return refreshed;
      }

      if (existing.status !== "waiting") {
        throw new Error("That race has already started.");
      }

      if (existing.players.length >= existing.settings.maxPlayers) {
        throw new Error(`Room ${code} is full (${existing.settings.maxPlayers}/${existing.settings.maxPlayers}).`);
      }

      const livery = getLiveryForIndex(existing.players.length);
      const updated: RoomState = {
        ...existing,
        players: [
          ...existing.players,
          {
            id: player.id,
            name: player.name.trim() || `Racer ${existing.players.length + 1}`,
            ...livery,
            isHost: false,
            isReady: false,
            joinedAt: now,
            lastSeenAt: now,
          },
        ],
      };
      postRoomState(updated);
      return updated;
    },

    async leaveRoom(rawCode, playerId) {
      const code = normalizeRoomCode(rawCode);
      const existing = readStoredRoom(code);
      if (!existing) return;

      const remaining = existing.players.filter((p) => p.id !== playerId);
      if (remaining.length === 0) {
        removeStoredRoom(code);
        return;
      }

      const nextHostId =
        existing.hostId === playerId ? remaining[0].id : existing.hostId;
      const updated: RoomState = {
        ...existing,
        hostId: nextHostId,
        players: remaining.map((p) => ({
          ...p,
          isHost: p.id === nextHostId,
        })),
      };
      postRoomState(updated);
    },

    async setReady(rawCode, playerId, isReady) {
      const code = normalizeRoomCode(rawCode);
      const existing = readStoredRoom(code);
      if (!existing) return null;

      const now = Date.now();
      const updated: RoomState = {
        ...existing,
        players: existing.players.map((p) =>
          p.id === playerId ? { ...p, isReady, lastSeenAt: now } : p,
        ),
      };
      postRoomState(updated);
      return updated;
    },

    async updateSettings(rawCode, hostId, patch) {
      const code = normalizeRoomCode(rawCode);
      const existing = readStoredRoom(code);
      if (!existing || existing.hostId !== hostId) return existing;

      const nextMax = patch.maxPlayers ?? existing.settings.maxPlayers;
      const clampedMax = Math.max(
        nextMax,
        Math.min(8, Math.max(2, existing.players.length)),
      ) as CompetitorCount;

      const updated: RoomState = {
        ...existing,
        settings: {
          ...existing.settings,
          ...patch,
          maxPlayers: clampedMax,
        },
      };
      postRoomState(updated);
      return updated;
    },

    async startRace(rawCode, hostId, countdownMs = 3000) {
      const code = normalizeRoomCode(rawCode);
      const existing = readStoredRoom(code);
      if (!existing || existing.hostId !== hostId) return existing;
      if (existing.players.length < 2) {
        throw new Error("At least 2 players are required to start a shared room race.");
      }

      const now = Date.now();
      const updated: RoomState = {
        ...existing,
        status: "starting",
        countdownEndAt: now + countdownMs,
        startedAt: now + countdownMs,
        seed: Math.floor(now % 100000) + 1,
      };
      postRoomState(updated);
      return updated;
    },

    broadcastProgress(rawCode, update) {
      const code = normalizeRoomCode(rawCode);
      const ch = getOrOpenChannel(code);
      if (ch) {
        ch.postMessage({ type: "room:progress", update } satisfies ChannelMessage);
      }
    },

    subscribe(rawCode, handlers) {
      const code = normalizeRoomCode(rawCode);
      const ch = openChannel(code);

      const handleMsg = (event: MessageEvent<ChannelMessage>) => {
        const msg = event.data;
        if (!msg) return;
        if (msg.type === "room:state") {
          if (isValidRoomState(msg.state)) {
            handlers.onState(msg.state);
          }
        } else if (msg.type === "room:progress") {
          if (isValidRoomProgressUpdate(msg.update)) {
            handlers.onProgress(msg.update);
          }
        } else if (msg.type === "room:sync-request") {
          const current = readStoredRoom(code);
          if (current && ch) {
            ch.postMessage({ type: "room:state", state: current } satisfies ChannelMessage);
          }
        }
      };

      const handleStorage = (event: StorageEvent) => {
        if (event.key !== `${STORAGE_PREFIX}${code}` || !event.newValue) return;
        try {
          const parsed = JSON.parse(event.newValue) as unknown;
          if (isValidRoomState(parsed)) {
            handlers.onState(parsed as RoomState);
          }
        } catch {
          // Ignore malformed storage writes
        }
      };

      ch?.addEventListener("message", handleMsg);
      if (typeof window !== "undefined") {
        window.addEventListener("storage", handleStorage);
        const latest = readStoredRoom(code);
        if (latest) handlers.onState(latest);
      }

      return () => {
        ch?.removeEventListener("message", handleMsg);
        ch?.close();
        if (typeof window !== "undefined") {
          window.removeEventListener("storage", handleStorage);
        }
      };
    },
  };
}

export const multiplayerRoomClient: MultiplayerRoomAdapter =
  createLocalBroadcastRoomAdapter();
