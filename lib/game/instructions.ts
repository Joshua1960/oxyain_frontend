export interface GameInstructionSpec {
  badge: string;
  steps: [string, string, string];
  tip: string;
  controlsHint?: string;
}

export const LOGIC_MEMORY_INSTRUCTIONS: Record<string, GameInstructionSpec> = {
  "code-breaker": {
    badge: "Puzzle Quiz",
    steps: [
      "Read the short puzzle or number pattern on the screen.",
      "Pick the one answer out of four that fits the rule.",
      "Finish all questions in a row to earn your score and XP.",
    ],
    tip: "Cross out answers that clearly don't fit first—it makes the right one jump out.",
  },
  "number-rush": {
    badge: "60s Quick Math",
    steps: [
      "A simple math sum pops up—solve it before the clock runs out.",
      "Tap the right answer quickly to keep your streak going for extra points.",
      "Answer as many as you can until the timer hits zero.",
    ],
    tip: "For multiplying, just check the last digit first—you can often spot the right answer right away.",
  },
  "recall-grid": {
    badge: "3D Cube Matrix · 100 Levels",
    steps: [
      "Watch which 3D crystal cubes light up in order on the floating board.",
      "Tap those exact same 3D cubes back in sequence (drag gently to tilt the view).",
      "Each round adds more cubes across 100 levels—one wrong cube ends the game.",
    ],
    tip: "Picture the glowing path across the board like a simple shape instead of separate squares.",
  },
  "letter-memory": {
    badge: "Remember Last 3 Letters",
    steps: [
      "First, memorize the first 3 letters shown one at a time (each stays for 2 seconds).",
      "From the 4th letter on, ask yourself: did I see this letter in the last 3 letters?",
      "Tap Yes (Match) or No (New) before the 2-second bar runs out.",
    ],
    tip: "Quietly repeat only the newest 3 letters in your head and forget the oldest one each time.",
    controlsHint: "Keyboard: Y = Yes · N = No · Space = Next",
  },
  "number-series": {
    badge: "Find the Next Number",
    steps: [
      "Pick Easy (15s), Medium (12s), or Hard (10s) to set how fast the clock runs.",
      "Look at the row of numbers and spot how they change (like +2, ×3, or alternating jumps).",
      "Tap the next number before time runs out—one wrong tap or timeout ends the game.",
    ],
    tip: "Find the gap between each pair of numbers next to each other. That usually reveals the trick fast.",
  },
  "numerical-matrix": {
    badge: "3×3 Number Grid",
    steps: [
      "Choose Easy (20s), Medium (15s), or Hard (12s) before the round starts.",
      "Look at the first two rows and columns to see how the numbers add up or multiply.",
      "Tap the number that belongs in the bottom-right box before time runs out—one mistake ends the game.",
    ],
    tip: "Try adding the numbers across each row first. If that doesn't match, try going down each column.",
  },
  "backward-span": {
    badge: "Type It Backwards · 3 Lives",
    steps: [
      "Pick Numbers, Letters, or Mixed, then watch them flash one at a time.",
      "When it's your turn, type them BACKWARDS—starting with the last one shown and ending with the first.",
      "Every right answer makes the list one item longer. You get 3 tries before Game Over.",
    ],
    tip: "Imagine the items lined up from left to right as they flash, then read your line from right to left.",
    controlsHint: "Keyboard: Type in reverse · Enter = Check Answer",
  },
  "number-analogies": {
    badge: "8 Timed Rounds · 3 Levels",
    steps: [
      "Pick Easy (15s), Medium (12s), or Hard (10s) to set your challenge.",
      "Look at the first pair of numbers to see the rule, then apply it to the third number.",
      "Tap the right answer before the timer runs out to earn speed bonuses.",
    ],
    tip: "Try the easy math moves first: doubling, adding a fixed amount, squaring, or dividing.",
  },
  "odd-one-out": {
    badge: "8 Timed Rounds · 3 Levels",
    steps: [
      "Pick Easy (15s), Medium (12s), or Hard (10s) before each round.",
      "Look at the four numbers—three share a hidden rule. Tap the one outlier.",
      "Beat the countdown timer across all 8 rounds for extra speed points.",
    ],
    tip: "Check simple groups first: even vs. odd, multiples of 3 or 5, or neat squares like 4, 9, 16.",
  },
  "chimp-test": {
    badge: "Tap 1, 2, 3… · 3 Lives",
    steps: [
      "Numbers starting from 1 appear around the grid—take a moment to remember where they are.",
      "As soon as you tap 1, all the other numbers hide behind blank squares.",
      "Tap 2, 3, 4… in order from memory. Each cleared round adds one more number.",
    ],
    tip: "Trace the order with your eyes like a path (1 → 2 → 3 → 4) before you tap 1.",
  },
  "reaction-speed": {
    badge: "5 Quick Taps",
    steps: [
      "Tap Start Trial and wait while the box stays yellow/orange.",
      "Don't tap early! Wait until the box turns bright green.",
      "The second it turns green and says GO, tap as fast as you can.",
    ],
    tip: "Keep your eyes on the middle of the box and hover your finger just above it.",
  },
  "stroop-focus": {
    badge: "12 Rounds · Watch the Color",
    steps: [
      "A color word shows up painted in a different color (like the word RED painted in blue).",
      "Ignore what the word says—tap the button for the COLOR the letters are painted in.",
      "Beat the 3.5-second timer on each round to keep your streak alive.",
    ],
    tip: "Try not to read the word out loud—just glance at the paint color and tap fast.",
  },
  "verbal-analogies": {
    badge: "10 Rounds · Word Pairs",
    steps: [
      "Read the first pair of words to see how they relate (for example, Hot is the opposite of Cold).",
      "Match that exact same relationship to the next word.",
      "Pick the best word out of the four choices.",
    ],
    tip: "Make a short sentence like 'A is the opposite of B' or 'A is used for B', then test each option.",
  },
  "mechanical-aptitude": {
    badge: "8 Rounds · Everyday Physics",
    steps: [
      "Look at the simple picture of gears, seesaws, pulleys, or springs.",
      "Figure out which way things will move or which side is heavier or easier to lift.",
      "Tap your answer and read the quick explanation after each question.",
    ],
    tip: "Remember: two touching gears always spin in opposite directions, and a longer seesaw side lifts more easily.",
  },
};

const DEFAULT_INSTRUCTION_SPEC: GameInstructionSpec = {
  badge: "Quick Drill",
  steps: [
    "Read the question on the screen when the round starts.",
    "Pick the best answer quickly to build streaks and earn bonus points.",
    "Finish the game to save your score and XP.",
  ],
  tip: "Go for the right answer first—you'll naturally get faster as you play.",
};

export function getLogicMemoryInstructions(slug: string): GameInstructionSpec {
  return LOGIC_MEMORY_INSTRUCTIONS[slug] ?? DEFAULT_INSTRUCTION_SPEC;
}
