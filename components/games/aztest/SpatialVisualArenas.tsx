"use client";

import React, { useEffect, useRef, useState } from "react";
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
  type Cell,
  type RunPhase,
} from "./az-shared";

/* =========================================================================
   1. MENTAL ROTATION (Spatial) — Asymmetric 5×5 Polyominoes
   ========================================================================= */


const BASE_CHIRAL_SHAPES: Cell[][] = [
  [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 3]],
  [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [1, 0]],
  [[1, 0], [2, 0], [2, 1], [1, 1], [0, 1], [0, 2], [0, 3]],
  [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2], [3, 2], [3, 1]],
  [[0, 1], [1, 1], [1, 0], [2, 0], [2, 1], [2, 2], [3, 2]],
  [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [1, 1], [1, 2]],
  [[1, 0], [1, 1], [0, 1], [0, 2], [1, 2], [2, 2], [2, 3]],
  [[0, 0], [0, 1], [1, 1], [2, 1], [2, 0], [3, 0], [2, 2]],
  [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [3, 0], [2, 2]],
  [[0, 2], [1, 2], [1, 1], [1, 0], [2, 0], [3, 0], [0, 3]],
  [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3], [1, 1], [2, 1]],
  [[0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [2, 0], [3, 0]],
  [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [3, 2], [0, 1]],
  [[1, 0], [1, 1], [1, 2], [2, 2], [2, 3], [3, 3], [0, 1]],
  [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3], [2, 3], [2, 0]],
  [[0, 2], [1, 2], [2, 2], [2, 1], [3, 1], [3, 0], [1, 3]],
];

function normalizeCells(cells: Cell[]): Cell[] {
  const minX = Math.min(...cells.map((c) => c[0]));
  const minY = Math.min(...cells.map((c) => c[1]));
  const shifted = cells.map(([x, y]): Cell => [x - minX, y - minY]);
  const maxX = Math.max(...shifted.map((c) => c[0]));
  const maxY = Math.max(...shifted.map((c) => c[1]));
  const offX = Math.floor((4 - maxX) / 2);
  const offY = Math.floor((4 - maxY) / 2);
  return shifted.map(([x, y]): Cell => [x + offX, y + offY]);
}

function shapeKey(cells: Cell[]): string {
  const minX = Math.min(...cells.map((c) => c[0]));
  const minY = Math.min(...cells.map((c) => c[1]));
  return cells
    .map(([x, y]) => `${x - minX},${y - minY}`)
    .sort()
    .join("|");
}

function rotateCells(cells: Cell[], turns: number): Cell[] {
  let curr = cells.map(([x, y]): Cell => [x, y]);
  for (let t = 0; t < ((turns % 4) + 4) % 4; t += 1) {
    curr = curr.map(([x, y]): Cell => [-y, x]);
  }
  return normalizeCells(curr);
}

function mirrorCells(cells: Cell[]): Cell[] {
  return normalizeCells(cells.map(([x, y]): Cell => [-x, y]));
}

function buildRotationPuzzle() {
  return generateUnique(
    "mental-rotation",
    () => {
      const shapeIdx = randInt(0, BASE_CHIRAL_SHAPES.length - 1);
      const raw = BASE_CHIRAL_SHAPES[shapeIdx];
      const baseTurns = randInt(0, 3);
      const target = rotateCells(raw, baseTurns);
      const correctTurn = randInt(1, 3);
      const correct = rotateCells(target, correctTurn);
      const mirrored = mirrorCells(target);

      const usedKeys = new Set<string>([shapeKey(correct)]);
      const options: { cells: Cell[]; isCorrect: boolean }[] = [
        { cells: correct, isCorrect: true },
      ];

      for (const t of shuffle([0, 1, 2, 3])) {
        if (options.length >= 4) break;
        const cand = rotateCells(mirrored, t);
        const k = shapeKey(cand);
        if (!usedKeys.has(k)) {
          usedKeys.add(k);
          options.push({ cells: cand, isCorrect: false });
        }
      }

      let guard = 0;
      while (options.length < 4 && guard < 20) {
        guard += 1;
        const tweaked: Cell[] = correct.slice(0, -1);
        const [lx, ly] = correct[correct.length - 1];
        tweaked.push([(lx + guard) % 5, (ly + 1) % 5]);
        const norm = normalizeCells(tweaked);
        const k = shapeKey(norm);
        if (!usedKeys.has(k)) {
          usedKeys.add(k);
          options.push({ cells: norm, isCorrect: false });
        }
      }

      return {
        target,
        correctAngle: correctTurn * 90,
        sig: `${shapeIdx}-${baseTurns}-${correctTurn}`,
        options: shuffle(options),
      };
    },
    (p) => p.sig,
  );
}

