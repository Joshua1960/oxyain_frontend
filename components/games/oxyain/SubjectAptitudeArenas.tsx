"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { scaleGameXp } from "@/lib/oxyain-data";
import {
  drawNonRepeatingDeck,
  shuffleQuestionOptions,
} from "@/lib/game/random-deck";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { useGamePaused } from "@/components/games/GamePauseContext";
import { soundFX } from "@/lib/game/sound";
import { triggerHaptic } from "@/lib/pwa/haptics";
import { SFCheckSealIcon, SFClockIcon, SFPlayIcon, SFXMarkIcon } from "@/components/icons/SFSymbols";
import {
  FinishPanel,
  HudBar,
  randInt,
  shuffle,
  type OxyainGamesArenaProps,
  type RunPhase,
} from "./oxyain-shared";

const Game3DObjectStage = dynamic(
  () =>
    import("@/components/games/Game3DObjectStage").then(
      (m) => m.Game3DObjectStage,
    ),
  { ssr: false },
);

function verbalLevelMeta(idx: number): { level: 1 | 2 | 3; limitSec: number } {
  if (idx < 4) return { level: 1, limitSec: 18 };
  if (idx < 7) return { level: 2, limitSec: 15 };
  return { level: 3, limitSec: 12 };
}

function mechLevelMeta(idx: number): { level: 1 | 2 | 3; limitSec: number } {
  if (idx < 3) return { level: 1, limitSec: 20 };
  if (idx < 6) return { level: 2, limitSec: 16 };
  return { level: 3, limitSec: 13 };
}

/* =========================================================================
   6. VERBAL ANALOGIES (24-item randomized verbal reasoning bank)
   ========================================================================= */

