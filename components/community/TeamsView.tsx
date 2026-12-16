"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ApiError, classroomsApi, type ApiClassroom } from "@/lib/api";
import { useOxyain } from "@/components/providers/OxyainProvider";
import {
  SFBooksIcon,
  SFCheckSealIcon,
  SFUsersIcon,
} from "@/components/icons/SFSymbols";

const SAMPLE_ROOMS: ApiClassroom[] = [];

export function TeamsView() {
  const { user, offlineSimulated } = useOxyain();
  const [rooms, setRooms] = useState<ApiClassroom[]>(SAMPLE_ROOMS);
  const [roomCode, setRoomCode] = useState("");
  const [joinedCode, setJoinedCode] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [createdRoom, setCreatedRoom] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (offlineSimulated) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await classroomsApi.list();
        if (!cancelled && res.classrooms.length > 0) {
          setRooms(res.classrooms);
        }
      } catch {
        // Fallback to sample rooms
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [offlineSimulated]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = roomCode.trim().toUpperCase();
    if (!cleaned) return;
    setJoinError(null);

    if (offlineSimulated) {
      setJoinedCode(cleaned);
      setRoomCode("");
      return;
    }

    try {
      const res = await classroomsApi.join(cleaned);
      setJoinedCode(res.classroom.code);
      setRooms((prev) =>
        prev.map((r) => (r.code === res.classroom.code ? res.classroom : r))
      );
      setRoomCode("");
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setJoinError(err.message);
      } else {
        setJoinedCode(cleaned);
        setRoomCode("");
      }
    }
  };

  const handleCreateRoom = async () => {
    if (offlineSimulated || !user.isSignedIn) {
      setCreatedRoom("OXY-529");
      return;
    }
    setCreating(true);
    try {
      const res = await classroomsApi.create();
      setCreatedRoom(res.classroom.code);
      setRooms((prev) => [res.classroom, ...prev]);
    } catch {
      setCreatedRoom("OXY-529");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] sm:text-[34px] font-bold tracking-tight text-[var(--ios-label)] leading-tight">
          School Teams
        </h1>
        <p className="mt-1 text-[14px] sm:text-[16px] text-[var(--ios-label-secondary)]">
          Join a live classroom room or host a shared study deck.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 space-y-3">
          <h2 className="text-[18px] font-bold text-[var(--ios-label)]">
            Join with Room Code
          </h2>
          <form onSubmit={handleJoin} className="flex flex-col xs:flex-row gap-2.5">
            <input
              type="text"
              value={roomCode}
              onChange={(e) => {
                setRoomCode(e.target.value);
                if (joinError) setJoinError(null);
              }}
              placeholder="e.g. OXY-408"
              aria-label="Classroom code"
              className="flex-1 min-h-[44px] rounded-xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] px-3.5 text-[14px] font-mono text-[var(--ios-label)] placeholder:text-[var(--ios-label-tertiary)] focus:outline-none focus:border-[var(--ios-accent)]"
            />
            <button
              type="submit"
              className="ios-touch rounded-xl bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold text-[14px] px-5 py-2.5 cursor-pointer"
            >
              Join
            </button>
          </form>
          {joinError && (
            <p role="alert" className="text-[13px] font-medium text-[var(--ios-red)]">
              {joinError}
            </p>
          )}
          {joinedCode && (
            <p className="text-[13px] font-semibold text-[var(--ios-green)] flex items-center gap-1.5">
              <SFCheckSealIcon className="w-4 h-4" />
              Joined room {joinedCode}
            </p>
          )}
        </section>

        <section className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <SFBooksIcon className="w-5 h-5 text-[var(--ios-accent)]" />
            <h2 className="text-[18px] font-bold text-[var(--ios-label)]">
              Host a Classroom Deck
            </h2>
          </div>
          <p className="text-[13px] text-[var(--ios-label-secondary)]">
            Generate a live code so students can compete across phones and
            desktops.
          </p>
          <button
            type="button"
            disabled={creating}
            onClick={() => void handleCreateRoom()}
            className="ios-touch rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] disabled:opacity-60 text-white font-semibold text-[14px] px-5 py-2.5 cursor-pointer"
          >
            {creating
              ? "Creating..."
              : createdRoom
                ? `Room Ready: ${createdRoom}`
                : "Create Live Room"}
          </button>
        </section>
      </div>

      <section className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <SFUsersIcon className="w-5 h-5 text-[var(--ios-accent)]" />
          <h2 className="text-[18px] font-bold text-[var(--ios-label)]">
            Active Classrooms
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {rooms.length === 0 ? (
            <p className="sm:col-span-3 rounded-2xl bg-[var(--ios-elevated-secondary)]/50 border border-[var(--ios-glass-border)] p-6 text-center text-[13px] text-[var(--ios-label-secondary)]">
              No active classrooms yet. Sign in to create a live room or join with a code.
            </p>
          ) : (
            rooms.map((room) => (
            <Link
              key={room.code}
              href={`/games/${room.gameSlug}`}
              className="rounded-2xl bg-[var(--ios-elevated-secondary)]/65 hover:bg-[var(--ios-elevated-secondary)] border border-[var(--ios-glass-border)] p-4 flex flex-col justify-between gap-3 transition-colors"
            >
              <div>
                <span className="text-[11px] font-mono font-bold text-[var(--ios-accent)]">
                  {room.code}
                </span>
                <h3 className="mt-1 text-[15px] font-bold text-[var(--ios-label)]">
                  {room.title}
                </h3>
                <p className="text-[12px] text-[var(--ios-label-secondary)] mt-0.5">
                  Host: {room.host}
                </p>
              </div>
              <div className="flex items-center justify-between text-[12px] font-semibold">
                <span className="text-[var(--ios-label-tertiary)]">
                  {room.members} learners
                </span>
                <span className="text-[var(--ios-accent)]">Enter →</span>
              </div>
            </Link>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
