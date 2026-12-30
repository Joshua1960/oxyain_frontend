"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { scaleGameXp } from "@/lib/oxyain-data";
import { generateUnique } from "@/lib/game/random-deck";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { soundFX } from "@/lib/game/sound";
import { SFPlayIcon } from "@/components/icons/SFSymbols";
import {
  FinishPanel,
  HudBar,
  randInt,
  shuffle,
  type AzTestGamesArenaProps,
  type RunPhase,
} from "./az-shared";

/* =========================================================================
   9. CALCUDOKU GRID (3×3 Latin Square Arithmetic Cages)
   ========================================================================= */

interface CageDef {
  cells: number[]; // indices 0..8
  label: string;
  color: string;
}

interface CalcudokuPuzzle {
  solution: number[];
  cages: CageDef[];
}

function generateCalcudoku(): CalcudokuPuzzle {
  return generateUnique(
    "calcudoku-grid",
    () => {
      const digits = shuffle([1, 2, 3]);
      const baseRows = [
        [0, 1, 2],
        [1, 2, 0],
        [2, 0, 1],
      ];
      const rowOrder = shuffle([0, 1, 2]);
      const colOrder = shuffle([0, 1, 2]);
      const solution: number[] = [];
      for (const r of rowOrder) {
        for (const c of colOrder) {
          solution.push(digits[baseRows[r][c]]);
        }
      }

      const partitions: number[][][] = [
        [[0, 1], [2, 5], [3, 6], [4, 7, 8]],
        [[0, 3], [1, 2], [4, 5], [6, 7, 8]],
        [[0, 1, 2], [3, 4], [5, 8], [6, 7]],
      ];
      const partIdx = randInt(0, partitions.length - 1);
      const chosen = partitions[partIdx];
      const palette = ["#FFA365", "#38BDF8", "#30D158", "#A78BFA"];

      const cages: CageDef[] = chosen.map((cells, idx) => {
        const vals = cells.map((i) => solution[i]);
        let label = "";
        if (cells.length === 2 && Math.random() < 0.45) {
          label = `${Math.abs(vals[0] - vals[1])}−`;
        } else if (Math.random() < 0.45) {
          label = `${vals.reduce((a, b) => a * b, 1)}×`;
        } else {
          label = `${vals.reduce((a, b) => a + b, 0)}+`;
        }
        return { cells, label, color: palette[idx % palette.length] };
      });

      return { solution, cages };
    },
    (p) => `${p.solution.join("")}|${p.cages.map((c) => `${c.cells.join(".")}:${c.label}`).join(",")}`,
  );
}

function checkCageMatch(vals: number[], label: string): boolean {
  if (vals.some((v) => v === 0)) return false;
  const target = parseInt(label, 10);
  if (label.endsWith("+")) return vals.reduce((a, b) => a + b, 0) === target;
  if (label.endsWith("×")) return vals.reduce((a, b) => a * b, 1) === target;
  if (label.endsWith("−") && vals.length === 2) return Math.abs(vals[0] - vals[1]) === target;
  return false;
}

