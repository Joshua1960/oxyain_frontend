import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { PlayableGameArena } from "@/components/games/PlayableGameArena";
import { LogicMemoryGameFlow } from "@/components/games/LogicMemoryGameFlow";
import { GameCoverArtwork } from "@/components/games/GameCoverArtwork";
import {
  GAME_GROUPS,
  getGameBySlug,
  getGameGroup,
  OXYAIN_GAMES,
} from "@/lib/oxyain-data";
import {
  SFClockIcon,
  SFStarIcon,
} from "@/components/icons/SFSymbols";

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
  const groupMeta =
    GAME_GROUPS.find((g) => g.id === groupId) ?? GAME_GROUPS[0];
  const isDirectPlay = groupId === "logic-memory" || groupId === "subject";

  const related = OXYAIN_GAMES.filter(
    (g) => g.slug !== game.slug && getGameGroup(g) === groupMeta.id,
  )
    .concat(OXYAIN_GAMES.filter((g) => getGameGroup(g) !== groupMeta.id))
    .slice(0, 3);

  // Logic & Memory games show a pre-game "How to Play" screen before launching,
  // while Subject games launch straight into gameplay (like AZTest).
  if (isDirectPlay) {
    return (
      <DashboardShell>
        <div className="max-w-3xl mx-auto space-y-5">
          <div className="flex lg:hidden flex-wrap items-center justify-between gap-3">
            <Link
              href={groupMeta.href}
              className="ios-touch inline-flex items-center text-[0.9375rem] font-semibold text-[var(--ios-accent)] hover:opacity-80"
            >
              <span>Back to {groupMeta.shortLabel}</span>
            </Link>

            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[var(--ios-tag-bg)] px-3 py-1 text-[0.75rem] font-semibold text-[var(--ios-tag-text)]">
                {game.difficulty}
              </span>
            </div>
          </div>

          <div>
            <h1 className="font-display text-[1.5rem] sm:text-[1.875rem] font-bold tracking-tight text-[var(--ios-label)] leading-tight">
              {game.title}
            </h1>
            <p className="mt-1 text-[0.875rem] sm:text-[0.9375rem] text-[var(--ios-label-secondary)]">
              {game.description}
            </p>
          </div>

          {groupId === "logic-memory" ? (
            <LogicMemoryGameFlow game={game} backHref={groupMeta.href} />
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-start">
                <Link
                  href={groupMeta.href}
                  className="ios-touch min-h-[44px] inline-flex items-center justify-center rounded-full bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-4 text-[0.8125rem] font-semibold text-[var(--ios-label)] hover:border-[var(--ios-accent)]/60 whitespace-nowrap transition-colors"
                >
                  Exit to Subjects
                </Link>
              </div>
              <PlayableGameArena game={game} autoStart exitHref={groupMeta.href} />
            </div>
          )}
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* iOS Stack Navigation Row */}
        <div className="flex lg:hidden items-center justify-between gap-3">
          <Link
            href={groupMeta.href}
            className="ios-touch inline-flex items-center text-[15px] font-semibold text-[var(--ios-accent)] hover:opacity-80"
          >
            <span>Back to {groupMeta.shortLabel}</span>
          </Link>

          <span className="rounded-full bg-[var(--ios-tag-bg)] px-3 py-1 text-[12px] font-semibold text-[var(--ios-tag-text)]">
            {groupMeta.label}
          </span>
        </div>

        {/* Game Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 max-w-[230px] mx-auto lg:mx-0 w-full">
            <GameCoverArtwork game={game} />
          </div>

          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[var(--ios-accent-tint)] px-3 py-1 text-[12px] font-semibold text-[var(--ios-accent)]">
                {game.category}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ios-tag-bg)] px-3 py-1 text-[12px] font-semibold text-[var(--ios-label)]">
                <SFStarIcon className="w-3.5 h-3.5 text-[var(--ios-accent)]" />
                {game.rating}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ios-tag-bg)] px-3 py-1 text-[12px] font-semibold text-[var(--ios-label-secondary)]">
                <SFClockIcon className="w-3.5 h-3.5" />
                {game.durationLabel}
              </span>
              <span className="rounded-full bg-[var(--ios-tag-bg)] px-3 py-1 text-[12px] font-semibold text-[var(--ios-label-secondary)]">
                {game.difficulty}
              </span>
            </div>

            <h1 className="font-display text-[28px] sm:text-[36px] font-bold tracking-tight text-[var(--ios-label)] leading-tight">
              {game.title}
            </h1>
            <p className="text-[15px] sm:text-[17px] leading-relaxed text-[var(--ios-label-secondary)] max-w-2xl">
              {game.description}
            </p>

            <div className="pt-1 flex flex-wrap gap-2">
              {game.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-xl bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] px-3 py-1.5 text-[12px] font-medium text-[var(--ios-label-secondary)]"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Interactive Arena */}
        <PlayableGameArena game={game} />

        {/* Continue Playing */}
        <section aria-label="More Games" className="pt-2">
          <h2 className="text-[18px] font-bold tracking-tight text-[var(--ios-label)] mb-3">
            More Games
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {related.map((item) => (
              <Link
                key={item.slug}
                href={`/games/${item.slug}`}
                className="rounded-2xl bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4 hover:border-[var(--ios-accent)]/60 transition-colors flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[var(--ios-label-tertiary)]">
                    {item.category}
                  </p>
                  <p className="text-[15px] font-bold text-[var(--ios-label)] truncate">
                    {item.title}
                  </p>
                  <p className="text-[12px] text-[var(--ios-label-secondary)] truncate">
                    {item.subtitle}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-[var(--ios-accent-tint)] text-[var(--ios-accent)] px-3.5 py-1.5 text-[12px] font-bold">
                  Play
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
