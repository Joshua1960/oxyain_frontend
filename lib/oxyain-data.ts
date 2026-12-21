export type GameCategory =
  | "All"
  | "Math"
  | "Logic"
  | "Memory"
  | "Science"
  | "Word"
  | "Geography";

export type GameEngineType =
  | "math-sprint"
  | "memory-matrix"
  | "quiz-arena"
  | "3d-arena"
  | "number-series"
  | "numerical-matrix"
  | "backward-span"
  | "letter-memory"
  | "number-analogies"
  | "digit-span"
  | "odd-one-out"
  | "missing-operator";

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface OxyainGame {
  slug: string;
  title: string;
  subtitle: string;
  category: Exclude<GameCategory, "All">;
  mode: "Arcade" | "Quests";
  difficulty: "Beginner" | "Challenger" | "Master";
  playersOnline: number;
  xpReward: number;
  durationLabel: string;
  rating: string;
  coverImage: string;
  isCharacterArt?: boolean;
  engineType: GameEngineType;
  defaultSport?: "racing" | "sprinting" | "bike";
  defaultSubject?: "all" | "stem" | "literature" | "social" | "business" | "general";
  description: string;
  skills: string[];
  questions?: QuizQuestion[];
}

/**
 * Top-level game groupings shown in navigation and the games library.
 * - racing:       3D racing tournaments (Car Racing, Sprints, Bike Racing) — single & multiplayer
 * - logic-memory: fast arcade brain games (memory matrices, logic, mental math)
 * - subject:      curriculum subject quests (science, language, geography, math)
 */
export type GameGroup = "racing" | "logic-memory" | "subject";

export interface GameGroupMeta {
  id: GameGroup;
  label: string;
  shortLabel: string;
  description: string;
  href: string;
}

export const GAME_GROUPS: GameGroupMeta[] = [
  {
    id: "racing",
    label: "3D Racing Games",
    shortLabel: "3D Racing",
    description: "Answer fast to boost through car racing, sprint and bike racing arenas.",
    href: "/play",
  },
  {
    id: "logic-memory",
    label: "Logic & Memory Games",
    shortLabel: "Logic & Memory",
    description: "Quick arcade drills for memory, logic and mental speed.",
    href: "/games/logic-memory",
  },
  {
    id: "subject",
    label: "Subject Games",
    shortLabel: "Subjects",
    description: "Curriculum quests across science, language, geography and math.",
    href: "/games/subject",
  },
];

export function getGameGroup(
  game: Pick<OxyainGame, "engineType" | "mode">,
): GameGroup {
  if (game.engineType === "3d-arena") return "racing";
  return game.mode === "Quests" ? "subject" : "logic-memory";
}

export function isGameGroup(value: unknown): value is GameGroup {
  return value === "racing" || value === "logic-memory" || value === "subject";
}

export interface SubjectDiscipline {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  image: string;
  modulesCount: number;
  learnersCount: string;
  formats: string[];
  featuredGameSlug: string;
  keyTopics: string[];
}

export interface CognitivePillar {
  id: string;
  label: string;
  shortLabel: string;
  metric: string;
  description: string;
  capsuleHeightClass: string;
  capsuleOffsetClass: string;
  gameSlug: string;
  iconImage?: string;
}

export interface FanDeckCard {
  id: string;
  title: string;
  category: Exclude<GameCategory, "All">;
  tagline: string;
  stat: string;
  iconImage: string;
}

export interface DailyChallenge {
  id: string;
  title: string;
  description: string;
  category: Exclude<GameCategory, "All">;
  xpReward: number;
  progress: number;
  target: number;
  timeRemaining: string;
  gameSlug: string;
}

export interface LeaderboardScholar {
  rank: number;
  name: string;
  handle: string;
  iqScore: number;
  xp: number;
  streak: number;
  league: "Obsidian" | "Sapphire" | "Emerald";
}

