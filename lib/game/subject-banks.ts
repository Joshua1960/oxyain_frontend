import type { QuizQuestion } from "@/lib/oxyain-data";
import {
  drawNonRepeatingDeck,
  fisherYates,
  generateUnique,
  shuffleQuestionOptions,
} from "@/lib/game/random-deck";

const QUANTUM_SCIENCE_BANK: QuizQuestion[] = [
  { id: "sci-1", prompt: "Which subatomic particle determines an element's atomic number?", options: ["Neutron", "Proton", "Electron", "Photon"], correctIndex: 1, explanation: "The proton count in a nucleus uniquely defines each chemical element." },
  { id: "sci-2", prompt: "About how long does sunlight take to reach Earth?", options: ["8 seconds", "8 minutes 20 seconds", "42 minutes", "1.3 seconds"], correctIndex: 1, explanation: "Light travels ~150 million km from the Sun to Earth in ~500 seconds." },
  { id: "sci-3", prompt: "Why do astronauts float inside an orbiting space station?", options: ["Zero gravity outside Earth's pull", "Continuous free-fall around Earth", "Magnetic repulsion of the hull", "Lack of atmospheric pressure"], correctIndex: 1, explanation: "Orbiting craft fall continuously around Earth, creating apparent weightlessness." },
  { id: "sci-4", prompt: "Which organelle produces most cellular ATP energy?", options: ["Ribosome", "Golgi apparatus", "Mitochondrion", "Lysosome"], correctIndex: 2, explanation: "Mitochondria generate ATP through aerobic respiration." },
  { id: "sci-5", prompt: "Double the net force on a constant mass and its acceleration:", options: ["Halves", "Stays constant", "Doubles", "Quadruples"], correctIndex: 2, explanation: "Newton's Second Law (F = ma) makes acceleration directly proportional to force." },
  { id: "sci-6", prompt: "Which gas makes up roughly 78% of Earth's dry atmosphere?", options: ["Oxygen", "Argon", "Nitrogen", "Carbon dioxide"], correctIndex: 2, explanation: "Nitrogen accounts for ~78%, while oxygen accounts for ~21%." },
  { id: "sci-7", prompt: "What SI unit measures electrical resistance?", options: ["Watt", "Ohm", "Volt", "Coulomb"], correctIndex: 1, explanation: "Resistance is measured in ohms (Ω = V / A)." },
  { id: "sci-8", prompt: "Which planet rotates on its side with an axial tilt near 98°?", options: ["Mars", "Venus", "Uranus", "Neptune"], correctIndex: 2, explanation: "Uranus has an extreme ~98° axial tilt, rolling along its orbit." },
  { id: "sci-9", prompt: "Water reaches its maximum density as a liquid at approximately:", options: ["0 °C", "4 °C", "20 °C", "100 °C"], correctIndex: 1, explanation: "Hydrogen bonding causes liquid water to peak in density around 4 °C." },
  { id: "sci-10", prompt: "Which process converts light energy into chemical glucose in plants?", options: ["Fermentation", "Photosynthesis", "Osmosis", "Mitosis"], correctIndex: 1, explanation: "Chloroplasts capture photons to build glucose from CO₂ and H₂O." },
  { id: "sci-11", prompt: "What type of bond is formed when two atoms share a pair of electrons?", options: ["Ionic", "Covalent", "Metallic", "Nuclear"], correctIndex: 1, explanation: "Covalent bonds share valence electron pairs between atoms." },
  { id: "sci-12", prompt: "Which law states that energy cannot be created or destroyed, only transformed?", options: ["Ohm's Law", "Conservation of Energy", "Snell's Law", "Boyle's Law"], correctIndex: 1, explanation: "The first law of thermodynamics expresses energy conservation." },
  { id: "sci-13", prompt: "Which blood vessels carry oxygenated blood away from the heart to the body?", options: ["Veins", "Arteries", "Capillaries", "Lymphatics"], correctIndex: 1, explanation: "Arteries carry blood away from the heart under higher pressure." },
  { id: "sci-14", prompt: "What phenomenon explains the apparent pitch shift of a passing siren?", options: ["Refraction", "Doppler effect", "Polarization", "Diffraction"], correctIndex: 1, explanation: "Motion compresses wavefronts ahead and stretches them behind, shifting pitch." },
  { id: "sci-15", prompt: "Which element has the chemical symbol 'Au'?", options: ["Silver", "Argon", "Gold", "Aluminum"], correctIndex: 2, explanation: "'Au' comes from Latin 'aurum', meaning shining dawn (gold)." },
  { id: "sci-16", prompt: "A solution with a pH of 3 is:", options: ["Strongly basic", "Neutral", "Acidic", "Supercritical"], correctIndex: 2, explanation: "Values below pH 7 indicate acidic solutions with higher H⁺ concentration." },
  { id: "sci-17", prompt: "Which layer of the atmosphere contains most of Earth's weather?", options: ["Stratosphere", "Troposphere", "Mesosphere", "Thermosphere"], correctIndex: 1, explanation: "The troposphere is the lowest atmospheric layer where clouds and storms form." },
  { id: "sci-18", prompt: "In Einstein's E = mc², what does 'c' represent?", options: ["Charge of an electron", "Speed of light in vacuum", "Specific heat", "Curvature constant"], correctIndex: 1, explanation: "c is the speed of light in vacuum (~3 × 10⁸ m/s)." },
  { id: "sci-19", prompt: "Which scientist first formulated the three laws of planetary motion?", options: ["Johannes Kepler", "Niels Bohr", "Michael Faraday", "Dmitri Mendeleev"], correctIndex: 0, explanation: "Kepler derived the laws describing elliptical planetary orbits." },
  { id: "sci-20", prompt: "Which electromagnetic wave has the shortest wavelength?", options: ["Radio waves", "Infrared", "Ultraviolet", "Gamma rays"], correctIndex: 3, explanation: "Gamma rays carry the highest frequency and shortest wavelength." },
  { id: "sci-21", prompt: "What is the powerhouse molecule directly responsible for muscle contraction?", options: ["ATP", "DNA", "Cholesterol", "Starch"], correctIndex: 0, explanation: "ATP hydrolysis powers myosin heads to pull actin filaments." },
  { id: "sci-22", prompt: "If pressure on an ideal gas doubles at constant temperature, its volume:", options: ["Doubles", "Halves", "Stays equal", "Quadruples"], correctIndex: 1, explanation: "Boyle's Law (PV = constant) makes volume inversely proportional to pressure." },
  { id: "sci-23", prompt: "Which part of the brain primarily coordinates balance and fine motor timing?", options: ["Cerebellum", "Hippocampus", "Amygdala", "Thalamus"], correctIndex: 0, explanation: "The cerebellum regulates posture, coordination, and smooth movement." },
  { id: "sci-24", prompt: "What is the boiling point of pure water at standard sea-level pressure?", options: ["90 °C", "95 °C", "100 °C", "112 °C"], correctIndex: 2, explanation: "At 1 atm pressure, pure water boils at 100 °C (212 °F)." },
];

