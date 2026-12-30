import {
  sanitizeGameSessionInput,
  type SanitizedGameSession,
} from "@/lib/validation";

export interface QueuedGameSession extends SanitizedGameSession {
  queuedAt: number;
}

const QUEUE_KEY = "oxyain_offline_sessions_v1";
const MAX_QUEUE_SIZE = 25;

export function getOfflineSessionQueue(): QueuedGameSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const valid: QueuedGameSession[] = [];
    for (const item of parsed.slice(-MAX_QUEUE_SIZE)) {
      if (!item || typeof item !== "object") continue;
      const obj = item as Record<string, unknown>;
      const sanitized = sanitizeGameSessionInput({
        slug: typeof obj.slug === "string" ? obj.slug : "",
        mode: typeof obj.mode === "string" ? obj.mode : undefined,
        score: Number(obj.score),
        bestStreak: Number(obj.bestStreak),
        accuracy:
          typeof obj.accuracy === "number" ? obj.accuracy : undefined,
        xpEarned: Number(obj.xpEarned),
      });
      if (!sanitized) continue;
      valid.push({
        ...sanitized,
        queuedAt:
          typeof obj.queuedAt === "number" && Number.isFinite(obj.queuedAt)
            ? obj.queuedAt
            : Date.now(),
      });
    }
    return valid;
  } catch {
    return [];
  }
}

function writeQueue(queue: QueuedGameSession[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      QUEUE_KEY,
      JSON.stringify(queue.slice(-MAX_QUEUE_SIZE)),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function enqueueOfflineSession(input: SanitizedGameSession): void {
  const existing = getOfflineSessionQueue();
  existing.push({ ...input, queuedAt: Date.now() });
  writeQueue(existing);
}

let isFlushing = false;

export async function flushOfflineSessions(
  sender: (session: QueuedGameSession) => Promise<void>,
): Promise<number> {
  if (isFlushing || typeof window === "undefined") return 0;
  const queue = getOfflineSessionQueue();
  if (queue.length === 0) return 0;

  isFlushing = true;
  const remaining: QueuedGameSession[] = [];
  let synced = 0;

  try {
    for (const entry of queue) {
      try {
        await sender(entry);
        synced += 1;
      } catch {
        remaining.push(entry);
      }
    }
    writeQueue(remaining);
  } finally {
    isFlushing = false;
  }

  return synced;
}
