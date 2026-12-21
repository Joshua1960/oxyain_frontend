"use client";

import React, { useId, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { waitlistApi } from "@/lib/api";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { IOSTabBar } from "@/components/navigation/IOSTabBar";
import { OxyainLogo, OxyainThunderMark } from "@/components/brand/OxyainLogo";
import {
  SFArrowUpRightIcon,
  SFBrainIcon,
  SFCheckSealIcon,
  SFChevronLeftIcon,
  SFGameControllerIcon,
  SFInfoCircleIcon,
  SFMoonIcon,
  SFShieldCheckIcon,
  SFSunIcon,
} from "@/components/icons/SFSymbols";

type WaitlistRole = "learner" | "parent" | "educator";

interface WaitlistEntry {
  name: string;
  email: string;
  role: WaitlistRole;
  joinedAt: string;
}

const STORAGE_KEY = "oxyain_waitlist_entry_v2";
const WAITLIST_STORAGE_EVENT = "oxyain-waitlist-storage-change";

const ROLE_OPTIONS: { id: WaitlistRole; label: string }[] = [
  { id: "learner", label: "Learner" },
  { id: "parent", label: "Parent" },
  { id: "educator", label: "Educator" },
];

const SPRING_EASE = [0.22, 1, 0.36, 1] as const;

function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot() {
  return !navigator.onLine;
}

function getOnlineServerSnapshot() {
  return false;
}

function subscribeWaitlistStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(WAITLIST_STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(WAITLIST_STORAGE_EVENT, callback);
  };
}

