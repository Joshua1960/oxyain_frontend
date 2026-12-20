import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthView } from "@/components/auth/AuthView";

export const metadata: Metadata = {
  title: "Login or Sign Up",
  description:
    "Sign in or create an Oxyain account to save XP, track daily streaks, and compete across devices.",
};

async function AuthContent({
  searchParams,
}: Pick<PageProps<"/auth">, "searchParams">) {
  const params = await searchParams;
  const mode = params.mode === "signup" ? "signup" : "signin";
  return <AuthView initialMode={mode} />;
}

export default function AuthPage({ searchParams }: PageProps<"/auth">) {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#020A0D] flex items-center justify-center">
          <div className="h-8 w-8 rounded-full border-2 border-[#14A3A8] border-t-transparent animate-spin" />
        </div>
      }
    >
      <AuthContent searchParams={searchParams} />
    </Suspense>
  );
}
