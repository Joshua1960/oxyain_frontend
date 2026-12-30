import type {
  DailyChallenge,
  LeaderboardScholar,
  OxyainGame,
  SubjectDiscipline,
} from "@/lib/oxyain-data";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1"
).replace(/\/+$/, "");

const LOCAL_API_PATTERN =
  /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(\/|$)/i;

function isLocalHostname(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname === "[::1]"
  );
}

/**
 * Returns false when running in a browser on a deployed (non-localhost) origin
 * while API_BASE_URL still points to localhost, preventing doomed mixed-content
 * or hanging network requests on Vercel and other devices.
 */
export function isBackendReachable(): boolean {
  if (typeof window === "undefined") return true;
  if (
    LOCAL_API_PATTERN.test(API_BASE_URL) &&
    !isLocalHostname(window.location.hostname)
  ) {
    return false;
  }
  // Prevent insecure mixed-content requests when serving over HTTPS
  if (
    window.location.protocol === "https:" &&
    API_BASE_URL.startsWith("http://") &&
    !LOCAL_API_PATTERN.test(API_BASE_URL)
  ) {
    return false;
  }
  return true;
}

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    errors?: Record<string, string[]>
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const cookies = document.cookie ? document.cookie.split("; ") : [];
  for (const cookie of cookies) {
    const eqIndex = cookie.indexOf("=");
    if (eqIndex === -1) continue;
    const key = cookie.slice(0, eqIndex);
    if (key === name) {
      try {
        return decodeURIComponent(cookie.slice(eqIndex + 1));
      } catch {
        return cookie.slice(eqIndex + 1);
      }
    }
  }
  return null;
}

let csrfPromise: Promise<void> | null = null;

export async function ensureCsrfCookie(forceRefresh = false): Promise<void> {
  if (typeof document === "undefined") return;
  if (!isBackendReachable()) return;
  if (!forceRefresh && readCookie("XSRF-TOKEN")) return;

  if (!csrfPromise) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);
    csrfPromise = fetch(`${API_BASE_URL}/auth/csrf-cookie`, {
      method: "GET",
      credentials: "include",
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "X-Requested-With": "XMLHttpRequest",
      },
    })
      .then(() => undefined)
      .finally(() => {
        clearTimeout(timeoutId);
        csrfPromise = null;
      });
  }

  await csrfPromise;
}

const DEFAULT_TIMEOUT_MS = 8000;
const GET_CACHE_TTL_MS = 20000;
const MAX_CACHE_ENTRIES = 60;
const CACHEABLE_GET_PREFIXES = ["/leaderboard", "/catalog", "/challenges"];

const inflightGets = new Map<string, Promise<unknown>>();
const getResponseCache = new Map<
  string,
  { expiresAt: number; payload: unknown }
>();

function isCacheableGet(path: string, method: string): boolean {
  if (method !== "GET") return false;
  return CACHEABLE_GET_PREFIXES.some((prefix) => path.startsWith(prefix));
}

function setGetCache(key: string, payload: unknown): void {
  if (getResponseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = getResponseCache.keys().next().value;
    if (oldestKey !== undefined) getResponseCache.delete(oldestKey);
  }
  getResponseCache.set(key, {
    expiresAt: Date.now() + GET_CACHE_TTL_MS,
    payload,
  });
}

export function invalidateGetCache(prefix?: string): void {
  if (!prefix) {
    getResponseCache.clear();
    inflightGets.clear();
    return;
  }
  for (const key of Array.from(getResponseCache.keys())) {
    if (key.startsWith(prefix)) getResponseCache.delete(key);
  }
  for (const key of Array.from(inflightGets.keys())) {
    if (key.startsWith(prefix)) inflightGets.delete(key);
  }
}

