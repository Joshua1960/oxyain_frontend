export interface GameInstructionSpec {
  badge: string;
  steps: [string, string, string];
  tip: string;
  controlsHint?: string;
}

export const LOGIC_MEMORY_INSTRUCTIONS: Record<string, GameInstructionSpec> = {
  "code-breaker": {
    badge: "Deductive Logic",
    steps: [
      "Read each logic, binary, or number-sequence puzzle carefully and evaluate the four choices.",
      "Select the single valid conclusion or next value to build your accuracy streak and score multiplier.",
      "Use the top switcher anytime to play in 3D Studio, 3D Race, or Quick 2D mode.",
    ],
    tip: "Eliminate impossible choices first—binary place values (16, 8, 4, 2, 1) and step differences reveal most answers fast.",
  },
  "number-rush": {
    badge: "60s Speed Sprint",
    steps: [
      "Solve rapid addition, subtraction, and multiplication prompts as fast as you can before the timer runs out.",
      "Tap the correct answer to chain streaks and boost your score multiplier on consecutive hits.",
      "Switch between 3D Studio, 3D Race, or Quick 2D using the mode bar above the arena.",
    ],
    tip: "Check the last digit first on multiplications to spot the right answer in under a second.",
  },
  "recall-grid": {
    badge: "100 Levels · 1 Mistake",
    steps: [
      "Watch closely as randomized tiles flash on the grid (starting at 3×3 and expanding to 4×4 as you advance).",
      "Once the flash ends, tap every highlighted tile from memory to clear the level.",
      "Climb all the way to Level 100—be careful, because one wrong tile ends the run immediately.",
    ],
    tip: "Group lit tiles into simple shapes (an L, triangle, or diagonal) instead of memorizing squares one by one.",
  },
  "letter-memory": {
    badge: "3-Back · 2s Timeline",
    steps: [
      "Memorize the first 3 warm-up letters as they appear one by one (each letter stays visible for 2 seconds).",
      "From the 4th letter onward, judge whether the new letter appeared among the last 3 letters shown before it.",
      "Tap Yes (Match) or No (New) before the 2-second bar expires—each letter shifts the 3-letter window forward.",
    ],
    tip: "Silently repeat only the latest 3 letters in order and drop the oldest one as soon as a new letter appears.",
    controlsHint: "Keyboard: Y = Yes · N = No · Space = Next",
  },
  "number-series": {
    badge: "Easy · Med · Hard · Timed",
    steps: [
      "Pick Easy (15s), Intermediate (12s), or Hard (10s) to set puzzle difficulty and your countdown per question.",
      "Analyze the randomized sequence to deduce the hidden rule—step shifts, ratios, squares, or alternating operations.",
      "Select the missing next term before time runs out; a single mistake or timeout ends the game.",
    ],
    tip: "Check differences between neighboring terms first—steadily growing steps usually point to quadratic or square rules.",
  },
  "numerical-matrix": {
    badge: "3×3 Grid · Timed",
    steps: [
      "Choose Easy (20s), Intermediate (15s), or Hard (12s) to play randomized 3×3 number grids against the clock.",
      "Examine the first two rows and columns to identify the shared addition, product, or multi-step algebraic rule.",
      "Pick the missing bottom-right value before the timer expires—one wrong answer or timeout ends the run.",
    ],
    tip: "Test row sums first, then row products or column steps; the same rule holds consistently across every row or column.",
  },
  "backward-span": {
    badge: "Reverse Recall · 3 Lives",
    steps: [
      "Choose Digits (0–9), Letters (A–Z), or Mixed mode, then watch the randomized sequence flash one item at a time.",
      "When the prompt opens, type the entire sequence back in exact REVERSE order—from last shown to first.",
      "Each correct round grows your span by 1; you have 3 lives before Game Over.",
    ],
    tip: "Visualize the items left-to-right as they appear, then read your mental strip back from right to left.",
    controlsHint: "Keyboard: Type reversed sequence · Enter = Check Answer",
  },
  "number-analogies": {
    badge: "8 Rounds · A : B :: C : ?",
    steps: [
      "Study the first number pair (A : B) to spot the mathematical relationship turning A into B.",
      "Apply that exact same rule to C to solve the missing fourth value across 8 rounds.",
      "Tap the correct choice from the four options to build streaks and boost your XP.",
    ],
    tip: "Test simple rules first: multiplying, squaring, doubling plus an offset, or dividing evenly.",
  },
  "digit-span": {
    badge: "Forward Recall · 3 Lives",
    steps: [
      "Watch each digit flash one by one on screen, starting at a 3-digit sequence.",
      "Tap the numbers back in the exact same forward order using the on-screen 0–9 keypad.",
      "Every cleared round adds one more digit to your span; you have 3 lives to set a new personal best.",
    ],
    tip: "Chunk longer numbers into pairs or triplets (like a phone number) to remember more digits effortlessly.",
  },
  "odd-one-out": {
    badge: "8 Rounds · Classification",
    steps: [
      "Inspect the four numbers shown—three of them obey a shared mathematical property.",
      "Spot the single outlier (such as a composite among primes, a non-square, or a non-multiple) and tap it.",
      "Clear all 8 rounds with high accuracy and consecutive streaks to maximize your score.",
    ],
    tip: "Run a quick mental check: primes vs. composites, perfect squares, shared multiples, and even vs. odd.",
  },
  "missing-operator": {
    badge: "10 Rounds · Arithmetic",
    steps: [
      "Read the incomplete equation showing two numbers and their target answer (for example, 8 ? 4 = 32).",
      "Tap the exact operator (+, −, ×, or ÷) that makes the equation mathematically true.",
      "Complete all 10 rounds accurately to chain streak bonuses and earn top XP.",
    ],
    tip: "Compare the result to the first number: a much larger result usually means ×, while a smaller one points to − or ÷.",
  },
};

const DEFAULT_INSTRUCTION_SPEC: GameInstructionSpec = {
  badge: "Quick Drill",
  steps: [
    "Read each prompt carefully as soon as the round begins.",
    "Choose the best answer quickly to build accuracy streaks and earn bonus XP.",
    "Complete the session to save your score and track your progress.",
  ],
  tip: "Stay focused on accuracy first—speed naturally follows once you recognize the pattern.",
};

export function getLogicMemoryInstructions(slug: string): GameInstructionSpec {
  return LOGIC_MEMORY_INSTRUCTIONS[slug] ?? DEFAULT_INSTRUCTION_SPEC;
}
