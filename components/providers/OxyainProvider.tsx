"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  authApi,
  catalogApi,
  challengesApi,
  profileApi,
  type AuthSnapshotResponse,
} from "@/lib/api";
import { sanitizeGameSessionInput } from "@/lib/validation";
import {
  enqueueOfflineSession,
  flushOfflineSessions,
  getOfflineSessionQueue,
} from "@/lib/pwa/offline-queue";

export type ThemeMode = "dark" | "light";

export interface UserProfile {
  name: string;
  email: string;
  handle: string;
  role: string;
  level: number;
  xp: number;
  streakDays: number;
  iqScore: number;
  isSignedIn: boolean;
  emailVerified: boolean;
}

export interface RecordGameSessionInput {
  slug: string;
  score: number;
  bestStreak?: number;
  xpEarned: number;
  mode?: "game3d" | "race3d" | "drill";
  accuracy?: number;
}

interface OxyainContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  user: UserProfile;
  bestStreakDays: number;
  league: string;
  authHydrated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  signOutDemo: () => Promise<void>;
  resendVerificationEmail: () => Promise<string>;
  verifyEmailCode: (code: string) => Promise<void>;
  verifyEmailLink: (params: {
    id: string;
    hash: string;
    expires: string;
    signature: string;
  }) => Promise<void>;
  addXp: (amount: number) => void;
  recordGameSession: (input: RecordGameSessionInput) => Promise<void>;
  claimedChallenges: string[];
  claimChallenge: (id: string, xpReward: number) => void;
  completedGames: string[];
  markGameCompleted: (slug: string) => void;
  highContrast: boolean;
  toggleHighContrast: () => void;
  streakFreezeEnabled: boolean;
  setStreakFreezeEnabled: (enabled: boolean) => void;
  dailyStudyLimitMins: number;
  setDailyStudyLimitMins: (mins: number) => void;
  offlineSimulated: boolean;
  setOfflineSimulated: (offline: boolean) => void;
  isOffline: boolean;
  pendingSyncCount: number;
}

const DEFAULT_GUEST: UserProfile = {
  name: "Guest",
  email: "",
  handle: "@guest",
  role: "user",
  level: 1,
  xp: 0,
  streakDays: 0,
  iqScore: 100,
  isSignedIn: false,
  emailVerified: false,
};

const OxyainContext = createContext<OxyainContextValue | null>(null);