export function CalcudokuEngine({ game, autoStart, onExit }: AzTestGamesArenaProps) {
  const { recordGameSession } = useOxyain();
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [puzzle, setPuzzle] = useState<CalcudokuPuzzle>(() => generateCalcudoku());
  const [grid, setGrid] = useState<number[]>(() => Array(9).fill(0));
  const [solvedCount, setSolvedCount] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [earnedXp, setEarnedXp] = useState(0);

  const cellCageMap = useMemo(() => {
    const map: Record<number, { cage: CageDef; isFirst: boolean }> = {};
    puzzle.cages.forEach((cage) => {
      cage.cells.forEach((cellIdx, pos) => {
        map[cellIdx] = { cage, isFirst: pos === 0 };
      });
    });
    return map;
  }, [puzzle]);

  const start = () => {
    setPuzzle(generateCalcudoku());
    setGrid(Array(9).fill(0));
    setSolvedCount(0);
    setScore(0);
    setFeedback(null);
    setPhase("playing");
  };

  const cycleCell = (idx: number) => {
    setFeedback(null);
    setGrid((prev) => {
      const next = [...prev];
      next[idx] = (next[idx] + 1) % 4;
      return next;
    });
  };

  const verifyGrid = () => {
    if (grid.some((v) => v === 0)) {
      setFeedback("Fill every cell with 1, 2, or 3 first.");
      return;
    }

    // Check rows & columns contain 1, 2, 3 uniquely
    for (let i = 0; i < 3; i += 1) {
      const rowSet = new Set([grid[i * 3], grid[i * 3 + 1], grid[i * 3 + 2]]);
      const colSet = new Set([grid[i], grid[i + 3], grid[i + 6]]);
      if (rowSet.size < 3 || colSet.size < 3) {
        soundFX.playWrongStumble();
        setFeedback("Each row and column must contain 1, 2, and 3 once.");
        return;
      }
    }

    // Check every arithmetic cage
    const allCagesOk = puzzle.cages.every((c) =>
      checkCageMatch(c.cells.map((idx) => grid[idx]), c.label),
    );
    if (!allCagesOk) {
      soundFX.playWrongStumble();
      setFeedback("One or more cage targets do not match yet.");
      return;
    }

    soundFX.playCorrectBoost(solvedCount + 1);
    const nextSolved = solvedCount + 1;
    const nextScore = score + 200;
    setSolvedCount(nextSolved);
    setScore(nextScore);

    if (nextSolved >= 3) {
      const xp = scaleGameXp(Math.max(60, Math.round(game.xpReward * 0.55 + nextSolved * 30)));
      setEarnedXp(xp);
      setPhase("finished");
      void recordGameSession({
        slug: game.slug,
        mode: "drill",
        score: nextScore,
        accuracy: 100,
        bestStreak: nextSolved,
        xpEarned: xp,
      });
    } else {
      setFeedback(`Solved! Loading Grid ${nextSolved + 1} of 3…`);
      window.setTimeout(() => {
        setPuzzle(generateCalcudoku());
        setGrid(Array(9).fill(0));
        setFeedback(null);
      }, 750);
    }
  };

  if (phase === "ready") {
    return (
      <div className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
        <p className="text-[0.9375rem] text-[var(--ios-label-secondary)] max-w-md mx-auto">
          {game.description}
        </p>
        <button type="button" onClick={start} className="oxyain-btn-primary ios-touch px-8 cursor-pointer">
          <SFPlayIcon className="w-4 h-4" />
          <span>Start Calcudoku</span>
        </button>
      </div>
    );
  }

  if (phase === "finished") {
    return (
      <FinishPanel
        title="Calcudoku Cleared"
        score={score}
        secondaryLabel="Grids"
        secondaryValue={`${solvedCount} / 3`}
        earnedXp={earnedXp}
        onRestart={start}
        onExit={onExit}
      />
    );
  }

  return (
    <div className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4 sm:p-6 space-y-5">
      <HudBar leftLabel={`Grid ${solvedCount + 1} / 3 · Digits 1–3`} score={score} />

      <div className="grid grid-cols-3 gap-2.5 max-w-[290px] mx-auto">
        {grid.map((val, idx) => {
          const meta = cellCageMap[idx];
          return (
            <button
              key={idx}
              type="button"
              onClick={() => cycleCell(idx)}
              style={{ borderColor: meta.cage.color }}
              className="relative aspect-square rounded-2xl bg-[#0B0D12] border-2 flex items-center justify-center font-mono text-[1.75rem] font-extrabold text-white cursor-pointer active:scale-95 transition-transform"
            >
              {meta.isFirst && (
                <span
                  style={{ color: meta.cage.color }}
                  className="absolute top-1.5 left-2 text-[0.75rem] font-extrabold leading-none"
                >
                  {meta.cage.label}
                </span>
              )}
              <span>{val === 0 ? "·" : val}</span>
            </button>
          );
        })}
      </div>

      {feedback && (
        <p role="status" className="text-center text-[0.875rem] font-semibold text-[var(--ios-accent)]">
          {feedback}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => {
            setGrid(Array(9).fill(0));
            setFeedback(null);
          }}
          className="oxyain-btn-secondary ios-touch px-5 text-[0.875rem] cursor-pointer"
        >
          Clear Grid
        </button>
        <button
          type="button"
          onClick={verifyGrid}
          className="oxyain-btn-primary ios-touch px-7 text-[0.9375rem] cursor-pointer"
        >
          Check Grid
        </button>
      </div>
    </div>
  );
}

/* =========================================================================
   10. BALLOON RISK EDGE (Decision Making / BART)
   ========================================================================= */

export function BalloonRiskEngine({ game, autoStart, onExit }: AzTestGamesArenaProps) {
  const { recordGameSession } = useOxyain();
  const TOTAL_BALLOONS = 8;
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [balloonNum, setBalloonNum] = useState(1);
  const [pumps, setPumps] = useState(0);
  const [burstSeq, setBurstSeq] = useState<number[]>(() =>
    shuffle([4, 5, 6, 7, 8, 9, 10, 11, 12, 13]).slice(0, TOTAL_BALLOONS),
  );
  const burstLimit = burstSeq[balloonNum - 1] ?? 8;
  const [bankedScore, setBankedScore] = useState(0);
  const [popped, setPopped] = useState(false);
  const [popCount, setPopCount] = useState(0);
  const [statusMsg, setStatusMsg] = useState("Pump to grow points, or Bank to stay safe.");
  const [earnedXp, setEarnedXp] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const advanceBalloon = (nextTotalScore: number, nextPopCount: number) => {
    if (balloonNum >= TOTAL_BALLOONS) {
      const xp = scaleGameXp(Math.max(45, Math.round(game.xpReward * 0.45 + nextTotalScore / 8)));
      setEarnedXp(xp);
      setPhase("finished");
      void recordGameSession({
        slug: game.slug,
        mode: "drill",
        score: nextTotalScore,
        bestStreak: TOTAL_BALLOONS - nextPopCount,
        xpEarned: xp,
      });
    } else {
      const nextNum = balloonNum + 1;
      setBalloonNum(nextNum);
      setPumps(0);
      setPopped(false);
      setStatusMsg("New balloon ready — calibrate your risk!");
    }
  };

  const start = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    const seq = shuffle([4, 5, 6, 7, 8, 9, 10, 11, 12, 13]).slice(0, TOTAL_BALLOONS);
    setBurstSeq(seq);
    setBalloonNum(1);
    setPumps(0);
    setBankedScore(0);
    setPopped(false);
    setPopCount(0);
    setStatusMsg("Pump to grow points, or Bank to stay safe.");
    setPhase("playing");
  };

  const pump = () => {
    if (popped) return;
    const nextPumps = pumps + 1;
    if (nextPumps >= burstLimit) {
      soundFX.playWrongStumble();
      setPopped(true);
      setPumps(nextPumps);
      const nextPops = popCount + 1;
      setPopCount(nextPops);
      setStatusMsg("POPPED! Unbanked pot lost.");
      timerRef.current = window.setTimeout(() => advanceBalloon(bankedScore, nextPops), 950);
    } else {
      soundFX.playCorrectBoost(nextPumps);
      setPumps(nextPumps);
      setStatusMsg(`Pot: +${nextPumps * 15} pts — keep pumping or bank now.`);
    }
  };

  const bank = () => {
    if (popped || pumps === 0) return;
    soundFX.playVictoryFanfare(pumps >= 6);
    const nextTotal = bankedScore + pumps * 15;
    setBankedScore(nextTotal);
    setStatusMsg(`Banked +${pumps * 15} pts safely!`);
    advanceBalloon(nextTotal, popCount);
  };

  if (phase === "ready") {
    return (
      <div className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
        <p className="text-[0.9375rem] text-[var(--ios-label-secondary)] max-w-md mx-auto">
          {game.description}
        </p>
        <button type="button" onClick={start} className="oxyain-btn-primary ios-touch px-8 cursor-pointer">
          <SFPlayIcon className="w-4 h-4" />
          <span>Start Risk Game</span>
        </button>
      </div>
    );
  }

  if (phase === "finished") {
    return (
      <FinishPanel
        title="Risk Edge Complete"
        score={bankedScore}
        secondaryLabel="Saved"
        secondaryValue={`${TOTAL_BALLOONS - popCount} / ${TOTAL_BALLOONS}`}
        earnedXp={earnedXp}
        onRestart={start}
        onExit={onExit}
      />
    );
  }

  const radius = Math.min(72, 26 + pumps * 4.2);
  const balloonColor = popped
    ? "#FF453A"
    : pumps >= 9
      ? "#FF453A"
      : pumps >= 5
        ? "#FFA365"
        : "#38BDF8";

  return (
    <div className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4 sm:p-6 space-y-5">
      <HudBar
        leftLabel={`Balloon ${balloonNum} / ${TOTAL_BALLOONS}`}
        score={bankedScore}
        rightExtra={
          <span className="rounded-full bg-[var(--ios-accent)]/16 text-[var(--ios-accent)] px-3 py-1 text-[0.8125rem] font-bold tabular-nums">
            Pot: {pumps * 15}
          </span>
        }
      />

      <div className="rounded-[22px] bg-[#0B0D12] border border-white/[0.1] h-[200px] flex items-center justify-center">
        <svg aria-hidden="true" viewBox="0 0 180 180" className="h-44 w-44">
          {popped ? (
            <g stroke="#FF453A" strokeWidth="4" strokeLinecap="round">
              <line x1="90" y1="20" x2="90" y2="54" />
              <line x1="90" y1="126" x2="90" y2="160" />
              <line x1="22" y1="90" x2="54" y2="90" />
              <line x1="126" y1="90" x2="158" y2="90" />
              <line x1="40" y1="40" x2="64" y2="64" />
              <line x1="116" y1="116" x2="140" y2="140" />
              <line x1="140" y1="40" x2="116" y2="64" />
              <line x1="64" y1="116" x2="40" y2="140" />
            </g>
          ) : (
            <g>
              <line x1="90" y1={90 + radius} x2="90" y2="168" stroke="rgba(255,255,255,0.4)" strokeWidth="2" />
              <circle cx="90" cy="86" r={radius} fill={balloonColor} />
              <circle cx={90 - radius * 0.3} cy={86 - radius * 0.3} r={Math.max(4, radius * 0.16)} fill="#FFFFFF" fillOpacity="0.45" />
              <text x="90" y="92" fill="#0B0D12" fontSize="16" fontWeight="800" textAnchor="middle">
                +{pumps * 15}
              </text>
            </g>
          )}
        </svg>
      </div>

      <p className="text-center text-[0.875rem] font-semibold text-[var(--ios-label-secondary)]">
        {statusMsg}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          disabled={popped}
          onClick={pump}
          className="oxyain-btn-primary ios-touch px-7 text-[0.9375rem] cursor-pointer"
        >
          Pump Balloon (+15)
        </button>
        <button
          type="button"
          disabled={popped || pumps === 0}
          onClick={bank}
          className="oxyain-btn-secondary ios-touch px-6 text-[0.9375rem] cursor-pointer"
        >
          Bank Points
        </button>
      </div>
    </div>
  );
}


