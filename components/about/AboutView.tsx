"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useOxyain } from "@/components/providers/OxyainProvider";
import {
  SFBrainIcon,
  SFChatBubbleIcon,
  SFCheckSealIcon,
  SFClockIcon,
  SFShieldCheckIcon,
  SFUsersIcon,
} from "@/components/icons/SFSymbols";

export function AboutView() {
  const {
    theme,
    toggleTheme,
    highContrast,
    toggleHighContrast,
    offlineSimulated,
    setOfflineSimulated,
  } = useOxyain();

  const [dailyLimitMins, setDailyLimitMins] = useState(30);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [contactMsg, setContactMsg] = useState("");
  const [contactSent, setContactSent] = useState(false);

  const handleCopyInvite = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard
        .writeText("https://oxyain.app/invite/scholar")
        .catch(() => {});
    }
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2400);
  };

  const handleSendContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactMsg.trim()) return;
    setContactSent(true);
    setContactMsg("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] sm:text-[34px] font-bold tracking-tight text-[var(--ios-label)] leading-tight">
          About Oxyain
        </h1>
        <p className="mt-1 text-[14px] sm:text-[16px] text-[var(--ios-label-secondary)] max-w-xl">
          Making brain training and subject mastery genuinely fun.
        </p>
      </div>

      {/* Mission */}
      <section
        id="mission"
        aria-label="Mission"
        className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--ios-accent)] text-white">
            <SFBrainIcon className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-[19px] font-bold text-[var(--ios-label)]">
              Entertainment Meets Growth
            </h2>
            <p className="text-[12px] text-[var(--ios-label-tertiary)]">
              Inspired by EduGames
            </p>
          </div>
        </div>

        <p className="text-[14px] sm:text-[15px] leading-relaxed text-[var(--ios-label-secondary)]">
          Instead of treating study as a chore, Oxyain turns core subjects into
          quick puzzles, memory grids, and friendly duels so learning and play
          happen together.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          {[
            {
              title: "Active Recall",
              detail: "Playable drills strengthen memory faster than passive notes.",
            },
            {
              title: "Friendly Competition",
              detail: "Streaks and leagues reward consistency every day.",
            },
            {
              title: "Built for Any Screen",
              detail: "Responsive from compact phones up to desktop monitors.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl bg-[var(--ios-elevated-secondary)]/65 border border-[var(--ios-glass-border)] p-4"
            >
              <h3 className="text-[15px] font-bold text-[var(--ios-label)]">
                {item.title}
              </h3>
              <p className="mt-1 text-[13px] text-[var(--ios-label-secondary)]">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Healthy Play & Preferences */}
      <section
        id="wellbeing"
        aria-label="Healthy Play and Preferences"
        className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <SFShieldCheckIcon className="w-5 h-5 text-[var(--ios-green)]" />
          <h2 className="text-[19px] font-bold text-[var(--ios-label)]">
            Healthy Play &amp; Display
          </h2>
        </div>

        <div className="rounded-2xl bg-[var(--ios-elevated-secondary)]/65 border border-[var(--ios-glass-border)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-[14px] font-bold text-[var(--ios-label)]">
              <SFClockIcon className="w-4 h-4 text-[var(--ios-accent)]" />
              Daily Study Limit
            </span>
            <span className="text-[13px] font-semibold text-[var(--ios-accent)]">
              {dailyLimitMins} min
            </span>
          </div>
          <div className="grid grid-cols-2 xxs:grid-cols-4 gap-1.5 xs:gap-2">
            {[15, 30, 45, 60].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setDailyLimitMins(mins)}
                className={`min-h-[40px] rounded-xl text-[13px] font-semibold cursor-pointer transition-colors ${
                  dailyLimitMins === mins
                    ? "bg-[var(--ios-accent)] text-white"
                    : "bg-[var(--ios-elevated)] text-[var(--ios-label-secondary)]"
                }`}
              >
                {mins}m
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-[var(--ios-separator)] rounded-2xl bg-[var(--ios-elevated-secondary)]/55 border border-[var(--ios-glass-border)] overflow-hidden">
          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-[14px] font-semibold text-[var(--ios-label)]">
                Appearance
              </p>
              <p className="text-[12px] text-[var(--ios-label-secondary)]">
                {theme === "dark" ? "Dark Mode" : "Light Mode"}
              </p>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="ios-touch rounded-full bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-4 py-1.5 text-[13px] font-semibold text-[var(--ios-label)] cursor-pointer"
            >
              Switch
            </button>
          </div>

          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-[14px] font-semibold text-[var(--ios-label)]">
                Increase Contrast
              </p>
              <p className="text-[12px] text-[var(--ios-label-secondary)]">
                Sharpen borders and typography
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={highContrast}
              onClick={toggleHighContrast}
              className={`min-h-[34px] w-14 rounded-full p-1 transition-colors cursor-pointer flex items-center ${
                highContrast
                  ? "bg-[var(--ios-green)] justify-end"
                  : "bg-black/30 justify-start"
              }`}
            >
              <span className="h-6 w-6 rounded-full bg-white shadow" />
            </button>
          </div>

          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-[14px] font-semibold text-[var(--ios-label)]">
                Offline Preview
              </p>
              <p className="text-[12px] text-[var(--ios-label-secondary)]">
                Test offline banner and recovery
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={offlineSimulated}
              onClick={() => setOfflineSimulated(!offlineSimulated)}
              className={`min-h-[34px] w-14 rounded-full p-1 transition-colors cursor-pointer flex items-center ${
                offlineSimulated
                  ? "bg-[var(--ios-accent)] justify-end"
                  : "bg-black/30 justify-start"
              }`}
            >
              <span className="h-6 w-6 rounded-full bg-white shadow" />
            </button>
          </div>
        </div>
      </section>

      {/* Invite & Community */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          id="invite"
          className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 space-y-3"
        >
          <div className="flex items-center gap-2">
            <SFUsersIcon className="w-5 h-5 text-[var(--ios-accent)]" />
            <h2 className="text-[18px] font-bold text-[var(--ios-label)]">
              Invite Friends
            </h2>
          </div>
          <p className="text-[13px] sm:text-[14px] text-[var(--ios-label-secondary)]">
            Share your link to challenge classmates in live rounds.
          </p>
          <button
            type="button"
            onClick={handleCopyInvite}
            className="ios-touch inline-flex items-center gap-2 rounded-full bg-[var(--ios-accent)] text-white px-5 py-2.5 text-[13px] font-semibold cursor-pointer"
          >
            {copiedInvite ? (
              <>
                <SFCheckSealIcon className="w-4 h-4" />
                <span>Copied</span>
              </>
            ) : (
              <span>Copy Invite Link</span>
            )}
          </button>
        </div>

        <div
          id="community"
          className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 space-y-3"
        >
          <div className="flex items-center gap-2">
            <SFChatBubbleIcon className="w-5 h-5 text-[var(--ios-accent)]" />
            <h2 className="text-[18px] font-bold text-[var(--ios-label)]">
              Community
            </h2>
          </div>
          <p className="text-[13px] sm:text-[14px] text-[var(--ios-label-secondary)]">
            Join weekly tournaments and community challenges.
          </p>
          <Link
            href="/challenges"
            className="ios-touch inline-flex items-center justify-center rounded-full bg-[var(--ios-elevated-secondary)] text-[var(--ios-label)] px-5 py-2.5 text-[13px] font-semibold"
          >
            View Leagues →
          </Link>
        </div>
      </section>

      {/* Contact & Terms */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          id="contact"
          className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 space-y-3"
        >
          <h2 className="text-[18px] font-bold text-[var(--ios-label)]">
            Contact
          </h2>
          {contactSent ? (
            <div className="rounded-2xl bg-[var(--ios-green)]/15 border border-[var(--ios-green)]/40 p-4 space-y-2">
              <p className="text-[14px] font-bold text-[var(--ios-green)]">
                Sent
              </p>
              <p className="text-[13px] text-[var(--ios-label-secondary)]">
                We received your message.
              </p>
              <button
                type="button"
                onClick={() => setContactSent(false)}
                className="text-[13px] font-semibold text-[var(--ios-accent)] cursor-pointer"
              >
                Send Another
              </button>
            </div>
          ) : (
            <form onSubmit={handleSendContact} className="space-y-3">
              <textarea
                rows={3}
                value={contactMsg}
                onChange={(e) => setContactMsg(e.target.value)}
                placeholder="Write a note or request a topic..."
                aria-label="Message Oxyain support"
                className="w-full rounded-2xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] p-3 text-[14px] text-[var(--ios-label)] placeholder:text-[var(--ios-label-tertiary)] focus:outline-none focus:border-[var(--ios-accent)]"
              />
              <button
                type="submit"
                className="ios-touch rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white px-5 py-2.5 text-[13px] font-semibold cursor-pointer"
              >
                Send
              </button>
            </form>
          )}
        </div>

        <div
          id="terms"
          className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 space-y-2.5"
        >
          <h2 className="text-[18px] font-bold text-[var(--ios-label)]">
            Terms &amp; Privacy
          </h2>
          <p className="text-[13px] leading-relaxed text-[var(--ios-label-secondary)]">
            Oxyain is ad-free and designed for safe student learning with
            minimal data collection and clear parental or school controls.
          </p>
        </div>
      </section>
    </div>
  );
}
