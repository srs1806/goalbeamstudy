/**
 * Authentic CBSE Class 10 chapter-to-exact-topic mapping used by Insights
 * to pinpoint the exact topics a student should study or improve per subject.
 */
export const CHAPTER_CORE_TOPICS_MAP: Record<string, string[]> = {
  // Science (086)
  sci_ch1: ['Balancing Redox Equations', 'Types of Chemical Reactions & Photolysis', 'Rancidity & Corrosion'],
  sci_ch2: ['pH Scale & Everyday Salts', 'Chlor-Alkali Process (NaOH)', 'Bleaching Powder & Plaster of Paris'],
  sci_ch3: ['Reactivity Series & Ionic Bonding', 'Metallurgy: Roasting vs Calcination', 'Electrolytic Refining of Copper'],
  sci_ch4: ['Nomenclature & Isomerism', 'Esterification vs Saponification', 'Micelle Formation & Hard Water Scum'],
  sci_ch5: ['Human Heart Double Circulation', 'Nephron Ultrafiltration & Excretion', 'Aerobic vs Anaerobic Pathways'],
  sci_ch6: ['Reflex Arc vs Brain Coordination', 'Plant Tropic Movements & Auxins', 'Endocrine Hormones & Feedback'],
  sci_ch7: ['Asexual Fission, Budding & Regeneration', 'Double Fertilisation in Flowering Plants', 'Human Reproduction & Contraception'],
  sci_ch8: ['Mendel’s Monohybrid & Dihybrid Crosses', 'Law of Independent Assortment', 'Human Sex Determination'],
  sci_ch9: ['Spherical Mirror & Lens Ray Diagrams', 'Mirror/Lens Formula & Sign Convention', 'Refractive Index & Lens Power'],
  sci_ch10: ['Myopia & Hypermetropia Correction', 'Refraction Through Glass Prism', 'Atmospheric Refraction & Tyndall Scattering'],
  sci_ch11: ['Ohm’s Law & Series/Parallel Equivalent Resistance', 'Joule’s Heating Law (H = I²Rt)', 'Commercial Unit of Energy (kWh)'],
  sci_ch12: ['Right-Hand Thumb Rule & Solenoid Field', 'Fleming’s Left-Hand Rule', 'Domestic Circuits, Fuse & Earthing'],
  sci_ch13: ['10% Law of Energy Transfer', 'Biological Magnification in Food Webs', 'Ozone Depletion & CFCs'],

  // Mathematics (041 / 241)
  math_ch1: ['Fundamental Theorem of Arithmetic', 'HCF × LCM Relationship', 'Irrationality Proofs (√2, √3, √5)'],
  math_ch2: ['Zeroes & Coefficients of Quadratics', 'Forming Quadratic Polynomial from Sum/Product', 'Graphical Meaning of Zeroes'],
  math_ch3: ['Consistency Conditions (a₁/a₂, b₁/b₂, c₁/c₂)', 'Elimination & Substitution Methods', 'Upstream/Downstream & Age Word Problems'],
  math_ch4: ['Discriminant D = b² − 4ac & Nature of Roots', 'Quadratic Formula Applications', 'Speed, Time & Area Word Equations'],
  math_ch5: ['nth Term (aₙ = a + (n−1)d)', 'Sum of n Terms (Sₙ) Formulas', 'Finding Middle Terms & Selection from End'],
  math_ch6: ['Basic Proportionality Theorem (Thales)', 'SAS / AA / SSS Similarity Criteria', 'Ratio of Perimeters & Medians'],
  math_ch7: ['Distance Formula & Collinearity', 'Section & Midpoint Formula', 'Ratio of Axis Division'],
  math_ch8: ['Trigonometric Ratios of Standard Angles', 'Proving Identities (sin²θ + cos²θ = 1)', 'sec²θ − tan²θ & cosec²θ − cot²θ Relations'],
  math_ch9: ['Angle of Elevation vs Depression', 'Double-Triangle Height & Distance Problems', 'Shadow & Speed/Angle Shifts'],
  math_ch10: ['Tangent Perpendicular to Radius Theorem', 'Equal Tangents From External Point', 'Circumscribed Quadrilateral Opposite Sides'],
  math_ch11: ['Length of Arc & Area of Sector', 'Area of Minor/Major Segment', 'Clock Hand & Shaded Sector Word Problems'],
  math_ch12: ['Combined Solids Surface Area (Cone + Hemisphere)', 'Volume of Hollow/Combined Shapes', 'Water Flow Through Cylindrical Pipes'],
  math_ch13: ['Assumed Mean & Step-Deviation Mean', 'Median Formula With Cumulative Frequency', 'Mode Formula & 3 Median = Mode + 2 Mean'],
  math_ch14: ['Playing Cards & Dice Pairs Sample Space', 'Leap Year & Coin Toss Probabilities', 'Complementary Events P(E) + P(Ē) = 1'],

  // Social Science (087)
  sst_hist_1: ['Napoleonic Code 1804 & Treaty of Vienna 1815', 'Unification of Germany & Italy', 'Balkan Tensions & Allegories'],
  sst_hist_2: ['Non-Cooperation vs Civil Disobedience Movement', 'Salt March & Poona Pact 1932', 'Limits of Participation & Collective Belonging'],
  sst_hist_3: ['Silk Routes Pre-Modern Trade', 'Conquest, Disease (Smallpox) & Americas', 'Rinderpest & Indentured Labour'],
  sst_hist_4: ['Proto-Industrialisation & Gomasthas', 'Factory Expansion & Early Indian Entrepreneurs', 'Hand Labour vs Steam Power'],
  sst_hist_5: ['Gutenberg Press & Print Revolution', 'Reformation & Penny Chapbooks', 'Vernacular Press Act 1878 & Women’s Print'],
  sst_geo_1: ['Alluvial, Black & Laterite Soil Profiles', 'Rio Summit 1992 & Agenda 21', 'Land Degradation & Conservation'],
  sst_geo_2: ['Reserved, Protected & Unclassed Forests', 'Joint Forest Management (JFM)', 'Chipko & Sacred Groves Conservation'],
  sst_geo_3: ['Multi-Purpose Dams vs Ecological Impact', 'Khadins, Johads & Tankas Rainwater Harvesting', 'Bamboo Drip Irrigation in Meghalaya'],
  sst_geo_4: ['Kharif, Rabi & Zaid Cropping Seasons', 'Geographical Conditions for Rice, Wheat & Cotton', 'Technological & Institutional Reforms'],
  sst_geo_5: ['Ferrous/Non-Ferrous Belts (Map Work)', 'Conventional vs Non-Conventional Energy', 'Conservation of Mineral Resources'],
  sst_geo_6: ['Agro-Based & Mineral-Based Industries', 'Chotanagpur Iron-Steel Hub Factors', 'NTPC & Industrial Pollution Control'],
  sst_geo_7: ['Golden Quadrilateral & Border Roads', 'Major Seaports & International Airports (Map)', 'Railways & Pipeline Transport'],
  sst_pol_1: ['Belgium Accommodation vs Sri Lanka Majoritarianism', 'Prudential vs Moral Power Sharing', 'Horizontal & Vertical Power Forms'],
  sst_pol_2: ['Union, State & Concurrent Lists', 'Coming Together vs Holding Together', '1992 Decentralisation & Panchayati Raj'],
  sst_pol_3: ['Feminist Movements & Nari Shakti Vandan', 'Secular Constitutional Provisions', 'Caste in Politics vs Politics in Caste'],
  sst_pol_4: ['National vs State Party Recognition Criteria', 'Four Challenges to Political Parties', 'Anti-Defection & Election Commission Reforms'],
  sst_pol_5: ['Accountable, Responsive & Legitimate Govt', 'Economic Growth vs Inequality Outcomes', 'Dignity & Freedom of Citizens'],
  sst_eco_1: ['Per Capita Income vs UNDP HDI', 'Public Facilities & BMI Indicators', 'Sustainability of Groundwater Resources'],
  sst_eco_2: ['Primary, Secondary & Tertiary Value Added', 'Disguised Unemployment & MGNREGA 2005', 'Organised vs Unorganised Protection'],
  sst_eco_3: ['RBI Formal Credit Regulation', 'Collateral & Terms of Credit', 'Self-Help Groups (SHGs) Empowerment'],
  sst_eco_4: ['MNCs & Interlinking Global Production', '1991 Liberalisation & Trade Barriers', 'SEZs, WTO & Fair Globalisation'],
  sst_eco_5: ['COPRA 1986 & Consumer Redressal Commissions', 'ISI, Agmark & Hallmark Quality Marks', 'Six Consumer Rights & RTI'],

  // English (184)
  eng_ff_p1: ['Lencho’s Irony & Faith Character Analysis', 'Formal Letter Writing Format', 'Literary Metaphors in the Storm'],
  eng_ff_p2: ['Twin Obligations & Apartheid Struggle', 'Courage as Triumph Over Fear', 'Contrast of Oppressor & Oppressed'],
  eng_ff_p3: ['Overcoming Fear vs Mysterious Rescue', 'Narrative Suspense Techniques'],
  eng_ff_p4: ['Paper Has More Patience Than People', 'Tone & Empathy in Diary Extracts'],
  eng_ff_p5: ['Pader Culture, Kodavu Heritage & Assam Tea', 'Descriptive Travelogue Extracts'],
  eng_ff_p6: ['Extract Comprehension & Pet Behaviour'],
  eng_ff_p7: ['Valli’s Curiosity & Encounter With Death', 'Maturity Shift Motif'],
  eng_ff_p8: ['Kisa Gotami & Acceptance of Mortality', 'Extract-Based Inference'],
  eng_ff_p9: ['Satirical Farce & Land-Dispute Comedy', 'Character Sketch of Lomov & Natalya'],
  eng_poem_1: ['Symbolism of Hemlock, Crow, Fire & Ice', 'Rhyme Scheme & Enjambment'],
  eng_poem_2: ['Contrast Between Cage & Natural Habitat', 'Personification & Oxymoron'],
  eng_poem_4: ['Epistemology of Loss & Growing Up', 'Transferred Epithet & Anaphora'],
  eng_poem_5: ['Parent-Child Freedom vs Nagging', 'Allusion (Rapunzel, Mermaid)'],

  // Hindi B (085)
  hin_g1: ['बड़े भाई साहब की त्याग भावना व अनुभव', 'कटाक्ष व व्यंग्यात्मक भाषा'],
  hin_g6: ['शुद्ध आदर्श vs व्यावहारिकता', 'ज़ेन दर्शन व टी-सेरेमनी'],
  hin_k1: ['कबीर की साखियाँ — अहंकार त्याग व मीठी वाणी', 'सधुक्कड़ी भाषा एवं प्रतीकार्थ'],
  hin_k3: ['मनुष्यता — परोपकार एवं विश्व-बंधुत्व भाव', 'काव्यांश आधारित आशय स्पष्टीकरण'],
  hin_s1: ['हरिहर काका — पारिवारिक स्वार्थ व महंत का शोषण', 'मूल्यपरक एवं दीर्घ उत्तरीय उत्तर'],
  hin_v1: ['संज्ञा, सर्वनाम, विशेषण व क्रियाविशेषण पदबंध पहचान', 'बोर्ड MCQ अभ्यास'],
  hin_v2: ['सरल, संयुक्त व मिश्र वाक्य रूपांतरण', 'आश्रित उपवाक्य के भेद'],
  hin_v3: ['तत्पुरुष, कर्मधारय, द्विगु, द्वंद्व व बहुव्रीहि समास विग्रह', 'समास पहचान अभ्यास'],

  // Skill / IT (402 etc.)
  it_pb1: ['Writer Styles & Document Templates', 'Table of Contents & Mail Merge'],
  it_pb2: ['Goal Seek, Solver & Subtotals', 'Macros & Sharing Spreadsheets'],
  it_pb3: ['Primary Key, Foreign Key & RDBMS Tables', 'SQL SELECT Queries & Forms/Reports'],
  it_pb4: ['Workplace Fire, Electrical & Ergonomic Safety', 'Emergency Evacuation Procedures'],
};

export function getSuggestedTopicsForChapter(
  chapterId: string,
  chapterName: string
): string[] {
  const mapped = CHAPTER_CORE_TOPICS_MAP[chapterId];
  if (mapped && mapped.length > 0) return mapped;
  return [
    `${chapterName} — Core NCERT Concepts`,
    `${chapterName} — PYQs & Competency Practice`,
  ];
}
