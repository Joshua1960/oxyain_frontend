import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { InviteView } from "@/components/community/InviteView";

export const metadata: Metadata = {
  title: "Invite Friends",
  description: "Share your Oxyain invite link and challenge classmates.",
};

export default function InvitePage() {
  return (
    <DashboardShell>
      <InviteView />
    </DashboardShell>
  );
}
