import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { BlogView } from "@/components/community/BlogView";

export const metadata: Metadata = {
  title: "Learning Blog",
  description: "Insights on cognitive science, active recall, and educational games.",
};

export default function BlogPage() {
  return (
    <DashboardShell>
      <BlogView />
    </DashboardShell>
  );
}