const LEXICON_WORD_BANK: QuizQuestion[] = [
  { id: "wrd-1", prompt: "Which word describes something short-lived or fleeting?", options: ["Perennial", "Ephemeral", "Immutable", "Ubiquitous"], correctIndex: 1, explanation: "'Ephemeral' stems from Greek 'ephemeros', meaning lasting a brief time." },
  { id: "wrd-2", prompt: "The Latin root 'cog-' in 'cognitive' relates to:", options: ["Speaking", "Speed", "Knowing", "Structure"], correctIndex: 2, explanation: "Latin 'cognoscere' means to get to know or recognize." },
  { id: "wrd-3", prompt: "Choose the clearest antonym for 'lucid':", options: ["Transparent", "Ambiguous", "Eloquent", "Vibrant"], correctIndex: 1, explanation: "'Lucid' means clear; 'ambiguous' means open to unclear meanings." },
  { id: "wrd-4", prompt: "A 'polymath' is someone who:", options: ["Studies only geometry", "Has expertise across many subjects", "Speaks two languages", "Writes only proofs"], correctIndex: 1, explanation: "Greek 'polymathes' means having learned much across disciplines." },
  { id: "wrd-5", prompt: "What does the word 'ubiquitous' mean?", options: ["Extremely rare", "Present everywhere", "Ancient and dusty", "Quietly spoken"], correctIndex: 1, explanation: "Ubiquitous describes something appearing or found everywhere." },
  { id: "wrd-6", prompt: "The Greek root 'chrono-' as in 'chronology' means:", options: ["Color", "Time", "Sound", "Light"], correctIndex: 1, explanation: "Greek 'khronos' translates to time." },
  { id: "wrd-7", prompt: "Choose the closest synonym for 'concise':", options: ["Verbose", "Succinct", "Wandering", "Fragile"], correctIndex: 1, explanation: "Both 'concise' and 'succinct' mean brief and clearly expressed." },
  { id: "wrd-8", prompt: "What is an 'oxymoron'?", options: ["A repeated starting sound", "Two contradictory terms combined", "An exaggeration for effect", "A comparison using 'like'"], correctIndex: 1, explanation: "Examples include 'deafening silence' or 'bittersweet'." },
  { id: "wrd-9", prompt: "Choose the best antonym for 'candid':", options: ["Frank", "Deceptive", "Direct", "Honest"], correctIndex: 1, explanation: "'Candid' means open and honest; 'deceptive' is its opposite." },
  { id: "wrd-10", prompt: "The Latin prefix 'bene-' in 'benevolent' signifies:", options: ["Against", "Good or well", "Below", "Half"], correctIndex: 1, explanation: "'Bene' means well or good, as in benefit and benign." },
  { id: "wrd-11", prompt: "Someone who is 'eloquent' excels at:", options: ["Persuasive, fluent speech", "Silent observation", "Fast arithmetic", "Building bridges"], correctIndex: 0, explanation: "Eloquent speakers express ideas clearly and movingly." },
  { id: "wrd-12", prompt: "What does 'mitigate' mean?", options: ["Make more severe", "Make less severe or painful", "Ignore completely", "Multiply quickly"], correctIndex: 1, explanation: "To mitigate is to soften the impact or severity of something." },
  { id: "wrd-13", prompt: "Choose the closest synonym for 'pragmatic':", options: ["Practical", "Idealistic", "Careless", "Hesitant"], correctIndex: 0, explanation: "A pragmatic approach focuses on realistic, workable outcomes." },
  { id: "wrd-14", prompt: "The Greek root 'phil-' in 'philosophy' means:", options: ["Fear", "Love", "Shape", "Writing"], correctIndex: 1, explanation: "'Philosophia' literally translates to love of wisdom." },
  { id: "wrd-15", prompt: "What does 'ambivalent' describe?", options: ["Total certainty", "Mixed or conflicting feelings", "Complete indifference", "Sudden anger"], correctIndex: 1, explanation: "Ambivalent comes from 'ambi' (both) + 'valere' (strength)." },
  { id: "wrd-16", prompt: "Choose the sharpest antonym for 'dormant':", options: ["Asleep", "Active", "Quiet", "Hidden"], correctIndex: 1, explanation: "'Dormant' means inactive or sleeping; 'active' is its opposite." },
  { id: "wrd-17", prompt: "Giving human traits to non-human objects is called:", options: ["Metaphor", "Personification", "Alliteration", "Hyperbole"], correctIndex: 1, explanation: "For example: 'The wind whispered through the pines.'" },
  { id: "wrd-18", prompt: "The word 'alacrity' means:", options: ["Cheerful readiness", "Deep sadness", "Stubborn refusal", "Extreme fatigue"], correctIndex: 0, explanation: "Alacrity denotes brisk, eager willingness." },
  { id: "wrd-19", prompt: "Choose the closest synonym for 'resilient':", options: ["Brittle", "Adaptable", "Passive", "Rigid"], correctIndex: 1, explanation: "Resilient means able to recover and adapt quickly after difficulty." },
  { id: "wrd-20", prompt: "The Latin root 'scrib-' in 'manuscript' means:", options: ["Read", "Write", "Carve", "Speak"], correctIndex: 1, explanation: "Latin 'scribere' means to write (as in describe and inscribe)." },
  { id: "wrd-21", prompt: "What does 'esoteric' mean?", options: ["Known by nearly everyone", "Understood by only a small group", "Extremely loud", "Easy to prove"], correctIndex: 1, explanation: "Esoteric knowledge is specialized and obscure." },
  { id: "wrd-22", prompt: "Choose the best antonym for 'scarce':", options: ["Rare", "Abundant", "Meager", "Narrow"], correctIndex: 1, explanation: "'Scarce' means limited in supply; 'abundant' means plentiful." },
  { id: "wrd-23", prompt: "A statement that appears self-contradictory yet reveals a truth is a:", options: ["Paradox", "Simile", "Elegy", "Fable"], correctIndex: 0, explanation: "Examples include 'less is more' or the liar paradox." },
  { id: "wrd-24", prompt: "The word 'laconic' describes speech that is:", options: ["Using very few words", "Filled with music", "Softly whispered", "Carefully rhymed"], correctIndex: 0, explanation: "Named after Laconia (Sparta), famous for terse replies." },
];