const TRANSIENT_RETRY_STATUSES = new Set([502, 503, 504]);
const GET_RETRY_DELAY_MS = 350;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retryOnCsrf = true,
  retriesLeft = 1
): Promise<T> {
  if (!isBackendReachable()) {
    throw new ApiError(
      "Backend server is not connected on this deployment. Configure NEXT_PUBLIC_API_BASE_URL in Vercel or continue in Guest mode.",
      503
    );
  }
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const method = (options.method ?? "GET").toUpperCase();
  const cacheable = isCacheableGet(normalizedPath, method);

  if (cacheable) {
    const cached = getResponseCache.get(normalizedPath);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.payload as T;
    }
    const inflight = inflightGets.get(normalizedPath);
    if (inflight) {
      return inflight as Promise<T>;
    }
  }

  const execute = async (): Promise<T> => {
    if (MUTATING_METHODS.has(method)) {
      await ensureCsrfCookie();
    }

    const headers = new Headers(options.headers);
    headers.set("Accept", "application/json");
    headers.set("X-Requested-With", "XMLHttpRequest");

    if (options.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    if (MUTATING_METHODS.has(method)) {
      const xsrfToken = readCookie("XSRF-TOKEN");
      if (xsrfToken && !headers.has("X-XSRF-TOKEN")) {
        headers.set("X-XSRF-TOKEN", xsrfToken);
      }
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
    const callerSignal = options.signal;
    const onCallerAbort = () => controller.abort();
    if (callerSignal) {
      if (callerSignal.aborted) {
        controller.abort();
      } else {
        callerSignal.addEventListener("abort", onCallerAbort, { once: true });
      }
    }

    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
        ...options,
        method,
        credentials: "include",
        headers,
        signal: controller.signal,
      });
    } catch (err) {
      if (
        method === "GET" &&
        retriesLeft > 0 &&
        !callerSignal?.aborted
      ) {
        await sleep(GET_RETRY_DELAY_MS);
        return apiFetch<T>(path, options, retryOnCsrf, retriesLeft - 1);
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
      callerSignal?.removeEventListener("abort", onCallerAbort);
    }

    if (
      method === "GET" &&
      retriesLeft > 0 &&
      TRANSIENT_RETRY_STATUSES.has(response.status)
    ) {
      await sleep(GET_RETRY_DELAY_MS);
      return apiFetch<T>(path, options, retryOnCsrf, retriesLeft - 1);
    }

    if (response.status === 419 && retryOnCsrf && MUTATING_METHODS.has(method)) {
      await ensureCsrfCookie(true);
      return apiFetch<T>(path, options, false, retriesLeft);
    }

    if (MUTATING_METHODS.has(method) && response.ok) {
      invalidateGetCache();
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const contentType = response.headers.get("content-type") ?? "";
    const isJson = contentType.includes("application/json");
    const payload = isJson
      ? ((await response.json()) as Record<string, unknown>)
      : null;

    if (!response.ok) {
      const message =
        (payload && typeof payload.message === "string" && payload.message) ||
        `Request failed (${response.status})`;
      const errors =
        payload && typeof payload.errors === "object" && payload.errors !== null
          ? (payload.errors as Record<string, string[]>)
          : undefined;
      throw new ApiError(message, response.status, errors);
    }

    if (cacheable) {
      setGetCache(normalizedPath, payload);
    }

    return payload as T;
  };

  const promise = execute();
  if (cacheable) {
    inflightGets.set(normalizedPath, promise);
    promise.finally(() => {
      if (inflightGets.get(normalizedPath) === promise) {
        inflightGets.delete(normalizedPath);
      }
    });
  }
  return promise;
}

export interface ApiUserPreferences {
  theme: "dark" | "light";
  highContrast: boolean;
  streakFreezeEnabled: boolean;
  dailyStudyLimitMins: number;
}

