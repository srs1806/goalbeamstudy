import type { QuizQuestion, QuizSourceLink } from '../types/tracker';
import { DIGRAJ_SST_TEST_BANK } from './digrajTestBank';

interface CuratedQuestion extends QuizQuestion {
  subjectKey: 'science' | 'maths' | 'sst' | 'english' | 'hindi' | 'skill';
  chapterIds: string[];
  chapterKeywords: string[];
}

function normalizeChapterAlias(chId: string): string {
  const clean = (chId || '').trim().toLowerCase();
  if (clean.startsWith('sst_civ_')) {
    return clean.replace('sst_civ_', 'sst_pol_');
  }
  return clean;
}

const CURATED_CLASS_10_BANK: CuratedQuestion[] = [
  // ================= SCIENCE (086) — ALL 13 CHAPTERS =================
  {
    id: 'fb-sci-1a',
    subjectKey: 'science',
    chapterIds: ['sci_ch1'],
    chapterKeywords: ['chemical reaction', 'equation', 'decomposition', 'redox'],
    question: 'When ferrous sulphate crystals (FeSO4·7H2O) are heated strongly in a dry boiling tube, what colour change and smell are observed?',
    options: [
      'Green crystals turn reddish-brown (Fe2O3) with a smell of burning sulphur',
      'Blue crystals turn white with pungent ammonia smell',
      'Green crystals melt into a colourless liquid with sweet smell',
      'White powder turns black with rotten egg smell',
    ],
    correctIndex: 0,
    explanation: 'Thermal decomposition of green FeSO4·7H2O produces reddish-brown ferric oxide (Fe2O3) along with SO2 and SO3 gases that smell like burning sulphur.',
    topicTag: 'Thermal Decomposition',
    difficulty: 'Medium',
  },
  {
    id: 'fb-sci-1b',
    subjectKey: 'science',
    chapterIds: ['sci_ch1'],
    chapterKeywords: ['chemical reaction', 'equation', 'precipitation', 'displacement'],
    question: 'What happens when aqueous barium chloride (BaCl2) is mixed with aqueous sodium sulphate (Na2SO4)?',
    options: [
      'A brisk effervescence of CO2 gas is evolved',
      'A white precipitate of BaSO4 settles down (double displacement)',
      'A yellow precipitate of PbI2 is formed',
      'No reaction takes place',
    ],
    correctIndex: 1,
    explanation: 'BaCl2(aq) + Na2SO4(aq) → BaSO4(s)↓ + 2NaCl(aq). Exchange of ions forms an insoluble white precipitate of barium sulphate.',
    topicTag: 'Double Displacement Reaction',
    difficulty: 'Easy',
  },
  {
    id: 'fb-sci-1c',
    subjectKey: 'science',
    chapterIds: ['sci_ch1'],
    chapterKeywords: ['chemical reaction', 'equation', 'oxidation', 'reduction'],
    question: 'In the reaction MnO2 + 4HCl → MnCl2 + 2H2O + Cl2, which substance is oxidised and which acts as the oxidising agent?',
    options: [
      'MnO2 is oxidised; HCl is the oxidising agent',
      'HCl is oxidised to Cl2; MnO2 acts as the oxidising agent',
      'MnCl2 is oxidised; H2O is reduced',
      'H2O is oxidised; Cl2 is the reducing agent',
    ],
    correctIndex: 1,
    explanation: 'HCl loses hydrogen to form Cl2 (oxidised), while MnO2 loses oxygen to form MnCl2 (reduced) and supplies oxygen/removes H, making MnO2 the oxidising agent.',
    topicTag: 'Redox Reactions',
    difficulty: 'Hard',
  },
  {
    id: 'fb-sci-2a',
    subjectKey: 'science',
    chapterIds: ['sci_ch2'],
    chapterKeywords: ['acid', 'base', 'salt', 'ph', 'plaster'],
    question: 'Which compound is used in hospitals to set fractured bones and has the formula CaSO4·½H2O?',
    options: ['Bleaching Powder', 'Baking Soda', 'Plaster of Paris', 'Washing Soda'],
    correctIndex: 2,
    explanation: 'Plaster of Paris is calcium sulphate hemihydrate (CaSO4·½H2O), which reacts with water to form hard gypsum (CaSO4·2H2O).',
    topicTag: 'Salts & Plaster of Paris',
    difficulty: 'Easy',
  },
  {
    id: 'fb-sci-2b',
    subjectKey: 'science',
    chapterIds: ['sci_ch2'],
    chapterKeywords: ['acid', 'base', 'salt', 'chlor-alkali', 'brine'],
    question: 'During the chlor-alkali process (electrolysis of aqueous NaCl/brine), which gas is liberated at the anode and which at the cathode?',
    options: [
      'H2 at anode, Cl2 at cathode',
      'Cl2 at anode, H2 at cathode',
      'O2 at anode, Cl2 at cathode',
      'Cl2 at anode, O2 at cathode',
    ],
    correctIndex: 1,
    explanation: 'At the positive anode, Cl⁻ ions discharge as Chlorine gas; at the negative cathode, Hydrogen gas is released alongside NaOH solution.',
    topicTag: 'Chlor-Alkali Process',
    difficulty: 'Medium',
  },
  {
    id: 'fb-sci-2c',
    subjectKey: 'science',
    chapterIds: ['sci_ch2'],
    chapterKeywords: ['acid', 'base', 'salt', 'ph', 'tooth'],
    question: 'Tooth decay begins when the pH of the mouth falls below:',
    options: ['7.0', '6.5', '5.5', '8.2'],
    correctIndex: 2,
    explanation: 'Bacteria degrade food sugars into acids; below pH 5.5, tooth enamel (calcium hydroxyapatite) begins to corrode.',
    topicTag: 'pH in Everyday Life',
    difficulty: 'Easy',
  },
  {
    id: 'fb-sci-3a',
    subjectKey: 'science',
    chapterIds: ['sci_ch3'],
    chapterKeywords: ['metal', 'non-metal', 'reactivity', 'kerosene'],
    question: 'Which metal is stored under kerosene oil to prevent vigorous reaction with oxygen and moisture at room temperature?',
    options: ['Magnesium', 'Sodium', 'Zinc', 'Aluminium'],
    correctIndex: 1,
    explanation: 'Sodium and potassium are highly reactive alkali metals that catch fire when exposed to air or water, so they are stored immersed in kerosene.',
    topicTag: 'Reactivity of Metals',
    difficulty: 'Easy',
  },
  {
    id: 'fb-sci-3b',
    subjectKey: 'science',
    chapterIds: ['sci_ch3'],
    chapterKeywords: ['metal', 'non-metal', 'amphoteric', 'oxide'],
    question: 'Which pair contains strictly amphoteric oxides that react with both acids and bases to produce salt and water?',
    options: [
      'Na2O and CaO',
      'Al2O3 and ZnO',
      'SO2 and CO2',
      'MgO and CuO',
    ],
    correctIndex: 1,
    explanation: 'Aluminium oxide (Al2O3) and Zinc oxide (ZnO) show both acidic and basic behaviour, forming salts with both HCl and NaOH.',
    topicTag: 'Amphoteric Oxides',
    difficulty: 'Medium',
  },
  {
    id: 'fb-sci-3c',
    subjectKey: 'science',
    chapterIds: ['sci_ch3'],
    chapterKeywords: ['metal', 'non-metal', 'calcination', 'roasting', 'metallurgy'],
    question: 'Conversion of carbonate ores into metal oxides by heating strongly in limited air is known as:',
    options: ['Roasting', 'Calcination', 'Electrolytic refining', 'Thermit reaction'],
    correctIndex: 1,
    explanation: 'Carbonate ores (e.g., ZnCO3) undergo calcination in limited air, whereas sulphide ores undergo roasting in excess air.',
    topicTag: 'Extraction of Metals',
    difficulty: 'Medium',
  },
  {
    id: 'fb-sci-4a',
    subjectKey: 'science',
    chapterIds: ['sci_ch4'],
    chapterKeywords: ['carbon', 'compound', 'ester', 'ethanol', 'ethanoic'],
    question: 'What is the functional group present in ethanoic acid (CH3COOH), and how many covalent bonds exist in ethane (C2H6)?',
    options: [
      'Aldehyde (-CHO); 6 covalent bonds',
      'Carboxylic acid (-COOH); 7 covalent bonds',
      'Ketone (>C=O); 7 covalent bonds',
      'Alcohol (-OH); 8 covalent bonds',
    ],
    correctIndex: 1,
    explanation: 'Ethanoic acid contains the carboxylic acid (-COOH) functional group. Ethane (C2H6) has 1 C–C bond and 6 C–H bonds, making 7 single covalent bonds in total.',
    topicTag: 'Covalent Bonding & Functional Groups',
    difficulty: 'Medium',
  },
  {
    id: 'fb-sci-4b',
    subjectKey: 'science',
    chapterIds: ['sci_ch4'],
    chapterKeywords: ['carbon', 'compound', 'isomer', 'homologous', 'alkane'],
    question: 'What is the difference in formula and molecular mass between two consecutive members of any homologous series?',
    options: [
      '-CH and 13 u',
      '-CH2 and 14 u',
      '-CH3 and 15 u',
      '-C2H4 and 28 u',
    ],
    correctIndex: 1,
    explanation: 'Each successive member in a homologous series differs by a -CH2 unit, corresponding to a molecular mass difference of 12 + 2(1) = 14 u.',
    topicTag: 'Homologous Series',
    difficulty: 'Easy',
  },
  {
    id: 'fb-sci-4c',
    subjectKey: 'science',
    chapterIds: ['sci_ch4'],
    chapterKeywords: ['carbon', 'compound', 'esterification', 'saponification', 'soap'],
    question: 'Heating ethanol with concentrated H2SO4 at 443 K removes water to produce:',
    options: ['Ethene (C2H4)', 'Ethanoic acid', 'Methane', 'Propanol'],
    correctIndex: 0,
    explanation: 'Concentrated sulphuric acid acts as a dehydrating agent, converting CH3CH2OH into unsaturated ethene (CH2=CH2) and water.',
    topicTag: 'Reactions of Ethanol',
    difficulty: 'Medium',
  },
  {
    id: 'fb-sci-5a',
    subjectKey: 'science',
    chapterIds: ['sci_ch5'],
    chapterKeywords: ['life process', 'nutrition', 'respiration', 'heart', 'kidney', 'nephron'],
    question: 'During cellular respiration in human muscle cells under lack of oxygen, pyruvate is converted into:',
    options: [
      'Ethanol and Carbon dioxide',
      'Lactic acid and Energy',
      'Carbon dioxide and Water only',
      'Glucose and Oxygen',
    ],
    correctIndex: 1,
    explanation: 'In oxygen-deficient skeletal muscles during vigorous exercise, pyruvate (3-carbon) breaks down anaerobically into lactic acid (3-carbon) causing muscle cramps.',
    topicTag: 'Anaerobic Respiration',
    difficulty: 'Medium',
  },
  {
    id: 'fb-sci-5b',
    subjectKey: 'science',
    chapterIds: ['sci_ch5'],
    chapterKeywords: ['life process', 'digestion', 'bile', 'pancreas', 'villi'],
    question: 'Which enzyme present in pancreatic juice digests emulsified fats into fatty acids and glycerol inside the small intestine?',
    options: ['Pepsin', 'Salivary amylase', 'Lipase', 'Trypsin'],
    correctIndex: 2,
    explanation: 'Bile salts first emulsify large fat globules into small ones, after which pancreatic lipase breaks them down into fatty acids and glycerol.',
    topicTag: 'Human Digestive System',
    difficulty: 'Easy',
  },
  {
    id: 'fb-sci-5c',
    subjectKey: 'science',
    chapterIds: ['sci_ch5'],
    chapterKeywords: ['life process', 'transpiration', 'xylem', 'phloem', 'nephron'],
    question: 'In plants, the transport of soluble products of photosynthesis (translocation) via phloem requires:',
    options: [
      'Passive evaporation pull only',
      'Energy in the form of ATP',
      'Root pressure during night only',
      'Guard cell shrinkage',
    ],
    correctIndex: 1,
    explanation: 'Unlike passive xylem water transport, phloem translocation uses ATP energy to create osmotic pressure differences moving sucrose to sink tissues.',
    topicTag: 'Translocation in Plants',
    difficulty: 'Medium',
  },
  {
    id: 'fb-sci-6a',
    subjectKey: 'science',
    chapterIds: ['sci_ch6'],
    chapterKeywords: ['control', 'coordination', 'brain', 'hormone', 'auxin', 'reflex'],
    question: 'Which part of the human brain is responsible for maintaining posture, balance, and precision of voluntary actions?',
    options: ['Medulla oblongata', 'Cerebellum', 'Pons', 'Hypothalamus'],
    correctIndex: 1,
    explanation: 'The cerebellum in the hindbrain coordinates voluntary movements like walking in a straight line or riding a bicycle and maintains body posture and equilibrium.',
    topicTag: 'Human Brain Structure',
    difficulty: 'Easy',
  },
  {
    id: 'fb-sci-6b',
    subjectKey: 'science',
    chapterIds: ['sci_ch6'],
    chapterKeywords: ['control', 'coordination', 'plant hormone', 'auxin', 'gibberellin', 'abscisic'],
    question: 'Which plant hormone is primarily responsible for inhibiting growth and causing wilting of leaves during stress?',
    options: ['Auxin', 'Gibberellin', 'Cytokinin', 'Abscisic acid'],
    correctIndex: 3,
    explanation: 'Abscisic acid (ABA) acts as a growth inhibitor in plants, promoting dormancy and closing stomata to trigger leaf wilting.',
    topicTag: 'Plant Hormones',
    difficulty: 'Easy',
  },
  {
    id: 'fb-sci-6c',
    subjectKey: 'science',
    chapterIds: ['sci_ch6'],
    chapterKeywords: ['control', 'coordination', 'synapse', 'neuron', 'reflex'],
    question: 'At the neuromuscular or neuronal synapse, how does an electrical impulse cross the microscopic gap to the next neuron?',
    options: [
      'Direct jumping of sparks across myelin',
      'Electrical impulse triggers release of chemical neurotransmitters across the gap',
      'Axon fuses directly with the next dendrite',
      'Blood plasma carries the charge across the gap',
    ],
    correctIndex: 1,
    explanation: 'At the nerve ending, the electrical signal releases chemical messengers (neurotransmitters) that cross the synapse and initiate an impulse in the next dendrite.',
    topicTag: 'Synapse & Impulse Transmission',
    difficulty: 'Medium',
  },
  {
    id: 'fb-sci-7a',
    subjectKey: 'science',
    chapterIds: ['sci_ch7'],
    chapterKeywords: ['reproduce', 'reproduction', 'fission', 'plasmodium'],
    question: 'Which organism reproduces by multiple fission inside a protective cyst during unfavourable conditions?',
    options: ['Amoeba', 'Leishmania', 'Plasmodium', 'Spirogyra'],
    correctIndex: 2,
    explanation: 'Plasmodium (the malarial parasite) divides into many daughter cells simultaneously by multiple fission.',
    topicTag: 'Asexual Reproduction',
    difficulty: 'Easy',
  },
  {
    id: 'fb-sci-7b',
    subjectKey: 'science',
    chapterIds: ['sci_ch7'],
    chapterKeywords: ['reproduce', 'reproduction', 'flower', 'pollination', 'placenta'],
    question: 'After fertilisation in flowering plants, which part of the flower develops into the seed and which into the fruit?',
    options: [
      'Ovary turns into seed; ovule turns into fruit',
      'Ovule turns into seed; ovary grows and ripens into fruit',
      'Petal turns into seed; sepal turns into fruit',
      'Anther turns into seed; stigma turns into fruit',
    ],
    correctIndex: 1,
    explanation: 'Following double fertilisation, the ovule develops a tough coat and becomes the seed while the ovary swells into the fruit.',
    topicTag: 'Sexual Reproduction in Plants',
    difficulty: 'Easy',
  },
  {
    id: 'fb-sci-7c',
    subjectKey: 'science',
    chapterIds: ['sci_ch7'],
    chapterKeywords: ['reproduce', 'reproduction', 'placenta', 'contraception', 'iucd'],
    question: 'What is the main function of the placenta embedded in the uterine wall during human pregnancy?',
    options: [
      'To produce testosterone in the foetus',
      'To transfer glucose and oxygen from mother’s blood to embryo and remove waste',
      'To trigger menstruation every 28 days',
      'To convert ovules into zygotes',
    ],
    correctIndex: 1,
    explanation: 'The disc-like placenta contains villi providing a large surface area for nutrient/oxygen supply and metabolic waste removal.',
    topicTag: 'Human Reproduction & Placenta',
    difficulty: 'Medium',
  },
  {
    id: 'fb-sci-8a',
    subjectKey: 'science',
    chapterIds: ['sci_ch8'],
    chapterKeywords: ['heredity', 'mendel', 'trait', 'gene', 'chromosome', 'sex'],
    question: 'In a Mendelian dihybrid cross (RRYY × rryy), what is the expected phenotypic ratio in the F2 generation?',
    options: ['3 : 1', '1 : 2 : 1', '9 : 3 : 3 : 1', '9 : 7'],
    correctIndex: 2,
    explanation: 'Mendel’s dihybrid cross demonstrates independent assortment of two traits, yielding a 9 : 3 : 3 : 1 phenotypic ratio in the F2 generation.',
    topicTag: 'Mendelian Genetics',
    difficulty: 'Easy',
  },
  {
    id: 'fb-sci-8b',
    subjectKey: 'science',
    chapterIds: ['sci_ch8'],
    chapterKeywords: ['heredity', 'sex determination', 'chromosome', 'xy'],
    question: 'In human beings, why does the genetic sex of a newborn child depend strictly on the chromosome inherited from the father?',
    options: [
      'Mothers carry two Y chromosomes',
      'Fathers produce X or Y gametes, whereas all ova carry only X chromosome',
      'Fathers contribute mitochondrial DNA only',
      'Embryo temperature determines XY chromosomes',
    ],
    correctIndex: 1,
    explanation: 'Women have XX chromosomes (every ovum gets X). Men have XY chromosomes — inheriting paternal X gives a girl (XX) and paternal Y gives a boy (XY).',
    topicTag: 'Sex Determination',
    difficulty: 'Easy',
  },
  {
    id: 'fb-sci-8c',
    subjectKey: 'science',
    chapterIds: ['sci_ch8'],
    chapterKeywords: ['heredity', 'monohybrid', 'genotype', 'f2'],
    question: 'In Mendel’s monohybrid cross between tall (TT) and dwarf (tt) pea plants, what is the genotypic ratio in the F2 generation?',
    options: ['3 : 1', '1 : 2 : 1 (TT : Tt : tt)', '2 : 1 : 1', '9 : 3 : 3 : 1'],
    correctIndex: 1,
    explanation: 'Selfing F1 hybrids (Tt × Tt) produces 25% TT, 50% Tt, and 25% tt — a 1 : 2 : 1 genotypic ratio.',
    topicTag: 'Monohybrid Cross Ratio',
    difficulty: 'Medium',
  },
  {
    id: 'fb-sci-9a',
    subjectKey: 'science',
    chapterIds: ['sci_ch9'],
    chapterKeywords: ['light', 'reflection', 'refraction', 'mirror', 'lens', 'magnification'],
    question: 'A concave mirror produces a real, inverted image of the exact same size as the object. Where is the object placed?',
    options: [
      'At the principal focus (F)',
      'Between pole (P) and focus (F)',
      'At the centre of curvature (C)',
      'Beyond the centre of curvature (C)',
    ],
    correctIndex: 2,
    explanation: 'When an object is placed at the centre of curvature (C) of a concave mirror, a real, inverted image of magnification m = -1 (same size) forms at C.',
    topicTag: 'Spherical Mirrors',
    difficulty: 'Medium',
  },
  {
    id: 'fb-sci-9b',
    subjectKey: 'science',
    chapterIds: ['sci_ch9'],
    chapterKeywords: ['light', 'power of lens', 'dioptre', 'concave lens'],
    question: 'A student prescribes a lens of power -2.5 D. What is the focal length and nature of this lens?',
    options: [
      '+40 cm, convex lens',
      '-40 cm, concave lens',
      '-25 cm, concave lens',
      '+2.5 m, convex lens',
    ],
    correctIndex: 1,
    explanation: 'Using f = 1/P = 1 / (-2.5) = -0.40 m = -40 cm. Negative focal length indicates a diverging (concave) lens.',
    topicTag: 'Power of a Lens',
    difficulty: 'Medium',
  },
  {
    id: 'fb-sci-9c',
    subjectKey: 'science',
    chapterIds: ['sci_ch9'],
    chapterKeywords: ['light', 'refractive index', 'snell', 'speed of light'],
    question: 'The absolute refractive index of diamond is 2.42. What does this signify?',
    options: [
      'Speed of light in diamond is 2.42 times faster than in air',
      'Ratio of speed of light in vacuum to speed of light in diamond is 2.42',
      'Angle of incidence is 2.42 times angle of refraction',
      'Diamond absorbs 2.42% of incident light',
    ],
    correctIndex: 1,
    explanation: 'Refractive index n = c / v = 2.42 means light slows down in diamond such that its speed is 1/2.42 of its speed in vacuum.',
    topicTag: 'Refractive Index',
    difficulty: 'Easy',
  },
  {
    id: 'fb-sci-10a',
    subjectKey: 'science',
    chapterIds: ['sci_ch10'],
    chapterKeywords: ['human eye', 'colourful', 'myopia', 'hypermetropia', 'prism', 'scattering'],
    question: 'Which defect of vision occurs when a person can see nearby objects clearly but cannot see distant objects distinctly, and how is it corrected?',
    options: [
      'Hypermetropia; corrected using a convex lens',
      'Myopia; corrected using a concave lens',
      'Presbyopia; corrected using a cylindrical lens',
      'Myopia; corrected using a convex lens',
    ],
    correctIndex: 1,
    explanation: 'In myopia (near-sightedness), the image forms in front of the retina. A diverging (concave) lens of suitable power shifts the image back onto the retina.',
    topicTag: 'Defects of Vision',
    difficulty: 'Easy',
  },
  {
    id: 'fb-sci-10b',
    subjectKey: 'science',
    chapterIds: ['sci_ch10'],
    chapterKeywords: ['human eye', 'tyndall', 'dispersion', 'rainbow', 'scattering'],
    question: 'Why does the sky appear dark instead of blue to an astronaut orbiting above Earth’s atmosphere?',
    options: [
      'Sunlight does not contain blue wavelength in space',
      'There is no atmosphere or fine particles to scatter sunlight',
      'Space telescopes absorb all blue light',
      'Earth’s magnetic field bends violet light away',
    ],
    correctIndex: 1,
    explanation: 'Scattering of blue light requires atmospheric gas molecules and dust; without atmosphere in space, no scattering occurs so space looks black.',
    topicTag: 'Scattering of Light',
    difficulty: 'Easy',
  },
  {
    id: 'fb-sci-10c',
    subjectKey: 'science',
    chapterIds: ['sci_ch10'],
    chapterKeywords: ['human eye', 'twinkling', 'atmospheric refraction'],
    question: 'Twinkling of stars is caused by:',
    options: [
      'Dispersion of starlight by water droplets',
      'Continuous atmospheric refraction due to changing air density and refractive index',
      'Internal reflection inside clouds',
      'Periodic nuclear explosions on stars',
    ],
    correctIndex: 1,
    explanation: 'Starlight undergoes continuous refraction through shifting atmospheric layers of varying optical density, causing apparent intensity fluctuations.',
    topicTag: 'Atmospheric Refraction',
    difficulty: 'Easy',
  },
  {
    id: 'fb-sci-11a',
    subjectKey: 'science',
    chapterIds: ['sci_ch11'],
    chapterKeywords: ['electricity', 'ohm', 'resistance', 'circuit', 'power', 'joule'],
    question: 'Two resistors of 4 Ω and 12 Ω are connected in parallel across a 6 V battery. What is the equivalent resistance and total current?',
    options: ['3 Ω and 2 A', '16 Ω and 0.375 A', '3 Ω and 18 A', '6 Ω and 1 A'],
    correctIndex: 0,
    explanation: '1/Rp = 1/4 + 1/12 = 4/12 = 1/3, so Rp = 3 Ω. By Ohm’s law, I = V / Rp = 6 / 3 = 2 A.',
    topicTag: 'Resistors in Parallel',
    difficulty: 'Hard',
  },
  {
    id: 'fb-sci-11b',
    subjectKey: 'science',
    chapterIds: ['sci_ch11'],
    chapterKeywords: ['electricity', 'resistivity', 'wire', 'stretched'],
    question: 'A copper wire of resistance R is doubled on itself (length halved, area doubled). What happens to its resistance and resistivity?',
    options: [
      'Resistance becomes R/4; resistivity remains unchanged',
      'Resistance becomes 4R; resistivity doubles',
      'Resistance becomes R/2; resistivity halves',
      'Both resistance and resistivity become R/4',
    ],
    correctIndex: 0,
    explanation: 'R’ = ρ(l/2)/(2A) = (1/4)(ρl/A) = R/4. Resistivity depends solely on material and temperature, not dimensions.',
    topicTag: 'Resistance & Resistivity',
    difficulty: 'Hard',
  },
  {
    id: 'fb-sci-11c',
    subjectKey: 'science',
    chapterIds: ['sci_ch11'],
    chapterKeywords: ['electricity', 'kwh', 'joule', 'heating', 'power'],
    question: 'One kilowatt-hour (1 kWh) of commercial electrical energy equals how many joules?',
    options: ['3.6 × 10^5 J', '3.6 × 10^6 J', '3.6 × 10^7 J', '1000 J'],
    correctIndex: 1,
    explanation: '1 kWh = 1000 W × 3600 s = 3,600,000 J = 3.6 × 10^6 J.',
    topicTag: 'Electrical Energy & Commercial Unit',
    difficulty: 'Easy',
  },
  {
    id: 'fb-sci-12a',
    subjectKey: 'science',
    chapterIds: ['sci_ch12'],
    chapterKeywords: ['magnetic', 'solenoid', 'fleming', 'fuse', 'domestic'],
    question: 'In a domestic electric circuit, what is the standard insulation colour code on the live, neutral, and earth wires respectively?',
    options: [
      'Red (live), Black (neutral), Green (earth)',
      'Green (live), Red (neutral), Black (earth)',
      'Black (live), Green (neutral), Red (earth)',
      'Blue (live), Red (neutral), Yellow (earth)',
    ],
    correctIndex: 0,
    explanation: 'Standard NCERT convention identifies Red insulation as the live wire, Black as the neutral wire, and Green as the safety earth wire.',
    topicTag: 'Domestic Electric Circuits',
    difficulty: 'Medium',
  },
  {
    id: 'fb-sci-12b',
    subjectKey: 'science',
    chapterIds: ['sci_ch12'],
    chapterKeywords: ['magnetic', 'solenoid', 'field line', 'uniform'],
    question: 'Inside a long current-carrying solenoid, what do the magnetic field lines look like and what does this indicate?',
    options: [
      'Circular loops crowding near the ends, meaning zero centre field',
      'Parallel straight lines, indicating a uniform magnetic field at all points inside',
      'Diverging curves intersecting each other at the midpoint',
      'Zig-zag lines directed perpendicular to the axis',
    ],
    correctIndex: 1,
    explanation: 'Inside a current-carrying solenoid, field lines are parallel straight lines, proving the magnetic field strength is uniform throughout its interior.',
    topicTag: 'Magnetic Field in a Solenoid',
    difficulty: 'Easy',
  },
  {
    id: 'fb-sci-12c',
    subjectKey: 'science',
    chapterIds: ['sci_ch12'],
    chapterKeywords: ['magnetic', 'fleming', 'left-hand rule', 'force'],
    question: 'In Fleming’s Left-Hand Rule, if the forefinger points along the magnetic field and the central finger points along the current, the thumb points along:',
    options: [
      'Direction of induced potential difference',
      'Direction of force (motion) acting on the conductor',
      'Direction of electron flow only',
      'Geographic north pole',
    ],
    correctIndex: 1,
    explanation: 'Fleming’s Left-Hand Rule relates Thumb (Force/Motion), Forefinger (Magnetic Field), and Central finger (Current) mutually perpendicular.',
    topicTag: 'Fleming’s Left-Hand Rule',
    difficulty: 'Easy',
  },
  {
    id: 'fb-sci-13a',
    subjectKey: 'science',
    chapterIds: ['sci_ch13'],
    chapterKeywords: ['environment', 'ecosystem', 'ozone', 'trophic', 'biomagnification'],
    question: 'According to the 10% energy transfer law, if 5000 J of solar energy is captured by green plants (producers), how much energy reaches the tertiary consumer (4th trophic level)?',
    options: ['500 J', '50 J', '5 J', '0.5 J'],
    correctIndex: 2,
    explanation: 'Producers (5000 J) → Primary consumers (500 J) → Secondary consumers (50 J) → Tertiary consumers (5 J), losing 90% at each step.',
    topicTag: '10% Law of Energy Flow',
    difficulty: 'Medium',
  },
  {
    id: 'fb-sci-13b',
    subjectKey: 'science',
    chapterIds: ['sci_ch13'],
    chapterKeywords: ['environment', 'ozone', 'cfc', 'uv'],
    question: 'Which synthetic chemical group was banned under the 1987 UNEP Montreal Protocol because it severely depleted the stratospheric ozone layer?',
    options: [
      'Carbon dioxide (CO2)',
      'Chlorofluorocarbons (CFCs)',
      'Sulphur hexafluoride (SF6)',
      'Methane (CH4)',
    ],
    correctIndex: 1,
    explanation: 'CFCs used in refrigerants and aerosols release chlorine radicals in the stratosphere that break down O3 molecules, prompting the 1987 UNEP freeze.',
    topicTag: 'Ozone Layer Depletion',
    difficulty: 'Easy',
  },
  {
    id: 'fb-sci-13c',
    subjectKey: 'science',
    chapterIds: ['sci_ch13'],
    chapterKeywords: ['environment', 'biomagnification', 'food chain', 'ddt'],
    question: 'Why do human beings accumulate the highest concentration of non-biodegradable pesticides like DDT in a terrestrial food chain?',
    options: [
      'Humans metabolise pesticides faster than insects',
      'Because humans occupy the top trophic level (biological magnification)',
      'Pesticides dissolve only in human blood cells',
      'Crops expel pesticides directly into air',
    ],
    correctIndex: 1,
    explanation: 'Non-biodegradable chemicals cannot be broken down or excreted, so their concentration multiplies at each trophic level via biological magnification.',
    topicTag: 'Biological Magnification',
    difficulty: 'Easy',
  },

  // ================= MATHEMATICS (041 / 241) — ALL 14 CHAPTERS =================
  {
    id: 'fb-math-1a',
    subjectKey: 'maths',
    chapterIds: ['math_ch1'],
    chapterKeywords: ['real number', 'hcf', 'lcm', 'fundamental theorem', 'prime'],
    question: 'If HCF(26, 169) = 13, then what is LCM(26, 169)?',
    options: ['169', '338', '260', '195'],
    correctIndex: 1,
    explanation: 'Using HCF × LCM = a × b: LCM = (26 × 169) / 13 = 2 × 169 = 338.',
    topicTag: 'HCF & LCM Relation',
    difficulty: 'Easy',
  },
  {
    id: 'fb-math-1b',
    subjectKey: 'maths',
    chapterIds: ['math_ch1'],
    chapterKeywords: ['real number', 'irrational', 'prime', 'factor'],
    question: 'If p and q are two distinct prime numbers, what is HCF(p^3 q^2, p^2 q^4)?',
    options: ['p^3 q^4', 'p^2 q^2', 'p q', 'p^5 q^6'],
    correctIndex: 1,
    explanation: 'HCF equals the product of the smallest power of each common prime factor: p^(min(3,2)) × q^(min(2,4)) = p^2 q^2.',
    topicTag: 'Fundamental Theorem of Arithmetic',
    difficulty: 'Medium',
  },
  {
    id: 'fb-math-2a',
    subjectKey: 'maths',
    chapterIds: ['math_ch2'],
    chapterKeywords: ['polynomial', 'zero', 'alpha', 'beta'],
    question: 'If α and β are the zeroes of the quadratic polynomial p(x) = 3x^2 - 7x + 4, find the value of (1/α) + (1/β).',
    options: ['7/4', '4/7', '-7/4', '3/4'],
    correctIndex: 0,
    explanation: 'α + β = 7/3 and αβ = 4/3. Therefore (1/α) + (1/β) = (α + β) / (αβ) = (7/3) / (4/3) = 7/4.',
    topicTag: 'Zeroes & Coefficients',
    difficulty: 'Medium',
  },
  {
    id: 'fb-math-2b',
    subjectKey: 'maths',
    chapterIds: ['math_ch2'],
    chapterKeywords: ['polynomial', 'graph', 'zeroes'],
    question: 'A quadratic polynomial whose sum and product of zeroes are -3 and 2 respectively is:',
    options: [
      'x^2 + 3x + 2',
      'x^2 - 3x + 2',
      'x^2 + 3x - 2',
      'x^2 - 3x - 2',
    ],
    correctIndex: 0,
    explanation: 'Using x^2 - (sum)x + product = x^2 - (-3)x + 2 = x^2 + 3x + 2.',
    topicTag: 'Forming Quadratic Polynomials',
    difficulty: 'Easy',
  },
  {
    id: 'fb-math-3a',
    subjectKey: 'maths',
    chapterIds: ['math_ch3'],
    chapterKeywords: ['linear equation', 'pair', 'consistent', 'parallel'],
    question: 'For what value of k will the system 3x + y = 1 and (2k - 1)x + (k - 1)y = 2k + 1 have NO solution?',
    options: ['k = 2', 'k = 1', 'k = -2', 'k = 3'],
    correctIndex: 0,
    explanation: 'For no solution (parallel lines), a1/a2 = b1/b2 ≠ c1/c2. Thus 3/(2k - 1) = 1/(k - 1) ⇒ 3k - 3 = 2k - 1 ⇒ k = 2 (and c1/c2 = 1/5 ≠ 1).',
    topicTag: 'Consistency of Linear Systems',
    difficulty: 'Hard',
  },
  {
    id: 'fb-math-3b',
    subjectKey: 'maths',
    chapterIds: ['math_ch3'],
    chapterKeywords: ['linear equation', 'pair', 'coincident', 'infinite'],
    question: 'Two lines 2x + 3y = 9 and 4x + 6y = 18 represent:',
    options: [
      'Intersecting lines with unique solution',
      'Parallel lines with no solution',
      'Coincident lines with infinitely many solutions',
      'Perpendicular lines at origin',
    ],
    correctIndex: 2,
    explanation: 'Here a1/a2 = 2/4 = 1/2, b1/b2 = 3/6 = 1/2, and c1/c2 = 9/18 = 1/2. Since all ratios are equal, the lines coincide.',
    topicTag: 'Graphical Representation',
    difficulty: 'Easy',
  },
  {
    id: 'fb-math-4a',
    subjectKey: 'maths',
    chapterIds: ['math_ch4'],
    chapterKeywords: ['quadratic equation', 'discriminant', 'roots', 'nature'],
    question: 'If the quadratic equation kx(x - 2) + 6 = 0 has two equal real roots, what is the non-zero value of k?',
    options: ['k = 3', 'k = 6', 'k = 2', 'k = -6'],
    correctIndex: 1,
    explanation: 'Expanding gives kx^2 - 2kx + 6 = 0. For equal roots, D = b^2 - 4ac = (-2k)^2 - 4(k)(6) = 4k^2 - 24k = 0. Since k ≠ 0, k = 6.',
    topicTag: 'Discriminant & Equal Roots',
    difficulty: 'Medium',
  },
  {
    id: 'fb-math-4b',
    subjectKey: 'maths',
    chapterIds: ['math_ch4'],
    chapterKeywords: ['quadratic equation', 'discriminant', 'roots'],
    question: 'If x = 2 is a root of the quadratic equation 3x^2 - kx - 2 = 0, find the value of k.',
    options: ['k = 5', 'k = 4', 'k = -5', 'k = 7'],
    correctIndex: 0,
    explanation: 'Substituting x = 2 gives 3(4) - 2k - 2 = 0 ⇒ 10 - 2k = 0 ⇒ k = 5.',
    topicTag: 'Roots of Quadratic Equations',
    difficulty: 'Easy',
  },
  {
    id: 'fb-math-5a',
    subjectKey: 'maths',
    chapterIds: ['math_ch5'],
    chapterKeywords: ['arithmetic progression', 'ap', 'nth term', 'sum', 'common difference'],
    question: 'What is the 11th term of the Arithmetic Progression: -3, -1/2, 2, ...?',
    options: ['28', '22', '-38', '19'],
    correctIndex: 1,
    explanation: 'Here a = -3 and d = -1/2 - (-3) = 5/2. Thus a11 = a + 10d = -3 + 10(5/2) = -3 + 25 = 22.',
    topicTag: 'nth Term of an AP',
    difficulty: 'Easy',
  },
  {
    id: 'fb-math-5b',
    subjectKey: 'maths',
    chapterIds: ['math_ch5'],
    chapterKeywords: ['arithmetic progression', 'ap', 'sum'],
    question: 'What is the sum of the first 20 positive integers divisible by 3?',
    options: ['600', '630', '570', '660'],
    correctIndex: 1,
    explanation: 'AP is 3, 6, ..., 60 (a = 3, l = 60, n = 20). Sn = (20/2)(3 + 60) = 10 × 63 = 630.',
    topicTag: 'Sum of n Terms of AP',
    difficulty: 'Medium',
  },
  {
    id: 'fb-math-6a',
    subjectKey: 'maths',
    chapterIds: ['math_ch6'],
    chapterKeywords: ['triangle', 'similar', 'bpt', 'thales', 'ratio'],
    question: 'In ΔABC, D and E are points on AB and AC respectively such that DE || BC. If AD = 2 cm, DB = 3 cm, and AE = 4 cm, find EC.',
    options: ['5 cm', '6 cm', '8 cm', '4.5 cm'],
    correctIndex: 1,
    explanation: 'By Basic Proportionality Theorem (Thales Theorem), AD / DB = AE / EC ⇒ 2 / 3 = 4 / EC ⇒ EC = (4 × 3) / 2 = 6 cm.',
    topicTag: 'Basic Proportionality Theorem',
    difficulty: 'Easy',
  },
  {
    id: 'fb-math-6b',
    subjectKey: 'maths',
    chapterIds: ['math_ch6'],
    chapterKeywords: ['triangle', 'similar', 'perimeter', 'ratio'],
    question: 'If ΔABC ~ ΔPQR with AB/PQ = 2/5, and perimeter(ΔABC) = 18 cm, find perimeter(ΔPQR).',
    options: ['36 cm', '45 cm', '40 cm', '27 cm'],
    correctIndex: 1,
    explanation: 'Ratio of perimeters of similar triangles equals the ratio of corresponding sides: 18 / P(ΔPQR) = 2 / 5 ⇒ P(ΔPQR) = 45 cm.',
    topicTag: 'Similarity Criteria',
    difficulty: 'Medium',
  },
  {
    id: 'fb-math-7a',
    subjectKey: 'maths',
    chapterIds: ['math_ch7'],
    chapterKeywords: ['coordinate', 'distance', 'section', 'midpoint', 'collinear'],
    question: 'Find the ratio in which the y-axis divides the line segment joining P(-4, 5) and Q(8, -3).',
    options: ['1 : 2', '2 : 1', '1 : 3', '3 : 1'],
    correctIndex: 0,
    explanation: 'Every point on the y-axis has x = 0. Using section formula (k:1), 0 = (8k - 4)/(k + 1) ⇒ 8k = 4 ⇒ k = 1/2, so the ratio is 1 : 2.',
    topicTag: 'Section Formula',
    difficulty: 'Medium',
  },
  {
    id: 'fb-math-7b',
    subjectKey: 'maths',
    chapterIds: ['math_ch7'],
    chapterKeywords: ['coordinate', 'distance formula', 'origin'],
    question: 'What is the distance of the point P(-6, 8) from the origin O(0, 0)?',
    options: ['2 units', '10 units', '14 units', '48 units'],
    correctIndex: 1,
    explanation: 'Distance from origin = √((-6)^2 + 8^2) = √(36 + 64) = √100 = 10 units.',
    topicTag: 'Distance Formula',
    difficulty: 'Easy',
  },
  {
    id: 'fb-math-8a',
    subjectKey: 'maths',
    chapterIds: ['math_ch8'],
    chapterKeywords: ['introduction to trigonometry', 'trigonometric', 'sin', 'cos', 'tan'],
    question: 'If sin A + sin^2 A = 1, then what is the value of cos^2 A + cos^4 A?',
    options: ['0', '1', '2', '1/2'],
    correctIndex: 1,
    explanation: 'Given sin A = 1 - sin^2 A = cos^2 A. Substituting cos^2 A = sin A gives cos^2 A + cos^4 A = sin A + sin^2 A = 1.',
    topicTag: 'Trigonometric Identities',
    difficulty: 'Hard',
  },
  {
    id: 'fb-math-8b',
    subjectKey: 'maths',
    chapterIds: ['math_ch8'],
    chapterKeywords: ['trigonometry', 'tan', 'sec', 'identity'],
    question: 'What is the exact value of (9 sec^2 A - 9 tan^2 A)?',
    options: ['1', '9', '8', '0'],
    correctIndex: 1,
    explanation: 'Factor out 9: 9(sec^2 A - tan^2 A) = 9(1) = 9 using the identity 1 + tan^2 A = sec^2 A.',
    topicTag: 'Pythagorean Trigonometric Identities',
    difficulty: 'Easy',
  },
  {
    id: 'fb-math-9a',
    subjectKey: 'maths',
    chapterIds: ['math_ch9'],
    chapterKeywords: ['applications of trigonometry', 'heights', 'distances', 'elevation', 'shadow'],
    question: 'If the length of the shadow of a vertical tower is √3 times its height, what is the angle of elevation of the Sun?',
    options: ['60°', '45°', '30°', '90°'],
    correctIndex: 2,
    explanation: 'tan θ = height / shadow = h / (√3 h) = 1 / √3 ⇒ θ = 30°.',
    topicTag: 'Angles of Elevation',
    difficulty: 'Easy',
  },
  {
    id: 'fb-math-9b',
    subjectKey: 'maths',
    chapterIds: ['math_ch9'],
    chapterKeywords: ['applications of trigonometry', 'heights', 'distances', 'depression'],
    question: 'A 15 m ladder leaning against a wall makes a 60° angle with the horizontal ground. How high up the wall does it reach?',
    options: ['7.5 m', '7.5√3 m', '15√3 m', '5√3 m'],
    correctIndex: 1,
    explanation: 'sin 60° = height / 15 ⇒ height = 15 × (√3 / 2) = 7.5√3 m.',
    topicTag: 'Heights & Distances Numericals',
    difficulty: 'Medium',
  },
  {
    id: 'fb-math-10a',
    subjectKey: 'maths',
    chapterIds: ['math_ch10'],
    chapterKeywords: ['circle', 'tangent', 'secant', 'point of contact'],
    question: 'From a point Q, the length of the tangent to a circle is 24 cm and its distance from the centre is 25 cm. What is the radius of the circle?',
    options: ['7 cm', '12 cm', '15 cm', '24.5 cm'],
    correctIndex: 0,
    explanation: 'Since radius is perpendicular to tangent at point of contact, r = √(25^2 - 24^2) = √(625 - 576) = √49 = 7 cm.',
    topicTag: 'Tangent Properties',
    difficulty: 'Easy',
  },
  {
    id: 'fb-math-10b',
    subjectKey: 'maths',
    chapterIds: ['math_ch10'],
    chapterKeywords: ['circle', 'tangent', 'external point', 'quadrilateral'],
    question: 'Two tangents TP and TQ from an external point T touch a circle with centre O. If ∠POQ = 110°, find ∠PTQ.',
    options: ['60°', '70°', '80°', '90°'],
    correctIndex: 1,
    explanation: 'In quadrilateral OPTQ, ∠OPT = ∠OQT = 90°, so ∠POQ + ∠PTQ = 180°. Thus ∠PTQ = 180° - 110° = 70°.',
    topicTag: 'Tangents from an External Point',
    difficulty: 'Easy',
  },
  {
    id: 'fb-math-11a',
    subjectKey: 'maths',
    chapterIds: ['math_ch11'],
    chapterKeywords: ['areas related to circles', 'sector', 'arc', 'segment'],
    question: 'Find the area of a sector of a circle of radius 6 cm if the central angle of the sector is 60° (in terms of π).',
    options: ['6π cm²', '12π cm²', '36π cm²', '3π cm²'],
    correctIndex: 0,
    explanation: 'Area of sector = (θ / 360°) × πr² = (60 / 360) × π × 36 = (1/6) × 36π = 6π cm².',
    topicTag: 'Area of a Sector',
    difficulty: 'Easy',
  },
  {
    id: 'fb-math-11b',
    subjectKey: 'maths',
    chapterIds: ['math_ch11'],
    chapterKeywords: ['areas related to circles', 'clock', 'minute hand'],
    question: 'How much angle does the minute hand of a clock sweep in 5 minutes?',
    options: ['15°', '30°', '45°', '60°'],
    correctIndex: 1,
    explanation: 'In 60 minutes it sweeps 360°, so in 5 minutes it sweeps (360° / 60) × 5 = 30°.',
    topicTag: 'Sector Applications (Clock)',
    difficulty: 'Easy',
  },
  {
    id: 'fb-math-12a',
    subjectKey: 'maths',
    chapterIds: ['math_ch12'],
    chapterKeywords: ['surface area', 'volume', 'cone', 'cylinder', 'sphere', 'hemisphere'],
    question: 'A solid sphere of radius r is melted and recast into the shape of a solid cone of height r. What is the radius of the base of the cone?',
    options: ['r', '2r', '3r', '4r'],
    correctIndex: 1,
    explanation: 'Volume of sphere = (4/3)πr^3 = Volume of cone = (1/3)πR^2(r) ⇒ 4r^2 = R^2 ⇒ R = 2r.',
    topicTag: 'Conversion of Solids',
    difficulty: 'Medium',
  },
  {
    id: 'fb-math-12b',
    subjectKey: 'maths',
    chapterIds: ['math_ch12'],
    chapterKeywords: ['surface area', 'volume', 'cube', 'cuboid', 'joined'],
    question: 'Two cubes each of volume 64 cm³ are joined end to end. What is the total surface area of the resulting cuboid?',
    options: ['128 cm²', '160 cm²', '192 cm²', '144 cm²'],
    correctIndex: 1,
    explanation: 'Side of cube a = 4 cm. Resulting cuboid has dimensions 8 cm × 4 cm × 4 cm. TSA = 2(32 + 16 + 32) = 160 cm².',
    topicTag: 'Combination of Solids',
    difficulty: 'Medium',
  },
  {
    id: 'fb-math-13a',
    subjectKey: 'maths',
    chapterIds: ['math_ch13'],
    chapterKeywords: ['statistic', 'mean', 'median', 'mode', 'empirical'],
    question: 'If the mean and median of a frequency distribution are 24 and 26 respectively, find the mode using the empirical relationship.',
    options: ['28', '30', '25', '32'],
    correctIndex: 1,
    explanation: 'Using Mode = 3 Median - 2 Mean: Mode = 3(26) - 2(24) = 78 - 48 = 30.',
    topicTag: 'Empirical Formula',
    difficulty: 'Easy',
  },
  {
    id: 'fb-math-13b',
    subjectKey: 'maths',
    chapterIds: ['math_ch13'],
    chapterKeywords: ['statistic', 'modal class', 'median class', 'cumulative'],
    question: 'In a grouped frequency distribution, the "modal class" is defined as:',
    options: [
      'The first class interval with non-zero frequency',
      'The class interval having the maximum frequency',
      'The class containing the arithmetic mean',
      'The class whose cumulative frequency equals N/2',
    ],
    correctIndex: 1,
    explanation: 'The modal class is always the class interval with the highest frequency (f1).',
    topicTag: 'Mode of Grouped Data',
    difficulty: 'Easy',
  },
  {
    id: 'fb-math-14a',
    subjectKey: 'maths',
    chapterIds: ['math_ch14'],
    chapterKeywords: ['probability', 'dice', 'card', 'coin', 'event'],
    question: 'Two unbiased dice are thrown simultaneously. What is the probability of getting a sum of 9?',
    options: ['1/9', '1/6', '5/36', '1/12'],
    correctIndex: 0,
    explanation: 'Favourable pairs summing to 9 are (3,6), (4,5), (5,4), and (6,3) — 4 outcomes out of 36 total. P = 4/36 = 1/9.',
    topicTag: 'Compound Events Probability',
    difficulty: 'Medium',
  },
  {
    id: 'fb-math-14b',
    subjectKey: 'maths',
    chapterIds: ['math_ch14'],
    chapterKeywords: ['probability', 'complement', 'sure event'],
    question: 'If the probability of winning a game is 0.37, what is the probability of NOT winning it?',
    options: ['0.37', '0.63', '0.73', '0.53'],
    correctIndex: 1,
    explanation: 'P(not E) = 1 - P(E) = 1 - 0.37 = 0.63.',
    topicTag: 'Complementary Events',
    difficulty: 'Easy',
  },

  // SST questions are served compulsorily from DIGRAJ_SST_TEST_BANK (merged below)

  // ================= ENGLISH (184) =================
  {
    id: 'fb-eng-1',
    subjectKey: 'english',
    chapterIds: ['eng_ff_p1'],
    chapterKeywords: ['letter to god', 'lencho', 'postmaster'],
    question: 'In "A Letter to God", why did Lencho call the post office employees a "bunch of crooks"?',
    options: [
      'They refused to stamp his letter',
      'He received 70 pesos instead of 100 and suspected they stole the rest',
      'They laughed loudly at his handwriting',
      'They returned his letter unopened',
    ],
    correctIndex: 1,
    explanation: 'Lencho’s absolute faith in God made him believe God could never make a mistake, so he mistakenly accused the generous post office staff of stealing 30 pesos.',
    topicTag: 'Irony in A Letter to God',
    difficulty: 'Easy',
  },
  {
    id: 'fb-eng-2',
    subjectKey: 'english',
    chapterIds: ['eng_ff_p2'],
    chapterKeywords: ['nelson mandela', 'long walk to freedom', 'apartheid'],
    question: 'According to Nelson Mandela in "Long Walk to Freedom", what does courage truly mean?',
    options: [
      'The complete absence of fear',
      'The triumph over fear',
      'Physical strength over oppressors',
      'Avoidance of conflict at all costs',
    ],
    correctIndex: 1,
    explanation: 'Mandela learnt that courage is not the absence of fear, but the triumph over it; the brave man is not he who does not feel afraid, but he who conquers that fear.',
    topicTag: 'Nelson Mandela — Themes',
    difficulty: 'Easy',
  },
  {
    id: 'fb-eng-3',
    subjectKey: 'english',
    chapterIds: ['eng_gw_1'],
    chapterKeywords: ['tenses', 'subject-verb concord'],
    question: 'Choose the correct option to complete the sentence: "Neither the teacher nor the students ____ present in the laboratory yesterday."',
    options: ['was', 'were', 'is', 'has been'],
    correctIndex: 1,
    explanation: 'With "Neither ... nor", the verb agrees with the nearer subject ("the students", plural) and "yesterday" requires the past tense "were".',
    topicTag: 'Subject-Verb Concord',
    difficulty: 'Medium',
  },
  {
    id: 'fb-eng-4',
    subjectKey: 'english',
    chapterIds: ['eng_ff_p4'],
    chapterKeywords: ['diary of anne frank', 'kitty', 'keesing'],
    question: 'Why did Anne Frank say "Paper has more patience than people"?',
    options: [
      'She disliked talking to friends at school',
      'She felt she could confide her deepest feelings to her diary "Kitty" without judgment',
      'She wanted to become a famous journalist',
      'Her father forbade her from speaking at home',
    ],
    correctIndex: 1,
    explanation: 'Despite having loving family and acquaintances, Anne lacked a true confidante and found her diary Kitty to be a patient, non-judgmental listener.',
    topicTag: 'From the Diary of Anne Frank',
    difficulty: 'Easy',
  },
  {
    id: 'fb-eng-5',
    subjectKey: 'english',
    chapterIds: ['eng_poem_1'],
    chapterKeywords: ['dust of snow', 'fire and ice', 'robert frost'],
    question: 'In Robert Frost’s poem "Fire and Ice", what human emotions do "fire" and "ice" symbolically represent?',
    options: [
      'Courage and wisdom',
      'Uncontrolled desire and cold hatred',
      'Summer warmth and winter peace',
      'Anger and forgiveness',
    ],
    correctIndex: 1,
    explanation: 'Frost equates "fire" with passionate greed/desire and "ice" with indifference/hatred, showing both can destroy the world.',
    topicTag: 'Poetic Symbolism',
    difficulty: 'Easy',
  },
  {
    id: 'fb-eng-6',
    subjectKey: 'english',
    chapterIds: ['eng_gw_3'],
    chapterKeywords: ['reported speech', 'narration'],
    question: 'Convert to reported speech: Riya said to Aman, "Please lend me your science notes today."',
    options: [
      'Riya ordered Aman to lend her his science notes today.',
      'Riya requested Aman to lend her his science notes that day.',
      'Riya asked Aman that he should lend his science notes yesterday.',
      'Riya told Aman to please lend me your science notes that day.',
    ],
    correctIndex: 1,
    explanation: 'Requests with "Please" use reporting verb "requested + to-infinitive", pronouns change appropriately ("her", "his"), and "today" changes to "that day".',
    topicTag: 'Reported Speech',
    difficulty: 'Medium',
  },
  {
    id: 'fb-eng-7',
    subjectKey: 'english',
    chapterIds: ['eng_ff_p8'],
    chapterKeywords: ['sermon at benares', 'kisa gotami', 'buddha'],
    question: 'What universal truth did Kisa Gotami realise after failing to find a house where no one had ever died?',
    options: [
      'Doctors cannot cure fever',
      'Death is inevitable and common to all mortals',
      'Wealth brings peace of mind',
      'Mustard seeds are rare in Benares',
    ],
    correctIndex: 1,
    explanation: 'Watching city lights flicker out taught Kisa Gotami that human life is brief and death is universal, helping her overcome selfish grief.',
    topicTag: 'The Sermon at Benares',
    difficulty: 'Easy',
  },
  {
    id: 'fb-eng-8',
    subjectKey: 'english',
    chapterIds: ['eng_fp_2'],
    chapterKeywords: ['thief’s story', 'thiefs story', 'hari singh', 'anil'],
    question: 'What transformed Hari Singh from a thief into an honest young boy in "The Thief’s Story"?',
    options: [
      'Fear of police arrest at the railway station',
      'Anil’s unspoken trust, kindness, and promise to teach him to read and write',
      'Loss of the stolen money in the rain',
      'Advice from a stranger on the train',
    ],
    correctIndex: 1,
    explanation: 'Anil’s unconditional trust and offer of education awoke Hari Singh’s conscience, making him return the damp notes.',
    topicTag: 'Character Transformation',
    difficulty: 'Easy',
  },

  // ================= HINDI & SKILL SUBJECTS (002 / 085 / 402) =================
  {
    id: 'fb-hin-1',
    subjectKey: 'hindi',
    chapterIds: ['hin_v2', 'hin_a_v1'],
    chapterKeywords: ['वाक्य भेद', 'वाक्य रूपांतरण', 'मिश्र वाक्य', 'सरल'],
    question: 'रचना के आधार पर वाक्य भेद पहचानिए: "जब वर्षा हुई, तब मोर नाचने लगे।"',
    options: ['सरल वाक्य', 'संयुक्त वाक्य', 'मिश्र वाक्य', 'आज्ञावाचक वाक्य'],
    correctIndex: 2,
    explanation: 'यहाँ एक प्रधान उपवाक्य ("मोर नाचने लगे") और एक आश्रित उपवाक्य ("जब वर्षा हुई") "जब-तब" से जुड़े हैं, अतः यह मिश्र वाक्य है।',
    topicTag: 'रचना के आधार पर वाक्य भेद',
    difficulty: 'Easy',
  },
  {
    id: 'fb-hin-2',
    subjectKey: 'hindi',
    chapterIds: ['hin_v3'],
    chapterKeywords: ['समास', 'कर्मधारय', 'द्विगु'],
    question: '"कमलनयन" शब्द में कौन-सा समास है? (कमल के समान नयन)',
    options: ['द्वंद्व समास', 'कर्मधारय समास', 'द्विगु समास', 'अव्ययीभाव समास'],
    correctIndex: 1,
    explanation: '"कमलनयन" में उपमान-उपमेय (विशेषण-विशेष्य) का संबंध होने के कारण कर्मधारय समास है।',
    topicTag: 'समास परिचय',
    difficulty: 'Medium',
  },
  {
    id: 'fb-skill-1',
    subjectKey: 'skill',
    chapterIds: ['it_pb_3'],
    chapterKeywords: ['database management', 'sql', 'dbms', 'primary key'],
    question: 'In a Relational Database Management System (RDBMS), which SQL constraint ensures each row in a table is uniquely identified and never NULL?',
    options: ['FOREIGN KEY', 'DEFAULT', 'PRIMARY KEY', 'CHECK'],
    correctIndex: 2,
    explanation: 'A PRIMARY KEY uniquely identifies every record in a database table and cannot contain duplicate or NULL values.',
    topicTag: 'DBMS & Primary Keys',
    difficulty: 'Easy',
  },
  {
    id: 'fb-skill-2',
    subjectKey: 'skill',
    chapterIds: ['it_pb_2'],
    chapterKeywords: ['electronic spreadsheet', 'goal seek', 'calc'],
    question: 'In LibreOffice Calc / Spreadsheet, which feature lets you test different input values backward to reach a desired target output?',
    options: ['Data Consolidation', 'Goal Seek', 'Conditional Formatting', 'Mail Merge'],
    correctIndex: 1,
    explanation: 'Goal Seek (Tools → Goal Seek) automatically calculates the required input cell value to achieve a specific formula result.',
    topicTag: 'Electronic Spreadsheet (IT 402)',
    difficulty: 'Medium',
  },
];