function PolyominoSvg({
  cells,
  fill = "#FFA365",
  accent = "#FFD4B3",
  size = "w-24 h-24 sm:w-28 sm:h-28",
}: {
  cells: Cell[];
  fill?: string;
  accent?: string;
  size?: string;
}) {
  return (
    <svg aria-hidden="true" viewBox="0 0 110 110" className={size}>
      {cells.map(([x, y], i) => (
        <g key={`${x}-${y}-${i}`} transform={`translate(${10 + x * 18}, ${10 + y * 18})`}>
          <rect width="16" height="16" rx="3.5" fill={fill} />
          <rect x="2" y="2" width="12" height="4" rx="1.5" fill={accent} fillOpacity="0.65" />
        </g>
      ))}
    </svg>
  );
}

export function MentalRotationEngine({ game, autoStart, onExit }: AzTestGamesArenaProps) {
  const { recordGameSession } = useOxyain();
  const TOTAL_ROUNDS = 8;
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [earnedXp, setEarnedXp] = useState(0);
  const [puzzle, setPuzzle] = useState(() => buildRotationPuzzle());
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const start = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setRound(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setSelected(null);
    setPuzzle(buildRotationPuzzle());
    setPhase("playing");
  };

  const pick = (idx: number) => {
    if (selected !== null) return;
    setSelected(idx);
    const ok = puzzle.options[idx].isCorrect;
    const nextStreak = ok ? streak + 1 : 0;
    const nextScore = ok ? score + 120 + streak * 25 : score;
    const nextBest = Math.max(bestStreak, nextStreak);
    const nextCorrect = ok ? correctCount + 1 : correctCount;

    if (ok) {
      soundFX.playCorrectBoost(nextStreak);
      setScore(nextScore);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setCorrectCount(nextCorrect);
    } else {
      soundFX.playWrongStumble();
      setStreak(0);
    }

    timerRef.current = window.setTimeout(() => {
      if (round + 1 >= TOTAL_ROUNDS) {
        const xp = scaleGameXp(Math.max(60, Math.round(game.xpReward * 0.5 + nextCorrect * 18)));
        setEarnedXp(xp);
        setPhase("finished");
        void recordGameSession({
          slug: game.slug,
          mode: "drill",
          score: nextScore,
          accuracy: Math.round((nextCorrect / TOTAL_ROUNDS) * 100),
          bestStreak: nextBest,
          xpEarned: xp,
        });
      } else {
        setRound((r) => r + 1);
        setSelected(null);
        setPuzzle(buildRotationPuzzle());
      }
    }, 900);
  };

  if (phase === "ready") {
    return (
      <div className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
        <div className="mx-auto w-fit rounded-2xl bg-[var(--ios-elevated-secondary)] p-4 border border-[var(--ios-glass-border)]">
          <PolyominoSvg cells={puzzle.target} />
        </div>
        <p className="text-[0.9375rem] text-[var(--ios-label-secondary)] max-w-md mx-auto">
          {game.description}
        </p>
        <button type="button" onClick={start} className="oxyain-btn-primary ios-touch px-8 cursor-pointer">
          <SFPlayIcon className="w-4 h-4" />
          <span>Start Spatial Test</span>
        </button>
      </div>
    );
  }

  if (phase === "finished") {
    return (
      <FinishPanel
        title="Rotation Complete"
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
      <HudBar leftLabel={`Round ${round + 1} / ${TOTAL_ROUNDS}`} score={score} streak={streak} />

      <div className="flex flex-col items-center gap-2">
        <p className="text-[0.75rem] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
          Target Figure (Rotate — Do Not Flip)
        </p>
        <div className="rounded-2xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-accent)]/50 p-3 sm:p-4">
          <PolyominoSvg cells={puzzle.target} size="w-28 h-28 sm:w-32 sm:h-32" />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {puzzle.options.map((opt, idx) => {
          const isChosen = selected === idx;
          const borderCls =
            selected === null
              ? "border-[var(--ios-glass-border)] hover:border-[var(--ios-accent)]"
              : opt.isCorrect
                ? "border-[var(--ios-green)] bg-[var(--ios-green)]/12"
                : isChosen
                  ? "border-[var(--ios-red)] bg-[var(--ios-red)]/12"
                  : "border-[var(--ios-glass-border)] opacity-50";

          return (
            <button
              key={idx}
              type="button"
              disabled={selected !== null}
              onClick={() => pick(idx)}
              aria-label={`Option ${idx + 1}`}
              className={`ios-touch rounded-2xl bg-[var(--ios-elevated-secondary)] border-2 p-3 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 ${borderCls}`}
            >
              <PolyominoSvg
                cells={opt.cells}
                fill={selected !== null && opt.isCorrect ? "#30D158" : "#FFFFFF"}
                accent="#FFA365"
                size="w-20 h-20 sm:w-24 sm:h-24"
              />
              <span className="text-[0.75rem] font-bold text-[var(--ios-label-tertiary)]">
                #{idx + 1}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* =========================================================================
   2. ABSTRACT MATRICES (Raven-style 3×3 Geometric Matrices)
   ========================================================================= */

type AbsShape = "circle" | "square" | "triangle" | "diamond";
type AbsFill = "solid" | "outline" | "striped";

interface AbsCell {
  shape: AbsShape;
  fill: AbsFill;
  count: 1 | 2 | 3;
  rotation: number;
}

const ABS_SHAPES: AbsShape[] = ["circle", "square", "triangle", "diamond"];
const ABS_FILLS: AbsFill[] = ["solid", "outline", "striped"];

function absKey(c: AbsCell): string {
  return `${c.shape}|${c.fill}|${c.count}|${c.rotation}`;
}

function buildAbstractMatrix() {
  return generateUnique(
    "abstract-matrices",
    () => {
      const shapeRow = shuffle(ABS_SHAPES).slice(0, 3);
      const fillRow = shuffle(ABS_FILLS);
      const countShift = randInt(0, 2);
      const rotStep = [0, 45, 90][randInt(0, 2)];
      const fillMode = randInt(0, 1);

      const grid: AbsCell[][] = [0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => ({
          shape: shapeRow[(c + r) % 3],
          fill: fillMode === 0 ? fillRow[(r + c) % 3] : fillRow[(c + 2 * r) % 3],
          count: ((((c + r + countShift) % 3) + 1) as 1 | 2 | 3),
          rotation: (r + c) * rotStep,
        })),
      );

      const answer = grid[2][2];
      const used = new Set<string>([absKey(answer)]);
      const options: { cell: AbsCell; isCorrect: boolean }[] = [
        { cell: answer, isCorrect: true },
      ];

      while (options.length < 4) {
        const candidate: AbsCell = {
          shape: shapeRow[randInt(0, 2)],
          fill: fillRow[randInt(0, 2)],
          count: (randInt(1, 3) as 1 | 2 | 3),
          rotation: randInt(0, 2) * rotStep,
        };
        const k = absKey(candidate);
        if (!used.has(k)) {
          used.add(k);
          options.push({ cell: candidate, isCorrect: false });
        }
      }

      return { grid, options: shuffle(options) };
    },
    (p) => `${p.grid.flat().map(absKey).join(";")}`,
  );
}

function AbstractTileSvg({
  cell,
  size = "w-14 h-14 sm:w-16 sm:h-16",
}: {
  cell: AbsCell;
  size?: string;
}) {
  const color = cell.fill === "solid" ? "#FFA365" : cell.fill === "striped" ? "#FFFFFF" : "#38BDF8";
  const fillVal = cell.fill === "outline" ? "none" : color;
  const positions =
    cell.count === 1
      ? [[40, 40]]
      : cell.count === 2
        ? [[26, 40], [54, 40]]
        : [[40, 22], [25, 53], [55, 53]];
  const r = cell.count === 1 ? 19 : cell.count === 2 ? 12 : 10;

  return (
    <svg aria-hidden="true" viewBox="0 0 80 80" className={size}>
      {positions.map(([cx, cy], i) => (
        <g key={i} transform={`translate(${cx}, ${cy}) rotate(${cell.rotation})`}>
          {cell.shape === "circle" && (
            <circle r={r} fill={fillVal} stroke={color} strokeWidth="3.5" strokeDasharray={cell.fill === "striped" ? "5 3" : undefined} />
          )}
          {cell.shape === "square" && (
            <rect x={-r} y={-r} width={r * 2} height={r * 2} rx="3" fill={fillVal} stroke={color} strokeWidth="3.5" />
          )}
          {cell.shape === "triangle" && (
            <polygon points={`0,${-r} ${r},${r} ${-r},${r}`} fill={fillVal} stroke={color} strokeWidth="3.5" strokeLinejoin="round" />
          )}
          {cell.shape === "diamond" && (
            <polygon points={`0,${-r * 1.1} ${r * 1.05},0 0,${r * 1.1} ${-r * 1.05},0`} fill={fillVal} stroke={color} strokeWidth="3.5" strokeLinejoin="round" />
          )}
          {cell.fill === "striped" && (
            <line x1={-r * 0.7} y1="0" x2={r * 0.7} y2="0" stroke="#0B0D12" strokeWidth="3" />
          )}
        </g>
      ))}
    </svg>
  );
}

export function AbstractMatricesEngine({ game, autoStart, onExit }: AzTestGamesArenaProps) {
  const { recordGameSession } = useOxyain();
  const TOTAL_ROUNDS = 8;
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [earnedXp, setEarnedXp] = useState(0);
  const [puzzle, setPuzzle] = useState(() => buildAbstractMatrix());
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const start = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setRound(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setSelected(null);
    setPuzzle(buildAbstractMatrix());
    setPhase("playing");
  };

  const pick = (idx: number) => {
    if (selected !== null) return;
    setSelected(idx);
    const ok = puzzle.options[idx].isCorrect;
    const nextStreak = ok ? streak + 1 : 0;
    const nextScore = ok ? score + 130 + streak * 25 : score;
    const nextBest = Math.max(bestStreak, nextStreak);
    const nextCorrect = ok ? correctCount + 1 : correctCount;

    if (ok) {
      soundFX.playCorrectBoost(nextStreak);
      setScore(nextScore);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setCorrectCount(nextCorrect);
    } else {
      soundFX.playWrongStumble();
      setStreak(0);
    }

    timerRef.current = window.setTimeout(() => {
      if (round + 1 >= TOTAL_ROUNDS) {
        const xp = scaleGameXp(Math.max(60, Math.round(game.xpReward * 0.55 + nextCorrect * 20)));
        setEarnedXp(xp);
        setPhase("finished");
        void recordGameSession({
          slug: game.slug,
          mode: "drill",
          score: nextScore,
          accuracy: Math.round((nextCorrect / TOTAL_ROUNDS) * 100),
          bestStreak: nextBest,
          xpEarned: xp,
        });
      } else {
        setRound((r) => r + 1);
        setSelected(null);
        setPuzzle(buildAbstractMatrix());
      }
    }, 950);
  };

  if (phase === "ready") {
    return (
      <div className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
        <div className="mx-auto grid grid-cols-3 gap-2 w-fit rounded-2xl bg-[var(--ios-elevated-secondary)] p-3 border border-[var(--ios-glass-border)]">
          {puzzle.grid.flat().map((cell, i) => (
            <div key={i} className="rounded-xl bg-[#0B0D12] p-1">
              {i === 8 ? (
                <div className="w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center font-display text-[1.5rem] font-extrabold text-[#FFA365]">
                  ?
                </div>
              ) : (
                <AbstractTileSvg cell={cell} size="w-12 h-12 sm:w-14 sm:h-14" />
              )}
            </div>
          ))}
        </div>
        <p className="text-[0.9375rem] text-[var(--ios-label-secondary)] max-w-md mx-auto">
          {game.description}
        </p>
        <button type="button" onClick={start} className="oxyain-btn-primary ios-touch px-8 cursor-pointer">
          <SFPlayIcon className="w-4 h-4" />
          <span>Start Matrix</span>
        </button>
      </div>
    );
  }

  if (phase === "finished") {
    return (
      <FinishPanel
        title="Matrices Complete"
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
      <HudBar leftLabel={`Matrix ${round + 1} / ${TOTAL_ROUNDS}`} score={score} streak={streak} />

      <div className="mx-auto grid grid-cols-3 gap-2 sm:gap-2.5 w-full max-w-[300px]">
        {puzzle.grid.flat().map((cell, i) => (
          <div
            key={i}
            className={`aspect-square rounded-2xl flex items-center justify-center border ${
              i === 8
                ? "bg-[var(--ios-accent)]/15 border-2 border-[var(--ios-accent)]"
                : "bg-[#0B0D12] border-white/[0.1]"
            }`}
          >
            {i === 8 ? (
              <span className="font-display text-[1.75rem] font-extrabold text-[var(--ios-accent)]">?</span>
            ) : (
              <AbstractTileSvg cell={cell} size="w-16 h-16 sm:w-20 sm:h-20" />
            )}
          </div>
        ))}
      </div>

      <p className="text-center text-[0.75rem] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
        Pick the missing tile
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {puzzle.options.map((opt, idx) => {
          const isChosen = selected === idx;
          const borderCls =
            selected === null
              ? "border-white/[0.14] hover:border-[#FFA365]"
              : opt.isCorrect
                ? "border-[#30D158] bg-[#30D158]/15"
                : isChosen
                  ? "border-[#FF453A] bg-[#FF453A]/15"
                  : "border-white/[0.08] opacity-45";

          return (
            <button
              key={idx}
              type="button"
              disabled={selected !== null}
              onClick={() => pick(idx)}
              aria-label={`Matrix choice ${idx + 1}`}
              className={`ios-touch rounded-2xl bg-[#0B0D12] border-2 p-3 flex items-center justify-center transition-all cursor-pointer active:scale-95 ${borderCls}`}
            >
              <AbstractTileSvg cell={opt.cell} size="w-16 h-16 sm:w-20 sm:h-20" />
            </button>
          );
        })}
      </div>
    </div>
  );
}


/* =========================================================================
   8. CUBE FOLDING 3D (2D Cross Net — Find Opposite Face)
   ========================================================================= */

interface CubeFace {
  symbol: string;
  bg: string;
  fg: string;
}

const CUBE_FACE_POOL: CubeFace[] = [
  { symbol: "A", bg: "#FFA365", fg: "#0B0D12" },
  { symbol: "B", bg: "#38BDF8", fg: "#0B0D12" },
  { symbol: "C", bg: "#30D158", fg: "#0B0D12" },
  { symbol: "D", bg: "#A78BFA", fg: "#0B0D12" },
  { symbol: "E", bg: "#FACC15", fg: "#0B0D12" },
  { symbol: "F", bg: "#F472B6", fg: "#0B0D12" },
];

// 3 mathematically verified 2D cube net geometries (every pair folds strictly opposite)
const CUBE_NETS: { name: string; layout: { idx: number; col: number; row: number }[] }[] = [
  {
    name: "classic-cross",
    layout: [
      { idx: 0, col: 2, row: 1 },
      { idx: 1, col: 1, row: 2 },
      { idx: 2, col: 2, row: 2 },
      { idx: 3, col: 3, row: 2 },
      { idx: 4, col: 2, row: 3 },
      { idx: 5, col: 2, row: 4 },
    ],
  },
  {
    name: "t-shift-141",
    layout: [
      { idx: 0, col: 1, row: 1 },
      { idx: 1, col: 1, row: 2 },
      { idx: 2, col: 2, row: 2 },
      { idx: 3, col: 3, row: 2 },
      { idx: 5, col: 4, row: 2 },
      { idx: 4, col: 3, row: 3 },
    ],
  },
  {
    name: "offset-141",
    layout: [
      { idx: 0, col: 3, row: 1 },
      { idx: 1, col: 1, row: 2 },
      { idx: 2, col: 2, row: 2 },
      { idx: 3, col: 3, row: 2 },
      { idx: 5, col: 4, row: 2 },
      { idx: 4, col: 1, row: 3 },
    ],
  },
];

// Exact mathematical opposite pairs across all 3 nets above: (0 <-> 4), (1 <-> 3), (2 <-> 5)
const OPPOSITE_INDEX: Record<number, number> = { 0: 4, 4: 0, 1: 3, 3: 1, 2: 5, 5: 2 };

function buildCubeNetPuzzle() {
  return generateUnique(
    "cube-folding",
    () => {
      const netIdx = randInt(0, CUBE_NETS.length - 1);
      const faces = shuffle(CUBE_FACE_POOL);
      const targetSlot = randInt(0, 5);
      const answerSlot = OPPOSITE_INDEX[targetSlot];
      const answer = faces[answerSlot];
      const distractors = shuffle(
        faces.filter((_, i) => i !== targetSlot && i !== answerSlot),
      ).slice(0, 3);
      return {
        netIdx,
        faces,
        targetSlot,
        answerSymbol: answer.symbol,
        options: shuffle([answer, ...distractors]),
      };
    },
    (p) => `${p.netIdx}|${p.targetSlot}|${p.faces.map((f) => f.symbol).join("")}`,
  );
}

export function CubeFoldingEngine({ game, autoStart, onExit }: AzTestGamesArenaProps) {
  const { recordGameSession } = useOxyain();
  const TOTAL = 8;
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [earnedXp, setEarnedXp] = useState(0);
  const [puzzle, setPuzzle] = useState(() => buildCubeNetPuzzle());
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const start = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setRound(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setSelected(null);
    setPuzzle(buildCubeNetPuzzle());
    setPhase("playing");
  };

  const pick = (symbol: string) => {
    if (selected !== null) return;
    setSelected(symbol);
    const ok = symbol === puzzle.answerSymbol;
    const nextStreak = ok ? streak + 1 : 0;
    const nextScore = ok ? score + 125 + streak * 25 : score;
    const nextBest = Math.max(bestStreak, nextStreak);
    const nextCorrect = ok ? correctCount + 1 : correctCount;

    if (ok) {
      soundFX.playCorrectBoost(nextStreak);
      setScore(nextScore);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setCorrectCount(nextCorrect);
    } else {
      soundFX.playWrongStumble();
      setStreak(0);
    }

    timerRef.current = window.setTimeout(() => {
      if (round + 1 >= TOTAL) {
        const xp = scaleGameXp(Math.max(60, Math.round(game.xpReward * 0.55 + nextCorrect * 18)));
        setEarnedXp(xp);
        setPhase("finished");
        void recordGameSession({
          slug: game.slug,
          mode: "drill",
          score: nextScore,
          accuracy: Math.round((nextCorrect / TOTAL) * 100),
          bestStreak: nextBest,
          xpEarned: xp,
        });
      } else {
        setRound((r) => r + 1);
        setSelected(null);
        setPuzzle(buildCubeNetPuzzle());
      }
    }, 950);
  };

  const net = CUBE_NETS[puzzle.netIdx] ?? CUBE_NETS[0];
  const slotLayout = net.layout;

  if (phase === "ready") {
    return (
      <div className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
        <p className="text-[0.9375rem] text-[var(--ios-label-secondary)] max-w-md mx-auto">
          {game.description}
        </p>
        <button type="button" onClick={start} className="oxyain-btn-primary ios-touch px-8 cursor-pointer">
          <SFPlayIcon className="w-4 h-4" />
          <span>Start Cube Folding</span>
        </button>
      </div>
    );
  }

  if (phase === "finished") {
    return (
      <FinishPanel
        title="Cube Folding Complete"
        score={score}
        secondaryLabel="Accuracy"
        secondaryValue={`${Math.round((correctCount / TOTAL) * 100)}%`}
        earnedXp={earnedXp}
        onRestart={start}
        onExit={onExit}
      />
    );
  }

  return (
    <div className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4 sm:p-6 space-y-5">
      <HudBar leftLabel={`Net ${round + 1} / ${TOTAL}`} score={score} streak={streak} />

      <div className="grid grid-cols-3 grid-rows-4 gap-2 w-fit mx-auto p-3 rounded-2xl bg-[#0B0D12] border border-white/[0.1]">
        {slotLayout.map(({ idx, col, row }) => {
          const face = puzzle.faces[idx];
          const isTarget = idx === puzzle.targetSlot;
          return (
            <div
              key={idx}
              style={{ gridColumn: col, gridRow: row, backgroundColor: face.bg, color: face.fg }}
              className={`h-14 w-14 sm:h-16 sm:w-16 rounded-xl flex items-center justify-center font-display text-[1.375rem] font-extrabold ${
                isTarget ? "ring-4 ring-white" : ""
              }`}
            >
              {face.symbol}
            </div>
          );
        })}
      </div>

      <p className="text-center text-[0.9375rem] font-semibold text-[var(--ios-label)]">
        Which face folds opposite{" "}
        <span className="text-[var(--ios-accent)] font-extrabold">
          {puzzle.faces[puzzle.targetSlot].symbol}
        </span>
        ?
      </p>

      <div className="grid grid-cols-4 gap-2.5 max-w-sm mx-auto">
        {puzzle.options.map((opt) => {
          const isChosen = selected === opt.symbol;
          const isCorrect = opt.symbol === puzzle.answerSymbol;
          const ring =
            selected === null
              ? "border-transparent"
              : isCorrect
                ? "border-[#30D158] ring-2 ring-[#30D158]"
                : isChosen
                  ? "border-[#FF453A] ring-2 ring-[#FF453A]"
                  : "opacity-45 border-transparent";
          return (
            <button
              key={opt.symbol}
              type="button"
              disabled={selected !== null}
              onClick={() => pick(opt.symbol)}
              style={{ backgroundColor: opt.bg, color: opt.fg }}
              className={`ios-touch aspect-square rounded-2xl border-2 font-display text-[1.375rem] font-extrabold cursor-pointer transition-transform active:scale-95 ${ring}`}
            >
              {opt.symbol}
            </button>
          );
        })}
      </div>
    </div>
  );
}


/* =========================================================================
   13. PAPER FOLDING (Fold & Punch Symmetry across 4×4 Sheet)
   ========================================================================= */

type FoldMode = "vertical" | "horizontal" | "quarter";

interface PaperFoldPuzzle {
  mode: FoldMode;
  punches: Cell[];
  answer: Cell[];
  options: { holes: Cell[]; isCorrect: boolean }[];
}

function holesKey(cells: Cell[]): string {
  const unique = Array.from(new Set(cells.map(([x, y]) => `${x},${y}`))).sort();
  return unique.join("|");
}

function reflectHoles(mode: FoldMode, punches: Cell[]): Cell[] {
  const set = new Map<string, Cell>();
  const add = (x: number, y: number) => set.set(`${x},${y}`, [x, y]);

  for (const [x, y] of punches) {
    add(x, y);
    if (mode === "vertical" || mode === "quarter") {
      add(3 - x, y);
    }
    if (mode === "horizontal" || mode === "quarter") {
      add(x, 3 - y);
    }
    if (mode === "quarter") {
      add(3 - x, 3 - y);
    }
  }
  return Array.from(set.values());
}

function buildPaperFoldPuzzle(): PaperFoldPuzzle {
  return generateUnique(
    "paper-folding",
    () => {
      const modes: FoldMode[] = ["vertical", "horizontal", "quarter"];
      const mode = modes[randInt(0, modes.length - 1)];

      const validFlap: Cell[] = [];
      for (let y = 0; y < 4; y += 1) {
        for (let x = 0; x < 4; x += 1) {
          if (mode === "vertical" && x >= 2) continue;
          if (mode === "horizontal" && y >= 2) continue;
          if (mode === "quarter" && (x >= 2 || y >= 2)) continue;
          validFlap.push([x, y]);
        }
      }

      const punchCount = mode === "quarter" ? 1 : randInt(1, 2);
      const punches = shuffle(validFlap).slice(0, punchCount);
      const answer = reflectHoles(mode, punches);

      const used = new Set<string>([holesKey(answer)]);
      const options: { holes: Cell[]; isCorrect: boolean }[] = [
        { holes: answer, isCorrect: true },
      ];

      let guard = 0;
      while (options.length < 4 && guard < 40) {
        guard += 1;
        const altPunches = shuffle(validFlap).slice(0, punchCount);
        const altHoles =
          guard % 2 === 0
            ? reflectHoles(mode, altPunches)
            : reflectHoles(modes[(modes.indexOf(mode) + 1) % 3], punches);
        const key = holesKey(altHoles);
        if (!used.has(key)) {
          used.add(key);
          options.push({ holes: altHoles, isCorrect: false });
        }
      }

      return { mode, punches, answer, options: shuffle(options) };
    },
    (p) => `${p.mode}|${holesKey(p.punches)}`,
  );
}

function HoleGridSvg({
  holes,
  size = "w-20 h-20 sm:w-24 sm:h-24",
  holeFill = "#FFA365",
}: {
  holes: Cell[];
  size?: string;
  holeFill?: string;
}) {
  const holeSet = new Set(holes.map(([x, y]) => `${x},${y}`));
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className={size}>
      <rect x="6" y="6" width="88" height="88" rx="12" fill="#18181B" stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" />
      <line x1="50" y1="8" x2="50" y2="92" stroke="rgba(255,255,255,0.12)" strokeDasharray="3 3" strokeWidth="1.5" />
      <line x1="8" y1="50" x2="92" y2="50" stroke="rgba(255,255,255,0.12)" strokeDasharray="3 3" strokeWidth="1.5" />
      {[0, 1, 2, 3].flatMap((y) =>
        [0, 1, 2, 3].map((x) => {
          const punched = holeSet.has(`${x},${y}`);
          return (
            <circle
              key={`${x}-${y}`}
              cx={17 + x * 22}
              cy={17 + y * 22}
              r={punched ? 6.5 : 2.2}
              fill={punched ? holeFill : "rgba(255,255,255,0.14)"}
            />
          );
        }),
      )}
    </svg>
  );
}

function FoldPromptSvg({ mode, punches }: { mode: FoldMode; punches: Cell[] }) {
  const punchSet = new Set(punches.map(([x, y]) => `${x},${y}`));
  const foldLabel =
    mode === "vertical"
      ? "Fold Left ↔ Right"
      : mode === "horizontal"
        ? "Fold Top ↕ Bottom"
        : "Quarter Fold (Both)";

  return (
    <div className="flex flex-col items-center gap-2">
      <span className="text-[0.75rem] font-semibold uppercase tracking-wider text-[var(--ios-accent)]">
        {foldLabel}
      </span>
      <svg aria-hidden="true" viewBox="0 0 116 116" className="w-28 h-28 sm:w-32 sm:h-32">
        <rect x="8" y="8" width="100" height="100" rx="14" fill="#0B0D12" stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" />
        {/* Shade active folded flap */}
        {mode === "vertical" && (
          <rect x="10" y="10" width="48" height="96" rx="10" fill="#FFA365" fillOpacity="0.18" />
        )}
        {mode === "horizontal" && (
          <rect x="10" y="10" width="96" height="48" rx="10" fill="#FFA365" fillOpacity="0.18" />
        )}
        {mode === "quarter" && (
          <rect x="10" y="10" width="48" height="48" rx="10" fill="#FFA365" fillOpacity="0.22" />
        )}
        {(mode === "vertical" || mode === "quarter") && (
          <line x1="58" y1="10" x2="58" y2="106" stroke="#FFA365" strokeDasharray="5 4" strokeWidth="2.5" />
        )}
        {(mode === "horizontal" || mode === "quarter") && (
          <line x1="10" y1="58" x2="106" y2="58" stroke="#FFA365" strokeDasharray="5 4" strokeWidth="2.5" />
        )}
        {[0, 1, 2, 3].flatMap((y) =>
          [0, 1, 2, 3].map((x) => {
            if (!punchSet.has(`${x},${y}`)) return null;
            return (
              <circle
                key={`${x}-${y}`}
                cx={21 + x * 24.5}
                cy={21 + y * 24.5}
                r="7.5"
                fill="#FFFFFF"
                stroke="#FFA365"
                strokeWidth="2.5"
              />
            );
          }),
        )}
      </svg>
    </div>
  );
}

export function PaperFoldingEngine({ game, autoStart, onExit }: AzTestGamesArenaProps) {
  const { recordGameSession } = useOxyain();
  const TOTAL = 8;
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [earnedXp, setEarnedXp] = useState(0);
  const [puzzle, setPuzzle] = useState<PaperFoldPuzzle>(() => buildPaperFoldPuzzle());
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const start = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setRound(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setSelected(null);
    setPuzzle(buildPaperFoldPuzzle());
    setPhase("playing");
  };

  const pick = (idx: number) => {
    if (selected !== null) return;
    setSelected(idx);
    const ok = puzzle.options[idx].isCorrect;
    const nextStreak = ok ? streak + 1 : 0;
    const nextScore = ok ? score + 125 + streak * 25 : score;
    const nextBest = Math.max(bestStreak, nextStreak);
    const nextCorrect = ok ? correctCount + 1 : correctCount;

    if (ok) {
      soundFX.playCorrectBoost(nextStreak);
      setScore(nextScore);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setCorrectCount(nextCorrect);
    } else {
      soundFX.playWrongStumble();
      setStreak(0);
    }

    timerRef.current = window.setTimeout(() => {
      if (round + 1 >= TOTAL) {
        const xp = scaleGameXp(Math.max(60, Math.round(game.xpReward * 0.55 + nextCorrect * 18)));
        setEarnedXp(xp);
        setPhase("finished");
        void recordGameSession({
          slug: game.slug,
          mode: "drill",
          score: nextScore,
          accuracy: Math.round((nextCorrect / TOTAL) * 100),
          bestStreak: nextBest,
          xpEarned: xp,
        });
      } else {
        setRound((r) => r + 1);
        setSelected(null);
        setPuzzle(buildPaperFoldPuzzle());
      }
    }, 950);
  };

  if (phase === "ready") {
    return (
      <div className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 sm:p-8 text-center space-y-5">
        <FoldPromptSvg mode={puzzle.mode} punches={puzzle.punches} />
        <p className="text-[0.9375rem] text-[var(--ios-label-secondary)] max-w-md mx-auto">
          {game.description}
        </p>
        <button type="button" onClick={start} className="oxyain-btn-primary ios-touch px-8 cursor-pointer">
          <SFPlayIcon className="w-4 h-4" />
          <span>Start Paper Folding</span>
        </button>
      </div>
    );
  }

  if (phase === "finished") {
    return (
      <FinishPanel
        title="Paper Folding Complete"
        score={score}
        secondaryLabel="Accuracy"
        secondaryValue={`${Math.round((correctCount / TOTAL) * 100)}%`}
        earnedXp={earnedXp}
        onRestart={start}
        onExit={onExit}
      />
    );
  }

  return (
    <div className="rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-4 sm:p-6 space-y-5">
      <HudBar leftLabel={`Sheet ${round + 1} / ${TOTAL}`} score={score} streak={streak} />
      <FoldPromptSvg mode={puzzle.mode} punches={puzzle.punches} />

      <p className="text-center text-[0.75rem] font-semibold uppercase tracking-wider text-[var(--ios-label-tertiary)]">
        Pick the unfolded hole pattern
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {puzzle.options.map((opt, idx) => {
          const isChosen = selected === idx;
          const borderCls =
            selected === null
              ? "border-[var(--ios-glass-border)] hover:border-[var(--ios-accent)]"
              : opt.isCorrect
                ? "border-[#30D158] bg-[#30D158]/15"
                : isChosen
                  ? "border-[#FF453A] bg-[#FF453A]/15"
                  : "border-[var(--ios-glass-border)] opacity-45";
          return (
            <button
              key={idx}
              type="button"
              disabled={selected !== null}
              onClick={() => pick(idx)}
              aria-label={`Unfolded pattern option ${idx + 1}`}
              className={`ios-touch rounded-2xl bg-[var(--ios-elevated-secondary)] border-2 p-2.5 flex items-center justify-center cursor-pointer active:scale-95 transition-transform ${borderCls}`}
            >
              <HoleGridSvg
                holes={opt.holes}
                holeFill={selected !== null && opt.isCorrect ? "#30D158" : "#FFA365"}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

