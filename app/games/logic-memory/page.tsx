import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { LogicMemoryView } from "@/components/games/LogicMemoryView";

export const metadata: Metadata = {
  title: "Logic & Memory Games",
  description:
    "Eight interactive logic, numerical reasoning, and working memory games inspired by classic IQ assessments.",
};

export default function LogicMemoryGamesPage() {
  return (
    <DashboardShell>
      <LogicMemoryView />
    </DashboardShell>
  );
}
