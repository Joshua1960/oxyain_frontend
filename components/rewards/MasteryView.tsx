"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { progressApi, type ApiMasteryTier } from "@/lib/api";
import { useOxyain } from "@/components/providers/OxyainProvider";
import {
  SFCheckSealIcon,
  SFSparklesIcon,
  SFTrophyIcon,
} from "@/components/icons/SFSymbols";

const MASTERY_TIERS = [
  {
    id: "emerald",
    name: "Emerald Scholar",
    threshold: 1000,
    perks: ["Weekly cognitive summary", "Profile verification seal"],
  },
  {
    id: "sapphire",
    name: "Sapphire Tactician",
    threshold: 5000,
    perks: ["Ranked head-to-head duels", "Subject mastery analytics"],
  },
  {
    id: "obsidian",
    name: "Obsidian Polymath",
    threshold: 15000,
    perks: ["Hall of Scholars recognition", "Custom deck creator studio"],
  },
];

export function MasteryView() {
  const { user, completedGames, offlineSimulated } = useOxyain();
  const [tiers, setTiers] = useState<ApiMasteryTier[]>(() =>
    MASTERY_TIERS.map((t) => ({
      ...t,
      unlocked: user.xp >= t.threshold,
    }))
  );
  const [completedCount, setCompletedCount] = useState<number | null>(null);

  useEffect(() => {
    if (!user.isSignedIn || offlineSimulated) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await progressApi.getMastery();
        if (!cancelled) {
          setTiers(res.tiers);
          setCompletedCount(res.completedGamesCount);
        }
      } catch {
        // Keep local tier calculation
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [offlineSimulated, user.isSignedIn, user.xp]);

  const effectiveCompletedCount = completedCount ?? completedGames.length;
  const nextTier =
    tiers.find((t) => user.xp < t.threshold) ?? tiers[tiers.length - 1];
  const progressPct = Math.min(
    100,
    Math.round((user.xp / nextTier.threshold) * 100)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] sm:text-[34px] font-bold tracking-tight text-[var(--ios-label)] leading-tight">
          Mastery Club
        </h1>
        <p className="mt-1 text-[14px] sm:text-[16px] text-[var(--ios-label-secondary)]">
          Unlock tiers and seals as your XP grows across subjects.
        </p>
      </div>

      {/* Progression Summary */}
      <section className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="h-12 w-12 rounded-2xl bg-[var(--ios-accent)] text-white flex items-center justify-center">
              <SFSparklesIcon className="w-6 h-6" />
            </span>
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
                Next Milestone
              </p>
              <h2 className="text-[20px] font-bold text-[var(--ios-label)]">
                {nextTier.name}
              </h2>
            </div>
          </div>
          <span className="text-[14px] font-bold text-[var(--ios-accent)]">
            {user.xp.toLocaleString()} / {nextTier.threshold.toLocaleString()} XP
          </span>
        </div>

        <div className="h-2.5 w-full rounded-full bg-[var(--ios-elevated-secondary)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--ios-accent)] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--ios-label-secondary)]">
          <span>{effectiveCompletedCount} games completed this session</span>
          <Link
            href="/games"
            className="font-semibold text-[var(--ios-accent)] hover:underline"
          >
            Earn XP in Games →
          </Link>
        </div>
      </section>

      {/* Tiers List */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {tiers.map((tier) => {
          const unlocked = user.xp >= tier.threshold;
          return (
            <article
              key={tier.id}
              className={`rounded-[24px] border p-5 flex flex-col justify-between gap-4 ${
                unlocked
                  ? "bg-[var(--ios-elevated)] border-[var(--ios-accent)]/60"
                  : "bg-[var(--ios-elevated)] border-[var(--ios-glass-border)]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[12px] font-semibold text-[var(--ios-accent)]">
                    {tier.threshold.toLocaleString()}+ XP
                  </span>
                  {unlocked ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--ios-green)]">
                      <SFCheckSealIcon className="w-4 h-4" />
                      Unlocked
                    </span>
                  ) : (
                    <SFTrophyIcon className="w-4 h-4 text-[var(--ios-label-tertiary)]" />
                  )}
                </div>
                <h3 className="text-[18px] font-bold text-[var(--ios-label)]">
                  {tier.name}
                </h3>
                <ul className="mt-3 space-y-2 text-[13px] text-[var(--ios-label-secondary)]">
                  {tier.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--ios-accent)] mt-1.5 shrink-0" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
