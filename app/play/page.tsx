import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ThreeTournamentArena } from "@/components/games/ThreeTournamentArena";

export const metadata: Metadata = {
  title: "3D Tournament Arena",
  description:
    "Compete in WebGL 3D car racing, Olympic sprinting, and superbike racing powered by real-time academic challenges.",
};

export default function PlayArenaPage() {
  return (
    <DashboardShell>
      <div className="space-y-5 mx-auto">
        <ThreeTournamentArena
          defaultDiscipline="racing"
          defaultSubject="all"
          gameSlug="grand-prix-racing"
          xpReward={300}
        />
      </div>
    </DashboardShell>
  );
}
