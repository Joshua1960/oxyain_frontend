export type GameCategory =
  | "All"
  | "Math"
  | "Logic"
  | "Memory"
  | "Science"
  | "Word"
  | "Geography"
  | "Spatial"
  | "Abstract"
  | "Chimp"
  | "Reaction"
  | "Attention"
  | "Spatial 3D"
  | "Grid Logic"
  | "Decision";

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
  | "odd-one-out"
  | "mental-rotation"
  | "abstract-matrices"
  | "chimp-test"
  | "reaction-speed"
  | "stroop-focus"
  | "verbal-analogies"
  | "mechanical-aptitude"
  | "cube-folding"
  | "calcudoku-grid"
  | "balloon-risk"
  | "skyscrapers"
  | "peek-decision"
  | "paper-folding";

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

export interface FanDeckCard {
  id: string;
  title: string;
  category: Exclude<GameCategory, "All">;
  tagline: string;
  stat: string;
  iconImage: string;
  href: string;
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
    slug: "mental-rotation",
    title: "Mental Rotation",
    subtitle: "2D shape orientation match",
    category: "Spatial",
    mode: "Arcade",
    difficulty: "Challenger",
    playersOnline: 0,
    xpReward: 190,
    durationLabel: "2.5 min",
    rating: "4.9",
    coverImage: "/images/subjects/logic.jpg",
    engineType: "mental-rotation",
    description:
      "Mentally rotate asymmetric block figures to spot the single true rotated match among mirrored distractors.",
    skills: ["Spatial Reasoning", "Mental Imagery", "Accuracy"],
  },
  {
    slug: "abstract-matrices",
    title: "Abstract Matrices",
    subtitle: "Non-verbal pattern grids",
    category: "Abstract",
    mode: "Arcade",
    difficulty: "Master",
    playersOnline: 0,
    xpReward: 210,
    durationLabel: "3 min",
    rating: "4.9",
    coverImage: "/images/subjects/logic.jpg",
    engineType: "abstract-matrices",
    description:
      "Decode 3×3 geometric shape matrices tracking rotation, shape cycles, and fill rules to pick the missing tile.",
    skills: ["Fluid Reasoning", "Visual Induction", "Pattern Logic"],
  },
  {
    slug: "chimp-test",
    title: "Chimp Memory Test",
    subtitle: "Flash-mask number order",
    category: "Chimp",
    mode: "Arcade",
    difficulty: "Challenger",
    playersOnline: 0,
    xpReward: 200,
    durationLabel: "2 min",
    rating: "4.9",
    coverImage: "/images/subjects/memory.jpg",
    engineType: "chimp-test",
    description:
      "Numbers appear briefly on a grid. Once you tap 1, the rest hide—recall 2 onward in exact ascending order.",
    skills: ["Photographic Recall", "Spatial Span", "Speed"],
  },
  {
    slug: "reaction-speed",
    title: "Reaction Speed",
    subtitle: "Millisecond latency test",
    category: "Reaction",
    mode: "Arcade",
    difficulty: "Beginner",
    playersOnline: 0,
    xpReward: 160,
    durationLabel: "1 min",
    rating: "4.8",
    coverImage: "/images/icons/speed-3d.jpg",
    engineType: "reaction-speed",
    description:
      "Wait for the emerald GO signal and tap immediately across 5 trials to measure your average reaction speed.",
    skills: ["Reaction Time", "Alertness", "Motor Speed"],
  },
  {
    slug: "stroop-focus",
    title: "Stroop Color Focus",
    subtitle: "Selective attention drill",
    category: "Attention",
    mode: "Arcade",
    difficulty: "Challenger",
    playersOnline: 0,
    xpReward: 185,
    durationLabel: "90 sec",
    rating: "4.9",
    coverImage: "/images/subjects/memory.jpg",
    engineType: "stroop-focus",
    description:
      "Ignore the written word and tap the matching INK COLOR before the countdown runs out on each round.",
    skills: ["Cognitive Control", "Inhibition", "Focus"],
  },
  {
    slug: "verbal-analogies",
    title: "Verbal Analogies",
    subtitle: "Word logic & synonyms",
    category: "Word",
    mode: "Quests",
    difficulty: "Challenger",
    playersOnline: 0,
    xpReward: 180,
    durationLabel: "3 min",
    rating: "4.8",
    coverImage: "/images/subjects/languages.jpg",
    engineType: "verbal-analogies",
    description:
      "Solve A : B :: C : ? word analogies, synonyms, antonyms, and functional relationships across 10 rapid rounds.",
    skills: ["Verbal Reasoning", "Vocabulary", "Inference"],
  },
  {
    slug: "mechanical-aptitude",
    title: "Mechanical Aptitude",
    subtitle: "Gears, levers & circuits",
    category: "Science",
    mode: "Quests",
    difficulty: "Master",
    playersOnline: 0,
    xpReward: 215,
    durationLabel: "3.5 min",
    rating: "4.9",
    coverImage: "/images/subjects/science.jpg",
    engineType: "mechanical-aptitude",
    description:
      "Analyze visual diagrams of meshed gears, levers, pulleys, springs, and circuits to predict physical behavior.",
    skills: ["Physical Intuition", "Engineering Logic", "Systems"],
  },
  {
    slug: "cube-folding",
    title: "Cube Folding 3D",
    subtitle: "Net-to-cube visualization",
    category: "Spatial 3D",
    mode: "Arcade",
    difficulty: "Master",
    playersOnline: 0,
    xpReward: 210,
    durationLabel: "3 min",
    rating: "4.9",
    coverImage: "/images/subjects/logic.jpg",
    engineType: "cube-folding",
    description:
      "Study unfolded 2D cube nets and determine which colored symbol folds directly opposite the highlighted face.",
    skills: ["3D Visualization", "Spatial Folding", "Geometry"],
  },
  {
    slug: "calcudoku-grid",
    title: "Calcudoku Grid",
    subtitle: "Arithmetic cage sudoku",
    category: "Grid Logic",
    mode: "Arcade",
    difficulty: "Challenger",
    playersOnline: 0,
    xpReward: 205,
    durationLabel: "3 min",
    rating: "4.9",
    coverImage: "/images/subjects/math.jpg",
    engineType: "calcudoku-grid",
    description:
      "Fill a 3×3 grid with 1–3 once per row and column while satisfying every arithmetic cage target.",
    skills: ["Deductive Logic", "Mental Math", "Constraint Solving"],
  },
  {
    slug: "balloon-risk",
    title: "Balloon Risk Edge",
    subtitle: "Risk-reward calibration",
    category: "Decision",
    mode: "Arcade",
    difficulty: "Beginner",
    playersOnline: 0,
    xpReward: 175,
    durationLabel: "2 min",
    rating: "4.8",
    coverImage: "/images/icons/play-3d.jpg",
    engineType: "balloon-risk",
    description:
      "Inflate each balloon for +15 points per pump, and bank your pot before it pops across 8 risk trials.",
    skills: ["Decision Making", "Risk Calibration", "Probability"],
  },
  {
    slug: "skyscrapers",
    title: "Skyscrapers",
    subtitle: "4×4 visibility tower logic",
    category: "Grid Logic",
    mode: "Arcade",
    difficulty: "Master",
    playersOnline: 0,
    xpReward: 220,
    durationLabel: "3.5 min",
    rating: "4.9",
    coverImage: "/images/subjects/logic.jpg",
    engineType: "skyscrapers",
    description:
      "Place tower heights 1–4 once per row and column so every edge clue matches the number of visible skyscrapers.",
    skills: ["Deductive Logic", "Spatial Planning", "Constraint Solving"],
  },
  {
    slug: "peek-decision",
    title: "Peek",
    subtitle: "Evidence & risk balance",
    category: "Decision",
    mode: "Arcade",
    difficulty: "Challenger",
    playersOnline: 0,
    xpReward: 195,
    durationLabel: "2.5 min",
    rating: "4.9",
    coverImage: "/images/icons/play-3d.jpg",
    engineType: "peek-decision",
    description:
      "Open clue boxes at a point cost to infer whether the hidden machine favors amber or cyan before making your call.",
    skills: ["Bayesian Reasoning", "Decision Under Uncertainty", "Calibration"],
  },
  {
    slug: "paper-folding",
    title: "Paper Folding",
    subtitle: "Fold & punch symmetry",
    category: "Spatial 3D",
    mode: "Arcade",
    difficulty: "Challenger",
    playersOnline: 0,
    xpReward: 205,
    durationLabel: "3 min",
    rating: "4.9",
    coverImage: "/images/subjects/logic.jpg",
    engineType: "paper-folding",
    description:
      "Visualize folding a square sheet, punching holes through the layers, and picking the exact unfolded hole pattern.",
    skills: ["Spatial Folding", "Mirror Symmetry", "Visualization"],
  },
];

