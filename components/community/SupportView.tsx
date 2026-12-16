"use client";

import React, { useState } from "react";
import { supportApi } from "@/lib/api";
import { useOxyain } from "@/components/providers/OxyainProvider";
import {
  SFChatBubbleIcon,
  SFCheckSealIcon,
  SFInfoCircleIcon,
} from "@/components/icons/SFSymbols";

interface TutorMessage {
  id: string;
  sender: "tutor" | "user";
  text: string;
}

const QUICK_TOPICS = [
  {
    label: "Mental math shortcut",
    reply:
      "To multiply by 15 mentally, multiply by 10 then add half of that result. For 14 × 15: 140 + 70 = 210.",
  },
  {
    label: "Memory Matrix tip",
    reply:
      "Group glowing tiles into simple shapes (an L, triangle, or line) instead of memorizing individual coordinates.",
  },
  {
    label: "Host a classroom",
    reply:
      "Open School Teams in the sidebar and click Create Live Room to share an instant join code with students.",
  },
];

export function SupportView() {
  const { offlineSimulated } = useOxyain();
  const [messages, setMessages] = useState<TutorMessage[]>([
    {
      id: "init",
      sender: "tutor",
      text: "Hi! Ask a study question or pick a quick hint below.",
    },
  ]);
  const [draft, setDraft] = useState("");
  const [ticketTopic, setTicketTopic] = useState("");
  const [ticketDetails, setTicketDetails] = useState("");
  const [ticketSubmitting, setTicketSubmitting] = useState(false);
  const [ticketSent, setTicketSent] = useState(false);

  const sendMessage = async (text: string, customReply?: string) => {
    const clean = text.trim();
    if (!clean) return;
    setDraft("");

    setMessages((prev) => [
      ...prev,
      { id: `u-${prev.length}`, sender: "user", text: clean },
    ]);

    let replyText =
      customReply ||
      "Great question! Try breaking the challenge into smaller steps, or test your pacing in Practice mode first.";

    if (!offlineSimulated && !customReply) {
      try {
        const res = await supportApi.sendTutorMessage(clean);
        replyText = res.reply.text;
      } catch {
        // Keep local fallback reply
      }
    }

    setMessages((prev) => [
      ...prev,
      { id: `t-${prev.length}`, sender: "tutor", text: replyText },
    ]);
  };

  const handleTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketTopic.trim() || !ticketDetails.trim()) return;
    setTicketSubmitting(true);
    try {
      if (!offlineSimulated) {
        await supportApi.createTicket({
          topic: ticketTopic.trim(),
          details: ticketDetails.trim(),
        });
      }
      setTicketTopic("");
      setTicketDetails("");
      setTicketSent(true);
    } catch {
      setTicketSent(true);
    } finally {
      setTicketSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] sm:text-[34px] font-bold tracking-tight text-[var(--ios-label)] leading-tight">
          Live Tutor &amp; Support
        </h1>
        <p className="mt-1 text-[14px] sm:text-[16px] text-[var(--ios-label-secondary)]">
          Quick study hints, strategy guidance, and account help.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Interactive Messages-style Tutor Thread */}
        <section className="lg:col-span-7 rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4 sm:p-5 flex flex-col justify-between gap-4 min-h-[360px]">
          <div className="flex items-center gap-2 pb-3 border-b border-[var(--ios-separator)]">
            <SFChatBubbleIcon className="w-5 h-5 text-[var(--ios-accent)]" />
            <h2 className="text-[16px] font-bold text-[var(--ios-label)]">
              Study Assistant
            </h2>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[280px] pr-1">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${
                  m.sender === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed ${
                    m.sender === "user"
                      ? "bg-[var(--ios-accent)] text-white"
                      : "bg-[var(--ios-elevated-secondary)] text-[var(--ios-label)]"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[var(--ios-separator)]">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TOPICS.map((t) => (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => void sendMessage(t.label, t.reply)}
                  className="rounded-full bg-[var(--ios-tag-bg)] hover:bg-[var(--ios-accent-tint)] hover:text-[var(--ios-accent)] px-3 py-1.5 text-[12px] font-medium text-[var(--ios-tag-text)] transition-colors cursor-pointer"
                >
                  {t.label}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(draft);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Ask a study or app question..."
                aria-label="Tutor prompt"
                className="flex-1 min-h-[44px] rounded-xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-3.5 text-[14px] text-[var(--ios-label)] placeholder:text-[var(--ios-label-tertiary)] focus:outline-none focus:border-[var(--ios-accent)]"
              />
              <button
                type="submit"
                className="ios-touch rounded-xl bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold text-[14px] px-4 cursor-pointer"
              >
                Send
              </button>
            </form>
          </div>
        </section>

        {/* Direct Support Ticket */}
        <section className="lg:col-span-5 rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <SFInfoCircleIcon className="w-5 h-5 text-[var(--ios-accent)]" />
            <h2 className="text-[17px] font-bold text-[var(--ios-label)]">
              Direct Support
            </h2>
          </div>

          {ticketSent ? (
            <div className="rounded-2xl bg-[var(--ios-green)]/15 border border-[var(--ios-green)]/40 p-4 space-y-2">
              <p className="text-[14px] font-bold text-[var(--ios-green)] flex items-center gap-1.5">
                <SFCheckSealIcon className="w-4 h-4" />
                Request Sent
              </p>
              <p className="text-[13px] text-[var(--ios-label-secondary)]">
                Our team will reply to your account email shortly.
              </p>
              <button
                type="button"
                onClick={() => setTicketSent(false)}
                className="text-[13px] font-semibold text-[var(--ios-accent)] cursor-pointer"
              >
                New Request
              </button>
            </div>
          ) : (
            <form onSubmit={handleTicketSubmit} className="space-y-3">
              <input
                type="text"
                required
                value={ticketTopic}
                onChange={(e) => setTicketTopic(e.target.value)}
                placeholder="Topic (e.g. Classroom setup)"
                aria-label="Support topic"
                className="w-full min-h-[44px] rounded-xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-3.5 text-[14px] text-[var(--ios-label)] placeholder:text-[var(--ios-label-tertiary)] focus:outline-none focus:border-[var(--ios-accent)]"
              />
              <textarea
                rows={4}
                required
                value={ticketDetails}
                onChange={(e) => setTicketDetails(e.target.value)}
                placeholder="Describe how we can help..."
                aria-label="Support details"
                className="w-full rounded-xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] p-3.5 text-[14px] text-[var(--ios-label)] placeholder:text-[var(--ios-label-tertiary)] focus:outline-none focus:border-[var(--ios-accent)]"
              />
              <button
                type="submit"
                disabled={ticketSubmitting}
                className="ios-touch w-full rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] disabled:opacity-60 text-white font-semibold text-[14px] py-2.5 cursor-pointer"
              >
                {ticketSubmitting ? "Submitting..." : "Submit Request"}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