/* =========================================================================
   11. SKYSCRAPERS (4×4 Visibility-Clue Tower Deduction)
   ========================================================================= */

function countVisibleTowers(line: number[]): number {
  let maxSeen = 0;
  let visible = 0;
  for (const h of line) {
    if (h > maxSeen) {
      maxSeen = h;
      visible += 1;
    }
  }
  return visible;
}

interface SkyscraperPuzzle {
  solution: number[][];
  top: number[];
  bottom: number[];
  left: number[];
  right: number[];
}

function generateSkyscraperPuzzle(): SkyscraperPuzzle {
  return generateUnique(
    "skyscrapers",
    () => {
      const digits = shuffle([1, 2, 3, 4]);
      const base = [
        [0, 1, 2, 3],
        [1, 2, 3, 0],
        [2, 3, 0, 1],
        [3, 0, 1, 2],
      ];
      const rOrder = shuffle([0, 1, 2, 3]);
      const cOrder = shuffle([0, 1, 2, 3]);
      const solution = rOrder.map((r) => cOrder.map((c) => digits[base[r][c]]));

      const left = solution.map((row) => countVisibleTowers(row));
      const right = solution.map((row) => countVisibleTowers([...row].reverse()));
      const top = [0, 1, 2, 3].map((c) => countVisibleTowers([0, 1, 2, 3].map((r) => solution[r][c])));
      const bottom = [0, 1, 2, 3].map((c) =>
        countVisibleTowers([3, 2, 1, 0].map((r) => solution[r][c])),
      );

      return { solution, top, bottom, left, right };
    },
    (p) => `${p.top.join("")}-${p.right.join("")}-${p.bottom.join("")}-${p.left.join("")}`,
  );
}

