import type { QuizQuestion, QuizSourceLink } from '../types/tracker';

export type DigrajSstStream = 'all' | 'history' | 'geography' | 'civics' | 'economics';

export interface DigrajTestQuestion extends QuizQuestion {
  stream: Exclude<DigrajSstStream, 'all'>;
  chapterId: string;
  chapterName: string;
}

export function normalizeDigrajChapterId(chId: string): string {
  const clean = (chId || '').trim().toLowerCase();
  if (clean.startsWith('sst_civ_')) {
    return clean.replace('sst_civ_', 'sst_pol_');
  }
  return clean;
}

export function getStreamForSstChapterId(
  chId: string
): Exclude<DigrajSstStream, 'all'> | null {
  const clean = normalizeDigrajChapterId(chId);
  if (clean.startsWith('sst_hist_')) return 'history';
  if (clean.startsWith('sst_geo_')) return 'geography';
  if (clean.startsWith('sst_pol_')) return 'civics';
  if (clean.startsWith('sst_eco_')) return 'economics';
  return null;
}

export const DIGRAJ_OFFICIAL_SOURCES: QuizSourceLink[] = [
  {
    title: 'MCQs With DSR — Digraj Singh Rajput Official Test Series',
    uri: 'https://digrajsinghrajput.com/test-series',
  },
  {
    title: 'Digraj Singh Rajput — Class 10 SST Study Materials & Notes',
    uri: 'https://digrajsinghrajput.com/study-materials',
  },
  {
    title: 'NCERT Official Class 10 Social Science Textbooks',
    uri: 'https://ncert.nic.in/textbook.php',
  },
];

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
    description: 'Nationalism in Europe, India, Global World, Industrialisation & Print Culture',
  },
  {
    key: 'geography',
    label: 'Geography (Contemporary India-II)',
    description: 'Resources, Forests, Water, Agriculture, Minerals, Industries & Lifelines',
  },
  {
    key: 'civics',
    label: 'Political Science (Democratic Politics-II)',
    description: 'Power Sharing, Federalism, Gender/Caste, Parties & Outcomes',
  },
  {
    key: 'economics',
    label: 'Economics (Understanding Economic Dev.)',
    description: 'Development, Sectors, Money & Credit, Globalisation & Consumer Rights',
  },
];