export const OXYAIN_GAMES: OxyainGame[] = [
  {
    slug: "grand-prix-racing",
    title: "Grand Prix Formula",
    subtitle: "3D Telemetry Racing Arena",
    category: "Science",
    mode: "Arcade",
    difficulty: "Challenger",
    playersOnline: 0,
    xpReward: 240,
    durationLabel: "2.5 min",
    rating: "4.9",
    coverImage: "/images/icons/speed-3d.jpg",
    engineType: "3d-arena",
    defaultSport: "racing",
    defaultSubject: "stem",
    description:
      "Pilot a carbon aero Formula car across a floodlit circuit. Every correct STEM or polymath answer triggers nitro boost velocity.",
    skills: ["Rapid Recall", "STEM Reflex", "Spatial Steer"],
  },
  {
    slug: "stadium-sprint",
    title: "Stadium 100m Sprint",
    subtitle: "3D Biomechanical Track Duel",
    category: "Logic",
    mode: "Arcade",
    difficulty: "Challenger",
    playersOnline: 0,
    xpReward: 220,
    durationLabel: "2 min",
    rating: "4.9",
    coverImage: "/images/icons/play-3d.jpg",
    engineType: "3d-arena",
    defaultSport: "sprinting",
    defaultSubject: "all",
    description:
      "Race articulated 3D sprinters down an Olympic Mondo straight where deductive accuracy accelerates every stride.",
    skills: ["Processing Speed", "Deductive Logic", "Focus"],
  },
  {
    slug: "superbike-gp",
    title: "Superbike GP",
    subtitle: "3D Bike Racing Tournament",
    category: "Word",
    mode: "Quests",
    difficulty: "Master",
    playersOnline: 0,
    xpReward: 260,
    durationLabel: "3 min",
    rating: "4.9",
    coverImage: "/images/crhox/bike-racing.png",
    isCharacterArt: true,
    engineType: "3d-arena",
    defaultSport: "bike",
    defaultSubject: "literature",
    description:
      "Pilot a tucked 3D superbike down a floodlit asphalt circuit. Fast, consecutive answers unlock nitro boosts and win streaks.",
    skills: ["Verbal Clarity", "Streak Consistency", "Lean Control"],
  },
  {
    slug: "number-rush",
    title: "Number Rush",
    subtitle: "Mental arithmetic sprint",
    category: "Math",
    mode: "Arcade",
    difficulty: "Challenger",
    playersOnline: 0,
    xpReward: 150,
    durationLabel: "60 sec",
    rating: "4.9",
    coverImage: "/images/mario.png",
    isCharacterArt: true,
    engineType: "math-sprint",
    description:
      "Solve rapid arithmetic and multiplication chains against the clock.",
    skills: ["Mental Speed", "Numerical Fluency", "Accuracy"],
  },
  {
    slug: "pattern-pulse",
    title: "Pattern Pulse",
    subtitle: "Spatial memory matrix",
    category: "Memory",
    mode: "Arcade",
    difficulty: "Master",
    playersOnline: 0,
    xpReward: 180,
    durationLabel: "3 min",
    rating: "4.9",
    coverImage: "/images/klash.png",
    isCharacterArt: true,
    engineType: "memory-matrix",
    description:
      "Memorize glowing tile sequences and rebuild them as the grid expands.",
    skills: ["Working Memory", "Spatial Recall", "Focus"],
  },
  {
    slug: "quantum-quiz",
    title: "Quantum Quiz",
    subtitle: "Physics, space & biology",
    category: "Science",
    mode: "Quests",
    difficulty: "Challenger",
    playersOnline: 0,
    xpReward: 160,
    durationLabel: "4 min",
    rating: "4.8",
    coverImage: "/images/subjects/science.jpg",
    engineType: "quiz-arena",
    description:
      "Explore astrophysics, mechanics, and biology through interactive challenges.",
    skills: ["Scientific Reasoning", "Hypothesis Testing", "STEM"],
    questions: [
      {
        id: "qq-1",
        prompt: "Which subatomic particle determines an element's atomic number?",
        options: ["Neutron", "Proton", "Electron", "Photon"],
        correctIndex: 1,
        explanation:
          "The number of protons in an atom's nucleus uniquely defines its atomic number.",
      },
      {
        id: "qq-2",
        prompt: "About how long does sunlight take to reach Earth?",
        options: ["8 seconds", "8 minutes 20 seconds", "42 minutes", "1.3 seconds"],
        correctIndex: 1,
        explanation:
          "Light crosses 150 million km from the Sun to Earth in roughly 500 seconds.",
      },
      {
        id: "qq-3",
        prompt: "Why do astronauts float inside an orbiting space station?",
        options: [
          "Zero gravity outside Earth's pull",
          "Continuous free-fall around Earth",
          "Magnetic repulsion of the hull",
          "Lack of atmospheric pressure",
        ],
        correctIndex: 1,
        explanation:
          "Orbiting spacecraft are in continuous free-fall around Earth, creating apparent weightlessness.",
      },
      {
        id: "qq-4",
        prompt: "Which organelle produces most cellular ATP energy?",
        options: ["Ribosome", "Golgi apparatus", "Mitochondrion", "Lysosome"],
        correctIndex: 2,
        explanation:
          "Mitochondria generate ATP through aerobic cellular respiration.",
      },
      {
        id: "qq-5",
        prompt: "Double the net force on a constant mass and its acceleration:",
        options: ["Halves", "Stays constant", "Doubles", "Quadruples"],
        correctIndex: 2,
        explanation:
          "By Newton's Second Law (F = ma), acceleration scales directly with net force.",
      },
    ],
  },
  {
    slug: "code-breaker",
    title: "Code Breaker",
    subtitle: "Deductive logic puzzles",
    category: "Logic",
    mode: "Arcade",
    difficulty: "Master",
    playersOnline: 0,
    xpReward: 200,
    durationLabel: "5 min",
    rating: "4.9",
    coverImage: "/images/subjects/logic.jpg",
    engineType: "quiz-arena",
    description:
      "Crack number sequences, binary logic, and deductive reasoning puzzles.",
    skills: ["Deductive Logic", "Pattern Recognition", "Inference"],
    questions: [
      {
        id: "cb-1",
        prompt: "Complete the sequence: 2, 6, 12, 20, 30, __",
        options: ["38", "40", "42", "44"],
        correctIndex: 2,
        explanation:
          "Differences increase by 2 each step (+4, +6, +8, +10, +12), giving 42.",
      },
      {
        id: "cb-2",
        prompt: "All Oxyain Scholars are curious. Maya is a Scholar. What follows?",
        options: [
          "All curious people are Scholars",
          "Maya is curious",
          "Maya prefers math",
          "No Scholar dislikes puzzles",
        ],
        correctIndex: 1,
        explanation:
          "By modus ponens, membership in Scholars guarantees the predicate applies to Maya.",
      },
      {
        id: "cb-3",
        prompt: "What decimal value does binary 10110 equal?",
        options: ["18", "20", "22", "26"],
        correctIndex: 2,
        explanation: "16 + 4 + 2 = 22.",
      },
      {
        id: "cb-4",
        prompt: "Which expression equals NOT (A AND B)?",
        options: [
          "(NOT A) AND (NOT B)",
          "(NOT A) OR (NOT B)",
          "A OR (NOT B)",
          "A XOR B",
        ],
        correctIndex: 1,
        explanation:
          "De Morgan's Law states the negation of AND equals the OR of negations.",
      },
    ],
  },
  {
    slug: "lexicon-duel",
    title: "Lexicon Duel",
    subtitle: "Word roots & precision",
    category: "Word",
    mode: "Quests",
    difficulty: "Beginner",
    playersOnline: 0,
    xpReward: 130,
    durationLabel: "3 min",
    rating: "4.8",
    coverImage: "/images/subjects/languages.jpg",
    engineType: "quiz-arena",
    description:
      "Build vocabulary precision through word roots, context, and quick duels.",
    skills: ["Verbal Reasoning", "Etymology", "Comprehension"],
    questions: [
      {
        id: "ld-1",
        prompt: "Which word describes something short-lived or fleeting?",
        options: ["Perennial", "Ephemeral", "Immutable", "Ubiquitous"],
        correctIndex: 1,
        explanation:
          "'Ephemeral' comes from Greek 'ephemeros', meaning lasting only a short time.",
      },
      {
        id: "ld-2",
        prompt: "The Latin root 'cog-' in 'cognitive' relates to:",
        options: ["Speaking", "Speed", "Knowing", "Structure"],
        correctIndex: 2,
        explanation:
          "From Latin 'cognoscere' (to get to know), shared with recognize and cognition.",
      },
      {
        id: "ld-3",
        prompt: "Choose the clearest antonym for 'lucid':",
        options: ["Transparent", "Ambiguous", "Eloquent", "Vibrant"],
        correctIndex: 1,
        explanation:
          "'Lucid' means clear; 'ambiguous' means open to unclear or multiple meanings.",
      },
      {
        id: "ld-4",
        prompt: "A 'polymath' is someone who:",
        options: [
          "Studies only geometry",
          "Has expertise across many subjects",
          "Speaks two languages",
          "Writes only proofs",
        ],
        correctIndex: 1,
        explanation:
          "From Greek 'polymathes' (having learned much across disciplines).",
      },
    ],
  },
  {
    slug: "geo-atlas-sprint",
    title: "Geo Atlas",
    subtitle: "World capitals & heritage",
    category: "Geography",
    mode: "Quests",
    difficulty: "Beginner",
    playersOnline: 0,
    xpReward: 140,
    durationLabel: "4 min",
    rating: "4.8",
    coverImage: "/images/subjects/geography.jpg",
    engineType: "quiz-arena",
    description:
      "Navigate continents, Silk Road landmarks, and capitals at speed.",
    skills: ["Global Literacy", "Geography", "Cultural Recall"],
    questions: [
      {
        id: "ga-1",
        prompt: "Which Silk Road city in Uzbekistan is famed for the Registan?",
        options: ["Bishkek", "Samarkand", "Almaty", "Baku"],
        correctIndex: 1,
        explanation:
          "Samarkand's Registan is an architectural landmark of Silk Road scholarship.",
      },
      {
        id: "ga-2",
        prompt: "Which strait separates Europe from Africa at its western edge?",
        options: ["Strait of Hormuz", "Bering Strait", "Strait of Gibraltar", "Bosporus"],
        correctIndex: 2,
        explanation:
          "The Strait of Gibraltar links the Atlantic Ocean and Mediterranean Sea.",
      },
      {
        id: "ga-3",
        prompt: "Which country spans the most contiguous time zones?",
        options: ["Brazil", "Russia", "Australia", "Canada"],
        correctIndex: 1,
        explanation: "Russia spans 11 time zones across Eurasia.",
      },
      {
        id: "ga-4",
        prompt: "What is the federal capital of Switzerland?",
        options: ["Zurich", "Geneva", "Bern", "Basel"],
        correctIndex: 2,
        explanation: "Bern serves as the de facto federal capital of Switzerland.",
      },
    ],
  },
  {
    slug: "recall-grid",
    title: "Recall Grid",
    subtitle: "Visual focus matrix",
    category: "Memory",
    mode: "Arcade",
    difficulty: "Challenger",
    playersOnline: 0,
    xpReward: 170,
    durationLabel: "3 min",
    rating: "4.9",
    coverImage: "/images/subjects/memory.jpg",
    engineType: "memory-matrix",
    description:
      "Sharpen visual-spatial working memory through timed pattern recall.",
    skills: ["Visual Memory", "Focus", "Speed"],
  },
  {
    slug: "algebra-velocity",
    title: "Algebra Velocity",
    subtitle: "Equation reflex sprint",
    category: "Math",
    mode: "Quests",
    difficulty: "Master",
    playersOnline: 0,
    xpReward: 190,
    durationLabel: "90 sec",
    rating: "4.9",
    coverImage: "/images/subjects/math.jpg",
    engineType: "math-sprint",
    description:
      "Clear escalating arithmetic and multiplication chains before time runs out.",
    skills: ["Quantitative Agility", "Processing Speed", "Accuracy"],
  },
  {
    slug: "letter-memory",
    title: "Letter Memory Task",
    subtitle: "Last-3 updating memory",
    category: "Memory",
    mode: "Arcade",
    difficulty: "Challenger",
    playersOnline: 0,
    xpReward: 185,
    durationLabel: "3 min",
    rating: "4.9",
    coverImage: "/images/subjects/memory.jpg",
    engineType: "letter-memory",
    description:
      "Letters flash for 2 seconds each. Judge Yes or No if the new letter matches one of the last three seen.",
    skills: ["Working Memory", "Continuous Updating", "Attention"],
  },
  {
    slug: "number-series",
    title: "Number Series",
    subtitle: "Sequence rule induction",
    category: "Math",
    mode: "Arcade",
    difficulty: "Challenger",
    playersOnline: 0,
    xpReward: 195,
    durationLabel: "2 min",
    rating: "4.9",
    coverImage: "/images/subjects/logic.jpg",
    engineType: "number-series",
    description:
      "Spot arithmetic, geometric, alternating, and Fibonacci patterns to predict the next term.",
    skills: ["Pattern Recognition", "Numerical Logic", "Speed"],
  },
  {
    slug: "numerical-matrix",
    title: "Numerical Matrix",
    subtitle: "3×3 grid rule deduction",
    category: "Logic",
    mode: "Arcade",
    difficulty: "Master",
    playersOnline: 0,
    xpReward: 210,
    durationLabel: "3 min",
    rating: "4.9",
    coverImage: "/images/subjects/math.jpg",
    engineType: "numerical-matrix",
    description:
      "Deduce the hidden algebraic rule linking rows and columns to solve the missing cell.",
    skills: ["Fluid Reasoning", "Algebraic Insight", "Deduction"],
  },
  {
    slug: "backward-span",
    title: "Backward Span",
    subtitle: "Reverse digit memory",
    category: "Memory",
    mode: "Arcade",
    difficulty: "Master",
    playersOnline: 0,
    xpReward: 200,
    durationLabel: "3 min",
    rating: "4.9",
    coverImage: "/images/subjects/memory.jpg",
    engineType: "backward-span",
    description:
      "Hold flashing digits in working memory and tap them back in exact reverse order.",
    skills: ["Executive Control", "Digit Span", "Focus"],
  },
  {
    slug: "number-analogies",
    title: "Number Analogies",
    subtitle: "Ratio & pair induction",
    category: "Logic",
    mode: "Arcade",
    difficulty: "Challenger",
    playersOnline: 0,
    xpReward: 195,
    durationLabel: "2.5 min",
    rating: "4.9",
    coverImage: "/images/subjects/logic.jpg",
    engineType: "number-analogies",
    description:
      "Spot the relationship in A : B and apply the same rule to solve C : ?.",
    skills: ["Analogical Logic", "Rule Induction", "Number Sense"],
  },
  {
    slug: "digit-span",
    title: "Digit Span",
    subtitle: "Forward number recall",
    category: "Memory",
    mode: "Arcade",
    difficulty: "Beginner",
    playersOnline: 0,
    xpReward: 175,
    durationLabel: "3 min",
    rating: "4.9",
    coverImage: "/images/subjects/memory.jpg",
    engineType: "digit-span",
    description:
      "Memorize flashing number sequences and enter them back in exact forward order.",
    skills: ["Short-Term Memory", "Attention Span", "Recall"],
  },
  {
    slug: "odd-one-out",
    title: "Odd One Out",
    subtitle: "Numerical classification",
    category: "Logic",
    mode: "Arcade",
    difficulty: "Challenger",
    playersOnline: 0,
    xpReward: 190,
    durationLabel: "2 min",
    rating: "4.9",
    coverImage: "/images/subjects/logic.jpg",
    engineType: "odd-one-out",
    description:
      "Three numbers follow a hidden rule — identify the single outlier before the next round.",
    skills: ["Classification", "Prime & Factor Logic", "Deduction"],
  },
  {
    slug: "missing-operator",
    title: "Missing Operator",
    subtitle: "Arithmetic reflex puzzle",
    category: "Math",
    mode: "Arcade",
    difficulty: "Beginner",
    playersOnline: 0,
    xpReward: 165,
    durationLabel: "2 min",
    rating: "4.9",
    coverImage: "/images/subjects/math.jpg",
    engineType: "missing-operator",
    description:
      "Pick the exact operator (+, −, ×, ÷) that completes each equation accurately.",
    skills: ["Mental Arithmetic", "Processing Speed", "Accuracy"],
  },
];

