"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export type ThemeMode = "dark" | "light";

export interface UserProfile {
  name: string;
  handle: string;
  level: number;
  xp: number;
  streakDays: number;
  iqScore: number;
  isSignedIn: boolean;
}

interface OxyainContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  user: UserProfile;
  signInDemo: (name?: string) => void;
  signOutDemo: () => void;
  addXp: (amount: number) => void;
  claimedChallenges: string[];
  claimChallenge: (id: string, xpReward: number) => void;
  completedGames: string[];
  markGameCompleted: (slug: string) => void;
  spotlightOpen: boolean;
  setSpotlightOpen: (open: boolean) => void;
  highContrast: boolean;
  toggleHighContrast: () => void;
  offlineSimulated: boolean;
  setOfflineSimulated: (offline: boolean) => void;
}

const DEFAULT_GUEST: UserProfile = {
  name: "Explorer",
  handle: "@oxyain.learner",
  level: 1,
  xp: 240,
  streakDays: 3,
  iqScore: 118,
  isSignedIn: false,
};

const OxyainContext = createContext<OxyainContextValue | null>(null);

export function OxyainProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("dark");
  const [user, setUser] = useState<UserProfile>(DEFAULT_GUEST);
  const [claimedChallenges, setClaimedChallenges] = useState<string[]>([
    "warmup-focus",
  ]);
  const [completedGames, setCompletedGames] = useState<string[]>([]);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [offlineSimulated, setOfflineSimulated] = useState(false);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", next);
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      if (typeof document !== "undefined") {
        document.documentElement.setAttribute("data-theme", next);
      }
      return next;
    });
  }, []);

  const toggleHighContrast = useCallback(() => {
    setHighContrast((prev) => !prev);
  }, []);

  const signInDemo = useCallback((name = "Alex Rivera") => {
    setUser({
      name,
      handle: `@${name.toLowerCase().replace(/[^a-z0-9]/g, "")}`,
      level: 14,
      xp: 4820,
      streakDays: 12,
      iqScore: 136,
      isSignedIn: true,
    });
  }, []);

  const signOutDemo = useCallback(() => {
    setUser(DEFAULT_GUEST);
  }, []);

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

  const claimChallenge = useCallback(
    (id: string, xpReward: number) => {
      setClaimedChallenges((prev) => {
        if (prev.includes(id)) return prev;
        addXp(xpReward);
        return [...prev, id];
      });
    },
    [addXp]
  );

  const markGameCompleted = useCallback((slug: string) => {
    setCompletedGames((prev) => (prev.includes(slug) ? prev : [...prev, slug]));
  }, []);

  // Global Cmd+K / Ctrl+K Spotlight listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSpotlightOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setSpotlightOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <OxyainContext.Provider
      value={{
        theme,
        toggleTheme,
        setTheme,
        user,
        signInDemo,
        signOutDemo,
        addXp,
        claimedChallenges,
        claimChallenge,
        completedGames,
        markGameCompleted,
        spotlightOpen,
        setSpotlightOpen,
        highContrast,
        toggleHighContrast,
        offlineSimulated,
        setOfflineSimulated,
      }}
    >
      <div
        className={
          highContrast
            ? "contrast-125 contents"
            : "contents"
        }
      >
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
