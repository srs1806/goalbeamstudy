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
    minStayMs: 6500,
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
          ? `स्वागत है ${viewerName}! गोल्बीम के स्मार्ट स्टडी टूर में आपका हार्दिक अभिनंदन है।`
          : 'स्वागत है! गोल्बीम के स्मार्ट स्टडी टूर में आपका हार्दिक अभिनंदन है।';
        return `${greet} यह आपका होम कमांड सेंटर है, जहाँ आपका लाइव सिलेबस रिंग, डेली स्टडी स्ट्रीक, रिसोर्सेस और 95 प्लस एग्जाम हब तुरंत सामने रहते हैं।`;
      }
      if (lang === 'hinglish') {
        const greet = viewerName
          ? `Swagat hai ${viewerName}! Goalbeam ke interactive guide mein aapka welcome hai.`
          : 'Swagat hai Goalbeam mein! Aapke smart study tour mein welcome hai.';
        return `${greet} Yahan Hero Command Center par aapka live completion ring, daily study streak, Resources button aur 95 plus Exam Hub ek hi nazar mein milte hain.`;
      }
      const greet = viewerName
        ? `Welcome ${viewerName}! Ready to explore Goalbeam together?`
        : 'Welcome to Goalbeam! Let us take a quick live tour together.';
      return `${greet} Right here on your Hero Command Center, you get your live syllabus completion ring, daily study streak, and one-tap shortcuts to Resources and the 95 plus Exam Hub.`;
    },
  },
  {
    id: 'header-themes',
    screen: 'dashboard',
    targetSelector: '[data-guide-target="theme-switcher"]',
    minStayMs: 6800,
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
        return 'ऊपर हेडर में आप ऑफलाइन ऐप इंस्टॉल कर सकते हैं और पांच शानदार थीम मोड्स जैसे पर्ल लाइट, एम्बर गोल्ड या प्रिज्म के बीच लाइव स्विच कर सकते हैं। देखिए, रंग अभी लाइव बदल रहे हैं।';
      }
      if (lang === 'hinglish') {
        return 'Upar header bar se aap offline app install kar sakte hain aur 5 stunning themes jaise Pearl Light, Amber Gold ya Prism ke beech live switch kar sakte hain. Dekhiye theme abhi live change ho rahi hai.';
      }
      return 'Up in the top header, you can install Goalbeam as an offline app and switch smoothly between five visual themes including Pearl Light, Amber Gold, and Prism. Watch it preview live right now!';
    },
    runDemo: (actions, durationMs) => {
      const dur = Math.max(4500, durationMs || 6800);
      const t1 = window.setTimeout(() => actions.previewTheme('light'), Math.round(dur * 0.42));
      const t2 = window.setTimeout(() => actions.previewTheme('gold'), Math.round(dur * 0.64));
      const t3 = window.setTimeout(() => actions.previewTheme('cyberpunk'), Math.round(dur * 0.82));
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
        window.clearTimeout(t3);
        actions.restoreTheme();
      };
    },
  },
  {
    id: 'extras-vault',
    screen: 'dashboard',
    targetSelector: '[data-guide-target="extras-vault"]',
    minStayMs: 6800,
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
        return 'यह है एक्स्ट्रा और अचीवमेंट वॉल्ट। इसके अंदर से आप सीधे मास्टर एआई स्टूडियो खोल सकते हैं, अपना वाइडस्क्रीन सर्टिफिकेट फ्लेक्स कर सकते हैं और लाइव स्टडी एक्टिविटी देख सकते हैं।';
      }
      if (lang === 'hinglish') {
        return 'Ab dekhte hain Extras aur Achievements Vault! Yahan click karte hi Master AI Studio, widescreen 16 by 9 Academic Certificate aur live India-wide chapter stats khul jaate hain.';
      }
      return 'Next is the Extras and Achievements Vault. Expanding this drawer gives instant access to Master A I Studio, your shareable widescreen achievement certificate, and live student activity across India.';
    },
    runDemo: (actions, durationMs) => {
      const dur = Math.max(4500, durationMs || 6800);
      const tExpand = window.setTimeout(
        () => actions.setExtrasExpanded(true),
        Math.round(dur * 0.26)
      );
      return () => {
        window.clearTimeout(tExpand);
        actions.setExtrasExpanded(false);
      };
    },
  },
  {
    id: 'kpi-targets',
    screen: 'dashboard',
    targetSelector: '[data-guide-target="kpi-strip"]',
    minStayMs: 6200,
    title: {
      en: 'Exam Countdown & Priority Targets',
      hi: 'बोर्ड काउंटडाउन और डेली टारगेट',
      hinglish: 'Countdown & Daily Targets',
    },
    pointerLabel: {
      en: 'KPI Progress Strip',
      hi: 'डेली टारगेट पैनल',
      hinglish: 'Daily KPI Strip',
    },
    getNarration: (lang) => {
      if (lang === 'hi') {
        return 'यह तीन-कार्ड प्रोग्रेस स्ट्रिप आपके पहले बोर्ड पेपर के बचे हुए दिन, रोज़ाना स्टेज लक्ष्य जो सुबह पांच बजे रिफ्रेश होता है, और पूरे सिलेबस की तैयारी दिखाती है।';
      }
      if (lang === 'hinglish') {
        return 'Yeh 3-KPI progress strip aapke first paper ka live countdown, har roz morning five AM par roll-over hone wala stage target aur overall board readiness clear dikhati hai.';
      }
      return 'This three-card progress strip tracks exact days left until your first board paper, your daily stage goal with five A M rollover, and your overall board readiness score.';
    },
  },
  {
    id: 'chapters-matrix',
    screen: 'chapters',
    targetSelector: '[data-guide-target="chapters-controls"]',
    minStayMs: 7400,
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
        return 'चैप्टर्स सेक्शन में सभी चौवन सीबीएसई कक्षा दस विषय शामिल हैं। हर चैप्टर पर लाल, पीला या हरा प्रायोरिटी ज़ोन दिखता है और एक टैप से आप स्टेज को डन मार्क या फास्ट कैच-अप कर सकते हैं।';
      }
      if (lang === 'hinglish') {
        return 'Chapters workspace mein 54 C B S E Class 10 subjects ready hain! Har chapter par Red, Yellow ya Green priority zone badge hai, saath mein 1-tap stage cycling aur Fast Catch-Up batch completion bhi.';
      }
      return 'Welcome to Chapters and Stage Mastery covering all fifty four Class ten subjects. Every chapter displays its Red, Yellow, or Green priority zone, one-tap stage completion, personal notes, and Fast Catch-Up.';
    },
  },
  {
    id: 'practice-arena',
    screen: 'practice',
    targetSelector: '[data-guide-target="practice-controls"]',
    minStayMs: 7800,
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
        return 'प्रैक्टिस अरीना में चैप्टर-लॉक्ड दस प्रश्न क्विज़, अस्सी मार्क तीन घंटे का मॉक पेपर और फ्लैशकार्ड्स मिलते हैं। खास बात यह है कि सोशल साइंस चुनते ही दिगराज सिंह राजपूत टेस्ट अपने आप शुरू हो जाता है।';
      }
      if (lang === 'hinglish') {
        return 'Practice Arena mein milte hain chapter-locked ten MCQ sprints, competency answers, eighty mark mock papers aur flashcards. Aur jab aap Social Science select karte hain, Digraj Singh Rajput test automatically active ho jaata hai!';
      }
      return 'Here in Board Practice, you get chapter-locked multiple choice sprints, competency questions, eighty mark mock exams, and flashcards. Best of all, selecting Social Science automatically activates the Digraj Singh Rajput test bank!';
    },
  },
  {
    id: 'resources-vault',
    screen: 'resources',
    targetSelector: '[data-guide-target="resources-wizard"]',
    minStayMs: 7400,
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
        return 'रिसोर्सेस वॉल्ट में ऊपर सीबीएसई के आधिकारिक पोर्टल और नीचे चार-स्टेप फाइंडर विज़ार्ड है। यहाँ हर किताब के साथ ई-पाठशाला और दीक्षा का बैकअप मिरर लिंक भी है ताकि पढ़ाई कभी न रुके।';
      }
      if (lang === 'hinglish') {
        return 'Resources Vault mein official C B S E sample paper tabs aur 4-step finder wizard milta hai. Har chapter par N C E R T ke saath e Pathshala aur Diksha ka dual backup mirror hai taaki files kabhi fail na hon.';
      }
      return 'The Resources Vault puts official board sample papers, previous papers, and a clean four-step finder wizard at your fingertips, pairing textbooks with official e Pathshala and Diksha backup mirrors.';
    },
  },
  {
    id: 'planner-schedule',
    screen: 'planner',
    targetSelector: '[data-guide-target="planner-workspace"]',
    minStayMs: 6500,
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
        return 'स्मार्ट प्लानर में आप अपने सुबह और शाम के स्टडी ब्लॉक बना सकते हैं और सीधे दायीं ओर अपनी विषय-वार परीक्षा डेट-शीट सेट करके असली काउंटडाउन देख सकते हैं।';
      }
      if (lang === 'hinglish') {
        return 'Smart Planner mein aap apna daily study timetable block-by-block manage kar sakte hain, aur bagal mein Board Exam Date-Sheet set karke har paper ka live countdown track kar sakte hain.';
      }
      return 'Inside the Smart Planner, organize your daily study slots alongside an editable subject-by-subject Board Exam Date-Sheet so you always know which paper comes next.';
    },
  },
  {
    id: 'insights-analytics',
    screen: 'insights',
    targetSelector: '[data-guide-target="insights-panels"]',
    minStayMs: 7400,
    title: {
      en: 'Today Output & Improvement Topics',
      hi: 'टुडे रिपोर्ट और इम्प्रूवमेंट टॉपिक्स',
      hinglish: 'Insights & Weak Topics',
    },
    pointerLabel: {
      en: 'Insights 2-Panel View',
      hi: 'इंसाइट्स पैनल',
      hinglish: 'Insights Workspace',
    },
    getNarration: (lang) => {
      if (lang === 'hi') {
        return 'इंसाइट्स में बायां पैनल बताता है कि आज कितनी पढ़ाई हुई और सिलेबस कितना पूरा हुआ, जबकि दायां पैनल सुधार के सटीक टॉपिक्स और अलग रेड, येलो या ग्रीन ज़ोन ड्रॉपडाउन दिखाता है।';
      }
      if (lang === 'hinglish') {
        return 'Insights section mein left panel dikhata hai aaj ka kaam aur overall syllabus graph, jabki right panel batata hai ki kis subject ke kaunse exact topic par dhyan dena hai, plus clean Priority Zone dropdown!';
      }
      return 'In Study Insights, the left panel shows your output today and overall syllabus trajectory, while the right panel pinpoints exact topics to improve plus a clean dropdown for Red, Yellow, and Green priority zones.';
    },
  },
  {
    id: 'focus-garden',
    screen: 'focus',
    targetSelector: '[data-guide-target="focus-garden-workspace"]',
    minStayMs: 6800,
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
        return 'यह थ्रीडी फोकस गार्डन है! जब आप पोमोडोरो टाइमर चलाते हैं तो आपका वर्चुअल पेड़ आठ चरणों में बड़ा होता है, और टैब बदलने पर पत्तियाँ झड़कर आपको फोकस बनाए रखने की याद दिलाती हैं।';
      }
      if (lang === 'hinglish') {
        return 'Yeh hai aapka Three D Focus Garden! Pomodoro sprint chalu hote hi aapka 3D tree 8 stages mein grow karta hai, aur tab switch karne par leaf-shedding alert aapko focus wapas laane ki yaad dilata hai.';
      }
      return 'Here is the three D Focus Garden! Every study sprint grows your virtual tree across eight stages, while smart tab-switch detection nudges you right back to deep focus.';
    },
  },
  {
    id: 'aura-ai-studio',
    screen: 'aura-ai',
    targetSelector: '[data-guide-target="aura-ai-workspace"]',
    minStayMs: 7200,
    title: {
      en: 'Goalbeam AI Multi-Modal Suite',
      hi: 'गोल्बीम एआई स्टडी स्टूडियो',
      hinglish: 'Goalbeam AI Studio',
    },
    pointerLabel: {
      en: 'Goalbeam AI Suite',
      hi: 'एआई स्टडी सूट',
      hinglish: 'AI Study Suite',
    },
    getNarration: (lang) => {
      if (lang === 'hi') {
        return 'गोल्बीम एआई सूट में माइंड डेस्क चैट, कैनवास क्राफ्ट डायग्राम, पल्स रडार वेब सर्च, वॉइस ट्यूटर और सोनिक फ्लो फोकस म्यूज़िक जैसे नौ विशेष अध्ययन स्टूडियो एक ही जगह उपलब्ध हैं।';
      }
      if (lang === 'hinglish') {
        return 'Goalbeam A I Suite mein aapke doubts solve karne ke liye Mind Desk Tutor, Canvas Craft visual diagrams, Pulse Radar web search, voice briefing aur Sonic Flow focus music sab ek saath milte hain.';
      }
      return 'Inside the Goalbeam A I Suite, explore specialized study modes like Mind Desk Tutor, Canvas Craft visual diagrams, Pulse Radar web search, voice briefings, and Sonic Flow study music.';
    },
  },
  {
    id: 'settings-cloud-sync',
    screen: 'settings',
    targetSelector: '[data-guide-target="settings-sections"]',
    minStayMs: 7000,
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
        return 'प्रोफाइल और सेटिंग्स में आप अपना Google अकाउंट जोड़कर किसी भी दूसरे फोन या कंप्यूटर पर अपनी सारी स्ट्रीक और प्रोग्रेस अपने-आप लाइव सिंक कर सकते हैं, साथ ही पच्चीस स्टडी भाषाएं भी बदल सकते हैं।';
      }
      if (lang === 'hinglish') {
        return 'Settings mein Google Cloud Sync se apna Google account connect karein taaki kisi bhi doosre mobile ya laptop par aapka exact syllabus aur streak automatically update hota rahe, plus 25 study languages!';
      }
      return 'Finally, inside Profile and Settings, connect your Google account for Automatic Cross-Device Sync so your streaks and completed chapters stay updated live across all your devices, alongside twenty five study languages.';
    },
  },
  {
    id: 'tour-finale',
    screen: 'dashboard',
    targetSelector: '[data-guide-target="hero-welcome"]',
    minStayMs: 5500,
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
        const who = viewerName ? `${viewerName}, ` : '';
        return `बधाई हो ${who}आपका गोल्बीम गाइडेड टूर पूरा हो गया है! अब आप आत्मविश्वास के साथ पढ़ाई शुरू कर सकते हैं या नीचे से टूर फिर से सुन सकते हैं। शुभकामनाएं!`;
      }
      if (lang === 'hinglish') {
        const who = viewerName ? `${viewerName}, ` : '';
        return `Shabash ${who}aapka Goalbeam guided tour complete ho gaya hai! Ab full confidence ke saath apni board exam preparation start karein, ya zarurat ho toh yahin se tour replay karein!`;
      }
      const who = viewerName ? `, ${viewerName}` : '';
      return `That wraps up our tour${who}! You are completely ready to crush your board goals on Goalbeam. Hit close to dive in, or replay any time!`;
    },
  },
];
