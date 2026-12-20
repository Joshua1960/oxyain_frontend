"use client";

import React, { useState } from "react";
import { SUBJECT_METADATA, DIFFICULTY_METADATA } from "@/lib/game/questions";
import { MATCH_LENGTHS, SPORT_CONFIGS } from "@/lib/game/rules";
import type { RoomState } from "@/lib/game/multiplayer-room";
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
      className="rounded-[28px] border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-4 xs:p-5 sm:p-7 shadow-[inset_0_1px_0_var(--ios-glass-highlight),0_16px_48px_rgba(0,0,0,0.22)] space-y-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--ios-separator)]">
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-2 text-[0.75rem] font-semibold uppercase tracking-wider text-[var(--ios-accent)]">
            <span className="h-2 w-2 rounded-full bg-[var(--ios-green)] animate-pulse" />
            <span>Waiting Room · {room.players.length}/{room.settings.maxPlayers} Players</span>
          </div>
          <h2 className="text-[1.375rem] sm:text-[1.625rem] font-bold tracking-tight text-[var(--ios-label)] truncate">
            {sportMeta.title}
          </h2>
          <p className="text-[0.875rem] text-[var(--ios-label-secondary)]">
            {subjectMeta.label} · {diffMeta.label} · {lengthMeta.shortLabel}
          </p>
        </div>

        <button
          type="button"
          onClick={onLeaveRoom}
          className="ios-touch inline-flex items-center justify-center rounded-full bg-[var(--ios-elevated-secondary)] hover:bg-[var(--ios-red)]/15 hover:text-[var(--ios-red)] text-[var(--ios-label-secondary)] px-4 text-[0.875rem] font-semibold transition-colors cursor-pointer shrink-0"
        >
          Leave Room
        </button>
      </div>

      {/* Shareable Room Code Card */}
      <div className="rounded-[22px] bg-[linear-gradient(125deg,#0B63C7_0%,#0B3573_55%,#091E3C_100%)] border border-white/15 p-4 sm:p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
        <div className="space-y-0.5">
          <p className="text-[0.75rem] font-semibold uppercase tracking-wider text-white/70">
            Room Code
          </p>
          <p
            aria-label={`Room code ${room.code.split("").join(" ")}`}
            className="font-mono text-[2rem] sm:text-[2.25rem] font-extrabold tracking-[0.22em] leading-none text-white select-all"
          >
            {room.code}
          </p>
          <p className="text-[0.75rem] text-white/70 pt-1">
            Share this code or open the invite link in another tab or window to join.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-col gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleCopyCode()}
            className="ios-touch flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-full bg-white text-[#0B3573] hover:bg-white/90 px-4 text-[0.875rem] font-bold transition-transform duration-200 ios-spring active:scale-95 cursor-pointer"
          >
            <SFCopyIcon className="w-4 h-4" />
            <span>{copiedCode ? "Code Copied" : "Copy Code"}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleCopyInviteLink()}
            className="ios-touch flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white px-4 text-[0.875rem] font-semibold transition-transform duration-200 ios-spring active:scale-95 cursor-pointer"
          >
            <SFLinkIcon className="w-4 h-4" />
            <span>{copiedLink ? "Link Copied" : "Copy Link"}</span>
          </button>
        </div>
      </div>

      {/* Countdown Banner */}
      {room.status === "starting" && countdownSec !== null && (
        <div
          role="status"
          aria-live="assertive"
          className="rounded-[20px] bg-[var(--ios-accent)] text-white p-5 text-center shadow-[0_12px_32px_rgba(10,132,255,0.4)]"
        >
          <p className="text-[0.8125rem] font-semibold uppercase tracking-wider text-white/80">
            All racers locked in
          </p>
          <p className="mt-1 font-display text-[2.5rem] font-extrabold leading-none tabular-nums">
            {countdownSec > 0 ? countdownSec : "GO!"}
          </p>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-2xl bg-[var(--ios-red)]/12 border border-[var(--ios-red)]/35 px-4 py-3 text-[0.875rem] font-medium text-[var(--ios-red)]"
        >
          {errorMessage}
        </div>
      )}

      {/* Inset Grouped Player Roster */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-[0.8125rem] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)] flex items-center gap-1.5">
            <SFUsersIcon className="w-4 h-4" />
            <span>Lobby Roster</span>
          </h3>
          <span className="text-[0.8125rem] text-[var(--ios-label-secondary)] tabular-nums">
            {room.players.filter((p) => p.isReady).length}/{room.players.length} ready
          </span>
        </div>

        <ul className="rounded-[20px] bg-[var(--ios-elevated-secondary)]/55 border border-[var(--ios-glass-border)] overflow-hidden">
          {room.players.map((player, index) => {
            const isYou = player.id === localPlayerId;
            return (
              <li
                key={player.id}
                className={`flex items-center gap-3 px-3.5 min-h-[60px] ${
                  index > 0 ? "border-t border-[var(--ios-separator)]" : ""
                } ${isYou ? "bg-[var(--ios-accent-tint)]/55" : ""}`}
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-[0.875rem] font-extrabold tabular-nums border border-white/20 shadow-sm"
                  style={{
                    backgroundColor: player.colorHex,
                    color: player.accentHex,
                  }}
                >
                  #{player.carNumber}
                </span>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[0.9375rem] font-semibold text-[var(--ios-label)] truncate">
                      {player.name}
                    </span>
                    {isYou && (
                      <span className="shrink-0 rounded-full bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-2 py-0.5 text-[0.6875rem] font-semibold text-[var(--ios-label-secondary)]">
                        You
                      </span>
                    )}
                    {player.isHost && (
                      <span className="inline-flex items-center gap-1 shrink-0 rounded-full bg-[var(--ios-orange)]/15 text-[var(--ios-orange)] px-2 py-0.5 text-[0.6875rem] font-semibold">
                        <SFCrownIcon className="w-3 h-3" />
                        Host
                      </span>
                    )}
                  </div>
                  <p className="text-[0.75rem] text-[var(--ios-label-tertiary)]">
                    Lane {index + 1}
                  </p>
                </div>

                <span
                  className={`shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[0.75rem] font-semibold ${
                    player.isReady
                      ? "bg-[var(--ios-green)]/15 text-[var(--ios-green)]"
                      : "bg-[var(--ios-elevated)] text-[var(--ios-label-tertiary)]"
                  }`}
                >
                  {player.isReady && <SFCheckSealIcon className="w-3.5 h-3.5" />}
                  {player.isReady ? "Ready" : "Joining"}
                </span>
              </li>
            );
          })}

          {emptySlots > 0 &&
            Array.from({ length: Math.min(emptySlots, 3) }).map((_, i) => (
              <li
                key={`empty-${i}`}
                className="flex items-center gap-3 px-3.5 min-h-[54px] border-t border-dashed border-[var(--ios-separator)] text-[var(--ios-label-tertiary)]"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-dashed border-[var(--ios-separator)] text-[0.75rem] font-semibold tabular-nums"
                >
                  #{room.players.length + i + 1}
                </span>
                <span className="text-[0.875rem]">Waiting for player to join…</span>
              </li>
            ))}

          {emptySlots > 3 && (
            <li className="px-4 py-2.5 border-t border-dashed border-[var(--ios-separator)] text-[0.8125rem] text-[var(--ios-label-tertiary)] text-center">
              +{emptySlots - 3} more open slot{emptySlots - 3 > 1 ? "s" : ""}
            </li>
          )}
        </ul>
      </div>

      {/* Action Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[var(--ios-separator)]">
        <p className="text-[0.8125rem] text-[var(--ios-label-secondary)]">
          {!enoughPlayers
            ? "Waiting for at least 1 more player to join before launching."
            : isHost
            ? allReady
              ? "Everyone is ready — launch when you are!"
              : "You can start once all players are ready (or launch anyway)."
            : localPlayer?.isReady
            ? "Waiting for the host to launch the race."
            : "Tap Ready when you are set to race."}
        </p>

        <div className="flex flex-col xs:flex-row items-stretch xs:items-center gap-2 shrink-0">
          {localPlayer && (
            <button
              type="button"
              disabled={room.status !== "waiting"}
              onClick={onToggleReady}
              className={`ios-touch inline-flex items-center justify-center gap-1.5 rounded-full px-5 text-[0.9375rem] font-semibold transition-transform duration-200 ios-spring active:scale-95 disabled:opacity-50 cursor-pointer ${
                localPlayer.isReady
                  ? "bg-[var(--ios-green)]/15 text-[var(--ios-green)] border border-[var(--ios-green)]/35"
                  : "bg-[var(--ios-accent-tint)] text-[var(--ios-accent)] border border-[var(--ios-accent)]/35"
              }`}
            >
              <SFCheckSealIcon className="w-4 h-4" />
              <span>{localPlayer.isReady ? "Ready" : "Mark Ready"}</span>
            </button>
          )}

          {isHost && (
            <button
              type="button"
              disabled={!canStart}
              onClick={onStartRace}
              className="ios-touch inline-flex items-center justify-center gap-2 rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] disabled:opacity-45 disabled:cursor-not-allowed text-white font-bold text-[0.9375rem] px-7 shadow-[0_10px_28px_rgba(10,132,255,0.35)] transition-transform duration-200 ios-spring active:scale-95 cursor-pointer"
            >
              <SFPlayIcon className="w-4 h-4" />
              <span>Start Race</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
