import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { PlayableGameArena } from "@/components/games/PlayableGameArena";
import { LogicMemoryGameFlow } from "@/components/games/LogicMemoryGameFlow";
import {
  GAME_GROUPS,
  getGameBySlug,
  getGameGroup,
  OXYAIN_GAMES,
} from "@/lib/oxyain-data";

export function generateStaticParams() {
  return OXYAIN_GAMES.map((game) => ({ slug: game.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/games/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const game = getGameBySlug(slug);
  if (!game) {
    return { title: "Game Not Found" };
  }
  return {
    title: game.title,
    description: game.description,
  };
}

export default async function GameDetailPage({
  params,
}: PageProps<"/games/[slug]">) {
  const { slug } = await params;
  const game = getGameBySlug(slug);

  if (!game) {
    notFound();
  }

  const groupId = getGameGroup(game);

  // Route 3D racing games straight to /play so heavy 3D racing code is never duplicated here
  if (groupId === "racing") {
    redirect(`/play?sport=${game.defaultSport ?? "racing"}`);
  }

  const groupMeta =
    GAME_GROUPS.find((g) => g.id === groupId) ?? GAME_GROUPS[1];

  return (
    <DashboardShell viewportFit>
      <div className="max-w-3xl w-full mx-auto flex-1 min-h-0 flex flex-col gap-2">
        {groupId === "logic-memory" ? (
          <LogicMemoryGameFlow game={game} backHref={groupMeta.href} />
        ) : (
          <>
            <div className="shrink-0 flex items-center justify-between gap-2">
              <Link
                href={groupMeta.href}
                className="ios-touch min-h-[44px] shrink-0 inline-flex items-center justify-center rounded-full bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-3.5 text-[0.8125rem] font-semibold text-[var(--ios-label)] hover:border-[var(--ios-accent)]/60 whitespace-nowrap transition-colors"
              >
                Exit
              </Link>
              <h1 className="font-display text-[1.0625rem] sm:text-[1.25rem] font-semibold tracking-tight text-[var(--ios-label)] truncate text-center min-w-0">
                {game.title}
              </h1>
              <span className="shrink-0 rounded-full bg-[var(--ios-tag-bg)] border border-[var(--ios-glass-border)] px-3 py-1.5 text-[0.75rem] font-semibold text-[var(--ios-tag-text)] whitespace-nowrap">
                {game.difficulty}
              </span>
            </div>
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              <PlayableGameArena game={game} autoStart exitHref={groupMeta.href} />
            </div>
          </>
        )}
      </div>
    </DashboardShell>
  );
}
