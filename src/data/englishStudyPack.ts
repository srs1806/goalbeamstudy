import { getAppAssetUrl } from '../utils/seoMetadata';

export interface EnglishResourceAsset {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  url: string;
  fileType: 'pdf' | 'html';
  metaLabel: string;
  description: string;
  highlights: string[];
}

export const ENGLISH_CHARACTER_SKETCHES_URL = getAppAssetUrl(
  'assets/aistudio/English_Character_Sketches_0dcff69d.html'
);

export const ENGLISH_GRAMMAR_GUIDE_URL = getAppAssetUrl(
  'assets/aistudio/English_Grammar_Guide_718a3fe9.pdf'
);

export const ENGLISH_READING_WRITING_NOTES_URL = getAppAssetUrl(
  'assets/aistudio/English_-_Reading__Writing_and_Grammar__Notes__b9f25533.pdf'
);

export const ENGLISH_ASSETS: EnglishResourceAsset[] = [
  {
    id: 'eng_character_sketches_deck',
    title: 'Character Sketches — 73-Slide Interactive Deck',
    subtitle: 'First Flight & Footprints Without Feet · 6-Mark Board Answers',
    badge: '73 Interactive Slides',
    url: ENGLISH_CHARACTER_SKETCHES_URL,
    fileType: 'html',
    metaLabel: '38 High-Chance ★ · Search & Fullscreen',
    description:
      'Interactive 73-slide deck with pointwise 6-mark traits, backup words, continuous paragraphs, exact quotes, revision checkboxes, and fullscreen mode.',
    highlights: [
      'All 73 characters across First Flight & Footprints Without Feet',
      'Pointwise 6-mark format + continuous 100–120 word paragraph',
      'Search, chapter jump, ★ High-Chance filter & revised tracker',
    ],
  },
  {
    id: 'eng_grammar_mastery_guide',
    title: 'Complete English Grammar Mastery Guide',
    subtitle: 'All 5 CBSE Class 10 Grammar Topics + Quick-Revision Sheet',
    badge: '17-Page PDF',
    url: ENGLISH_GRAMMAR_GUIDE_URL,
    fileType: 'pdf',
    metaLabel: 'Modals · Tenses · Reported · Determiners · SVC',
    description:
      'Simple explanations, clue words, Error Watch tables, 2026–27 Q3 sample pattern, 2 integrated practice sets with answers, and a 1-page trigger sheet.',
    highlights: [
      'Modals, 12 Tenses, Reported Speech, Determiners & Subject-Verb Concord',
      'Amber Most-Asked & green Trigger boxes for fast recall',
      'Final "See This → Write This" exam-hall revision sheet',
    ],
  },
  {
    id: 'eng_reading_writing_grammar_notes',
    title: 'English Reading, Writing & Grammar Notes',
    subtitle: 'Section A Passages · Formal Letters · Analytical Paragraphs',
    badge: '30-Page PDF',
    url: ENGLISH_READING_WRITING_NOTES_URL,
    fileType: 'pdf',
    metaLabel: 'Model Answers · Rubrics · Practice Sets',
    description:
      'Unseen discursive & case-based passages with answers, 4 model Formal Letters, 4 model Analytical Paragraphs, Grammar rules, and Active/Passive extra.',
    highlights: [
      '5-step comprehension method + 2 full practice passages & keys',
      '5-mark Formal Letter format, 4 models & SQP practice topics',
      'Analytical Paragraph 4-part plan, SWOT model & comparison phrases',
    ],
  },
];

export interface PoeticDeviceEntry {
  device: string;
  example: string;
  explanation: string;
}

export interface PoemDeviceGuide {
  id: string;
  number: number;
  title: string;
  poet: string;
  rhymeScheme: string;
  toneLabel: string;
  toneDescription: string;
  devices: PoeticDeviceEntry[];
}