export interface ApiUserProfile {
  id: number;
  name: string;
  email: string;
  handle: string;
  role: string;
  status: string;
  level: number;
  xp: number;
  streakDays: number;
  bestStreakDays: number;
  iqScore: number;
  league: string;
  isSignedIn: boolean;
  emailVerified: boolean;
  emailVerifiedAt: string | null;
  twoFactorConfirmed?: boolean;
  inviteCode: string | null;
  preferences: ApiUserPreferences;
}

export interface AuthSnapshotResponse {
  user: ApiUserProfile;
  emailVerificationRequired?: boolean;
  claimedChallenges: string[];
  completedGames: string[];
}

export interface ApiChallenge extends DailyChallenge {
  claimed: boolean;
}

export interface ApiClassroom {
  code: string;
  title: string;
  host: string;
  members: number;
  gameSlug: string;
}

export interface ApiBlogArticle {
  id: string;
  category: string;
  readTime: string;
  title: string;
  excerpt: string;
  body: string;
  gameSlug: string;
}

export interface ApiTournament {
  id: string;
  title: string;
  players: string;
  playersCount: number;
  window: string;
  gameSlug: string;
}

export interface ApiWeeklyRiddle {
  id: number;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ApiStreakDay {
  day: number;
  date: string;
  completed: boolean;
  xp: number;
}

export interface ApiStreaksResponse {
  streakDays: number;
  bestStreakDays: number;
  streakFreezeEnabled: boolean;
  days: ApiStreakDay[];
  milestones: { days: string; reward: string; unlocked: boolean }[];
}

export interface ApiMasteryTier {
  id: string;
  name: string;
  threshold: number;
  unlocked: boolean;
  perks: string[];
}

export interface ApiMasteryResponse {
  xp: number;
  level: number;
  league: string;
  completedGames: string[];
  completedGamesCount: number;
  tiers: ApiMasteryTier[];
}

export interface ApiWaitlistEntry {
  name: string;
  email: string;
  role: "learner" | "parent" | "educator";
  joinedAt: string;
  joinedAtIso: string;
}

export const authApi = {
  csrfCookie() {
    return ensureCsrfCookie(true);
  },
  register(input: { name: string; email: string; password: string }) {
    return apiFetch<AuthSnapshotResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  login(input: { email: string; password: string }) {
    return apiFetch<AuthSnapshotResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  forgotPassword(email: string) {
    return apiFetch<{ message: string }>("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },
  resetPassword(input: {
    token: string;
    email: string;
    password: string;
    password_confirmation: string;
  }) {
    return apiFetch<{ message: string }>("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  me() {
    return apiFetch<AuthSnapshotResponse>("/auth/me");
  },
  logout() {
    return apiFetch<{ message: string }>("/auth/logout", {
      method: "POST",
    });
  },
  resendVerification() {
    return apiFetch<{ sent?: boolean; alreadyVerified?: boolean; message: string }>(
      "/auth/email/verification-notification",
      { method: "POST" }
    );
  },
  verifyEmailCode(code: string) {
    return apiFetch<AuthSnapshotResponse & { verified: boolean }>(
      "/auth/email/verify-code",
      {
        method: "POST",
        body: JSON.stringify({ code }),
      }
    );
  },
  verifyEmailLink(input: {
    id: string;
    hash: string;
    expires: string;
    signature: string;
  }) {
    const qs = new URLSearchParams({
      expires: input.expires,
      signature: input.signature,
    }).toString();
    return apiFetch<
      AuthSnapshotResponse & { verified: boolean; alreadyVerified?: boolean }
    >(
      `/auth/email/verify/${encodeURIComponent(input.id)}/${encodeURIComponent(
        input.hash
      )}?${qs}`
    );
  },
};

export const profileApi = {
  updatePreferences(
    input: Partial<{
      theme: "dark" | "light";
      highContrast: boolean;
      streakFreezeEnabled: boolean;
      dailyStudyLimitMins: number;
    }>
  ) {
    return apiFetch<{ user: ApiUserProfile }>("/profile/preferences", {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },
};

export const catalogApi = {
  getGames(params?: {
    category?: string;
    mode?: string;
    difficulty?: string;
    q?: string;
  }) {
    const query = new URLSearchParams();
    if (params?.category && params.category !== "All") {
      query.set("category", params.category);
    }
    if (params?.mode && params.mode !== "All") {
      query.set("mode", params.mode);
    }
    if (params?.difficulty && params.difficulty !== "All") {
      query.set("difficulty", params.difficulty);
    }
    if (params?.q?.trim()) {
      query.set("q", params.q.trim());
    }
    const qs = query.toString();
    return apiFetch<{
      games: OxyainGame[];
      meta: { total: number; arcadePlaying: number; questsLearning: number };
    }>(`/games${qs ? `?${qs}` : ""}`);
  },
  getGame(slug: string) {
    return apiFetch<{ game: OxyainGame; related: OxyainGame[] }>(
      `/games/${encodeURIComponent(slug)}`
    );
  },
  getSubjects() {
    return apiFetch<{ subjects: SubjectDiscipline[] }>("/subjects");
  },
  search(q: string) {
    const qs = new URLSearchParams({ q }).toString();
    return apiFetch<{ games: OxyainGame[]; subjects: SubjectDiscipline[] }>(
      `/search?${qs}`
    );
  },
  recordSession(
    slug: string,
    input: {
      mode?: "game3d" | "race3d" | "drill";
      score: number;
      bestStreak?: number;
      accuracy?: number;
      durationSeconds?: number;
      xpEarned?: number;
    }
  ) {
    return apiFetch<
      AuthSnapshotResponse & {
        session: {
          id: number;
          gameSlug: string;
          xpEarned: number;
        };
      }
    >(`/games/${encodeURIComponent(slug)}/sessions`, {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
};

export const challengesApi = {
  getChallenges() {
    return apiFetch<{ challenges: ApiChallenge[] }>("/challenges");
  },
  claimChallenge(slug: string) {
    return apiFetch<
      AuthSnapshotResponse & {
        alreadyClaimed: boolean;
        challenge: ApiChallenge;
      }
    >(`/challenges/${encodeURIComponent(slug)}/claim`, {
      method: "POST",
    });
  },
  getLeaderboard(league = "All") {
    const qs =
      league && league !== "All"
        ? `?${new URLSearchParams({ league }).toString()}`
        : "";
    return apiFetch<{ scholars: LeaderboardScholar[] }>(`/leaderboard${qs}`);
  },
};

export const progressApi = {
  getStreaks() {
    return apiFetch<ApiStreaksResponse>("/streaks");
  },
  getMastery() {
    return apiFetch<ApiMasteryResponse>("/mastery");
  },
  logFocusSession(durationMinutes: number) {
    return apiFetch<{
      session: { id: number; durationMinutes: number; xpEarned: number };
      user: ApiUserProfile;
    }>("/wellbeing/focus-sessions", {
      method: "POST",
      body: JSON.stringify({ durationMinutes }),
    });
  },
};

export const classroomsApi = {
  list() {
    return apiFetch<{ classrooms: ApiClassroom[] }>("/classrooms");
  },
  create(input?: { title?: string; gameSlug?: string }) {
    return apiFetch<{ classroom: ApiClassroom }>("/classrooms", {
      method: "POST",
      body: JSON.stringify(input ?? {}),
    });
  },
  join(code: string) {
    return apiFetch<{ classroom: ApiClassroom }>("/classrooms/join", {
      method: "POST",
      body: JSON.stringify({ code }),
    });
  },
};

export const invitesApi = {
  list() {
    return apiFetch<{
      inviteCode: string | null;
      inviteUrl: string;
      invites: { email: string; status: string; sentAt: string | null }[];
    }>("/invites");
  },
  send(email: string) {
    return apiFetch<{
      invite: { email: string; status: string; sentAt: string | null };
    }>("/invites", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },
};

export const communityApi = {
  getOverview() {
    return apiFetch<{
      tournaments: ApiTournament[];
      riddle: ApiWeeklyRiddle | null;
      studyCircles: { name: string; count: string; href: string }[];
    }>("/community");
  },
  answerRiddle(selectedIndex: number) {
    return apiFetch<{
      selectedIndex: number;
      correctIndex: number;
      isCorrect: boolean;
      explanation: string;
    }>("/community/riddle/answer", {
      method: "POST",
      body: JSON.stringify({ selectedIndex }),
    });
  },
};

export const blogApi = {
  list() {
    return apiFetch<{ articles: ApiBlogArticle[] }>("/blog");
  },
};

export const supportApi = {
  sendTutorMessage(message: string, sessionKey?: string) {
    return apiFetch<{
      reply: { id: string; sender: "tutor"; text: string };
    }>("/support/tutor", {
      method: "POST",
      body: JSON.stringify({ message, sessionKey }),
    });
  },
  createTicket(input: { topic: string; details: string }) {
    return apiFetch<{
      ticket: { id: number; topic: string; status: string; createdAt: string };
    }>("/support/tickets", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
};

export const waitlistApi = {
  reserve(input: {
    name?: string;
    email: string;
    role: "learner" | "parent" | "educator";
  }) {
    return apiFetch<{ entry: ApiWaitlistEntry }>("/waitlist", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
};

/* ---------------- Super Admin API ---------------- */

export interface AdminAuthMeResponse {
  authenticated: boolean;
  isSuperAdmin: boolean;
  twoFactorEnrolled: boolean;
  twoFactorVerified: boolean;
  user: ApiUserProfile | null;
}

export interface AdminOverviewResponse {
  users: {
    total: number;
    verified: number;
    suspended: number;
    active24h: number;
    new24h: number;
    new7d: number;
  };
  gameplay: {
    totalSessions: number;
    sessions24h: number;
    totalXpAwarded: number;
    avgAccuracy: number | null;
    topGames: {
      slug: string;
      title: string;
      category: string;
      sessionsCount: number;
      xpReward: number;
    }[];
  };
  system: {
    database: string;
    pendingJobs: number;
    failedJobs: number;
    errors24h: number;
    criticalSecurity24h: number;
    environment: string;
  };
  recentAuditLogs: {
    id: number;
    event: string;
    severity: string;
    actorEmail: string | null;
    description: string;
    createdAt: string;
  }[];
}

export interface AdminUserListItem {
  id: number;
  name: string;
  email: string;
  handle: string | null;
  role: string;
  status: string;
  emailVerified: boolean;
  twoFactorConfirmed: boolean;
  xp: number;
  level: number;
  streakDays: number;
  league: string;
  gameSessionsCount: number;
  lastLoginAt: string | null;
  lastLoginIp: string | null;
  createdAt: string | null;
}

export interface AdminUserDetailResponse {
  user: AdminUserListItem & {
    suspendedAt: string | null;
    suspendedReason: string | null;
    emailVerifiedAt: string | null;
    bestStreakDays: number;
    iqScore: number;
    failedLoginAttempts: number;
    lockedUntil: string | null;
    activeSessionsCount: number;
  };
  recentGameSessions: {
    id: number;
    gameSlug: string;
    gameTitle: string;
    mode: string;
    score: number;
    bestStreak: number;
    accuracy: number | null;
    xpEarned: number;
    completedAt: string;
  }[];
  recentActivities: {
    id: number;
    category: string;
    action: string;
    description: string;
    status: string;
    ipAddress: string | null;
    createdAt: string;
  }[];
}

export interface AdminActivityLogItem {
  id: number;
  userId: number | null;
  userEmail: string | null;
  userName: string | null;
  actorType: string;
  category: string;
  action: string;
  description: string;
  resourceType: string | null;
  resourceId: string | null;
  status: string;
  ipAddress: string | null;
  userAgent: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface AdminAuditLogItem {
  id: number;
  actorId: number | null;
  actorEmail: string | null;
  actorRole: string;
  event: string;
  severity: string;
  description: string;
  targetType: string | null;
  targetId: string | null;
  beforeState: Record<string, unknown> | null;
  afterState: Record<string, unknown> | null;
  ipAddress: string | null;
  integrityHash: string;
  createdAt: string;
}

export interface AdminGameItem {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  mode: string;
  difficulty: string;
  xpReward: number;
  durationLabel: string;
  engineType: string;
  description: string;
  questionsCount: number;
  sessionsCount: number;
  avgScore: number | null;
}

export interface AdminQuestionItem {
  id: number;
  questionKey: string;
  difficulty: string;
  subjectCode: string | null;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AdminChallengeItem {
  id: number;
  slug: string;
  title: string;
  description: string;
  category: string;
  xpReward: number;
  target: number;
  timeRemaining: string;
  gameSlug: string;
  isActive: boolean;
}

export interface AdminSessionItem {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  lastActiveAt: string;
  isCurrent: boolean;
}

export const adminApi = {
  auth: {
    me() {
      return apiFetch<AdminAuthMeResponse>("/admin/auth/me");
    },
    login(input: { email: string; password: string }) {
      return apiFetch<{
        status: "two_factor_enrollment_required" | "two_factor_challenge_required";
        twoFactorEnrolled: boolean;
        twoFactorVerified: boolean;
        user: ApiUserProfile;
      }>("/admin/auth/login", {
        method: "POST",
        body: JSON.stringify(input),
      });
    },
    enroll2fa() {
      return apiFetch<{
        secret: string;
        otpauthUrl: string;
        qrCodeSvg: string;
      }>("/admin/auth/2fa/enroll", { method: "POST" });
    },
    confirm2fa(code: string) {
      return apiFetch<{
        verified: boolean;
        recoveryCodes: string[];
        user: ApiUserProfile;
      }>("/admin/auth/2fa/confirm", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
    },
    verify2fa(input: { code?: string; recoveryCode?: string }) {
      return apiFetch<{
        verified: boolean;
        method: string;
        user: ApiUserProfile;
      }>("/admin/auth/2fa/verify", {
        method: "POST",
        body: JSON.stringify(input),
      });
    },
    regenerateRecoveryCodes(password: string) {
      return apiFetch<{ recoveryCodes: string[] }>(
        "/admin/auth/2fa/recovery-codes/regenerate",
        {
          method: "POST",
          body: JSON.stringify({ password }),
        }
      );
    },
    sessions() {
      return apiFetch<{ sessions: AdminSessionItem[] }>("/admin/auth/sessions");
    },
    revokeSession(id: string) {
      return apiFetch<{ message: string }>(
        `/admin/auth/sessions/${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
    },
    logout() {
      return apiFetch<{ message: string }>("/admin/auth/logout", {
        method: "POST",
      });
    },
  },
  overview() {
    return apiFetch<AdminOverviewResponse>("/admin/overview");
  },
  users: {
    list(params?: {
      q?: string;
      status?: string;
      role?: string;
      verified?: string;
      page?: number;
    }) {
      const qs = new URLSearchParams();
      if (params?.q) qs.set("q", params.q);
      if (params?.status && params.status !== "all") qs.set("status", params.status);
      if (params?.role && params.role !== "all") qs.set("role", params.role);
      if (params?.verified && params.verified !== "all") qs.set("verified", params.verified);
      if (params?.page) qs.set("page", String(params.page));
      const suffix = qs.toString();
      return apiFetch<{
        data: AdminUserListItem[];
        meta: { currentPage: number; lastPage: number; total: number };
      }>(`/admin/users${suffix ? `?${suffix}` : ""}`);
    },
    show(id: number) {
      return apiFetch<AdminUserDetailResponse>(`/admin/users/${id}`);
    },
    updateStatus(id: number, input: { status: string; reason?: string }) {
      return apiFetch<{ user: { id: number; status: string } }>(
        `/admin/users/${id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify(input),
        }
      );
    },
    adjustProgression(
      id: number,
      input: { xpDelta: number; streakDays?: number; reason: string }
    ) {
      return apiFetch<{ user: { id: number; xp: number; level: number } }>(
        `/admin/users/${id}/progression`,
        {
          method: "PATCH",
          body: JSON.stringify(input),
        }
      );
    },
  },
  activities(params?: {
    q?: string;
    category?: string;
    status?: string;
    page?: number;
  }) {
    const qs = new URLSearchParams();
    if (params?.q) qs.set("q", params.q);
    if (params?.category && params.category !== "all") qs.set("category", params.category);
    if (params?.status && params.status !== "all") qs.set("status", params.status);
    if (params?.page) qs.set("page", String(params.page));
    const suffix = qs.toString();
    return apiFetch<{
      data: AdminActivityLogItem[];
      meta: { currentPage: number; lastPage: number; total: number };
    }>(`/admin/activities${suffix ? `?${suffix}` : ""}`);
  },
  auditLogs(params?: { q?: string; severity?: string; page?: number }) {
    const qs = new URLSearchParams();
    if (params?.q) qs.set("q", params.q);
    if (params?.severity && params.severity !== "all") qs.set("severity", params.severity);
    if (params?.page) qs.set("page", String(params.page));
    const suffix = qs.toString();
    return apiFetch<{
      data: AdminAuditLogItem[];
      meta: { currentPage: number; lastPage: number; total: number };
    }>(`/admin/audit-logs${suffix ? `?${suffix}` : ""}`);
  },
  games: {
    list() {
      return apiFetch<{ games: AdminGameItem[] }>("/admin/games");
    },
    update(
      id: number,
      input: Partial<{
        title: string;
        subtitle: string;
        difficulty: string;
        mode: string;
        xpReward: number;
        durationLabel: string;
        description: string;
      }>
    ) {
      return apiFetch<{ game: OxyainGame }>(`/admin/games/${id}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      });
    },
    questions(gameId: number) {
      return apiFetch<{ questions: AdminQuestionItem[] }>(
        `/admin/games/${gameId}/questions`
      );
    },
    createQuestion(
      gameId: number,
      input: {
        prompt: string;
        options: string[];
        correctIndex: number;
        explanation: string;
        difficulty?: string;
      }
    ) {
      return apiFetch<{ question: AdminQuestionItem }>(
        `/admin/games/${gameId}/questions`,
        {
          method: "POST",
          body: JSON.stringify(input),
        }
      );
    },
    deleteQuestion(questionId: number) {
      return apiFetch<{ message: string }>(`/admin/questions/${questionId}`, {
        method: "DELETE",
      });
    },
  },
  challenges: {
    list() {
      return apiFetch<{ challenges: AdminChallengeItem[] }>("/admin/challenges");
    },
    update(
      id: number,
      input: Partial<{
        title: string;
        description: string;
        xpReward: number;
        target: number;
        isActive: boolean;
      }>
    ) {
      return apiFetch<{ challenge: AdminChallengeItem }>(
        `/admin/challenges/${id}`,
        {
          method: "PATCH",
          body: JSON.stringify(input),
        }
      );
    },
  },
  settings: {
    get() {
      return apiFetch<{
        settings: Record<string, boolean | number | string>;
        items: {
          key: string;
          value: boolean | number | string;
          group: string;
          description: string | null;
          updatedAt: string | null;
        }[];
      }>("/admin/settings");
    },
    update(input: Record<string, boolean | number>) {
      return apiFetch<{ settings: Record<string, boolean | number | string> }>(
        "/admin/settings",
        {
          method: "PATCH",
          body: JSON.stringify(input),
        }
      );
    },
  },
};
