"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  SUBJECT_DISCIPLINES,
  type SubjectDiscipline,
} from "@/lib/oxyain-data";
import { catalogApi } from "@/lib/api";
import { useOxyain } from "@/components/providers/OxyainProvider";
import {
  SFArrowUpRightIcon,
  SFCheckSealIcon,
  SFSparklesIcon,
  SFUsersIcon,
} from "@/components/icons/SFSymbols";

const EDUGAMES_FORMATS = [
  {
    id: "quiz",
    label: "Live Quiz",
    headline: "Multi-Choice Arena",
    summary: "Timed questions with streak combos and clear explanations.",
    gameSlug: "quantum-quiz",
  },
  {
    id: "arcade",
    label: "Speed Arcade",
    headline: "Mental Reflex Sprint",
    summary: "Fast calculation chains built for precision under pressure.",
    gameSlug: "number-rush",
  },
  {
    id: "memory",
    label: "Memory Grid",
    headline: "Spatial Matrix Recall",
    summary: "Memorize glowing concept nodes and rebuild the pattern.",
    gameSlug: "pattern-pulse",
  },
  {
    id: "team",
    label: "Team Battle",
    headline: "Classroom Showdown",
    summary: "Turn any subject deck into a live group challenge.",
    gameSlug: "code-breaker",
  },
];

export function SubjectsView() {
  const { offlineSimulated } = useOxyain();
  const [subjects, setSubjects] = useState<SubjectDiscipline[]>(SUBJECT_DISCIPLINES);
  const [selectedFormatId, setSelectedFormatId] = useState("quiz");

  useEffect(() => {
    if (offlineSimulated) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await catalogApi.getSubjects();
        if (!cancelled && res.subjects.length > 0) {
          setSubjects(res.subjects);
        }
      } catch {
        // Keep bundled fallback subjects
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [offlineSimulated]);

  const activeFormat =
    EDUGAMES_FORMATS.find((f) => f.id === selectedFormatId) ??
    EDUGAMES_FORMATS[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] sm:text-[34px] font-bold tracking-tight text-[var(--ios-label)] leading-tight">
          Subjects
        </h1>
        <p className="mt-1 text-[14px] sm:text-[16px] text-[var(--ios-label-secondary)] max-w-xl">
          Choose a subject or switch how you play it.
        </p>
      </div>

      {/* Play Formats Segmented Control */}
      <section
        aria-label="Playable Formats"
        className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4 sm:p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SFSparklesIcon className="w-5 h-5 text-[var(--ios-accent)]" />
            <h2 className="text-[17px] font-bold text-[var(--ios-label)]">
              Play Any Way
            </h2>
          </div>
          <span className="text-[12px] font-medium text-[var(--ios-label-tertiary)]">
            4 formats
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Game format"
          className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-2xl bg-[var(--ios-elevated-secondary)] p-1.5 border border-[var(--ios-glass-border)]"
        >
          {EDUGAMES_FORMATS.map((fmt) => {
            const active = fmt.id === selectedFormatId;
            return (
              <button
                key={fmt.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setSelectedFormatId(fmt.id)}
                className={`min-h-[40px] rounded-xl px-2.5 text-[12px] sm:text-[13px] font-semibold transition-all cursor-pointer ${active
                  ? "bg-[var(--ios-accent)] text-white shadow-sm"
                  : "text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
                  }`}
              >
                {fmt.label}
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl bg-[var(--ios-elevated-secondary)]/60 border border-[var(--ios-glass-border)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-[16px] font-bold text-[var(--ios-label)]">
              {activeFormat.headline}
            </h3>
            <p className="text-[13px] sm:text-[14px] text-[var(--ios-label-secondary)]">
              {activeFormat.summary}
            </p>
          </div>
          <Link
            href={`/games/${activeFormat.gameSlug}`}
            className="ios-touch shrink-0 inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold text-[14px] px-5 py-2.5"
          >
            <span>Play</span>
            <SFArrowUpRightIcon className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* 6 Subject Cards with Custom 3D Artwork */}
      <section aria-label="All Subjects">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map((subject) => (
            <article
              key={subject.id}
              className="group rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] overflow-hidden flex flex-col justify-between hover:border-[var(--ios-accent)]/50 transition-colors"
            >
              {/* Generated 3D Studio Artwork Stage */}
              <div className="relative aspect-[16/10] w-full bg-[#0A111A] overflow-hidden">
                <Image
                  src={subject.image}
                  alt={subject.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition-transform duration-500 ios-spring group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/75 to-transparent"
                />
                <span className="absolute bottom-3 left-4 rounded-full bg-black/55 backdrop-blur-md border border-white/15 px-3 py-1 text-[11px] font-semibold text-white/90">
                  {subject.learnersCount}
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <h2 className="text-[19px] font-bold tracking-tight text-[var(--ios-label)]">
                    {subject.name}
                  </h2>
                  <p className="mt-1 text-[13px] sm:text-[14px] leading-relaxed text-[var(--ios-label-secondary)]">
                    {subject.tagline}
                  </p>

                  {/* Unified Neutral HIG Topic Chips */}
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {subject.keyTopics.map((topic) => (
                      <span
                        key={topic}
                        className="rounded-lg bg-[var(--ios-tag-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--ios-tag-text)]"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--ios-separator)] flex items-center justify-between gap-2">
                  <span className="text-[12px] font-medium text-[var(--ios-label-tertiary)]">
                    {subject.modulesCount} modules
                  </span>
                  <Link
                    href={`/games/${subject.featuredGameSlug}`}
                    className="ios-touch inline-flex items-center gap-1 text-[13px] font-bold text-[var(--ios-accent)] hover:underline"
                  >
                    <span>Play</span>
                    <SFArrowUpRightIcon className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Classrooms Section (#classrooms) */}
      <section
        id="classrooms"
        aria-label="Classrooms"
        className="rounded-[24px] border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-5"
      >
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-2 text-[12px] font-semibold text-[var(--ios-accent)]">
            <SFUsersIcon className="w-4 h-4" />
            <span>Classrooms</span>
          </div>
          <h2 className="text-[20px] sm:text-[22px] font-bold tracking-tight text-[var(--ios-label)]">
            Live Groups for Schools &amp; Mentors
          </h2>
          <p className="text-[14px] text-[var(--ios-label-secondary)]">
            Host shared question sets across mobile and desktop screens.
          </p>
          <div className="flex flex-wrap gap-4 pt-1 text-[13px] font-medium text-[var(--ios-label)]">
            <span className="inline-flex items-center gap-1.5">
              <SFCheckSealIcon className="w-4 h-4 text-[var(--ios-green)]" />
              Instant join
            </span>
            <span className="inline-flex items-center gap-1.5">
              <SFCheckSealIcon className="w-4 h-4 text-[var(--ios-green)]" />
              Progress summaries
            </span>
          </div>
        </div>

        <Link
          href="/auth?mode=signup"
          className="ios-touch shrink-0 inline-flex items-center justify-center rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold text-[14px] px-6 py-3"
        >
          Create Room
        </Link>
      </section>
    </div>
  );
}
