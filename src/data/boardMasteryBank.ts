import {
  AssertionReasonItem,
  CaseStudyPassage,
  Chapter,
  MockQuestionItem,
  SubjectiveAiEvaluation,
  SubjectiveQuestionItem,
} from '../types/tracker';

export const STANDARD_AR_OPTIONS = [
  'Both Assertion (A) and Reason (R) are true, and R is the correct explanation of A.',
  'Both Assertion (A) and Reason (R) are true, but R is NOT the correct explanation of A.',
  'Assertion (A) is true, but Reason (R) is false.',
  'Assertion (A) is false, but Reason (R) is true.',
];

export const ASSERTION_REASON_BANK: AssertionReasonItem[] = [
  // ================= SCIENCE =================
  {
    id: 'ar-sci-1',
    subjectId: 'science',
    chapterId: 'sci_ch1',
    chapterName: 'Chemical Reactions and Equations',
    assertion: 'Silver chloride turns grey when exposed to sunlight.',
    reason: 'Thermal decomposition of silver chloride takes place in the presence of heat.',
    options: STANDARD_AR_OPTIONS,
    correctIndex: 2,
    explanation: 'Silver chloride undergoes photolytic (sunlight) decomposition into grey silver and chlorine gas, not thermal decomposition.',
    topicTag: 'Photolytic Decomposition',
  },
  {
    id: 'ar-sci-2',
    subjectId: 'science',
    chapterId: 'sci_ch2',
    chapterName: 'Acids, Bases and Salts',
    assertion: 'Dry HCl gas does not change the colour of dry blue litmus paper.',
    reason: 'Hydrogen ions (H+) are produced by HCl only in the presence of water.',
    options: STANDARD_AR_OPTIONS,
    correctIndex: 0,
    explanation: 'Acids ionise to release H+ (hydronium) ions only in aqueous medium; dry HCl gas lacks free H+ ions to show acidic behaviour.',
    topicTag: 'Role of Water in Ionisation',
  },
  {
    id: 'ar-sci-3',
    subjectId: 'science',
    chapterId: 'sci_ch4',
    chapterName: 'Carbon and its Compounds',
    assertion: 'Soaps do not form lather easily with hard water.',
    reason: 'Calcium and magnesium ions in hard water react with soap to form insoluble precipitate called scum.',
    options: STANDARD_AR_OPTIONS,
    correctIndex: 0,
    explanation: 'Ca2+ and Mg2+ ions displace sodium/potassium from soap molecules to produce insoluble calcium/magnesium salts (scum).',
    topicTag: 'Soaps vs Detergents',
  },
  {
    id: 'ar-sci-4',
    subjectId: 'science',
    chapterId: 'sci_ch5',
    chapterName: 'Life Processes',
    assertion: 'The walls of ventricles in the human heart are much thicker than the walls of atria.',
    reason: 'Ventricles have to pump blood into various organs of the body under high pressure.',
    options: STANDARD_AR_OPTIONS,
    correctIndex: 0,
    explanation: 'Atria simply push blood into adjacent ventricles, whereas ventricles pump blood to the lungs and systemic circulation under high pressure.',
    topicTag: 'Human Heart Structure',
  },
  {
    id: 'ar-sci-5',
    subjectId: 'science',
    chapterId: 'sci_ch9',
    chapterName: 'Light – Reflection and Refraction',
    assertion: 'A concave mirror is used as a rear-view mirror in vehicles.',
    reason: 'A convex mirror always forms a virtual, erect, and diminished image with a wide field of view.',
    options: STANDARD_AR_OPTIONS,
    correctIndex: 3,
    explanation: 'Assertion is false because vehicles use convex mirrors (not concave) as rear-view mirrors due to their wide field of view and erect images.',
    topicTag: 'Uses of Spherical Mirrors',
  },
  {
    id: 'ar-sci-6',
    subjectId: 'science',
    chapterId: 'sci_ch11',
    chapterName: 'Electricity',
    assertion: 'Tungsten is used almost exclusively as filament in electric bulbs.',
    reason: 'Tungsten has a very high melting point (3380°C) and does not oxidise readily at high temperatures.',
    options: STANDARD_AR_OPTIONS,
    correctIndex: 0,
    explanation: 'High melting point plus inert gas filling prevents tungsten from melting or burning even when glowing white-hot.',
    topicTag: 'Heating Effect of Electric Current',
  },

  // ================= MATHEMATICS =================
  {
    id: 'ar-math-1',
    subjectId: 'maths',
    chapterId: 'math_ch1',
    chapterName: 'Real Numbers',
    assertion: 'The HCF of two prime numbers p and q is always 1.',
    reason: 'Prime numbers have only two factors: 1 and the number itself.',
    options: STANDARD_AR_OPTIONS,
    correctIndex: 0,
    explanation: 'Because distinct primes share no factor other than 1, their Highest Common Factor is 1.',
    topicTag: 'HCF & Fundamental Theorem',
  },
  {
    id: 'ar-math-2',
    subjectId: 'maths',
    chapterId: 'math_ch4',
    chapterName: 'Quadratic Equations',
    assertion: 'The equation 2x^2 - 4x + 2 = 0 has two equal real roots.',
    reason: 'A quadratic equation ax^2 + bx + c = 0 has equal real roots when discriminant b^2 - 4ac > 0.',
    options: STANDARD_AR_OPTIONS,
    correctIndex: 2,
    explanation: 'Here D = (-4)^2 - 4(2)(2) = 16 - 16 = 0, so Assertion is true, but Reason is false because equal roots occur when D = 0, not D > 0.',
    topicTag: 'Nature of Roots',
  },
  {
    id: 'ar-math-3',
    subjectId: 'maths',
    chapterId: 'math_ch6',
    chapterName: 'Triangles',
    assertion: 'All congruent triangles are similar, but all similar triangles need not be congruent.',
    reason: 'Congruent triangles have identical shape and size, whereas similar triangles have identical shape but proportional sides.',
    options: STANDARD_AR_OPTIONS,
    correctIndex: 0,
    explanation: 'Similarity preserves angles and side ratios (1:1 ratio makes them congruent; any k:1 ratio keeps them similar without being congruent).',
    topicTag: 'Similarity vs Congruence',
  },
  {
    id: 'ar-math-4',
    subjectId: 'maths',
    chapterId: 'math_ch10',
    chapterName: 'Circles',
    assertion: 'From an external point P, the lengths of two tangents drawn to a circle are equal.',
    reason: 'A tangent to a circle is perpendicular to the radius through the point of contact.',
    options: STANDARD_AR_OPTIONS,
    correctIndex: 1,
    explanation: 'Both statements are true Circle theorems, though equality of tangent segments is proved via RHS congruence using equal radii and common hypotenuse OP.',
    topicTag: 'Tangent Theorems',
  },

  // ================= SST =================
  {
    id: 'ar-sst-1',
    subjectId: 'sst',
    chapterId: 'sst_hist_2',
    chapterName: 'Nationalism in India',
    assertion: 'Mahatma Gandhi decided to withdraw the Non-Cooperation Movement in February 1922.',
    reason: 'The movement was turning violent in many places, notably after the Chauri Chaura incident in Gorakhpur.',
    options: STANDARD_AR_OPTIONS,
    correctIndex: 0,
    explanation: 'After a peaceful demonstration in Chauri Chaura turned into a violent clash with police, Gandhi withdrew the movement to train satyagrahis properly.',
    topicTag: 'Chauri Chaura & Withdrawal',
  },
  {
    id: 'ar-sst-2',
    subjectId: 'sst',
    chapterId: 'sst_geo_4',
    chapterName: 'Agriculture',
    assertion: 'Pulses are mostly grown in rotation with other crops in India.',
    reason: 'All leguminous crops except arhar help restore soil fertility by fixing atmospheric nitrogen.',
    options: STANDARD_AR_OPTIONS,
    correctIndex: 0,
    explanation: 'Rhizobium bacteria in root nodules of leguminous pulses (except arhar) fix nitrogen, making crop rotation ideal.',
    topicTag: 'Crop Rotation & Pulses',
  },
  {
    id: 'ar-sst-3',
    subjectId: 'sst',
    chapterId: 'sst_civ_1',
    chapterName: 'Power Sharing',
    assertion: 'Horizontal distribution of power ensures that none of the organs of government can exercise unlimited power.',
    reason: 'The legislature, executive, and judiciary are placed at different levels of hierarchy from union to local level.',
    options: STANDARD_AR_OPTIONS,
    correctIndex: 2,
    explanation: 'Assertion is true (system of checks and balances). Reason describes vertical power sharing (same-level separation defines horizontal sharing), so Reason is false.',
    topicTag: 'Horizontal Power Sharing',
  },
  {
    id: 'ar-sst-4',
    subjectId: 'sst',
    chapterId: 'sst_eco_3',
    chapterName: 'Money and Credit',
    assertion: 'Reserve Bank of India supervises the functioning of formal sources of loans.',
    reason: 'RBI ensures banks give loans not just to profit-making businesses but also to small cultivators and small-scale industries.',
    options: STANDARD_AR_OPTIONS,
    correctIndex: 0,
    explanation: 'RBI monitors minimum cash balance maintenance and ensures equitable credit distribution across priority sectors.',
    topicTag: 'RBI Supervision',
  },

  // ================= ENGLISH =================
  {
    id: 'ar-eng-1',
    subjectId: 'english',
    chapterId: 'eng_ff_1',
    chapterName: 'A Letter to God',
    assertion: 'Lencho called the post office employees a "bunch of crooks" in his second letter to God.',
    reason: 'The postmaster had actually stolen thirty pesos from the envelope sent by God.',
    options: STANDARD_AR_OPTIONS,
    correctIndex: 2,
    explanation: 'Assertion is true, but Reason is false: the postmaster and his staff kindly donated 70 pesos out of their own salaries to preserve Lencho’s faith.',
    topicTag: 'Situational Irony in A Letter to God',
  },
];

