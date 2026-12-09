import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { AuthView } from "@/components/auth/AuthView";

export const metadata: Metadata = {
  title: "Sign In or Register",
  description:
    "Join Oxyain with Sign in with Apple, Passkey, Google, or email to save streaks and cognitive XP.",
};

async function AuthContent({
  searchParams,
}: Pick<PageProps<"/auth">, "searchParams">) {
  const params = await searchParams;
  const mode = params.mode === "signin" ? "signin" : "signup";
  return <AuthView initialMode={mode} />;
}

export default function AuthPage({ searchParams }: PageProps<"/auth">) {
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
        <AuthContent searchParams={searchParams} />
      </Suspense>
    </DashboardShell>
  );
}
