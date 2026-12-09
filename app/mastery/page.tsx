import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { MasteryView } from "@/components/rewards/MasteryView";

export const metadata: Metadata = {
  title: "Mastery Club",
  description: "Explore Oxyain Mastery Club tiers, XP milestones, and scholar perks.",
};

export default function MasteryPage() {
  return (
    <DashboardShell>
      <MasteryView />
    </DashboardShell>
  );
}
