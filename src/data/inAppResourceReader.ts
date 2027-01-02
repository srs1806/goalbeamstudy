import { CLASS_10_SUBJECTS } from './chaptersData';
import { ResourceItem } from './resourcesData';
import { ZONE_CHAPTER_MAP, PRIORITY_ZONE_META } from './priorityZones';
import { Subject } from '../types/tracker';

import mapHistoryImg from '../assets/images/sst_map_history_nationalism_1797328575629.jpg';
import mapGeoDamsImg from '../assets/images/sst_map_geo_dams_soils_1797328577075.jpg';
import mapGeoMineralsImg from '../assets/images/sst_map_geo_minerals_energy_1797328579897.jpg';
import mapGeoIndustriesImg from '../assets/images/sst_map_geo_industries_ports_1797328577966.jpg';

export interface InAppReaderSection {
  heading: string;
  bullets: string[];
}

export interface InAppReaderQA {
  question: string;
  marks: string;
  answer: string;
}

export interface InAppReaderDocument {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  sourceLabel: string;
  subjectId?: string;
  year?: string;
  summary: string;
  sections: InAppReaderSection[];
  keyPointsOrDates?: string[];
  sampleQuestions?: InAppReaderQA[];
  markingTips?: string[];
  isMarkingScheme?: boolean;
  opensDigrajTest?: boolean;
  officialUrl?: string;
}

export interface SstMapVisualAtlasItem {
  id: string;
  title: string;
  subjectTag: string;
  marksLabel: string;
  imageSrc: string;
  summary: string;
  keyLocations: string[];
  examTips: string;
}

export const SST_VISUAL_MAP_ATLAS: SstMapVisualAtlasItem[] = [
  {
    id: 'atlas-history-nationalism',
    title: 'History: Nationalism in India (INC Sessions & Satyagraha Centres)',
    subjectTag: 'History · Ch 2',
    marksLabel: '2 Guaranteed Board Marks',
    imageSrc: mapHistoryImg,
    summary:
      'Complete Class 10 CBSE board map locator covering all three Indian National Congress sessions and five Satyagraha / National Movement centres.',
    keyLocations: [
      'INC Sessions: Calcutta (Sep 1920), Nagpur (Dec 1920), Madras (1927)',
      'Champaran (Bihar) — Indigo Planters Satyagraha (1917)',
      'Kheda (Gujarat) — Peasant Satyagraha (1917)',
      'Ahmedabad (Gujarat) — Cotton Mill Workers Satyagraha (1918)',
      'Amritsar (Punjab) — Jallianwala Bagh Incident (13 April 1919)',
      'Dandi (Gujarat Coast) — Civil Disobedience Salt March (1930)',
    ],
    examTips:
      'In History map questions, names are already described in clues — check the exact state boundary (Gujarat has 3 separate pins: Kheda inland, Ahmedabad north-central, Dandi on southern coast).',
  },
  {
    id: 'atlas-geo-dams-soils',
    title: 'Geography Part 1: Major Soil Types & 8 Multipurpose River Dams',
    subjectTag: 'Geography · Ch 1 & 3',
    marksLabel: 'Water & Soil Map Items',
    imageSrc: mapGeoDamsImg,
    summary:
      'High-resolution Class 10 Geography reference showing India soil belts alongside the 8 official CBSE Water Resources dams from North to South.',
    keyLocations: [
      'Salal (Chenab, Jammu & Kashmir) & Bhakra Nangal (Satluj, Himachal / Punjab border)',
      'Tehri Dam (Bhagirathi, Uttarakhand) & Rana Pratap Sagar (Chambal, Rajasthan)',
      'Sardar Sarovar (Narmada, Gujarat) & Hirakud (Mahanadi, Odisha)',
      'Nagarjuna Sagar (Krishna, Telangana / Andhra Pradesh border)',
      'Tungabhadra Dam (Tungabhadra tributary, Karnataka)',
    ],
    examTips:
      'Remember Hirakud is in Odisha (east coast), Sardar Sarovar is on Narmada (west-flowing into Arabian Sea), and Salal is the northernmost pin in J&K.',
  },
  {
    id: 'atlas-geo-minerals-energy',
    title: 'Geography Part 2: Thermal, Nuclear Power Plants & Coal/Oil Fields',
    subjectTag: 'Geography · Ch 5',
    marksLabel: 'Minerals & Energy Map Items',
    imageSrc: mapGeoMineralsImg,
    summary:
      'Visual board map pinning CBSE Class 10 Thermal Power Stations, Nuclear Power Stations, Iron Ore belts, Coal Mines, and Oil Fields.',
    keyLocations: [
      'Nuclear Plants: Narora (UP), Kakrapara (Gujarat), Tarapur (Maharashtra), Kalpakkam (Tamil Nadu)',
      'Thermal Plants: Namrup (Assam), Singrauli (MP/UP border), Ramagundam (Telangana)',
      'Major Coal Mines: Jharia & Bokaro (Jharkhand), Raniganj (West Bengal), Talcher (Odisha), Neyveli (TN)',
      'Oil Fields: Digboi & Naharkatiya (Assam), Mumbai High & Bassein (Offshore Maharashtra), Kalol & Ankleshwar (Gujarat)',
    ],
    examTips:
      'Board examiners love pairing Narora (UP) vs Kalpakkam (coastal Tamil Nadu south of Chennai) and Digboi (far-east Assam).',
  },
  {
    id: 'atlas-geo-industries-ports',
    title: 'Geography Part 3: Steel Plants, Tech Parks, Sea Ports & Airports',
    subjectTag: 'Geography · Ch 6 & 7',
    marksLabel: 'Industries & Lifeline Ports',
    imageSrc: mapGeoIndustriesImg,
    summary:
      'Integrated Class 10 map covering Software Technology Parks, Iron & Steel centres, Major Sea Ports, and International Airports.',
    keyLocations: [
      'Software Tech Parks: Noida, Gandhinagar, Mumbai, Pune, Hyderabad, Bengaluru, Chennai, Thiruvananthapuram',
      'Major Sea Ports: Kandla (Deendayal), Mumbai, Marmagao, New Mangalore, Kochi, Tuticorin, Chennai, Vishakhapatnam, Paradip, Haldia',
      'International Airports: Amritsar (Raja Sansi), Delhi (IGI), Mumbai (CSIA), Chennai (Meenambakkam), Kolkata (Netaji), Hyderabad (RGIA)',
      'Iron & Steel Plants: Bokaro, Jamshedpur, Durgapur, Bhilai, Vijayanagar, Salem',
    ],
    examTips:
      'Distinguish carefully between Haldia (port near Kolkata on Hooghly delta) vs Paradip (Odisha coast) vs Vishakhapatnam (deepest landlocked port in Andhra Pradesh).',
  },
];

