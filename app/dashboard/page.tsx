import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { DashboardView } from "@/components/dashboard/DashboardView";

export const metadata: Metadata = {
  title: "Dashboard",
  description:
    "Explore Oxyain's educational gaming hub: trending cognitive games, subject quests, daily challenges, and live brain performance metrics.",
};

export default function DashboardPage() {
  return (
    <DashboardShell>
      <DashboardView />
    </DashboardShell>
  );
}
