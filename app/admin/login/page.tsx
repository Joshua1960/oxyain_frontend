import type { Metadata } from "next";
import { AdminLoginView } from "@/components/admin/AdminLoginView";

export const metadata: Metadata = {
  title: "Super Admin Sign In",
  description: "Oxyain Super Admin portal with mandatory TOTP 2FA.",
};

export default function AdminLoginPage() {
  return <AdminLoginView />;
}