export const SUBJECT_DISCIPLINES: SubjectDiscipline[] = [
  {
    id: "math",
    slug: "mathematics",
    name: "Mathematics",
    tagline: "Mental speed, geometry, and algebraic fluency.",
    image: "/images/subjects/math.jpg",
    modulesCount: 24,
    learnersCount: "14.2k active",
    formats: ["Speed Sprint", "Grid Duel", "Arcade"],
    featuredGameSlug: "number-rush",
    keyTopics: ["Arithmetic", "Number Theory", "Algebra", "Probability"],
  },
  {
    id: "science",
    slug: "science-lab",
    name: "Science & Physics",
    tagline: "Astrophysics, mechanics, and biology made interactive.",
    image: "/images/subjects/science.jpg",
    modulesCount: 19,
    learnersCount: "9.8k active",
    formats: ["Lab Quiz", "Concept Match", "Timed Quest"],
    featuredGameSlug: "quantum-quiz",
    keyTopics: ["Mechanics", "Astronomy", "Biology", "Elements"],
  },
  {
    id: "memory",
    slug: "memory-cognition",
    name: "Memory & Focus",
    tagline: "Working memory matrices and sustained attention.",
    image: "/images/subjects/memory.jpg",
    modulesCount: 16,
    learnersCount: "11.6k active",
    formats: ["Matrix Recall", "Sequence Pulse", "Focus"],
    featuredGameSlug: "pattern-pulse",
    keyTopics: ["Spatial Matrix", "Recall Span", "Focus", "Speed"],
  },
  {
    id: "logic",
    slug: "logic-computation",
    name: "Logic & Coding",
    tagline: "Deduction grids, binary math, and structured reasoning.",
    image: "/images/subjects/logic.jpg",
    modulesCount: 21,
    learnersCount: "8.9k active",
    formats: ["Deduction Grid", "Boolean Arena", "Sequence"],
    featuredGameSlug: "code-breaker",
    keyTopics: ["Boolean Logic", "Sequences", "Binary", "Graphs"],
  },
  {
    id: "languages",
    slug: "languages-vocabulary",
    name: "Languages",
    tagline: "Word roots, clear expression, and reading precision.",
    image: "/images/subjects/languages.jpg",
    modulesCount: 18,
    learnersCount: "7.4k active",
    formats: ["Word Duel", "Root Match", "Blitz"],
    featuredGameSlug: "lexicon-duel",
    keyTopics: ["Etymology", "Vocabulary", "Syntax", "Analogies"],
  },
  {
    id: "geography",
    slug: "world-geography",
    name: "World & History",
    tagline: "Capitals, cultures, and historical milestones.",
    image: "/images/subjects/geography.jpg",
    modulesCount: 15,
    learnersCount: "6.2k active",
    formats: ["Atlas Sprint", "Timelines", "Trivia"],
    featuredGameSlug: "geo-atlas-sprint",
    keyTopics: ["Capitals", "Heritage", "Earth Systems", "Timelines"],
  },
];

