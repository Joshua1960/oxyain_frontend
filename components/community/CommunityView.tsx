"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  communityApi,
  type ApiTournament,
  type ApiWeeklyRiddle,
} from "@/lib/api";
import { useOxyain } from "@/components/providers/OxyainProvider";
import {
  SFChatBubbleIcon,
  SFCheckSealIcon,
  SFTrophyIcon,
  SFUsersIcon,
} from "@/components/icons/SFSymbols";

const DEFAULT_TOURNAMENTS: ApiTournament[] = [
  {
    id: "weekend-math",
    title: "Saturday Mental Math Open",
    players: "Open",
    playersCount: 0,
    window: "Weekend Open",
    gameSlug: "number-rush",
  },
  {
    id: "stem-bowl",
    title: "Global STEM Quiz Bowl",
    players: "Open",
    playersCount: 0,
    window: "Active",
    gameSlug: "quantum-quiz",
  },
];

const DEFAULT_RIDDLE: ApiWeeklyRiddle = {
  id: 1,
  prompt:
    "A clock shows 3:15. What is the acute angle in degrees between the hour and minute hands?",
  options: ["0°", "5°", "7.5°", "15°"],
  correctIndex: 2,
  explanation:
    "At 3:15, the minute hand is at 90° and the hour hand has moved a quarter of 30° past 3 (97.5°), leaving 7.5°.",
};

export function CommunityView() {
  const { offlineSimulated } = useOxyain();
  const [tournaments, setTournaments] =
    useState<ApiTournament[]>(DEFAULT_TOURNAMENTS);
  const [riddle, setRiddle] = useState<ApiWeeklyRiddle>(DEFAULT_RIDDLE);
  const [riddlePick, setRiddlePick] = useState<number | null>(null);
  const [riddleExplanation, setRiddleExplanation] = useState<string>(
    DEFAULT_RIDDLE.explanation
  );

  useEffect(() => {
    if (offlineSimulated) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await communityApi.getOverview();
        if (cancelled) return;
        if (res.tournaments.length > 0) {
          setTournaments(res.tournaments);
        }
        if (res.riddle) {
          setRiddle(res.riddle);
          setRiddleExplanation(res.riddle.explanation);
        }
      } catch {
        // Fallback to static community defaults
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [offlineSimulated]);

  const handleRiddlePick = async (idx: number) => {
    setRiddlePick(idx);
    if (offlineSimulated) return;
    try {
      const res = await communityApi.answerRiddle(idx);
      setRiddleExplanation(res.explanation);
    } catch {
      // Keep optimistic explanation
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] sm:text-[34px] font-bold tracking-tight text-[var(--ios-label)] leading-tight">
          Community
        </h1>
        <p className="mt-1 text-[14px] sm:text-[16px] text-[var(--ios-label-secondary)]">
          Weekly brain tournaments, study circles, and the community riddle.
        </p>
      </div>

      {/* Tournaments */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {tournaments.map((item) => (
          <article
            key={item.id}
            className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between text-[12px] font-semibold">
                <span className="inline-flex items-center gap-1.5 text-[var(--ios-accent)]">
                  <SFTrophyIcon className="w-4 h-4" />
                  Tournament
                </span>
                <span className="text-[var(--ios-green)]">{item.window}</span>
              </div>
              <h2 className="mt-2 text-[19px] font-bold text-[var(--ios-label)]">
                {item.title}
              </h2>
              <p className="mt-1 text-[13px] text-[var(--ios-label-secondary)]">
                {item.players}
              </p>
            </div>
            <Link
              href={`/games/${item.gameSlug}`}
              className="ios-touch inline-flex items-center justify-center rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold text-[14px] px-5 py-2.5 self-start"
            >
              Join Round
            </Link>
          </article>
        ))}
      </section>

      {/* Community Brain Riddle of the Week */}
      <section className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <SFChatBubbleIcon className="w-5 h-5 text-[var(--ios-accent)]" />
          <h2 className="text-[18px] font-bold text-[var(--ios-label)]">
            Puzzle of the Week
          </h2>
        </div>

        <p className="text-[15px] font-medium text-[var(--ios-label)]">
          {riddle.prompt}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {riddle.options.map((opt, idx) => {
            const chosen = riddlePick === idx;
            const correct = idx === riddle.correctIndex;
            let tone =
              "bg-[var(--ios-elevated-secondary)] text-[var(--ios-label)] border-[var(--ios-glass-border)]";
            if (riddlePick !== null) {
              if (correct) {
                tone = "bg-[var(--ios-green)] text-black border-[var(--ios-green)]";
              } else if (chosen) {
                tone = "bg-[var(--ios-red)] text-white border-[var(--ios-red)]";
              }
            }
            return (
              <button
                key={opt}
                type="button"
                onClick={() => void handleRiddlePick(idx)}
                className={`ios-touch rounded-xl border font-bold text-[15px] cursor-pointer transition-colors ${tone}`}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {riddlePick !== null && (
          <p className="text-[13px] text-[var(--ios-label-secondary)] flex items-center gap-2">
            <SFCheckSealIcon className="w-4 h-4 text-[var(--ios-green)] shrink-0" />
            <span>{riddleExplanation}</span>
          </p>
        )}
      </section>

      {/* Study Circles */}
      <section className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <SFUsersIcon className="w-5 h-5 text-[var(--ios-accent)]" />
          <h2 className="text-[18px] font-bold text-[var(--ios-label)]">
            Study Circles
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { name: "Olympiad Math", count: "1.4k members", href: "/games/algebra-velocity" },
            { name: "Space & Physics", count: "980 members", href: "/games/quantum-quiz" },
            { name: "Logic Builders", count: "1.1k members", href: "/games/code-breaker" },
          ].map((circle) => (
            <Link
              key={circle.name}
              href={circle.href}
              className="rounded-2xl bg-[var(--ios-elevated-secondary)]/65 hover:bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] p-4 flex items-center justify-between gap-2 transition-colors"
            >
              <div>
                <p className="text-[14px] font-bold text-[var(--ios-label)]">
                  {circle.name}
                </p>
                <p className="text-[12px] text-[var(--ios-label-secondary)]">
                  {circle.count}
                </p>
              </div>
              <span className="text-[12px] font-bold text-[var(--ios-accent)]">
                Open →
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