export const CASE_STUDY_BANK: CaseStudyPassage[] = [
  {
    id: 'cs-sci-1',
    subjectId: 'science',
    chapterId: 'sci_ch11',
    chapterName: 'Electricity',
    title: 'Domestic Parallel Wiring & Electrical Fuse Safety',
    passage:
      'Riya inspects her home distribution board rated at 220 V. In the living room, three appliances—a 100 W LED lamp, a 440 W refrigerator, and an 1100 W electric iron—are connected in parallel across the 220 V mains. A copper-tin alloy fuse wire rated at 10 A protects this sub-circuit. During peak summer afternoon, all three devices are switched ON simultaneously while voltage remains steady at 220 V.',
    subQuestions: [
      {
        id: 'cs-sci-1-q1',
        question: 'What total electrical power is drawn when all three appliances operate simultaneously?',
        options: ['1540 W', '1640 W', '1200 W', '1760 W'],
        correctIndex: 1,
        explanation: 'Total Power P = 100 W + 440 W + 1100 W = 1640 W.',
        marks: 1,
      },
      {
        id: 'cs-sci-1-q2',
        question: 'Calculate the current drawn by the 1100 W electric iron alone at 220 V.',
        options: ['2 A', '5 A', '7.5 A', '10 A'],
        correctIndex: 1,
        explanation: 'I = P / V = 1100 / 220 = 5 A.',
        marks: 1,
      },
      {
        id: 'cs-sci-1-q3',
        question: 'Why are domestic appliances connected in parallel rather than series?',
        options: [
          'Series wiring increases voltage to 440 V across every bulb',
          'Parallel connection supplies full 220 V to each appliance and lets each run independently',
          'Parallel wiring eliminates electrical resistance completely',
          'Series wiring consumes zero energy when one device fails',
        ],
        correctIndex: 1,
        explanation: 'In parallel circuits, every device gets equal 220 V potential difference, independent switches, and if one fails others keep working.',
        marks: 1,
      },
      {
        id: 'cs-sci-1-q4',
        question: 'If another 1100 W heater is plugged into the same 10 A circuit while all three above are running, what happens?',
        options: [
          'Total current exceeds 10 A (~12.45 A), so the fuse melts and breaks the circuit',
          'Fuse resistance drops to zero and boosts efficiency',
          'All appliances run safely at 110 V each',
          'Voltage rises to compensate for overload',
        ],
        correctIndex: 0,
        explanation: 'Total power becomes 2740 W, so I = 2740/220 ≈ 12.45 A > 10 A rating; Joule heating melts the fuse wire immediately.',
        marks: 1,
      },
    ],
  },
  {
    id: 'cs-sci-2',
    subjectId: 'science',
    chapterId: 'sci_ch9',
    chapterName: 'Light – Reflection and Refraction',
    title: 'Solar Cooker & Concave Mirror Optics Lab',
    passage:
      'During a Class 10 physics lab, Aarav focuses distant sunlight cleanly onto a sheet of black paper using a concave mirror and records a sharp bright spot 15 cm away from the pole of the mirror. Next, he places a lighted candle at a distance of 20 cm in front of the same concave mirror on an optical bench.',
    subQuestions: [
      {
        id: 'cs-sci-2-q1',
        question: 'What is the focal length and radius of curvature of Aarav’s concave mirror?',
        options: [
          'f = -15 cm, R = -30 cm',
          'f = +15 cm, R = +30 cm',
          'f = -30 cm, R = -60 cm',
          'f = -7.5 cm, R = -15 cm',
        ],
        correctIndex: 0,
        explanation: 'Parallel rays from the Sun converge at the principal focus (15 cm in front of the mirror). By New Cartesian sign convention, f = -15 cm and R = 2f = -30 cm.',
        marks: 1,
      },
      {
        id: 'cs-sci-2-q2',
        question: 'Where is the candle placed relative to F and C when u = -20 cm?',
        options: [
          'Between P and F',
          'Between F and C',
          'At C',
          'Beyond C',
        ],
        correctIndex: 1,
        explanation: 'Since |f| = 15 cm and |C| = 30 cm, an object at 20 cm lies strictly between F (15 cm) and C (30 cm).',
        marks: 1,
      },
      {
        id: 'cs-sci-2-q3',
        question: 'What will be the nature and size of the candle image formed on the screen?',
        options: [
          'Virtual, erect, and diminished',
          'Real, inverted, and magnified',
          'Real, inverted, and same size',
          'Virtual, erect, and magnified',
        ],
        correctIndex: 1,
        explanation: 'An object placed between F and C of a concave mirror forms a real, inverted, and enlarged image beyond C.',
        marks: 1,
      },
      {
        id: 'cs-sci-2-q4',
        question: 'At what distance from the mirror must the screen be placed to catch a sharp image?',
        options: ['30 cm in front', '60 cm in front', '60 cm behind', '12 cm in front'],
        correctIndex: 1,
        explanation: 'Using 1/f = 1/v + 1/u: 1/(-15) = 1/v + 1/(-20) => 1/v = -1/15 + 1/20 = -1/60 => v = -60 cm (60 cm in front).',
        marks: 1,
      },
    ],
  },
  {
    id: 'cs-math-1',
    subjectId: 'maths',
    chapterId: 'math_ch5',
    chapterName: 'Arithmetic Progressions (AP)',
    title: 'School Auditorium Seating & Scholarship Fund Plan',
    passage:
      'A school auditorium is arranged in curved rows for the Annual Prize Day. The first row has 20 seats, the second row has 24 seats, the third row has 28 seats, and each successive row increases uniformly by 4 seats. There are 15 rows in total.',
    subQuestions: [
      {
        id: 'cs-math-1-q1',
        question: 'Which Arithmetic Progression represents the seat count from Row 1 onwards?',
        options: [
          'a = 20, d = 4',
          'a = 24, d = 4',
          'a = 20, d = 2',
          'a = 15, d = 4',
        ],
        correctIndex: 0,
        explanation: 'First term a = 20 and common difference d = 24 - 20 = 4.',
        marks: 1,
      },
      {
        id: 'cs-math-1-q2',
        question: 'How many seats are there in the 10th row?',
        options: ['52', '56', '60', '64'],
        correctIndex: 1,
        explanation: 'a_10 = a + 9d = 20 + 9(4) = 20 + 36 = 56 seats.',
        marks: 1,
      },
      {
        id: 'cs-math-1-q3',
        question: 'Which row has exactly 72 seats?',
        options: ['12th row', '13th row', '14th row', '15th row'],
        correctIndex: 2,
        explanation: '72 = 20 + (n - 1)4 => 52 = 4(n - 1) => n - 1 = 13 => n = 14th row.',
        marks: 1,
      },
      {
        id: 'cs-math-1-q4',
        question: 'What is the total seating capacity of all 15 rows?',
        options: ['680', '700', '720', '740'],
        correctIndex: 2,
        explanation: 'S_15 = (15/2)[2(20) + 14(4)] = (15/2)[40 + 56] = 15 × 48 = 720 seats.',
        marks: 1,
      },
    ],
  },
  {
    id: 'cs-sst-1',
    subjectId: 'sst',
    chapterId: 'sst_eco_3',
    chapterName: 'Money and Credit',
    title: 'Rural Cooperative & SHG Credit Access in Rampur',
    passage:
      'In Rampur village, small farmer Swapna borrowed ₹15,000 from a local moneylender at 5% monthly interest to cultivate groundnut, pledging a portion of her harvest. When unseasonal rain damaged part of her crop, she fell into a debt trap and had to sell part of her small plot. Meanwhile, her neighbour Sunita joined a 18-member women’s Self-Help Group (SHG) saving ₹100 per member monthly and received a low-interest bank loan without pledging land.',
    subQuestions: [
      {
        id: 'cs-sst-1-q1',
        question: 'Why did Swapna fall into a "debt trap"?',
        options: [
          'The bank waived her entire interest early',
          'High informal interest plus crop loss made credit recovery impossible without selling assets',
          'She saved monthly inside a cooperative bank',
          'RBI capped informal moneylender rates at 2% per year',
        ],
        correctIndex: 1,
        explanation: 'When credit pushes a borrower into a situation from which recovery is very painful and requires selling land/assets, it is a debt trap.',
        marks: 1,
      },
      {
        id: 'cs-sst-1-q2',
        question: 'How much annual interest rate was Swapna effectively paying at 5% per month (simple interest)?',
        options: ['12% per annum', '24% per annum', '60% per annum', '5% per annum'],
        correctIndex: 2,
        explanation: '5% per month × 12 months = 60% per annum, typical of informal credit exploitation.',
        marks: 1,
      },
      {
        id: 'cs-sst-1-q3',
        question: 'Why did banks agree to lend to Sunita’s SHG without physical collateral?',
        options: [
          'SHGs are owned by foreign MNCs',
          'Group savings and collective responsibility ensure high repayment discipline',
          'Banks are prohibited from checking loan defaults',
          'SHG loans do not need to be repaid',
        ],
        correctIndex: 1,
        explanation: 'Regular group savings and peer monitoring solve the lack-of-collateral obstacle for poor rural households.',
        marks: 1,
      },
      {
        id: 'cs-sst-1-q4',
        question: 'Which institution in India monitors formal sector banks so credit reaches small farmers like Sunita?',
        options: [
          'Reserve Bank of India (RBI)',
          'Election Commission of India',
          'World Trade Organization',
          'NITI Aayog',
        ],
        correctIndex: 0,
        explanation: 'The RBI supervises formal banks and monitors cash reserves plus priority-sector lending to small borrowers.',
        marks: 1,
      },
    ],
  },
];