export interface InAppOfficialPortalCard {
  id: string;
  title: string;
  tag: string;
  domain: string;
  url: string;
  desc: string;
  document: InAppReaderDocument;
}

export const IN_APP_OFFICIAL_PORTALS: InAppOfficialPortalCard[] = [
  {
    id: 'portal-sqp-2026-27',
    title: 'SQP Table 2026-27',
    tag: 'CBSE Academic',
    domain: 'cbseacademic.nic.in',
    url: 'https://cbseacademic.nic.in/SQP_CLASSX_2026-27.html',
    desc: 'Official Class X Sample Papers & Marking Schemes',
    document: {
      id: 'portal-sqp-2026-27',
      title: 'CBSE Class X Sample Question Papers & Marking Scheme Blueprint (2026-27)',
      subtitle: 'Complete 80-Mark Theory + 20-Mark Internal Assessment Exam Architecture',
      badge: 'CBSE Academic · 2026-27',
      sourceLabel: 'Goalbeam In-App CBSE Academic Reader',
      year: '2026-27',
      summary:
        'Full 2026-27 CBSE Class 10 examination pattern across core subjects with section-wise mark allocation, 50% competency split, and marking scheme step-marking guidelines.',
      sections: [
        {
          heading: '2026-27 Question Paper Competency Breakdown (All Major Subjects)',
          bullets: [
            '50% Competency-Focused Questions: Case-based, source-based, assertion-reason, and situation-based MCQs.',
            '20% Select-Response Questions (MCQs): Section A 1-mark direct conceptual & Assertion-Reasoning questions.',
            '30% Constructed-Response Questions: Short Answer (2M & 3M) and Long Answer (5M) with step marking.',
          ],
        },
        {
          heading: 'Subject-Wise Section Blueprint (Theory 80 Marks · 3 Hours)',
          bullets: [
            'Mathematics (Standard 041 / Basic 241): Section A (20×1M MCQs), Section B (5×2M), Section C (6×3M), Section D (4×5M), Section E (3×4M Case Studies).',
            'Science (086): Section A (20×1M Objective + 4 Assertion-Reason), Section B (6×2M), Section C (7×3M), Section D (3×5M), Section E (3×4M Case-Based).',
            'Social Science (087): Section A (20×1M MCQs), Section B (4×2M), Section C (5×3M), Section D (4×5M), Section E (3×4M Case-Based), Section F (5M Map Work: 2M History + 3M Geo).',
          ],
        },
      ],
      markingTips: [
        'Write formula/theorem first in Maths — CBSE grants 0.5 to 1 step mark even if final arithmetic has a slip.',
        'Include balanced chemical equations and ray/circuit diagrams in Science 3M and 5M answers even when not explicitly asked.',
        'Write SST 3M answers in 3 crisp numbered bullet points with bold subheadings, and 5M answers in 5 points.',
      ],
    },
  },
  {
    id: 'portal-qb',
    title: 'CBSE Question Bank',
    tag: 'Competency',
    domain: 'cbseacademic.nic.in',
    url: 'https://cbseacademic.nic.in/qbclass10.html',
    desc: 'Official Class 10 Competency Question Bank Sets',
    document: {
      id: 'portal-qb',
      title: 'CBSE Class 10 Competency & Case-Study Question Bank (2026-27)',
      subtitle: 'Chapter-Aligned Higher-Order Thinking, Source-Based & Assertion-Reason Drills',
      badge: '50% Board Weightage',
      sourceLabel: 'Goalbeam In-App Competency Vault',
      year: '2026-27',
      summary:
        'High-weightage competency case studies and Assertion-Reason problems modeled directly on official CBSE Class X Question Bank volumes.',
      sections: [
        {
          heading: 'High-Frequency Competency Patterns',
          bullets: [
            'Assertion (A) & Reason (R): Check if both statements are independently true BEFORE checking whether R explains A.',
            'Maths Case Studies: Quadratic word problems (speed/stream/area), AP savings scenarios, Trigonometry heights & Surface Area combinations.',
            'Science Activity Inference: Identify gas evolved, precipitate color (PbI2 yellow, BaSO4 white), pH shifts, Ohm law V-I graph slope = 1/R.',
          ],
        },
      ],
      sampleQuestions: [
        {
          question: 'Assertion (A): Silver chloride turns grey in sunlight. Reason (R): Decomposition of silver chloride forms silver metal and chlorine gas.',
          marks: '1 Mark · Science Ch 1',
          answer: 'Both (A) and (R) are true and (R) is the correct explanation of (A). 2AgCl(s) --sunlight--> 2Ag(s) + Cl2(g) (Photolytic decomposition).',
        },
        {
          question: 'A wire of resistance R is stretched to double its length. What is its new resistance?',
          marks: '2 Marks · Science Electricity',
          answer: 'Volume remains constant, so A becomes A/2 while L becomes 2L. R_new = rho*(2L)/(A/2) = 4R.',
        },
        {
          question: 'Why did Mahatma Gandhi withdraw the Non-Cooperation Movement in February 1922?',
          marks: '3 Marks · SST History Ch 2',
          answer: 'Following the Chauri Chaura incident in Gorakhpur (UP) where a peaceful demonstration turned violent and 22 policemen died, Gandhiji felt satyagrahis needed proper training in non-violence.',
        },
      ],
    },
  },
  {
    id: 'portal-apq',
    title: 'Additional Practice Papers',
    tag: 'CBSE Academic',
    domain: 'cbseacademic.nic.in',
    url: 'https://cbseacademic.nic.in/additionalPQ.html',
    desc: 'CBSE Official Additional Practice Question Sets',
    document: {
      id: 'portal-apq',
      title: 'CBSE Additional Practice Questions (APQ Set 1 & Set 2 Guide)',
      subtitle: 'Challenging Board-Level Questions Above Standard Textbook Exercises',
      badge: 'CBSE APQ Series',
      sourceLabel: 'Goalbeam In-App CBSE APQ Reader',
      year: '2026-27',
      summary:
        'CBSE Additional Practice Questions test conceptual depth beyond rote memorization — especially in Maths multi-step geometry, Science experimental setups, and SST source interpretation.',
      sections: [
        {
          heading: 'Top APQ Focus Areas Across Subjects',
          bullets: [
            'Mathematics: Tangents combined with trigonometry ratios, chord/sector areas in concentric circles, missing frequencies in grouped median tables.',
            'Science: Electrolytic refining polarity, carbon compound isomer chains + esterification tests, Mendel dihybrid phenotypic ratios (9:3:3:1).',
            'Social Science: Picture-based interpretation (Germania/Marianne allegory, Print revolution woodcuts), federal fiscal distribution & SHG credit traps.',
          ],
        },
      ],
      markingTips: [
        'For 4-mark Case-Based Questions, sub-part (iii) carries 2 marks with internal choice — read graph axes and units carefully.',
      ],
    },
  },
  {
    id: 'portal-ncert-books',
    title: 'NCERT Class 10 Textbooks',
    tag: 'Official Books',
    domain: 'ncert.nic.in',
    url: 'https://ncert.nic.in/textbook.php',
    desc: 'Chapter-wise official NCERT e-textbooks in all CBSE mediums',
    document: {
      id: 'portal-ncert-books',
      title: 'NCERT Class 10 Rationalized Textbooks Directory (English, Hindi & Urdu)',
      subtitle: 'Complete Chapter Coverage Across NCERT Core Books (2026-27 Syllabus)',
      badge: 'NCERT Rationalized',
      sourceLabel: 'Goalbeam In-App NCERT Textbook Companion',
      year: '2026-27',
      summary:
        'Master line-by-line NCERT readings, in-text orange/blue boxes, textbook activities, and back-exercise questions — 85%+ of CBSE board questions originate directly from NCERT lines.',
      sections: [
        {
          heading: 'Core NCERT Books Included in Class 10 CBSE',
          bullets: [
            'Mathematics (Code 041 / 241): 14 Rationalized Chapters (Real Numbers through Probability).',
            'Science (Code 086): 13 Rationalized Chapters covering Chemical Substances, World of Living, Natural Phenomena, Effects of Current & Natural Resources.',
            'Social Science (Code 087): India & Contemporary World-II (History), Contemporary India-II (Geography), Democratic Politics-II (Civics), Understanding Economic Development (Economics).',
            'English (First Flight & Footprints Without Feet), Hindi Course A (Kshitij-2 & Kritika-2) / Course B (Sparsh-2 & Sanchayan-2), and Urdu (Nawa-e-Urdu / Jaan Pahechan).',
          ],
        },
      ],
      markingTips: [
        'Never skip NCERT "Do You Know" boxes, Physics/Chemistry Lab Activities (e.g. heating FeSO4 crystals, litmus on dry HCl), and Economics data tables.',
      ],
    },
  },
  {
    id: 'portal-exemplar',
    title: 'NCERT Exemplar',
    tag: 'HOTS Problems',
    domain: 'ncert.nic.in',
    url: 'https://ncert.nic.in/exemplar-problems.php?ln=en',
    desc: 'Official NCERT Exemplar Problem & Solution Guides',
    document: {
      id: 'portal-exemplar',
      title: 'NCERT Exemplar Problems & Stepwise Solutions (Maths & Science)',
      subtitle: 'High-Order Thinking MCQs, Short Answers & Proof Derivations',
      badge: 'HOTS · Board Focus',
      sourceLabel: 'Goalbeam In-App NCERT Exemplar Reader',
      year: '2026-27',
      summary:
        'Essential high-yield Exemplar problem types that frequently appear verbatim in CBSE Class 10 Maths (Standard & Basic) and Science board papers.',
      sections: [
        {
          heading: 'Most Repeated Exemplar Questions in Boards',
          bullets: [
            'Maths Ch 1: Show that n^2 - 1 is divisible by 8 if n is an odd positive integer; prove irrationality of sqrt(p) + sqrt(q).',
            'Maths Ch 8 & 10: Prove trigonometric identities under root; prove angle between two tangents from external point is supplementary to angle at centre.',
            'Science Biology: Trace reflex arc path, double circulation blood oxygenation arrows, and why herbivores need a longer small intestine than carnivores.',
          ],
        },
      ],
      sampleQuestions: [
        {
          question: 'Why does dry HCl gas not change the colour of dry litmus paper whereas aqueous HCl turns blue litmus red?',
          marks: '2 Marks · Exemplar Science Ch 2',
          answer: 'Dry HCl gas cannot dissociate to produce H+(aq) / H3O+ ions in the absence of water. Acidic character is shown only when H+ ions exist in aqueous medium.',
        },
      ],
    },
  },
  {
    id: 'portal-curriculum',
    title: 'CBSE Class 10 Curriculum',
    tag: 'Syllabus 2026-27',
    domain: 'cbseacademic.nic.in',
    url: 'https://cbseacademic.nic.in/curriculum_2026.html',
    desc: 'Official subject-wise Class X syllabus & unit weightage',
    document: {
      id: 'portal-curriculum',
      title: 'CBSE Class X Official Curriculum & Unit Weightage (2026-27)',
      subtitle: 'Complete Unit-Wise Marks Distribution Across Core CBSE Subjects',
      badge: 'Official Weightage',
      sourceLabel: 'Goalbeam In-App CBSE Curriculum Blueprint',
      year: '2026-27',
      summary:
        'Official CBSE 2026-27 unit weightages so you allocate revision hours strictly by board mark value.',
      sections: [
        {
          heading: 'Mathematics (80 Marks Theory)',
          bullets: [
            'Unit I Number Systems: 6 Marks | Unit II Algebra: 20 Marks | Unit III Coordinate Geometry: 6 Marks',
            'Unit IV Geometry: 15 Marks | Unit V Trigonometry: 12 Marks | Unit VI Mensuration: 10 Marks | Unit VII Statistics & Probability: 11 Marks',
          ],
        },
        {
          heading: 'Science (80 Marks Theory)',
          bullets: [
            'Unit I Chemical Substances (Ch 1-4): 25 Marks | Unit II World of Living (Ch 5-8): 25 Marks',
            'Unit III Natural Phenomena (Ch 9-10): 12 Marks | Unit IV Effects of Current (Ch 11-12): 13 Marks | Unit V Natural Resources (Ch 13): 5 Marks',
          ],
        },
        {
          heading: 'Social Science (80 Marks Theory — 20 Marks Equal Split Per Book)',
          bullets: [
            'India & Contemporary World-II (History): 20 Marks (18 Theory + 2 Map)',
            'Contemporary India-II (Geography): 20 Marks (17 Theory + 3 Map)',
            'Democratic Politics-II (Civics): 20 Marks | Understanding Economic Development (Economics): 20 Marks',
          ],
        },
      ],
    },
  },
  {
    id: 'portal-pyq-10yr',
    title: '10-Yr Board PYQs',
    tag: 'Past Papers',
    domain: 'www.cbse.gov.in',
    url: 'https://www.cbse.gov.in/cbsenew/question-paper.html',
    desc: 'CBSE Past 10-Year Question Paper & Answer Archive',
    document: {
      id: 'portal-pyq-10yr',
      title: '10-Year CBSE Class 10 Previous Year Board Papers (PYQ Digest)',
      subtitle: 'Most Repeated Board Questions (2016–2026) With Crisp Key Points',
      badge: '10-Yr Red Zone PYQs',
      sourceLabel: 'Goalbeam In-App PYQ Digest',
      year: '2016-2026',
      summary:
        'Curated bank of repeatedly tested theorems, chemical reactions, biological processes, and SST board answers across 10 years of Delhi, All-India, and Foreign sets.',
      sections: [
        {
          heading: 'Guaranteed 5-Mark Repeat Themes',
          bullets: [
            'Maths: BPT (Thales Theorem) proof + rider; Median of grouped frequency with two missing unknowns x & y; Pair of linear equations stream/digit word problem.',
            'Science: Ohm law verification + series/parallel numeric circuit; Human nephron / excretory diagram + urine formation; Soap micelle cleansing action + homologous series.',
            'SST: Unification of Germany & Italy (Bismarck/Cavour/Garibaldi); Non-Cooperation in towns & countryside; Power sharing Belgium vs Sri Lanka; Functions of Political Parties & SHGs.',
          ],
        },
      ],
    },
  },
  {
    id: 'portal-topper-copies',
    title: 'Topper Model Copies',
    tag: 'Presentation',
    domain: 'www.cbse.gov.in',
    url: 'https://www.cbse.gov.in/cbsenew/model-answer.html',
    desc: 'Handwritten Merit Student Answer Sheet Playbook',
    document: {
      id: 'portal-topper-copies',
      title: 'CBSE 100/100 Topper Model Answer Sheet Playbook',
      subtitle: 'Exact Board Presentation Habits That Convert 92% Answers Into 100/100',
      badge: 'Merit Copy Rules',
      sourceLabel: 'Goalbeam In-App Topper Playbook',
      year: '2026-27',
      summary:
        'Examiners check hundreds of booklets a day — clean structure, underlined keywords, boxed answers, and well-labeled pencil diagrams win full marks rapidly.',
      sections: [
        {
          heading: '5 Habits From Official CBSE Merit Copies',
          bullets: [
            'Write Section Letter cleanly at top centre (e.g. SECTION - B) and leave two blank lines after every completed answer.',
            'Underline core NCERT keywords (e.g., "photolytic decomposition", "federal division of power", "collateral") with pencil.',
            'Box every final numerical value with proper SI units (cm^2, ohm, Ampere, Dioptre) in Maths and Physics.',
            'Present Science comparisons (e.g., Aerobic vs Anaerobic, Metals vs Non-metals) in a two-column ruled table.',
            'Write SST answers strictly in bullet points equal to the marks (3 points for 3M, 5 subheaded points for 5M).',
          ],
        },
      ],
    },
  },
  {
    id: 'portal-diksha',
    title: 'DIKSHA Portal',
    tag: 'Gov. of India',
    domain: 'diksha.gov.in',
    url: 'https://diksha.gov.in/',
    desc: 'Experiential Learning, NCERT Labs & Board Viva Companion',
    document: {
      id: 'portal-diksha',
      title: 'DIKSHA Experiential Activities & Lab Practical Guide (Class 10)',
      subtitle: 'CBSE 20-Mark Internal Assessment, Lab Activities & Portfolio Ready Reckoner',
      badge: 'Internal 20/20 Marks',
      sourceLabel: 'Goalbeam In-App DIKSHA Companion',
      year: '2026-27',
      summary:
        'Step-by-step summary of CBSE Class 10 Science lab experiments, Maths lab activities, and SST project guidelines for scoring full 20/20 internal marks.',
      sections: [
        {
          heading: 'Key Lab Practicals Tested in MCQs & Internal Assessment',
          bullets: [
            'pH testing using universal indicator paper (HCl ~1-2, NaOH ~13-14, ethanoic acid ~3-4, lemon ~2.2).',
            'Reactivity of Zn, Fe, Cu, Al with ZnSO4, FeSO4, CuSO4, Al2(SO4)3 — colour change observations.',
            'Refraction through glass slab (angle of incidence = angle of emergence, lateral displacement) & tracing focal length of convex lens / concave mirror.',
            'Stomata temporary mount preparation using safranin stain & glycerine.',
          ],
        },
      ],
    },
  },
  {
    id: 'portal-epathshala',
    title: 'ePathshala Portal',
    tag: 'NCERT Digital',
    domain: 'epathshala.ncert.gov.in',
    url: 'https://epathshala.ncert.gov.in/',
    desc: 'Official NCERT e-Textbooks, Flipbooks & Audio-Visual Resources',
    document: {
      id: 'portal-epathshala',
      title: 'ePathshala Official NCERT Digital Books & Flipbooks (Class 10)',
      subtitle: 'Ministry of Education & NCERT Free Digital Textbook Archive',
      badge: 'NCERT Official',
      sourceLabel: 'Goalbeam Official Portal Guide',
      year: '2026-27',
      summary:
        'Access official NCERT e-textbooks, interactive flipbooks, and QR-linked audio-visual learning resources directly on ePathshala.',
      sections: [
        {
          heading: 'What You Can Access on ePathshala',
          bullets: [
            'Complete Class 10 NCERT textbooks in English, Hindi, and Urdu mediums.',
            'Chapter-wise downloadable PDFs and interactive flipbooks for Maths, Science, SST, English, Hindi & Urdu.',
            'Audio-visual explainers and e-resources curated by NCERT.',
          ],
        },
      ],
      officialUrl: 'https://epathshala.ncert.gov.in/',
    },
  },
];

