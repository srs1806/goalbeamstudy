import { ActiveScreen, ThemeMode } from '../types/tracker';
import { GuideVoiceLanguage } from '../utils/guideTtsClient';

export interface GuideDemoActions {
  setExtrasExpanded: (expanded: boolean) => void;
  previewTheme: (theme: ThemeMode) => void;
  restoreTheme: () => void;
}

export interface GuideStepDefinition {
  id: string;
  screen: ActiveScreen;
  targetSelector: string;
  minStayMs: number;
  isFinale?: boolean;
  title: Record<GuideVoiceLanguage, string>;
  pointerLabel: Record<GuideVoiceLanguage, string>;
  getNarration: (lang: GuideVoiceLanguage, viewerName: string | null) => string;
  runDemo?: (actions: GuideDemoActions, durationMs: number) => (() => void) | void;
}

const GENERIC_PLACEHOLDER_NAMES = new Set([
  '',
  'scholar',
  'class 10 scholar',
  'student',
  'guest',
  'user',
  'guest scholar',
  'edit profile',
]);

/**
 * Safely extracts the logged-in/active scholar display name or username for greeting.
 * Never reads or returns passwords, PINs, or authentication tokens.
 */
export function resolveGuideViewerName(profile?: {
  id?: string;
  name?: string;
  username?: string;
} | null): string | null {
  const candidates: Array<string | undefined | null> = [];

  if (profile && profile.id !== 'guest-preview') {
    candidates.push(profile.name, profile.username);
  }

  try {
    if (typeof localStorage !== 'undefined') {
      candidates.push(localStorage.getItem('zenith_student_name'));
    }
  } catch {
    // ignore storage errors
  }

  for (const raw of candidates) {
    if (!raw || typeof raw !== 'string') continue;
    const cleaned = raw.replace(/[@<>/{}[\]\\]/g, '').trim();
    if (!cleaned || cleaned.length < 2) continue;
    if (GENERIC_PLACEHOLDER_NAMES.has(cleaned.toLowerCase())) continue;
    return cleaned.slice(0, 28);
  }

  return null;
}

