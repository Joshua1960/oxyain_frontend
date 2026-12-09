import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { CommunityView } from "@/components/community/CommunityView";

export const metadata: Metadata = {
  title: "Community",
  description: "Join weekly educational gaming tournaments, study circles, and puzzles.",
};

export default function CommunityPage() {
  return (
    <DashboardShell>
      <CommunityView />
    </DashboardShell>
  );
}
