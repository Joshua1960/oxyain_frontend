import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ResetPasswordView } from "@/components/auth/ResetPasswordView";

export const metadata: Metadata = {
  title: "Reset Password",
  description: "Recover access to your Oxyain scholar account.",
};

function readParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function ResetPasswordContent({
  searchParams,
}: Pick<PageProps<"/reset-password">, "searchParams">) {
  const params = await searchParams;
  return (
    <ResetPasswordView
      token={readParam(params.token)}
      emailParam={readParam(params.email)}
    />
  );
}

export default function ResetPasswordPage({
  searchParams,
}: PageProps<"/reset-password">) {
  return (
    <DashboardShell>
      <Suspense
        fallback={
          <div className="max-w-md mx-auto py-10 space-y-4 animate-pulse">
            <div className="h-12 w-48 mx-auto rounded-2xl bg-[var(--ios-elevated)]" />
            <div className="h-56 rounded-[24px] bg-[var(--ios-elevated)]" />
          </div>
        }
      >
        <ResetPasswordContent searchParams={searchParams} />
      </Suspense>
    </DashboardShell>
  );
}
