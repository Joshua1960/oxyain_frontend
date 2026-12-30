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
    badge: "Up to 100 Levels",
    steps: [
      "Watch which squares light up on the grid before they turn off.",
      "Tap those exact same squares from memory.",
      "Each round adds more squares—be careful, one wrong tap ends the game.",
    ],
    tip: "Picture the lit squares as a simple shape (like an L or a line) instead of memorizing them one by one.",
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
    badge: "8 Rounds · Match the Pair",
    steps: [
      "Look at the first pair of numbers (like 2 → 4) to see what changed.",
      "Do that exact same thing to the third number to find the missing one.",
      "Tap the right answer from the four choices to earn bonus points.",
    ],
    tip: "Try the easy math moves first: doubling, adding a fixed amount, squaring, or dividing.",
  },
  "odd-one-out": {
    badge: "8 Rounds · Spot the Odd One",
    steps: [
      "Look at the four numbers—three of them share something in common.",
      "Find the one number that doesn't belong with the other three and tap it.",
      "Complete all 8 rounds with as few mistakes as possible.",
    ],
    tip: "Check simple groups first: even vs. odd, multiples of 3 or 5, or neat squares like 4, 9, 16.",
  },
  "mental-rotation": {
    badge: "8 Rounds · Spin the Shape",
    steps: [
      "Look closely at the main block shape at the top.",
      "Imagine turning it around like a clock hand (quarter turn, half turn, or three-quarter turn)—do not flip it over.",
      "Tap the one picture that is the exact same shape after turning.",
    ],
    tip: "Watch the longest side or a single sticking-out corner—flipped fakes will point the wrong way.",
  },
  "abstract-matrices": {
    badge: "8 Rounds · Finish the Grid",
    steps: [
      "Look across the top two rows of shapes to see what changes from left to right.",
      "Notice things like shape type, turning angle, number of dots, or shading.",
      "Tap the tile that belongs in the empty bottom-right square.",
    ],
    tip: "Check one detail at a time—first the shape, then how many there are, then the shading.",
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
  "cube-folding": {
    badge: "8 Rounds · Fold the Box",
    steps: [
      "Look at the flat cutout made of 6 colored squares.",
      "Imagine folding the sides up to turn it into a closed 3D cube box.",
      "Tap the square that ends up straight across from the marked square.",
    ],
    tip: "On any straight row of three squares, the two outside ones always end up on opposite sides of the box.",
  },
  "calcudoku-grid": {
    badge: "3×3 Number Puzzle",
    steps: [
      "Fill every square using only 1, 2, or 3—no number can repeat in the same row or column.",
      "Each colored group shows a small goal, like '5+' (must add up to 5) or '2×' (must multiply to 2).",
      "Tap a square to change it (1 → 2 → 3 → blank), then tap Check Grid when you're done.",
    ],
    tip: "Start with single-square groups or multiply groups first—they tell you the exact numbers right away.",
  },
  "balloon-risk": {
    badge: "8 Balloons · Don't Pop It",
    steps: [
      "Tap Pump Balloon to make it bigger and earn +15 points for this round.",
      "Every balloon pops at a surprise size—if it pops, you lose this balloon's points.",
      "Tap Bank Points anytime to safely keep your points and move to the next balloon.",
    ],
    tip: "You don't need to push every balloon to the limit—banking steady points usually wins bigger.",
  },
  "skyscrapers": {
    badge: "4×4 Tower Puzzle",
    steps: [
      "Put heights 1, 2, 3, and 4 in every row and column with no repeats.",
      "The numbers outside the box show how many towers you can see from that side—taller towers hide shorter ones behind them.",
      "Tap a square to cycle 1 → 2 → 3 → 4 → blank. Outside clues turn green when that line is right.",
    ],
    tip: "A clue of 4 always means 1–2–3–4 in order. A clue of 1 means the tallest tower (4) goes right next to it.",
  },
  "peek-decision": {
    badge: "8 Rounds · Guess the Machine",
    steps: [
      "One hidden machine mostly drops Amber balls, the other mostly drops Cyan balls (65% vs 35%).",
      "Tap Open Box (−10 pts) to peek at one ball and gather clues.",
      "When you feel sure, pick Amber Machine or Cyan Machine—guessing right early wins more points.",
    ],
    tip: "One lucky ball can trick you! Checking 2 to 4 boxes usually gives you the safest guess.",
  },
  "paper-folding": {
    badge: "8 Rounds · Fold & Punch",
    steps: [
      "Look at the picture showing how a square sheet of paper is folded.",
      "Spot where the hole is punched on the folded piece.",
      "Pick the unfolded sheet that shows where ALL the holes end up after you open it flat.",
    ],
    tip: "Unfold one crease at a time in your head and mirror every hole straight across the fold line.",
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
