import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { AboutView } from "@/components/about/AboutView";

export const metadata: Metadata = {
  title: "About & Healthy Play",
  description:
    "Learn about Oxyain's educational gaming mission, Healthy Play wellbeing tools, community, and terms.",
};

export default function AboutPage() {
  return (
    <DashboardShell>
      <AboutView />
    </DashboardShell>
  );
}