function clueState(line: number[], expected: number): "pending" | "ok" | "bad" {
  if (line.some((v) => v === 0)) return "pending";
  return new Set(line).size === 4 && countVisibleTowers(line) === expected ? "ok" : "bad";
}

export function SkyscrapersEngine({ game, autoStart, onExit }: AzTestGamesArenaProps) {
  const { recordGameSession } = useOxyain();
  const TOTAL_GRIDS = 3;
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [puzzle, setPuzzle] = useState<SkyscraperPuzzle>(() => generateSkyscraperPuzzle());
  const [grid, setGrid] = useState<number[][]>(() =>
    Array.from({ length: 4 }, () => [0, 0, 0, 0]),
  );
  const [solvedCount, setSolvedCount] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [earnedXp, setEarnedXp] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const start = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setPuzzle(generateSkyscraperPuzzle());
    setGrid(Array.from({ length: 4 }, () => [0, 0, 0, 0]));
    setSolvedCount(0);
    setScore(0);
    setFeedback(null);
    setPhase("playing");
  };

  const cycleCell = (r: number, c: number) => {
    setFeedback(null);
    setGrid((prev) =>
      prev.map((row, ri) =>
        ri === r ? row.map((v, ci) => (ci === c ? (v + 1) % 5 : v)) : row,
      ),
    );
  };

  const verify = () => {
    if (grid.flat().some((v) => v === 0)) {
      setFeedback("Fill every cell with tower heights 1–4 first.");
      return;
    }

    for (let i = 0; i < 4; i += 1) {
      if (new Set(grid[i]).size < 4 || new Set(grid.map((row) => row[i])).size < 4) {
        soundFX.playWrongStumble();
        setFeedback("Every row and column must contain 1, 2, 3, and 4 once.");
        return;
      }
    }

    const cluesOk =
      grid.every((row, r) => countVisibleTowers(row) === puzzle.left[r]) &&
      grid.every((row, r) => countVisibleTowers([...row].reverse()) === puzzle.right[r]) &&
      [0, 1, 2, 3].every(
        (c) => countVisibleTowers(grid.map((row) => row[c])) === puzzle.top[c],
      ) &&
      [0, 1, 2, 3].every(
        (c) => countVisibleTowers([...grid].reverse().map((row) => row[c])) === puzzle.bottom[c],
      );

    if (!cluesOk) {
      soundFX.playWrongStumble();
      setFeedback("One or more edge visibility clues do not match yet.");
      return;
    }

    soundFX.playCorrectBoost(solvedCount + 1);
    const nextSolved = solvedCount + 1;
    const nextScore = score + 250;
    setSolvedCount(nextSolved);
    setScore(nextScore);

    if (nextSolved >= TOTAL_GRIDS) {
      const xp = scaleGameXp(Math.max(65, Math.round(game.xpReward * 0.6 + nextSolved * 32)));
      setEarnedXp(xp);
      setPhase("finished");
      void recordGameSession({
        slug: game.slug,
        mode: "drill",
        score: nextScore,
        accuracy: 100,
        bestStreak: nextSolved,
        xpEarned: xp,
      });
    } else {
      setFeedback(`Skyline solved! Loading Grid ${nextSolved + 1} of ${TOTAL_GRIDS}…`);
      timerRef.current = window.setTimeout(() => {
        setPuzzle(generateSkyscraperPuzzle());
        setGrid(Array.from({ length: 4 }, () => [0, 0, 0, 0]));
        setFeedback(null);
      }, 750);
    }
  };

  if (phase === "ready") {
    return (
      <div className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
        <p className="text-[0.9375rem] text-[var(--ios-label-secondary)] max-w-md mx-auto">
          {game.description}
        </p>
        <button type="button" onClick={start} className="oxyain-btn-primary ios-touch px-8 cursor-pointer">
          <SFPlayIcon className="w-4 h-4" />
          <span>Start Skyscrapers</span>
        </button>
      </div>
    );
  }

  if (phase === "finished") {
    return (
      <FinishPanel
        title="Skyscrapers Cleared"
        score={score}
        secondaryLabel="Grids"
        secondaryValue={`${solvedCount} / ${TOTAL_GRIDS}`}
        earnedXp={earnedXp}
        onRestart={start}
        onExit={onExit}
      />
    );
  }

  const cluePillCls = (state: "pending" | "ok" | "bad") =>
    state === "ok"
      ? "text-[#30D158] bg-[#30D158]/16 border-[#30D158]/40"
      : state === "bad"
        ? "text-[#FF6961] bg-[#FF453A]/16 border-[#FF453A]/40"
        : "text-[var(--ios-accent)] bg-[var(--ios-elevated-secondary)] border-[var(--ios-glass-border)]";

  return (
    <div className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4 sm:p-6 space-y-5">
      <HudBar leftLabel={`Skyline ${solvedCount + 1} / ${TOTAL_GRIDS} · Heights 1–4`} score={score} />

      <div className="grid grid-cols-6 gap-1.5 sm:gap-2 max-w-[340px] mx-auto items-center">
        <div />
        {puzzle.top.map((clue, c) => (
          <span
            key={`t-${c}`}
            className={`aspect-square rounded-lg border flex items-center justify-center font-mono text-[0.875rem] font-extrabold ${cluePillCls(
              clueState(grid.map((row) => row[c]), clue),
            )}`}
          >
            {clue}
          </span>
        ))}
        <div />

        {grid.map((row, r) => (
          <React.Fragment key={`r-${r}`}>
            <span
              className={`aspect-square rounded-lg border flex items-center justify-center font-mono text-[0.875rem] font-extrabold ${cluePillCls(
                clueState(row, puzzle.left[r]),
              )}`}
            >
              {puzzle.left[r]}
            </span>

            {row.map((val, c) => (
              <button
                key={`c-${r}-${c}`}
                type="button"
                onClick={() => cycleCell(r, c)}
                aria-label={`Row ${r + 1} Column ${c + 1}, height ${val || "empty"}`}
                className={`aspect-square min-h-[44px] rounded-xl border-2 font-mono text-[1.25rem] sm:text-[1.375rem] font-extrabold cursor-pointer active:scale-95 transition-transform flex items-center justify-center ${
                  val === 0
                    ? "bg-[#0B0D12] border-white/[0.14] text-white/30"
                    : val === 4
                      ? "bg-[#FFA365] border-[#FFA365] text-[#0B0D12]"
                      : "bg-[#18181B] border-white/25 text-white"
                }`}
              >
                {val === 0 ? "·" : val}
              </button>
            ))}

            <span
              className={`aspect-square rounded-lg border flex items-center justify-center font-mono text-[0.875rem] font-extrabold ${cluePillCls(
                clueState([...row].reverse(), puzzle.right[r]),
              )}`}
            >
              {puzzle.right[r]}
            </span>
          </React.Fragment>
        ))}

        <div />
        {puzzle.bottom.map((clue, c) => (
          <span
            key={`b-${c}`}
            className={`aspect-square rounded-lg border flex items-center justify-center font-mono text-[0.875rem] font-extrabold ${cluePillCls(
              clueState([...grid].reverse().map((row) => row[c]), clue),
            )}`}
          >
            {clue}
          </span>
        ))}
        <div />
      </div>

      {feedback && (
        <p role="status" className="text-center text-[0.875rem] font-semibold text-[var(--ios-accent)]">
          {feedback}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => {
            setGrid(Array.from({ length: 4 }, () => [0, 0, 0, 0]));
            setFeedback(null);
          }}
          className="oxyain-btn-secondary ios-touch px-5 text-[0.875rem] cursor-pointer"
        >
          Clear Grid
        </button>
        <button
          type="button"
          onClick={verify}
          className="oxyain-btn-primary ios-touch px-7 text-[0.9375rem] cursor-pointer"
        >
          Check Skyline
        </button>
      </div>
    </div>
  );
}

