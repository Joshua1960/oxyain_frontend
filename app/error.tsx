"use client";

import React, { useEffect } from "react";
import Link from "next/link";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Oxyain route error:", error);
  }, [error]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6 bg-[var(--ios-bg-app)]">
      <div className="w-full max-w-md rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF453A]/15 border border-[#FF453A]/35 text-[#FF453A] font-extrabold text-[1.25rem]">
          !
        </div>
        <div className="space-y-1.5">
          <h1 className="font-display text-[1.375rem] font-bold tracking-tight text-[var(--ios-label)]">
            Something went wrong
          </h1>
          <p className="text-[0.875rem] text-[var(--ios-label-secondary)] leading-relaxed">
            An unexpected error interrupted this screen. Your saved XP and streaks remain safe.
          </p>
        </div>
        <div className="flex flex-col xs:flex-row items-stretch xs:items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={reset}
            className="ios-touch inline-flex items-center justify-center rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-[var(--ios-accent-ink)] font-semibold text-[0.9375rem] px-6 min-h-[44px] cursor-pointer transition-transform ios-spring active:scale-95"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="ios-touch inline-flex items-center justify-center rounded-full bg-[var(--ios-elevated-secondary)] hover:brightness-110 border border-[var(--ios-glass-border)] text-[var(--ios-label)] font-semibold text-[0.9375rem] px-6 min-h-[44px] transition-colors"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
