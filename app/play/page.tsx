import type { Metadata } from "next";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ThreeTournamentArena } from "@/components/games/ThreeTournamentArena";
import { SFChevronLeftIcon } from "@/components/icons/SFSymbols";

export const metadata: Metadata = {
  title: "3D Tournament Arena",
  description:
    "Compete in WebGL 3D Formula racing, Olympic sprinting, and hurdles powered by real-time academic challenges.",
};

export default function PlayArenaPage() {
  return (
    <DashboardShell>
      <div className="space-y-5 max-w-5xl mx-auto">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/games"
            className="ios-touch inline-flex items-center gap-1 text-[14px] font-semibold text-[var(--ios-accent)] hover:underline"
          >
            <SFChevronLeftIcon className="w-4 h-4" />
            <span>Games</span>
          </Link>

          <span className="rounded-full bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-3 py-1 text-[12px] font-semibold text-[var(--ios-label-secondary)]">
            3D WebGL
          </span>
        </div>

        <ThreeTournamentArena
          defaultDiscipline="racing"
          defaultSubject="all"
          gameSlug="grand-prix-racing"
          xpReward={240}
        />
      </div>
    </DashboardShell>
  );
}

