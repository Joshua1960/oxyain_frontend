"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { OxyainLogo } from "@/components/brand/OxyainLogo";

export function OxyainSplashLoader() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const durationMs = prefersReduced ? 420 : 1750;
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, durationMs);

    return () => window.clearTimeout(timer);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {visible && (
          <motion.div
            key="oxyain-splash"
            role="status"
            aria-label="Loading Oxyain"
            aria-live="polite"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.025 }}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[var(--ios-bg)] text-[var(--ios-label)] px-6 select-none"
          >
            {/* Soft Ambient Radial Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute h-[220px] w-[220px] xs:h-[320px] xs:w-[320px] sm:h-[420px] sm:w-[420px] rounded-full blur-3xl opacity-80"
              style={{
                background:
                  "radial-gradient(circle, rgba(10, 132, 255, 0.16) 0%, rgba(10, 132, 255, 0.03) 52%, transparent 72%)",
              }}
            />

            {/* Centered Brand Mark + Hairline Loader */}
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex flex-col items-center gap-6 sm:gap-7"
            >
              <OxyainLogo
                className="font-extrabold tracking-[0.02em] text-[26px] xxs:text-[32px] xs:text-[38px] sm:text-[48px] text-[var(--ios-label)]"
                markClassName="h-[1.68em] w-[1.3em] -mx-[0.15em]"
              />

              {/* Whisper-thin Apple-style electric progress hairline */}
              <div
                aria-hidden="true"
                className="relative h-[2px] w-28 sm:w-32 overflow-hidden rounded-full bg-[var(--ios-separator)]"
              >
                <span className="oxyain-splash-progress absolute inset-y-0 left-0 w-1/2 rounded-full bg-gradient-to-r from-transparent via-[var(--ios-accent)] to-transparent" />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
