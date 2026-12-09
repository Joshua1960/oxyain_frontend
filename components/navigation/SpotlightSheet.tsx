"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { OXYAIN_GAMES, SUBJECT_DISCIPLINES } from "@/lib/oxyain-data";
import {
  SFChevronRightIcon,
  SFGameControllerIcon,
  SFSearchIcon,
  SFXMarkIcon,
} from "@/components/icons/SFSymbols";

export function SpotlightSheet() {
  const { spotlightOpen, setSpotlightOpen } = useOxyain();
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        games: OXYAIN_GAMES.slice(0, 4),
        subjects: SUBJECT_DISCIPLINES.slice(0, 3),
      };
    }
    return {
      games: OXYAIN_GAMES.filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          g.subtitle.toLowerCase().includes(q) ||
          g.category.toLowerCase().includes(q)
      ),
      subjects: SUBJECT_DISCIPLINES.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.tagline.toLowerCase().includes(q)
      ),
    };
  }, [query]);

  if (!spotlightOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search Oxyain"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 backdrop-blur-md p-3 sm:p-6 pt-12 sm:pt-20"
      onClick={() => setSpotlightOpen(false)}
    >
      <div
        className="w-full max-w-xl rounded-[24px] ios-glass shadow-2xl overflow-hidden border border-[var(--ios-glass-border)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--ios-separator)]">
          <SFSearchIcon className="w-5 h-5 text-[var(--ios-label-tertiary)] shrink-0" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search games or subjects..."
            aria-label="Search games or subjects"
            className="w-full bg-transparent text-[16px] text-[var(--ios-label)] placeholder:text-[var(--ios-label-tertiary)] focus:outline-none min-h-[44px]"
          />
          <button
            type="button"
            onClick={() => setSpotlightOpen(false)}
            aria-label="Close search"
            className="ios-touch inline-flex items-center justify-center rounded-full text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)] cursor-pointer"
          >
            <SFXMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-3 sm:p-4 space-y-4">
          {results.games.length === 0 && results.subjects.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-[16px] font-semibold text-[var(--ios-label)]">
                No matches for &ldquo;{query}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="ios-touch inline-flex items-center justify-center rounded-full bg-[var(--ios-accent-tint)] text-[var(--ios-accent)] px-5 py-2 text-[14px] font-semibold cursor-pointer"
              >
                Reset
              </button>
            </div>
          ) : (
            <>
              {results.games.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
                    Games
                  </p>
                  <div className="space-y-1">
                    {results.games.map((game) => (
                      <Link
                        key={game.slug}
                        href={`/games/${game.slug}`}
                        onClick={() => setSpotlightOpen(false)}
                        className="ios-touch flex items-center justify-between gap-3 rounded-2xl px-3 py-2.5 hover:bg-[var(--ios-glass-highlight)] transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--ios-accent-tint)] text-[var(--ios-accent)]">
                            <SFGameControllerIcon className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[15px] font-semibold text-[var(--ios-label)] truncate">
                              {game.title}
                            </p>
                            <p className="text-[12px] text-[var(--ios-label-secondary)] truncate">
                              {game.category} · {game.durationLabel}
                            </p>
                          </div>
                        </div>
                        <SFChevronRightIcon className="w-4 h-4 text-[var(--ios-label-tertiary)] shrink-0" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {results.subjects.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
                    Subjects
                  </p>
                  <div className="space-y-1">
                    {results.subjects.map((sub) => (
                      <Link
                        key={sub.id}
                        href="/subjects"
                        onClick={() => setSpotlightOpen(false)}
                        className="ios-touch flex items-center justify-between gap-3 rounded-2xl px-3 py-2.5 hover:bg-[var(--ios-glass-highlight)] transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="relative h-9 w-9 shrink-0 rounded-xl overflow-hidden bg-[#0A111A]">
                            <Image
                              src={sub.image}
                              alt={sub.name}
                              fill
                              sizes="36px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[15px] font-semibold text-[var(--ios-label)] truncate">
                              {sub.name}
                            </p>
                            <p className="text-[12px] text-[var(--ios-label-secondary)] truncate">
                              {sub.modulesCount} modules · {sub.learnersCount}
                            </p>
                          </div>
                        </div>
                        <SFChevronRightIcon className="w-4 h-4 text-[var(--ios-label-tertiary)] shrink-0" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