export const COGNITIVE_PILLARS: CognitivePillar[] = [
  {
    id: "logic",
    label: "Logic",
    shortLabel: "Logic",
    metric: "94% accuracy",
    description: "Solve pattern sequences and Boolean puzzles under time pressure.",
    capsuleHeightClass: "h-[200px] sm:h-[300px] lg:h-[340px]",
    capsuleOffsetClass: "lg:translate-y-8",
    gameSlug: "code-breaker",
    iconImage: "/images/subjects/logic.jpg",
  },
  {
    id: "speed",
    label: "Speed",
    shortLabel: "Speed",
    metric: "420ms reflex",
    description: "Build fast pattern recognition and mental agility.",
    capsuleHeightClass: "h-[255px] sm:h-[380px] lg:h-[430px]",
    capsuleOffsetClass: "lg:-translate-y-6",
    gameSlug: "number-rush",
    iconImage: "/images/icons/speed-3d.jpg",
  },
  {
    id: "memory",
    label: "Memory",
    shortLabel: "Memory",
    metric: "8-node span",
    description: "Expand spatial recall with Pattern Pulse sequences.",
    capsuleHeightClass: "h-[220px] sm:h-[330px] lg:h-[370px]",
    capsuleOffsetClass: "lg:translate-y-5",
    gameSlug: "pattern-pulse",
    iconImage: "/images/subjects/memory.jpg",
  },
  {
    id: "math",
    label: "Math",
    shortLabel: "Math",
    metric: "3.2× combo",
    description: "Turn arithmetic and algebra drills into fast arcade streaks.",
    capsuleHeightClass: "h-[285px] sm:h-[430px] lg:h-[490px]",
    capsuleOffsetClass: "lg:-translate-y-2",
    gameSlug: "algebra-velocity",
    iconImage: "/images/subjects/math.jpg",
  },
  {
    id: "science",
    label: "Science",
    shortLabel: "Science",
    metric: "24 quests",
    description: "Explore physics, space, and biology through quick rounds.",
    capsuleHeightClass: "h-[255px] sm:h-[385px] lg:h-[435px]",
    capsuleOffsetClass: "lg:-translate-y-5",
    gameSlug: "quantum-quiz",
    iconImage: "/images/subjects/science.jpg",
  },
  {
    id: "language",
    label: "Words",
    shortLabel: "Words",
    metric: "1,400+ roots",
    description: "Sharpen vocabulary precision and reading comprehension.",
    capsuleHeightClass: "h-[225px] sm:h-[335px] lg:h-[375px]",
    capsuleOffsetClass: "lg:translate-y-10",
    gameSlug: "lexicon-duel",
    iconImage: "/images/subjects/languages.jpg",
  },
  {
    id: "focus",
    label: "Focus",
    shortLabel: "Focus",
    metric: "Ad-free",
    description: "Strengthen sustained attention with distraction-free rounds.",
    capsuleHeightClass: "h-[205px] sm:h-[315px] lg:h-[355px]",
    capsuleOffsetClass: "lg:-translate-y-7",
    gameSlug: "recall-grid",
  },
];