export function buildPriorityZoneBlueprintDocument(): InAppReaderDocument {
  const targetSubjects = ['science', 'maths', 'sst', 'english', 'hindi_b', 'marathi', 'it_402'];
  const sections: InAppReaderSection[] = [];

  for (const subId of targetSubjects) {
    const sub = CLASS_10_SUBJECTS.find((s) => s.id === subId);
    if (!sub) continue;
    const allChapters = sub.groups.flatMap((g) => g.chapters);
    const red = allChapters.filter((c) => (c.priorityZone || ZONE_CHAPTER_MAP[c.id]) === 'red');
    const yellow = allChapters.filter((c) => (c.priorityZone || ZONE_CHAPTER_MAP[c.id]) === 'yellow');
    const green = allChapters.filter((c) => (c.priorityZone || ZONE_CHAPTER_MAP[c.id]) === 'green');
    if (red.length + yellow.length + green.length === 0) continue;

    sections.push({
      heading: `${sub.name} (Code ${sub.code}) — Priority Zone Split`,
      bullets: [
        `RED ZONE (${PRIORITY_ZONE_META.red.weightageLabel}): ${red.length ? red.map((c) => `Ch ${c.no} ${c.name}`).join(' · ') : 'Mapped in PDF sheet'}`,
        `YELLOW ZONE (${PRIORITY_ZONE_META.yellow.weightageLabel}): ${yellow.length ? yellow.map((c) => `Ch ${c.no} ${c.name}`).join(' · ') : 'Mapped in PDF sheet'}`,
        `GREEN ZONE (${PRIORITY_ZONE_META.green.weightageLabel}): ${green.length ? green.map((c) => `Ch ${c.no} ${c.name}`).join(' · ') : 'Mapped in PDF sheet'}`,
      ],
    });
  }

  return {
    id: 'priority-zone-blueprint',
    title: 'Class 10 Priority Zone Blueprint (Red · Yellow · Green)',
    subtitle: '7-Subject Revision Order: Science, Maths, SST, English, Hindi B, Marathi & IT 402',
    badge: 'Board Strategy Blueprint',
    sourceLabel: 'Goalbeam In-App Strategy Reader',
    year: '2026-27',
    summary:
      'Complete 7-subject chapter matrix organizing Class 10 chapters strictly into Red Zone (core priority), Yellow Zone (steady priority), and Green Zone (quick wins).',
    sections,
    markingTips: [
      'Start every subject by finishing Red Zone NCERT + 10-Year PYQs first — they anchor the core board weightage.',
      'Use Green Zone chapters during lighter evening sessions to lock guaranteed full marks rapidly.',
    ],
  };
}