export const SUBJECT_DISCIPLINES: SubjectDiscipline[] = [
  {
    id: "quantum-quiz",
    slug: "quantum-quiz",
    name: "Quantum Quiz",
    tagline: "Science · Physics, space & biology",
    image: "/images/subjects/science.jpg",
    modulesCount: 4,
    learnersCount: "Science",
    formats: ["Quiz Arena", "4 min"],
    featuredGameSlug: "quantum-quiz",
    keyTopics: ["Physics", "Space", "Biology", "Chemistry"],
  },
  {
    id: "mechanical-aptitude",
    slug: "mechanical-aptitude",
    name: "Mechanical Aptitude",
    tagline: "Science · Gears, levers & pulleys",
    image: "/images/icons/speed-3d.jpg",
    modulesCount: 8,
    learnersCount: "Science",
    formats: ["Visual Quiz", "3.5 min"],
    featuredGameSlug: "mechanical-aptitude",
    keyTopics: ["Gears", "Levers", "Pulleys", "Forces"],
  },
  {
    id: "lexicon-duel",
    slug: "lexicon-duel",
    name: "Lexicon Duel",
    tagline: "Word · Vocabulary & word roots",
    image: "/images/subjects/languages.jpg",
    modulesCount: 3,
    learnersCount: "Word",
    formats: ["Quiz Arena", "3 min"],
    featuredGameSlug: "lexicon-duel",
    keyTopics: ["Word Roots", "Synonyms", "Meaning", "Clarity"],
  },
  {
    id: "verbal-analogies",
    slug: "verbal-analogies",
    name: "Verbal Analogies",
    tagline: "Word · Word pairs & relationships",
    image: "/images/subjects/logic.jpg",
    modulesCount: 10,
    learnersCount: "Word",
    formats: ["Analogies", "3 min"],
    featuredGameSlug: "verbal-analogies",
    keyTopics: ["Analogies", "Opposites", "Functions", "Logic"],
  },
  {
    id: "geo-atlas-sprint",
    slug: "geo-atlas-sprint",
    name: "Geo Atlas",
    tagline: "Geography · Capitals & world facts",
    image: "/images/subjects/geography.jpg",
    modulesCount: 4,
    learnersCount: "Geography",
    formats: ["Quiz Arena", "4 min"],
    featuredGameSlug: "geo-atlas-sprint",
    keyTopics: ["Capitals", "Continents", "Landmarks", "Regions"],
  },
  {
    id: "algebra-velocity",
    slug: "algebra-velocity",
    name: "Algebra Velocity",
    tagline: "Math · Rapid equation sprints",
    image: "/images/subjects/math.jpg",
    modulesCount: 90,
    learnersCount: "Math",
    formats: ["Math Sprint", "90 sec"],
    featuredGameSlug: "algebra-velocity",
    keyTopics: ["Equations", "Arithmetic", "Speed", "Streaks"],
  },
];

