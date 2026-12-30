"use client";

import React, { useState } from "react";
import Image from "next/image";
import { SUBJECT_METADATA, DIFFICULTY_METADATA } from "@/lib/game/questions";
import { MATCH_LENGTHS, SPORT_CONFIGS } from "@/lib/game/rules";
import type { RoomPlayer, RoomState } from "@/lib/game/multiplayer-room";
import {
  SFCheckSealIcon,
  SFCopyIcon,
  SFCrownIcon,
  SFLinkIcon,
  SFPlayIcon,
  SFUsersIcon,
} from "@/components/icons/SFSymbols";

interface MultiplayerWaitingRoomProps {
  room: RoomState;
  localPlayerId: string;
  countdownSec: number | null;
  errorMessage: string | null;
  onToggleReady: () => void;
  onStartRace: () => void;
  onLeaveRoom: () => void;
}

/**
 * Orbital pin positions inside the radar stage so joined players fan out evenly
 * across both narrow mobile screens and wide desktop viewports without clipping.
 */
const PLAYER_PIN_POSITIONS: ReadonlyArray<{ top: string; left: string }> = [
  { top: "32%", left: "24%" },
  { top: "35%", left: "72%" },
  { top: "52%", left: "18%" },
  { top: "54%", left: "80%" },
  { top: "68%", left: "35%" },
  { top: "29%", left: "50%" },
  { top: "67%", left: "64%" },
  { top: "47%", left: "49%" },
];

const AVATAR_SRCS = ["/images/klash.png", "/images/mario.png"] as const;

function RacerHelmetAvatar({ player }: { player: RoomPlayer }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 64"
      className="h-full w-full"
    >
      <rect width="64" height="64" fill={player.colorHex} />
      <circle cx="32" cy="30" r="18" fill="#141517" />
      <path
        d="M16 28 C16 17, 48 17, 48 28 L48 33 L16 33 Z"
        fill={player.accentHex}
      />
      <rect x="20" y="25" width="24" height="8" rx="4" fill="#0B0D12" />
      <path d="M23 27 H36" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
      <text
        x="32"
        y="46"
        textAnchor="middle"
        fontSize="11"
        fontWeight="700"
        fill="#FFFFFF"
      >
        #{player.carNumber}
      </text>
    </svg>
  );
}

function PlayerPinAvatar({
  player,
  index,
}: {
  player: RoomPlayer;
  index: number;
}) {
  if (index < 2) {
    return (
      <div
        className="relative h-full w-full overflow-hidden rounded-full"
        style={{ backgroundColor: player.colorHex }}
      >
        <Image
          src={AVATAR_SRCS[index % AVATAR_SRCS.length]}
          alt=""
          fill
          sizes="56px"
          aria-hidden="true"
          className="object-contain object-bottom p-0.5"
        />
      </div>
    );
  }
  return <RacerHelmetAvatar player={player} />;
}

