"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  DAILY_CHALLENGES,
  type DailyChallenge,
  type LeaderboardScholar,
} from "@/lib/oxyain-data";
import { challengesApi, isBackendReachable } from "@/lib/api";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { OledLeaderboardCard } from "@/components/leaderboard/OledLeaderboardCard";
import {
  SFBoltIcon,
  SFCheckSealIcon,
  SFFlameIcon,
  SFSparklesIcon,
} from "@/components/icons/SFSymbols";

const LEAGUES = ["All", "Obsidian", "Sapphire", "Emerald"] as const;

export function ChallengesView() {
  const { user, claimedChallenges, claimChallenge, offlineSimulated } =
    useOxyain();
  const [league, setLeague] = useState<(typeof LEAGUES)[number]>("All");
  const [challenges, setChallenges] = useState<DailyChallenge[]>(DAILY_CHALLENGES);
  const [scholars, setScholars] = useState<LeaderboardScholar[]>([]);

  useEffect(() => {
    if (offlineSimulated || !isBackendReachable()) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await challengesApi.getChallenges();
        if (!cancelled && res.challenges.length > 0) {
          setChallenges(res.challenges);
        }
      } catch {
        // Fallback to local challenges
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [offlineSimulated, user.isSignedIn]);

  useEffect(() => {
    if (offlineSimulated || !isBackendReachable()) return;
    let cancelled = false;
    const loadBoard = async () => {
      try {
        const res = await challengesApi.getLeaderboard(league);
        if (!cancelled) {
          setScholars(res.scholars);
        }
      } catch {
        // Fallback to local leaderboard
      }
    };
    void loadBoard();
    return () => {
      cancelled = true;
    };
  }, [league, offlineSimulated]);

  const visibleScholars = scholars.filter(
    (s) => league === "All" || s.league === league
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[22px] sm:text-[34px] font-medium tracking-[-0.03em] text-[var(--ios-label)] leading-tight">
          Challenges
        </h1>
        <p className="mt-1 text-[14px] sm:text-[16px] text-[var(--ios-label-secondary)]">
          Keep your streak going and climb the leaderboard.
        </p>
      </div>

      {/* Stat Summary */}
      <section
        aria-label="Progress Summary"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3"
      >
        <div className="rounded-[22px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--ios-label-tertiary)]">
            Brain XP
          </p>
          <p className="mt-1 text-[24px] sm:text-[28px] font-normal sm:font-medium tracking-[-0.03em] tabular-nums text-[var(--ios-label)]">
            {user.xp.toLocaleString()}
          </p>
          <p className="mt-1 text-[12px] text-[var(--ios-accent)] font-medium">
            Level {user.level}
          </p>
        </div>

        <div className="rounded-[22px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--ios-label-tertiary)]">
            Streak
          </p>
          <p className="mt-1 text-[24px] sm:text-[28px] font-normal sm:font-medium tracking-[-0.03em] tabular-nums text-[var(--ios-label)] flex items-center gap-1.5">
            <SFFlameIcon className="w-6 h-6 text-[var(--ios-accent)]" />
            {user.streakDays}d
          </p>
          <p className="mt-1 text-[12px] text-[var(--ios-label-secondary)]">
            Daily active
          </p>
        </div>

        <div className="rounded-[22px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--ios-label-tertiary)]">
            Cognitive Index
          </p>
          <p className="mt-1 text-[24px] sm:text-[28px] font-normal sm:font-medium tracking-[-0.03em] tabular-nums text-[var(--ios-label)]">
            {user.iqScore}
          </p>
          <p className="mt-1 text-[12px] text-[var(--ios-label-secondary)]">
            Top 8%
          </p>
        </div>

        <div className="rounded-[22px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--ios-label-tertiary)]">
            Quests Done
          </p>
          <p className="mt-1 text-[24px] sm:text-[28px] font-normal sm:font-medium tracking-[-0.03em] tabular-nums text-[var(--ios-label)]">
            {claimedChallenges.length}/{challenges.length}
          </p>
          <p className="mt-1 text-[12px] text-[var(--ios-green)] font-medium">
            Daily reset
          </p>
        </div>
      </section>

      {/* Active Quests */}
      <section id="quests" aria-label="Daily Quests" className="space-y-3">
        <div className="flex items-center gap-2">
          <SFBoltIcon className="w-5 h-5 text-[var(--ios-accent)]" />
          <h2 className="text-[19px] font-bold tracking-tight text-[var(--ios-label)]">
            Active Quests
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {challenges.map((quest) => {
            const isClaimed = claimedChallenges.includes(quest.id);
            const pct = Math.min(
              100,
              Math.round((quest.progress / quest.target) * 100)
            );
            return (
              <div
                key={quest.id}
                className="rounded-[22px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4 sm:p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="rounded-full bg-[var(--ios-tag-bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ios-tag-text)]">
                      {quest.category}
                    </span>
                    <span className="text-[12px] font-medium text-[var(--ios-label-tertiary)]">
                      {quest.timeRemaining}
                    </span>
                  </div>
                  <h3 className="text-[17px] font-bold text-[var(--ios-label)]">
                    {quest.title}
                  </h3>
                  <p className="mt-1 text-[13px] sm:text-[14px] text-[var(--ios-label-secondary)]">
                    {quest.description}
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-[12px] font-semibold text-[var(--ios-label-secondary)] mb-1">
                      <span>Progress</span>
                      <span>
                        {quest.progress}/{quest.target}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--ios-elevated-secondary)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--ios-accent)]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/games/${quest.gameSlug}`}
                      className="text-[13px] font-semibold text-[var(--ios-accent)] hover:underline py-2"
                    >
                      Play
                    </Link>

                    {isClaimed ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ios-green)]/15 text-[var(--ios-green)] px-4 py-2 text-[12px] font-bold">
                        <SFCheckSealIcon className="w-4 h-4" />
                        Claimed
                      </span>
                    ) : user.isSignedIn && quest.progress >= quest.target ? (
                      <button
                        type="button"
                        onClick={() => claimChallenge(quest.id, quest.xpReward)}
                        className="ios-touch inline-flex items-center justify-center rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-[var(--ios-accent-ink)] px-4 py-2 text-[13px] font-semibold cursor-pointer"
                      >
                        Claim +{quest.xpReward} XP
                      </button>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-[var(--ios-elevated-secondary)] text-[var(--ios-label-tertiary)] px-3.5 py-2 text-[12px] font-semibold">
                        +{quest.xpReward} XP
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mastery Club */}
      <section
        id="mastery"
        aria-label="Mastery Club"
        className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <SFSparklesIcon className="w-5 h-5 text-[var(--ios-accent)]" />
          <h2 className="text-[19px] font-bold tracking-tight text-[var(--ios-label)]">
            Mastery Club
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              name: "Emerald Scholar",
              req: "1,000+ XP",
              perk: "Weekly cognitive report and profile seal.",
            },
            {
              name: "Sapphire Tactician",
              req: "5,000+ XP",
              perk: "Ranked head-to-head duels across subjects.",
            },
            {
              name: "Obsidian Polymath",
              req: "15,000+ XP",
              perk: "Hall of Scholars listing and deck studio.",
            },
          ].map((tier) => (
            <div
              key={tier.name}
              className="rounded-2xl bg-[var(--ios-elevated-secondary)]/65 border border-[var(--ios-glass-border)] p-4 space-y-1.5"
            >
              <span className="text-[11px] font-semibold text-[var(--ios-accent)]">
                {tier.req}
              </span>
              <h3 className="text-[16px] font-bold text-[var(--ios-label)]">
                {tier.name}
              </h3>
              <p className="text-[12px] text-[var(--ios-label-secondary)] leading-relaxed">
                {tier.perk}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Leaderboard */}
      <section aria-label="Leaderboard">
        <OledLeaderboardCard
          scholars={visibleScholars}
          currentUserName={user.name.split(" ")[0]}
          currentUserXp={user.xp}
          isSignedIn={user.isSignedIn}
          emptySubtitle={`No ranked scholars in ${league} yet. Complete games while signed in to claim the #1 crown.`}
          headerSlot={
            <div
              role="group"
              aria-label="Filter league"
              className="grid grid-cols-2 xs:grid-cols-4 gap-1 rounded-full bg-[var(--ios-elevated-secondary)] p-1 border border-[var(--ios-glass-border)]"
            >
              {LEAGUES.map((lg) => {
                const active = league === lg;
                return (
                  <button
                    key={lg}
                    type="button"
                    onClick={() => setLeague(lg)}
                    className={`min-h-[40px] rounded-full px-3 text-[0.8125rem] font-medium cursor-pointer transition-colors ${
                      active
                        ? "bg-[var(--ios-pill-active-bg)] text-[var(--ios-pill-active-fg)]"
                        : "text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
                    }`}
                  >
                    {lg}
                  </button>
                );
              })}
            </div>
          }
        />
      </section>
    </div>
  );
}
