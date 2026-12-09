import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { WellbeingView } from "@/components/wellbeing/WellbeingView";

export const metadata: Metadata = {
  title: "Healthy Play",
  description: "Manage focus sprint timers, study budgets, and visual comfort.",
};

export default function WellbeingPage() {
  return (
    <DashboardShell>
      <WellbeingView />
    </DashboardShell>
  );
}
