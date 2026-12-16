"use client";

import React, { useEffect, useState } from "react";
import { progressApi } from "@/lib/api";
import { useOxyain } from "@/components/providers/OxyainProvider";
import {
  SFClockIcon,
  SFPlayIcon,
  SFShieldCheckIcon,
} from "@/components/icons/SFSymbols";

export function WellbeingView() {
  const {
    user,
    theme,
    toggleTheme,
    highContrast,
    toggleHighContrast,
    dailyStudyLimitMins,
    setDailyStudyLimitMins,
    addXp,
    offlineSimulated,
    setOfflineSimulated,
  } = useOxyain();

  const [secondsRemaining, setSecondsRemaining] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          if (user.isSignedIn && !offlineSimulated) {
            void progressApi
              .logFocusSession(25)
              .then((res) => {
                addXp(res.session.xpEarned);
              })
              .catch(() => {});
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [addXp, offlineSimulated, timerRunning, user.isSignedIn]);

  const mins = Math.floor(secondsRemaining / 60);
  const secs = secondsRemaining % 60;
  const formattedClock = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] sm:text-[34px] font-bold tracking-tight text-[var(--ios-label)] leading-tight">
          Healthy Play
        </h1>
        <p className="mt-1 text-[14px] sm:text-[16px] text-[var(--ios-label-secondary)]">
          Balanced focus sessions, study limits, and visual comfort controls.
        </p>
      </div>

      {/* Live Focus Session Timer */}
      <section className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-5">
        <div className="space-y-1 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-[var(--ios-accent)]">
            <SFClockIcon className="w-4 h-4" />
            <span>Focus Sprint Timer</span>
          </div>
          <p className="font-mono text-[30px] xxs:text-[34px] xs:text-[38px] sm:text-[46px] font-extrabold tracking-tight text-[var(--ios-label)] leading-none pt-1">
            {formattedClock}
          </p>
          <p className="text-[13px] text-[var(--ios-label-secondary)]">
            25-minute deep focus block with automatic break reminder.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => setTimerRunning((r) => !r)}
            className="ios-touch inline-flex items-center justify-center gap-2 rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold text-[14px] px-6 py-2.5 cursor-pointer"
          >
            <SFPlayIcon className="w-4 h-4" />
            <span>{timerRunning ? "Pause" : "Start"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTimerRunning(false);
              setSecondsRemaining(25 * 60);
            }}
            className="ios-touch inline-flex items-center justify-center rounded-full bg-[var(--ios-elevated-secondary)] text-[var(--ios-label)] font-semibold text-[14px] px-5 py-2.5 cursor-pointer"
          >
            Reset
          </button>
        </div>
      </section>

      {/* Daily Budget */}
      <section className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-[16px] font-bold text-[var(--ios-label)]">
            <SFShieldCheckIcon className="w-5 h-5 text-[var(--ios-green)]" />
            Daily Study Budget
          </span>
          <span className="text-[13px] font-semibold text-[var(--ios-accent)]">
            {dailyStudyLimitMins} min / day
          </span>
        </div>

        <div className="grid grid-cols-2 xxs:grid-cols-4 gap-1.5 xs:gap-2">
          {[15, 30, 45, 60].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setDailyStudyLimitMins(m)}
              className={`min-h-[42px] rounded-xl text-[13px] font-semibold cursor-pointer transition-colors ${
                dailyStudyLimitMins === m
                  ? "bg-[var(--ios-accent)] text-white"
                  : "bg-[var(--ios-elevated-secondary)] text-[var(--ios-label-secondary)]"
              }`}
            >
              {m}m
            </button>
          ))}
        </div>
      </section>

      {/* Display & Accessibility Toggles */}
      <section className="divide-y divide-[var(--ios-separator)] rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] overflow-hidden">
        <div className="px-5 py-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[15px] font-semibold text-[var(--ios-label)]">
              Appearance
            </p>
            <p className="text-[12px] text-[var(--ios-label-secondary)]">
              {theme === "dark" ? "Apple Dark" : "Apple Light"}
            </p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="ios-touch rounded-full bg-[var(--ios-elevated-secondary)] px-4 py-1.5 text-[13px] font-semibold text-[var(--ios-label)] cursor-pointer"
          >
            Switch
          </button>
        </div>

        <div className="px-5 py-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[15px] font-semibold text-[var(--ios-label)]">
              Increase Contrast
            </p>
            <p className="text-[12px] text-[var(--ios-label-secondary)]">
              Strengthen edges and typography contrast
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={highContrast}
            onClick={toggleHighContrast}
            className={`min-h-[34px] w-14 rounded-full p-1 transition-colors cursor-pointer flex items-center ${
              highContrast
                ? "bg-[var(--ios-green)] justify-end"
                : "bg-black/30 justify-start"
            }`}
          >
            <span className="h-6 w-6 rounded-full bg-white shadow" />
          </button>
        </div>

        <div className="px-5 py-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[15px] font-semibold text-[var(--ios-label)]">
              Offline Preview
            </p>
            <p className="text-[12px] text-[var(--ios-label-secondary)]">
              Test offline recovery banner across pages
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={offlineSimulated}
            onClick={() => setOfflineSimulated(!offlineSimulated)}
            className={`min-h-[34px] w-14 rounded-full p-1 transition-colors cursor-pointer flex items-center ${
              offlineSimulated
                ? "bg-[var(--ios-accent)] justify-end"
                : "bg-black/30 justify-start"
            }`}
          >
            <span className="h-6 w-6 rounded-full bg-white shadow" />
          </button>
        </div>
      </section>
    </div>
  );
}
