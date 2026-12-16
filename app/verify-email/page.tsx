import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { VerifyEmailView } from "@/components/auth/VerifyEmailView";

export const metadata: Metadata = {
  title: "Verify Email",
  description:
    "Confirm your Oxyain scholar email address via link or 6-digit verification code.",
};

function readParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function VerifyEmailContent({
  searchParams,
}: Pick<PageProps<"/verify-email">, "searchParams">) {
  const params = await searchParams;
  return (
    <VerifyEmailView
      id={readParam(params.id)}
      hash={readParam(params.hash)}
      expires={readParam(params.expires)}
      signature={readParam(params.signature)}
      verifiedParam={readParam(params.verified)}
      errorParam={readParam(params.error)}
    />
  );
}

export default function VerifyEmailPage({
  searchParams,
}: PageProps<"/verify-email">) {
  return (
    <DashboardShell>
      <Suspense
        fallback={
          <div className="max-w-md mx-auto py-10 space-y-4 animate-pulse">
            <div className="h-12 w-48 mx-auto rounded-2xl bg-[var(--ios-elevated)]" />
            <div className="h-64 rounded-[24px] bg-[var(--ios-elevated)]" />
          </div>
        }
      >
        <VerifyEmailContent searchParams={searchParams} />
      </Suspense>
    </DashboardShell>
  );
}
