import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { GamesCatalogView } from "@/components/games/GamesCatalogView";
import { isGameGroup } from "@/lib/oxyain-data";

export const metadata: Metadata = {
  title: "Games Library",
  description:
    "Browse interactive educational games across Math, Memory, Logic, Science, Language, and World Geography.",
};

async function GamesCatalogContent({
  searchParams,
}: Pick<PageProps<"/games">, "searchParams">) {
  const params = await searchParams;
  const rawCategory =
    typeof params.category === "string" ? params.category : "All";
  const initialGroup = isGameGroup(params.group) ? params.group : "all";
  return (
    <GamesCatalogView
      initialCategory={rawCategory}
      initialGroup={initialGroup}
    />
  );
}

function GamesSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-12 w-56 rounded-2xl bg-[var(--ios-elevated)]" />
      <div className="h-28 rounded-[22px] bg-[var(--ios-elevated)]" />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="aspect-[3/4] rounded-[22px] bg-[var(--ios-elevated)]"
          />
        ))}
      </div>
    </div>
  );
}

export default function GamesPage({ searchParams }: PageProps<"/games">) {
  return (
    <DashboardShell>
      <Suspense fallback={<GamesSkeleton />}>
        <GamesCatalogContent searchParams={searchParams} />
      </Suspense>
    </DashboardShell>
  );
}
