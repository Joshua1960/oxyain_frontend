"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ApiError,
  adminApi,
  type AdminChallengeItem,
  type AdminGameItem,
  type AdminQuestionItem,
} from "@/lib/api";

const DIFFICULTIES = ["Beginner", "Challenger", "Master"] as const;
const MODES = ["Arcade", "Quests"] as const;

export function AdminGamesView() {
  const [games, setGames] = useState<AdminGameItem[]>([]);
  const [challenges, setChallenges] = useState<AdminChallengeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"games" | "challenges">("games");

  const [selectedGame, setSelectedGame] = useState<AdminGameItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editSubtitle, setEditSubtitle] = useState("");
  const [editDifficulty, setEditDifficulty] = useState("Beginner");
  const [editMode, setEditMode] = useState("Arcade");
  const [editXpReward, setEditXpReward] = useState("100");
  const [editDuration, setEditDuration] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const [questions, setQuestions] = useState<AdminQuestionItem[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [qPrompt, setQPrompt] = useState("");
  const [qOptions, setQOptions] = useState(["", "", "", ""]);
  const [qCorrectIndex, setQCorrectIndex] = useState(0);
  const [qExplanation, setQExplanation] = useState("");
  const [qDifficulty, setQDifficulty] = useState<"foundation" | "olympiad">(
    "foundation"
  );

  const [editingChallenge, setEditingChallenge] =
    useState<AdminChallengeItem | null>(null);
  const [chTitle, setChTitle] = useState("");
  const [chDescription, setChDescription] = useState("");
  const [chXpReward, setChXpReward] = useState("50");
  const [chTarget, setChTarget] = useState("1");
  const [chActive, setChActive] = useState(true);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [gRes, cRes] = await Promise.all([
        adminApi.games.list(),
        adminApi.challenges.list(),
      ]);
      setGames(gRes.games);
      setChallenges(cRes.challenges);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not load catalog data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const [gRes, cRes] = await Promise.all([
          adminApi.games.list(),
          adminApi.challenges.list(),
        ]);
        if (!cancelled) {
          setGames(gRes.games);
          setChallenges(cRes.challenges);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error ? err.message : "Could not load catalog data."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadQuestions = async (gameId: number) => {
    setLoadingQuestions(true);
    try {
      const res = await adminApi.games.questions(gameId);
      setQuestions(res.questions);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load game questions."
      );
    } finally {
      setLoadingQuestions(false);
    }
  };

  const selectGame = (game: AdminGameItem) => {
    setSelectedGame(game);
    setEditTitle(game.title);
    setEditSubtitle(game.subtitle);
    setEditDifficulty(game.difficulty);
    setEditMode(game.mode);
    setEditXpReward(String(game.xpReward));
    setEditDuration(game.durationLabel);
    setEditDescription(game.description);
    setFeedback(null);
    setErrorMsg(null);
    void loadQuestions(game.id);
  };

  const handleSaveGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGame) return;
    setSaving(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.games.update(selectedGame.id, {
        title: editTitle.trim(),
        subtitle: editSubtitle.trim(),
        difficulty: editDifficulty,
        mode: editMode,
        xpReward: Number(editXpReward),
        durationLabel: editDuration.trim(),
        description: editDescription.trim(),
      });
      setFeedback(`Updated "${editTitle.trim()}" and recorded audit entry.`);
      await loadCatalog();
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : "Could not update game."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGame) return;
    const trimmedOptions = qOptions.map((o) => o.trim());
    if (!qPrompt.trim() || trimmedOptions.some((o) => !o) || !qExplanation.trim()) {
      setErrorMsg(
        "Fill in the prompt, all 4 options, and the explanation before adding."
      );
      return;
    }

    setSaving(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.games.createQuestion(selectedGame.id, {
        prompt: qPrompt.trim(),
        options: trimmedOptions,
        correctIndex: qCorrectIndex,
        explanation: qExplanation.trim(),
        difficulty: qDifficulty,
      });
      setQPrompt("");
      setQOptions(["", "", "", ""]);
      setQCorrectIndex(0);
      setQExplanation("");
      setFeedback("Quiz question added and logged.");
      await Promise.all([loadQuestions(selectedGame.id), loadCatalog()]);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : "Could not add question."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteQuestion = async (questionId: number) => {
    if (!selectedGame) return;
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.games.deleteQuestion(questionId);
      setFeedback("Question removed.");
      await Promise.all([loadQuestions(selectedGame.id), loadCatalog()]);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : "Failed to delete question."
      );
    }
  };

  const openChallengeEditor = (ch: AdminChallengeItem) => {
    setEditingChallenge(ch);
    setChTitle(ch.title);
    setChDescription(ch.description);
    setChXpReward(String(ch.xpReward));
    setChTarget(String(ch.target));
    setChActive(ch.isActive);
    setFeedback(null);
    setErrorMsg(null);
  };

  const handleSaveChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingChallenge) return;
    setSaving(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.challenges.update(editingChallenge.id, {
        title: chTitle.trim(),
        description: chDescription.trim(),
        xpReward: Number(chXpReward),
        target: Number(chTarget),
        isActive: chActive,
      });
      setFeedback(`Challenge "${chTitle.trim()}" updated.`);
      setEditingChallenge(null);
      await loadCatalog();
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : "Could not update challenge."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">
            Games &amp; Content
          </h1>
          <p className="text-[13px] text-[var(--ios-label-secondary)]">
            Configure training titles, scoring rewards, quiz bank questions, and
            daily challenges.
          </p>
        </div>

        <div className="flex rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-0.5 text-[12px] font-medium">
          <button
            type="button"
            onClick={() => setTab("games")}
            className={`rounded-md px-3 py-1.5 transition-colors ${
              tab === "games"
                ? "bg-[var(--ios-accent)] text-white"
                : "text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
            }`}
          >
            Games ({games.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("challenges")}
            className={`rounded-md px-3 py-1.5 transition-colors ${
              tab === "challenges"
                ? "bg-[var(--ios-accent)] text-white"
                : "text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
            }`}
          >
            Challenges ({challenges.length})
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-[13px] text-emerald-600 dark:text-emerald-400">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-[13px] text-red-500">
          {errorMsg}
        </div>
      )}

      {tab === "games" ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <div
            className={`${
              selectedGame ? "xl:col-span-7" : "xl:col-span-12"
            } rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] overflow-x-auto`}
          >
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[var(--ios-separator)] text-[11px] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
                  <th className="py-2.5 px-3.5">Title</th>
                  <th className="py-2.5 px-3">Mode / Difficulty</th>
                  <th className="py-2.5 px-3">XP Reward</th>
                  <th className="py-2.5 px-3">Questions</th>
                  <th className="py-2.5 px-3">Sessions / Avg</th>
                  <th className="py-2.5 px-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ios-separator)]">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-[var(--ios-label-secondary)]"
                    >
                      Loading games…
                    </td>
                  </tr>
                ) : games.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-[var(--ios-label-secondary)]"
                    >
                      No games configured.
                    </td>
                  </tr>
                ) : (
                  games.map((g) => (
                    <tr
                      key={g.id}
                      className={`hover:bg-[var(--ios-elevated-secondary)]/50 ${
                        selectedGame?.id === g.id
                          ? "bg-[var(--ios-accent)]/5"
                          : ""
                      }`}
                    >
                      <td className="py-2.5 px-3.5">
                        <p className="font-medium">{g.title}</p>
                        <p className="text-[11px] text-[var(--ios-label-secondary)]">
                          {g.category} · {g.engineType}
                        </p>
                      </td>
                      <td className="py-2.5 px-3 text-[12px]">
                        <span className="font-medium">{g.mode}</span>
                        <span className="text-[var(--ios-label-secondary)]">
                          {" "}
                          · {g.difficulty}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 tabular-nums font-medium">
                        {g.xpReward.toLocaleString()} XP
                      </td>
                      <td className="py-2.5 px-3 tabular-nums">
                        {g.questionsCount}
                      </td>
                      <td className="py-2.5 px-3 tabular-nums text-[12px]">
                        {g.sessionsCount.toLocaleString()}
                        <span className="text-[var(--ios-label-secondary)]">
                          {" "}
                          ·{" "}
                          {g.avgScore !== null
                            ? `${Math.round(g.avgScore)}%`
                            : "—"}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => selectGame(g)}
                          className="rounded-md border border-[var(--ios-glass-border)] px-2.5 py-1 text-[12px] font-medium hover:bg-[var(--ios-elevated-secondary)]"
                        >
                          Configure
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {selectedGame && (
            <div className="xl:col-span-5 space-y-4">
              <div className="rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-[var(--ios-separator)] pb-2.5">
                  <div>
                    <h2 className="text-[15px] font-semibold">
                      Edit Game: {selectedGame.title}
                    </h2>
                    <p className="text-[11px] font-mono text-[var(--ios-label-tertiary)]">
                      {selectedGame.slug}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedGame(null)}
                    className="text-[12px] text-[var(--ios-label-secondary)] hover:underline"
                  >
                    Close
                  </button>
                </div>

                <form onSubmit={handleSaveGame} className="space-y-3 text-[13px]">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-[var(--ios-label-secondary)] mb-1">
                        Title
                      </label>
                      <input
                        type="text"
                        required
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full rounded-md border border-[var(--ios-glass-border)] bg-[var(--ios-bg)] px-2.5 py-1.5 text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[var(--ios-label-secondary)] mb-1">
                        Subtitle
                      </label>
                      <input
                        type="text"
                        required
                        value={editSubtitle}
                        onChange={(e) => setEditSubtitle(e.target.value)}
                        className="w-full rounded-md border border-[var(--ios-glass-border)] bg-[var(--ios-bg)] px-2.5 py-1.5 text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[var(--ios-label-secondary)] mb-1">
                        Mode
                      </label>
                      <select
                        value={editMode}
                        onChange={(e) => setEditMode(e.target.value)}
                        className="w-full rounded-md border border-[var(--ios-glass-border)] bg-[var(--ios-bg)] px-2.5 py-1.5 text-[13px]"
                      >
                        {MODES.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[var(--ios-label-secondary)] mb-1">
                        Difficulty
                      </label>
                      <select
                        value={editDifficulty}
                        onChange={(e) => setEditDifficulty(e.target.value)}
                        className="w-full rounded-md border border-[var(--ios-glass-border)] bg-[var(--ios-bg)] px-2.5 py-1.5 text-[13px]"
                      >
                        {DIFFICULTIES.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[var(--ios-label-secondary)] mb-1">
                        XP Reward
                      </label>
                      <input
                        type="number"
                        min={10}
                        max={5000}
                        required
                        value={editXpReward}
                        onChange={(e) => setEditXpReward(e.target.value)}
                        className="w-full rounded-md border border-[var(--ios-glass-border)] bg-[var(--ios-bg)] px-2.5 py-1.5 text-[13px] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[var(--ios-label-secondary)] mb-1">
                        Duration Label
                      </label>
                      <input
                        type="text"
                        required
                        value={editDuration}
                        onChange={(e) => setEditDuration(e.target.value)}
                        className="w-full rounded-md border border-[var(--ios-glass-border)] bg-[var(--ios-bg)] px-2.5 py-1.5 text-[13px]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--ios-label-secondary)] mb-1">
                      Description
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      className="w-full rounded-md border border-[var(--ios-glass-border)] bg-[var(--ios-bg)] px-2.5 py-1.5 text-[13px]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-md bg-[var(--ios-accent)] px-3.5 py-1.5 text-[12px] font-semibold text-white disabled:opacity-50"
                  >
                    {saving ? "Saving…" : "Save Game Settings"}
                  </button>
                </form>
              </div>

              <div className="rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-[var(--ios-separator)] pb-2">
                  <h3 className="text-[14px] font-semibold">
                    Quiz Question Bank ({questions.length})
                  </h3>
                  <span className="text-[11px] text-[var(--ios-label-tertiary)]">
                    {selectedGame.engineType}
                  </span>
                </div>

                <div className="max-h-60 overflow-y-auto divide-y divide-[var(--ios-separator)]">
                  {loadingQuestions ? (
                    <p className="py-4 text-[12px] text-[var(--ios-label-secondary)]">
                      Loading questions…
                    </p>
                  ) : questions.length === 0 ? (
                    <p className="py-4 text-[12px] text-[var(--ios-label-secondary)]">
                      No quiz questions stored for this game yet.
                    </p>
                  ) : (
                    questions.map((q) => (
                      <div
                        key={q.id}
                        className="py-2.5 flex items-start justify-between gap-2 text-[12px]"
                      >
                        <div className="min-w-0">
                          <p className="font-medium leading-snug">{q.prompt}</p>
                          <p className="text-[11px] text-[var(--ios-label-secondary)] mt-0.5">
                            Answer: {q.options[q.correctIndex] ?? "—"} ·{" "}
                            {q.difficulty}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteQuestion(q.id)}
                          className="shrink-0 rounded border border-red-500/30 px-2 py-0.5 text-[11px] text-red-500 hover:bg-red-500/10"
                        >
                          Remove
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <form
                  onSubmit={handleCreateQuestion}
                  className="border-t border-[var(--ios-separator)] pt-3 space-y-2.5 text-[12px]"
                >
                  <p className="font-semibold text-[var(--ios-label-secondary)]">
                    Add Quiz Question
                  </p>
                  <input
                    type="text"
                    placeholder="Question prompt"
                    value={qPrompt}
                    onChange={(e) => setQPrompt(e.target.value)}
                    className="w-full rounded-md border border-[var(--ios-glass-border)] bg-[var(--ios-bg)] px-2.5 py-1.5"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {qOptions.map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <input
                          type="radio"
                          name="correctIndex"
                          checked={qCorrectIndex === idx}
                          onChange={() => setQCorrectIndex(idx)}
                          aria-label={`Mark option ${idx + 1} as correct`}
                        />
                        <input
                          type="text"
                          placeholder={`Option ${idx + 1}`}
                          value={opt}
                          onChange={(e) => {
                            const next = [...qOptions];
                            next[idx] = e.target.value;
                            setQOptions(next);
                          }}
                          className="w-full rounded-md border border-[var(--ios-glass-border)] bg-[var(--ios-bg)] px-2 py-1"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select
                      value={qDifficulty}
                      onChange={(e) =>
                        setQDifficulty(
                          e.target.value as "foundation" | "olympiad"
                        )
                      }
                      aria-label="Question difficulty"
                      className="rounded-md border border-[var(--ios-glass-border)] bg-[var(--ios-bg)] px-2 py-1"
                    >
                      <option value="foundation">Foundation</option>
                      <option value="olympiad">Olympiad</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Brief explanation"
                      value={qExplanation}
                      onChange={(e) => setQExplanation(e.target.value)}
                      className="sm:col-span-2 rounded-md border border-[var(--ios-glass-border)] bg-[var(--ios-bg)] px-2.5 py-1"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-md border border-[var(--ios-glass-border)] bg-[var(--ios-elevated-secondary)] px-3 py-1.5 font-medium hover:border-[var(--ios-accent)] disabled:opacity-50"
                  >
                    Add Question
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <div
            className={`${
              editingChallenge ? "xl:col-span-7" : "xl:col-span-12"
            } rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] overflow-x-auto`}
          >
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[var(--ios-separator)] text-[11px] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
                  <th className="py-2.5 px-3.5">Challenge</th>
                  <th className="py-2.5 px-3">Target</th>
                  <th className="py-2.5 px-3">XP Reward</th>
                  <th className="py-2.5 px-3">State</th>
                  <th className="py-2.5 px-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ios-separator)]">
                {challenges.map((ch) => (
                  <tr
                    key={ch.id}
                    className="hover:bg-[var(--ios-elevated-secondary)]/50"
                  >
                    <td className="py-2.5 px-3.5">
                      <p className="font-medium">{ch.title}</p>
                      <p className="text-[11px] text-[var(--ios-label-secondary)]">
                        {ch.description}
                      </p>
                    </td>
                    <td className="py-2.5 px-3 tabular-nums">{ch.target}</td>
                    <td className="py-2.5 px-3 tabular-nums">
                      {ch.xpReward} XP
                    </td>
                    <td className="py-2.5 px-3 text-[12px]">
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-[11px] font-medium ${
                          ch.isActive
                            ? "bg-emerald-500/15 text-emerald-500"
                            : "bg-zinc-500/15 text-zinc-400"
                        }`}
                      >
                        {ch.isActive ? "Active" : "Paused"}
                      </span>
                    </td>
                    <td className="py-2.5 px-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openChallengeEditor(ch)}
                        className="rounded-md border border-[var(--ios-glass-border)] px-2.5 py-1 text-[12px] font-medium hover:bg-[var(--ios-elevated-secondary)]"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {editingChallenge && (
            <div className="xl:col-span-5 rounded-lg border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--ios-separator)] pb-2">
                <h2 className="text-[15px] font-semibold">
                  Edit Challenge: {editingChallenge.slug}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingChallenge(null)}
                  className="text-[12px] text-[var(--ios-label-secondary)] hover:underline"
                >
                  Close
                </button>
              </div>
              <form
                onSubmit={handleSaveChallenge}
                className="space-y-3 text-[13px]"
              >
                <div>
                  <label className="block text-[11px] font-medium text-[var(--ios-label-secondary)] mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    value={chTitle}
                    onChange={(e) => setChTitle(e.target.value)}
                    className="w-full rounded-md border border-[var(--ios-glass-border)] bg-[var(--ios-bg)] px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--ios-label-secondary)] mb-1">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={chDescription}
                    onChange={(e) => setChDescription(e.target.value)}
                    className="w-full rounded-md border border-[var(--ios-glass-border)] bg-[var(--ios-bg)] px-2.5 py-1.5"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--ios-label-secondary)] mb-1">
                      XP Reward
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={2000}
                      required
                      value={chXpReward}
                      onChange={(e) => setChXpReward(e.target.value)}
                      className="w-full rounded-md border border-[var(--ios-glass-border)] bg-[var(--ios-bg)] px-2.5 py-1.5 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--ios-label-secondary)] mb-1">
                      Completion Target
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      required
                      value={chTarget}
                      onChange={(e) => setChTarget(e.target.value)}
                      className="w-full rounded-md border border-[var(--ios-glass-border)] bg-[var(--ios-bg)] px-2.5 py-1.5 tabular-nums"
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-[13px]">
                  <input
                    type="checkbox"
                    checked={chActive}
                    onChange={(e) => setChActive(e.target.checked)}
                  />
                  <span>Active on user challenges board</span>
                </label>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-md bg-[var(--ios-accent)] px-3.5 py-1.5 text-[12px] font-semibold text-white disabled:opacity-50"
                >
                  {saving ? "Saving…" : "Save Challenge"}
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