export function buildSubjectSyllabusDocument(subject: Subject): InAppReaderDocument {
  const sections: InAppReaderSection[] = subject.groups.map((grp) => ({
    heading: grp.name || `${subject.name} Chapters`,
    bullets: grp.chapters.map((ch) => {
      const zone = ch.priorityZone || ZONE_CHAPTER_MAP[ch.id] || (ch.highYield ? 'red' : undefined);
      const zoneTag = zone ? ` [${PRIORITY_ZONE_META[zone].shortLabel}]` : '';
      return `Chapter ${ch.no}: ${ch.name}${zoneTag}`;
    }),
  }));

  const totalChapters = subject.groups.reduce((sum, g) => sum + g.chapters.length, 0);

  return {
    id: `syllabus-${subject.id}`,
    title: `${subject.name} (Code ${subject.code}) — Official CBSE Class 10 Syllabus`,
    subtitle: `2026-27 Rationalized Unit Structure · ${totalChapters} Chapters`,
    badge: `CBSE Code ${subject.code}`,
    sourceLabel: 'Goalbeam In-App CBSE Syllabus Viewer',
    subjectId: subject.id,
    year: '2026-27',
    summary: `Complete rationalized CBSE Class 10 syllabus structure for ${subject.name} (Code ${subject.code}), with board weightage zones and exam preparation checkpoints.`,
    sections,
    markingTips: [
      'Complete compulsory NCERT exercises and back-questions for every chapter first before moving to PYQs.',
      'Focus extra revision time on chapters tagged [Red Zone] before full sample paper practice.',
    ],
  };
}