export function OxyainProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("dark");
  const [user, setUser] = useState<UserProfile>(DEFAULT_GUEST);
  const [bestStreakDays, setBestStreakDays] = useState<number>(0);
  const [league, setLeague] = useState<string>("Emerald");
  const [authHydrated, setAuthHydrated] = useState<boolean>(false);
  const [claimedChallenges, setClaimedChallenges] = useState<string[]>([]);
  const [completedGames, setCompletedGames] = useState<string[]>([]);
  const [highContrast, setHighContrast] = useState(false);
  const [streakFreezeEnabled, setStreakFreezeEnabledState] = useState(true);
  const [dailyStudyLimitMins, setDailyStudyLimitMinsState] = useState(30);
  const [offlineSimulated, setOfflineSimulated] = useState(false);
  const [browserOffline, setBrowserOffline] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncNetworkState = () => {
      setBrowserOffline(!navigator.onLine);
      setPendingSyncCount(getOfflineSessionQueue().length);
    };
    syncNetworkState();
    window.addEventListener("online", syncNetworkState);
    window.addEventListener("offline", syncNetworkState);
    return () => {
      window.removeEventListener("online", syncNetworkState);
      window.removeEventListener("offline", syncNetworkState);
    };
  }, []);

  const applySnapshot = useCallback((snapshot: AuthSnapshotResponse) => {
    const u = snapshot.user;
    setUser({
      name: u.name,
      email: u.email,
      handle: u.handle,
      role: u.role ?? "user",
      level: u.level,
      xp: u.xp,
      streakDays: u.streakDays,
      iqScore: u.iqScore,
      isSignedIn: true,
      emailVerified: Boolean(u.emailVerified),
    });
    setBestStreakDays(u.bestStreakDays);
    setLeague(u.league);
    setClaimedChallenges(snapshot.claimedChallenges ?? []);
    setCompletedGames(snapshot.completedGames ?? []);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("oxyain_has_session", "1");
      } catch {
        // ignore storage errors
      }
    }

    if (u.preferences) {
      setThemeState(u.preferences.theme);
      if (typeof document !== "undefined") {
        document.documentElement.setAttribute("data-theme", u.preferences.theme);
      }
      setHighContrast(u.preferences.highContrast);
      setStreakFreezeEnabledState(u.preferences.streakFreezeEnabled);
      setDailyStudyLimitMinsState(u.preferences.dailyStudyLimitMins);
    }
  }, []);

  const syncPreferences = useCallback(
    (
      patch: Partial<{
        theme: ThemeMode;
        highContrast: boolean;
        streakFreezeEnabled: boolean;
        dailyStudyLimitMins: number;
      }>
    ) => {
      if (offlineSimulated || !user.isSignedIn) return;
      void profileApi.updatePreferences(patch).catch(() => {});
    },
    [offlineSimulated, user.isSignedIn]
  );

  const setTheme = useCallback(
    (next: ThemeMode) => {
      setThemeState(next);
      if (typeof document !== "undefined") {
        document.documentElement.setAttribute("data-theme", next);
      }
      syncPreferences({ theme: next });
    },
    [syncPreferences]
  );

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: ThemeMode = prev === "dark" ? "light" : "dark";
      if (typeof document !== "undefined") {
        document.documentElement.setAttribute("data-theme", next);
      }
      syncPreferences({ theme: next });
      return next;
    });
  }, [syncPreferences]);

  const toggleHighContrast = useCallback(() => {
    setHighContrast((prev) => {
      const next = !prev;
      syncPreferences({ highContrast: next });
      return next;
    });
  }, [syncPreferences]);

  const setStreakFreezeEnabled = useCallback(
    (enabled: boolean) => {
      setStreakFreezeEnabledState(enabled);
      syncPreferences({ streakFreezeEnabled: enabled });
    },
    [syncPreferences]
  );

  const setDailyStudyLimitMins = useCallback(
    (mins: number) => {
      setDailyStudyLimitMinsState(mins);
      syncPreferences({ dailyStudyLimitMins: mins });
    },
    [syncPreferences]
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const snapshot = await authApi.login({ email, password });
      applySnapshot(snapshot);
    },
    [applySnapshot]
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const snapshot = await authApi.register({ name, email, password });
      applySnapshot(snapshot);
    },
    [applySnapshot]
  );

  const signOutDemo = useCallback(async () => {
    const wasSignedIn = user.isSignedIn;
    setUser(DEFAULT_GUEST);
    setBestStreakDays(0);
    setLeague("Emerald");
    setClaimedChallenges([]);
    setCompletedGames([]);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem("oxyain_has_session");
      } catch {
        // ignore storage errors
      }
    }

    if (wasSignedIn && !offlineSimulated) {
      try {
        await authApi.logout();
      } catch {
        // Ignore network errors on sign out
      }
    }
  }, [offlineSimulated, user.isSignedIn]);

  const resendVerificationEmail = useCallback(async (): Promise<string> => {
    const res = await authApi.resendVerification();
    if (res.alreadyVerified) {
      setUser((prev) => ({ ...prev, emailVerified: true }));
    }
    return res.message;
  }, []);

  const verifyEmailCode = useCallback(
    async (code: string) => {
      const snapshot = await authApi.verifyEmailCode(code);
      applySnapshot(snapshot);
    },
    [applySnapshot]
  );

  const verifyEmailLink = useCallback(
    async (params: {
      id: string;
      hash: string;
      expires: string;
      signature: string;
    }) => {
      const snapshot = await authApi.verifyEmailLink(params);
      applySnapshot(snapshot);
    },
    [applySnapshot]
  );

  const addXp = useCallback((amount: number) => {
    setUser((prev) => {
      const nextXp = prev.xp + amount;
      return {
        ...prev,
        xp: nextXp,
        level: Math.max(1, Math.floor(nextXp / 350) + 1),
        iqScore: Math.min(165, prev.iqScore + (amount >= 100 ? 1 : 0)),
      };
    });
  }, []);

  const markGameCompleted = useCallback((slug: string) => {
    setCompletedGames((prev) => (prev.includes(slug) ? prev : [...prev, slug]));
  }, []);

  const recordGameSession = useCallback(
    async (input: RecordGameSessionInput) => {
      const sanitized = sanitizeGameSessionInput(input);
      if (!sanitized) return;

      addXp(sanitized.xpEarned);
      markGameCompleted(sanitized.slug);

      if (!user.isSignedIn) return;

      if (offlineSimulated || (typeof navigator !== "undefined" && !navigator.onLine)) {
        enqueueOfflineSession(sanitized);
        setPendingSyncCount(getOfflineSessionQueue().length);
        return;
      }

      try {
        const snapshot = await catalogApi.recordSession(sanitized.slug, {
          mode: sanitized.mode,
          score: sanitized.score,
          bestStreak: sanitized.bestStreak,
          accuracy: sanitized.accuracy,
          xpEarned: sanitized.xpEarned,
        });
        applySnapshot(snapshot);
      } catch {
        enqueueOfflineSession(sanitized);
        setPendingSyncCount(getOfflineSessionQueue().length);
      }
    },
    [addXp, applySnapshot, markGameCompleted, offlineSimulated, user.isSignedIn]
  );

  const claimChallenge = useCallback(
    (id: string, xpReward: number) => {
      setClaimedChallenges((prev) => {
        if (prev.includes(id)) return prev;
        addXp(xpReward);
        return [...prev, id];
      });

      if (!offlineSimulated && user.isSignedIn) {
        void challengesApi
          .claimChallenge(id)
          .then((snapshot) => {
            applySnapshot(snapshot);
          })
          .catch(() => {});
      }
    },
    [addXp, applySnapshot, offlineSimulated, user.isSignedIn]
  );

  // Hydrate authenticated scholar only when a session hint or private route is present
  useEffect(() => {
    let cancelled = false;

    const shouldProbeSession = (() => {
      if (typeof window === "undefined") return false;
      const p = window.location.pathname;
      if (
        p.startsWith("/profile") ||
        p.startsWith("/verify-email")
      ) {
        return true;
      }
      try {
        if (window.localStorage.getItem("oxyain_has_session") === "1") {
          return true;
        }
      } catch {
        // ignore storage errors
      }
      return (
        document.cookie.includes("XSRF-TOKEN=") ||
        document.cookie.includes("oxyain_session=")
      );
    })();

    if (!shouldProbeSession) {
      queueMicrotask(() => {
        if (!cancelled) setAuthHydrated(true);
      });
      return () => {
        cancelled = true;
      };
    }

    const hydrate = async () => {
      try {
        const snapshot = await authApi.me();
        if (!cancelled) {
          applySnapshot(snapshot);
        }
      } catch {
        // Guest session or backend offline — clear stale session hint
        try {
          window.localStorage.removeItem("oxyain_has_session");
        } catch {
          // ignore storage errors
        }
      } finally {
        if (!cancelled) {
          setAuthHydrated(true);
        }
      }
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [applySnapshot]);

  // Flush queued offline game sessions once signed in & back online
  useEffect(() => {
    if (!user.isSignedIn || offlineSimulated || typeof window === "undefined") {
      return;
    }

    const syncQueued = () => {
      void flushOfflineSessions(async (session) => {
        const snapshot = await catalogApi.recordSession(session.slug, {
          mode: session.mode,
          score: session.score,
          bestStreak: session.bestStreak,
          accuracy: session.accuracy,
          xpEarned: session.xpEarned,
        });
        applySnapshot(snapshot);
      }).finally(() => {
        setPendingSyncCount(getOfflineSessionQueue().length);
      });
    };

    syncQueued();
    window.addEventListener("online", syncQueued);
    return () => {
      window.removeEventListener("online", syncQueued);
    };
  }, [applySnapshot, offlineSimulated, user.isSignedIn]);

  const contextValue = useMemo<OxyainContextValue>(
    () => ({
      theme,
      toggleTheme,
      setTheme,
      user,
      bestStreakDays,
      league,
      authHydrated,
      login,
      register,
      signOutDemo,
      resendVerificationEmail,
      verifyEmailCode,
      verifyEmailLink,
      addXp,
      recordGameSession,
      claimedChallenges,
      claimChallenge,
      completedGames,
      markGameCompleted,
      highContrast,
      toggleHighContrast,
      streakFreezeEnabled,
      setStreakFreezeEnabled,
      dailyStudyLimitMins,
      setDailyStudyLimitMins,
      offlineSimulated,
      setOfflineSimulated,
      isOffline: offlineSimulated || browserOffline,
      pendingSyncCount,
    }),
    [
      theme,
      toggleTheme,
      setTheme,
      user,
      bestStreakDays,
      league,
      authHydrated,
      login,
      register,
      signOutDemo,
      resendVerificationEmail,
      verifyEmailCode,
      verifyEmailLink,
      addXp,
      recordGameSession,
      claimedChallenges,
      claimChallenge,
      completedGames,
      markGameCompleted,
      highContrast,
      toggleHighContrast,
      streakFreezeEnabled,
      setStreakFreezeEnabled,
      dailyStudyLimitMins,
      setDailyStudyLimitMins,
      offlineSimulated,
      browserOffline,
      pendingSyncCount,
    ]
  );

  return (
    <OxyainContext.Provider value={contextValue}>
      <div className={highContrast ? "contrast-125 contents" : "contents"}>
        {children}
      </div>
    </OxyainContext.Provider>
  );
}

export function useOxyain() {
  const ctx = useContext(OxyainContext);
  if (!ctx) {
    throw new Error("useOxyain must be used within OxyainProvider");
  }
  return ctx;
}
