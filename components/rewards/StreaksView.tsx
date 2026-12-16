"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { progressApi, type ApiStreakDay } from "@/lib/api";
import { useOxyain } from "@/components/providers/OxyainProvider";
import {
  SFCheckSealIcon,
  SFFlameIcon,
  SFPlayIcon,
  SFShieldCheckIcon,
} from "@/components/icons/SFSymbols";

const STREAK_DAYS = Array.from({ length: 28 }).map((_, idx) => ({
  day: idx + 1,
  completed: false,
  xp: 0,
}));

export function StreaksView() {
  const {
    user,
    bestStreakDays,
    streakFreezeEnabled,
    setStreakFreezeEnabled,
    offlineSimulated,
  } = useOxyain();
  const [days, setDays] = useState<ApiStreakDay[]>(() =>
    STREAK_DAYS.map((d) => ({
      day: d.day,
      date: "",
      completed: d.completed,
      xp: d.xp,
    }))
  );
  const [selectedDay, setSelectedDay] = useState(28);

  useEffect(() => {
    if (!user.isSignedIn || offlineSimulated) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await progressApi.getStreaks();
        if (!cancelled && res.days.length > 0) {
          setDays(res.days);
        }
      } catch {
        // Keep local 28-day preview
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [offlineSimulated, user.isSignedIn]);

  const activeDay =
    days.find((d) => d.day === selectedDay) ?? days[days.length - 1];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] sm:text-[34px] font-bold tracking-tight text-[var(--ios-label)] leading-tight">
          Daily Streaks
        </h1>
        <p className="mt-1 text-[14px] sm:text-[16px] text-[var(--ios-label-secondary)]">
          Play one round a day to keep your momentum unbroken.
        </p>
      </div>

      {/* Hero Streak Card */}
      <section className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 shrink-0 rounded-2xl bg-[var(--ios-accent-tint)] text-[var(--ios-accent)] flex items-center justify-center">
            <SFFlameIcon className="w-8 h-8" />
          </div>
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
              Current Streak
            </p>
            <p className="text-[30px] sm:text-[36px] font-bold tracking-tight text-[var(--ios-label)] leading-none mt-1">
              {user.streakDays} Days
            </p>
            <p className="text-[13px] text-[var(--ios-label-secondary)] mt-1">
              Best record: {bestStreakDays} days
            </p>
          </div>
        </div>

        <Link
          href="/games/number-rush"
          className="ios-touch w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold text-[14px] px-6 py-3"
        >
          <SFPlayIcon className="w-4 h-4" />
          <span>Complete Today</span>
        </Link>
      </section>

      {/* 28-Day Activity Matrix */}
      <section className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[18px] font-bold text-[var(--ios-label)]">
            28-Day Rhythm
          </h2>
          <span className="text-[12px] font-semibold text-[var(--ios-accent)]">
            Day {activeDay.day}:{" "}
            {activeDay.completed ? `${activeDay.xp} XP earned` : "Rest day"}
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2">
          {days.map((item) => {
            const isSelected = item.day === selectedDay;
            return (
              <button
                key={item.day}
                type="button"
                onClick={() => setSelectedDay(item.day)}
                aria-label={`Day ${item.day}: ${
                  item.completed ? `${item.xp} XP` : "Rest day"
                }`}
                className={`min-h-[44px] rounded-xl text-[12px] font-bold transition-all cursor-pointer border ${
                  item.completed
                    ? "bg-[var(--ios-accent)] text-white border-transparent"
                    : "bg-[var(--ios-elevated-secondary)] text-[var(--ios-label-tertiary)] border-[var(--ios-glass-border)]"
                } ${isSelected ? "ring-2 ring-white/80 scale-[1.03]" : ""}`}
              >
                {item.day}
              </button>
            );
          })}
        </div>
      </section>

      {/* Streak Shield + Milestones */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[var(--ios-label)]">
              <SFShieldCheckIcon className="w-4 h-4 text-[var(--ios-green)]" />
              <span>Streak Freeze Shield</span>
            </div>
            <p className="text-[13px] text-[var(--ios-label-secondary)]">
              Protects your streak if you miss one day.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={streakFreezeEnabled}
            onClick={() => setStreakFreezeEnabled(!streakFreezeEnabled)}
            className={`min-h-[34px] w-14 shrink-0 rounded-full p-1 transition-colors cursor-pointer flex items-center ${
              streakFreezeEnabled
                ? "bg-[var(--ios-green)] justify-end"
                : "bg-black/30 justify-start"
            }`}
          >
            <span className="h-6 w-6 rounded-full bg-white shadow" />
          </button>
        </section>

        <section className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 space-y-3">
          <h2 className="text-[16px] font-bold text-[var(--ios-label)]">
            Milestones
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {[
              { days: "7d", reward: "+250 XP", unlocked: true },
              { days: "14d", reward: "+600 XP", unlocked: user.streakDays >= 14 },
              { days: "30d", reward: "Seal", unlocked: false },
            ].map((m) => (
              <div
                key={m.days}
                className="rounded-2xl bg-[var(--ios-elevated-secondary)]/70 p-3 text-center space-y-1"
              >
                <p className="text-[15px] font-bold text-[var(--ios-label)]">
                  {m.days}
                </p>
                <p className="text-[11px] font-semibold text-[var(--ios-label-secondary)]">
                  {m.reward}
                </p>
                {m.unlocked && (
                  <SFCheckSealIcon className="w-4 h-4 mx-auto text-[var(--ios-green)]" />
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