// Merge Digraj Singh Rajput SST questions into the unified chapter-locked bank
const DIGRAJ_MAPPED_QUESTIONS: CuratedQuestion[] = DIGRAJ_SST_TEST_BANK.map((dq) => ({
  id: dq.id,
  subjectKey: 'sst',
  chapterIds: [normalizeChapterAlias(dq.chapterId)],
  chapterKeywords: dq.chapterName
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4),
  question: dq.question,
  options: dq.options,
  correctIndex: dq.correctIndex,
  explanation: dq.explanation,
  topicTag: `${dq.topicTag} (Digraj Sir SST)`,
  difficulty: dq.difficulty,
}));

const UNIFIED_CLASS_10_BANK: CuratedQuestion[] = [
  ...CURATED_CLASS_10_BANK,
  ...DIGRAJ_MAPPED_QUESTIONS,
];

function createSeededRng(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithSeed<T>(items: T[], seedStr: string): T[] {
  const rng = createSeededRng(seedStr);
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function resolveSubjectKey(subjectNameOrId: string): CuratedQuestion['subjectKey'] {
  const s = (subjectNameOrId || '').toLowerCase();
  if (s.includes('math')) return 'maths';
  if (s.includes('social') || s.includes('sst') || s.includes('history') || s.includes('geo') || s.includes('civics') || s.includes('econ')) {
    return 'sst';
  }
  if (s.includes('english')) return 'english';
  if (s.includes('hindi') || s.includes('sanskrit')) return 'hindi';
  if (s.includes('information') || s.includes('computer') || s.includes('ai') || s.includes('artificial') || s.includes('it_')) {
    return 'skill';
  }
  return 'science';
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'unit', 'part', 'class', 'chapter',
  'india', 'indian', 'modern', 'world', 'contemporary', 'effect', 'effects',
  'introduction', 'some', 'applications', 'related', 'making', 'rise',
]);

export function generateCuratedFallbackQuiz(params: {
  board: string;
  subjectId?: string;
  subjectName: string;
  chapterId?: string;
  chapterName: string;
  mode: 'chapter' | 'random';
  enrolledSubjectNames: string[];
  seedToken: string;
}): {
  quizTitle: string;
  questions: QuizQuestion[];
  sources: QuizSourceLink[];
} {
  const {
    board,
    subjectId = '',
    subjectName,
    chapterId = '',
    chapterName,
    mode,
    enrolledSubjectNames,
    seedToken,
  } = params;

  const cleanChapterId = normalizeChapterAlias(chapterId);
  const targetSubjectKey = resolveSubjectKey(subjectId || subjectName);
  const chapterTokens = chapterName
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));

  let pool: CuratedQuestion[] = [];

  if (targetSubjectKey === 'sst') {
    // COMPULSORY: All SST quizzes must pull exclusively from DIGRAJ_SST_TEST_BANK
    if (mode === 'random') {
      pool = shuffleWithSeed(DIGRAJ_MAPPED_QUESTIONS, seedToken + '-dsr-all');
    } else {
      const exactIdMatches = cleanChapterId
        ? DIGRAJ_MAPPED_QUESTIONS.filter((q) =>
            q.chapterIds.some((cid) => normalizeChapterAlias(cid) === cleanChapterId)
          )
        : [];

      const exactKeywordMatches =
        exactIdMatches.length > 0
          ? []
          : DIGRAJ_MAPPED_QUESTIONS.filter(
              (q) =>
                chapterTokens.length > 0 &&
                q.chapterKeywords.some((kw) =>
                  chapterTokens.some((tok) => kw.toLowerCase() === tok || kw.toLowerCase().includes(tok))
                )
            );

      const dsrChapterPool =
        exactIdMatches.length > 0
          ? exactIdMatches
          : exactKeywordMatches.length > 0
          ? exactKeywordMatches
          : DIGRAJ_MAPPED_QUESTIONS;
      pool = shuffleWithSeed(dsrChapterPool, seedToken + '-dsr-ch');
    }
  } else if (mode === 'random') {
    const allowedKeys = new Set(
      (enrolledSubjectNames.length > 0 ? enrolledSubjectNames : ['Science', 'Mathematics', 'Social Science', 'English'])
        .map(resolveSubjectKey)
    );
    const matching = UNIFIED_CLASS_10_BANK.filter((q) => allowedKeys.has(q.subjectKey));
    const shuffledPrimary = shuffleWithSeed(matching, seedToken);
    const remaining = shuffleWithSeed(
      UNIFIED_CLASS_10_BANK.filter((q) => !allowedKeys.has(q.subjectKey)),
      seedToken + '-rest'
    );
    pool = [...shuffledPrimary, ...remaining];
  } else {
    // STRICT CHAPTER LOCK: Never pull questions from other chapters or other subjects
    const exactIdMatches = cleanChapterId
      ? UNIFIED_CLASS_10_BANK.filter((q) =>
          q.chapterIds.some((cid) => normalizeChapterAlias(cid) === cleanChapterId)
        )
      : [];

    const exactKeywordMatches = UNIFIED_CLASS_10_BANK.filter(
      (q) =>
        q.subjectKey === targetSubjectKey &&
        !exactIdMatches.includes(q) &&
        chapterTokens.length > 0 &&
        q.chapterKeywords.some((kw) =>
          chapterTokens.some((tok) => kw.toLowerCase() === tok || kw.toLowerCase().includes(tok))
        )
    );

    const chapterLockedPool = [...exactIdMatches, ...exactKeywordMatches];
    pool = shuffleWithSeed(chapterLockedPool, seedToken + '-ch');
  }

  const chosen = pool.slice(0, 10).map((item, idx) => ({
    id: `mcq-curated-${Date.now()}-${idx + 1}`,
    question: item.question,
    options: item.options,
    correctIndex: item.correctIndex,
    explanation: item.explanation,
    topicTag: item.topicTag,
    difficulty: item.difficulty,
  }));

  const sources: QuizSourceLink[] =
    targetSubjectKey === 'sst'
      ? [
          {
            title: 'MCQs With DSR — Digraj Singh Rajput Official Test Series',
            uri: 'https://digrajsinghrajput.com/test-series',
          },
          {
            title: 'Digraj Singh Rajput — Class 10 SST Study Materials',
            uri: 'https://digrajsinghrajput.com/study-materials',
          },
          {
            title: 'NCERT Official Class 10 Textbooks & Exemplar',
            uri: 'https://ncert.nic.in/textbook.php',
          },
        ]
      : [
          {
            title: 'NCERT Official Class 10 Textbooks & Exemplar',
            uri: 'https://ncert.nic.in/textbook.php',
          },
          {
            title: 'CBSE Official Sample Question Papers (Class X)',
            uri: 'https://cbseacademic.nic.in/SQP_CLASSX_2026-27.html',
          },
          ...(mode === 'random'
            ? [
                {
                  title: 'Digraj Singh Rajput — Class 10 SST Study Materials',
                  uri: 'https://digrajsinghrajput.com/study-materials',
                },
              ]
            : []),
          {
            title: 'CBSE Official Question Bank (Class 10)',
            uri: 'https://cbseacademic.nic.in/qbclass10.html',
          },
        ];

  return {
    quizTitle:
      targetSubjectKey === 'sst'
        ? mode === 'random'
          ? 'DIGRAJ SINGH RAJPUT test — All 4 SST Books'
          : `${chapterName} — DIGRAJ SINGH RAJPUT test`
        : mode === 'random'
        ? `Random Class 10 ${board} 10-MCQ Sprint`
        : `${chapterName} — Chapter-Locked MCQ Sprint`,
    questions: chosen,
    sources,
  };
}
