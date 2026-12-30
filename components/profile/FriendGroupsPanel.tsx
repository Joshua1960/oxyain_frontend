"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { clampInt, parseFriendGroups, sanitizeText } from "@/lib/validation";
import {
  SFCheckSealIcon,
  SFCopyIcon,
  SFTrophyIcon,
  SFUsersIcon,
} from "@/components/icons/SFSymbols";

interface FriendMember {
  id: string;
  name: string;
  xp: number;
  isSelf?: boolean;
}

interface FriendGroup {
  id: string;
  name: string;
  code: string;
  createdAt: string;
  members: FriendMember[];
}

const STORAGE_KEY = "oxyain_friend_groups_v1";

const RANK_COLORS = [
  "#FDE047",
  "#F3D5FF",
  "#CCFCE0",
  "#D8F3FF",
  "#FFD8BE",
] as const;

function generateSquadCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `OXY-${suffix}`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function saveGroups(groups: FriendGroup[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(groups));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function FriendGroupsPanel() {
  const { user } = useOxyain();
  const [hydrated, setHydrated] = useState(false);
  const [groups, setGroups] = useState<FriendGroup[]>([]);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);

  const [newGroupName, setNewGroupName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [friendName, setFriendName] = useState("");
  const [friendXp, setFriendXp] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = parseFriendGroups(JSON.parse(raw) as unknown);
        if (parsed.length > 0) {
          queueMicrotask(() => {
            setGroups(parsed);
            setActiveGroupId(parsed[0]?.id ?? null);
          });
        }
      }
    } catch {
      // Ignore invalid JSON
    } finally {
      queueMicrotask(() => setHydrated(true));
    }
  }, []);

  const persist = (next: FriendGroup[], nextActiveId?: string | null) => {
    setGroups(next);
    saveGroups(next);
    if (nextActiveId !== undefined) {
      setActiveGroupId(nextActiveId);
    }
  };

  const activeGroup = useMemo(
    () => groups.find((g) => g.id === activeGroupId) ?? groups[0] ?? null,
    [groups, activeGroupId],
  );

  // Sync the signed-in / current player's live XP and display name into the ranked leaderboard
  const rankedMembers = useMemo(() => {
    if (!activeGroup) return [];
    const selfName = user.isSignedIn ? user.name : "You";
    const synced = activeGroup.members.map((m) =>
      m.isSelf ? { ...m, name: selfName, xp: user.xp } : m,
    );
    return [...synced].sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name));
  }, [activeGroup, user.isSignedIn, user.name, user.xp]);

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = sanitizeText(newGroupName, 32);
    if (!trimmed) {
      setStatusMessage("Enter a group name to create your squad.");
      return;
    }

    const id = `grp-${Date.now()}`;
    const code = generateSquadCode();
    const group: FriendGroup = {
      id,
      name: trimmed,
      code,
      createdAt: new Date().toISOString(),
      members: [
        {
          id: "self",
          name: user.isSignedIn ? user.name : "You",
          xp: user.xp,
          isSelf: true,
        },
      ],
    };

    persist([group, ...groups], id);
    setNewGroupName("");
    setStatusMessage(`Created "${trimmed}" with invite code ${code}.`);
  };

  const handleJoinGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = sanitizeText(joinCode, 16)
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, "");
    if (normalized.length < 4) {
      setStatusMessage("Enter a valid friend group code.");
      return;
    }

    const existing = groups.find((g) => g.code.toUpperCase() === normalized);
    if (existing) {
      setActiveGroupId(existing.id);
      setJoinCode("");
      setStatusMessage(`Switched to "${existing.name}" (${existing.code}).`);
      return;
    }

    const id = `grp-${Date.now()}`;
    const joined: FriendGroup = {
      id,
      name: `Squad ${normalized}`,
      code: normalized,
      createdAt: new Date().toISOString(),
      members: [
        {
          id: "self",
          name: user.isSignedIn ? user.name : "You",
          xp: user.xp,
          isSelf: true,
        },
      ],
    };

    persist([joined, ...groups], id);
    setJoinCode("");
    setStatusMessage(`Joined squad ${normalized}. Add friends to track rankings together.`);
  };

  const handleAddFriend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup) return;
    const trimmed = sanitizeText(friendName, 32);
    if (!trimmed) {
      setStatusMessage("Enter your friend's name first.");
      return;
    }
    const parsedXp = clampInt(friendXp, 0, 100_000, 0);
    const newMember: FriendMember = {
      id: `mem-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: trimmed,
      xp: parsedXp,
    };

    const next = groups.map((g) =>
      g.id === activeGroup.id
        ? { ...g, members: [...g.members, newMember] }
        : g,
    );
    persist(next);
    setFriendName("");
    setFriendXp("");
    setStatusMessage(`Added ${trimmed} to "${activeGroup.name}".`);
  };

  const handleRemoveFriend = (memberId: string) => {
    if (!activeGroup) return;
    const next = groups.map((g) =>
      g.id === activeGroup.id
        ? { ...g, members: g.members.filter((m) => m.id !== memberId) }
        : g,
    );
    persist(next);
  };

  const handleDeleteGroup = (groupId: string) => {
    const next = groups.filter((g) => g.id !== groupId);
    persist(next, next[0]?.id ?? null);
    setStatusMessage("Group removed.");
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setStatusMessage(`Invite code: ${code}`);
    }
  };

  return (
    <section
      aria-labelledby="friend-groups-heading"
      className="rounded-[26px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4 sm:p-6 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--ios-accent)]/16 text-[var(--ios-accent)]">
            <SFUsersIcon className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <h2
              id="friend-groups-heading"
              className="font-display text-[1.1875rem] sm:text-[1.375rem] font-medium tracking-[-0.025em] text-[var(--ios-label)] leading-tight"
            >
              Friends Groups
            </h2>
            <p className="text-[0.8125rem] sm:text-[0.875rem] text-[var(--ios-label-secondary)]">
              Create a squad, add friends, and compete on your own leaderboard.
            </p>
          </div>
        </div>

        <Link
          href="/play"
          className="oxyain-btn-primary ios-touch px-5 text-[0.875rem] shrink-0"
        >
          Compete in 3D Race
        </Link>
      </div>

      {/* Create & Join Forms */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <form
          onSubmit={handleCreateGroup}
          className="flex items-center gap-2 rounded-2xl bg-[var(--ios-elevated-secondary)]/70 border border-[var(--ios-glass-border)] p-2"
        >
          <input
            type="text"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            placeholder="New group name (e.g. Math Legends)"
            aria-label="New friend group name"
            maxLength={36}
            className="flex-1 min-w-0 bg-transparent px-2.5 py-2 text-[1rem] sm:text-[0.875rem] text-[var(--ios-label)] placeholder:text-[var(--ios-label-tertiary)] focus:outline-none"
          />
          <button
            type="submit"
            className="oxyain-btn-primary min-h-[44px] px-4 text-[0.875rem] shrink-0 cursor-pointer"
          >
            Create
          </button>
        </form>

        <form
          onSubmit={handleJoinGroup}
          className="flex items-center gap-2 rounded-2xl bg-[var(--ios-elevated-secondary)]/70 border border-[var(--ios-glass-border)] p-2"
        >
          <input
            type="text"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            placeholder="Join with code (e.g. OXY-4K9M)"
            aria-label="Friend group invite code"
            maxLength={12}
            className="flex-1 min-w-0 bg-transparent px-2.5 py-2 text-[1rem] sm:text-[0.875rem] font-mono uppercase text-[var(--ios-label)] placeholder:text-[var(--ios-label-tertiary)] placeholder:font-sans placeholder:normal-case focus:outline-none"
          />
          <button
            type="submit"
            className="oxyain-btn-secondary min-h-[44px] px-4 text-[0.875rem] shrink-0 cursor-pointer"
          >
            Join
          </button>
        </form>
      </div>

      {statusMessage && (
        <p
          role="status"
          aria-live="polite"
          className="text-[0.8125rem] font-medium text-[var(--ios-accent)] px-1"
        >
          {statusMessage}
        </p>
      )}

      {/* Group Selector Pills */}
      {hydrated && groups.length > 0 && (
        <div
          role="tablist"
          aria-label="Your friend groups"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
        >
          {groups.map((group) => {
            const active = activeGroup?.id === group.id;
            return (
              <button
                key={group.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveGroupId(group.id)}
                className={`min-h-[44px] shrink-0 rounded-full px-4 text-[0.875rem] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-[var(--ios-accent)] text-[var(--ios-accent-ink)] border-[var(--ios-accent)]"
                    : "bg-[var(--ios-elevated-secondary)] text-[var(--ios-label-secondary)] border-[var(--ios-glass-border)] hover:text-[var(--ios-label)]"
                }`}
              >
                {group.name} ({group.members.length})
              </button>
            );
          })}
        </div>
      )}

      {/* Active Group Leaderboard */}
      {!hydrated ? (
        <div className="py-6 text-center text-[0.875rem] text-[var(--ios-label-secondary)]">
          Loading friend groups…
        </div>
      ) : !activeGroup ? (
        <div className="rounded-2xl bg-[var(--ios-elevated-secondary)]/55 border border-[var(--ios-glass-border)] px-4 py-8 text-center space-y-1.5">
          <p className="text-[0.9375rem] font-bold text-[var(--ios-label)]">
            No friend groups yet
          </p>
          <p className="text-[0.8125rem] text-[var(--ios-label-secondary)] max-w-sm mx-auto">
            Create your first group above to get a shareable code and build a private leaderboard with friends.
          </p>
        </div>
      ) : (
        <div className="rounded-[22px] bg-[var(--ios-elevated-secondary)]/75 border border-[var(--ios-glass-border)] p-4 sm:p-5 text-[var(--ios-label)] space-y-4">
          {/* Active Group Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--ios-separator)]">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2">
                <SFTrophyIcon className="w-4 h-4 text-[#FBBF24] shrink-0" />
                <h3 className="font-display text-[1.0625rem] sm:text-[1.1875rem] font-medium tracking-[-0.015em] truncate">
                  {activeGroup.name} Leaderboard
                </h3>
              </div>
              <p className="text-[0.75rem] text-[var(--ios-label-secondary)]">
                Invite Code:{" "}
                <strong className="font-mono font-medium text-[var(--ios-label)] tracking-wider">
                  {activeGroup.code}
                </strong>
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleCopyCode(activeGroup.code)}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-[var(--ios-elevated-card)] hover:bg-[var(--ios-elevated-card-hover)] border border-[var(--ios-glass-border)] px-3.5 text-[0.8125rem] font-medium text-[var(--ios-label)] cursor-pointer"
              >
                {copiedCode ? (
                  <SFCheckSealIcon className="w-4 h-4 text-[var(--ios-green)]" />
                ) : (
                  <SFCopyIcon className="w-4 h-4" />
                )}
                <span>{copiedCode ? "Copied" : "Copy Code"}</span>
              </button>
              <button
                type="button"
                onClick={() => handleDeleteGroup(activeGroup.id)}
                className="min-h-[44px] inline-flex items-center rounded-full bg-[var(--ios-elevated-card)] hover:bg-[var(--ios-red)]/12 border border-[var(--ios-glass-border)] px-3.5 text-[0.8125rem] font-medium text-[var(--ios-red)] cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>

          {/* Add Friend Form */}
          <form
            onSubmit={handleAddFriend}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2"
          >
            <input
              type="text"
              value={friendName}
              onChange={(e) => setFriendName(e.target.value)}
              placeholder="Friend's name"
              aria-label="Friend name"
              maxLength={32}
              className="sm:col-span-6 min-h-[44px] rounded-xl bg-[var(--ios-elevated-card)] border border-[var(--ios-glass-border)] px-3.5 text-[1rem] sm:text-[0.875rem] text-[var(--ios-label)] placeholder:text-[var(--ios-label-tertiary)] focus:outline-none focus:border-[#FFA365]"
            />
            <input
              type="number"
              min={0}
              inputMode="numeric"
              value={friendXp}
              onChange={(e) => setFriendXp(e.target.value)}
              placeholder="XP (optional)"
              aria-label="Friend XP score"
              className="sm:col-span-3 min-h-[44px] rounded-xl bg-[var(--ios-elevated-card)] border border-[var(--ios-glass-border)] px-3.5 text-[1rem] sm:text-[0.875rem] text-[var(--ios-label)] placeholder:text-[var(--ios-label-tertiary)] focus:outline-none focus:border-[#FFA365]"
            />
            <button
              type="submit"
              className="sm:col-span-3 oxyain-btn-primary min-h-[44px] px-4 text-[0.875rem] cursor-pointer"
            >
              Add Friend
            </button>
          </form>

          {/* Ranked Member Rows */}
          <ol className="space-y-2">
            {rankedMembers.map((member, index) => {
              const rank = index + 1;
              const isLeader = rank === 1;
              const badgeColor = RANK_COLORS[index % RANK_COLORS.length];

              return (
                <li
                  key={member.id}
                  className={`flex items-center justify-between gap-3 rounded-[18px] px-3.5 py-3 border ${
                    isLeader
                      ? "bg-[var(--ios-pill-active-bg)] text-[var(--ios-pill-active-fg)] border-transparent"
                      : "bg-[var(--ios-elevated-card)] text-[var(--ios-label)] border-[var(--ios-glass-border)]"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      style={{ backgroundColor: badgeColor }}
                      className="h-10 w-10 shrink-0 rounded-full text-[#0B0D12] text-[0.8125rem] font-semibold inline-flex items-center justify-center tabular-nums"
                    >
                      {getInitials(member.name)}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-[0.9375rem] font-medium truncate">
                          {member.name}
                        </p>
                        {member.isSelf && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[0.6875rem] font-medium shrink-0 ${
                              isLeader
                                ? "bg-[var(--ios-accent)] text-[#111111]"
                                : "bg-[var(--ios-accent-tint)] text-[var(--ios-label)]"
                            }`}
                          >
                            You
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-[0.75rem] font-normal tabular-nums ${
                          isLeader ? "opacity-70" : "text-[var(--ios-label-secondary)]"
                        }`}
                      >
                        {member.xp.toLocaleString()} XP
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!member.isSelf && (
                      <button
                        type="button"
                        onClick={() => handleRemoveFriend(member.id)}
                        aria-label={`Remove ${member.name}`}
                        className={`min-h-[36px] rounded-full px-2.5 text-[0.75rem] font-medium cursor-pointer ${
                          isLeader
                            ? "bg-white/15 opacity-80 hover:opacity-100"
                            : "bg-[var(--ios-elevated-secondary)] text-[var(--ios-label-secondary)] hover:text-[var(--ios-red)]"
                        }`}
                      >
                        Remove
                      </button>
                    )}
                    <span
                      style={{ backgroundColor: badgeColor }}
                      className="h-8 w-8 rounded-full text-[#0B0D12] text-[0.8125rem] font-semibold inline-flex items-center justify-center tabular-nums"
                    >
                      {rank}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </section>
  );
}