export function MultiplayerWaitingRoom({
  room,
  localPlayerId,
  countdownSec,
  errorMessage,
  onToggleReady,
  onStartRace,
  onLeaveRoom,
}: MultiplayerWaitingRoomProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const localPlayer = room.players.find((p) => p.id === localPlayerId);
  const isHost = room.hostId === localPlayerId;
  const enoughPlayers = room.players.length >= 2;
  const readyCount = room.players.filter((p) => p.isReady).length;
  const allReady = room.players.every((p) => p.isReady);
  const canStart = isHost && enoughPlayers && room.status === "waiting";
  const emptySlots = Math.max(0, room.settings.maxPlayers - room.players.length);

  const sportMeta = SPORT_CONFIGS[room.settings.discipline];
  const subjectMeta = SUBJECT_METADATA[room.settings.subject];
  const diffMeta = DIFFICULTY_METADATA[room.settings.difficulty];
  const lengthMeta = MATCH_LENGTHS[room.settings.matchLength];

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleCopyInviteLink = async () => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("room", room.code);
      await navigator.clipboard.writeText(url.toString());
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <section
      aria-label="Multiplayer Waiting Room"
      className="h-[min(72dvh,560px)] lg:h-[min(86dvh,720px)] max-h-[74dvh] lg:max-h-[88dvh] flex flex-col rounded-[28px] overflow-hidden border border-[var(--ios-glass-border)] bg-[#141517] ios-type-free"
    >
      {/* ==================== TOP RADAR MAP STAGE ==================== */}
      <div className="relative flex-1 min-h-[190px] w-full bg-[#141517] overflow-hidden select-none">
        {/* Subtle Architectural Track / Road Grid Lines */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 440"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <g
            fill="none"
            stroke="rgba(255,255,255,0.065)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M-40 110 Q180 140 310 60 T650 110" />
            <path d="M120 -30 L170 210 L85 470" />
            <path d="M-20 265 Q240 215 410 300 T640 245" />
            <path d="M425 -20 L380 230 L495 470" />
          </g>
          <g
            fill="none"
            stroke="rgba(255,255,255,0.05)"
            strokeWidth="1.5"
            strokeDasharray="6 10"
          >
            <path d="M-20 190 L620 190" />
            <path d="M300 -10 L300 450" />
          </g>
        </svg>

        {/* Concentric Radar Rings + Sweeping Cone */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[54%] -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
        >
          {/* Outer faint ring */}
          <div className="h-[220px] w-[220px] sm:h-[260px] sm:w-[260px] lg:h-[380px] lg:w-[380px] rounded-full border border-[#FFA365]/12 bg-[#FFA365]/[0.03]" />
          {/* Middle ring */}
          <div className="absolute h-[150px] w-[150px] sm:h-[180px] sm:w-[180px] lg:h-[260px] lg:w-[260px] rounded-full border border-[#FFA365]/18 bg-[#FFA365]/[0.045]" />
          {/* Inner ring */}
          <div className="absolute h-[84px] w-[84px] sm:h-[104px] sm:w-[104px] lg:h-[146px] lg:w-[146px] rounded-full border border-[#FFA365]/24 bg-[#FFA365]/[0.07]" />
          {/* Rotating radar sweep wedge */}
          <div
            className="animate-oxyain-radar absolute h-[220px] w-[220px] sm:h-[260px] sm:w-[260px] lg:h-[380px] lg:w-[380px] rounded-full"
            style={{
              background:
                "conic-gradient(from 0deg, rgba(255,163,101,0.26) 0deg, rgba(255,163,101,0.06) 58deg, transparent 84deg, transparent 360deg)",
            }}
          />
          {/* Central beacon dot */}
          <div className="relative z-10 h-6 w-6 rounded-full bg-white flex items-center justify-center">
            <span className="h-3 w-3 rounded-full bg-[#FFA365]" />
          </div>
        </div>

        {/* Floating Frosted Top Pill Bar */}
        <div className="relative z-20 px-3 pt-2.5 sm:px-4 sm:pt-3 lg:px-5 lg:pt-4">
          <div className="mx-auto max-w-[560px] rounded-full bg-white/[0.1] backdrop-blur-2xl border border-white/[0.14] px-2 py-1.5 flex items-center justify-between gap-2 text-white">
            <button
              type="button"
              onClick={onLeaveRoom}
              className="min-h-[40px] shrink-0 rounded-full bg-white/[0.12] hover:bg-[#FF453A]/25 hover:text-[#FFD1CE] px-3.5 text-[0.8125rem] font-medium text-white transition-colors cursor-pointer"
            >
              Leave
            </button>

            <div className="min-w-0 text-center">
              <p className="inline-flex items-center justify-center gap-1.5 text-[0.6875rem] font-medium text-white/75 leading-none">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FFA365] animate-pulse" />
                <span>Waiting Room</span>
              </p>
              <p className="mt-0.5 text-[0.8125rem] sm:text-[0.875rem] font-medium tracking-[-0.01em] text-white truncate">
                {sportMeta.title} · {room.players.length}/{room.settings.maxPlayers}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyCode()}
              aria-label={`Copy room code ${room.code}`}
              title="Copy room code"
              className="relative h-10 w-10 shrink-0 rounded-full bg-white text-[#111111] hover:bg-white/90 inline-flex items-center justify-center transition-transform duration-200 ios-spring active:scale-95 cursor-pointer"
            >
              {copiedCode ? (
                <SFCheckSealIcon className="w-4 h-4 text-[#187938]" />
              ) : (
                <SFCopyIcon className="w-4 h-4" />
              )}
              <span
                aria-hidden="true"
                className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full bg-[#FFA365] border-2 border-[#141517]"
              />
            </button>
          </div>
        </div>

        {/* Joined Player Avatar Pins with Name Inscriptions Underneath */}
        <ul aria-label="Joined players on radar" className="absolute inset-0 z-10 pointer-events-none">
          {room.players.map((player, index) => {
            const pos = PLAYER_PIN_POSITIONS[index % PLAYER_PIN_POSITIONS.length];
            const isYou = player.id === localPlayerId;
            const pillLabel = player.isHost
              ? "Host"
              : player.isReady
              ? "Ready"
              : "Joining";

            return (
              <li
                key={player.id}
                style={{ top: pos.top, left: pos.left }}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center animate-[oxyain-pop-in_280ms_cubic-bezier(0.22,1,0.36,1)]"
              >
                <div className="relative flex flex-col items-center">
                  {/* Status Tag Pill (top-right, matching reference yellow pill) */}
                  <span
                    className={`absolute -top-1.5 -right-6 z-20 inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-tight whitespace-nowrap ${
                      player.isHost || player.isReady
                        ? "bg-[#FFA365] text-[#111111]"
                        : "bg-[#1C1C1E]/92 border border-white/20 text-white/80"
                    }`}
                  >
                    {player.isHost && <SFCrownIcon className="w-2.5 h-2.5" />}
                    {pillLabel}
                  </span>

                  {/* Circular Avatar Frame */}
                  <div
                    className={`relative h-10 w-10 sm:h-11 sm:w-11 lg:h-14 lg:w-14 rounded-full p-[2.5px] ${
                      isYou ? "bg-[#FFA365]" : "bg-white"
                    }`}
                  >
                    <div className="h-full w-full overflow-hidden rounded-full bg-[#1C1C1E]">
                      <PlayerPinAvatar player={player} index={index} />
                    </div>
                  </div>

                  {/* Pin Pointer Triangle */}
                  <span
                    aria-hidden="true"
                    className={`-mt-[5px] h-3 w-3 rotate-45 rounded-[2px] ${
                      isYou ? "bg-[#FFA365]" : "bg-white"
                    }`}
                  />
                </div>

                {/* Small Name Inscription Underneath Avatar */}
                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-black/65 backdrop-blur-md border border-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white tracking-[-0.01em] max-w-[98px] truncate">
                  {isYou && (
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#FFA365]"
                    />
                  )}
                  <span className="truncate">{player.name}</span>
                </span>
              </li>
            );
          })}

          {/* Subtle Open Slot Pins */}
          {emptySlots > 0 &&
            Array.from({ length: Math.min(emptySlots, 3) }).map((_, i) => {
              const slotIdx = room.players.length + i;
              const pos = PLAYER_PIN_POSITIONS[slotIdx % PLAYER_PIN_POSITIONS.length];
              return (
                <li
                  key={`open-slot-${slotIdx}`}
                  style={{ top: pos.top, left: pos.left }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center opacity-55"
                >
                  <div className="h-9 w-9 sm:h-10 sm:w-10 lg:h-11 lg:w-11 rounded-full border border-dashed border-white/40 bg-black/25 flex items-center justify-center text-[11px] font-medium text-white/70 tabular-nums">
                    #{slotIdx + 1}
                  </div>
                  <span className="mt-1 rounded-full bg-black/45 px-2 py-0.5 text-[10px] font-normal text-white/60">
                    Waiting
                  </span>
                </li>
              );
            })}
        </ul>

        {/* Countdown Overlay */}
        {room.status === "starting" && countdownSec !== null && (
          <div
            role="status"
            aria-live="assertive"
            className="absolute inset-0 z-30 flex items-center justify-center bg-black/45 backdrop-blur-sm"
          >
            <div className="rounded-[26px] bg-[#141517]/95 border border-[#FFA365]/50 px-10 py-6 text-center text-white">
              <p className="text-[0.75rem] font-medium uppercase tracking-wider text-[#FFA365]">
                All racers locked in
              </p>
              <p className="mt-1 font-display text-[3rem] font-medium leading-none tabular-nums">
                {countdownSec > 0 ? countdownSec : "GO!"}
              </p>
            </div>
          </div>
        )}

        {/* Bottom Radar Corner Action Pills */}
        <div className="absolute inset-x-0 bottom-5 lg:bottom-8 z-20 px-3.5 sm:px-5 flex items-center justify-between pointer-events-none">
          <button
            type="button"
            onClick={() => void handleCopyInviteLink()}
            aria-label="Copy invite link"
            title="Copy invite link"
            className="pointer-events-auto h-10 lg:h-11 min-w-[44px] px-3 rounded-full bg-white/[0.14] hover:bg-white/[0.22] backdrop-blur-xl border border-white/[0.18] text-white inline-flex items-center justify-center gap-1.5 text-[12px] font-medium transition-transform duration-200 ios-spring active:scale-95 cursor-pointer"
          >
            <SFLinkIcon className="w-4 h-4 shrink-0" />
            <span className="hidden xs:inline">
              {copiedLink ? "Link Copied" : "Invite"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopyCode()}
            aria-label="Copy room code"
            title="Copy room code"
            className="pointer-events-auto h-10 lg:h-11 min-w-[44px] px-3.5 rounded-full bg-[#FFA365] hover:bg-[#FFB480] text-[#111111] inline-flex items-center justify-center gap-1.5 text-[12px] font-semibold transition-transform duration-200 ios-spring active:scale-95 cursor-pointer"
          >
            <SFCopyIcon className="w-4 h-4 shrink-0" />
            <span>{copiedCode ? "Copied" : room.code}</span>
          </button>
        </div>
      </div>

      {/* ==================== OVERLAPPING ROUNDED BOTTOM SHEET ==================== */}
      <div className="relative z-20 shrink-0 -mt-4 rounded-t-[24px] lg:rounded-t-[28px] bg-[var(--ios-elevated-card)] text-[var(--ios-label)] border-t border-[var(--ios-glass-border)] px-3.5 pt-2.5 pb-3.5 sm:px-5 sm:pb-4 lg:px-6 lg:pt-3 lg:pb-5 space-y-2.5 lg:space-y-3.5">
        <div
          aria-hidden="true"
          className="mx-auto h-1 w-10 rounded-full bg-[var(--ios-separator)]"
        />

        <div className="text-center space-y-0.5">
          <h2 className="font-display text-[1.0625rem] sm:text-[1.125rem] lg:text-[1.25rem] font-medium tracking-[-0.02em] text-[var(--ios-label)]">
            {enoughPlayers
              ? `${readyCount} of ${room.players.length} Racers Ready`
              : "Waiting for Racers"}
          </h2>
          <p className="text-[0.75rem] lg:text-[0.8125rem] text-[var(--ios-label-secondary)]">
            Share the code to invite friends into this lobby.
          </p>
        </div>

        {/* Race Summary Row (matching reference nearby card row) */}
        <div className="rounded-[20px] lg:rounded-[22px] bg-[var(--ios-elevated-secondary)]/75 border border-[var(--ios-glass-border)] px-3 py-2 lg:px-3.5 lg:py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 lg:gap-3 min-w-0">
            <span
              aria-hidden="true"
              className="inline-flex h-9 w-9 lg:h-11 lg:w-11 shrink-0 items-center justify-center rounded-full bg-[#FFA365]/22 text-[var(--ios-label)]"
            >
              <SFUsersIcon className="w-4 h-4 lg:w-5 lg:h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[0.875rem] lg:text-[0.9375rem] font-medium text-[var(--ios-label)] leading-snug truncate">
                {sportMeta.title}
              </p>
              <p className="text-[0.75rem] text-[var(--ios-label-secondary)] truncate">
                {subjectMeta.label} · {diffMeta.label} · {lengthMeta.shortLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleCopyCode()}
            aria-label={`Copy room code ${room.code}`}
            className="shrink-0 rounded-full bg-[var(--ios-pill-active-bg)] text-[var(--ios-pill-active-fg)] px-3 py-1.5 font-mono text-[0.75rem] lg:text-[0.8125rem] font-medium tracking-[0.14em] select-all cursor-pointer transition-transform active:scale-95"
          >
            {room.code}
          </button>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-2xl bg-[var(--ios-red)]/12 border border-[var(--ios-red)]/35 px-3.5 py-2 text-[0.8125rem] font-medium text-[var(--ios-red)]"
          >
            {errorMessage}
          </div>
        )}

        {/* Action Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 lg:gap-3 pt-0.5">
          <p className="text-[0.75rem] lg:text-[0.8125rem] text-[var(--ios-label-secondary)] text-center sm:text-left">
            {!enoughPlayers
              ? "Waiting for at least 1 more player to join."
              : isHost
              ? allReady
                ? "Everyone is ready — launch when you are."
                : "You can start now or wait for everyone to ready up."
              : localPlayer?.isReady
              ? "Waiting for the host to start the race."
              : "Tap Mark Ready when you are set."}
          </p>

          <div
            className={`${
              isHost && localPlayer
                ? "grid grid-cols-2 sm:flex sm:items-center"
                : "flex flex-col xs:flex-row items-stretch xs:items-center"
            } gap-2 shrink-0`}
          >
            {localPlayer && (
              <button
                type="button"
                disabled={room.status !== "waiting"}
                onClick={onToggleReady}
                className={`ios-touch inline-flex items-center justify-center gap-1.5 rounded-full px-4 sm:px-5 min-h-[44px] lg:min-h-[46px] text-[0.875rem] lg:text-[0.9375rem] font-medium transition-transform duration-200 ios-spring active:scale-95 disabled:opacity-50 cursor-pointer whitespace-nowrap ${
                  localPlayer.isReady
                    ? "bg-[var(--ios-green)]/15 text-[var(--ios-green)] border border-[var(--ios-green)]/35"
                    : "bg-[var(--ios-elevated-secondary)] text-[var(--ios-label)] border border-[var(--ios-glass-border)]"
                }`}
              >
                <SFCheckSealIcon className="w-4 h-4 shrink-0" />
                <span>{localPlayer.isReady ? "Ready" : "Mark Ready"}</span>
              </button>
            )}

            {isHost && (
              <button
                type="button"
                disabled={!canStart}
                onClick={onStartRace}
                className="oxyain-btn-play ios-touch disabled:opacity-45 disabled:cursor-not-allowed min-h-[44px] lg:min-h-[46px] text-[0.875rem] lg:text-[0.9375rem] px-5 sm:px-7 cursor-pointer whitespace-nowrap"
              >
                <SFPlayIcon className="w-4 h-4 shrink-0" />
                <span>Start Race</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
