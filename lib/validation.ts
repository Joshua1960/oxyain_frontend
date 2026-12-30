export interface ValidatedFriendMember {
  id: string;
  name: string;
  xp: number;
  isSelf?: boolean;
}

export interface ValidatedFriendGroup {
  id: string;
  name: string;
  code: string;
  createdAt: string;
  members: ValidatedFriendMember[];
}

export type GameSessionMode = "game3d" | "race3d" | "drill";

export interface SanitizedGameSession {
  slug: string;
  mode: GameSessionMode;
  score: number;
  bestStreak: number;
  accuracy?: number;
  xpEarned: number;
}

const SLUG_RE = /^[a-z0-9-]{1,64}$/;
const ROOM_CODE_RE = /^[A-Z0-9]{4,8}$/;
const MAX_GROUPS = 12;
const MAX_MEMBERS_PER_GROUP = 25;

/**
 * Strips control characters and trims length for safe local storage & UI display.
 */
export function sanitizeText(input: unknown, maxLen = 40): string {
  if (typeof input !== "string") return "";
  return input
    .replace(/[\u0000-\u001F\u007F<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

/**
 * Parses and clamps an integer within safe bounds.
 */
export function clampInt(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

/**
 * Validates and sanitizes friend group records loaded from untrusted localStorage.
 */
export function parseFriendGroups(raw: unknown): ValidatedFriendGroup[] {
  if (!Array.isArray(raw)) return [];
  const validGroups: ValidatedFriendGroup[] = [];

  for (const item of raw.slice(0, MAX_GROUPS)) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const id = sanitizeText(obj.id, 64);
    const name = sanitizeText(obj.name, 32);
    const code = sanitizeText(obj.code, 16).toUpperCase();
    const createdAt =
      typeof obj.createdAt === "string" && obj.createdAt.length <= 40
        ? obj.createdAt
        : new Date().toISOString();

    if (!id || !name || !code || !Array.isArray(obj.members)) continue;

    const members: ValidatedFriendMember[] = [];
    for (const m of obj.members.slice(0, MAX_MEMBERS_PER_GROUP)) {
      if (!m || typeof m !== "object") continue;
      const mObj = m as Record<string, unknown>;
      const mId = sanitizeText(mObj.id, 64);
      const mName = sanitizeText(mObj.name, 32);
      if (!mId || !mName) continue;
      members.push({
        id: mId,
        name: mName,
        xp: clampInt(mObj.xp, 0, 100_000, 0),
        ...(mObj.isSelf === true ? { isSelf: true } : {}),
      });
    }

    validGroups.push({ id, name, code, createdAt, members });
  }

  return validGroups;
}

/**
 * Clamps and validates game session payloads before sending to API or offline queue.
 */
export function sanitizeGameSessionInput(input: {
  slug: string;
  mode?: string;
  score: number;
  bestStreak?: number;
  accuracy?: number;
  xpEarned: number;
}): SanitizedGameSession | null {
  const slug = typeof input.slug === "string" ? input.slug.trim().toLowerCase() : "";
  if (!SLUG_RE.test(slug)) return null;

  const rawMode = sanitizeText(input.mode ?? "game3d", 24);
  const mode: GameSessionMode =
    rawMode === "race3d" || rawMode === "drill" ? rawMode : "game3d";
  const result: SanitizedGameSession = {
    slug,
    mode,
    score: clampInt(input.score, 0, 1_000_000, 0),
    bestStreak: clampInt(input.bestStreak ?? 0, 0, 1_000, 0),
    xpEarned: clampInt(input.xpEarned, 0, 100, 0),
  };

  if (typeof input.accuracy === "number" && Number.isFinite(input.accuracy)) {
    result.accuracy = clampInt(input.accuracy, 0, 100, 0);
  }

  return result;
}

/**
 * Validates BroadcastChannel / localStorage multiplayer room state payloads.
 */
export function isValidRoomState(raw: unknown): boolean {
  if (!raw || typeof raw !== "object") return false;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.code !== "string" || !ROOM_CODE_RE.test(obj.code)) return false;
  if (typeof obj.hostId !== "string" || obj.hostId.length === 0 || obj.hostId.length > 64) {
    return false;
  }
  if (obj.status !== "waiting" && obj.status !== "starting" && obj.status !== "racing") {
    return false;
  }
  if (!Array.isArray(obj.players) || obj.players.length > 12) return false;
  if (!obj.settings || typeof obj.settings !== "object") return false;
  if (typeof obj.seed !== "number" || !Number.isFinite(obj.seed)) return false;
  return true;
}

/**
 * Validates incoming multiplayer player progress frames.
 */
export function isValidRoomProgressUpdate(raw: unknown): boolean {
  if (!raw || typeof raw !== "object") return false;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.playerId !== "string" || obj.playerId.length === 0 || obj.playerId.length > 64) {
    return false;
  }
  if (typeof obj.distanceM !== "number" || !Number.isFinite(obj.distanceM) || obj.distanceM < 0) {
    return false;
  }
  if (typeof obj.lane !== "number" || !Number.isFinite(obj.lane)) return false;
  if (typeof obj.speedKmh !== "number" || !Number.isFinite(obj.speedKmh)) return false;
  if (typeof obj.finished !== "boolean") return false;
  return true;
}
