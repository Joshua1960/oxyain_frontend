import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminActivityView } from "@/components/admin/AdminActivityView";

export const metadata: Metadata = {
  title: "Activity & Audit Logs",
  description: "Monitor OXYAIN application activity and immutable security audit logs.",
};

export default function AdminActivityPage() {
  return (
    <AdminShell>
      <AdminActivityView />
    </AdminShell>
  );
}
