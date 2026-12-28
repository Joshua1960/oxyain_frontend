"use client";

import React from "react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" data-theme="dark">
      <body className="min-h-screen bg-[#000000] text-white flex items-center justify-center p-6 font-sans antialiased">
        <div className="w-full max-w-md rounded-[26px] bg-[#12161f] border border-white/15 p-6 sm:p-8 text-center space-y-5 shadow-2xl">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF453A]/20 border border-[#FF453A]/40 text-[#FF453A] font-extrabold text-[1.25rem]">
            !
          </div>
          <div className="space-y-1.5">
            <h1 className="text-[1.375rem] font-bold tracking-tight">
              App Recovery
            </h1>
            <p className="text-[0.875rem] text-white/70 leading-relaxed">
              Oxyain hit a critical error while loading. Tap below to retry or reload the page.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={reset}
              className="min-h-[44px] rounded-full bg-[#0A84FF] hover:bg-[#2E96FF] text-white font-semibold text-[0.9375rem] px-6 cursor-pointer"
            >
              Try Again
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] rounded-full bg-white/12 hover:bg-white/20 border border-white/15 text-white font-semibold text-[0.9375rem] px-6 cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
