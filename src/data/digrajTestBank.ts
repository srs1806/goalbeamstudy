import { QuizQuestion } from '../types/tracker';

export type DigrajSstStream = 'all' | 'history' | 'geography' | 'civics' | 'economics';

export interface DigrajTestQuestion extends QuizQuestion {
  stream: Exclude<DigrajSstStream, 'all'>;
  chapterId: string;
  chapterName: string;
}

export const DIGRAJ_STREAM_OPTIONS: Array<{
  key: DigrajSstStream;
  label: string;
  description: string;
}> = [
  {
    key: 'all',
    label: 'All 4 SST Books (Mixed DSR Test)',
    description: 'History + Geography + Political Science + Economics board mix',
  },
  {
    key: 'history',
    label: 'History (India & Contemporary World-II)',
    description: 'Nationalism in Europe, India, Global World & Print Culture',
  },
  {
    key: 'geography',
    label: 'Geography (Contemporary India-II)',
    description: 'Resources, Forests, Water, Agriculture, Minerals & Manufacturing',
  },
  {
    key: 'civics',
    label: 'Political Science (Democratic Politics-II)',
    description: 'Power Sharing, Federalism, Gender/Caste, Parties & Outcomes',
  },
  {
    key: 'economics',
    label: 'Economics (Understanding Economic Dev.)',
    description: 'Development, Sectors, Money & Credit, Globalisation',
  },
];

