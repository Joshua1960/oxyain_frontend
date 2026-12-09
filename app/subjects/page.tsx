import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { SubjectsView } from "@/components/subjects/SubjectsView";

export const metadata: Metadata = {
  title: "Subjects & Curriculum",
  description:
    "Explore Oxyain's academic subjects and cognitive tracks inspired by EduGames multi-format learning.",
};

export default function SubjectsPage() {
  return (
    <DashboardShell>
      <SubjectsView />
    </DashboardShell>
  );
}
