import type { Metadata } from "next";
import Link from "next/link";
import { OxyainLogo } from "@/components/brand/OxyainLogo";
import { OfflineRetryButton } from "@/components/pwa/OfflineRetryButton";

export const metadata: Metadata = {
  title: "Offline",
  description: "Reconnect to sync progress or keep playing cached Oxyain games.",
};

export default function OfflinePage() {
  return (
    <main className="min-h-dvh bg-[#000000] text-white flex flex-col items-center justify-center ios-px-responsive py-10 pt-safe pb-safe">
      <div className="w-full max-w-md rounded-[28px] bg-[#121214] border border-white/[0.12] p-6 sm:p-8 text-center space-y-5">
        <div className="flex justify-center">
          <OxyainLogo forceDark className="text-[22px] font-extrabold text-white" />
        </div>

        <div className="space-y-2">
          <span className="inline-flex items-center rounded-full bg-[#FFA365]/15 border border-[#FFA365]/30 px-3 py-1 text-[12px] font-semibold text-[#FFA365]">
            No Internet Connection
          </span>
          <h1 className="font-display text-[1.625rem] sm:text-[1.875rem] font-bold tracking-tight text-white">
            You&apos;re Offline
          </h1>
          <p className="text-[0.9375rem] text-white/70 leading-relaxed">
            Reconnect to sync your XP and leaderboards, or jump into any cached
            game below.
          </p>
        </div>

        <OfflineRetryButton />

        <div className="grid grid-cols-1 gap-2.5 pt-1">
          <Link
            href="/games/logic-memory"
            className="oxyain-btn-secondary ios-touch w-full min-h-[46px] text-[0.875rem]"
          >
            Logic &amp; Memory Games
          </Link>
          <Link
            href="/games/subject"
            className="oxyain-btn-secondary ios-touch w-full min-h-[46px] text-[0.875rem]"
          >
            Subject Games
          </Link>
          <Link
            href="/dashboard"
            className="ios-touch inline-flex items-center justify-center text-[0.875rem] font-semibold text-[#FFA365] hover:underline"
          >
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