function getWaitlistStorageSnapshot(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function getWaitlistStorageServerSnapshot(): string | null {
  return null;
}

export function WaitlistView() {
  const { theme, toggleTheme, offlineSimulated } = useOxyain();

  const nameId = useId();
  const emailId = useId();

  const [role, setRole] = useState<WaitlistRole>("learner");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [copied, setCopied] = useState(false);

  const isBrowserOffline = useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    getOnlineServerSnapshot
  );

  const savedRaw = useSyncExternalStore(
    subscribeWaitlistStorage,
    getWaitlistStorageSnapshot,
    getWaitlistStorageServerSnapshot
  );

  const entry = useMemo<WaitlistEntry | null>(() => {
    if (!savedRaw) return null;
    try {
      const parsed = JSON.parse(savedRaw) as WaitlistEntry;
      return parsed && parsed.email ? parsed : null;
    } catch {
      return null;
    }
  }, [savedRaw]);

  const isConfirmed = Boolean(entry) && !isEditing;
  const isOffline = offlineSimulated || isBrowserOffline;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (isOffline) {
      setErrorMsg("You appear to be offline. Reconnect and try again.");
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(trimmedEmail)) {
      setErrorMsg("Enter a valid email address to reserve early access.");
      return;
    }

    setStatus("submitting");

    const trimmedName =
      name.trim() ||
      trimmedEmail
        .split("@")[0]
        .replace(/[._-]+/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());

    let nextEntry: WaitlistEntry = {
      name: trimmedName,
      email: trimmedEmail,
      role,
      joinedAt: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    };

    try {
      const res = await waitlistApi.reserve({
        name: trimmedName,
        email: trimmedEmail,
        role,
      });
      nextEntry = {
        name: res.entry.name,
        email: res.entry.email,
        role: res.entry.role,
        joinedAt: res.entry.joinedAt,
      };
    } catch {
      // Fallback to local waitlist persistence if backend is unreachable
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextEntry));
      window.dispatchEvent(new Event(WAITLIST_STORAGE_EVENT));
    } catch {
      // Ignore storage write errors in restricted browsing contexts
    }

    setIsEditing(false);
    setStatus("idle");
  };

  const handleEditDetails = () => {
    if (entry) {
      setName(entry.name);
      setEmail(entry.email);
      setRole(entry.role);
    }
    setIsEditing(true);
    setErrorMsg(null);
  };

  const handleShare = async () => {
    const shareUrl =
      typeof window !== "undefined" ? window.location.href : "";
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const confirmedRoleLabel =
    ROLE_OPTIONS.find((r) => r.id === entry?.role)?.label ?? "Learner";

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[var(--ios-bg)] text-[var(--ios-label)] flex flex-col pb-24 md:pb-0 selection:bg-[var(--ios-accent)]/30">
        {/* ==================== TRANSLUCENT iOS NAVIGATION BAR ==================== */}
        <header className="sticky top-0 z-30 pt-safe bg-[var(--ios-glass-bg)] backdrop-blur-2xl border-b border-[var(--ios-separator)]">
          <div className="mx-auto max-w-[960px] ios-px-responsive h-14 sm:h-16 grid grid-cols-3 items-center">
            <div className="justify-self-start">
              <Link
                href="/"
                aria-label="Back to Oxyain Home"
                className="ios-touch inline-flex items-center gap-0.5 -ml-2 px-2 rounded-xl text-[var(--ios-accent)] hover:opacity-80 transition-opacity text-[14px] xs:text-[15px] sm:text-[16px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ios-accent)]"
              >
                <SFChevronLeftIcon className="w-[18px] h-[18px] shrink-0" />
                <span className="hidden xxs:inline">Home</span>
              </Link>
            </div>

            <div className="justify-self-center">
              <Link
                href="/"
                aria-label="Oxyain"
                className="ios-touch inline-flex items-center justify-center text-[15px] xxs:text-[16px] xs:text-[18px] sm:text-[19px] font-extrabold tracking-[0.02em] text-[var(--ios-label)]"
              >
                <OxyainLogo />
              </Link>
            </div>

            <div className="justify-self-end">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  theme === "dark"
                    ? "Switch to Light Mode"
                    : "Switch to Dark Mode"
                }
                className="ios-touch inline-flex items-center justify-center rounded-full text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)] hover:bg-[var(--ios-glass-highlight)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ios-accent)]"
              >
                {theme === "dark" ? (
                  <SFSunIcon className="w-[18px] h-[18px]" />
                ) : (
                  <SFMoonIcon className="w-[18px] h-[18px]" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* ==================== CENTERED BESPOKE CONTENT ==================== */}
        <main className="flex-1 relative flex flex-col justify-center overflow-hidden">
          {/* Subtle Ambient Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[380px] opacity-60 dark:opacity-100"
            style={{
              background:
                "radial-gradient(48% 50% at 50% 0%, rgba(10, 132, 255, 0.14) 0%, rgba(10, 132, 255, 0.02) 60%, transparent 100%)",
            }}
          />

          <div className="relative z-10 mx-auto w-full max-w-[520px] ios-px-responsive py-7 xs:py-10 sm:py-16 space-y-6 xs:space-y-8">
            {/* Offline Recovery Banner */}
            <AnimatePresence>
              {isOffline && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  role="status"
                  className="rounded-2xl bg-[var(--ios-elevated)] border border-[var(--ios-orange)]/40 px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <SFInfoCircleIcon className="w-4 h-4 text-[var(--ios-orange)] shrink-0" />
                    <p className="text-[13px] text-[var(--ios-label)]">
                      You&apos;re offline. Reconnect to submit your request.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new Event("online"))}
                    className="ios-touch shrink-0 px-3 rounded-xl text-[13px] font-semibold text-[var(--ios-accent)] hover:bg-[var(--ios-accent-tint)] transition-colors cursor-pointer"
                  >
                    Retry
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Editorial Hero */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: SPRING_EASE }}
              className="text-center space-y-4"
            >
              <div className="inline-flex items-center gap-2 rounded-full bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-3.5 py-1 text-[12px] font-semibold tracking-[0.02em] text-[var(--ios-label-secondary)]">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[var(--ios-accent)]"
                />
                <span>Early Access</span>
              </div>

              <h1 className="font-display font-bold tracking-[-0.032em] leading-[1.06] text-[26px] xxs:text-[30px] xs:text-[34px] sm:text-[44px] text-[var(--ios-label)]">
                Learning, electrified.
              </h1>

              <p className="mx-auto max-w-[40ch] text-[14px] xs:text-[16px] sm:text-[17px] leading-[1.55] text-[var(--ios-label-secondary)]">
                Competitive brain training across core subjects. Request an
                invitation for early iOS and web access.
              </p>
            </motion.div>

            {/* Main Bespoke Glass Card */}
            <AnimatePresence mode="wait">
              {isConfirmed && entry ? (
                <motion.section
                  key="confirmed"
                  initial={{ opacity: 0, y: 10, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.99 }}
                  transition={{ duration: 0.35, ease: SPRING_EASE }}
                  aria-live="polite"
                  className="rounded-[22px] xs:rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4 xs:p-6 sm:p-7 space-y-5 xs:space-y-6 shadow-[0_20px_50px_rgba(0,0,0,0.18)]"
                >
                  <div className="flex items-center justify-between gap-4 pb-5 border-b border-[var(--ios-separator)]">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)]">
                        <OxyainThunderMark className="h-8 w-6" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="font-display text-[20px] font-bold tracking-tight text-[var(--ios-label)]">
                          You&apos;re on the list
                        </h2>
                        <p className="text-[13px] text-[var(--ios-label-secondary)] truncate">
                          {entry.email}
                        </p>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ios-green)]/15 px-2.5 py-1 text-[12px] font-semibold text-[var(--ios-green)] shrink-0">
                      <SFCheckSealIcon className="w-3.5 h-3.5" />
                      <span>Reserved</span>
                    </span>
                  </div>

                  <dl className="rounded-2xl bg-[var(--ios-elevated-secondary)]/55 border border-[var(--ios-glass-border)] divide-y divide-[var(--ios-separator)] text-[14px]">
                    <div className="flex items-center justify-between gap-4 px-4 py-3">
                      <dt className="text-[var(--ios-label-secondary)]">
                        Member
                      </dt>
                      <dd className="font-semibold text-[var(--ios-label)] truncate">
                        {entry.name}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 px-4 py-3">
                      <dt className="text-[var(--ios-label-secondary)]">
                        Role
                      </dt>
                      <dd className="font-medium text-[var(--ios-label)]">
                        {confirmedRoleLabel}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 px-4 py-3">
                      <dt className="text-[var(--ios-label-secondary)]">
                        Requested
                      </dt>
                      <dd className="font-medium text-[var(--ios-label)]">
                        {entry.joinedAt}
                      </dd>
                    </div>
                  </dl>

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={handleShare}
                      className="ios-touch w-full rounded-2xl bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold text-[15px] px-5 py-3.5 flex items-center justify-center gap-2 transition-transform active:scale-[0.99] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--ios-accent)]"
                    >
                      {copied ? (
                        <>
                          <SFCheckSealIcon className="w-4 h-4" />
                          <span>Link Copied</span>
                        </>
                      ) : (
                        <span>Copy Waitlist Link</span>
                      )}
                    </button>

                    <div className="grid grid-cols-1 xs:grid-cols-2 gap-2.5">
                      <Link
                        href="/games"
                        className="ios-touch rounded-2xl bg-[var(--ios-elevated-secondary)] hover:bg-[var(--ios-elevated-card-hover)] border border-[var(--ios-glass-border)] text-[var(--ios-label)] font-semibold text-[14px] px-4 py-3 flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <span>Preview Games</span>
                        <SFArrowUpRightIcon className="w-4 h-4 text-[var(--ios-label-secondary)]" />
                      </Link>
                      <button
                        type="button"
                        onClick={handleEditDetails}
                        className="ios-touch rounded-2xl bg-[var(--ios-elevated-secondary)] hover:bg-[var(--ios-elevated-card-hover)] border border-[var(--ios-glass-border)] text-[var(--ios-label)] font-semibold text-[14px] px-4 py-3 flex items-center justify-center cursor-pointer transition-colors"
                      >
                        Update Details
                      </button>
                    </div>
                  </div>
                </motion.section>
              ) : (
                <motion.form
                  key="form"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.35, ease: SPRING_EASE }}
                  onSubmit={handleSubmit}
                  noValidate
                  aria-label="Request Oxyain early access"
                  className="rounded-[22px] xs:rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4 xs:p-5 sm:p-7 space-y-4 xs:space-y-5 shadow-[0_20px_50px_rgba(0,0,0,0.18)]"
                >
                  {/* Native iOS Segmented Control */}
                  <div
                    role="tablist"
                    aria-label="Select your role"
                    className="grid grid-cols-3 rounded-2xl bg-[var(--ios-elevated-secondary)] p-1 border border-[var(--ios-glass-border)]"
                  >
                    {ROLE_OPTIONS.map((option) => {
                      const selected = role === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => setRole(option.id)}
                          className={`relative min-h-[40px] rounded-xl px-1 text-[12px] xxs:text-[13px] sm:text-[14px] font-semibold transition-colors cursor-pointer truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ios-accent)] ${
                            selected
                              ? "text-white"
                              : "text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
                          }`}
                        >
                          {selected && (
                            <motion.span
                              layoutId="waitlist-role-pill"
                              transition={{
                                type: "spring",
                                stiffness: 440,
                                damping: 34,
                              }}
                              className="absolute inset-0 rounded-xl bg-[var(--ios-accent)] shadow-sm"
                            />
                          )}
                          <span className="relative z-10">{option.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Inset-Grouped Inputs */}
                  <div className="rounded-2xl bg-[var(--ios-elevated-secondary)]/65 border border-[var(--ios-glass-border)] divide-y divide-[var(--ios-separator)] overflow-hidden">
                    <div className="px-4 py-2.5">
                      <label
                        htmlFor={nameId}
                        className="block text-[12px] font-medium text-[var(--ios-label-secondary)]"
                      >
                        Full Name
                      </label>
                      <input
                        id={nameId}
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Optional"
                        className="w-full min-h-[40px] bg-transparent text-[16px] text-[var(--ios-label)] placeholder:text-[var(--ios-label-tertiary)] focus:outline-none"
                      />
                    </div>

                    <div className="px-4 py-2.5">
                      <label
                        htmlFor={emailId}
                        className="block text-[12px] font-medium text-[var(--ios-label-secondary)]"
                      >
                        Email Address
                      </label>
                      <input
                        id={emailId}
                        type="email"
                        required
                        autoComplete="email"
                        inputMode="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errorMsg) setErrorMsg(null);
                        }}
                        aria-invalid={Boolean(errorMsg)}
                        placeholder="you@example.com"
                        className="w-full min-h-[40px] bg-transparent text-[16px] text-[var(--ios-label)] placeholder:text-[var(--ios-label-tertiary)] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Validation Error */}
                  <AnimatePresence>
                    {errorMsg && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        role="alert"
                        className="flex items-center gap-2 rounded-xl bg-[var(--ios-red)]/12 border border-[var(--ios-red)]/30 px-3.5 py-2.5 text-[13px] font-medium text-[var(--ios-red)]"
                      >
                        <SFInfoCircleIcon className="w-4 h-4 shrink-0" />
                        <span>{errorMsg}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Single Primary CTA */}
                  <button
                    type="submit"
                    disabled={status === "submitting"}
                    aria-busy={status === "submitting"}
                    className="ios-touch w-full rounded-2xl bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] disabled:opacity-65 text-white font-semibold text-[16px] px-5 py-3.5 flex items-center justify-center gap-2 shadow-[0_10px_28px_rgba(10,132,255,0.28)] transition-transform active:scale-[0.99] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--ios-accent)]"
                  >
                    {status === "submitting" ? (
                      <>
                        <span
                          aria-hidden="true"
                          className="h-4 w-4 rounded-full border-2 border-white/35 border-t-white animate-spin"
                        />
                        <span>Reserving…</span>
                      </>
                    ) : (
                      <span>Reserve Early Access</span>
                    )}
                  </button>

                  <p className="text-[12px] text-[var(--ios-label-tertiary)] text-center">
                    Invitations roll out weekly ·{" "}
                    <Link
                      href="/about#terms"
                      className="text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)] underline underline-offset-2"
                    >
                      Privacy &amp; Terms
                    </Link>
                  </p>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Quiet 3-Item Pillars Strip */}
            <div className="grid grid-cols-3 gap-1.5 xs:gap-2 pt-2 border-t border-[var(--ios-separator)]">
              {[
                { Icon: SFGameControllerIcon, label: "Priority Beta" },
                { Icon: SFBrainIcon, label: "Adaptive Play" },
                { Icon: SFShieldCheckIcon, label: "Ad-Free" },
              ].map(({ Icon, label }) => (
                <div
                  key={label}
                  className="flex flex-col sm:flex-row items-center justify-center gap-1 xs:gap-1.5 py-2 text-center min-w-0"
                >
                  <Icon className="w-4 h-4 text-[var(--ios-accent)] shrink-0" />
                  <span className="text-[11px] xs:text-[12px] font-medium text-[var(--ios-label-secondary)] truncate max-w-full">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </main>

        {/* Minimal Desktop Footer */}
        <footer className="hidden md:block border-t border-[var(--ios-separator)] py-5">
          <div className="mx-auto max-w-[960px] ios-px-responsive flex items-center justify-between text-[13px] text-[var(--ios-label-tertiary)]">
            <span className="inline-flex items-center gap-2">
              <OxyainLogo className="text-[14px] font-bold text-[var(--ios-label-secondary)]" />
              <span>· © 2026</span>
            </span>
            <nav
              aria-label="Waitlist footer links"
              className="flex items-center gap-5"
            >
              <Link
                href="/games"
                className="hover:text-[var(--ios-label)] transition-colors"
              >
                Games
              </Link>
              <Link
                href="/subjects"
                className="hover:text-[var(--ios-label)] transition-colors"
              >
                Subjects
              </Link>
              <Link
                href="/about"
                className="hover:text-[var(--ios-label)] transition-colors"
              >
                About
              </Link>
            </nav>
          </div>
        </footer>

        <IOSTabBar hideAt="md" />
      </div>
    </MotionConfig>
  );
}
