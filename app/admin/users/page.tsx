import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminUsersView } from "@/components/admin/AdminUsersView";

export const metadata: Metadata = {
  title: "Admin Users",
  description: "Manage registered Oxyain accounts and progression.",
};

export default function AdminUsersPage() {
  return (
    <AdminShell>
      <AdminUsersView />
    </AdminShell>
  );
}
