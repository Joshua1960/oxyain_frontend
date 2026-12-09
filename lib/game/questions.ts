export type SubjectId =
  | "all"
  | "stem"
  | "literature"
  | "social"
  | "business"
  | "general";

export type QuestionDifficultyId = "adaptive" | "foundation" | "olympiad";

export interface QuestionItem {
  id: string;
  subject: Exclude<SubjectId, "all">;
  difficulty: Exclude<QuestionDifficultyId, "adaptive">;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export const SUBJECT_METADATA: Record<
  SubjectId,
  {
    id: SubjectId;
    label: string;
    shortLabel: string;
    description: string;
    accentHex: string;
  }
> = {
  all: {
    id: "all",
    label: "All Disciplines",
    shortLabel: "Mixed",
    description: "Balanced tournament deck across math, science, words & world.",
    accentHex: "#0A84FF",
  },
  stem: {
    id: "stem",
    label: "STEM & Math",
    shortLabel: "STEM",
    description: "Calculus logic, physics mechanics, mental math & computing.",
    accentHex: "#0A84FF",
  },
  literature: {
    id: "literature",
    label: "Language & Logic",
    shortLabel: "Words",
    description: "Etymology, rhetoric, deductive inference & formal reasoning.",
    accentHex: "#5E5CE6",
  },
  social: {
    id: "social",
    label: "World & History",
    shortLabel: "World",
    description: "Global geography, Silk Road civilizations & diplomacy.",
    accentHex: "#30D158",
  },
  business: {
    id: "business",
    label: "Economics & Strategy",
    shortLabel: "Econ",
    description: "Compound growth, probability, game theory & microeconomics.",
    accentHex: "#FF9F0A",
  },
  general: {
    id: "general",
    label: "Scholar Polymath",
    shortLabel: "General",
    description: "Cross-disciplinary Olympiad sprints for peak brain agility.",
    accentHex: "#64D2FF",
  },
};

export const DIFFICULTY_METADATA: Record<
  QuestionDifficultyId,
  { id: QuestionDifficultyId; label: string; description: string }
> = {
  adaptive: {
    id: "adaptive",
    label: "Adaptive",
    description: "Smooth progression from warm-up recall to high-speed synthesis.",
  },
  foundation: {
    id: "foundation",
    label: "Foundation",
    description: "Fast conceptual reflexes and crisp core academic fluency.",
  },
  olympiad: {
    id: "olympiad",
    label: "Olympiad",
    description: "Multi-step quantitative reasoning and advanced domain mastery.",
  },
};

export const QUESTION_BANK: QuestionItem[] = [
  // STEM
  {
    id: "stem-1",
    subject: "stem",
    difficulty: "foundation",
    prompt: "Which subatomic particle determines an element's atomic number?",
    options: ["Neutron", "Proton", "Electron", "Photon"],
    correctIndex: 1,
    explanation: "The atomic number equals the number of protons in the nucleus.",
  },
  {
    id: "stem-2",
    subject: "stem",
    difficulty: "foundation",
    prompt: "If a Formula car travels at 216 km/h, what is its speed in m/s?",
    options: ["45 m/s", "54 m/s", "60 m/s", "72 m/s"],
    correctIndex: 2,
    explanation: "Divide km/h by 3.6: 216 / 3.6 = 60 m/s.",
  },
  {
    id: "stem-3",
    subject: "stem",
    difficulty: "olympiad",
    prompt: "What is the derivative of f(x) = 3x³ − 4x + 9 with respect to x?",
    options: ["9x² − 4", "9x² + 9", "3x² − 4", "6x² − 4"],
    correctIndex: 0,
    explanation: "By the power rule, d/dx(3x³) = 9x² and d/dx(−4x) = −4.",
  },
  {
    id: "stem-4",
    subject: "stem",
    difficulty: "foundation",
    prompt: "What decimal value does the binary number 10110 represent?",
    options: ["18", "20", "22", "26"],
    correctIndex: 2,
    explanation: "10110₂ = 16 + 0 + 4 + 2 + 0 = 22.",
  },
  {
    id: "stem-5",
    subject: "stem",
    difficulty: "olympiad",
    prompt: "Why do astronauts float in low-Earth orbit aboard a space station?",
    options: [
      "Earth's gravity vanishes above 200 km",
      "The station is in continuous free-fall around Earth",
      "Solar radiation cancels gravitational pull",
      "Centrifugal motors neutralize weight",
    ],
    correctIndex: 1,
    explanation: "Gravity is still ~90% as strong; astronauts and station fall together in orbit.",
  },
  {
    id: "stem-6",
    subject: "stem",
    difficulty: "foundation",
    prompt: "Which organelle generates most of a eukaryotic cell's ATP energy?",
    options: ["Ribosome", "Golgi apparatus", "Mitochondrion", "Lysosome"],
    correctIndex: 2,
    explanation: "Mitochondria produce ATP via oxidative phosphorylation.",
  },
  {
    id: "stem-7",
    subject: "stem",
    difficulty: "olympiad",
    prompt: "By De Morgan's Law, NOT (A AND B) is logically equivalent to:",
    options: [
      "(NOT A) AND (NOT B)",
      "(NOT A) OR (NOT B)",
      "A XOR B",
      "(NOT A) OR B",
    ],
    correctIndex: 1,
    explanation: "Negating a conjunction distributes the negation and flips AND to OR.",
  },
  {
    id: "stem-8",
    subject: "stem",
    difficulty: "foundation",
    prompt: "What is the interior angle sum of any convex hexagon?",
    options: ["540°", "600°", "720°", "900°"],
    correctIndex: 2,
    explanation: "Interior sum = (n − 2) × 180° = 4 × 180° = 720°.",
  },
  // LITERATURE & LOGIC
  {
    id: "lit-1",
    subject: "literature",
    difficulty: "foundation",
    prompt: "Which word best describes something brief and short-lived?",
    options: ["Perennial", "Ephemeral", "Immutable", "Ubiquitous"],
    correctIndex: 1,
    explanation: "From Greek 'ephemeros', meaning lasting only a short time.",
  },
  {
    id: "lit-2",
    subject: "literature",
    difficulty: "foundation",
    prompt: "The Latin root 'cog-' in 'cognition' relates to:",
    options: ["Speaking rapidly", "Knowing or learning", "Measuring force", "Writing verse"],
    correctIndex: 1,
    explanation: "From Latin 'cognoscere' — to come to know or recognize.",
  },
  {
    id: "lit-3",
    subject: "literature",
    difficulty: "olympiad",
    prompt: "All Scholars train focus. Nadia is a Scholar. What must follow?",
    options: [
      "Everyone who trains focus is a Scholar",
      "Nadia trains focus",
      "Nadia prefers mathematics",
      "Only Nadia trains focus",
    ],
    correctIndex: 1,
    explanation: "Valid modus ponens: universal premise applies directly to Nadia.",
  },
  {
    id: "lit-4",
    subject: "literature",
    difficulty: "foundation",
    prompt: "Select the sharpest antonym for 'lucid':",
    options: ["Transparent", "Ambiguous", "Eloquent", "Radiant"],
    correctIndex: 1,
    explanation: "'Lucid' means crystal clear; 'ambiguous' means open to vague interpretations.",
  },
  {
    id: "lit-5",
    subject: "literature",
    difficulty: "olympiad",
    prompt: "In rhetoric, proving a point by exposing an absurd consequence is called:",
    options: [
      "Reductio ad absurdum",
      "Anaphora",
      "Synecdoche",
      "Chiasmus",
    ],
    correctIndex: 0,
    explanation: "Reductio ad absurdum disproves an assumption by deriving a contradiction.",
  },
  {
    id: "lit-6",
    subject: "literature",
    difficulty: "foundation",
    prompt: "A person with deep mastery across many distinct fields is a:",
    options: ["Monolith", "Polymath", "Neophyte", "Cartesian"],
    correctIndex: 1,
    explanation: "Greek 'polymathes' literally means having learned much across disciplines.",
  },
  // SOCIAL & GEOGRAPHY
  {
    id: "soc-1",
    subject: "social",
    difficulty: "foundation",
    prompt: "Which Silk Road city in Uzbekistan is famed for the Registan ensemble?",
    options: ["Almaty", "Samarkand", "Bishkek", "Baku"],
    correctIndex: 1,
    explanation: "Samarkand's Registan Square was a center of astronomy and scholarship.",
  },
  {
    id: "soc-2",
    subject: "social",
    difficulty: "foundation",
    prompt: "Which strait connects the Atlantic Ocean to the Mediterranean Sea?",
    options: [
      "Bering Strait",
      "Strait of Hormuz",
      "Strait of Gibraltar",
      "Strait of Malacca",
    ],
    correctIndex: 2,
    explanation: "The Strait of Gibraltar separates southern Spain and northern Morocco.",
  },
  {
    id: "soc-3",
    subject: "social",
    difficulty: "olympiad",
    prompt: "Which ancient scholar wrote the Canon of Medicine in Bukhara and Isfahan?",
    options: ["Al-Khwarizmi", "Ibn Sina (Avicenna)", "Ulugh Beg", "Euclid"],
    correctIndex: 1,
    explanation: "Ibn Sina (Avicenna) authored The Canon of Medicine, studied for centuries.",
  },
  {
    id: "soc-4",
    subject: "social",
    difficulty: "foundation",
    prompt: "What is the de facto federal capital city of Switzerland?",
    options: ["Zurich", "Geneva", "Bern", "Basel"],
    correctIndex: 2,
    explanation: "Bern serves as the Federal City and seat of the Swiss government.",
  },
  {
    id: "soc-5",
    subject: "social",
    difficulty: "olympiad",
    prompt: "Which two rivers frame the historic fertile crescent of Mesopotamia?",
    options: [
      "Nile and Congo",
      "Tigris and Euphrates",
      "Indus and Ganges",
      "Danube and Rhine",
    ],
    correctIndex: 1,
    explanation: "Mesopotamia means 'between the rivers' — the Tigris and Euphrates.",
  },
  {
    id: "soc-6",
    subject: "social",
    difficulty: "foundation",
    prompt: "Which continent contains zero sovereign countries?",
    options: ["Oceania", "Antarctica", "South America", "Africa"],
    correctIndex: 1,
    explanation: "Antarctica is governed cooperatively by the Antarctic Treaty System.",
  },
  // BUSINESS & ECONOMICS
  {
    id: "biz-1",
    subject: "business",
    difficulty: "foundation",
    prompt: "If an index rises by 25% and later drops by 20%, the net change is:",
    options: ["+5%", "0%", "−5%", "+10%"],
    correctIndex: 1,
    explanation: "1.00 × 1.25 × 0.80 = 1.00 — exactly back to the baseline (0% net).",
  },
  {
    id: "biz-2",
    subject: "business",
    difficulty: "olympiad",
    prompt: "By the Rule of 72, about how many years double capital at 9% annual compounding?",
    options: ["6 years", "8 years", "9 years", "12 years"],
    correctIndex: 1,
    explanation: "72 / 9 = 8 years approximate doubling time.",
  },
  {
    id: "biz-3",
    subject: "business",
    difficulty: "foundation",
    prompt: "What is 'opportunity cost' in microeconomic decision-making?",
    options: [
      "Sunk cash paid last quarter",
      "Value of the next best foregone alternative",
      "Fixed overhead split by units",
      "Interest paid on short-term credit",
    ],
    correctIndex: 1,
    explanation: "Opportunity cost measures the benefit given up from the best alternative.",
  },
  {
    id: "biz-4",
    subject: "business",
    difficulty: "olympiad",
    prompt: "A Nash equilibrium occurs in game theory when every player:",
    options: [
      "Maximizes total social welfare jointly",
      "Has zero incentive to deviate unilaterally",
      "Selects a strictly dominated strategy",
      "Eliminates counterparty credit risk",
    ],
    correctIndex: 1,
    explanation: "No player improves their outcome by changing only their own move.",
  },
  {
    id: "biz-5",
    subject: "business",
    difficulty: "foundation",
    prompt: "Revenue minus cost of goods sold divided by revenue equals:",
    options: [
      "Current liquidity ratio",
      "Gross profit margin",
      "Return on equity",
      "Debt-to-capital ratio",
    ],
    correctIndex: 1,
    explanation: "Gross margin captures direct production efficiency as a share of revenue.",
  },
  // GENERAL POLYMATH
  {
    id: "gen-1",
    subject: "general",
    difficulty: "foundation",
    prompt: "Which celestial body exhibits synchronous rotation, keeping one face toward Earth?",
    options: ["Mars", "The Moon", "Venus", "Jupiter"],
    correctIndex: 1,
    explanation: "Tidal locking matches the Moon's rotation period to its orbital period.",
  },
  {
    id: "gen-2",
    subject: "general",
    difficulty: "olympiad",
    prompt: "How many edges does a regular dodecahedron (12 pentagonal faces) have?",
    options: ["20", "24", "30", "36"],
    correctIndex: 2,
    explanation: "12 faces × 5 edges per face / 2 shared per edge = 30 edges.",
  },
  {
    id: "gen-3",
    subject: "general",
    difficulty: "foundation",
    prompt: "Approximately how long does light take to travel from the Sun to Earth?",
    options: ["1.3 seconds", "8 minutes 20 seconds", "42 minutes", "4 hours"],
    correctIndex: 1,
    explanation: "149.6 million km / 299,792 km/s ≈ 499 seconds (8 min 19–20 sec).",
  },
  {
    id: "gen-4",
    subject: "general",
    difficulty: "olympiad",
    prompt: "Which mathematical sequence gives 2, 6, 12, 20, 30, __ ?",
    options: ["38", "40", "42", "44"],
    correctIndex: 2,
    explanation: "n(n+1): 6 × 7 = 42 (differences step by +4, +6, +8, +10, +12).",
  },
];

function deterministicHash(seed: number): number {
  let x = (seed ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

function makeRotatedOptions(
  correctValue: string,
  distractors: [string, string, string],
  seed: number
): { options: [string, string, string, string]; correctIndex: 0 | 1 | 2 | 3 } {
  const arr = [correctValue, distractors[0], distractors[1], distractors[2]];
  // Deterministic Fisher-Yates shuffle
  for (let i = arr.length - 1; i > 0; i--) {
    const j = deterministicHash(seed + i * 31) % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  const idx = arr.indexOf(correctValue) as 0 | 1 | 2 | 3;
  return {
    options: [arr[0], arr[1], arr[2], arr[3]],
    correctIndex: idx,
  };
}

/**
 * Deterministically synthesizes an endless stream of crisp quantitative and conceptual
 * academic questions when a long match exceeds the static curated deck.
 */
export function synthesizeUniqueAcademicQuestion(
  subject: SubjectId,
  difficulty: QuestionDifficultyId,
  seedIndex: number
): QuestionItem {
  const h1 = deterministicHash(seedIndex * 97 + 13);
  const h2 = deterministicHash(seedIndex * 193 + 57);
  const resolvedSubject: Exclude<SubjectId, "all"> =
    subject === "all"
      ? (["stem", "literature", "social", "business", "general"] as const)[
          h1 % 5
        ]
      : subject;

  const resolvedDifficulty: Exclude<QuestionDifficultyId, "adaptive"> =
    difficulty === "adaptive"
      ? seedIndex % 3 === 2
        ? "olympiad"
        : "foundation"
      : difficulty;

  const variant = h2 % 4;

  if (resolvedSubject === "business") {
    const principal = 200 + (h1 % 8) * 100;
    const pct = resolvedDifficulty === "olympiad" ? 15 + (h2 % 4) * 5 : 10 + (h2 % 3) * 5;
    const ans = Math.round(principal * (1 + pct / 100));
    const rotated = makeRotatedOptions(
      `$${ans}`,
      [`$${ans - 20}`, `$${ans + 25}`, `$${principal + pct}`],
      h1 + seedIndex
    );
    return {
      id: `syn-biz-${seedIndex}`,
      subject: "business",
      difficulty: resolvedDifficulty,
      prompt: `A $${principal} academic grant grows by ${pct}% this term. What is its new value?`,
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: `$${principal} × ${(1 + pct / 100).toFixed(2)} = $${ans}.`,
    };
  }

  if (variant === 0) {
    const a = (h1 % 14) + (resolvedDifficulty === "olympiad" ? 12 : 4);
    const b = (h2 % 11) + (resolvedDifficulty === "olympiad" ? 11 : 3);
    const c = (h1 % 9) + 4;
    const ans = a * b + c;
    const rotated = makeRotatedOptions(
      String(ans),
      [String(ans + 2), String(ans - 3), String(a * (b + 1))],
      h2 + seedIndex
    );
    return {
      id: `syn-arith-${seedIndex}`,
      subject: resolvedSubject,
      difficulty: resolvedDifficulty,
      prompt: `Compute quickly: (${a} × ${b}) + ${c}`,
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: `${a} × ${b} = ${a * b}; adding ${c} gives ${ans}.`,
    };
  }

  if (variant === 1) {
    const speedKmh = 90 + (h1 % 6) * 36; // guaranteed divisible by 3.6 -> *10 -> 25+...
    const mps = Math.round(speedKmh / 3.6);
    const rotated = makeRotatedOptions(
      `${mps} m/s`,
      [`${mps + 8} m/s`, `${mps - 5} m/s`, `${mps * 2} m/s`],
      h1 + seedIndex
    );
    return {
      id: `syn-phys-${seedIndex}`,
      subject: "stem",
      difficulty: resolvedDifficulty,
      prompt: `A sprinter-telemetry car hits ${speedKmh} km/h on the straight. What is that velocity in m/s?`,
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: `Divide km/h by 3.6: ${speedKmh} ÷ 3.6 = ${mps} m/s.`,
    };
  }

  if (variant === 2) {
    const m = 3 + (h1 % 6);
    const k = 2 + (h2 % 7);
    const x = 4 + (h1 % 7);
    const target = m * x + k;
    const rotated = makeRotatedOptions(
      `x = ${x}`,
      [`x = ${x + 2}`, `x = ${x - 1}`, `x = ${x + 4}`],
      h1 + h2 + seedIndex
    );
    return {
      id: `syn-alg-${seedIndex}`,
      subject: "stem",
      difficulty: resolvedDifficulty,
      prompt: `Solve for x: ${m}x + ${k} = ${target}`,
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: `Subtract ${k} (${m}x = ${target - k}), then divide by ${m} to get x = ${x}.`,
    };
  }

  // Variant 3: Modular sequence / arithmetic progression
  const start = 5 + (h1 % 9);
  const step = 3 + (h2 % 6);
  const s1 = start;
  const s2 = start + step;
  const s3 = start + step * 2;
  const s4 = start + step * 3;
  const ans = start + step * 4;
  const rotated = makeRotatedOptions(
    String(ans),
    [String(ans + step), String(ans - 2), String(ans + 1)],
    h1 + seedIndex
  );
  return {
    id: `syn-seq-${seedIndex}`,
    subject: resolvedSubject,
    difficulty: resolvedDifficulty,
    prompt: `Find the next term in the arithmetic sequence: ${s1}, ${s2}, ${s3}, ${s4}, __`,
    options: rotated.options,
    correctIndex: rotated.correctIndex,
    explanation: `Each consecutive term increases by +${step}; ${s4} + ${step} = ${ans}.`,
  };
}

/**
 * Builds a deterministic, option-shuffled match deck for the requested subject & length.
 */
export function getQuestionsForMatch(
  subject: SubjectId,
  difficulty: QuestionDifficultyId,
  count: number,
  seedOffset = 1
): QuestionItem[] {
  const matching = QUESTION_BANK.filter((q) => {
    const subOk = subject === "all" || q.subject === subject;
    const diffOk = difficulty === "adaptive" || q.difficulty === difficulty;
    return subOk && diffOk;
  });

  // Fallback to all subjects of chosen difficulty if narrow bucket < count
  const pool =
    matching.length >= 4
      ? matching
      : QUESTION_BANK.filter(
          (q) => difficulty === "adaptive" || q.difficulty === difficulty
        );

  // Deterministically order pool
  const scored = pool.map((q, idx) => ({
    q,
    rank: deterministicHash(seedOffset * 4099 + idx * 131 + q.id.length * 17),
  }));
  scored.sort((a, b) => a.rank - b.rank);

  const selected: QuestionItem[] = scored.slice(0, count).map((item, idx) => {
    const q = item.q;
    const correctAnswer = q.options[q.correctIndex];
    const distractors = q.options.filter((_, i) => i !== q.correctIndex) as [
      string,
      string,
      string,
    ];
    const rotated = makeRotatedOptions(
      correctAnswer,
      distractors,
      seedOffset * 911 + idx * 53
    );
    return {
      ...q,
      options: rotated.options,
      correctIndex: rotated.correctIndex,
    };
  });

  let synIdx = 0;
  while (selected.length < count) {
    selected.push(
      synthesizeUniqueAcademicQuestion(
        subject,
        difficulty,
        seedOffset * 100 + synIdx
      )
    );
    synIdx += 1;
  }

  return selected;
}