const GEO_ATLAS_BANK: QuizQuestion[] = [
  { id: "geo-1", prompt: "Which Silk Road city in Uzbekistan is famed for the Registan?", options: ["Bishkek", "Samarkand", "Almaty", "Baku"], correctIndex: 1, explanation: "Samarkand's Registan ensemble stood at the heart of Silk Road learning." },
  { id: "geo-2", prompt: "Which strait separates Europe from Africa at its western edge?", options: ["Strait of Hormuz", "Bering Strait", "Strait of Gibraltar", "Bosporus"], correctIndex: 2, explanation: "The Strait of Gibraltar connects the Atlantic Ocean and Mediterranean Sea." },
  { id: "geo-3", prompt: "Which country spans the most contiguous time zones?", options: ["Brazil", "Russia", "Australia", "Canada"], correctIndex: 1, explanation: "Russia spans 11 contiguous time zones across Eurasia." },
  { id: "geo-4", prompt: "What is the federal capital of Switzerland?", options: ["Zurich", "Geneva", "Bern", "Basel"], correctIndex: 2, explanation: "Bern serves as the de facto federal capital of Switzerland." },
  { id: "geo-5", prompt: "Which river is the longest in South America?", options: ["Paraná", "Orinoco", "Amazon", "Magdalena"], correctIndex: 2, explanation: "The Amazon carries more water than any other river on Earth." },
  { id: "geo-6", prompt: "Which desert is the largest hot desert on Earth?", options: ["Gobi", "Kalahari", "Sahara", "Atacama"], correctIndex: 2, explanation: "The Sahara stretches across ~9 million km² of North Africa." },
  { id: "geo-7", prompt: "Which country is home to the ancient rock city of Petra?", options: ["Egypt", "Jordan", "Oman", "Morocco"], correctIndex: 1, explanation: "Petra was carved into rose sandstone cliffs in southern Jordan." },
  { id: "geo-8", prompt: "What is the capital city of Japan?", options: ["Kyoto", "Osaka", "Tokyo", "Sapporo"], correctIndex: 2, explanation: "Tokyo has been Japan's capital since 1868." },
  { id: "geo-9", prompt: "Which mountain range forms a natural border between Europe and Asia?", options: ["Alps", "Urals", "Andes", "Rockies"], correctIndex: 1, explanation: "The Ural Mountains run north–south through western Russia." },
  { id: "geo-10", prompt: "Which canal connects the Mediterranean Sea to the Red Sea?", options: ["Panama Canal", "Suez Canal", "Kiel Canal", "Corinth Canal"], correctIndex: 1, explanation: "Opened in 1869, the Suez Canal links Europe and Asia via Egypt." },
  { id: "geo-11", prompt: "What is the capital city of Kenya?", options: ["Kampala", "Dar es Salaam", "Nairobi", "Kigali"], correctIndex: 2, explanation: "Nairobi is Kenya's capital and largest city." },
  { id: "geo-12", prompt: "Which island is the largest in the world that is not a continent?", options: ["Borneo", "Madagascar", "Greenland", "New Guinea"], correctIndex: 2, explanation: "Greenland covers over 2.1 million km²." },
  { id: "geo-13", prompt: "In which country is Machu Picchu located?", options: ["Chile", "Peru", "Bolivia", "Ecuador"], correctIndex: 1, explanation: "Machu Picchu sits high in the Andes of Peru." },
  { id: "geo-14", prompt: "Which ocean is the deepest on Earth?", options: ["Atlantic", "Indian", "Pacific", "Arctic"], correctIndex: 2, explanation: "The Pacific hosts the Mariana Trench (~11 km deep)." },
  { id: "geo-15", prompt: "What is the capital of Canada?", options: ["Toronto", "Vancouver", "Ottawa", "Montreal"], correctIndex: 2, explanation: "Ottawa serves as Canada's federal capital." },
  { id: "geo-16", prompt: "Which African lake is the largest by surface area?", options: ["Lake Tanganyika", "Lake Victoria", "Lake Malawi", "Lake Chad"], correctIndex: 1, explanation: "Lake Victoria borders Tanzania, Uganda, and Kenya." },
  { id: "geo-17", prompt: "Which country has the most natural lakes?", options: ["Finland", "Canada", "Norway", "Russia"], correctIndex: 1, explanation: "Canada holds more than half of the world's natural lakes." },
  { id: "geo-18", prompt: "The city of Istanbul uniquely spans which two continents?", options: ["Europe & Africa", "Europe & Asia", "Asia & Africa", "North & South America"], correctIndex: 1, explanation: "The Bosporus Strait divides Istanbul's European and Asian sides." },
  { id: "geo-19", prompt: "What is the capital of Australia?", options: ["Sydney", "Melbourne", "Canberra", "Perth"], correctIndex: 2, explanation: "Canberra was purpose-built between Sydney and Melbourne." },
  { id: "geo-20", prompt: "Which country is known for the Fjords of Bergen and Tromsø?", options: ["Sweden", "Denmark", "Norway", "Iceland"], correctIndex: 2, explanation: "Norway's coastline is lined with deep glacially carved fjords." },
  { id: "geo-21", prompt: "Which river flows through Cairo to the Mediterranean Sea?", options: ["Tigris", "Euphrates", "Nile", "Congo"], correctIndex: 2, explanation: "The Nile flows northward across northeastern Africa." },
  { id: "geo-22", prompt: "Which mountain range includes Mount Everest?", options: ["Andes", "Himalayas", "Carpathians", "Sierra Nevada"], correctIndex: 1, explanation: "Mount Everest rises 8,849 m in the Himalayas." },
  { id: "geo-23", prompt: "What is the capital of Morocco?", options: ["Marrakech", "Casablanca", "Rabat", "Fez"], correctIndex: 2, explanation: "Rabat is the political capital of Morocco." },
  { id: "geo-24", prompt: "Which strait separates Asia from North America?", options: ["Strait of Malacca", "Bering Strait", "Davis Strait", "Bass Strait"], correctIndex: 1, explanation: "The Bering Strait lies between Russia and Alaska." },
];