export const FAN_DECK_CARDS: FanDeckCard[] = [
  {
    id: "fan-logic",
    title: "Logic",
    category: "Logic",
    tagline: "Deductive sequences and puzzles",
    stat: "12 levels",
    iconImage: "/images/subjects/logic.jpg",
  },
  {
    id: "fan-math",
    title: "Math",
    category: "Math",
    tagline: "Rapid arithmetic and combos",
    stat: "8.4k active",
    iconImage: "/images/subjects/math.jpg",
  },
  {
    id: "fan-memory",
    title: "Memory",
    category: "Memory",
    tagline: "Spatial recall and pattern grids",
    stat: "Featured",
    iconImage: "/images/subjects/memory.jpg",
  },
  {
    id: "fan-science",
    title: "Science",
    category: "Science",
    tagline: "Physics, space, and biology",
    stat: "19 quests",
    iconImage: "/images/subjects/science.jpg",
  },
  {
    id: "fan-word",
    title: "Words",
    category: "Word",
    tagline: "Word roots and verbal clarity",
    stat: "Daily duel",
    iconImage: "/images/subjects/languages.jpg",
  },
];

export const DAILY_CHALLENGES: DailyChallenge[] = [
  {
    id: "warmup-focus",
    title: "Neural Warmup",
    description: "Finish one round of Pattern Pulse.",
    category: "Memory",
    xpReward: 120,
    progress: 0,
    target: 1,
    timeRemaining: "14h left",
    gameSlug: "pattern-pulse",
  },
  {
    id: "math-combo-10",
    title: "Streak ×8",
    description: "Hit an 8-answer streak in Number Rush.",
    category: "Math",
    xpReward: 220,
    progress: 0,
    target: 8,
    timeRemaining: "14h left",
    gameSlug: "number-rush",
  },
  {
    id: "stem-scholar",
    title: "Quantum Sprint",
    description: "Score 80%+ accuracy on Quantum Quiz.",
    category: "Science",
    xpReward: 180,
    progress: 0,
    target: 3,
    timeRemaining: "2d left",
    gameSlug: "quantum-quiz",
  },
  {
    id: "polymath-tour",
    title: "Polymath Trio",
    description: "Play across three subjects in one session.",
    category: "Logic",
    xpReward: 300,
    progress: 0,
    target: 3,
    timeRemaining: "4d left",
    gameSlug: "code-breaker",
  },
];

export const SCHOLAR_LEADERBOARD: LeaderboardScholar[] = [];

export function getGameBySlug(slug: string): OxyainGame | undefined {
  return OXYAIN_GAMES.find((g) => g.slug === slug);
}