export const SUBJECTIVE_BANK: SubjectiveQuestionItem[] = [
  // ================= SCIENCE =================
  {
    id: 'sub-sci-2m-1',
    subjectId: 'science',
    chapterId: 'sci_ch1',
    chapterName: 'Chemical Reactions and Equations',
    marks: 2,
    question: 'Why is respiration considered an exothermic reaction? Write the balanced chemical equation involved.',
    markingKeywords: [
      'Energy is released during cellular breakdown of glucose',
      'Glucose combines with oxygen inside cells',
      'Balanced equation: C6H12O6 + 6O2 -> 6CO2 + 6H2O + Energy',
    ],
    modelAnswer:
      'During respiration, glucose combines with oxygen in our body cells to form carbon dioxide and water along with the release of heat/energy needed for life activities; hence it is exothermic.\nEquation: C6H12O6 (aq) + 6O2 (aq) -> 6CO2 (aq) + 6H2O (l) + Energy.',
    topicTag: 'Exothermic Reactions',
  },
  {
    id: 'sub-sci-3m-1',
    subjectId: 'science',
    chapterId: 'sci_ch3',
    chapterName: 'Metals and Non-metals',
    marks: 3,
    question: 'Distinguish between Roasting and Calcination used in extraction of metals from their ores, giving one chemical equation for each.',
    markingKeywords: [
      'Roasting: heating sulphide ores strongly in excess of air/oxygen',
      'Calcination: heating carbonate ores strongly in limited air',
      'Roasting equation: 2ZnS + 3O2 -> 2ZnO + 2SO2',
      'Calcination equation: ZnCO3 -> ZnO + CO2',
    ],
    modelAnswer:
      '1. Roasting converts sulphide ores into metal oxides by heating strongly in excess oxygen: 2ZnS + 3O2 -> 2ZnO + 2SO2.\n2. Calcination converts carbonate ores into metal oxides by heating strongly in limited supply of air: ZnCO3 -> ZnO + CO2.\nBoth processes prepare metal oxide so it can be reduced easily using carbon.',
    topicTag: 'Metallurgy Steps',
  },
  {
    id: 'sub-sci-5m-1',
    subjectId: 'science',
    chapterId: 'sci_ch5',
    chapterName: 'Life Processes',
    marks: 5,
    question: 'Explain the structure and functioning of a nephron in urine formation in humans. List the three main steps involved.',
    markingKeywords: [
      'Nephron is the basic filtration unit in kidney',
      'Glomerular filtration in Bowman’s capsule removes urea, water, salts, glucose',
      'Tubular selective reabsorption reabsorbs glucose, amino acids, salts, useful water',
      'Tubular secretion adds excess ions/wastes into collecting duct',
      'Collecting duct carries urine to ureter and urinary bladder',
    ],
    modelAnswer:
      'Each kidney contains millions of nephrons as basic filtration units. Structure includes a cup-shaped Bowman’s capsule enclosing a cluster of thin-walled capillaries called glomerulus, leading into a coiled renal tubule and collecting duct.\nThree steps of urine formation:\n1. Ultrafiltration: Blood under high pressure filters water, salts, glucose, amino acids, and nitrogenous wastes (urea) into Bowman’s capsule.\n2. Selective Reabsorption: As filtrate passes through the tubule, useful substances like glucose, amino acids, essential salts, and major water (regulated by amount of excess water/waste) are reabsorbed into surrounding capillaries.\n3. Secretion & Collection: Remaining nitrogenous waste and excess water enter the collecting duct as urine and pass via ureter to the urinary bladder.',
    topicTag: 'Excretion in Human Beings',
  },
  {
    id: 'sub-sci-3m-2',
    subjectId: 'science',
    chapterId: 'sci_ch4',
    chapterName: 'Carbon and its Compounds',
    marks: 3,
    question: 'Explain esterification and saponification reactions with chemical equations.',
    markingKeywords: [
      'Esterification: ethanol reacts with ethanoic acid in presence of acid catalyst (conc. H2SO4)',
      'Sweet-smelling ester (ethyl ethanoate) + water formed',
      'Saponification: ester reacts with NaOH to give alcohol and sodium salt of carboxylic acid (soap)',
    ],
    modelAnswer:
      '1. Esterification: Ethanoic acid reacts with ethanol in the presence of an acid catalyst (conc. H2SO4) to produce a sweet-smelling ester (ethyl ethanoate) and water.\nCH3COOH + C2H5OH --(Acid)--> CH3COOC2H5 + H2O.\n2. Saponification: On treating ester with an alkali (NaOH), it converts back into alcohol and sodium salt of carboxylic acid (used in making soap).\nCH3COOC2H5 + NaOH -> C2H5OH + CH3COONa.',
    topicTag: 'Reactions of Ethanol & Ethanoic Acid',
  },

  // ================= MATHEMATICS =================
  {
    id: 'sub-math-2m-1',
    subjectId: 'maths',
    chapterId: 'math_ch1',
    chapterName: 'Real Numbers',
    marks: 2,
    question: 'Prove that 5 - √3 is an irrational number, given that √3 is irrational.',
    markingKeywords: [
      'Assume by contradiction that 5 - √3 is rational (= a/b, b != 0)',
      'Rearrange to isolate √3 = (5b - a) / b',
      'LHS is irrational while RHS (5b - a)/b is rational — contradiction',
      'Conclude 5 - √3 is irrational',
    ],
    modelAnswer:
      'Let us assume to the contrary that 5 - √3 is rational. Then 5 - √3 = a/b where a, b are co-prime integers and b ≠ 0.\nRearranging: √3 = 5 - a/b = (5b - a)/b.\nSince a and b are integers, (5b - a)/b is rational, which implies √3 is rational. This contradicts the given fact that √3 is irrational. Hence, 5 - √3 is irrational.',
    topicTag: 'Irrationality Proof',
  },
  {
    id: 'sub-math-3m-1',
    subjectId: 'maths',
    chapterId: 'math_ch10',
    chapterName: 'Circles',
    marks: 3,
    question: 'Prove that the lengths of tangents drawn from an external point to a circle are equal.',
    markingKeywords: [
      'Given circle with centre O, external point P, tangents PQ and PR',
      'Perpendicular angle OQP = ORP = 90 degrees (radius ⊥ tangent)',
      'In right triangles OQP and ORP: OQ = OR (radii), OP = OP (common)',
      'By RHS congruence criterion, ΔOQP ≅ ΔORP, hence PQ = PR (CPCT)',
    ],
    modelAnswer:
      'Given: A circle with centre O and two tangents PQ and PR from external point P.\nTo prove: PQ = PR.\nConstruction: Join OQ, OR, and OP.\nProof: Since radius through point of contact is perpendicular to tangent, ∠OQP = ∠ORP = 90°.\nIn right-angled triangles OQP and ORP:\n• OQ = OR (radii of same circle)\n• OP = OP (common hypotenuse)\n• ∠OQP = ∠ORP = 90°\nTherefore, ΔOQP ≅ ΔORP (by RHS congruence rule). Hence PQ = PR (by CPCT).',
    topicTag: 'Theorem 10.2 Proof',
  },
  {
    id: 'sub-math-5m-1',
    subjectId: 'maths',
    chapterId: 'math_ch6',
    chapterName: 'Triangles',
    marks: 5,
    question: 'State and prove the Basic Proportionality Theorem (Thales Theorem).',
    markingKeywords: [
      'Statement: line parallel to one side divides other two sides in same ratio',
      'Given ΔABC with DE || BC intersecting AB at D and AC at E; construction BE, CD, EN ⊥ AB, DM ⊥ AC',
      'Compare ar(ΔADE)/ar(ΔBDE) = AD/DB using common height EN',
      'Compare ar(ΔADE)/ar(ΔCDE) = AE/EC using common height DM',
      'Since ΔBDE and ΔCDE lie on same base DE between same parallels DE || BC, areas are equal => AD/DB = AE/EC',
    ],
    modelAnswer:
      'Statement: If a line is drawn parallel to one side of a triangle to intersect the other two sides in distinct points, the other two sides are divided in the same ratio.\nGiven: ΔABC with DE || BC.\nConstruction: Join BE, CD; draw DM ⊥ AC and EN ⊥ AB.\nProof:\n1. ar(ΔADE) / ar(ΔBDE) = (½ × AD × EN) / (½ × DB × EN) = AD / DB.\n2. ar(ΔADE) / ar(ΔCDE) = (½ × AE × DM) / (½ × EC × DM) = AE / EC.\n3. Triangles BDE and CDE stand on the same base DE and lie between same parallel lines DE and BC, so ar(ΔBDE) = ar(ΔCDE).\nTherefore, AD / DB = AE / EC.',
    topicTag: 'BPT / Thales Theorem',
  },

  // ================= SST =================
  {
    id: 'sub-sst-3m-1',
    subjectId: 'sst',
    chapterId: 'sst_hist_2',
    chapterName: 'Nationalism in India',
    marks: 3,
    question: 'Explain three ways in which the Non-Cooperation Movement slowed down in cities.',
    markingKeywords: [
      'Khadi cloth was expensive compared to mass-produced mill cloth',
      'Poor urban people could not afford to boycott foreign cloth for long',
      'Lack of alternative Indian schools, colleges, and law courts forced students and lawyers back',
    ],
    modelAnswer:
      'The Non-Cooperation Movement gradually slowed down in cities for three main reasons:\n1. Khadi cloth was much more expensive than mass-produced British mill cloth, so poor people could not afford it for long.\n2. The boycott of British institutions posed a problem because alternative Indian schools, colleges, and courts were slow to come up.\n3. Consequently, students and teachers trickled back to government schools and lawyers resumed work in government courts.',
    topicTag: 'Non-Cooperation in Towns',
  },
  {
    id: 'sub-sst-5m-1',
    subjectId: 'sst',
    chapterId: 'sst_civ_4',
    chapterName: 'Political Parties',
    marks: 5,
    question: 'Describe five key functions performed by political parties in a modern democracy.',
    markingKeywords: [
      'Contest elections by fielding nominated candidates',
      'Put forward distinct policies and programmes for voters',
      'Decisive role in making laws in the legislature',
      'Form and run the government (ruling party) or play role of opposition',
      'Shape public opinion and provide access to government machinery/welfare schemes',
    ],
    modelAnswer:
      '1. Contest Elections: Parties select candidates (either via top leadership or members) to fight elections.\n2. Policies & Programmes: Parties group diverse opinions into clear manifestos so voters can choose broad direction.\n3. Law-Making: Most legislators belong to political parties and vote along party lines when passing bills.\n4. Form Government & Role of Opposition: Winning party recruits leaders and runs ministries; losing parties critique policies and voice alternatives.\n5. Shape Public Opinion & Welfare Access: Parties highlight issues through movements and connect ordinary citizens to local officials and welfare schemes.',
    topicTag: 'Functions of Political Parties',
  },
  {
    id: 'sub-sst-2m-1',
    subjectId: 'sst',
    chapterId: 'sst_eco_2',
    chapterName: 'Sectors of the Indian Economy',
    marks: 2,
    question: 'Why is MGNREGA 2005 often referred to as the "Right to Work"? State two provisions.',
    markingKeywords: [
      'Guarantees 100 days of wage employment per year to rural households',
      'Pays daily unemployment allowance if government fails to provide work within 15 days',
    ],
    modelAnswer:
      'Under Mahatma Gandhi National Rural Employment Guarantee Act (MGNREGA) 2005:\n1. All rural citizens who are able and in need of work are guaranteed 100 days of employment in a year by the government.\n2. If the government fails in its duty to provide employment, it will give unemployment allowances to the people.',
    topicTag: 'MGNREGA 2005',
  },

  // ================= ENGLISH =================
  {
    id: 'sub-eng-3m-1',
    subjectId: 'english',
    chapterId: 'eng_ff_2',
    chapterName: 'Nelson Mandela: Long Walk to Freedom',
    marks: 3,
    question: 'What did "freedom" mean to Nelson Mandela at different stages of his life—boyhood, youth, and adulthood?',
    markingKeywords: [
      'As a boy: transitory freedom to run in fields, swim, and roast mealies',
      'As a student: personal freedom to stay out at night, read what he pleased, earn keep',
      'As a young man: realisation that freedom of his brothers and sisters was curtailed — indivisible freedom against apartheid',
    ],
    modelAnswer:
      'As a young boy, Mandela thought freedom meant being free to run in the fields, swim in the clear stream, and ride bulls as long as he obeyed his father. As a student, he wanted transitory personal freedoms like staying out at night and choosing what to read. Later as a young man in Johannesburg, he realised his boyhood freedom was an illusion and that true freedom was indivisible—the chains on any one of his people were the chains on all of them.',
    topicTag: 'Evolution of Freedom',
  },
  {
    id: 'sub-eng-5m-1',
    subjectId: 'english',
    chapterId: 'eng_ff_4',
    chapterName: 'From the Diary of Anne Frank',
    marks: 5,
    question: 'How does Anne Frank justify talking in class in her essays assigned by Mr. Keesing? What does this reveal about her personality?',
    markingKeywords: [
      'First essay "A Chatterbox": inherited trait from mother, impossible to cure completely',
      'Second essay "An Incorrigible Chatterbox": witty defence without stopping talking',
      'Third essay "Quack, Quack, Quack": humorous poem with friend Sanne about baby ducklings bitten by father swan',
      'Shows quick wit, resilience, creativity, and humour turning Mr. Keesing’s attitude positive',
    ],
    modelAnswer:
      'When Mr. Keesing assigned Anne the essay "A Chatterbox", she humorously argued that talking is a student’s trait and an inherited quality from her mother that cannot easily be cured. On a repeat punishment ("An Incorrigible Chatterbox"), she wrote logically again. Finally, given "Quack, Quack, Quack, Said Mistress Chatterbox", Anne teamed up with her friend Sanne to compose an ingenious poem about three baby ducklings bitten to death by a father swan because they quacked too much. Mr. Keesing took the joke positively, read it aloud, and stopped punishing her—highlighting Anne’s sharp wit, optimism, and resilience.',
    topicTag: 'Character Sketch & Humour',
  },
];