export const DIGRAJ_SST_TEST_BANK: DigrajTestQuestion[] = [
  // ================= HISTORY =================
  {
    id: 'dsr-h-1',
    stream: 'history',
    chapterId: 'sst_hist_1',
    chapterName: 'The Rise of Nationalism in Europe',
    question: 'Who remarked "When France sneezes, the rest of Europe catches cold" following the July Revolution of 1830?',
    options: [
      'Giuseppe Mazzini',
      'Duke Metternich',
      'Otto von Bismarck',
      'Napoleon Bonaparte',
    ],
    correctIndex: 1,
    explanation: 'Austrian Chancellor Duke Metternich made this famous remark because liberal upheavals in France triggered nationalist revolts across Belgium, Poland, and Italy.',
    topicTag: 'Age of Revolutions 1830-1848',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-h-2',
    stream: 'history',
    chapterId: 'sst_hist_1',
    chapterName: 'The Rise of Nationalism in Europe',
    question: 'Which custom union formed in 1834 at the initiative of Prussia abolished tariff barriers and reduced currencies from over thirty to two?',
    options: [
      'Zollverein',
      'Carbonari',
      'Young Italy',
      'Frankfurt Parliament',
    ],
    correctIndex: 0,
    explanation: 'Zollverein (formed in 1834) unified German economic interests by removing internal tariff walls and standardising currency.',
    topicTag: 'Economic Nationalism & Unification',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-h-3',
    stream: 'history',
    chapterId: 'sst_hist_2',
    chapterName: 'Nationalism in India',
    question: 'At which Congress session was the Non-Cooperation programme finally adopted after intense debate over council elections?',
    options: [
      'Calcutta Session (September 1920)',
      'Nagpur Session (December 1920)',
      'Lahore Session (December 1929)',
      'Madras Session (1927)',
    ],
    correctIndex: 1,
    explanation: 'While a preliminary discussion happened in Calcutta (Sept 1920), a compromise was reached and Non-Cooperation was formally adopted at the Nagpur Session in December 1920.',
    topicTag: 'Non-Cooperation Adoption',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-h-4',
    stream: 'history',
    chapterId: 'sst_hist_2',
    chapterName: 'Nationalism in India',
    question: 'Which agreement signed in September 1932 gave Depressed Classes reserved seats in provincial and central legislative councils voted by the general electorate?',
    options: [
      'Gandhi-Irwin Pact',
      'Lucknow Pact',
      'Poona Pact',
      'Simla Agreement',
    ],
    correctIndex: 2,
    explanation: 'Dr. B.R. Ambedkar and Mahatma Gandhi signed the Poona Pact in September 1932 inside Yerwada Jail, providing reserved seats with a joint general electorate.',
    topicTag: 'Poona Pact 1932',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-h-5',
    stream: 'history',
    chapterId: 'sst_hist_5',
    chapterName: 'Print Culture and the Modern World',
    question: 'Why did the Roman Catholic Church begin maintaining an Index of Prohibited Books from 1558?',
    options: [
      'To promote scientific journals in vernacular languages',
      'To control heretical ideas and questioning of faith spread by print',
      'To encourage cheap penny chapbooks in London',
      'To subsidise Johann Gutenberg’s movable metal press',
    ],
    correctIndex: 1,
    explanation: 'Alarmed by Menocchio and Protestant critiques circulating widely in print, the Church imposed censorship through the Index of Prohibited Books in 1558.',
    topicTag: 'Print & Religious Debate',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-h-6',
    stream: 'history',
    chapterId: 'sst_hist_3',
    chapterName: 'The Making of a Global World',
    question: 'What was the devastating cattle disease that killed 90% of Africa’s cattle in the 1890s, forcing Africans into colonial wage labour?',
    options: [
      'Anthrax',
      'Rinderpest',
      'Foot-and-mouth plague',
      'Smallpox',
    ],
    correctIndex: 1,
    explanation: 'Rinderpest arrived in East Africa in the late 1880s via infected cattle imported for Italian troops and wiped out livelihoods across the continent.',
    topicTag: 'Pre-Modern & Colonial Trade Impact',
    difficulty: 'Easy',
  },

  // ================= GEOGRAPHY =================
  {
    id: 'dsr-g-1',
    stream: 'geography',
    chapterId: 'sst_geo_1',
    chapterName: 'Resources and Development',
    question: 'Which soil type develops deep cracks during hot weather (aiding aeration), has high clay content, and is ideal for growing cotton?',
    options: [
      'Alluvial Soil',
      'Laterite Soil',
      'Black (Regur) Soil',
      'Arid Soil',
    ],
    correctIndex: 2,
    explanation: 'Black soil (also called Regur soil) is rich in calcium carbonate, magnesium, and lime, retains moisture well, and is best suited for cotton cultivation in the Deccan plateau.',
    topicTag: 'Classification of Soils',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-g-2',
    stream: 'geography',
    chapterId: 'sst_geo_2',
    chapterName: 'Forest and Wildlife Resources',
    question: 'Under the Indian Wildlife (Protection) Act, 1972, which traditional conservation community in Rajasthan protected blackbucks, nilgai, and peacocks around their villages?',
    options: [
      'Chipko activists of Chamoli',
      'Bishnoi community',
      'Beej Bachao Andolan farmers',
      'Mundas of Chota Nagpur',
    ],
    correctIndex: 1,
    explanation: 'Around Bishnoi villages in Rajasthan, blackbucks (chinkara), nilgai, and peacocks live as integral members of the community without fear of harm.',
    topicTag: 'Community & Conservation',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-g-3',
    stream: 'geography',
    chapterId: 'sst_geo_3',
    chapterName: 'Water Resources',
    question: 'In semi-arid and arid regions of Rajasthan like Bikaner and Phalodi, underground rainwater storage tanks built inside courtyards are locally called:',
    options: [
      'Kuls or Guls',
      'Tankas',
      'Khadins',
      'Inundation Channels',
    ],
    correctIndex: 1,
    explanation: 'Tankas (underground tanks connected by pipes to sloping roofs) store Palar Pani (purest rainwater) for summer drinking water needs.',
    topicTag: 'Rainwater Harvesting',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-g-4',
    stream: 'geography',
    chapterId: 'sst_geo_4',
    chapterName: 'Agriculture',
    question: 'Which Kharif crop requires high temperature (above 25°C), high humidity, and annual rainfall above 100 cm, and is India’s leading staple food crop?',
    options: [
      'Wheat',
      'Gram',
      'Rice',
      'Mustard',
    ],
    correctIndex: 2,
    explanation: 'Rice is a Kharif crop requiring high temperature (>25°C), high humidity, and >100 cm rainfall (or assured canal/tubewell irrigation in Punjab & Haryana).',
    topicTag: 'Cropping Pattern & Major Crops',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-g-5',
    stream: 'geography',
    chapterId: 'sst_geo_5',
    chapterName: 'Minerals and Energy Resources',
    question: 'Which is the largest wind farm cluster in India, stretching from Nagercoil to Madurai?',
    options: [
      'Jaisalmer Wind Park, Rajasthan',
      'Muppandal Corridor, Tamil Nadu',
      'Lamba Wind Farm, Gujarat',
      'Satara Wind Cluster, Maharashtra',
    ],
    correctIndex: 1,
    explanation: 'Tamil Nadu hosts India’s largest wind farm cluster from Nagercoil to Madurai (including Muppandal), alongside key farms in Gujarat, Andhra Pradesh, and Maharashtra.',
    topicTag: 'Non-Conventional Energy Sources',
    difficulty: 'Hard',
  },
  {
    id: 'dsr-g-6',
    stream: 'geography',
    chapterId: 'sst_geo_6',
    chapterName: 'Manufacturing Industries',
    question: 'Why are most jute mills in India concentrated in West Bengal along a narrow belt on the banks of the Hugli river?',
    options: [
      'Presence of dry desert climate for curing jute yarn',
      'Proximity to jute-producing areas, inexpensive water transport, abundant water for retting, and Kolkata port',
      'Availability of bauxite and limestone deposits nearby',
      'Strict ban on cotton textile mills in eastern India',
    ],
    correctIndex: 1,
    explanation: 'The Hugli basin provides proximity to jute fields, cheap water transport, ample water for processing raw jute, affordable labour, and banking/port access via Kolkata.',
    topicTag: 'Agro-Based Industries',
    difficulty: 'Medium',
  },

  // ================= CIVICS =================
  {
    id: 'dsr-c-1',
    stream: 'civics',
    chapterId: 'sst_civ_1',
    chapterName: 'Power Sharing',
    question: 'Which constitutional step did Belgium adopt to prevent linguistic conflict between Dutch-speaking and French-speaking communities in Brussels?',
    options: [
      'Gave veto power only to the German-speaking minority',
      'Declared Dutch the sole official language across all regions',
      'Established a separate government for Brussels with equal representation for both communities',
      'Abolished state governments completely in 1970',
    ],
    correctIndex: 2,
    explanation: 'Even though Brussels has a French-speaking majority (80%), the French community accepted equal representation in Brussels because Dutch speakers accepted parity in the Central Government.',
    topicTag: 'Belgium Accommodation Model',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-c-2',
    stream: 'civics',
    chapterId: 'sst_civ_2',
    chapterName: 'Federalism',
    question: 'In India’s federal structure, subjects such as Computer Software and e-commerce that emerged after the Constitution was written fall under:',
    options: [
      'State List exclusively',
      'Concurrent List',
      'Residuary Subjects (Union Government legislates)',
      'Panchayati Raj List',
    ],
    correctIndex: 2,
    explanation: 'Subjects not included in any of the three lists (Union, State, Concurrent) are Residuary Subjects, on which the Union Government has legislative power.',
    topicTag: 'Division of Legislative Powers',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-c-3',
    stream: 'civics',
    chapterId: 'sst_civ_3',
    chapterName: 'Gender, Religion and Caste',
    question: 'What was the core objective of passing the Equal Remuneration Act, 1976 in India?',
    options: [
      'Reserving 33% seats in the Lok Sabha for women',
      'Providing equal wages to men and women for equal work',
      'Granting dual citizenship to overseas voters',
      'Regulating political party donations above Rs 20,000',
    ],
    correctIndex: 1,
    explanation: 'The Equal Remuneration Act, 1976 legally mandates equal wages for equal work regardless of gender, addressing wage discrimination.',
    topicTag: 'Gender Division & Legislation',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-c-4',
    stream: 'civics',
    chapterId: 'sst_civ_4',
    chapterName: 'Political Parties',
    question: 'Under the Anti-Defection Law in India, what happens if an elected MLA or MP switches to another political party after winning?',
    options: [
      'They automatically become Leader of the Opposition',
      'They lose their seat in the legislature',
      'Their party symbol is frozen by the Supreme Court',
      'They must pay a fine without losing membership',
    ],
    correctIndex: 1,
    explanation: 'The Constitutional amendment passed to prevent defection states that any MLA or MP changing parties will lose their legislative seat.',
    topicTag: 'Reforming Political Parties',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-c-5',
    stream: 'civics',
    chapterId: 'sst_civ_5',
    chapterName: 'Outcomes of Democracy',
    question: 'Why is a democratic government often considered slower than a non-democratic regime in taking day-to-day decisions, yet more acceptable in the long run?',
    options: [
      'It ignores parliamentary debates and citizen feedback',
      'It follows procedures and deliberation, making decisions transparent and legitimate',
      'It eliminates all economic inequalities within five years',
      'It bans opposition parties from questioning policies',
    ],
    correctIndex: 1,
    explanation: 'Democracy is based on deliberation and negotiation; while it may take more time, following procedures ensures decisions are both effective and widely accepted.',
    topicTag: 'Accountable & Legitimate Government',
    difficulty: 'Medium',
  },

  // ================= ECONOMICS =================
  {
    id: 'dsr-e-1',
    stream: 'economics',
    chapterId: 'sst_eco_1',
    chapterName: 'Development',
    question: 'Which criterion does the UNDP Human Development Report combine alongside Per Capita Income to compare countries?',
    options: [
      'Military Expenditure and Foreign Exchange Reserves',
      'Educational Levels (Literacy/Schooling) and Health Status (Life Expectancy)',
      'Total Industrial Output and Highway Length',
      'Stock Market Index and Tax Revenue',
    ],
    correctIndex: 1,
    explanation: 'UNDP’s Human Development Index (HDI) compares countries on educational levels, health status (life expectancy at birth), and per capita income (GNI).',
    topicTag: 'Human Development Report (UNDP)',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-e-2',
    stream: 'economics',
    chapterId: 'sst_eco_2',
    chapterName: 'Sectors of the Indian Economy',
    question: 'Why are only final goods and services counted when calculating a country’s Gross Domestic Product (GDP)?',
    options: [
      'Intermediate goods have zero market price',
      'The value of final goods already includes the value of all intermediate goods used',
      'Service sector output cannot be measured in rupees',
      'Only agricultural final goods enter export trade',
    ],
    correctIndex: 1,
    explanation: 'Counting intermediate goods separately would cause double-counting; the market value of a final product (e.g., biscuits) already incorporates flour, sugar, and oil.',
    topicTag: 'GDP & Double Counting',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-e-3',
    stream: 'economics',
    chapterId: 'sst_eco_3',
    chapterName: 'Money and Credit',
    question: 'How do Self-Help Groups (SHGs) help rural poor borrowers overcome the biggest barrier to taking bank loans?',
    options: [
      'By issuing government currency notes locally',
      'By providing collateral-free loans through collective savings and group guarantee',
      'By charging 50% monthly interest above moneylenders',
      'By forcing farmers to sell land to landlords',
    ],
    correctIndex: 1,
    explanation: 'Banks are willing to lend to women SHGs even without physical collateral because regular group savings and peer accountability assure timely repayment.',
    topicTag: 'Self-Help Groups (SHGs)',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-e-4',
    stream: 'economics',
    chapterId: 'sst_eco_4',
    chapterName: 'Globalisation and the Indian Economy',
    question: 'Which two factors have most rapidly stimulated the process of globalisation over the last three decades?',
    options: [
      'Higher import tariffs and manual typewriters',
      'Rapid improvements in transportation technology and Information & Communication Technology (ICT)',
      'Closure of Special Economic Zones and customs barriers',
      'Elimination of all multinational corporations',
    ],
    correctIndex: 1,
    explanation: 'Faster container shipping/air cargo and instant global ICT (internet, cloud telecom) dramatically lowered the cost and time of cross-border production and trade.',
    topicTag: 'Factors Enabling Globalisation',
    difficulty: 'Easy',
  },
];

export function buildDigrajTestSet(
  stream: DigrajSstStream,
  seedToken: string,
  limit = 10
): DigrajTestQuestion[] {
  const pool =
    stream === 'all'
      ? DIGRAJ_SST_TEST_BANK
      : DIGRAJ_SST_TEST_BANK.filter((q) => q.stream === stream);

  const hash = seedToken.split('').reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 9973, 7);
  const rotated = pool.map((item, idx) => ({
    item,
    order: (idx * 17 + hash) % 101,
  }));
  rotated.sort((a, b) => a.order - b.order);
  return rotated.slice(0, Math.min(limit, pool.length)).map((r, i) => ({
    ...r.item,
    id: `${r.item.id}-${seedToken.slice(-4)}-${i + 1}`,
  }));
}
