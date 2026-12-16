import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminGamesView } from "@/components/admin/AdminGamesView";

export const metadata: Metadata = {
  title: "Admin Games & Content",
  description:
    "Manage Oxyain training games, quiz question banks, and daily challenges.",
};

export default function AdminGamesPage() {
  return (
    <AdminShell>
      <AdminGamesView />
    </AdminShell>
  );
}
