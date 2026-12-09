import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { StreaksView } from "@/components/rewards/StreaksView";

export const metadata: Metadata = {
  title: "Daily Streaks",
  description: "Track your daily cognitive rhythm, streak shield, and milestones.",
};

export default function StreaksPage() {
  return (
    <DashboardShell>
      <StreaksView />
    </DashboardShell>
  );
}