export const DIGRAJ_SST_TEST_BANK: DigrajTestQuestion[] = [
  // ================= HISTORY (Ch 1–5) =================
  // Chapter 1: The Rise of Nationalism in Europe (sst_hist_1)
  {
    id: 'dsr-h1-1',
    stream: 'history',
    chapterId: 'sst_hist_1',
    chapterName: 'The Rise of Nationalism in Europe',
    question:
      'Who remarked "When France sneezes, the rest of Europe catches cold" following the July Revolution of 1830?',
    options: [
      'Giuseppe Mazzini',
      'Duke Metternich',
      'Otto von Bismarck',
      'Napoleon Bonaparte',
    ],
    correctIndex: 1,
    explanation:
      'Austrian Chancellor Duke Metternich made this famous remark because liberal upheavals in France triggered nationalist revolts across Belgium, Poland, and Italy.',
    topicTag: 'Age of Revolutions 1830–1848',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-h1-2',
    stream: 'history',
    chapterId: 'sst_hist_1',
    chapterName: 'The Rise of Nationalism in Europe',
    question:
      'Which customs union formed in 1834 at the initiative of Prussia abolished tariff barriers and reduced currencies from over thirty to two?',
    options: ['Zollverein', 'Carbonari', 'Young Italy', 'Frankfurt Parliament'],
    correctIndex: 0,
    explanation:
      'Zollverein (formed in 1834) unified German economic interests by removing internal tariff walls and standardising currency.',
    topicTag: 'Economic Nationalism & Unification',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-h1-3',
    stream: 'history',
    chapterId: 'sst_hist_1',
    chapterName: 'The Rise of Nationalism in Europe',
    question:
      'Who among the following formed the secret society "Young Italy" in Marseilles to achieve Italian unification?',
    options: [
      'Count Camillo de Cavour',
      'Giuseppe Mazzini',
      'Otto von Bismarck',
      'Duke Metternich',
    ],
    correctIndex: 1,
    explanation:
      'Giuseppe Mazzini founded Young Italy in Marseilles (1831) and Young Europe in Berne (1833) to champion unitary democratic republics.',
    topicTag: 'Unification of Italy',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-h1-4',
    stream: 'history',
    chapterId: 'sst_hist_1',
    chapterName: 'The Rise of Nationalism in Europe',
    question:
      'In Frédéric Sorrieu’s 1848 series of four prints, what do the shattered remains of absolutist institutions in the foreground symbolise?',
    options: [
      'Return of feudal taxation across Europe',
      'Victory of democratic and social republics over autocratic monarchies',
      'Expansion of British maritime colonies',
      'Establishment of conservative Congress of Vienna',
    ],
    correctIndex: 1,
    explanation:
      'The shattered crowns and sceptres represent the end of absolutist monarchies as nations march under the banner of Liberty and Fraternity.',
    topicTag: 'Sorrieu’s Utopian Vision',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-h1-5',
    stream: 'history',
    chapterId: 'sst_hist_1',
    chapterName: 'The Rise of Nationalism in Europe',
    question:
      'Which allegory became the symbol of the German nation, wearing a crown of oak leaves representing heroism?',
    options: ['Marianne', 'Germania', 'Britannia', 'La Patrie'],
    correctIndex: 1,
    explanation:
      'Germania was the female allegory of Germany; her crown of oak leaves symbolised German heroism, while the breastplate with eagle stood for strength.',
    topicTag: 'Visualising the Nation',
    difficulty: 'Easy',
  },

  // Chapter 2: Nationalism in India (sst_hist_2)
  {
    id: 'dsr-h2-1',
    stream: 'history',
    chapterId: 'sst_hist_2',
    chapterName: 'Nationalism in India',
    question:
      'At which Congress session was the Non-Cooperation programme finally adopted after intense debate over council elections?',
    options: [
      'Calcutta Session (September 1920)',
      'Nagpur Session (December 1920)',
      'Lahore Session (December 1929)',
      'Madras Session (1927)',
    ],
    correctIndex: 1,
    explanation:
      'While a preliminary discussion happened in Calcutta (Sept 1920), a compromise was reached and Non-Cooperation was formally adopted at the Nagpur Session in December 1920.',
    topicTag: 'Non-Cooperation Adoption',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-h2-2',
    stream: 'history',
    chapterId: 'sst_hist_2',
    chapterName: 'Nationalism in India',
    question:
      'Which agreement signed in September 1932 gave Depressed Classes reserved seats in provincial and central legislative councils voted by the general electorate?',
    options: ['Gandhi-Irwin Pact', 'Lucknow Pact', 'Poona Pact', 'Simla Agreement'],
    correctIndex: 2,
    explanation:
      'Dr. B.R. Ambedkar and Mahatma Gandhi signed the Poona Pact in September 1932 inside Yerwada Jail, providing reserved seats with a joint general electorate.',
    topicTag: 'Poona Pact 1932',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-h2-3',
    stream: 'history',
    chapterId: 'sst_hist_2',
    chapterName: 'Nationalism in India',
    question:
      'In which Congress session was the historic resolution of "Purna Swaraj" (Complete Independence) formalised in December 1929?',
    options: ['Calcutta Session', 'Nagpur Session', 'Lahore Session', 'Madras Session'],
    correctIndex: 2,
    explanation:
      'Under the presidency of Jawaharlal Nehru at the Lahore Congress Session (Dec 1929), Purna Swaraj was declared and 26 January 1930 was celebrated as Independence Day.',
    topicTag: 'Civil Disobedience Movement',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-h2-4',
    stream: 'history',
    chapterId: 'sst_hist_2',
    chapterName: 'Nationalism in India',
    question:
      'Who led the peasant movement in Awadh alongside Jawaharlal Nehru and set up the Oudh Kisan Sabha in October 1920?',
    options: [
      'Alluri Sitaram Raju',
      'Baba Ramchandra',
      'C.R. Das',
      'Abdul Ghaffar Khan',
    ],
    correctIndex: 1,
    explanation:
      'Baba Ramchandra, a sanyasi who had been an indentured labourer in Fiji, led Awadh peasants against talukdars and begar, later forming Oudh Kisan Sabha with Nehru.',
    topicTag: 'Rebellion in the Countryside',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-h2-5',
    stream: 'history',
    chapterId: 'sst_hist_2',
    chapterName: 'Nationalism in India',
    question:
      'Why did Mahatma Gandhi call off the Non-Cooperation Movement in February 1922?',
    options: [
      'Signing of the Gandhi-Irwin Pact',
      'Violent clash at Chauri Chaura (Gorakhpur) where a police station was set on fire',
      'Passage of the Rowlatt Act by the Imperial Council',
      'Arrival of the Simon Commission in Bombay',
    ],
    correctIndex: 1,
    explanation:
      'Following the Chauri Chaura incident in Gorakhpur where peaceful demonstrators clashed violently with police, Gandhi halted the movement as satyagrahis needed training in non-violence.',
    topicTag: 'Calling Off Non-Cooperation',
    difficulty: 'Easy',
  },

  // Chapter 3: The Making of a Global World (sst_hist_3)
  {
    id: 'dsr-h3-1',
    stream: 'history',
    chapterId: 'sst_hist_3',
    chapterName: 'The Making of a Global World',
    question:
      'What was the devastating cattle disease that killed 90% of Africa’s cattle in the 1890s, forcing Africans into colonial wage labour?',
    options: ['Anthrax', 'Rinderpest', 'Foot-and-mouth plague', 'Smallpox'],
    correctIndex: 1,
    explanation:
      'Rinderpest arrived in East Africa in the late 1880s via infected cattle imported for Italian troops and wiped out livelihoods across the continent.',
    topicTag: 'Pre-Modern & Colonial Trade Impact',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-h3-2',
    stream: 'history',
    chapterId: 'sst_hist_3',
    chapterName: 'The Making of a Global World',
    question:
      'Which deadly disease carried by European conquerors proved the most powerful weapon in colonising the Americas in the 16th century?',
    options: ['Cholera', 'Smallpox', 'Malaria', 'Bubonic Plague'],
    correctIndex: 1,
    explanation:
      'Because indigenous Americans had been isolated for millennia, they lacked immunity against European smallpox germs, which decimated entire communities ahead of Spanish armies.',
    topicTag: 'Conquest, Disease & Trade',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-h3-3',
    stream: 'history',
    chapterId: 'sst_hist_3',
    chapterName: 'The Making of a Global World',
    question:
      'Why did the British government abolish the "Corn Laws" in the mid-19th century?',
    options: [
      'Farmers demanded higher tariffs on imported maize',
      'Industrialists and urban dwellers were unhappy with high food prices',
      'Railways refused to transport British wheat',
      'To ban food imports from North America',
    ],
    correctIndex: 1,
    explanation:
      'Unhappy with skyrocketing food prices caused by restrictions on corn imports, British industrialists and city dwellers forced Parliament to scrap the Corn Laws.',
    topicTag: 'A World Economy Takes Shape',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-h3-4',
    stream: 'history',
    chapterId: 'sst_hist_3',
    chapterName: 'The Making of a Global World',
    question:
      'What key evidence do historians cite to show that vibrant pre-modern trade and cultural exchange existed along the Silk Routes?',
    options: [
      'Steamship schedules between London and Mumbai',
      'Chinese pottery, Indian textiles/spices flowing west while gold and silver flowed from Europe to Asia',
      'Refrigerated meat ships linking Argentina and Europe',
      'Telegraph cables laid across the Atlantic',
    ],
    correctIndex: 1,
    explanation:
      'Long before the modern era, land and sea Silk Routes carried Chinese silk and pottery, Indian textiles and spices westward, and precious metals from Europe to Asia.',
    topicTag: 'Silk Routes Link the World',
    difficulty: 'Easy',
  },

  // Chapter 4: The Age of Industrialisation (sst_hist_4)
  {
    id: 'dsr-h4-1',
    stream: 'history',
    chapterId: 'sst_hist_4',
    chapterName: 'The Age of Industrialisation',
    question:
      'Who invented the Spinning Jenny in 1764 to speed up the spinning process in woollen and cotton production?',
    options: ['Richard Arkwright', 'James Hargreaves', 'James Watt', 'Matthew Boulton'],
    correctIndex: 1,
    explanation:
      'James Hargreaves devised the Spinning Jenny in 1764, enabling a single worker to turn several spindles simultaneously and speed up spinning.',
    topicTag: 'Pace of Industrial Change',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-h4-2',
    stream: 'history',
    chapterId: 'sst_hist_4',
    chapterName: 'The Age of Industrialisation',
    question:
      'Who were the paid servants appointed by the English East India Company to supervise weavers, collect supplies, and examine cloth quality?',
    options: ['Jobbers', 'Gomasthas', 'Sepoys', 'Mahajans'],
    correctIndex: 1,
    explanation:
      'To eliminate middlemen and establish direct control over weavers, the Company appointed paid supervisors called Gomasthas, who often clashed with village weavers.',
    topicTag: 'Gomasthas & Indian Weavers',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-h4-3',
    stream: 'history',
    chapterId: 'sst_hist_4',
    chapterName: 'The Age of Industrialisation',
    question:
      'What does the term "Proto-industrialisation" refer to in European economic history?',
    options: [
      'Large automated steam-powered factories in Manchester',
      'Widespread rural commercial production for an international market before factories existed',
      'State-owned railway workshops in the 20th century',
      'Post-1945 software assembly units',
    ],
    correctIndex: 1,
    explanation:
      'Even before factories dotted England and Europe, merchants moved to the countryside and got peasant households to produce goods for international markets — a phase called proto-industrialisation.',
    topicTag: 'Before the Industrial Revolution',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-h4-4',
    stream: 'history',
    chapterId: 'sst_hist_4',
    chapterName: 'The Age of Industrialisation',
    question:
      'What role did a "Jobber" play in late-19th and early-20th century Indian factories?',
    options: [
      'Audited export customs receipts at Bombay port',
      'Recruited workers from villages, helped them settle in cities, and lent money in crises',
      'Repaired imported Lancashire power looms',
      'Designed swadeshi newspaper advertisements',
    ],
    correctIndex: 1,
    explanation:
      'Industrialists usually employed a trusted old worker called a Jobber to recruit new workers from his village, arrange housing, and assist them in financial emergencies.',
    topicTag: 'Factories Come Up & Workers',
    difficulty: 'Medium',
  },

  // Chapter 5: Print Culture and the Modern World (sst_hist_5)
  {
    id: 'dsr-h5-1',
    stream: 'history',
    chapterId: 'sst_hist_5',
    chapterName: 'Print Culture and the Modern World',
    question:
      'Why did the Roman Catholic Church begin maintaining an Index of Prohibited Books from 1558?',
    options: [
      'To promote scientific journals in vernacular languages',
      'To control heretical ideas and questioning of faith spread by print',
      'To encourage cheap penny chapbooks in London',
      'To subsidise Johann Gutenberg’s movable metal press',
    ],
    correctIndex: 1,
    explanation:
      'Alarmed by Menocchio and Protestant critiques circulating widely in print, the Church imposed censorship through the Index of Prohibited Books in 1558.',
    topicTag: 'Print & Religious Debate',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-h5-2',
    stream: 'history',
    chapterId: 'sst_hist_5',
    chapterName: 'Print Culture and the Modern World',
    question:
      'Which religious reformer wrote the Ninety-Five Theses in 1517 criticising practices of the Roman Catholic Church, sparking the Protestant Reformation?',
    options: ['Erasmus', 'Martin Luther', 'Johann Gutenberg', 'Menocchio'],
    correctIndex: 1,
    explanation:
      'Martin Luther’s Ninety-Five Theses (1517) spread rapidly across Europe thanks to the printing press, leading to the Protestant Reformation.',
    topicTag: 'Print & the Reformation',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-h5-3',
    stream: 'history',
    chapterId: 'sst_hist_5',
    chapterName: 'Print Culture and the Modern World',
    question:
      'Who wrote "Amar Jiban" (1876), the first full-length autobiography published in the Bengali language?',
    options: ['Tarabai Shinde', 'Pandita Ramabai', 'Rashsundari Debi', 'Rokeya Hossein'],
    correctIndex: 2,
    explanation:
      'Rashsundari Debi, a young married girl in an orthodox East Bengal household, learnt to read in the secrecy of her kitchen and wrote "Amar Jiban" in 1876.',
    topicTag: 'Women & Print in India',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-h5-4',
    stream: 'history',
    chapterId: 'sst_hist_5',
    chapterName: 'Print Culture and the Modern World',
    question:
      'Which Act passed in 1878 empowered the British colonial government to censor reports and editorials in Indian-language newspapers?',
    options: [
      'Rowlatt Act',
      'Vernacular Press Act',
      'Ilbert Bill',
      'Arms Act',
    ],
    correctIndex: 1,
    explanation:
      'Modeled on the Irish Press Laws, the Vernacular Press Act of 1878 gave the government extensive rights to warn and confiscate presses printing seditious vernacular content.',
    topicTag: 'Print and Censorship',
    difficulty: 'Easy',
  },

  // ================= GEOGRAPHY (Ch 1–7) =================
  // Chapter 1: Resources and Development (sst_geo_1)
  {
    id: 'dsr-g1-1',
    stream: 'geography',
    chapterId: 'sst_geo_1',
    chapterName: 'Resources and Development',
    question:
      'Which soil type develops deep cracks during hot weather (aiding aeration), has high clay content, and is ideal for growing cotton?',
    options: ['Alluvial Soil', 'Laterite Soil', 'Black (Regur) Soil', 'Arid Soil'],
    correctIndex: 2,
    explanation:
      'Black soil (also called Regur soil) is rich in calcium carbonate, magnesium, and lime, retains moisture well, and is best suited for cotton cultivation in the Deccan plateau.',
    topicTag: 'Classification of Soils',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-g1-2',
    stream: 'geography',
    chapterId: 'sst_geo_1',
    chapterName: 'Resources and Development',
    question:
      'According to the National Forest Policy (1952) of India, what percentage of geographical area is considered essential for ecological balance?',
    options: ['21%', '33%', '45%', '15%'],
    correctIndex: 1,
    explanation:
      'India’s National Forest Policy (1952) set the target of 33% forest cover of total geographical area to maintain ecological stability.',
    topicTag: 'Land Use Pattern in India',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-g1-3',
    stream: 'geography',
    chapterId: 'sst_geo_1',
    chapterName: 'Resources and Development',
    question:
      'In the Chambal basin, deep channels cut into clayey soil by running water, making the land unfit for cultivation, are known as:',
    options: ['Sheet erosion', 'Ravines (Bad land)', 'Terrace farming', 'Shelter belts'],
    correctIndex: 1,
    explanation:
      'Gully erosion carves deep channels through clayey soils creating bad land; in the Chambal basin such eroded lands are specifically called ravines.',
    topicTag: 'Soil Erosion & Conservation',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-g1-4',
    stream: 'geography',
    chapterId: 'sst_geo_1',
    chapterName: 'Resources and Development',
    question:
      'Which international summit held in June 1992 in Brazil adopted Agenda 21 for achieving global sustainable development?',
    options: [
      'Kyoto Protocol',
      'Rio de Janeiro Earth Summit',
      'Paris Climate Accord',
      'Stockholm Conference',
    ],
    correctIndex: 1,
    explanation:
      'Over 100 heads of state met at the first International Earth Summit in Rio de Janeiro (1992) and endorsed the Declaration on Global Climatic Change and Agenda 21.',
    topicTag: 'Sustainable Development & Rio 1992',
    difficulty: 'Easy',
  },

  // Chapter 2: Forest and Wildlife Resources (sst_geo_2)
  {
    id: 'dsr-g2-1',
    stream: 'geography',
    chapterId: 'sst_geo_2',
    chapterName: 'Forest and Wildlife Resources',
    question:
      'Under the Indian Wildlife (Protection) Act, 1972, which traditional conservation community in Rajasthan protected blackbucks, nilgai, and peacocks around their villages?',
    options: [
      'Chipko activists of Chamoli',
      'Bishnoi community',
      'Beej Bachao Andolan farmers',
      'Mundas of Chota Nagpur',
    ],
    correctIndex: 1,
    explanation:
      'Around Bishnoi villages in Rajasthan, blackbucks (chinkara), nilgai, and peacocks live as integral members of the community without fear of harm.',
    topicTag: 'Community & Conservation',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-g2-2',
    stream: 'geography',
    chapterId: 'sst_geo_2',
    chapterName: 'Forest and Wildlife Resources',
    question:
      'Which category of forests is regarded as the most valuable as far as the conservation of forest and wildlife resources is concerned, covering more than half of India’s forest land?',
    options: [
      'Unclassed Forests',
      'Reserved Forests',
      'Protected Forests',
      'Sacred Groves',
    ],
    correctIndex: 1,
    explanation:
      'More than half of India’s total forest land has been declared Reserved Forests, which are most strictly protected for timber and wildlife conservation.',
    topicTag: 'Types & Distribution of Forests',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-g2-3',
    stream: 'geography',
    chapterId: 'sst_geo_2',
    chapterName: 'Forest and Wildlife Resources',
    question:
      'Which state was the first in India to pass an official resolution in 1988 for Joint Forest Management (JFM) involving local communities?',
    options: ['Madhya Pradesh', 'Odisha', 'Uttarakhand', 'Kerala'],
    correctIndex: 1,
    explanation:
      'Odisha passed the first formal resolution for Joint Forest Management (JFM) in 1988, partnering village institutions with the Forest Department to restore degraded forests.',
    topicTag: 'Joint Forest Management (JFM)',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-g2-4',
    stream: 'geography',
    chapterId: 'sst_geo_2',
    chapterName: 'Forest and Wildlife Resources',
    question:
      'In Sariska Tiger Reserve (Rajasthan), villagers fought against mining activities by citing which central legislation?',
    options: [
      'Environment Protection Act, 1986',
      'Indian Wildlife (Protection) Act, 1972',
      'Forest Rights Act, 2006',
      'Mines and Minerals Act, 1957',
    ],
    correctIndex: 1,
    explanation:
      'Villagers in Sariska successfully opposed mining inside tiger habitats by invoking the provisions of the Wildlife Protection Act, 1972.',
    topicTag: 'Wildlife Protection Efforts',
    difficulty: 'Medium',
  },

  // Chapter 3: Water Resources (sst_geo_3)
  {
    id: 'dsr-g3-1',
    stream: 'geography',
    chapterId: 'sst_geo_3',
    chapterName: 'Water Resources',
    question:
      'In semi-arid and arid regions of Rajasthan like Bikaner and Phalodi, underground rainwater storage tanks built inside courtyards are locally called:',
    options: ['Kuls or Guls', 'Tankas', 'Khadins', 'Inundation Channels'],
    correctIndex: 1,
    explanation:
      'Tankas (underground tanks connected by pipes to sloping roofs) store Palar Pani (purest rainwater) for summer drinking water needs.',
    topicTag: 'Rainwater Harvesting',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-g3-2',
    stream: 'geography',
    chapterId: 'sst_geo_3',
    chapterName: 'Water Resources',
    question:
      'Which ancient Indian state is the first in India to make rooftop rainwater harvesting structures compulsory for all houses across the state?',
    options: ['Rajasthan', 'Maharashtra', 'Tamil Nadu', 'Karnataka'],
    correctIndex: 2,
    explanation:
      'Tamil Nadu is the first state in India to legally mandate rooftop rainwater harvesting structures for every house, with provisions to punish defaulters.',
    topicTag: 'Compulsory Rainwater Harvesting',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-g3-3',
    stream: 'geography',
    chapterId: 'sst_geo_3',
    chapterName: 'Water Resources',
    question:
      'Who famously proclaimed multipurpose dams as the "Temples of Modern India"?',
    options: [
      'Mahatma Gandhi',
      'Jawaharlal Nehru',
      'Sardar Vallabhbhai Patel',
      'Dr. Rajendra Prasad',
    ],
    correctIndex: 1,
    explanation:
      'Jawaharlal Nehru proudly hailed dams as the "temples of modern India" because they would integrate agricultural/village development with rapid industrialisation.',
    topicTag: 'Multi-Purpose River Projects',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-g3-4',
    stream: 'geography',
    chapterId: 'sst_geo_3',
    chapterName: 'Water Resources',
    question:
      'What is the traditional "Bamboo Drip Irrigation System" practised for over 200 years in Meghalaya primarily used for?',
    options: [
      'Flooding paddy terraces in Assam',
      'Tapping stream and spring water via bamboo pipes to irrigate black pepper and betel leaf crops',
      'Storing snowmelt water in Ladakh',
      'Draining saline groundwater in Punjab',
    ],
    correctIndex: 1,
    explanation:
      'In Meghalaya, 18–20 litres of spring water entering a bamboo pipe network gets carried over hundreds of metres and drops smoothly to plant roots at 20–80 drops per minute.',
    topicTag: 'Bamboo Drip Irrigation',
    difficulty: 'Medium',
  },

  // Chapter 4: Agriculture (sst_geo_4)
  {
    id: 'dsr-g4-1',
    stream: 'geography',
    chapterId: 'sst_geo_4',
    chapterName: 'Agriculture',
    question:
      'Which Kharif crop requires high temperature (above 25°C), high humidity, and annual rainfall above 100 cm, and is India’s leading staple food crop?',
    options: ['Wheat', 'Gram', 'Rice', 'Mustard'],
    correctIndex: 2,
    explanation:
      'Rice is a Kharif crop requiring high temperature (>25°C), high humidity, and >100 cm rainfall (or assured canal/tubewell irrigation in Punjab & Haryana).',
    topicTag: 'Cropping Pattern & Major Crops',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-g4-2',
    stream: 'geography',
    chapterId: 'sst_geo_4',
    chapterName: 'Agriculture',
    question:
      'Which farming practice is known as "Milpa" in Mexico and Central America and "Jhumming" in North-Eastern India?',
    options: [
      'Intensive Subsistence Farming',
      'Primitive Subsistence (Slash-and-Burn) Agriculture',
      'Commercial Plantation Farming',
      'Mixed Cropping',
    ],
    correctIndex: 1,
    explanation:
      'Slash-and-burn agriculture is locally called Jhumming in North-East India, Milpa in Mexico, Roca in Brazil, and Ladang in Indonesia.',
    topicTag: 'Types of Farming',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-g4-3',
    stream: 'geography',
    chapterId: 'sst_geo_4',
    chapterName: 'Agriculture',
    question:
      'Which leguminous crop is the ONLY pulse that does NOT help restore soil fertility by fixing nitrogen from the air?',
    options: ['Tur (Arhar)', 'Moong', 'Urad', 'Masur'],
    correctIndex: 0,
    explanation:
      'All pulses except Arhar (Tur) help restore soil fertility through biological nitrogen fixation in root nodules, so they are grown in crop rotation.',
    topicTag: 'Pulses & Nitrogen Fixation',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-g4-4',
    stream: 'geography',
    chapterId: 'sst_geo_4',
    chapterName: 'Agriculture',
    question:
      'Which movement started by Vinoba Bhave at Pochampalli (Andhra Pradesh) is also known as the "Bloodless Revolution"?',
    options: [
      'Green Revolution',
      'Bhoodan-Gramdan Movement',
      'White Revolution',
      'Champaran Movement',
    ],
    correctIndex: 1,
    explanation:
      'Shri Ram Chandra Reddy offered 80 acres of land to 80 landless villagers when Vinoba Bhave spoke at Pochampalli; this voluntary Bhoodan-Gramdan movement is called the Bloodless Revolution.',
    topicTag: 'Bhoodan-Gramdan Movement',
    difficulty: 'Easy',
  },

  // Chapter 5: Minerals and Energy Resources (sst_geo_5)
  {
    id: 'dsr-g5-1',
    stream: 'geography',
    chapterId: 'sst_geo_5',
    chapterName: 'Minerals and Energy Resources',
    question:
      'Which is the largest wind farm cluster in India, stretching from Nagercoil to Madurai?',
    options: [
      'Jaisalmer Wind Park, Rajasthan',
      'Muppandal Corridor, Tamil Nadu',
      'Lamba Wind Farm, Gujarat',
      'Satara Wind Cluster, Maharashtra',
    ],
    correctIndex: 1,
    explanation:
      'Tamil Nadu hosts India’s largest wind farm cluster from Nagercoil to Madurai (including Muppandal), alongside key farms in Gujarat, Andhra Pradesh, and Maharashtra.',
    topicTag: 'Non-Conventional Energy Sources',
    difficulty: 'Hard',
  },
  {
    id: 'dsr-g5-2',
    stream: 'geography',
    chapterId: 'sst_geo_5',
    chapterName: 'Minerals and Energy Resources',
    question:
      'Which is the finest quality iron ore with very high iron content (up to 70%) and excellent magnetic properties especially valuable in the electrical industry?',
    options: ['Hematite', 'Magnetite', 'Limonite', 'Siderite'],
    correctIndex: 1,
    explanation:
      'Magnetite is the finest iron ore containing up to 70% iron and superior magnetic qualities, whereas Hematite (50–60% iron) is the most widely used industrial iron ore in quantity.',
    topicTag: 'Ferrous Minerals (Iron Ore)',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-g5-3',
    stream: 'geography',
    chapterId: 'sst_geo_5',
    chapterName: 'Minerals and Energy Resources',
    question:
      'In which type of rocks do "veins and lodes" occur, containing metallic minerals like tin, copper, zinc, and lead?',
    options: [
      'Sedimentary beds only',
      'Igneous and metamorphic rocks',
      'Alluvial placer sands',
      'Coral reef formations',
    ],
    correctIndex: 1,
    explanation:
      'In igneous and metamorphic rocks, minerals occur in cracks, crevices, faults or joints; smaller occurrences are called veins and larger ones are called lodes.',
    topicTag: 'Mode of Occurrence of Minerals',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-g5-4',
    stream: 'geography',
    chapterId: 'sst_geo_5',
    chapterName: 'Minerals and Energy Resources',
    question:
      'Kudremukh mines located in the Western Ghats of Karnataka are famous for which major export mineral?',
    options: ['Bauxite', 'Iron ore', 'Mica', 'Copper'],
    correctIndex: 1,
    explanation:
      'Kudremukh is a 100% export unit of iron ore in Karnataka, transported as slurry through a pipeline to a port near Mangaluru.',
    topicTag: 'Major Iron Ore Belts (Map Work)',
    difficulty: 'Easy',
  },

  // Chapter 6: Manufacturing Industries (sst_geo_6)
  {
    id: 'dsr-g6-1',
    stream: 'geography',
    chapterId: 'sst_geo_6',
    chapterName: 'Manufacturing Industries',
    question:
      'Why are most jute mills in India concentrated in West Bengal along a narrow belt on the banks of the Hugli river?',
    options: [
      'Presence of dry desert climate for curing jute yarn',
      'Proximity to jute-producing areas, inexpensive water transport, abundant water for retting, and Kolkata port',
      'Availability of bauxite and limestone deposits nearby',
      'Strict ban on cotton textile mills in eastern India',
    ],
    correctIndex: 1,
    explanation:
      'The Hugli basin provides proximity to jute fields, cheap water transport, ample water for processing raw jute, affordable labour, and banking/port access via Kolkata.',
    topicTag: 'Agro-Based Industries',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-g6-2',
    stream: 'geography',
    chapterId: 'sst_geo_6',
    chapterName: 'Manufacturing Industries',
    question:
      'Which industry is India’s ONLY self-reliant and complete value-chain industry — from raw material right up to the highest value-added products?',
    options: [
      'Automobile industry',
      'Textile industry',
      'Information Technology hardware industry',
      'Cement industry',
    ],
    correctIndex: 1,
    explanation:
      'The textile industry occupies a unique position in India because it is the only industry that is self-reliant and complete in the value chain (fibre → yarn → fabric → garments).',
    topicTag: 'Textile Industry Importance',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-g6-3',
    stream: 'geography',
    chapterId: 'sst_geo_6',
    chapterName: 'Manufacturing Industries',
    question:
      'Why is there a noticeable trend in recent decades for sugar mills to shift and concentrate in southern and western states, especially Maharashtra?',
    options: [
      'Shorter crushing season and frosty winters',
      'Cane produced there has higher sucrose content and cooler climate ensures a longer crushing season',
      'Absence of cooperative sector mills',
      'Lack of black soil in peninsular India',
    ],
    correctIndex: 1,
    explanation:
      'Sugarcane in Maharashtra and southern states has higher sucrose content, the cooler climate allows a longer crushing season, and cooperatives operate more successfully there.',
    topicTag: 'Sugar Industry Shift',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-g6-4',
    stream: 'geography',
    chapterId: 'sst_geo_6',
    chapterName: 'Manufacturing Industries',
    question:
      'What proportion of iron ore, coking coal, and limestone is approximately required to manufacture steel?',
    options: ['1 : 2 : 4', '4 : 2 : 1', '2 : 4 : 1', '3 : 1 : 2'],
    correctIndex: 1,
    explanation:
      'Iron ore, coking coal, and limestone are needed in the approximate ratio of 4 : 2 : 1 (plus small quantities of manganese to harden steel).',
    topicTag: 'Iron & Steel Industry',
    difficulty: 'Easy',
  },

  // Chapter 7: Lifelines of National Economy (Map & Overview) (sst_geo_7)
  {
    id: 'dsr-g7-1',
    stream: 'geography',
    chapterId: 'sst_geo_7',
    chapterName: 'Lifelines of National Economy (Map & Overview)',
    question:
      'Which port on the eastern coast of India is the deepest landlocked and well-protected port, famous for handling iron ore exports?',
    options: ['Haldia', 'Paradwip', 'Vishakhapatnam', 'Tuticorin'],
    correctIndex: 2,
    explanation:
      'Vishakhapatnam (Andhra Pradesh) is India’s deepest landlocked and well-protected seaport, a high-frequency CBSE Class 10 Map Work item.',
    topicTag: 'Major Seaports (Map Work)',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-g7-2',
    stream: 'geography',
    chapterId: 'sst_geo_7',
    chapterName: 'Lifelines of National Economy (Map & Overview)',
    question:
      'Which major port located in Kachchh (Gujarat) was the first port developed soon after Independence to ease trade volume on Mumbai port after Karachi port went to Pakistan?',
    options: ['Marmagao', 'Kandla (Deendayal Port)', 'New Mangalore', 'Kochi'],
    correctIndex: 1,
    explanation:
      'Kandla (now Deendayal Port) in Gujarat is a tidal port developed immediately after Independence to replace the loss of Karachi port and relieve Mumbai port.',
    topicTag: 'Major Seaports (Map Work)',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-g7-3',
    stream: 'geography',
    chapterId: 'sst_geo_7',
    chapterName: 'Lifelines of National Economy (Map & Overview)',
    question:
      'Identify the correct location of "Raja Sansi – Sri Guru Ram Das Ji International Airport" asked in CBSE Class 10 Geography Map Work:',
    options: ['Chandigarh', 'Amritsar', 'New Delhi', 'Lucknow'],
    correctIndex: 1,
    explanation:
      'Raja Sansi (Sri Guru Ram Das Ji) International Airport is located in Amritsar, Punjab — one of the key international airports tested in CBSE Map Work.',
    topicTag: 'International Airports (Map Work)',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-g7-4',
    stream: 'geography',
    chapterId: 'sst_geo_7',
    chapterName: 'Lifelines of National Economy (Map & Overview)',
    question:
      'Which two extreme cities are connected by the East-West Corridor of the Super Highways?',
    options: [
      'Kolkata and Mumbai',
      'Silchar (Assam) and Porbandar (Gujarat)',
      'Srinagar and Kanyakumari',
      'Guwahati and Ahmedabad',
    ],
    correctIndex: 1,
    explanation:
      'The North-South Corridor links Srinagar (J&K) to Kanyakumari (Tamil Nadu), while the East-West Corridor links Silchar (Assam) to Porbandar (Gujarat).',
    topicTag: 'Golden Quadrilateral & Corridors',
    difficulty: 'Easy',
  },

  // ================= CIVICS / POLITICAL SCIENCE (Ch 1–5) =================
  // Chapter 1: Power Sharing (sst_pol_1)
  {
    id: 'dsr-c1-1',
    stream: 'civics',
    chapterId: 'sst_pol_1',
    chapterName: 'Power Sharing',
    question:
      'Which constitutional step did Belgium adopt to prevent linguistic conflict between Dutch-speaking and French-speaking communities in Brussels?',
    options: [
      'Gave veto power only to the German-speaking minority',
      'Declared Dutch the sole official language across all regions',
      'Established a separate government for Brussels with equal representation for both communities',
      'Abolished state governments completely in 1970',
    ],
    correctIndex: 2,
    explanation:
      'Even though Brussels has a French-speaking majority (80%), the French community accepted equal representation in Brussels because Dutch speakers accepted parity in the Central Government.',
    topicTag: 'Belgium Accommodation Model',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-c1-2',
    stream: 'civics',
    chapterId: 'sst_pol_1',
    chapterName: 'Power Sharing',
    question:
      'Why is the "Community Government" in Belgium considered an innovative form of power sharing?',
    options: [
      'It gives veto power only to the military',
      'It is elected by people belonging to one language community (Dutch, French, or German) regardless of where they live',
      'It abolishes regional state governments completely',
      'It concentrates all cultural decisions in Brussels only',
    ],
    correctIndex: 1,
    explanation:
      'Belgium’s third tier of government — Community Government — handles cultural, educational, and language issues for each linguistic group.',
    topicTag: 'Belgian Power-Sharing Model',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-c1-3',
    stream: 'civics',
    chapterId: 'sst_pol_1',
    chapterName: 'Power Sharing',
    question:
      'Which Act passed in Sri Lanka in 1956 alienated Tamil-speaking citizens by recognising Sinhala as the only official language?',
    options: [
      'Official Languages Act of 1956',
      'Ceylon Independence Act',
      'Federal Autonomy Act',
      'Colombo Charter',
    ],
    correctIndex: 0,
    explanation:
      'In 1956, Sri Lanka passed an Act recognising Sinhala as the sole official language, disregarding Tamil and favouring Sinhala applicants in universities and government jobs.',
    topicTag: 'Majoritarianism in Sri Lanka',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-c1-4',
    stream: 'civics',
    chapterId: 'sst_pol_1',
    chapterName: 'Power Sharing',
    question:
      'Power shared among different organs of government (Legislature, Executive, Judiciary) placed at the same level is called:',
    options: [
      'Vertical division of power',
      'Horizontal distribution of power (Checks and Balances)',
      'Majoritarian power sharing',
      'Community power sharing',
    ],
    correctIndex: 1,
    explanation:
      'Horizontal power sharing places Legislature, Executive, and Judiciary at the same level so none exercises unlimited power, creating a system of checks and balances.',
    topicTag: 'Forms of Power Sharing',
    difficulty: 'Easy',
  },

  // Chapter 2: Federalism (sst_pol_2)
  {
    id: 'dsr-c2-1',
    stream: 'civics',
    chapterId: 'sst_pol_2',
    chapterName: 'Federalism',
    question:
      'In India’s federal structure, subjects such as Computer Software and e-commerce that emerged after the Constitution was written fall under:',
    options: [
      'State List exclusively',
      'Concurrent List',
      'Residuary Subjects (Union Government legislates)',
      'Panchayati Raj List',
    ],
    correctIndex: 2,
    explanation:
      'Subjects not included in any of the three lists (Union, State, Concurrent) are Residuary Subjects, on which the Union Government has legislative power.',
    topicTag: 'Division of Legislative Powers',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-c2-2',
    stream: 'civics',
    chapterId: 'sst_pol_2',
    chapterName: 'Federalism',
    question:
      'Subjects like Education, Forests, Trade Unions, and Marriage fall under which list of the Indian Constitution?',
    options: ['Union List', 'State List', 'Concurrent List', 'Residuary Subjects'],
    correctIndex: 2,
    explanation:
      'Both Union and State governments can legislate on Concurrent List subjects (like Education and Forests); in case of conflict, Union law prevails.',
    topicTag: 'Constitutional Lists',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-c2-3',
    stream: 'civics',
    chapterId: 'sst_pol_2',
    chapterName: 'Federalism',
    question:
      'Which constitutional amendment in 1992 mandated at least one-third reservation of seats for women in local rural and urban bodies?',
    options: [
      '42nd Constitutional Amendment',
      '73rd & 74th Constitutional Amendments',
      '86th Constitutional Amendment',
      '101st Constitutional Amendment',
    ],
    correctIndex: 1,
    explanation:
      'The 73rd (Panchayati Raj) and 74th (Municipalities) Amendments reserved one-third of all positions for women in local self-government.',
    topicTag: 'Decentralisation in India',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-c2-4',
    stream: 'civics',
    chapterId: 'sst_pol_2',
    chapterName: 'Federalism',
    question:
      'Which of the following countries is an example of a "Coming Together" federation rather than a "Holding Together" federation?',
    options: ['India', 'Belgium', 'Spain', 'United States of America (USA)'],
    correctIndex: 3,
    explanation:
      'USA, Switzerland, and Australia are "Coming Together" federations where independent states unite on their own and retain equal power; India, Spain, and Belgium are "Holding Together" federations.',
    topicTag: 'Types of Federations',
    difficulty: 'Easy',
  },

  // Chapter 3: Gender, Religion and Caste (sst_pol_3)
  {
    id: 'dsr-c3-1',
    stream: 'civics',
    chapterId: 'sst_pol_3',
    chapterName: 'Gender, Religion and Caste',
    question: 'What was the core objective of passing the Equal Remuneration Act, 1976 in India?',
    options: [
      'Reserving 33% seats in the Lok Sabha for women',
      'Providing equal wages to men and women for equal work',
      'Granting dual citizenship to overseas voters',
      'Regulating political party donations above Rs 20,000',
    ],
    correctIndex: 1,
    explanation:
      'The Equal Remuneration Act, 1976 legally mandates equal wages for equal work regardless of gender, addressing wage discrimination.',
    topicTag: 'Gender Division & Legislation',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-c3-2',
    stream: 'civics',
    chapterId: 'sst_pol_3',
    chapterName: 'Gender, Religion and Caste',
    question:
      'Which constitutional provision proves that India is a Secular State and NOT a theocratic state?',
    options: [
      'Every citizen must follow a state religion',
      'There is no official religion for the Indian state, and every citizen has freedom to profess, practise, and propagate any religion',
      'Religious minorities cannot contest parliamentary elections',
      'Parliament cannot intervene in social caste discrimination',
    ],
    correctIndex: 1,
    explanation:
      'India has no official religion; the Constitution guarantees freedom of religion to all individuals and prohibits discrimination on religious grounds while allowing state intervention to ensure equality.',
    topicTag: 'Secular State in India',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-c3-3',
    stream: 'civics',
    chapterId: 'sst_pol_3',
    chapterName: 'Gender, Religion and Caste',
    question:
      'According to CBSE/NCERT Civics analysis, why is it misleading to say that "Caste alone determines Indian election outcomes"?',
    options: [
      'No political party considers caste while choosing candidates',
      'No parliamentary constituency has a clear majority of one single caste, and voters’ opinions vary with party performance and economic class',
      'Voters are legally barred from voting for candidates of their own caste',
      'Only nominated members win Lok Sabha seats',
    ],
    correctIndex: 1,
    explanation:
      'No constituency in India has a single-caste majority, voters often assess government performance, and people within the same caste vote differently based on economic interests.',
    topicTag: 'Caste in Politics',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-c3-4',
    stream: 'civics',
    chapterId: 'sst_pol_3',
    chapterName: 'Gender, Religion and Caste',
    question:
      'What does the recent Nari Shakti Vandan Adhiniyam (Women’s Reservation Act, 2023) provide for in India’s legislatures?',
    options: [
      '15% reservation in municipal councils only',
      '33% reservation of seats for women in Lok Sabha, State Legislative Assemblies, and Delhi Assembly',
      '50% reservation in Rajya Sabha only',
      'Ban on independent women candidates',
    ],
    correctIndex: 1,
    explanation:
      'Passed in 2023, Nari Shakti Vandan Adhiniyam provides 33% reservation for women in the Lok Sabha, State Legislative Assemblies, and Delhi Assembly.',
    topicTag: 'Women’s Political Representation',
    difficulty: 'Easy',
  },

  // Chapter 4: Political Parties (sst_pol_4)
  {
    id: 'dsr-c4-1',
    stream: 'civics',
    chapterId: 'sst_pol_4',
    chapterName: 'Political Parties',
    question:
      'Under the Anti-Defection Law in India, what happens if an elected MLA or MP switches to another political party after winning?',
    options: [
      'They automatically become Leader of the Opposition',
      'They lose their seat in the legislature',
      'Their party symbol is frozen by the Supreme Court',
      'They must pay a fine without losing membership',
    ],
    correctIndex: 1,
    explanation:
      'The Constitutional amendment passed to prevent defection states that any MLA or MP changing parties will lose their legislative seat.',
    topicTag: 'Reforming Political Parties',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-c4-2',
    stream: 'civics',
    chapterId: 'sst_pol_4',
    chapterName: 'Political Parties',
    question:
      'What are the three main components that together make up a political party?',
    options: [
      'President, Supreme Court Judges, and Election Commissioners',
      'The Leaders, the Active Members, and the Followers',
      'Trade Unions, Corporations, and Media Houses',
      'Prime Minister, Chief Ministers, and Governors',
    ],
    correctIndex: 1,
    explanation:
      'Every political party consists of three essential components: the leaders who formulate policies, active members who organise campaigns, and the followers who support the party.',
    topicTag: 'Components of Political Parties',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-c4-3',
    stream: 'civics',
    chapterId: 'sst_pol_4',
    chapterName: 'Political Parties',
    question:
      'What criteria does the Election Commission of India require for a party to be recognised as a "National Party"?',
    options: [
      'Win 2% of seats in just one state assembly',
      'Secure at least 6% of total valid votes in Lok Sabha or Assembly elections in 4 states and win at least 4 seats in the Lok Sabha',
      'Win municipal elections in 10 cities',
      'Have more than 50,000 social media followers',
    ],
    correctIndex: 1,
    explanation:
      'A party is recognised as a National Party if it secures at least 6% of valid votes in Lok Sabha (or Assembly polls in 4 states) and wins at least 4 Lok Sabha seats.',
    topicTag: 'National vs State Parties',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-c4-4',
    stream: 'civics',
    chapterId: 'sst_pol_4',
    chapterName: 'Political Parties',
    question:
      'Why did the Supreme Court make it mandatory for every candidate contesting elections to file an Affidavit?',
    options: [
      'To limit campaign speeches to English only',
      'To disclose details of property owned and criminal cases pending against them, reducing money and muscle power',
      'To guarantee funding from the Reserve Bank of India',
      'To convert India into a two-party system',
    ],
    correctIndex: 1,
    explanation:
      'Mandatory affidavits force candidates to publicly declare assets and pending criminal cases so voters can make informed choices and curb money/muscle power.',
    topicTag: 'Supreme Court Electoral Reforms',
    difficulty: 'Easy',
  },

  // Chapter 5: Outcomes of Democracy (sst_pol_5)
  {
    id: 'dsr-c5-1',
    stream: 'civics',
    chapterId: 'sst_pol_5',
    chapterName: 'Outcomes of Democracy',
    question:
      'Why is a democratic government often considered slower than a non-democratic regime in taking day-to-day decisions, yet more acceptable in the long run?',
    options: [
      'It ignores parliamentary debates and citizen feedback',
      'It follows procedures and deliberation, making decisions transparent and legitimate',
      'It eliminates all economic inequalities within five years',
      'It bans opposition parties from questioning policies',
    ],
    correctIndex: 1,
    explanation:
      'Democracy is based on deliberation and negotiation; while it may take more time, following procedures ensures decisions are both effective and widely accepted.',
    topicTag: 'Accountable & Legitimate Government',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-c5-2',
    stream: 'civics',
    chapterId: 'sst_pol_5',
    chapterName: 'Outcomes of Democracy',
    question:
      'What mechanism gives citizens in a democracy the right and means to examine the process of decision-making?',
    options: [
      'Absolute secrecy of cabinet records',
      'Transparency (such as Right to Information and public audits)',
      'Emergency suspension of Parliament',
      'Hereditary succession of ministers',
    ],
    correctIndex: 1,
    explanation:
      'Transparency means a citizen who wants to know if a decision was taken through correct procedures can examine the records and hold government accountable.',
    topicTag: 'Transparency & Accountability',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-c5-3',
    stream: 'civics',
    chapterId: 'sst_pol_5',
    chapterName: 'Outcomes of Democracy',
    question:
      'Which statement accurately reflects the NCERT assessment of "Economic Outcomes of Democracy"?',
    options: [
      'Democracies always eliminate poverty faster than every dictatorship',
      'Democracies guarantee equal wealth distribution automatically',
      'While economic growth rate of dictatorships can be slightly higher, democracy prevents extreme suppression and offers citizens voice and freedom',
      'Democracies have zero economic growth',
    ],
    correctIndex: 2,
    explanation:
      'Though dictatorships between 1950–2000 showed slightly higher average growth rates, the difference is negligible in poor countries and democracy offers unmatched dignity and accountability.',
    topicTag: 'Economic Growth & Inequality',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-c5-4',
    stream: 'civics',
    chapterId: 'sst_pol_5',
    chapterName: 'Outcomes of Democracy',
    question:
      'Which outcome is universally recognised as a domain where democracy stands much superior to any other form of government?',
    options: [
      'Zero unemployment within 100 days',
      'Promoting the dignity and freedom of every individual citizen',
      'Eliminating international trade deficits',
      'Censoring regional languages',
    ],
    correctIndex: 1,
    explanation:
      'Democracy uniquely champions dignity and freedom of individuals — empowering women and disadvantaged castes to claim equal legal and moral standing.',
    topicTag: 'Dignity & Freedom of Citizens',
    difficulty: 'Easy',
  },

  // ================= ECONOMICS (Ch 1–5) =================
  // Chapter 1: Development (sst_eco_1)
  {
    id: 'dsr-e1-1',
    stream: 'economics',
    chapterId: 'sst_eco_1',
    chapterName: 'Development',
    question:
      'Which criterion does the UNDP Human Development Report combine alongside Per Capita Income to compare countries?',
    options: [
      'Military Expenditure and Foreign Exchange Reserves',
      'Educational Levels (Literacy/Schooling) and Health Status (Life Expectancy)',
      'Total Industrial Output and Highway Length',
      'Stock Market Index and Tax Revenue',
    ],
    correctIndex: 1,
    explanation:
      'UNDP’s Human Development Index (HDI) compares countries on educational levels, health status (life expectancy at birth), and per capita income (GNI).',
    topicTag: 'Human Development Report (UNDP)',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-e1-2',
    stream: 'economics',
    chapterId: 'sst_eco_1',
    chapterName: 'Development',
    question:
      'Why does Kerala have a much lower Infant Mortality Rate (IMR) than Haryana despite having lower Per Capita Income?',
    options: [
      'Kerala receives more annual rainfall',
      'Kerala has adequate provision of basic public health and educational facilities',
      'Haryana bans private hospitals',
      'Kerala has larger wheat exports',
    ],
    correctIndex: 1,
    explanation:
      'Money in your pocket cannot buy pollution-free environments or public health infrastructure; Kerala outperforms richer states in IMR and literacy due to strong public health and PDS/schooling.',
    topicTag: 'Public Facilities & Income vs Quality',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-e1-3',
    stream: 'economics',
    chapterId: 'sst_eco_1',
    chapterName: 'Development',
    question:
      'Which organisation classifies countries into "High-Income" and "Low-Income" countries solely based on Per Capita Income in its World Development Reports?',
    options: ['UNDP', 'World Bank', 'World Trade Organisation', 'IMF'],
    correctIndex: 1,
    explanation:
      'The World Bank uses Per Capita Income (Total Income ÷ Population) in its World Development Reports, whereas UNDP uses the broader Human Development Index (HDI).',
    topicTag: 'World Bank vs UNDP Criteria',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-e1-4',
    stream: 'economics',
    chapterId: 'sst_eco_1',
    chapterName: 'Development',
    question:
      'How is Body Mass Index (BMI) calculated to measure undernourishment among adults?',
    options: [
      'Height (cm) ÷ Weight (kg)',
      'Weight (kg) ÷ [Height (m)]²',
      'Weight (kg) × Height (m)',
      'Age (years) ÷ Weight (kg)',
    ],
    correctIndex: 1,
    explanation:
      'BMI = Weight in kg divided by the square of Height in metres. A BMI below 18.5 indicates undernourishment, while above 25 indicates overweight.',
    topicTag: 'Body Mass Index (BMI)',
    difficulty: 'Medium',
  },

  // Chapter 2: Sectors of the Indian Economy (sst_eco_2)
  {
    id: 'dsr-e2-1',
    stream: 'economics',
    chapterId: 'sst_eco_2',
    chapterName: 'Sectors of the Indian Economy',
    question:
      'Why are only final goods and services counted when calculating a country’s Gross Domestic Product (GDP)?',
    options: [
      'Intermediate goods have zero market price',
      'The value of final goods already includes the value of all intermediate goods used',
      'Service sector output cannot be measured in rupees',
      'Only agricultural final goods enter export trade',
    ],
    correctIndex: 1,
    explanation:
      'Counting intermediate goods separately would cause double-counting; the market value of a final product (e.g., biscuits) already incorporates flour, sugar, and oil.',
    topicTag: 'GDP & Double Counting',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-e2-2',
    stream: 'economics',
    chapterId: 'sst_eco_2',
    chapterName: 'Sectors of the Indian Economy',
    question:
      'Under MGNREGA 2005, how many days of guaranteed wage employment in a financial year are assured to rural households?',
    options: ['50 days', '100 days', '150 days', '200 days'],
    correctIndex: 1,
    explanation:
      'The Mahatma Gandhi National Rural Employment Guarantee Act (MGNREGA 2005) guarantees 100 days of wage employment per year in rural areas (or unemployment allowance if work is not provided).',
    topicTag: 'Employment Creation (MGNREGA)',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-e2-3',
    stream: 'economics',
    chapterId: 'sst_eco_2',
    chapterName: 'Sectors of the Indian Economy',
    question:
      'When five members of a family cultivate a small 2-hectare plot even though two members could produce the exact same crop output, which type of unemployment exists?',
    options: [
      'Seasonal unemployment',
      'Disguised unemployment (Underemployment)',
      'Cyclical unemployment',
      'Structural unemployment',
    ],
    correctIndex: 1,
    explanation:
      'Disguised unemployment occurs when more people are visibly working than actually needed; removing extra workers does not lower total agricultural output.',
    topicTag: 'Underemployment in Agriculture',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-e2-4',
    stream: 'economics',
    chapterId: 'sst_eco_2',
    chapterName: 'Sectors of the Indian Economy',
    question:
      'Which sector has emerged as the largest producing sector in India in terms of GDP share, even though the primary sector still employs the largest workforce?',
    options: [
      'Primary Sector',
      'Secondary Sector',
      'Tertiary (Service) Sector',
      'Mining Sector',
    ],
    correctIndex: 2,
    explanation:
      'Over recent decades, the Tertiary sector (transport, banking, IT, health, education, trade) overtook agriculture and manufacturing as the largest contributor to India’s GDP.',
    topicTag: 'Rising Importance of Tertiary Sector',
    difficulty: 'Easy',
  },

  // Chapter 3: Money and Credit (sst_eco_3)
  {
    id: 'dsr-e3-1',
    stream: 'economics',
    chapterId: 'sst_eco_3',
    chapterName: 'Money and Credit',
    question:
      'How do Self-Help Groups (SHGs) help rural poor borrowers overcome the biggest barrier to taking bank loans?',
    options: [
      'By issuing government currency notes locally',
      'By providing collateral-free loans through collective savings and group guarantee',
      'By charging 50% monthly interest above moneylenders',
      'By forcing farmers to sell land to landlords',
    ],
    correctIndex: 1,
    explanation:
      'Banks are willing to lend to women SHGs even without physical collateral because regular group savings and peer accountability assure timely repayment.',
    topicTag: 'Self-Help Groups (SHGs)',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-e3-2',
    stream: 'economics',
    chapterId: 'sst_eco_3',
    chapterName: 'Money and Credit',
    question:
      'Which institution supervises the functioning of formal sources of credit in India and mandates banks to maintain a minimum cash balance?',
    options: [
      'NITI Aayog',
      'SEBI',
      'Reserve Bank of India (RBI)',
      'World Trade Organisation (WTO)',
    ],
    correctIndex: 2,
    explanation:
      'The RBI monitors banks’ Cash Reserve Ratio (CRR) and ensures formal loans extend not only to large businesses but also to small farmers, small-scale industries, and SHGs.',
    topicTag: 'Formal Credit & RBI',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-e3-3',
    stream: 'economics',
    chapterId: 'sst_eco_3',
    chapterName: 'Money and Credit',
    question:
      'Why are bank deposits called "Demand Deposits"?',
    options: [
      'Only the RBI can withdraw them after 10 years',
      'Depositors have the right to withdraw the money on demand whenever they require, including via cheques',
      'They cannot be used to settle payments without cash',
      'They earn 0% interest and expire every month',
    ],
    correctIndex: 1,
    explanation:
      'Deposits in bank accounts can be withdrawn on demand and settled via cheque/digital transfer without physical cash, which is why demand deposits count as money.',
    topicTag: 'Modern Forms of Money',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-e3-4',
    stream: 'economics',
    chapterId: 'sst_eco_3',
    chapterName: 'Money and Credit',
    question:
      'Which four elements together constitute the "Terms of Credit" in a loan agreement?',
    options: [
      'Interest rate, collateral, documentation requirement, and mode of repayment',
      'Income tax, GST rate, passport, and voting ID',
      'Export duty, import quota, shipping cost, and tariff',
      'Minimum support price, ration card, crop yield, and rainfall',
    ],
    correctIndex: 0,
    explanation:
      'Interest rate, collateral (security), documentation requirement, and the mode of repayment together comprise what is called the terms of credit.',
    topicTag: 'Terms of Credit & Collateral',
    difficulty: 'Medium',
  },

  // Chapter 4: Globalisation and the Indian Economy (sst_eco_4)
  {
    id: 'dsr-e4-1',
    stream: 'economics',
    chapterId: 'sst_eco_4',
    chapterName: 'Globalisation and the Indian Economy',
    question:
      'Which two factors have most rapidly stimulated the process of globalisation over the last three decades?',
    options: [
      'Higher import tariffs and manual typewriters',
      'Rapid improvements in transportation technology and Information & Communication Technology (ICT)',
      'Closure of Special Economic Zones and customs barriers',
      'Elimination of all multinational corporations',
    ],
    correctIndex: 1,
    explanation:
      'Faster container shipping/air cargo and instant global ICT (internet, cloud telecom) dramatically lowered the cost and time of cross-border production and trade.',
    topicTag: 'Factors Enabling Globalisation',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-e4-2',
    stream: 'economics',
    chapterId: 'sst_eco_4',
    chapterName: 'Globalisation and the Indian Economy',
    question:
      'What does the economic term "Liberalisation" refer to in the context of India’s 1991 reforms?',
    options: [
      'Increasing customs duties on all imported machinery',
      'Removing government-imposed trade barriers or restrictions on foreign trade and investment',
      'Banning all multinational companies from Indian cities',
      'Fixing retail vegetable prices nationwide',
    ],
    correctIndex: 1,
    explanation:
      'Removing barriers or restrictions set by the government on foreign trade and foreign investment is known as liberalisation.',
    topicTag: 'Liberalisation & Trade Barriers',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-e4-3',
    stream: 'economics',
    chapterId: 'sst_eco_4',
    chapterName: 'Globalisation and the Indian Economy',
    question:
      'What is the most common route chosen by Multinational Corporations (MNCs) to quickly expand production in developing countries like India?',
    options: [
      'Building brand new railways across rural districts',
      'Buying up local companies and then expanding their existing distribution networks (e.g., Cargill Foods buying Parakh Foods)',
      'Selling only handmade crafts through village fairs',
      'Replacing all local banks with barter markets',
    ],
    correctIndex: 1,
    explanation:
      'MNCs frequently acquire well-established local companies with large distribution networks (like Cargill buying Parakh Foods) or set up joint ventures with local firms.',
    topicTag: 'MNCs & Interlinking Production',
    difficulty: 'Medium',
  },
  {
    id: 'dsr-e4-4',
    stream: 'economics',
    chapterId: 'sst_eco_4',
    chapterName: 'Globalisation and the Indian Economy',
    question:
      'Why do developing countries set up Special Economic Zones (SEZs) to attract foreign companies?',
    options: [
      'To levy double corporate taxes for 20 years',
      'To offer world-class facilities (electricity, water, roads, transport) and 5-year initial tax exemptions',
      'To prohibit exports to North America and Europe',
      'To enforce strict agricultural land ceilings inside cities',
    ],
    correctIndex: 1,
    explanation:
      'Industrial zones called SEZs provide world-class infrastructure plus initial tax holidays (5 years without taxes) and flexible labour laws to attract foreign investment.',
    topicTag: 'Special Economic Zones (SEZs)',
    difficulty: 'Easy',
  },

  // Chapter 5: Consumer Rights (sst_eco_5)
  {
    id: 'dsr-e5-1',
    stream: 'economics',
    chapterId: 'sst_eco_5',
    chapterName: 'Consumer Rights (Project Work & Key Concepts)',
    question:
      'Which quality certification mark is used to verify standard purity and safety of processed agricultural food products in India?',
    options: ['Hallmark', 'AGMARK', 'ISO 9000', 'FPO only'],
    correctIndex: 1,
    explanation:
      'AGMARK certifies agricultural commodities (spices, oils, pulses), whereas ISI covers industrial/electrical goods and Hallmark covers gold jewellery.',
    topicTag: 'Consumer Rights & Quality Logos',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-e5-2',
    stream: 'economics',
    chapterId: 'sst_eco_5',
    chapterName: 'Consumer Rights (Project Work & Key Concepts)',
    question:
      'In which year did the Government of India enact the landmark Consumer Protection Act popularly known as COPRA?',
    options: ['1976', '1986', '1991', '2005'],
    correctIndex: 1,
    explanation:
      'The Consumer Protection Act (COPRA) was enacted by Parliament in 1986, establishing a three-tier quasi-judicial machinery (District, State, National) for consumer redressal.',
    topicTag: 'COPRA 1986',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-e5-3',
    stream: 'economics',
    chapterId: 'sst_eco_5',
    chapterName: 'Consumer Rights (Project Work & Key Concepts)',
    question:
      'Which legislation passed in October 2005 empowers citizens to demand information about the functioning of government departments?',
    options: [
      'Right to Education Act',
      'Right to Information (RTI) Act',
      'Consumer Protection Act',
      'Essential Commodities Act',
    ],
    correctIndex: 1,
    explanation:
      'In October 2005, the Government of India enacted the Right to Information (RTI) Act, ensuring citizens’ right to know about government services and procedures.',
    topicTag: 'Right to Be Informed & RTI',
    difficulty: 'Easy',
  },
  {
    id: 'dsr-e5-4',
    stream: 'economics',
    chapterId: 'sst_eco_5',
    chapterName: 'Consumer Rights (Project Work & Key Concepts)',
    question:
      'When is National Consumers’ Day observed in India every year to commemorate the enactment of COPRA?',
    options: ['15 March', '24 December', '5 June', '26 November'],
    correctIndex: 1,
    explanation:
      'India observes 24 December as National Consumers’ Day because COPRA received presidential assent on 24 December 1986 (while 15 March is World Consumer Rights Day).',
    topicTag: 'Consumer Movement in India',
    difficulty: 'Medium',
  },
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

export function buildDigrajTestSet(
  stream: DigrajSstStream,
  seedToken: string,
  limit = 10
): DigrajTestQuestion[] {
  const pool =
    stream === 'all'
      ? DIGRAJ_SST_TEST_BANK
      : DIGRAJ_SST_TEST_BANK.filter((q) => q.stream === stream);

  const shuffled = shuffleWithSeed(pool, `${stream}-${seedToken}`);
  return shuffled.slice(0, Math.min(limit, shuffled.length)).map((item, i) => ({
    ...item,
    id: `${item.id}-${seedToken.slice(-4)}-${i + 1}`,
  }));
}

export function buildDigrajChapterTest(
  chapterId: string,
  seedToken: string,
  limit = 10
): DigrajTestQuestion[] {
  const normalizedId = normalizeDigrajChapterId(chapterId);
  const exactPool = DIGRAJ_SST_TEST_BANK.filter(
    (q) => normalizeDigrajChapterId(q.chapterId) === normalizedId
  );

  const pool = exactPool.length > 0 ? exactPool : DIGRAJ_SST_TEST_BANK;
  const shuffled = shuffleWithSeed(pool, `${normalizedId}-${seedToken}`);
  return shuffled.slice(0, Math.min(limit, shuffled.length)).map((item, i) => ({
    ...item,
    id: `${item.id}-${seedToken.slice(-4)}-${i + 1}`,
  }));
}