export const FIRST_FLIGHT_POETIC_DEVICES: PoemDeviceGuide[] = [
  {
    id: 'poem_dust_of_snow',
    number: 1,
    title: 'Dust of Snow',
    poet: 'Robert Frost',
    rhymeScheme: 'abab cdcd',
    toneLabel: 'Hopeful & Optimistic',
    toneDescription:
      'Small, unexpected moments in nature shift a gloomy mood into positivity.',
    devices: [
      {
        device: 'Alliteration',
        example: '"Has given my heart" / "saved some part"',
        explanation: 'Same consonant sound repeats at the start of nearby words.',
      },
      {
        device: 'Assonance',
        example: '"Shook down on me"',
        explanation: "The vowel sound 'o' repeats prominently in one line.",
      },
      {
        device: 'Symbolism',
        example: '"Crow" & "Hemlock tree"',
        explanation: 'Objects represent deeper ideas like sorrow and negativity.',
      },
      {
        device: 'Enjambment',
        example: 'Whole poem flows without full stops',
        explanation: 'A sentence continues onto the next line without punctuation.',
      },
      {
        device: 'Inversion',
        example: '"The way a crow / Shook down on me"',
        explanation: 'Normal word order is changed to maintain rhyme and rhythm.',
      },
      {
        device: 'Imagery',
        example: '"Dust of snow / From a hemlock tree"',
        explanation: "Words paint a clear visual picture in the reader's mind.",
      },
    ],
  },
  {
    id: 'poem_fire_and_ice',
    number: 2,
    title: 'Fire and Ice',
    poet: 'Robert Frost',
    rhymeScheme: 'aba abc bcb',
    toneLabel: 'Philosophical & Cautionary',
    toneDescription:
      'Warns seriously about how unchecked human emotions can destroy the world.',
    devices: [
      {
        device: 'Symbolism',
        example: '"Fire" (desire), "Ice" (hatred)',
        explanation: 'Physical elements stand for destructive human emotions.',
      },
      {
        device: 'Alliteration',
        example: '"Some say" / "world will" / "favor fire"',
        explanation: 'Same consonant sound repeats at the beginning of close words.',
      },
      {
        device: 'Anaphora',
        example: '"Some say the world... / Some say in ice"',
        explanation: 'Same word or phrase repeats at the start of successive lines.',
      },
      {
        device: 'Assonance',
        example: '"I hold with those who favor fire"',
        explanation: "Long vowel sound 'o' repeats across words in one line.",
      },
      {
        device: 'Personification',
        example: '"Fire" and "Ice" can destroy / "suffice"',
        explanation: 'Non-living forces are given human-like power to act.',
      },
      {
        device: 'Enjambment',
        example: '"From what I’ve tasted of desire / I hold..."',
        explanation: 'Idea runs smoothly into the next line without punctuation.',
      },
    ],
  },
  {
    id: 'poem_tiger_in_the_zoo',
    number: 3,
    title: 'A Tiger in the Zoo',
    poet: 'Leslie Norris',
    rhymeScheme: 'abcb',
    toneLabel: 'Melancholic & Sympathetic',
    toneDescription:
      'Expresses sadness and quiet anger at wild animals trapped in cages.',
    devices: [
      {
        device: 'Personification',
        example: '"He stalks in his vivid stripes"',
        explanation: "The tiger is referred to as 'he' like a human being.",
      },
      {
        device: 'Metaphor',
        example: '"pads of velvet quiet"',
        explanation: "Direct comparison of tiger's soft paws to velvet cloth.",
      },
      {
        device: 'Oxymoron',
        example: '"quiet rage"',
        explanation: 'Two opposite words placed together for strong effect.',
      },
      {
        device: 'Alliteration',
        example: '"plump deer pass" / "behind bars"',
        explanation: 'Same consonant sound repeats at the start of nearby words.',
      },
      {
        device: 'Onomatopoeia',
        example: '"snarling around houses"',
        explanation: 'Word imitates the actual growling sound of a tiger.',
      },
      {
        device: 'Imagery',
        example: '"lurking in shadow / Sliding through long grass"',
        explanation: "Creates a vivid mental picture of the tiger's natural hunt.",
      },
    ],
  },
  {
    id: 'poem_wild_animals',
    number: 4,
    title: 'How to Tell Wild Animals',
    poet: 'Carolyn Wells',
    rhymeScheme: 'ababcc',
    toneLabel: 'Humorous & Ironical',
    toneDescription:
      'Uses funny, playful advice to describe dangerous wild animals eating humans.',
    devices: [
      {
        device: 'Poetic License',
        example: '"dyin\'" / "lep" / "lept"',
        explanation: 'Poet changes normal spelling to fit rhyme and rhythm.',
      },
      {
        device: 'Alliteration',
        example: '"roaming round" / "novel nonplus"',
        explanation: 'Same consonant sound repeats at the start of close words.',
      },
      {
        device: 'Irony',
        example: '"A noble wild beast greets you"',
        explanation: "Calls a deadly tiger 'noble' and polite in a funny way.",
      },
      {
        device: 'Allusion',
        example: '"Asian Lion" / "Bengal Tiger"',
        explanation: 'Refers directly to well-known real-world species.',
      },
      {
        device: 'Assonance',
        example: '"strolling forth, a beast you view"',
        explanation: "Vowel sound 'o' repeats inside closely placed words.",
      },
      {
        device: 'Repetition',
        example: '"He\'ll only lep and lep again"',
        explanation: 'A word repeats to show continuous jumping action.',
      },
    ],
  },
  {
    id: 'poem_ball_poem',
    number: 5,
    title: 'The Ball Poem',
    poet: 'John Berryman',
    rhymeScheme: 'Free Verse (No Rhyme)',
    toneLabel: 'Sombre & Reflective',
    toneDescription:
      'Thoughtful and serious about growing up and learning to accept loss.',
    devices: [
      {
        device: 'Anaphora',
        example: '"What is the boy now... / What, what is he"',
        explanation: 'Same word repeats at the start of consecutive lines.',
      },
      {
        device: 'Repetition',
        example: '"Balls, balls will be lost always"',
        explanation: 'Repeated word stresses that loss happens repeatedly in life.',
      },
      {
        device: 'Symbolism',
        example: '"The ball"',
        explanation: 'Represents childhood innocence and cherished possessions.',
      },
      {
        device: 'Alliteration',
        example: '"buys a ball back"',
        explanation: "Same consonant sound 'b' repeats at word beginnings.",
      },
      {
        device: 'Assonance',
        example: '"He is learning, well behind his desperate eyes"',
        explanation: "The vowel sound 'e' repeats across the line.",
      },
      {
        device: 'Imagery',
        example: '"Merrily bouncing, down the street"',
        explanation: 'Helps the reader visualize the ball bouncing away happily.',
      },
    ],
  },
  {
    id: 'poem_amanda',
    number: 6,
    title: 'Amanda!',
    poet: 'Robin Klein',
    rhymeScheme: 'aaba (instructions), ccc (brackets)',
    toneLabel: 'Frustrated yet Dreamy',
    toneDescription:
      "Contrasts a nagging parent's scolding with Amanda's peaceful daydreaming.",
    devices: [
      {
        device: 'Allusion',
        example: '"Mermaid" & "Rapunzel"',
        explanation: 'References famous fairy-tale characters to show her escape.',
      },
      {
        device: 'Anaphora',
        example: '"Don\'t bite your nails... / Don\'t hunch..."',
        explanation: 'Same word repeats at the start of successive lines.',
      },
      {
        device: 'Alliteration',
        example: '"Stop that slouching and sit up straight"',
        explanation: "The consonant sound 's' repeats to emphasize scolding.",
      },
      {
        device: 'Metaphor',
        example: '"silence is golden, freedom is sweet"',
        explanation: 'Directly compares silence to gold and freedom to sweetness.',
      },
      {
        device: 'Repetition',
        example: '"Amanda!" (repeated across stanzas)',
        explanation: 'Name repeats to show constant parental nagging.',
      },
      {
        device: 'Assonance',
        example: '"don\'t hunch your shoulders"',
        explanation: "The vowel sound 'o' repeats inside nearby words.",
      },
    ],
  },
  {
    id: 'poem_the_trees',
    number: 7,
    title: 'The Trees',
    poet: 'Adrienne Rich',
    rhymeScheme: 'Free Verse (No Rhyme)',
    toneLabel: 'Urgent & Rebellious',
    toneDescription:
      'Celebrates the determined struggle for freedom and breaking free from confinement.',
    devices: [
      {
        device: 'Simile',
        example: '"like newly discharged patients"',
        explanation: "Compares moving branches to patients using 'like'.",
      },
      {
        device: 'Personification',
        example: '"The trees inside are moving out"',
        explanation: 'Gives trees human ability to walk and struggle out.',
      },
      {
        device: 'Imagery',
        example: '"The moon is broken like a mirror"',
        explanation: 'Creates a strong visual picture of scattered moonlight.',
      },
      {
        device: 'Alliteration',
        example: '"long letters" / "leaves and lichen"',
        explanation: "Consonant sound 'l' repeats at the start of close words.",
      },
      {
        device: 'Enjambment',
        example: '"the forest that was empty all these nights / will be full..."',
        explanation: 'Sentence continues to next line without punctuation.',
      },
      {
        device: 'Symbolism',
        example: '"Trees" breaking glass',
        explanation: 'Represents women or nature breaking free from limits.',
      },
    ],
  },
  {
    id: 'poem_fog',
    number: 8,
    title: 'Fog',
    poet: 'Carl Sandburg',
    rhymeScheme: 'Free Verse (Haiku-like)',
    toneLabel: 'Quiet & Mysterious',
    toneDescription:
      'Calmly observes the silent, sneaky arrival and departure of nature.',
    devices: [
      {
        device: 'Metaphor',
        example: '"The fog comes / on little cat feet."',
        explanation: "Directly compares fog to a cat without 'like' or 'as'.",
      },
      {
        device: 'Personification',
        example: '"It sits looking / over harbor and city"',
        explanation: 'Fog is described as sitting and watching like a living being.',
      },
      {
        device: 'Transferred Epithet',
        example: '"on silent haunches"',
        explanation: "The adjective 'silent' actually describes the fog, not the legs.",
      },
      {
        device: 'Enjambment',
        example: '"It sits looking / over harbor and city / on silent..."',
        explanation: 'One sentence flows continuously across multiple lines.',
      },
      {
        device: 'Imagery',
        example: '"over harbor and city / and then moves on."',
        explanation: 'Creates a soft, quiet visual of mist covering a port city.',
      },
    ],
  },
  {
    id: 'poem_custard_dragon',
    number: 9,
    title: 'The Tale of Custard the Dragon',
    poet: 'Ogden Nash',
    rhymeScheme: 'aabb (Ballad)',
    toneLabel: 'Playful & Satirical',
    toneDescription:
      'Uses lighthearted humor to mock fake bravery and praise true courage.',
    devices: [
      {
        device: 'Simile',
        example: '"mouth like a fireplace" / "like an engine"',
        explanation: "Compares two things using words 'like' or 'as'.",
      },
      {
        device: 'Metaphor',
        example: '"chimney for a nose" / "daggers on his toes"',
        explanation: "Direct comparison without using 'like' or 'as'.",
      },
      {
        device: 'Onomatopoeia',
        example: '"Weeck!" / "Meowch!" / "clatter and clank"',
        explanation: 'Words imitate real sounds of laughter, cats, and iron.',
      },
      {
        device: 'Alliteration',
        example: '"coward, and she called him Custard"',
        explanation: "Same consonant sound 'c' repeats at word beginnings.",
      },
      {
        device: 'Poetic License',
        example: '"realio, trulio" / "winda"',
        explanation: 'Spellings altered playfully to maintain rhyme and humor.',
      },
      {
        device: 'Repetition',
        example: '"Suddenly, suddenly they heard a nasty sound"',
        explanation: 'Word repeats to build sudden excitement and suspense.',
      },
    ],
  },
  {
    id: 'poem_anne_gregory',
    number: 10,
    title: 'For Anne Gregory',
    poet: 'W.B. Yeats',
    rhymeScheme: 'abcbdb',
    toneLabel: 'Conversational & Philosophical',
    toneDescription:
      'A gentle dialogue reminding us that only God loves inner beauty unconditionally.',
    devices: [
      {
        device: 'Metaphor',
        example: '"honey-coloured / Ramparts at your ear"',
        explanation: 'Compares blonde hair directly to protective castle walls.',
      },
      {
        device: 'Alliteration',
        example: '"your yellow hair" / "set such store"',
        explanation: 'Same consonant sound repeats at the start of close words.',
      },
      {
        device: 'Anaphora',
        example: '"That he had found a text... / That only God..."',
        explanation: 'Same word starts consecutive lines for emphasis.',
      },
      {
        device: 'Repetition',
        example: '"yellow hair" (repeated in all stanzas)',
        explanation: 'Phrase repeats to stress focus on outward physical beauty.',
      },
      {
        device: 'Enjambment',
        example: '"And not your yellow hair / But I can get..."',
        explanation: 'Thought flows continuously across lines without full stops.',
      },
      {
        device: 'Synecdoche',
        example: '"yellow hair" representing whole beauty',
        explanation: "One physical part stands for the person's entire appearance.",
      },
    ],
  },
];

export const ALL_POETIC_DEVICE_NAMES: string[] = Array.from(
  new Set(FIRST_FLIGHT_POETIC_DEVICES.flatMap((p) => p.devices.map((d) => d.device)))
).sort();