export const FAN_DECK_CARDS: FanDeckCard[] = [
  {
    id: "fan-racing",
    title: "3D Racing",
    category: "Science",
    tagline: "Car Racing, Sprints & Bike Racing",
    stat: "3 Arenas",
    iconImage: "/images/icons/play-3d.jpg",
    href: "/play",
  },
  {
    id: "fan-logic",
    title: "Logic & Memory",
    category: "Logic",
    tagline: "Recall Grid, Number Series, Skyscrapers & more",
    stat: "20 Games",
    iconImage: "/images/subjects/logic.jpg",
    href: "/games/logic-memory",
  },
  {
    id: "fan-subjects",
    title: "Subject Quests",
    category: "Science",
    tagline: "Science, Word, Geography & Math quests",
    stat: "6 Quests",
    iconImage: "/images/subjects/science.jpg",
    href: "/games/subject",
  },
  {
    id: "fan-speed",
    title: "Speed & Focus",
    category: "Math",
    tagline: "Number Rush, Reaction Speed & Stroop Focus",
    stat: "Timed Drills",
    iconImage: "/images/icons/speed-3d.jpg",
    href: "/games/number-rush",
  },
  {
    id: "fan-spatial",
    title: "Visual & 3D",
    category: "Spatial",
    tagline: "Mental Rotation, Cube Folding & Paper Folding",
    stat: "Spatial Puzzles",
    iconImage: "/images/subjects/memory.jpg",
    href: "/games/mental-rotation",
  },
];

export const DAILY_CHALLENGES: DailyChallenge[] = [
  {
    id: "warmup-focus",
    title: "Neural Warmup",
    description: "Finish one round of Recall Grid.",
    category: "Memory",
    xpReward: 120,
    progress: 0,
    target: 1,
    timeRemaining: "14h left",
    gameSlug: "recall-grid",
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

/** Scale legacy game XP rewards down by 100x (e.g., 2000 XP -> 20 XP). */
export function scaleGameXp(rawXp: number): number {
  if (rawXp <= 0) return 0;
  return Math.max(1, Math.round(rawXp / 100));
}

export function getGameBySlug(slug: string): OxyainGame | undefined {
  return OXYAIN_GAMES.find((g) => g.slug === slug);
}