interface VerbalItem {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

const VERBAL_BANK: VerbalItem[] = [
  { id: "v-1", prompt: "Brush : Painter :: Scalpel : ?", options: ["Chef", "Surgeon", "Pilot", "Sculptor"], correctIndex: 1, explanation: "A painter uses a brush; a surgeon uses a scalpel." },
  { id: "v-2", prompt: "Chapter : Book :: Verse : ?", options: ["Poem", "Library", "Desk", "Stage"], correctIndex: 0, explanation: "A book is divided into chapters; a poem is divided into verses." },
  { id: "v-3", prompt: "Arid : Dry :: Frigid : ?", options: ["Warm", "Cold", "Soft", "Loud"], correctIndex: 1, explanation: "Arid means extremely dry; frigid means extremely cold." },
  { id: "v-4", prompt: "Thermometer : Temperature :: Barometer : ?", options: ["Speed", "Pressure", "Humidity", "Sound"], correctIndex: 1, explanation: "A barometer measures atmospheric pressure." },
  { id: "v-5", prompt: "Expand : Contract :: Ascend : ?", options: ["Climb", "Hover", "Descend", "Glide"], correctIndex: 2, explanation: "These are direct antonym pairs." },
  { id: "v-6", prompt: "Seed : Tree :: Larva : ?", options: ["Leaf", "Butterfly", "Root", "Shell"], correctIndex: 1, explanation: "A seed develops into a tree; a larva develops into a butterfly." },
  { id: "v-7", prompt: "Composer : Symphony :: Architect : ?", options: ["Blueprint", "Violin", "Brick", "Museum"], correctIndex: 0, explanation: "A composer designs a symphony; an architect designs a blueprint." },
  { id: "v-8", prompt: "Telescope : Stars :: Microscope : ?", options: ["Planets", "Cells", "Clouds", "Mountains"], correctIndex: 1, explanation: "A microscope reveals microscopic cells." },
  { id: "v-9", prompt: "Opaque : Transparent :: Silent : ?", options: ["Mute", "Quiet", "Audible", "Hidden"], correctIndex: 2, explanation: "Opaque opposes transparent; silent opposes audible." },
  { id: "v-10", prompt: "Oasis : Desert :: Island : ?", options: ["Forest", "Ocean", "Canyon", "Tundra"], correctIndex: 1, explanation: "An oasis is surrounded by desert; an island is surrounded by ocean." },
  { id: "v-11", prompt: "Compass : Direction :: Clock : ?", options: ["North", "Time", "Map", "Distance"], correctIndex: 1, explanation: "A compass indicates direction; a clock indicates time." },
  { id: "v-12", prompt: "Prudent : Reckless :: Abundant : ?", options: ["Scarce", "Plentiful", "Generous", "Endless"], correctIndex: 0, explanation: "Prudent opposes reckless; abundant opposes scarce." },
  { id: "v-13", prompt: "Petal : Flower :: Spoke : ?", options: ["Road", "Wheel", "Engine", "Bell"], correctIndex: 1, explanation: "A petal is a radial part of a flower; a spoke is part of a wheel." },
  { id: "v-14", prompt: "Drought : Rain :: Famine : ?", options: ["Wind", "Food", "Heat", "Stone"], correctIndex: 1, explanation: "Drought is a shortage of rain; famine is a shortage of food." },
  { id: "v-15", prompt: "Benevolent : Kind :: Candid : ?", options: ["Secret", "Honest", "Bitter", "Lazy"], correctIndex: 1, explanation: "Benevolent means kind; candid means honest and frank." },
  { id: "v-16", prompt: "Author : Novel :: Playwright : ?", options: ["Essay", "Drama", "Poem", "Report"], correctIndex: 1, explanation: "A playwright writes a drama or play." },
  { id: "v-17", prompt: "Glacier : Ice :: Dune : ?", options: ["Water", "Sand", "Rock", "Grass"], correctIndex: 1, explanation: "A glacier is formed of ice; a dune is formed of sand." },
  { id: "v-18", prompt: "Anchor : Ship :: Brake : ?", options: ["Wing", "Vehicle", "Sail", "Track"], correctIndex: 1, explanation: "An anchor stops a ship; a brake stops a vehicle." },
  { id: "v-19", prompt: "Frugal : Wasteful :: Humble : ?", options: ["Modest", "Arrogant", "Quiet", "Polite"], correctIndex: 1, explanation: "Frugal opposes wasteful; humble opposes arrogant." },
  { id: "v-20", prompt: "Chorus : Song :: Stanza : ?", options: ["Speech", "Poem", "Novel", "Paint"], correctIndex: 1, explanation: "A stanza is a grouped section within a poem." },
  { id: "v-21", prompt: "Vaccination : Immunity :: Exercise : ?", options: ["Fatigue", "Fitness", "Sleep", "Diet"], correctIndex: 1, explanation: "Vaccination builds immunity; exercise builds fitness." },
  { id: "v-22", prompt: "Synonym of 'Transient':", options: ["Permanent", "Brief", "Heavy", "Certain"], correctIndex: 1, explanation: "Transient means lasting only for a short time." },
  { id: "v-23", prompt: "Antonym of 'Mitigate':", options: ["Ease", "Reduce", "Worsen", "Calm"], correctIndex: 2, explanation: "Mitigate means to make less severe; worsen is its opposite." },
  { id: "v-24", prompt: "Synonym of 'Pragmatic':", options: ["Practical", "Dreamy", "Fragile", "Hasty"], correctIndex: 0, explanation: "Pragmatic means guided by practical results." },
  { id: "v-25", prompt: "Battery : Electricity :: Dam : ?", options: ["Hydropower", "Fuel", "Timber", "Iron"], correctIndex: 0, explanation: "A dam harnesses flowing water for hydropower." },
  { id: "v-26", prompt: "Conductor : Orchestra :: Coach : ?", options: ["Stadium", "Team", "Trophy", "Whistle"], correctIndex: 1, explanation: "A conductor directs an orchestra; a coach directs a team." },
  { id: "v-27", prompt: "Antonym of 'Verbose':", options: ["Wordy", "Concise", "Loud", "Formal"], correctIndex: 1, explanation: "Verbose means overly wordy; concise means brief and clear." },
  { id: "v-28", prompt: "Peninsula : Land :: Bay : ?", options: ["Mountain", "Water", "Island", "Valley"], correctIndex: 1, explanation: "A peninsula extends land into water; a bay extends water into land." },
  { id: "v-29", prompt: "Synonym of 'Resolute':", options: ["Determined", "Wavering", "Timid", "Careless"], correctIndex: 0, explanation: "Resolute means firmly determined." },
  { id: "v-30", prompt: "Ruler : Length :: Protractor : ?", options: ["Weight", "Angle", "Area", "Time"], correctIndex: 1, explanation: "A protractor measures angles in degrees." },
  { id: "v-31", prompt: "Draft : Essay :: Sketch : ?", options: ["Painting", "Gallery", "Frame", "Brush"], correctIndex: 0, explanation: "A draft precedes an essay; a sketch precedes a painting." },
  { id: "v-32", prompt: "Antonym of 'Rigid':", options: ["Stiff", "Flexible", "Solid", "Sharp"], correctIndex: 1, explanation: "Rigid means unbending; flexible means easily bent or adapted." },
  { id: "v-33", prompt: "Fossil : Paleontologist :: Artifact : ?", options: ["Astronomer", "Archaeologist", "Botanist", "Biologist"], correctIndex: 1, explanation: "Archaeologists study human artifacts from history." },
  { id: "v-34", prompt: "Spark : Fire :: Rumor : ?", options: ["Silence", "Panic", "Water", "Stone"], correctIndex: 1, explanation: "A small spark can ignite a fire; a rumor can trigger panic." },
  { id: "v-35", prompt: "Synonym of 'Diligent':", options: ["Lazy", "Industrious", "Reckless", "Quiet"], correctIndex: 1, explanation: "Diligent means showing steady, careful effort." },
  { id: "v-36", prompt: "Orbit : Planet :: Track : ?", options: ["Cloud", "Train", "River", "Bridge"], correctIndex: 1, explanation: "A planet follows an orbit; a train follows a track." },
];

function drawVerbalDeck(count = 10): VerbalItem[] {
  return drawNonRepeatingDeck("verbal-analogies", VERBAL_BANK, count).map((item) => {
    const shuffled = shuffleQuestionOptions({
      options: [...item.options],
      correctIndex: item.correctIndex,
    });
    return {
      ...item,
      options: shuffled.options as [string, string, string, string],
      correctIndex: shuffled.correctIndex,
    };
  });
}

export function VerbalAnalogiesEngine({ game, autoStart, onExit }: OxyainGamesArenaProps) {
  const { recordGameSession } = useOxyain();
  const paused = useGamePaused();
  const TOTAL = 10;
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [deck, setDeck] = useState<VerbalItem[]>([]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [earnedXp, setEarnedXp] = useState(0);
  const [pulse, setPulse] = useState<"idle" | "correct" | "wrong">("idle");
  const [timeLeft, setTimeLeft] = useState(verbalLevelMeta(0).limitSec);

  const lvl = verbalLevelMeta(idx);

  useEffect(() => {
    const fresh = drawVerbalDeck(TOTAL);
    queueMicrotask(() => setDeck(fresh));
  }, []);

  useEffect(() => {
    if (paused || phase !== "playing" || deck.length === 0 || selected !== null) return;
    if (timeLeft <= 0) {
      queueMicrotask(() => {
        setSelected(-1);
        setStreak(0);
        setPulse("wrong");
        soundFX.playWrongStumble();
        triggerHaptic("medium");
      });
      return;
    }
    const id = window.setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => window.clearInterval(id);
  }, [deck.length, paused, phase, selected, timeLeft]);

  const start = () => {
    setDeck(drawVerbalDeck(TOTAL));
    setIdx(0);
    setSelected(null);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setPulse("idle");
    setTimeLeft(verbalLevelMeta(0).limitSec);
    setPhase("playing");
  };

  const item = deck[idx];

  const pick = (optIdx: number) => {
    if (!item || selected !== null || paused) return;
    setSelected(optIdx);
    const ok = optIdx === item.correctIndex;
    const nextStreak = ok ? streak + 1 : 0;
    setStreak(nextStreak);
    if (ok) {
      soundFX.playCorrectBoost(nextStreak);
      triggerHaptic("light");
      setPulse("correct");
      setScore((s) => s + 100 + streak * 20 + timeLeft * 5);
      setBestStreak((b) => Math.max(b, nextStreak));
      setCorrectCount((c) => c + 1);
    } else {
      soundFX.playWrongStumble();
      triggerHaptic("medium");
      setPulse("wrong");
    }
  };

  const next = () => {
    if (idx + 1 >= TOTAL) {
      const xp = scaleGameXp(Math.max(50, Math.round(game.xpReward * 0.5 + correctCount * 16)));
      setEarnedXp(xp);
      setPhase("finished");
      void recordGameSession({
        slug: game.slug,
        mode: "drill",
        score,
        accuracy: Math.round((correctCount / TOTAL) * 100),
        bestStreak,
        xpEarned: xp,
      });
    } else {
      const nextIdx = idx + 1;
      setIdx(nextIdx);
      setSelected(null);
      setPulse("idle");
      setTimeLeft(verbalLevelMeta(nextIdx).limitSec);
    }
  };

  useEffect(() => {
    if (paused || phase !== "playing" || !item) return;
    const onKey = (e: KeyboardEvent) => {
      if (selected === null) {
        const k = ["1", "2", "3", "4"].indexOf(e.key);
        if (k !== -1 && item.options[k] !== undefined) {
          e.preventDefault();
          pick(k);
        }
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (phase === "ready") {
    return (
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 text-center space-y-4">
        <p className="font-display text-[1.25rem] sm:text-[1.5rem] font-bold text-[var(--ios-label)]">
          Brush : Painter <span className="text-[var(--ios-label-tertiary)] mx-2">::</span> Scalpel : <span className="text-[var(--ios-accent)]">?</span>
        </p>
        <p className="text-[0.875rem] text-[var(--ios-label-secondary)] max-w-md mx-auto">
          {game.description}
        </p>
        <button type="button" onClick={start} className="oxyain-btn-primary ios-touch px-8 cursor-pointer">
          <SFPlayIcon className="w-4 h-4" />
          <span>Start Verbal Test</span>
        </button>
      </div>
    );
  }

  if (phase === "finished") {
    return (
      <div className="flex-1 min-h-0 flex flex-col justify-center">
        <FinishPanel
          title="Verbal Complete"
          score={score}
          secondaryLabel="Accuracy"
          secondaryValue={`${Math.round((correctCount / TOTAL) * 100)}%`}
          earnedXp={earnedXp}
          onRestart={start}
          onExit={onExit}
        />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="flex-1 min-h-0 flex items-center justify-center rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 text-center text-[0.875rem] text-[var(--ios-label-secondary)]">
        Preparing verbal questions…
      </div>
    );
  }

  const pct = Math.max(0, Math.min(100, (timeLeft / lvl.limitSec) * 100));

  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between overflow-y-auto no-scrollbar ios-game-stage rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-3.5 sm:p-5 gap-2.5">
      <HudBar
        leftLabel={`Lv ${lvl.level} · Q${idx + 1} / ${TOTAL}`}
        score={score}
        streak={streak}
        rightExtra={
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ios-elevated-secondary)] px-2.5 py-1 text-[0.75rem] font-semibold text-[var(--ios-accent)] tabular-nums">
            <SFClockIcon className="w-3.5 h-3.5" />
            {timeLeft}s
          </span>
        }
      />

      <div className="h-1.5 w-full rounded-full bg-[var(--ios-elevated-secondary)] overflow-hidden shrink-0">
        <div
          className={`h-full rounded-full transition-all duration-300 ${timeLeft <= 4 ? "bg-[var(--ios-red)]" : "bg-[var(--ios-accent)]"}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="flex-1 min-h-0 flex flex-col md:grid md:grid-cols-12 md:items-center gap-2.5 md:gap-5">
        <div className="flex flex-col gap-2.5 md:col-span-5">
          <Game3DObjectStage variant="prism" streak={streak} pulse={pulse} label={`Level ${lvl.level}`} />

          <h3 className="font-display text-[1.0625rem] sm:text-[1.25rem] font-semibold text-[var(--ios-label)]">
            {item.prompt}
          </h3>
        </div>

        <div className="mt-auto md:mt-0 flex flex-col gap-2 md:col-span-7">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {item.options.map((opt, optIdx) => {
              const isChosen = selected === optIdx;
              const isCorrect = optIdx === item.correctIndex;
              const cls =
                selected === null
                  ? "bg-[var(--ios-elevated-secondary)] border-[var(--ios-separator)] hover:border-[var(--ios-accent)]"
                  : isCorrect
                    ? "bg-[var(--ios-green)]/18 border-[var(--ios-green)] oxyain-pop-soft"
                    : isChosen
                      ? "bg-[var(--ios-red)]/18 border-[var(--ios-red)] oxyain-shake"
                      : "bg-[var(--ios-elevated-secondary)] border-[var(--ios-separator)] opacity-50";
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={selected !== null}
                  onClick={() => pick(optIdx)}
                  className={`ios-touch min-h-[48px] rounded-2xl border px-3.5 py-2.5 text-left text-[0.875rem] sm:text-[0.9375rem] font-semibold text-[var(--ios-label)] transition-colors cursor-pointer flex items-center justify-between gap-2 ${cls}`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <kbd className="hidden md:inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[var(--ios-glass-border)] text-[0.6875rem] font-semibold text-[var(--ios-label-secondary)]">
                      {optIdx + 1}
                    </kbd>
                    <span className="truncate">{opt}</span>
                  </span>
                  {selected !== null && isCorrect && <SFCheckSealIcon className="w-4 h-4 text-[var(--ios-green)] shrink-0" />}
                  {selected !== null && isChosen && !isCorrect && <SFXMarkIcon className="w-4 h-4 text-[var(--ios-red)] shrink-0" />}
                </button>
              );
            })}
          </div>
          {selected !== null && (
            <div className="shrink-0 rounded-2xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-separator)] px-3.5 py-2.5 flex items-center justify-between gap-3">
              <p className="text-[0.75rem] sm:text-[0.8125rem] text-[var(--ios-label-secondary)] line-clamp-2 min-w-0">
                {selected === -1 ? "Time's up! " : ""}
                {item.explanation}
              </p>
              <button type="button" onClick={next} className="oxyain-btn-primary ios-touch min-h-[42px] px-5 text-[0.875rem] shrink-0 cursor-pointer">
                {idx + 1 >= TOTAL ? "Finish" : "Next"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   7. MECHANICAL APTITUDE (SVG Schematics: Gears, Levers, Pulleys, Circuits)
   ========================================================================= */

interface MechItem {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correct: number;
  explanation: string;
  diagram: "gears2" | "gears3" | "lever" | "pulley" | "series" | "parallel" | "tank" | "springs";
}

const MECH_ITEMS: MechItem[] = [
  {
    id: "g2",
    prompt: "Gear A turns clockwise (CW). Which way does meshed Gear B turn?",
    options: ["Clockwise", "Counter-clockwise", "It locks", "Alternates"],
    correct: 1,
    explanation: "Directly meshed gears always rotate in opposite directions.",
    diagram: "gears2",
  },
  {
    id: "g3",
    prompt: "Three gears are meshed in a row (A–B–C). If A turns CW, which way does C turn?",
    options: ["Counter-clockwise", "Clockwise", "Does not turn", "Half speed CCW"],
    correct: 1,
    explanation: "A turns CW, B turns CCW, so C turns CW again.",
    diagram: "gears3",
  },
  {
    id: "lv",
    prompt: "A 10 kg weight sits 1 m left of the fulcrum. Where should a 5 kg weight sit on the right to balance?",
    options: ["0.5 m", "1 m", "2 m", "3 m"],
    correct: 2,
    explanation: "Torque balance: 10 × 1 = 5 × d, so d = 2 m.",
    diagram: "lever",
  },
  {
    id: "pl",
    prompt: "A single movable pulley holds a 40 kg load. Ignoring friction, how much pulling force lifts it?",
    options: ["10 kg", "20 kg", "40 kg", "80 kg"],
    correct: 1,
    explanation: "Two rope segments share the load, halving the required force to 20 kg.",
    diagram: "pulley",
  },
  {
    id: "sr",
    prompt: "In a series circuit with two identical bulbs, one bulb burns out. What happens to the second bulb?",
    options: ["Gets brighter", "Stays on", "Turns off", "Blinks"],
    correct: 2,
    explanation: "A break anywhere in a series loop interrupts current to every component.",
    diagram: "series",
  },
  {
    id: "pr",
    prompt: "In a parallel circuit with two bulbs, one bulb burns out. What happens to the other bulb?",
    options: ["Turns off", "Stays lit", "Shorts out", "Dims by half"],
    correct: 1,
    explanation: "Each parallel branch has its own closed path to the voltage source.",
    diagram: "parallel",
  },
  {
    id: "tk",
    prompt: "A tall tank has valves at top (A), middle (B), and bottom (C). Which valve sprays water the farthest?",
    options: ["Valve A (top)", "Valve B (middle)", "Valve C (bottom)", "All equal"],
    correct: 2,
    explanation: "Hydrostatic pressure increases with depth (P = ρgh), strongest at the bottom.",
    diagram: "tank",
  },
  {
    id: "sp",
    prompt: "Two identical springs hang side by side (parallel) supporting 10 kg vs. one spring supporting 10 kg. How much do the paired springs stretch?",
    options: ["Twice as far", "Half as far", "Same distance", "Four times as far"],
    correct: 1,
    explanation: "Two parallel springs share the 10 kg load (5 kg each), cutting extension in half.",
    diagram: "springs",
  },
];

function MechDiagram({ kind }: { kind: MechItem["diagram"] }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 260 110" className="w-full max-w-[300px] h-auto mx-auto">
      {(kind === "gears2" || kind === "gears3") && (
        <g stroke="#FFA365" strokeWidth="3" fill="#18181B">
          <circle cx={kind === "gears2" ? 95 : 65} cy="56" r="30" strokeDasharray="10 6" />
          <circle cx={kind === "gears2" ? 95 : 65} cy="56" r="8" fill="#FFA365" stroke="none" />
          <circle cx={kind === "gears2" ? 160 : 130} cy="56" r="30" stroke="#FFFFFF" strokeDasharray="10 6" />
          <circle cx={kind === "gears2" ? 160 : 130} cy="56" r="8" fill="#FFFFFF" stroke="none" />
          {kind === "gears3" && (
            <>
              <circle cx="195" cy="56" r="30" stroke="#38BDF8" strokeDasharray="10 6" />
              <circle cx="195" cy="56" r="8" fill="#38BDF8" stroke="none" />
            </>
          )}
          <text x={kind === "gears2" ? 95 : 65} y="102" fill="#FFA365" stroke="none" fontSize="12" fontWeight="700" textAnchor="middle">A (CW)</text>
          <text x={kind === "gears2" ? 160 : 130} y="102" fill="#FFFFFF" stroke="none" fontSize="12" fontWeight="700" textAnchor="middle">B</text>
          {kind === "gears3" && <text x="195" y="102" fill="#38BDF8" stroke="none" fontSize="12" fontWeight="700" textAnchor="middle">C</text>}
        </g>
      )}
      {kind === "lever" && (
        <g>
          <polygon points="105,64 90,94 120,94" fill="#FFA365" />
          <rect x="35" y="54" width="190" height="10" rx="5" fill="#FFFFFF" />
          <rect x="48" y="28" width="28" height="26" rx="4" fill="#38BDF8" />
          <text x="62" y="45" fill="#0B0D12" fontSize="10" fontWeight="800" textAnchor="middle">10</text>
          <rect x="184" y="34" width="24" height="20" rx="4" fill="#30D158" />
          <text x="196" y="48" fill="#0B0D12" fontSize="10" fontWeight="800" textAnchor="middle">5</text>
          <text x="84" y="79" fill="#FFFFFF" fontSize="10" textAnchor="middle">1m</text>
          <text x="158" y="79" fill="#FFA365" fontSize="11" fontWeight="700" textAnchor="middle">? m</text>
        </g>
      )}
      {kind === "pulley" && (
        <g stroke="#FFFFFF" strokeWidth="3" fill="none">
          <line x1="70" y1="14" x2="190" y2="14" strokeWidth="5" />
          <line x1="100" y1="14" x2="100" y2="62" stroke="#FFA365" />
          <line x1="146" y1="62" x2="146" y2="20" stroke="#FFA365" />
          <circle cx="123" cy="60" r="22" fill="#18181B" stroke="#FFFFFF" />
          <rect x="103" y="84" width="40" height="20" rx="4" fill="#38BDF8" stroke="none" />
          <text x="123" y="98" fill="#0B0D12" fontSize="10" fontWeight="800" textAnchor="middle">40kg</text>
          <text x="172" y="30" fill="#FFA365" stroke="none" fontSize="11" fontWeight="700">F = ?</text>
        </g>
      )}
      {kind === "series" && (
        <g stroke="#FFFFFF" strokeWidth="3" fill="none">
          <rect x="50" y="24" width="160" height="62" rx="10" />
          <circle cx="105" cy="24" r="12" fill="#FF453A" stroke="#FFFFFF" />
          <text x="105" y="28" fill="#FFFFFF" stroke="none" fontSize="11" fontWeight="800" textAnchor="middle">×</text>
          <circle cx="155" cy="24" r="12" fill="#FFA365" stroke="#FFFFFF" />
          <text x="155" y="28" fill="#0B0D12" stroke="none" fontSize="11" fontWeight="800" textAnchor="middle">?</text>
          <rect x="112" y="79" width="36" height="14" rx="3" fill="#38BDF8" stroke="none" />
        </g>
      )}
      {kind === "parallel" && (
        <g stroke="#FFFFFF" strokeWidth="3" fill="none">
          <line x1="60" y1="22" x2="60" y2="88" />
          <line x1="200" y1="22" x2="200" y2="88" />
          <line x1="60" y1="22" x2="200" y2="22" />
          <line x1="60" y1="54" x2="200" y2="54" />
          <line x1="60" y1="88" x2="200" y2="88" />
          <circle cx="130" cy="22" r="11" fill="#FF453A" stroke="#FFFFFF" />
          <text x="130" y="26" fill="#FFFFFF" stroke="none" fontSize="11" fontWeight="800" textAnchor="middle">×</text>
          <circle cx="130" cy="54" r="11" fill="#30D158" stroke="#FFFFFF" />
          <text x="130" y="58" fill="#0B0D12" stroke="none" fontSize="11" fontWeight="800" textAnchor="middle">?</text>
          <rect x="112" y="81" width="36" height="14" rx="3" fill="#38BDF8" stroke="none" />
        </g>
      )}
      {kind === "tank" && (
        <g>
          <rect x="70" y="14" width="76" height="84" rx="6" fill="#0EA5E9" fillOpacity="0.45" stroke="#FFFFFF" strokeWidth="3" />
          <circle cx="146" cy="30" r="5" fill="#FFA365" />
          <circle cx="146" cy="56" r="5" fill="#FFA365" />
          <circle cx="146" cy="82" r="5" fill="#FFA365" />
          <path d="M150 30 Q168 38 174 52" fill="none" stroke="#38BDF8" strokeWidth="2.5" strokeDasharray="4 3" />
          <path d="M150 56 Q186 64 200 84" fill="none" stroke="#38BDF8" strokeWidth="2.5" strokeDasharray="4 3" />
          <path d="M150 82 Q204 86 226 98" fill="none" stroke="#38BDF8" strokeWidth="3" strokeDasharray="4 3" />
          <text x="160" y="24" fill="#FFFFFF" fontSize="10" fontWeight="700">A</text>
          <text x="162" y="50" fill="#FFFFFF" fontSize="10" fontWeight="700">B</text>
          <text x="162" y="76" fill="#FFA365" fontSize="10" fontWeight="700">C</text>
        </g>
      )}
      {kind === "springs" && (
        <g stroke="#FFA365" strokeWidth="3" fill="none" strokeLinecap="round">
          <line x1="70" y1="14" x2="190" y2="14" stroke="#FFFFFF" strokeWidth="5" />
          <path d="M100 14 L92 26 L108 38 L92 50 L108 62 L100 72" />
          <path d="M160 14 L152 26 L168 38 L152 50 L168 62 L160 72" />
          <rect x="85" y="72" width="90" height="22" rx="5" fill="#38BDF8" stroke="none" />
          <text x="130" y="87" fill="#0B0D12" stroke="none" fontSize="11" fontWeight="800" textAnchor="middle">10 kg</text>
        </g>
      )}
    </svg>
  );
}

function buildDynamicMechDeck(): MechItem[] {
  const staticItems = drawNonRepeatingDeck("mech-static", MECH_ITEMS, 5);
  const procGear: MechItem = (() => {
    const count = randInt(3, 6);
    const startCW = randInt(0, 1) === 0;
    const sameDir = count % 2 === 1;
    const ans = sameDir === startCW ? "Clockwise" : "Counter-clockwise";
    const opts = shuffle(["Clockwise", "Counter-clockwise", "Locks completely", "Half speed only"]);
    return {
      id: `proc-gear-${count}-${startCW ? "cw" : "ccw"}`,
      prompt: `${count} gears are meshed in a single row (A to ${String.fromCharCode(64 + count)}). If Gear A spins ${startCW ? "clockwise" : "counter-clockwise"}, how does the last gear spin?`,
      options: opts as [string, string, string, string],
      correct: opts.indexOf(ans),
      explanation: `Each mesh reverses direction. With ${count} gears (${count % 2 === 1 ? "odd" : "even"}), the final gear turns ${ans.toLowerCase()}.`,
      diagram: count % 2 === 1 ? "gears3" : "gears2",
    };
  })();

  const procLever: MechItem = (() => {
    const leftMass = [6, 8, 10, 12, 16][randInt(0, 4)];
    const leftDist = [1, 2][randInt(0, 1)];
    const rightMass = [2, 4, 5, 8][randInt(0, 3)];
    const rightDist = (leftMass * leftDist) / rightMass;
    const rawOpts = new Set<string>([`${rightDist} m`]);
    while (rawOpts.size < 4) {
      const cand = Math.max(0.5, rightDist + [-2, -1, -0.5, 0.5, 1, 2, 3][randInt(0, 6)]);
      rawOpts.add(`${cand} m`);
    }
    const opts = shuffle(Array.from(rawOpts));
    return {
      id: `proc-lever-${leftMass}-${leftDist}-${rightMass}`,
      prompt: `A ${leftMass} kg weight sits ${leftDist} m left of a fulcrum. At what distance right should a ${rightMass} kg weight sit to balance?`,
      options: opts as [string, string, string, string],
      correct: opts.indexOf(`${rightDist} m`),
      explanation: `Torque balance: ${leftMass} × ${leftDist} = ${rightMass} × d, so d = ${rightDist} m.`,
      diagram: "lever",
    };
  })();

  const procPulley: MechItem = (() => {
    const ropes = [2, 3, 4][randInt(0, 2)];
    const load = ropes * randInt(10, 25);
    const force = load / ropes;
    const rawOpts = new Set<string>([`${force} kg`]);
    while (rawOpts.size < 4) {
      const cand = Math.max(5, force + [-10, -5, 5, 10, 15, 20][randInt(0, 5)]);
      rawOpts.add(`${cand} kg`);
    }
    const opts = shuffle(Array.from(rawOpts));
    return {
      id: `proc-pulley-${ropes}-${load}`,
      prompt: `A pulley system supports a ${load} kg load across ${ropes} tensioned rope segments. Ignoring friction, what pull lifts it?`,
      options: opts as [string, string, string, string],
      correct: opts.indexOf(`${force} kg`),
      explanation: `${ropes} rope segments share ${load} kg equally: ${load} ÷ ${ropes} = ${force} kg.`,
      diagram: "pulley",
    };
  })();

  return shuffle([...staticItems, procGear, procLever, procPulley]).map((it) => {
    const mixed = shuffleQuestionOptions({ options: [...it.options], correctIndex: it.correct });
    return {
      ...it,
      options: mixed.options as [string, string, string, string],
      correct: mixed.correctIndex,
    };
  });
}

export function MechanicalAptitudeEngine({ game, autoStart, onExit }: OxyainGamesArenaProps) {
  const { recordGameSession } = useOxyain();
  const paused = useGamePaused();
  const [phase, setPhase] = useState<RunPhase>(autoStart ? "playing" : "ready");
  const [deck, setDeck] = useState<MechItem[]>([]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [earnedXp, setEarnedXp] = useState(0);
  const [pulse, setPulse] = useState<"idle" | "correct" | "wrong">("idle");
  const [timeLeft, setTimeLeft] = useState(mechLevelMeta(0).limitSec);

  const lvl = mechLevelMeta(idx);

  useEffect(() => {
    const fresh = buildDynamicMechDeck();
    queueMicrotask(() => setDeck(fresh));
  }, []);

  useEffect(() => {
    if (paused || phase !== "playing" || deck.length === 0 || selected !== null) return;
    if (timeLeft <= 0) {
      queueMicrotask(() => {
        setSelected(-1);
        setStreak(0);
        setPulse("wrong");
        soundFX.playWrongStumble();
        triggerHaptic("medium");
      });
      return;
    }
    const id = window.setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => window.clearInterval(id);
  }, [deck.length, paused, phase, selected, timeLeft]);

  const start = () => {
    setDeck(buildDynamicMechDeck());
    setIdx(0);
    setSelected(null);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setPulse("idle");
    setTimeLeft(mechLevelMeta(0).limitSec);
    setPhase("playing");
  };

  const item = deck[idx];

  const pick = (optIdx: number) => {
    if (!item || selected !== null || paused) return;
    setSelected(optIdx);
    const ok = optIdx === item.correct;
    const nextStreak = ok ? streak + 1 : 0;
    setStreak(nextStreak);
    if (ok) {
      soundFX.playCorrectBoost(nextStreak);
      triggerHaptic("light");
      setPulse("correct");
      setScore((s) => s + 120 + streak * 25 + timeLeft * 5);
      setBestStreak((b) => Math.max(b, nextStreak));
      setCorrectCount((c) => c + 1);
    } else {
      soundFX.playWrongStumble();
      triggerHaptic("medium");
      setPulse("wrong");
    }
  };

  const next = () => {
    if (idx + 1 >= deck.length) {
      const xp = scaleGameXp(Math.max(55, Math.round(game.xpReward * 0.55 + correctCount * 18)));
      setEarnedXp(xp);
      setPhase("finished");
      void recordGameSession({
        slug: game.slug,
        mode: "drill",
        score,
        accuracy: Math.round((correctCount / deck.length) * 100),
        bestStreak,
        xpEarned: xp,
      });
    } else {
      const nextIdx = idx + 1;
      setIdx(nextIdx);
      setSelected(null);
      setPulse("idle");
      setTimeLeft(mechLevelMeta(nextIdx).limitSec);
    }
  };

  useEffect(() => {
    if (paused || phase !== "playing" || !item) return;
    const onKey = (e: KeyboardEvent) => {
      if (selected === null) {
        const k = ["1", "2", "3", "4"].indexOf(e.key);
        if (k !== -1 && item.options[k] !== undefined) {
          e.preventDefault();
          pick(k);
        }
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (phase === "ready") {
    return (
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-5 text-center space-y-4">
        <MechDiagram kind="gears3" />
        <p className="text-[0.875rem] text-[var(--ios-label-secondary)] max-w-md mx-auto">
          {game.description}
        </p>
        <button type="button" onClick={start} className="oxyain-btn-primary ios-touch px-8 cursor-pointer">
          <SFPlayIcon className="w-4 h-4" />
          <span>Start Aptitude Test</span>
        </button>
      </div>
    );
  }

  if (phase === "finished") {
    return (
      <div className="flex-1 min-h-0 flex flex-col justify-center">
        <FinishPanel
          title="Mechanical Complete"
          score={score}
          secondaryLabel="Accuracy"
          secondaryValue={`${Math.round((correctCount / deck.length) * 100)}%`}
          earnedXp={earnedXp}
          onRestart={start}
          onExit={onExit}
        />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="flex-1 min-h-0 flex items-center justify-center rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-6 text-center text-[0.875rem] text-[var(--ios-label-secondary)]">
        Preparing mechanical diagrams…
      </div>
    );
  }

  const pct = Math.max(0, Math.min(100, (timeLeft / lvl.limitSec) * 100));

  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between overflow-y-auto no-scrollbar ios-game-stage rounded-[24px] bg-[var(--ios-elevated)] border border-[var(--ios-glass-border)] p-3.5 sm:p-5 gap-2.5">
      <HudBar
        leftLabel={`Lv ${lvl.level} · ${idx + 1} / ${deck.length}`}
        score={score}
        streak={streak}
        rightExtra={
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ios-elevated-secondary)] px-2.5 py-1 text-[0.75rem] font-semibold text-[var(--ios-accent)] tabular-nums">
            <SFClockIcon className="w-3.5 h-3.5" />
            {timeLeft}s
          </span>
        }
      />

      <div className="h-1.5 w-full rounded-full bg-[var(--ios-elevated-secondary)] overflow-hidden shrink-0">
        <div
          className={`h-full rounded-full transition-all duration-300 ${timeLeft <= 5 ? "bg-[var(--ios-red)]" : "bg-[var(--ios-accent)]"}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="flex-1 min-h-0 flex flex-col md:grid md:grid-cols-12 md:items-center gap-2.5 md:gap-5">
        <div className="flex flex-col gap-2.5 md:col-span-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-2.5 shrink-0">
            <div className="rounded-[18px] bg-[#0B0D12] border border-white/[0.1] p-2.5 flex items-center justify-center">
              <MechDiagram kind={item.diagram} />
            </div>
            <Game3DObjectStage variant="gears" streak={streak} pulse={pulse} label="3D Gears" className="hidden sm:block sm:h-full sm:min-h-[100px]" />
          </div>

          <h3 className="text-[0.9375rem] sm:text-[1.0625rem] font-semibold text-[var(--ios-label)] leading-snug">
            {item.prompt}
          </h3>
        </div>

        <div className="mt-auto md:mt-0 flex flex-col gap-2 md:col-span-7">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {item.options.map((opt, optIdx) => {
              const isChosen = selected === optIdx;
              const isCorrect = optIdx === item.correct;
              const cls =
                selected === null
                  ? "bg-[var(--ios-elevated-secondary)] border-[var(--ios-separator)] hover:border-[var(--ios-accent)]"
                  : isCorrect
                    ? "bg-[var(--ios-green)]/18 border-[var(--ios-green)] oxyain-pop-soft"
                    : isChosen
                      ? "bg-[var(--ios-red)]/18 border-[var(--ios-red)] oxyain-shake"
                      : "bg-[var(--ios-elevated-secondary)] border-[var(--ios-separator)] opacity-50";
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={selected !== null}
                  onClick={() => pick(optIdx)}
                  className={`ios-touch min-h-[48px] rounded-2xl border px-3.5 py-2.5 text-left text-[0.875rem] sm:text-[0.9375rem] font-semibold text-[var(--ios-label)] transition-colors cursor-pointer flex items-center justify-between gap-2 ${cls}`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <kbd className="hidden md:inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[var(--ios-glass-border)] text-[0.6875rem] font-semibold text-[var(--ios-label-secondary)]">
                      {optIdx + 1}
                    </kbd>
                    <span className="truncate">{opt}</span>
                  </span>
                  {selected !== null && isCorrect && <SFCheckSealIcon className="w-4 h-4 text-[var(--ios-green)] shrink-0" />}
                  {selected !== null && isChosen && !isCorrect && <SFXMarkIcon className="w-4 h-4 text-[var(--ios-red)] shrink-0" />}
                </button>
              );
            })}
          </div>
          {selected !== null && (
            <div className="shrink-0 rounded-2xl bg-[var(--ios-elevated-secondary)] border border-[var(--ios-separator)] px-3.5 py-2.5 flex items-center justify-between gap-3">
              <p className="text-[0.75rem] sm:text-[0.8125rem] text-[var(--ios-label-secondary)] line-clamp-2 min-w-0">
                {selected === -1 ? "Time's up! " : ""}
                {item.explanation}
              </p>
              <button type="button" onClick={next} className="oxyain-btn-primary ios-touch min-h-[42px] px-5 text-[0.875rem] shrink-0 cursor-pointer">
                {idx + 1 >= deck.length ? "Finish" : "Next"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