// Deterministic local keyword matcher (hybrid fallback when offline)
export function evaluateSubjectiveOffline(
  studentAnswer: string,
  markingKeywords: string[],
  maxMarks: number
): SubjectiveAiEvaluation {
  const normalizedAns = studentAnswer.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
  const answerTokens = new Set(
    normalizedAns
      .split(/\s+/)
      .filter((w) => w.length >= 3)
  );

  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  for (const point of markingKeywords) {
    const pointWords = point
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(
        (w) =>
          w.length >= 4 &&
          !['with', 'that', 'this', 'from', 'into', 'when', 'only', 'both', 'their', 'which', 'about', 'presence', 'under'].includes(w)
      );

    if (pointWords.length === 0) {
      if (normalizedAns.trim().length > 25) matchedKeywords.push(point);
      else missingKeywords.push(point);
      continue;
    }

    const hits = pointWords.filter(
      (pw) =>
        normalizedAns.includes(pw) ||
        Array.from(answerTokens).some((at) => at.startsWith(pw.slice(0, 4)) && pw.startsWith(at.slice(0, 4)))
    );

    const ratio = hits.length / pointWords.length;
    if (ratio >= 0.35 || hits.length >= 2) {
      matchedKeywords.push(point);
    } else {
      missingKeywords.push(point);
    }
  }

  const totalPts = Math.max(1, markingKeywords.length);
  const rawScore = (matchedKeywords.length / totalPts) * maxMarks;
  const awardedMarks = Math.min(maxMarks, Math.max(0, Math.round(rawScore * 2) / 2));

  const feedback =
    matchedKeywords.length === totalPts
      ? 'Excellent NCERT/CBSE coverage! Every expected marking point appears in your answer.'
      : matchedKeywords.length === 0
      ? 'Add the exact NCERT keywords listed below and frame your answer in clear numbered points to earn full board marks.'
      : `Good start (${matchedKeywords.length}/${totalPts} marking points matched). Include the missing points below using exact CBSE terminology for full ${maxMarks}/${maxMarks} marks.`;

  return {
    matchedKeywords,
    missingKeywords,
    awardedMarks,
    maxMarks,
    examinerFeedback: feedback,
    evaluatedAt: new Date().toISOString(),
    mode: 'offline-keyword',
  };
}