export const WEBSITE_GUIDE_STEPS: GuideStepDefinition[] = [
  {
    id: 'welcome-hero',
    screen: 'dashboard',
    targetSelector: '[data-guide-target="hero-welcome"]',
    minStayMs: 4500,
    title: {
      en: 'Command Center & Hero Progress',
      hi: 'होम कमांड सेंटर और स्ट्रीक',
      hinglish: 'Home Command Center & Streak',
    },
    pointerLabel: {
      en: 'Hero Command Center',
      hi: 'होम डैशबोर्ड',
      hinglish: 'Hero Dashboard',
    },
    getNarration: (lang, viewerName) => {
      if (lang === 'hi') {
        const greet = viewerName
          ? `स्वागत है ${viewerName}!`
          : 'नमस्ते दोस्त, गोलबीम में स्वागत है!';
        return `${greet} यह आपका होम कमांड सेंटर है—यहाँ लाइव प्रोग्रेस रिंग, स्ट्रीक और ज़रूरी शॉर्टकट तैयार हैं।`;
      }
      if (lang === 'hinglish') {
        const greet = viewerName
          ? `Hey ${viewerName}, welcome!`
          : 'Hello dost, Goalbeam mein swagat hai!';
        return `${greet} Yeh aapka Command Center hai—jahan live progress ring, daily streak aur quick shortcuts milte hain.`;
      }
      const greet = viewerName
        ? `Hey ${viewerName}, welcome to Goalbeam!`
        : 'Hey there, welcome to Goalbeam!';
      return `${greet} Here is your Command Center with your live progress ring, streak, and quick shortcuts.`;
    },
  },
  {
    id: 'header-themes',
    screen: 'dashboard',
    targetSelector: '[data-guide-target="theme-switcher"]',
    minStayMs: 5200,
    title: {
      en: 'Five Studio Themes & Quick Header',
      hi: 'पांच थीम मोड्स और हेडर टूल्स',
      hinglish: '5 Study Themes & Quick Header',
    },
    pointerLabel: {
      en: 'Theme Switcher',
      hi: 'थीम चयनकर्ता',
      hinglish: '5 Themes Bar',
    },
    getNarration: (lang) => {
      if (lang === 'hi') {
        return 'ऊपर हेडर से आप इसे ऑफलाइन ऐप बना सकते हैं और पाँच खूबसूरत थीम बदल सकते हैं—देखिए रंग अभी लाइव बदल रहे हैं!';
      }
      if (lang === 'hinglish') {
        return 'Upar header se aap offline app install kar sakte hain aur 5 themes switch kar sakte hain—dekhiye colors abhi live badal rahe hain!';
      }
      return 'Up top, install Goalbeam as an offline app and switch themes anytime—watch the colors shift live right now!';
    },
    runDemo: (actions, durationMs) => {
      const dur = Math.max(3600, durationMs || 5200);
      const t1 = window.setTimeout(() => actions.previewTheme('light'), Math.round(dur * 0.18));
      const t2 = window.setTimeout(() => actions.previewTheme('gold'), Math.round(dur * 0.48));
      const tRestore = window.setTimeout(() => actions.restoreTheme(), Math.round(dur * 0.78));
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
        window.clearTimeout(tRestore);
        actions.restoreTheme();
      };
    },
  },
  {
    id: 'extras-vault',
    screen: 'dashboard',
    targetSelector: '[data-guide-target="extras-vault"]',
    minStayMs: 4800,
    title: {
      en: 'Achievements, Certificates & Vault',
      hi: 'सर्टिफिकेट और एक्स्ट्रा वॉल्ट',
      hinglish: 'Achievements & Extras Vault',
    },
    pointerLabel: {
      en: 'Extras Vault',
      hi: 'एक्स्ट्रा वॉल्ट',
      hinglish: 'Extras Vault',
    },
    getNarration: (lang) => {
      if (lang === 'hi') {
        return 'यह आपका एक्स्ट्रा वॉल्ट है—इसे खोलते ही एआई स्टूडियो, आपका सर्टिफिकेट और लाइव स्टूडेंट रफ्तार दिख जाती है।';
      }
      if (lang === 'hinglish') {
        return 'Yeh hai Extras Vault—open karte hi Master AI Studio, aapka academic certificate aur live student pulse dikh jaata hai.';
      }
      return 'Here is your Extras Vault—open it anytime for Master AI Studio, your widescreen certificate, and live student activity.';
    },
    runDemo: (actions, durationMs) => {
      const dur = Math.max(3400, durationMs || 4800);
      const tExpand = window.setTimeout(
        () => actions.setExtrasExpanded(true),
        Math.round(dur * 0.16)
      );
      const tCollapse = window.setTimeout(
        () => actions.setExtrasExpanded(false),
        Math.round(dur * 0.82)
      );
      return () => {
        window.clearTimeout(tExpand);
        window.clearTimeout(tCollapse);
        actions.setExtrasExpanded(false);
      };
    },
  },
  {
    id: 'kpi-targets',
    screen: 'dashboard',
    targetSelector: '[data-guide-target="kpi-strip"]',
    minStayMs: 4800,
    title: {
      en: 'Exam Countdown & Stage-Wise Daily Target',
      hi: 'काउंटडाउन और स्टेज-वार डेली टारगेट',
      hinglish: 'Countdown & Stage-Wise Target',
    },
    pointerLabel: {
      en: 'Stage Priority Strip',
      hi: 'डेली टारगेट पैनल',
      hinglish: 'Stage Priority Strip',
    },
    getNarration: (lang) => {
      if (lang === 'hi') {
        return 'यह पैनल आपका काउंटडाउन और स्मार्ट डेली टारगेट दिखाता है, जो पहले सभी विषयों की एनसीईआरटी पूरी करवाता है।';
      }
      if (lang === 'hinglish') {
        return 'Is strip par live exam countdown aur smart Daily Target rehta hai, jo pehle sabhi subjects ki NCERT complete karwata hai.';
      }
      return 'This strip tracks your exam countdown and smart Daily Target, finishing NCERT across subjects before unlocking the next stages.';
    },
  },
  {
    id: 'chapters-matrix',
    screen: 'chapters',
    targetSelector: '[data-guide-target="chapters-controls"]',
    minStayMs: 5000,
    title: {
      en: 'Chapters & 4-Stage Mastery Grid',
      hi: 'अध्याय और चार-स्टेज मास्टरी',
      hinglish: 'Chapters & 4-Stage Grid',
    },
    pointerLabel: {
      en: 'Chapters Controls',
      hi: 'अध्याय कंट्रोल बार',
      hinglish: 'Chapters Matrix',
    },
    getNarration: (lang) => {
      if (lang === 'hi') {
        return 'चैप्टर्स में हर विषय के लाल, पीले और हरे ज़ोन साफ दिखते हैं—बस एक टैप में अपना स्टेज और नोट्स अपडेट करें।';
      }
      if (lang === 'hinglish') {
        return 'Chapters mein har subject ke Red, Yellow aur Green zones dikhte hain—bas ek tap mein apna stage aur notes save karein.';
      }
      return 'Welcome to Chapters! Every subject shows Red, Yellow, or Green priority zones—tap any stage to log progress or notes.';
    },
  },
  {
    id: 'practice-arena',
    screen: 'practice',
    targetSelector: '[data-guide-target="practice-controls"]',
    minStayMs: 5200,
    title: {
      en: 'Quiz Arena & Digraj Sir SST Tests',
      hi: 'प्रैक्टिस अरीना और दिगराज सर टेस्ट',
      hinglish: 'Practice & Digraj SST Test',
    },
    pointerLabel: {
      en: 'Practice & Digraj SST',
      hi: 'प्रैक्टिस और दिगराज टेस्ट',
      hinglish: 'Practice Arena',
    },
    getNarration: (lang) => {
      if (lang === 'hi') {
        return 'यहाँ प्रैक्टिस में अध्याय क्विज़, अस्सी नंबर के मॉक टेस्ट, फ्लैशकार्ड्स और सोशल साइंस के लिए दिगराज सर टेस्ट मौजूद हैं।';
      }
      if (lang === 'hinglish') {
        return 'Yahan Practice mein chapter quiz, eighty mark mocks, flashcards aur Social Science ke liye Digraj Sir tests ready hain!';
      }
      return 'Test yourself here with chapter quizzes, eighty mark mocks, and flashcards—plus Digraj Sir tests for Social Science!';
    },
  },
  {
    id: 'resources-vault',
    screen: 'resources',
    targetSelector: '[data-guide-target="resources-wizard"]',
    minStayMs: 4800,
    title: {
      en: 'Verified Resources & Dual Mirrors',
      hi: 'वेरिफाइड पीडीएफ और एनसीईआरटी मिरर्स',
      hinglish: 'Resources & Dual Mirrors',
    },
    pointerLabel: {
      en: 'Resource Wizard',
      hi: 'रिसोर्स विज़ार्ड',
      hinglish: 'Resources Finder',
    },
    getNarration: (lang) => {
      if (lang === 'hi') {
        return 'चार-स्टेप फाइंडर से आधिकारिक सैंपल पेपर और एनसीईआरटी तुरंत पाएं—साथ में ई-पाठशाला और दीक्षा के बैकअप लिंक भी हैं।';
      }
      if (lang === 'hinglish') {
        return 'Four-step finder se official sample papers aur NCERT turant paayein, saath mein e-Pathshala aur Diksha ke backup links bhi hain.';
      }
      return 'Find official sample papers and NCERT chapters fast using the four-step wizard, backed by e Pathshala and Diksha mirrors.';
    },
  },
  {
    id: 'planner-schedule',
    screen: 'planner',
    targetSelector: '[data-guide-target="planner-workspace"]',
    minStayMs: 4600,
    title: {
      en: 'Daily Timetable & Exam Date-Sheet',
      hi: 'टाइमटेबल और एग्जाम डेट-शीट',
      hinglish: 'Timetable & Date-Sheet',
    },
    pointerLabel: {
      en: 'Smart Planner',
      hi: 'स्टडी प्लानर',
      hinglish: 'Smart Planner',
    },
    getNarration: (lang) => {
      if (lang === 'hi') {
        return 'स्मार्ट प्लानर में अपने रोज़ के स्टडी टाइम स्लॉट सजाएं और साथ में अपनी बोर्ड डेट-शीट का काउंटडाउन देखें।';
      }
      if (lang === 'hinglish') {
        return 'Smart Planner mein apna daily timetable set karein aur saath hi board exam date-sheet ka exact countdown dekhein.';
      }
      return 'Inside Smart Planner, organize your daily study slots right alongside your board exam date-sheet and countdown.';
    },
  },
  {
    id: 'insights-analytics',
    screen: 'insights',
    targetSelector: '[data-guide-target="insights-panels"]',
    minStayMs: 4800,
    title: {
      en: 'Trajectory Graph, Pace & Focus Topics',
      hi: 'प्रोग्रेस ग्राफ, ज़ोन और फोकस टॉपिक्स',
      hinglish: 'Trajectory Graph, Zones & Topics',
    },
    pointerLabel: {
      en: 'Insights Workspace',
      hi: 'इंसाइट्स पैनल',
      hinglish: 'Insights Analytics',
    },
    getNarration: (lang) => {
      if (lang === 'hi') {
        return 'इंसाइट्स में आपका प्रोग्रेस ग्राफ, सब्जेक्ट पेस ज़ोन और वो खास टॉपिक्स दिखते हैं जिन पर ध्यान देना ज़रूरी है।';
      }
      if (lang === 'hinglish') {
        return 'Insights mein aapka progress graph, subject pace zones aur wo focus topics milte hain jin par extra dhyan dena hai.';
      }
      return 'Insights gives you a clear progress graph, subject pace zones, and exact focus topics to revise next.';
    },
  },
  {
    id: 'focus-garden',
    screen: 'focus',
    targetSelector: '[data-guide-target="focus-garden-workspace"]',
    minStayMs: 4800,
    title: {
      en: '3D Miniature Focus Garden',
      hi: 'थ्रीडी फोकस गार्डन और टाइमर',
      hinglish: '3D Focus Garden Timer',
    },
    pointerLabel: {
      en: '3D Focus Garden',
      hi: 'थ्रीडी फोकस गार्डन',
      hinglish: '3D Focus Garden',
    },
    getNarration: (lang) => {
      if (lang === 'hi') {
        return 'थ्रीडी फोकस गार्डन में टाइमर चलाकर अपना पौधा उगाएं—यह आपको बिना भटके पढ़ाई में जमाए रखता है।';
      }
      if (lang === 'hinglish') {
        return 'Three D Focus Garden mein timer lagakar apna plant grow karein—yeh bina distract huye focus rakhne mein madad karta hai.';
      }
      return 'Stay consistent in the Three D Focus Garden—every study timer grows your tree while keeping distractions away.';
    },
  },
  {
    id: 'aura-ai-studio',
    screen: 'aura-ai',
    targetSelector: '[data-guide-target="aura-ai-workspace"]',
    minStayMs: 4800,
    title: {
      en: 'Goalbeam AI Multi-Modal Suite',
      hi: 'गोलबीम एआई स्टडी स्टूडियो',
      hinglish: 'Goalbeam AI Studio',
    },
    pointerLabel: {
      en: 'Goalbeam AI Suite',
      hi: 'एआई स्टडी सूट',
      hinglish: 'AI Study Suite',
    },
    getNarration: (lang) => {
      if (lang === 'hi') {
        return 'कोई सवाल अटके तो गोलबीम एआई सूट खोलें—यहाँ ट्यूटर, डायग्राम, वेब सर्च और फोकस म्यूज़िक सब एक साथ हैं।';
      }
      if (lang === 'hinglish') {
        return 'Koi doubt aaye toh Goalbeam AI Suite kholein—yahan Mind Desk tutor, diagrams, web search aur focus music sab milega.';
      }
      return 'Stuck on a doubt? Open Goalbeam AI Suite for Mind Desk tutoring, visual diagrams, web search, and focus music.';
    },
  },
  {
    id: 'settings-cloud-sync',
    screen: 'settings',
    targetSelector: '[data-guide-target="settings-sections"]',
    minStayMs: 4800,
    title: {
      en: 'Cross-Device Sync & 25 Languages',
      hi: 'क्लाउड सिंक और पच्चीस भाषाएं',
      hinglish: 'Cloud Sync & Settings',
    },
    pointerLabel: {
      en: 'Profile & Cloud Sync',
      hi: 'प्रोफाइल और क्लाउड सिंक',
      hinglish: 'Settings & Sync',
    },
    getNarration: (lang) => {
      if (lang === 'hi') {
        return 'सेटिंग्स में Google सिंक जोड़कर हर डिवाइस पर डेटा सुरक्षित रखें और पच्चीस भाषाओं में से अपनी भाषा चुनें।';
      }
      if (lang === 'hinglish') {
        return 'Settings mein Google Cloud Sync connect karke har device par progress safe rakhein aur 25 languages mein padhai karein.';
      }
      return 'In Settings, link your Google account for cross-device cloud sync and choose from twenty five comfortable languages.';
    },
  },
  {
    id: 'tour-finale',
    screen: 'dashboard',
    targetSelector: '[data-guide-target="hero-welcome"]',
    minStayMs: 4500,
    isFinale: true,
    title: {
      en: 'You Are All Set for 95+ Mastery!',
      hi: 'बोर्ड परीक्षा में सफलता के लिए तैयार!',
      hinglish: 'Ready for 95+ Board Mastery!',
    },
    pointerLabel: {
      en: 'Ready to Begin!',
      hi: 'शुरू करने के लिए तैयार',
      hinglish: 'Ready to Start!',
    },
    getNarration: (lang, viewerName) => {
      if (lang === 'hi') {
        const who = viewerName ? `, ${viewerName}` : '';
        return `बस अब आप पूरी तरह तैयार हैं${who}! पूरे आत्मविश्वास के साथ पढ़ाई शुरू करें—ऑल द बेस्ट!`;
      }
      if (lang === 'hinglish') {
        const who = viewerName ? `, ${viewerName}` : '';
        return `Bas ab aap bilkul ready hain${who}! Poore confidence ke saath padhai shuru kijiye—all the best!`;
      }
      const who = viewerName ? `, ${viewerName}` : '';
      return `And you are all set${who}! Close this card anytime and crush your study goals!`;
    },
  },
];