const CODE_BREAKER_BANK: QuizQuestion[] = [
  { id: "cb-1", prompt: "All Oxyain Scholars are curious. Maya is a Scholar. What follows?", options: ["All curious people are Scholars", "Maya is curious", "Maya prefers math", "No Scholar dislikes puzzles"], correctIndex: 1, explanation: "By modus ponens, membership guarantees the predicate applies to Maya." },
  { id: "cb-2", prompt: "Which expression equals NOT (A AND B)?", options: ["(NOT A) AND (NOT B)", "(NOT A) OR (NOT B)", "A OR (NOT B)", "A XOR B"], correctIndex: 1, explanation: "De Morgan's Law flips AND to OR when distributing negation." },
  { id: "cb-3", prompt: "If it rains, the track gets wet. The track is dry. What follows?", options: ["It rained briefly", "It did not rain", "It will rain tomorrow", "Nothing follows"], correctIndex: 1, explanation: "By modus tollens (contrapositive), a dry track implies no rain." },
  { id: "cb-4", prompt: "Which logical gate outputs 1 ONLY when its two inputs differ?", options: ["AND", "OR", "XOR", "NOR"], correctIndex: 2, explanation: "Exclusive OR (XOR) is true only when inputs are unequal." },
  { id: "cb-5", prompt: "If A > B and B > C, which statement must be FALSE?", options: ["A > C", "C < A", "C > A", "A ≠ C"], correctIndex: 2, explanation: "By transitivity, A > C strictly rules out C > A." },
  { id: "cb-6", prompt: "In Boolean logic, A OR (A AND B) simplifies to:", options: ["B", "A", "NOT B", "A XOR B"], correctIndex: 1, explanation: "By the absorption law, A absorbs (A AND B)." },
  { id: "cb-7", prompt: "Three boxes are mislabeled: Apples, Oranges, Mixed. Picking one fruit from 'Mixed' lets you label:", options: ["Only 'Mixed'", "All three boxes", "Two boxes only", "None reliably"], correctIndex: 1, explanation: "Since all labels are wrong, 'Mixed' holds pure fruit, fixing the other two." },
  { id: "cb-8", prompt: "What is the contrapositive of 'If P then Q'?", options: ["If Q then P", "If NOT P then NOT Q", "If NOT Q then NOT P", "P AND NOT Q"], correctIndex: 2, explanation: "A conditional and its contrapositive share identical truth tables." },
  { id: "cb-9", prompt: "Which gate outputs 0 ONLY when both inputs are 1?", options: ["NAND", "AND", "NOR", "XOR"], correctIndex: 0, explanation: "NAND is the negation of AND." },
  { id: "cb-10", prompt: "A truth-teller says 'Today is Tuesday' or a liar says it. If it IS Friday, who spoke?", options: ["Truth-teller", "Liar", "Both", "Neither"], correctIndex: 1, explanation: "Since the statement is false on Friday, only a liar could say it." },
  { id: "cb-11", prompt: "If NO cats are reptiles, and some pets are cats, what must follow?", options: ["All pets are reptiles", "Some pets are not reptiles", "No pets are reptiles", "All cats are pets"], correctIndex: 1, explanation: "The pets that are cats cannot be reptiles." },
  { id: "cb-12", prompt: "In logic, NOT (A OR B) equals:", options: ["(NOT A) AND (NOT B)", "(NOT A) OR (NOT B)", "A AND (NOT B)", "A XOR B"], correctIndex: 0, explanation: "De Morgan's Law flips OR to AND when distributing negation." },
  { id: "cb-13", prompt: "You pass the runner in 2nd place. What place are you in now?", options: ["1st", "2nd", "3rd", "4th"], correctIndex: 1, explanation: "You take the 2nd-place runner's position." },
  { id: "cb-14", prompt: "How many distinct 4-bit binary numbers exist?", options: ["8", "12", "16", "32"], correctIndex: 2, explanation: "2⁴ = 16 distinct states (0000 through 1111)." },
  { id: "cb-15", prompt: "What is the next prime number after 29?", options: ["30", "31", "33", "37"], correctIndex: 1, explanation: "31 has no divisors other than 1 and 31." },
  { id: "cb-16", prompt: "Which statement is equivalent to 'NOT (NOT P)'?", options: ["FALSE", "P", "NOT P", "P AND FALSE"], correctIndex: 1, explanation: "Double negation cancels out to return P." },
  { id: "cb-17", prompt: "If ALL squares are rectangles and SOME rectangles are blue, what must follow?", options: ["All squares are blue", "Some blue shapes are rectangles", "No squares are blue", "All blue shapes are squares"], correctIndex: 1, explanation: "Reversing 'some rectangles are blue' guarantees some blue shapes are rectangles." },
  { id: "cb-18", prompt: "Which logic gate outputs 1 ONLY when both inputs are 0?", options: ["NAND", "NOR", "XOR", "AND"], correctIndex: 1, explanation: "NOR is true solely when every input is false (0)." },
  { id: "cb-19", prompt: "In Boolean algebra, A AND (A OR B) simplifies to:", options: ["B", "A OR B", "A", "NOT A"], correctIndex: 2, explanation: "By the absorption law, A AND (A OR B) always equals A." },
  { id: "cb-20", prompt: "If P → Q is true and Q → R is true, then which statement must hold?", options: ["R → P", "P → R", "NOT P → R", "R → NOT P"], correctIndex: 1, explanation: "By hypothetical syllogism, implications chain transitively from P to R." },
  { id: "cb-21", prompt: "Which statement is a tautology (always true)?", options: ["P AND NOT P", "P OR NOT P", "P → NOT P", "NOT P AND P"], correctIndex: 1, explanation: "By the law of excluded middle, either P or its negation holds." },
  { id: "cb-22", prompt: "Five switches each have 2 states (on/off). How many total combinations exist?", options: ["10", "25", "32", "64"], correctIndex: 2, explanation: "Each switch doubles the possibilities: 2⁵ = 32." },
  { id: "cb-23", prompt: "If a clock shows 3:15, what is the exact angle between its hour and minute hands?", options: ["0°", "7.5°", "15°", "22.5°"], correctIndex: 1, explanation: "The minute hand is at 90°, while the hour hand moved 1/4 of 30° past 90° (97.5°)." },
  { id: "cb-24", prompt: "A snail climbs 3 m by day and slips 2 m at night on a 10 m wall. What day does it reach the top?", options: ["Day 7", "Day 8", "Day 9", "Day 10"], correctIndex: 1, explanation: "After 7 full nights it is at 7 m; on Day 8 it climbs 3 m to reach 10 m." },
  { id: "cb-25", prompt: "Which logic rule states: from (P OR Q) and (NOT P), conclude Q?", options: ["Disjunctive syllogism", "Modus tollens", "Contradiction", "Converse error"], correctIndex: 0, explanation: "Eliminating one branch of an OR forces the other branch to be true." },
  { id: "cb-26", prompt: "If set A has 5 items, set B has 4 items, and A ∩ B has 2 items, how big is A ∪ B?", options: ["6", "7", "8", "9"], correctIndex: 1, explanation: "By inclusion–exclusion: |A ∪ B| = 5 + 4 − 2 = 7." },
  { id: "cb-27", prompt: "In a group of 4 friends, everyone shakes hands with everyone else once. How many handshakes?", options: ["4", "6", "8", "12"], correctIndex: 1, explanation: "4 × 3 / 2 = 6 unique pairs." },
  { id: "cb-28", prompt: "Which is the negation of 'All birds can fly'?", options: ["No birds can fly", "At least one bird cannot fly", "Some birds can fly", "All birds walk"], correctIndex: 1, explanation: "Disproving a universal statement requires just one counterexample." },
];

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function makeCodeBreakerProcedural(): QuizQuestion {
  return generateUnique(
    "code-breaker-proc",
    () => {
      const kind = randInt(0, 5);
      if (kind === 0) {
        // Binary -> Decimal
        const val = randInt(9, 61);
        const bin = val.toString(2);
        const opts = new Set<string>([String(val)]);
        while (opts.size < 4) {
          const cand = Math.max(1, val + randInt(-6, 6));
          if (cand !== val) opts.add(String(cand));
        }
        const list = fisherYates(Array.from(opts));
        return {
          id: `cb-bin-${val}`,
          prompt: `What decimal value does binary ${bin} equal?`,
          options: list,
          correctIndex: list.indexOf(String(val)),
          explanation: `${bin}₂ converts to ${val} in base 10.`,
        };
      }
      if (kind === 1) {
        // Hex -> Decimal
        const val = randInt(17, 63);
        const hex = val.toString(16).toUpperCase();
        const opts = new Set<string>([String(val)]);
        while (opts.size < 4) {
          const cand = Math.max(10, val + randInt(-8, 8));
          if (cand !== val) opts.add(String(cand));
        }
        const list = fisherYates(Array.from(opts));
        return {
          id: `cb-hex-${hex}`,
          prompt: `Convert hexadecimal 0x${hex} to decimal:`,
          options: list,
          correctIndex: list.indexOf(String(val)),
          explanation: `0x${hex} = ${Math.floor(val / 16)}×16 + ${val % 16} = ${val}.`,
        };
      }
      if (kind === 2) {
        // Modulo arithmetic
        const mod = [5, 6, 7, 8, 9][randInt(0, 4)];
        const base = randInt(23, 79);
        const ans = base % mod;
        const opts = new Set<string>([String(ans)]);
        while (opts.size < 4) {
          opts.add(String(randInt(0, mod - 1)));
        }
        const list = fisherYates(Array.from(opts));
        return {
          id: `cb-mod-${base}-${mod}`,
          prompt: `What is ${base} mod ${mod} (remainder)?`,
          options: list,
          correctIndex: list.indexOf(String(ans)),
          explanation: `${base} = ${Math.floor(base / mod)}×${mod} + ${ans}.`,
        };
      }
      if (kind === 3) {
        // Decimal -> Binary
        const val = randInt(6, 31);
        const bin = val.toString(2);
        const opts = new Set<string>([bin]);
        while (opts.size < 4) {
          const cand = Math.max(1, val + randInt(-6, 6)).toString(2);
          if (cand !== bin) opts.add(cand);
        }
        const list = fisherYates(Array.from(opts));
        return {
          id: `cb-d2b-${val}`,
          prompt: `Which binary value equals decimal ${val}?`,
          options: list,
          correctIndex: list.indexOf(bin),
          explanation: `${val} in base 2 is ${bin}₂.`,
        };
      }
      if (kind === 4) {
        // 4-bit bitwise AND / OR / XOR
        const a = randInt(3, 14);
        const b = randInt(3, 14);
        const ops: Array<{ label: "AND" | "OR" | "XOR"; fn: (x: number, y: number) => number }> = [
          { label: "AND", fn: (x, y) => x & y },
          { label: "OR", fn: (x, y) => x | y },
          { label: "XOR", fn: (x, y) => x ^ y },
        ];
        const op = ops[randInt(0, 2)];
        const res = op.fn(a, b);
        const binA = a.toString(2).padStart(4, "0");
        const binB = b.toString(2).padStart(4, "0");
        const binRes = res.toString(2).padStart(4, "0");
        const opts = new Set<string>([binRes]);
        while (opts.size < 4) {
          const cand = randInt(0, 15).toString(2).padStart(4, "0");
          if (cand !== binRes) opts.add(cand);
        }
        const list = fisherYates(Array.from(opts));
        return {
          id: `cb-bit-${op.label}-${binA}-${binB}`,
          prompt: `Evaluate bitwise: ${binA} ${op.label} ${binB}`,
          options: list,
          correctIndex: list.indexOf(binRes),
          explanation: `Applying ${op.label} bit-by-bit yields ${binRes}.`,
        };
      }
      // Step-growth sequence
      const start = randInt(2, 9);
      const baseStep = randInt(2, 5);
      const delta = randInt(1, 3);
      const seq: number[] = [start];
      let step = baseStep;
      for (let i = 0; i < 4; i += 1) {
        seq.push(seq[seq.length - 1] + step);
        step += delta;
      }
      const ans = seq[seq.length - 1] + step;
      const opts = new Set<string>([String(ans)]);
      while (opts.size < 4) {
        const cand = Math.max(1, ans + randInt(-6, 6));
        if (cand !== ans) opts.add(String(cand));
      }
      const list = fisherYates(Array.from(opts));
      return {
        id: `cb-seq-${seq.join("-")}`,
        prompt: `Complete the sequence: ${seq.join(", ")}, __`,
        options: list,
        correctIndex: list.indexOf(String(ans)),
        explanation: `Steps grow by +${delta} each turn; adding ${step} gives ${ans}.`,
      };
    },
    (q) => q.id,
    40,
    260,
  );
}

