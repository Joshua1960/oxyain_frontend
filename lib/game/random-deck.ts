/**
 * Shared anti-repetition, Fisher-Yates shuffling, and session-scoped
 * deduplication helpers used across Subject Games and Logic & Memory Games.
 */

const MEMORY_SEEN_IDS = new Map<string, string[]>();
const MEMORY_SEEN_SIGS = new Map<string, string[]>();

const ID_PREFIX = "oxyain_seen_ids_";
const SIG_PREFIX = "oxyain_seen_sigs_";

export function fisherYates<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function readList(storageKey: string, fallbackMap: Map<string, string[]>): string[] {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((x): x is string => typeof x === "string");
        }
      }
    } catch {
      // Ignore private browsing / storage quota errors
    }
  }
  return fallbackMap.get(storageKey) ?? [];
}

function writeList(
  storageKey: string,
  values: string[],
  fallbackMap: Map<string, string[]>,
): void {
  fallbackMap.set(storageKey, values);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(values));
    } catch {
      // Ignore storage quota errors
    }
  }
}

/**
 * Shuffles an item's answer choices while accurately remapping `correctIndex`.
 */
export function shuffleQuestionOptions<
  T extends { options: string[]; correctIndex: number },
>(item: T): T {
  const tagged = item.options.map((text, idx) => ({
    text,
    isCorrect: idx === item.correctIndex,
  }));
  const mixed = fisherYates(tagged);
  return {
    ...item,
    options: mixed.map((x) => x.text),
    correctIndex: Math.max(
      0,
      mixed.findIndex((x) => x.isCorrect),
    ),
  };
}

/**
 * Draws `count` items from `pool` without repeating items already shown
 * in the current session. Only resets the seen history when fewer than `count`
 * unseen items remain—keeping the newly drawn items marked as seen so back-to-back
 * replays never repeat the exact same prompt.
 */
export function drawNonRepeatingDeck<T extends { id: string }>(
  key: string,
  pool: readonly T[],
  count: number,
): T[] {
  if (pool.length === 0) return [];
  const target = Math.min(count, pool.length);
  const storageKey = `${ID_PREFIX}${key}`;
  const seenList = readList(storageKey, MEMORY_SEEN_IDS);
  const seenSet = new Set(seenList);

  const unseen = pool.filter((item) => !seenSet.has(item.id));
  if (unseen.length >= target) {
    const picked = fisherYates(unseen).slice(0, target);
    const nextSeen = [...seenList, ...picked.map((p) => p.id)];
    writeList(storageKey, nextSeen, MEMORY_SEEN_IDS);
    return picked;
  }

  // Mix remaining unseen first, then refill from oldest seen without duplicating the most recent batch
  const shuffledUnseen = fisherYates(unseen);
  const pickedIds = new Set(shuffledUnseen.map((p) => p.id));
  const needed = target - shuffledUnseen.length;
  const recentWindow = new Set(seenList.slice(-target));
  const poolById = new Map(pool.map((item) => [item.id, item]));
  const oldestSeen = seenList
    .filter((id) => !pickedIds.has(id) && !recentWindow.has(id))
    .map((id) => poolById.get(id))
    .filter((item): item is T => item !== undefined);
  const fallbackPool = fisherYates(
    pool.filter(
      (item) =>
        !pickedIds.has(item.id) &&
        !oldestSeen.some((o) => o.id === item.id),
    ),
  );
  const refillCandidates = [...fisherYates(oldestSeen), ...fallbackPool];
  const picked = [...shuffledUnseen, ...refillCandidates.slice(0, needed)];
  writeList(
    storageKey,
    picked.map((p) => p.id),
    MEMORY_SEEN_IDS,
  );
  return picked;
}

/**
 * Records a procedural puzzle signature. Returns `true` if it was unseen
 * (newly recorded) and `false` if it was already seen recently.
 */
export function rememberSignature(
  key: string,
  signature: string,
  maxHistory = 260,
): boolean {
  const storageKey = `${SIG_PREFIX}${key}`;
  const list = readList(storageKey, MEMORY_SEEN_SIGS);
  if (list.includes(signature)) return false;
  const next = list.length >= maxHistory ? [...list.slice(list.length - maxHistory + 1), signature] : [...list, signature];
  writeList(storageKey, next, MEMORY_SEEN_SIGS);
  return true;
}

/**
 * Runs `generator` up to `maxAttempts` times until it produces a signature
 * not yet seen in this session, then records and returns it.
 */
export function generateUnique<T>(
  key: string,
  generator: () => T,
  getSignature: (item: T) => string,
  maxAttempts = 40,
  maxHistory = 260,
): T {
  let candidate = generator();
  for (let i = 0; i < maxAttempts; i += 1) {
    const sig = getSignature(candidate);
    if (rememberSignature(key, sig, maxHistory)) {
      return candidate;
    }
    candidate = generator();
  }
  rememberSignature(key, getSignature(candidate), maxHistory);
  return candidate;
}
