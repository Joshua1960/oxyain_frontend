"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { progressApi, type ApiStreakDay } from "@/lib/api";
import { useOxyain } from "@/components/providers/OxyainProvider";
import {
  SFPlayIcon,
  SFShieldCheckIcon,
} from "@/components/icons/SFSymbols";

const WEEK_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

function PinkFlameBadge({ className = "w-14 h-14" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" className={className}>
      <defs>
        <linearGradient id="oxyainFlameGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FF7A90" />
          <stop offset="55%" stopColor="#FF375F" />
          <stop offset="100%" stopColor="#D61F4D" />
        </linearGradient>
      </defs>
      <path
        d="M34 6 C36 16, 48 22, 48 36 C48 48, 39 56, 28 56 C18 56, 12 49, 12 39 C12 31, 17 24, 21 20 C21 26, 24 29, 26 29 C24 20, 29 12, 34 6 Z"
        fill="url(#oxyainFlameGrad)"
      />
      <path
        d="M31 32 C34 38, 39 40, 39 47 C39 52, 35 55, 29 55 C24 55, 21 51, 21 47 C21 42, 25 38, 31 32 Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

function ControllerBadge({ className = "w-12 h-12" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" className={`${className} -rotate-12`}>
      <rect x="8" y="18" width="48" height="28" rx="14" fill="#6BB8DC" />
      <path d="M10 35 L7 48 C6 52, 12 54, 15 50 L22 41 Z" fill="#5AA8CC" />
      <path d="M54 35 L57 48 C58 52, 52 54, 49 50 L42 41 Z" fill="#5AA8CC" />
      <rect x="19" y="29" width="10" height="3.5" rx="1.5" fill="#F8FAFC" />
      <rect x="22.25" y="25.75" width="3.5" height="10" rx="1.5" fill="#F8FAFC" />
      <circle cx="42" cy="28" r="2.6" fill="#FDE047" />
      <circle cx="47" cy="32" r="2.6" fill="#4ADE80" />
      <circle cx="38" cy="33" r="2.6" fill="#38BDF8" />
      <circle cx="43" cy="36.5" r="2.6" fill="#FB7185" />
    </svg>
  );
}

export function StreaksView({ embedded = false }: { embedded?: boolean } = {}) {
  const {
    user,
    bestStreakDays,
    streakFreezeEnabled,
    setStreakFreezeEnabled,
    offlineSimulated,
  } = useOxyain();

  const [apiDays, setApiDays] = useState<ApiStreakDay[]>([]);

  useEffect(() => {
    if (!user.isSignedIn || offlineSimulated) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await progressApi.getStreaks();
        if (!cancelled && res.days.length > 0) {
          setApiDays(res.days);
        }
      } catch {
        // Keep local computed week view
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [offlineSimulated, user.isSignedIn]);

  // Map today's weekday (Mon=0..Sun=6)
  const jsDay = new Date().getDay();
  const todayIdx = (jsDay + 6) % 7;

  // Derive 7-day completion status from API if available, otherwise from streakDays
  const weekStates = WEEK_LABELS.map((label, idx) => {
    if (apiDays.length >= 7) {
      const slice = apiDays.slice(-7);
      const item = slice[idx];
      if (item?.completed) return { label, status: "done" as const };
    } else if (idx < todayIdx && todayIdx - idx <= user.streakDays) {
      return { label, status: "done" as const };
    }
    if (idx === todayIdx) return { label, status: "today" as const };
    return { label, status: "upcoming" as const };
  });

  const displayStreak = user.streakDays;
  const displayXp = user.xp;

  return (
    <div
      className={
        embedded
          ? "h-full flex flex-col justify-between gap-3"
          : "max-w-[600px] mx-auto space-y-5 sm:space-y-6 py-2 sm:py-6"
      }
    >
      {!embedded && (
        <div className="px-1">
          <h1 className="font-display text-[1.75rem] sm:text-[2.125rem] font-bold tracking-tight text-[var(--ios-label)] leading-tight">
            Daily Streaks
          </h1>
          <p className="mt-1 text-[0.875rem] text-[var(--ios-label-secondary)]">
            Keep your rhythm alive with one round each day.
          </p>
        </div>
      )}

      {/* Reference-Matched Squircle Streak Card */}
      <section
        aria-label="Current streak summary"
        className={
          embedded
            ? "flex-1 flex flex-col justify-between rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-3.5 py-4 xs:px-5 xs:py-4 sm:px-6 sm:py-4 lg:py-3.5 gap-3"
            : "rounded-[34px] sm:rounded-[40px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-3.5 py-5 xs:px-7 xs:py-7 sm:px-9 sm:py-7 space-y-5 sm:space-y-6"
        }
      >
        {/* Top Row: Flame + Streak count + Controller badge */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <PinkFlameBadge
              className={
                embedded
                  ? "w-10 h-10 sm:w-11 sm:h-11 shrink-0"
                  : "w-12 h-12 sm:w-14 sm:h-14 shrink-0"
              }
            />
            <div className="min-w-0">
              <p className="text-[0.75rem] sm:text-[0.8125rem] font-medium text-[var(--ios-label-secondary)]">
                Streak
              </p>
              <p className="mt-0.5 flex items-baseline gap-2 leading-none">
                <span
                  className={`font-display font-medium tracking-[-0.03em] tabular-nums text-[var(--ios-label)] ${
                    embedded
                      ? "text-[1.75rem] sm:text-[2rem]"
                      : "text-[2.125rem] sm:text-[2.5rem]"
                  }`}
                >
                  {displayStreak}
                </span>
                <span
                  className={`font-normal text-[var(--ios-label-secondary)] ${
                    embedded
                      ? "text-[0.875rem] sm:text-[0.9375rem]"
                      : "text-[0.9375rem] sm:text-[1.0625rem]"
                  }`}
                >
                  {displayStreak === 1 ? "day" : "days"}
                </span>
              </p>
            </div>
          </div>

          <ControllerBadge
            className={
              embedded
                ? "w-9 h-9 sm:w-10 sm:h-10 shrink-0"
                : "w-11 h-11 sm:w-12 sm:h-12 shrink-0"
            }
          />
        </div>

        {/* Hairline Divider */}
        <div className="h-px bg-[var(--ios-separator)]" />

        {/* 7-Day Check Row */}
        <div
          role="list"
          aria-label="Weekly streak progress"
          className="grid grid-cols-7 gap-1 xs:gap-2 sm:gap-3 text-center"
        >
          {weekStates.map((day) => (
            <div
              key={day.label}
              role="listitem"
              className={
                embedded
                  ? "flex flex-col items-center gap-1"
                  : "flex flex-col items-center gap-2"
              }
            >
              {day.status === "done" ? (
                <span
                  aria-label={`${day.label}: completed`}
                  className={`rounded-full bg-[#22D65E] text-[#062B14] inline-flex items-center justify-center ${
                    embedded
                      ? "w-8 h-8 sm:w-9 sm:h-9"
                      : "w-8 h-8 xs:w-10 xs:h-10 sm:w-11 sm:h-11"
                  }`}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={embedded ? "w-4 h-4" : "w-5 h-5"}
                  >
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                </span>
              ) : day.status === "today" ? (
                <span
                  aria-label={`${day.label}: in progress today`}
                  className={`relative inline-flex items-center justify-center ${
                    embedded
                      ? "w-8 h-8 sm:w-9 sm:h-9"
                      : "w-8 h-8 xs:w-10 xs:h-10 sm:w-11 sm:h-11"
                  }`}
                >
                  <svg aria-hidden="true" viewBox="0 0 48 48" className="w-full h-full">
                    <circle
                      cx="24"
                      cy="24"
                      r="20"
                      fill="none"
                      stroke="var(--ios-elevated-secondary)"
                      strokeWidth="3.5"
                    />
                    <circle
                      cx="24"
                      cy="24"
                      r="20"
                      fill="none"
                      stroke="#22D65E"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeDasharray="88 40"
                      transform="rotate(-90 24 24)"
                    />
                  </svg>
                </span>
              ) : (
                <span
                  aria-label={`${day.label}: upcoming`}
                  className={`rounded-full bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] ${
                    embedded
                      ? "w-8 h-8 sm:w-9 sm:h-9"
                      : "w-8 h-8 xs:w-10 xs:h-10 sm:w-11 sm:h-11"
                  }`}
                />
              )}

              <span className="text-[0.6875rem] sm:text-[0.75rem] font-semibold text-[var(--ios-label-secondary)]">
                {day.label}
              </span>
            </div>
          ))}
        </div>

        {/* Bottom Total XP Display */}
        <div
          className={
            embedded
              ? "pt-0.5 flex flex-wrap items-center justify-between gap-2.5"
              : "pt-1.5 flex flex-wrap items-end justify-between gap-3"
          }
        >
          <div>
            <p
              className={
                embedded
                  ? "font-display text-[1.875rem] xs:text-[2rem] sm:text-[2.125rem] font-normal sm:font-medium leading-none tracking-[-0.03em] tabular-nums text-[var(--ios-label)]"
                  : "font-display text-[2.25rem] xs:text-[2.75rem] sm:text-[3.25rem] font-normal sm:font-medium leading-none tracking-[-0.03em] tabular-nums text-[var(--ios-label)]"
              }
            >
              {displayXp.toLocaleString()}{" "}
              <span
                className={
                  embedded
                    ? "text-[1rem] sm:text-[1.125rem] font-normal text-[var(--ios-label-secondary)] tracking-normal"
                    : "text-[1.25rem] sm:text-[1.5rem] font-normal text-[var(--ios-label-secondary)] tracking-normal"
                }
              >
                XP
              </span>
            </p>
            <p
              className={
                embedded
                  ? "mt-1 text-[0.75rem] text-[var(--ios-label-tertiary)]"
                  : "mt-1.5 text-[0.8125rem] text-[var(--ios-label-tertiary)]"
              }
            >
              Best record: {bestStreakDays} {bestStreakDays === 1 ? "day" : "days"}
            </p>
          </div>

          <Link
            href="/games/number-rush"
            className={
              embedded
                ? "oxyain-btn-play ios-touch w-full xs:w-auto text-[0.875rem] px-5 min-h-[44px]"
                : "oxyain-btn-play ios-touch w-full xs:w-auto text-[0.9375rem] px-6 min-h-[46px]"
            }
          >
            <SFPlayIcon className="w-4 h-4" />
            <span>Play Today</span>
          </Link>
        </div>
      </section>

      {/* Compact Streak Freeze Card */}
      <section
        className={
          embedded
            ? "rounded-[20px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-4 py-2.5 flex items-center justify-between gap-3"
            : "rounded-[22px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-5 py-4 flex items-center justify-between gap-4"
        }
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={
              embedded
                ? "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--ios-accent-tint)] text-[var(--ios-accent)]"
                : "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--ios-accent-tint)] text-[var(--ios-accent)]"
            }
          >
            <SFShieldCheckIcon className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[0.9375rem] font-bold text-[var(--ios-label)] truncate">
              Streak Freeze
            </h2>
            <p className="text-[0.8125rem] text-[var(--ios-label-secondary)] truncate">
              Protects your streak if you miss a day.
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={streakFreezeEnabled}
          aria-label="Toggle Streak Freeze"
          onClick={() => setStreakFreezeEnabled(!streakFreezeEnabled)}
          className={`relative shrink-0 h-8 w-14 rounded-full p-1 transition-colors cursor-pointer ${
            streakFreezeEnabled
              ? "bg-[#22D65E]"
              : "bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)]"
          }`}
        >
          <span
            className={`block h-6 w-6 rounded-full bg-white transition-transform duration-200 ios-spring ${
              streakFreezeEnabled ? "translate-x-6" : "translate-x-0"
            }`}
          />
        </button>
      </section>
    </div>
  );
}
