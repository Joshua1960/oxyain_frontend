import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { SubjectGamesView } from "@/components/games/SubjectGamesView";

export const metadata: Metadata = {
  title: "Subject Games",
  description:
    "Curriculum subject games across science, language, geography and mathematics.",
};

export default function SubjectGamesPage() {
  return (
    <DashboardShell>
      <SubjectGamesView />
    </DashboardShell>
  );
}
