"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { invitesApi } from "@/lib/api";
import { useOxyain } from "@/components/providers/OxyainProvider";
import {
  SFCheckSealIcon,
  SFSparklesIcon,
  SFUsersIcon,
} from "@/components/icons/SFSymbols";

export function InviteView() {
  const { user, offlineSimulated } = useOxyain();
  const [copied, setCopied] = useState(false);
  const [friendEmail, setFriendEmail] = useState("");
  const [inviteUrl, setInviteUrl] = useState(
    user.isSignedIn ? "Loading your invite link..." : "Sign in to generate your invite link"
  );
  const [invitedList, setInvitedList] = useState<string[]>([]);

  useEffect(() => {
    if (!user.isSignedIn || offlineSimulated) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await invitesApi.list();
        if (!cancelled) {
          setInviteUrl(res.inviteUrl);
          if (res.invites.length > 0) {
            setInvitedList(res.invites.map((i) => i.email));
          }
        }
      } catch {
        // Fallback to local state
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [offlineSimulated, user.isSignedIn]);

  const copyLink = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(inviteUrl).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2400);
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = friendEmail.trim().toLowerCase();
    if (!cleaned.includes("@")) return;
    setInvitedList((prev) =>
      prev.includes(cleaned) ? prev : [cleaned, ...prev]
    );
    setFriendEmail("");

    if (user.isSignedIn && !offlineSimulated) {
      try {
        await invitesApi.send(cleaned);
      } catch {
        // Retain optimistic UI entry
      }
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] sm:text-[34px] font-bold tracking-tight text-[var(--ios-label)] leading-tight">
          Invite Friends
        </h1>
        <p className="mt-1 text-[14px] sm:text-[16px] text-[var(--ios-label-secondary)]">
          Challenge classmates in live sprints and earn bonus XP together.
        </p>
      </div>

      <section className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-3">
          <span className="h-11 w-11 rounded-2xl bg-[var(--ios-accent)] text-white flex items-center justify-center shrink-0">
            <SFUsersIcon className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-[18px] font-bold text-[var(--ios-label)]">
              Your Scholar Link
            </h2>
            <p className="text-[13px] text-[var(--ios-label-secondary)]">
              Both learners earn +200 XP after the first completed round.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            readOnly
            value={inviteUrl}
            aria-label="Personal invite link"
            className="flex-1 min-h-[44px] rounded-xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-3.5 text-[14px] font-mono text-[var(--ios-label)]"
          />
          <button
            type="button"
            onClick={copyLink}
            className="ios-touch shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold text-[14px] px-5 py-2.5 cursor-pointer"
          >
            {copied ? (
              <>
                <SFCheckSealIcon className="w-4 h-4" />
                <span>Copied</span>
              </>
            ) : (
              <span>Copy Link</span>
            )}
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 space-y-3">
          <h2 className="text-[17px] font-bold text-[var(--ios-label)]">
            Send Direct Invite
          </h2>
          <form onSubmit={handleSendInvite} className="space-y-3">
            <input
              type="email"
              required
              value={friendEmail}
              onChange={(e) => setFriendEmail(e.target.value)}
              placeholder="classmate@school.edu"
              aria-label="Friend email address"
              className="w-full min-h-[44px] rounded-xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-3.5 text-[14px] text-[var(--ios-label)] placeholder:text-[var(--ios-label-tertiary)] focus:outline-none focus:border-[var(--ios-accent)]"
            />
            <button
              type="submit"
              className="ios-touch rounded-full bg-[var(--ios-accent)] text-white font-semibold text-[14px] px-5 py-2.5 cursor-pointer"
            >
              Send Invite
            </button>
          </form>
        </section>

        <section className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-bold text-[var(--ios-label)]">
              Invited Peers
            </h2>
            <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--ios-accent)]">
              <SFSparklesIcon className="w-3.5 h-3.5" />
              {invitedList.length} sent
            </span>
          </div>
          <ul className="space-y-2">
            {invitedList.map((email) => (
              <li
                key={email}
                className="rounded-xl bg-[var(--ios-elevated-secondary)]/70 px-3.5 py-2.5 flex items-center justify-between text-[13px]"
              >
                <span className="text-[var(--ios-label)] truncate">{email}</span>
                <span className="text-[var(--ios-green)] font-semibold shrink-0">
                  Sent
                </span>
              </li>
            ))}
          </ul>
          <Link
            href="/challenges"
            className="inline-block text-[13px] font-semibold text-[var(--ios-accent)] hover:underline pt-1"
          >
            View Leaderboard →
          </Link>
        </section>
      </div>
    </div>
  );
}