/* =========================================================================
   12. PEEK (Bayesian Evidence & Cost-of-Information Game)
   ========================================================================= */

type PeekColor = "amber" | "cyan";

export function PeekDecisionEngine({ game, autoStart, onExit }: AzTestGamesArenaProps) {
  const { recordGameSession } = useOxyain();
  const TOTAL_ROUNDS = 8;
  const MAX_BOXES = 8;
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [round, setRound] = useState(0);
  const [machineSeq, setMachineSeq] = useState<PeekColor[]>(() =>
    shuffle<PeekColor>(["amber", "amber", "amber", "amber", "cyan", "cyan", "cyan", "cyan"]),
  );
  const machine = machineSeq[round] ?? "amber";
  const [draws, setDraws] = useState<PeekColor[]>([]);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [revealMsg, setRevealMsg] = useState<string | null>(null);
  const [earnedXp, setEarnedXp] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const start = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setMachineSeq(
      shuffle<PeekColor>(["amber", "amber", "amber", "amber", "cyan", "cyan", "cyan", "cyan"]),
    );
    setRound(0);
    setDraws([]);
    setScore(0);
    setCorrectCount(0);
    setRevealMsg(null);
    setPhase("playing");
  };

  const potentialPot = Math.max(20, 100 - draws.length * 10);
  const amberCount = draws.filter((d) => d === "amber").length;
  const cyanCount = draws.filter((d) => d === "cyan").length;

  const openBox = () => {
    if (revealMsg || draws.length >= MAX_BOXES) return;
    const isMajority = Math.random() < 0.65;
    const sample: PeekColor = isMajority
      ? machine
      : machine === "amber"
        ? "cyan"
        : "amber";
    soundFX.playCorrectBoost(1);
    setDraws((prev) => [...prev, sample]);
  };

  const makeCall = (guess: PeekColor) => {
    if (revealMsg) return;
    const ok = guess === machine;
    const delta = ok ? potentialPot : -40;
    const nextScore = Math.max(0, score + delta);
    const nextCorrect = ok ? correctCount + 1 : correctCount;

    if (ok) {
      soundFX.playVictoryFanfare(potentialPot >= 70);
      setRevealMsg(`Correct! Hidden machine was ${machine.toUpperCase()} (+${potentialPot} pts).`);
    } else {
      soundFX.playWrongStumble();
      setRevealMsg(`Missed — hidden machine was ${machine.toUpperCase()} (−40 pts).`);
    }

    setScore(nextScore);
    setCorrectCount(nextCorrect);

    timerRef.current = window.setTimeout(() => {
      if (round + 1 >= TOTAL_ROUNDS) {
        const xp = scaleGameXp(Math.max(50, Math.round(game.xpReward * 0.5 + nextScore / 10)));
        setEarnedXp(xp);
        setPhase("finished");
        void recordGameSession({
          slug: game.slug,
          mode: "drill",
          score: nextScore,
          accuracy: Math.round((nextCorrect / TOTAL_ROUNDS) * 100),
          bestStreak: nextCorrect,
          xpEarned: xp,
        });
      } else {
        setRound((r) => r + 1);
        setDraws([]);
        setRevealMsg(null);
      }
    }, 1100);
  };

  if (phase === "ready") {
    return (
      <div className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
        <div className="flex items-center justify-center gap-3">
          <span className="h-10 w-10 rounded-full bg-[#FFA365]" />
          <span className="text-[1.125rem] font-bold text-[var(--ios-label-tertiary)]">vs</span>
          <span className="h-10 w-10 rounded-full bg-[#38BDF8]" />
        </div>
        <p className="text-[0.9375rem] text-[var(--ios-label-secondary)] max-w-md mx-auto">
          {game.description}
        </p>
        <button type="button" onClick={start} className="oxyain-btn-primary ios-touch px-8 cursor-pointer">
          <SFPlayIcon className="w-4 h-4" />
          <span>Start Peek</span>
        </button>
      </div>
    );
  }

  if (phase === "finished") {
    return (
      <FinishPanel
        title="Peek Complete"
        score={score}
        secondaryLabel="Accuracy"
        secondaryValue={`${Math.round((correctCount / TOTAL_ROUNDS) * 100)}%`}
        earnedXp={earnedXp}
        onRestart={start}
        onExit={onExit}
      />
    );
  }

  return (
    <div className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4 sm:p-6 space-y-5">
      <HudBar
        leftLabel={`Round ${round + 1} / ${TOTAL_ROUNDS}`}
        score={score}
        rightExtra={
          <span className="rounded-full bg-[var(--ios-accent)]/16 text-[var(--ios-accent)] px-3 py-1 text-[0.8125rem] font-bold tabular-nums">
            Pot: {potentialPot}
          </span>
        }
      />

      <div className="rounded-[22px] bg-[#0B0D12] border border-white/[0.1] p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
          {Array.from({ length: MAX_BOXES }).map((_, idx) => {
            const sample = draws[idx];
            return (
              <div
                key={idx}
                className={`aspect-square rounded-2xl border flex items-center justify-center ${
                  sample === "amber"
                    ? "bg-[#FFA365]/20 border-[#FFA365]"
                    : sample === "cyan"
                      ? "bg-[#38BDF8]/20 border-[#38BDF8]"
                      : "bg-white/[0.06] border-white/[0.12]"
                }`}
              >
                {sample ? (
                  <span
                    className={`h-6 w-6 rounded-full ${
                      sample === "amber" ? "bg-[#FFA365]" : "bg-[#38BDF8]"
                    }`}
                  />
                ) : (
                  <span className="font-mono text-[0.875rem] font-bold text-white/35">?</span>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-center gap-4 text-[0.8125rem] font-bold tabular-nums">
          <span className="text-[#FFA365]">Amber: {amberCount}</span>
          <span className="text-white/30">·</span>
          <span className="text-[#38BDF8]">Cyan: {cyanCount}</span>
        </div>
      </div>

      {revealMsg ? (
        <p role="status" className="text-center text-[0.9375rem] font-bold text-[var(--ios-accent)]">
          {revealMsg}
        </p>
      ) : (
        <div className="space-y-3">
          <button
            type="button"
            disabled={draws.length >= MAX_BOXES}
            onClick={openBox}
            className="oxyain-btn-secondary ios-touch w-full text-[0.9375rem] cursor-pointer"
          >
            {draws.length >= MAX_BOXES ? "All Boxes Opened" : `Open Box (−10 pts · ${MAX_BOXES - draws.length} left)`}
          </button>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => makeCall("amber")}
              className="ios-touch min-h-[50px] rounded-2xl bg-[#FFA365] text-[#0B0D12] font-bold text-[0.9375rem] cursor-pointer active:scale-95 transition-transform"
            >
              Amber Machine
            </button>
            <button
              type="button"
              onClick={() => makeCall("cyan")}
              className="ios-touch min-h-[50px] rounded-2xl bg-[#38BDF8] text-[#0B0D12] font-bold text-[0.9375rem] cursor-pointer active:scale-95 transition-transform"
            >
              Cyan Machine
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

