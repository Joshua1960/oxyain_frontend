import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminOverviewView } from "@/components/admin/AdminOverviewView";

export const metadata: Metadata = {
  title: "Super Admin Overview",
  description: "Real-time OXYAIN platform telemetry and security overview.",
};

export default function AdminOverviewPage() {
  return (
    <AdminShell>
      <AdminOverviewView />
    </AdminShell>
  );
}