/**
 * Returns a fresh, non-repeating quiz deck with shuffled answer options
 * for Subject Games and Code Breaker.
 */
export function getSessionQuizDeck(
  slug: string,
  fallback: QuizQuestion[],
  count = 8,
): QuizQuestion[] {
  if (slug === "quantum-quiz") {
    return drawNonRepeatingDeck("quantum-quiz", QUANTUM_SCIENCE_BANK, count).map(
      shuffleQuestionOptions,
    );
  }
  if (slug === "lexicon-duel") {
    return drawNonRepeatingDeck("lexicon-duel", LEXICON_WORD_BANK, count).map(
      shuffleQuestionOptions,
    );
  }
  if (slug === "geo-atlas-sprint") {
    return drawNonRepeatingDeck("geo-atlas-sprint", GEO_ATLAS_BANK, count).map(
      shuffleQuestionOptions,
    );
  }
  if (slug === "code-breaker") {
    const logicItems = drawNonRepeatingDeck("code-breaker", CODE_BREAKER_BANK, 4).map(
      shuffleQuestionOptions,
    );
    const procItems = [
      makeCodeBreakerProcedural(),
      makeCodeBreakerProcedural(),
      makeCodeBreakerProcedural(),
      makeCodeBreakerProcedural(),
    ];
    return fisherYates([...logicItems, ...procItems]);
  }
  return drawNonRepeatingDeck(`quiz-${slug}`, fallback, count).map(
    shuffleQuestionOptions,
  );
}
