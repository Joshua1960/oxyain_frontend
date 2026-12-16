import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminSettingsView } from "@/components/admin/AdminSettingsView";

export const metadata: Metadata = {
  title: "Admin Settings & 2FA",
  description:
    "Manage platform settings, Super Admin recovery codes, and active sessions.",
};

export default function AdminSettingsPage() {
  return (
    <AdminShell>
      <AdminSettingsView />
    </AdminShell>
  );
}
