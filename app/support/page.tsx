import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { SupportView } from "@/components/community/SupportView";

export const metadata: Metadata = {
  title: "Live Tutor & Support",
  description: "Get instant study tips or reach Oxyain educational support.",
};

export default function SupportPage() {
  return (
    <DashboardShell>
      <SupportView />
    </DashboardShell>
  );
}
