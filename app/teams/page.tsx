import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { TeamsView } from "@/components/community/TeamsView";

export const metadata: Metadata = {
  title: "School Teams",
  description: "Join classroom rooms or host live multi-format study games.",
};

export default function TeamsPage() {
  return (
    <DashboardShell>
      <TeamsView />
    </DashboardShell>
  );
}