export function buildInAppDocumentFromResource(
  res: ResourceItem,
  variant: 'primary' | 'ms' | 'portal' = 'primary'
): InAppReaderDocument {
  const sub = CLASS_10_SUBJECTS.find((s) => s.id === res.subjectId);
  const subChapters = sub ? sub.groups.flatMap((g) => g.chapters) : [];

  const titleSuffix =
    variant === 'ms'
      ? ' — Answers & Marking Scheme'
      : variant === 'portal'
      ? ' — Official CBSE Source Guide'
      : '';

  const redChapters = subChapters.filter((c) => ZONE_CHAPTER_MAP[c.id] === 'red');
  const otherChapters = subChapters.filter((c) => ZONE_CHAPTER_MAP[c.id] !== 'red');

  const sections: InAppReaderSection[] = [];

  if (variant === 'ms') {
    sections.push({
      heading: 'Step-by-Step Board Marking Scheme & Evaluation Rules',
      bullets: [
        'Objective / Assertion-Reason (1M each): Write both the option letter and exact statement concisely.',
        '2-Mark & 3-Mark Constructed Answers: Highlight core technical/NCERT terms; each distinct point earns 0.5–1 mark.',
        '5-Mark Long Answers & Numericals: Always begin with given data, standard formula/law, step-by-step substitution, and a boxed final unit answer.',
      ],
    });
  } else if (variant === 'portal') {
    sections.push({
      heading: `Official CBSE / NCERT Source Summary (${res.source})`,
      bullets: [
        `Document Pack: ${res.title}`,
        `Academic Session: ${res.year || res.updatedDateLabel || '2026-27 CBSE Standard'}`,
        `Recommended Use: Read alongside your CBSE Class 10 Chapters checklist and mark NCERT/PYQ progress directly inside Goalbeam.`,
      ],
    });
  } else {
    sections.push({
      heading: 'Core Study Overview & Board Focus',
      bullets: [
        res.description || `${res.title} — verified CBSE Class 10 study pack prepared for quick in-app revision.`,
        sub
          ? `Covers ${sub.name} (Code ${sub.code}) across ${subChapters.length} CBSE Class 10 chapters.`
          : 'Aligned with official 2026-27 CBSE Class 10 curriculum and board examination marking rules.',
        'All notes, important questions, and exam tips can be printed or saved offline directly via the Print / Save PDF button.',
      ],
    });
  }

  if (subChapters.length > 0) {
    sections.push({
      heading: `${sub?.name} — High-Priority & Full Chapter Coverage`,
      bullets: [
        ...(redChapters.length > 0
          ? [
              `Must-Master High-Weightage Chapters: ${redChapters
                .map((c) => `Ch ${c.no} ${c.name}`)
                .join(' · ')}`,
            ]
          : []),
        ...subChapters
          .slice(0, 8)
          .map((c) => {
            const z = c.priorityZone || ZONE_CHAPTER_MAP[c.id] || (c.highYield ? 'red' : undefined);
            return `Ch ${c.no}: ${c.name}${z ? ` (${PRIORITY_ZONE_META[z].shortLabel})` : ''}`;
          }),
        ...(otherChapters.length > 8
          ? [`+ ${subChapters.length - 8} additional chapters included in complete curriculum coverage.`]
          : []),
      ],
    });
  }

  const sampleQuestions: InAppReaderQA[] =
    res.subjectId === 'maths'
      ? [
          {
            question: 'State the relationship between HCF, LCM, and product of two positive integers a and b.',
            marks: '1–2 Marks · Real Numbers',
            answer: 'HCF(a, b) × LCM(a, b) = a × b. Note: Holds strictly for two numbers, not automatically for three.',
          },
          {
            question: 'Write the discriminant condition for real and equal roots of ax^2 + bx + c = 0.',
            marks: '2 Marks · Quadratic Equations',
            answer: 'D = b^2 - 4ac = 0 yields two real and equal roots: x = -b / (2a).',
          },
        ]
      : res.subjectId === 'science'
      ? [
          {
            question: 'Write the balanced chemical equation when ferrous sulphate crystals are strongly heated.',
            marks: '2–3 Marks · Ch 1',
            answer: '2FeSO4(s) --heat--> Fe2O3(s) [reddish brown] + SO2(g) + SO3(g) [smell of burning sulphur].',
          },
          {
            question: 'Draw/state the mirror formula and linear magnification relation for spherical mirrors.',
            marks: '2 Marks · Ch 9 Light',
            answer: '1/f = 1/v + 1/u ; m = h_i / h_o = -v / u. Follow New Cartesian Sign Convention strictly.',
          },
        ]
      : res.subjectId === 'sst'
      ? [
          {
            question: 'Why did the Non-Cooperation Movement gradually slow down in the cities?',
            marks: '3 Marks · History Ch 2',
            answer: '1. Khadi cloth was more expensive than mass-produced British mill cloth.\n2. Alternative Indian schools and colleges were slow to be set up, so students and teachers returned to government institutions.',
          },
          {
            question: 'Distinguish between Organized and Unorganized sectors of employment.',
            marks: '3–5 Marks · Economics Ch 2',
            answer: 'Organized sector follows government rules (Factories Act, Minimum Wages), offers job security, paid leave & medical benefits; Unorganized sector lacks fixed hours, paid leave, and formal security.',
          },
        ]
      : [
          {
            question: `How should you structure ${sub?.name || 'Class 10'} board answers for full marks?`,
            marks: 'Exam Strategy · 3–5 Marks',
            answer: 'Lead with key NCERT definitions/keywords, support with accurate examples or textbook textual evidence, and keep paragraphs crisp.',
          },
        ];

  return {
    id: `${res.id}-${variant}`,
    title: `${res.title}${titleSuffix}`,
    subtitle: `${res.badge} · ${res.source}`,
    badge: res.badge,
    sourceLabel: 'Goalbeam In-App Resource Reader',
    subjectId: res.subjectId,
    year: res.year || res.updatedDateLabel,
    summary:
      res.description ||
      `${res.title} organized for direct reading inside Goalbeam without external website redirects.`,
    sections,
    sampleQuestions,
    markingTips: [
      'Highlight core NCERT terms and stick strictly to CBSE word limits and unit conventions.',
      'Use Print / Save PDF above to export an offline study copy anytime.',
    ],
    isMarkingScheme: variant === 'ms',
    opensDigrajTest: res.category === 'digraj_singh_rajput',
    officialUrl:
      variant === 'ms'
        ? res.markingSchemeUrl || res.url
        : variant === 'portal'
        ? res.officialPortalUrl || res.url
        : res.url,
  };
}
