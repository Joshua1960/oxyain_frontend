import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ProfileView } from "@/components/profile/ProfileView";

export const metadata: Metadata = {
  title: "Profile",
  description:
    "View your Oxyain profile, daily streaks, XP, IQ score, and preferences.",
};

export default function ProfilePage() {
  return (
    <DashboardShell>
      <ProfileView />
    </DashboardShell>
  );
}
