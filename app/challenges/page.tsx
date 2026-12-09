import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ChallengesView } from "@/components/challenges/ChallengesView";

export const metadata: Metadata = {
  title: "Challenges & Leaderboard",
  description:
    "Track daily learning streaks, claim XP quests, unlock Mastery Club tiers, and compare Scholar rankings.",
};

export default function ChallengesPage() {
  return (
    <DashboardShell>
      <ChallengesView />
    </DashboardShell>
  );
}
