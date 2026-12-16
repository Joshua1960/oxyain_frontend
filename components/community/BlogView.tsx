"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { blogApi, type ApiBlogArticle } from "@/lib/api";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { SFBooksIcon, SFClockIcon } from "@/components/icons/SFSymbols";

const BLOG_ARTICLES: ApiBlogArticle[] = [
  {
    id: "active-recall",
    category: "Cognitive Science",
    readTime: "4 min",
    title: "Why Playful Recall Outperforms Passive Review",
    excerpt:
      "Retrieving concepts under gentle game tension builds stronger memory pathways than re-reading notes.",
    body: "When learners actively recall formulas, roots, or spatial positions inside a 60-second sprint, neural retrieval effort triggers deeper consolidation. Oxyain pairs immediate feedback with spaced difficulty scaling so challenge stays right at your optimal zone.",
    gameSlug: "pattern-pulse",
  },
  {
    id: "edugames-formats",
    category: "Learning Design",
    readTime: "3 min",
    title: "One Lesson, Four Interactive Game Formats",
    excerpt:
      "How turning a single question set into quizzes, speed rounds, and matrices multiplies engagement.",
    body: "Inspired by multi-format platforms like EduGames, Oxyain separates knowledge content from play mechanics. Studying physics or vocabulary as a sprint one day and a deductive grid the next keeps curiosity fresh without extra setup.",
    gameSlug: "quantum-quiz",
  },
  {
    id: "working-memory",
    category: "Brain Training",
    readTime: "5 min",
    title: "Training Spatial Working Memory in Short Bursts",
    excerpt:
      "Consistent five-minute visual matrix sessions sharpen attention across math and reading.",
    body: "Visual-spatial working memory acts like mental scratchpad capacity. Practicing progressive node sequences trains sustained concentration without mental fatigue—especially when paired with healthy session limits.",
    gameSlug: "recall-grid",
  },
  {
    id: "mental-math",
    category: "Quantitative Speed",
    readTime: "3 min",
    title: "Building Number Fluency Without Rote Stress",
    excerpt:
      "Replacing rigid worksheets with rhythmic combo streaks makes estimation intuitive.",
    body: "Fluency in arithmetic frees cognitive bandwidth for deeper problem solving in algebra, physics, and programming. Short timed sprints encourage pattern shortcuts rather than mechanical counting.",
    gameSlug: "number-rush",
  },
];

export function BlogView() {
  const { offlineSimulated } = useOxyain();
  const [articles, setArticles] = useState<ApiBlogArticle[]>(BLOG_ARTICLES);
  const [selectedId, setSelectedId] = useState(BLOG_ARTICLES[0].id);

  useEffect(() => {
    if (offlineSimulated) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await blogApi.list();
        if (!cancelled && res.articles.length > 0) {
          setArticles(res.articles);
        }
      } catch {
        // Fallback to static articles
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [offlineSimulated]);

  const active = articles.find((a) => a.id === selectedId) ?? articles[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] sm:text-[34px] font-bold tracking-tight text-[var(--ios-label)] leading-tight">
          Learning Blog
        </h1>
        <p className="mt-1 text-[14px] sm:text-[16px] text-[var(--ios-label-secondary)]">
          Notes on cognitive science, active recall, and playful mastery.
        </p>
      </div>

      {/* Featured Reader Card */}
      <article className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-[var(--ios-accent-tint)] text-[var(--ios-accent)] px-3 py-1 text-[12px] font-semibold">
            {active.category}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--ios-label-tertiary)]">
            <SFClockIcon className="w-3.5 h-3.5" />
            {active.readTime} read
          </span>
        </div>

        <h2 className="text-[22px] sm:text-[26px] font-bold tracking-tight text-[var(--ios-label)]">
          {active.title}
        </h2>
        <p className="text-[15px] leading-relaxed text-[var(--ios-label-secondary)]">
          {active.body}
        </p>

        <div className="pt-2">
          <Link
            href={`/games/${active.gameSlug}`}
            className="ios-touch inline-flex items-center gap-2 rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-semibold text-[14px] px-5 py-2.5"
          >
            <SFBooksIcon className="w-4 h-4" />
            <span>Try Related Game</span>
          </Link>
        </div>
      </article>

      {/* Article Selector Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {articles.map((article) => {
          const isCurrent = article.id === selectedId;
          return (
            <button
              key={article.id}
              type="button"
              onClick={() => setSelectedId(article.id)}
              className={`text-left rounded-[22px] border p-5 transition-all cursor-pointer space-y-2 ${
                isCurrent
                  ? "bg-[var(--ios-elevated-secondary)] border-[var(--ios-accent)]"
                  : "bg-[var(--ios-elevated)] border-[var(--ios-glass-border)] hover:border-[var(--ios-accent)]/50"
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--ios-label-tertiary)]">
                <span>{article.category}</span>
                <span>{article.readTime}</span>
              </div>
              <h3 className="text-[16px] font-bold text-[var(--ios-label)]">
                {article.title}
              </h3>
              <p className="text-[13px] text-[var(--ios-label-secondary)] line-clamp-2">
                {article.excerpt}
              </p>
            </button>
          );
        })}
      </section>
    </div>
  );
}