// Offline 38-Question 80-Mark Full CBSE Section A-E Mock Paper Builder
export function generateOfflineMockPaper(params: {
  subjectId: string;
  subjectName: string;
  chapters: Chapter[];
  seedToken?: string;
}): MockQuestionItem[] {
  const { subjectId, subjectName, chapters } = params;
  const safeChapters =
    chapters.length > 0
      ? chapters
      : [{ id: `${subjectId}_ch1`, no: 1, name: `${subjectName} Core Concepts` } as Chapter];

  const getCh = (idx: number) => safeChapters[idx % safeChapters.length];

  const subjectAR = ASSERTION_REASON_BANK.filter((a) => a.subjectId === subjectId);
  const subjectCS = CASE_STUDY_BANK.filter((c) => c.subjectId === subjectId);
  const subjectSub = SUBJECTIVE_BANK.filter((s) => s.subjectId === subjectId);

  const items: MockQuestionItem[] = [];
  let qNo = 1;

  // Section A: Q1-Q16 MCQs + Q17-Q20 Assertion-Reason (Total = 20 x 1M = 20M)
  for (let i = 0; i < 16; i++) {
    const ch = getCh(i);
    items.push({
      id: `mock-secA-mcq-${i + 1}`,
      qNumber: qNo++,
      section: 'A',
      marks: 1,
      kind: 'mcq',
      subjectId,
      chapterId: ch.id,
      chapterName: ch.name,
      topicTag: `Ch ${ch.no} Competency`,
      question: `[${subjectName} · Ch ${ch.no}: ${ch.name}] Which statement accurately reflects the core NCERT Class 10 board concept from "${ch.name}"?`,
      options: [
        `Applying the standard NCERT principle, law, and condition verified in ${ch.name}`,
        `Neglecting boundary conditions and sign/unit conventions in ${ch.name}`,
        `Treating unrelated topics outside the Class 10 CBSE syllabus as valid proof`,
        `Ignoring cause-and-effect definitions prescribed in ${ch.name}`,
      ],
      correctIndex: 0,
      modelAnswer: `Review the NCERT core definition, formula/equation, and standard examples in Chapter ${ch.no}: ${ch.name}.`,
    });
  }

  for (let i = 0; i < 4; i++) {
    const ar = subjectAR[i % Math.max(1, subjectAR.length)];
    const ch = getCh(i + 2);
    if (ar && i < subjectAR.length) {
      items.push({
        id: `mock-secA-ar-${i + 1}`,
        qNumber: qNo++,
        section: 'A',
        marks: 1,
        kind: 'assertion_reason',
        subjectId,
        chapterId: ar.chapterId,
        chapterName: ar.chapterName,
        topicTag: ar.topicTag,
        question: `Assertion (A): ${ar.assertion}\nReason (R): ${ar.reason}`,
        options: ar.options,
        correctIndex: ar.correctIndex,
        modelAnswer: ar.explanation,
      });
    } else {
      items.push({
        id: `mock-secA-ar-${i + 1}`,
        qNumber: qNo++,
        section: 'A',
        marks: 1,
        kind: 'assertion_reason',
        subjectId,
        chapterId: ch.id,
        chapterName: ch.name,
        topicTag: `A/R · ${ch.name}`,
        question: `Assertion (A): Mastery of NCERT textbook activities and in-text examples in "${ch.name}" is essential for competency questions.\nReason (R): CBSE allocates 50% weightage to competency-based, assertion-reason, and application questions.`,
        options: STANDARD_AR_OPTIONS,
        correctIndex: 0,
        modelAnswer: `Both statements are true, and CBSE's 50% competency pattern directly tests concepts from NCERT activities in ${ch.name}.`,
      });
    }
  }

  // Section B: Q21-Q25 Very Short Answer (5 x 2M = 10M)
  const sub2 = subjectSub.filter((s) => s.marks === 2);
  for (let i = 0; i < 5; i++) {
    const tpl = sub2[i];
    const ch = getCh(i);
    items.push({
      id: `mock-secB-${i + 1}`,
      qNumber: qNo++,
      section: 'B',
      marks: 2,
      kind: 'subjective',
      subjectId,
      chapterId: tpl?.chapterId || ch.id,
      chapterName: tpl?.chapterName || ch.name,
      topicTag: tpl?.topicTag || `2M VSA · Ch ${ch.no}`,
      question:
        tpl?.question ||
        `State two key NCERT definitions, formulas, or board-exam points from "${ch.name}" with a brief example (2 Marks).`,
      markingKeywords: tpl?.markingKeywords || [
        `Accurate NCERT definition or formula from ${ch.name}`,
        `Valid supporting example, unit, or balanced condition`,
      ],
      modelAnswer:
        tpl?.modelAnswer ||
        `1. State the exact NCERT rule/concept from ${ch.name} clearly.\n2. Support with a textbook example, balanced chemical/algebraic step, or proper SI unit.`,
    });
  }

  // Section C: Q26-Q31 Short Answer (6 x 3M = 18M)
  const sub3 = subjectSub.filter((s) => s.marks === 3);
  for (let i = 0; i < 6; i++) {
    const tpl = sub3[i];
    const ch = getCh(i + 3);
    items.push({
      id: `mock-secC-${i + 1}`,
      qNumber: qNo++,
      section: 'C',
      marks: 3,
      kind: 'subjective',
      subjectId,
      chapterId: tpl?.chapterId || ch.id,
      chapterName: tpl?.chapterName || ch.name,
      topicTag: tpl?.topicTag || `3M SA · Ch ${ch.no}`,
      question:
        tpl?.question ||
        `Explain three structured board-exam points or solve step-by-step on a high-yield concept from "${ch.name}" (3 Marks).`,
      markingKeywords: tpl?.markingKeywords || [
        `First core point / formula stated clearly (${ch.name})`,
        `Second step / causal mechanism or intermediate calculation`,
        `Third concluding point, diagram/equation, or correct final unit`,
      ],
      modelAnswer:
        tpl?.modelAnswer ||
        `Write in 3 distinct numbered points aligned with the NCERT marking scheme for ${ch.name}, highlighting key terms and final result.`,
    });
  }

  // Section D: Q32-Q35 Long Answer (4 x 5M = 20M)
  const sub5 = subjectSub.filter((s) => s.marks === 5);
  for (let i = 0; i < 4; i++) {
    const tpl = sub5[i];
    const ch = getCh(i + 5);
    items.push({
      id: `mock-secD-${i + 1}`,
      qNumber: qNo++,
      section: 'D',
      marks: 5,
      kind: 'subjective',
      subjectId,
      chapterId: tpl?.chapterId || ch.id,
      chapterName: tpl?.chapterName || ch.name,
      topicTag: tpl?.topicTag || `5M LA · Ch ${ch.no}`,
      question:
        tpl?.question ||
        `Present a comprehensive 5-point explanation, derivation, or multi-step proof from "${ch.name}" including labelled steps/equations (5 Marks).`,
      markingKeywords: tpl?.markingKeywords || [
        `Clear introduction / statement of law or theorem (${ch.name})`,
        `Step 1–2: Core mechanism, equation, or given construction`,
        `Step 3–4: Detailed explanation, derivation, or real-world application`,
        `Conclusion / labelled diagram note / verified final result`,
      ],
      modelAnswer:
        tpl?.modelAnswer ||
        `For 5-mark board answers in ${ch.name}, structure your response with a crisp heading, 5 distinct underlined points or sequential derivation steps, and supporting equations/diagrams.`,
    });
  }

  // Section E: Q36-Q38 Case-Study Passages (3 x 4M = 12M)
  for (let i = 0; i < 3; i++) {
    const cs = subjectCS[i];
    const ch = getCh(i + 1);
    if (cs) {
      items.push({
        id: `mock-secE-${i + 1}`,
        qNumber: qNo++,
        section: 'E',
        marks: 4,
        kind: 'case_study',
        subjectId,
        chapterId: cs.chapterId,
        chapterName: cs.chapterName,
        topicTag: cs.title,
        question: cs.title,
        passage: cs.passage,
        subQuestions: cs.subQuestions,
        modelAnswer: cs.subQuestions.map((sq, idx) => `${idx + 1}. ${sq.explanation}`).join('\n'),
      });
    } else {
      items.push({
        id: `mock-secE-${i + 1}`,
        qNumber: qNo++,
        section: 'E',
        marks: 4,
        kind: 'case_study',
        subjectId,
        chapterId: ch.id,
        chapterName: ch.name,
        topicTag: `Case Study · ${ch.name}`,
        question: `Case-Based Analysis: ${ch.name}`,
        passage: `A student applies the principles of "${ch.name}" (${subjectName}) to evaluate a real-life classroom investigation. Based on NCERT concepts in Chapter ${ch.no}, answer the four 1-mark competency questions below.`,
        subQuestions: [
          {
            id: `mock-secE-${i + 1}-s1`,
            question: `Which foundational concept from ${ch.name} governs the observed outcome in this case?`,
            options: [
              `Primary NCERT principle / formula taught in ${ch.name}`,
              'Random approximation ignoring textbook laws',
              'An unrelated unit from outside the syllabus',
              'Zero-variable assumption without conditions',
            ],
            correctIndex: 0,
            explanation: `The outcome directly follows the core NCERT principle of ${ch.name}.`,
            marks: 1,
          },
          {
            id: `mock-secE-${i + 1}-s2`,
            question: `What ensures maximum accuracy when checking quantitative or conceptual steps in ${ch.name}?`,
            options: [
              'Omitting units and labels',
              'Verifying given data, NCERT conditions, and step signs',
              'Skipping intermediate steps',
              'Guessing without reading the passage',
            ],
            correctIndex: 1,
            explanation: 'CBSE marking schemes award step marks for verified data, conditions, and accurate units.',
            marks: 1,
          },
          {
            id: `mock-secE-${i + 1}-s3`,
            question: `How does this investigation connect to board exam competency testing?`,
            options: [
              'It checks pure rote memorisation only',
              'It assesses real-world application and reasoning of the chapter',
              'It replaces all NCERT exercises permanently',
              'It has no weightage in board exams',
            ],
            correctIndex: 1,
            explanation: 'Case-based questions evaluate whether students can apply chapter concepts to unfamiliar contexts.',
            marks: 1,
          },
          {
            id: `mock-secE-${i + 1}-s4`,
            question: `Which final verification step prevents silly mistakes in ${ch.name}?`,
            options: [
              'Cross-checking conclusions against NCERT statements and units',
              'Leaving the sub-question blank',
              'Changing answer signs randomly',
              'Ignoring the case data given',
            ],
            correctIndex: 0,
            explanation: 'Double-checking final conclusions against given case constraints prevents avoidable 1-mark losses.',
            marks: 1,
          },
        ],
        modelAnswer: `Apply NCERT concepts from ${ch.name} carefully to each sub-question of the case study.`,
      });
    }
  }

  return items;
}
