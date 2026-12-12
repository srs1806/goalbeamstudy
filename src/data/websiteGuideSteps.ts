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
          ? `अरे वाह, स्वागत है ${viewerName}! चलिए आज मैं आपको आपके नए गोलबीम स्टडी पार्टनर से रूबरू कराता हूँ।`
          : 'नमस्ते दोस्त, गोलबीम में आपका दिल से स्वागत है! चलिए मिलकर देखते हैं कि यह आपकी तैयारी कैसे आसान बनाएगा।';
        return `${greet} सामने यह आपका होम कमांड सेंटर है—यहाँ आपकी लाइव प्रोग्रेस रिंग, डेली स्टडी स्ट्रीक, और ऊपर ही रिसोर्सेस व 95 प्लस एग्जाम हब के शॉर्टकट हर वक्त तैयार रहते हैं।`;
      }
      if (lang === 'hinglish') {
        const greet = viewerName
          ? `Hey ${viewerName}, welcome! Chaliye saath mein dekhte hain aapka smart Goalbeam workspace kaise kaam karta hai.`
          : 'Hello dost, Goalbeam mein aapka swagat hai! Chaliye ek quick friendly tour lete hain.';
        return `${greet} Saamne yeh aapka Hero Command Center hai—jahan aapki live completion ring, daily study streak, Resources aur 95 plus Exam Hub bas ek tap door hain!`;
      }
      const greet = viewerName
        ? `Hey ${viewerName}, welcome! So glad you are here—let us walk through your study space together.`
        : 'Hey there, welcome to Goalbeam! Let us take a quick, friendly walk through your study companion together.';
      return `${greet} Look right here on your Hero Command Center: you have your live syllabus ring, your daily streak, and one-tap shortcuts straight to Resources and the 95 plus Exam Hub.`;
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
        return 'अब ऊपर हेडर की तरफ देखिए! यहाँ से आप इसे ऑफलाइन ऐप की तरह इंस्टॉल कर सकते हैं, और पर्ल लाइट, एम्बर गोल्ड या प्रिज्म जैसे पांच खूबसूरत थीम चुन सकते हैं। देखिए, रंग अभी आपकी स्क्रीन पर बदल रहे हैं—लग रहा है न कमाल?';
      }
      if (lang === 'hinglish') {
        return 'Ab upar header bar dekhiye! Yahan se aap offline app install kar sakte hain, aur Pearl Light, Amber Gold ya Prism jaise 5 zabardast themes try kar sakte hain. Notice kijiye, colors abhi live badal rahe hain—lag raha hai na fresh?';
      }
      return 'Look right up at the top header bar! Here you can save Goalbeam as an offline app and switch vibes anytime between five studio themes like Pearl Light, Amber Gold, and Prism. Watch the screen shift live right now—pretty cool, right?';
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
        return 'ये छोटा सा ड्रॉअर आपका एक्स्ट्रा और अचीवमेंट वॉल्ट है। इसे खोलते ही आपको मास्टर एआई स्टूडियो, आपका अपना वाइडस्क्रीन सर्टिफिकेट फ्लेक्स करने का विकल्प, और देश भर के छात्रों की लाइव स्टडी रफ्तार दिख जाती है।';
      }
      if (lang === 'hinglish') {
        return 'Yeh hai aapka Extras aur Achievements Vault! Ise open karte hi Master AI Studio, aapka shareable 16 by 9 Academic Certificate aur poore India ke students ka live progress pulse saamne aa jaata hai.';
      }
      return 'Now check out the Extras and Achievements Vault! Open this drawer whenever you want Master AI Studio, your shareable widescreen achievement certificate, or a peek at live student progress across India.';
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
    minStayMs: 6800,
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
        return 'इस पैनल में आपका एग्जाम काउंटडाउन और स्मार्ट स्टेज-वार डेली टारगेट रहता है। मज़ेदार बात यह है कि पहले यह सभी विषयों की एनसीईआरटी पूरी करवाता है, फिर रेफरेंस बुक्स, और उसके बाद पीवाईक्यू व वर्कशीट चरणों को क्रम से अनलॉक करता है।';
      }
      if (lang === 'hinglish') {
        return 'Is strip par milta hai live board countdown aur smart stage-wise Daily Target! Sabse pehle yeh har subject ki NCERT finish karwata hai, phir Stage 2 mein Reference Books, aur phir PYQ aur Worksheets step-by-step unlock karta hai.';
      }
      return 'Notice how smart this three-card strip is: alongside your live exam countdown and overall readiness, your Daily Target prioritizes finishing NCERT across every subject first before unlocking Reference Books, Past Papers, and Worksheets stage by stage!';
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
        return 'चलिए अब चलते हैं चैप्टर्स सेक्शन में! यहाँ सभी चौवन कक्षा दस विषय मौजूद हैं। हर अध्याय पर लाल, पीला या हरा ज़ोन साफ बताता है कि क्या सबसे ज़रूरी है—और एक टैप से आप स्टेज पूरा कर सकते हैं या फास्ट कैच-अप चला सकते हैं।';
      }
      if (lang === 'hinglish') {
        return 'Chaliye ab Chapters workspace dekhte hain, jahan poore 54 Class 10 subjects ready hain! Har chapter par Red, Yellow ya Green priority zone dikhta hai—bas ek tap se stage complete karein, notes likhein ya Fast Catch-Up use karein.';
      }
      return 'Let us jump into Chapters and Stage Mastery covering all fifty four Class ten subjects! Every chapter clearly shows its Red, Yellow, or Green priority zone, and you can tap any stage pill to log progress, jot personal notes, or use Fast Catch-Up.';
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
        return 'तैयारी असली तभी होती है जब आप खुद को परखते हैं, है न? यहाँ प्रैक्टिस अरीना में दस-प्रश्न क्विज़, अस्सी नंबर का तीन घंटे वाला मॉक पेपर और फ्लैशकार्ड्स हैं—और सोशल साइंस चुनते ही दिगराज सिंह राजपूत टेस्ट अपने आप खुल जाता है!';
      }
      if (lang === 'hinglish') {
        return 'Asli confidence tab aata hai jab hum khud ko test karte hain, hai na? Yahan Practice Arena mein ten MCQ sprints, competency answers, eighty mark mock exams aur flashcards milte hain—aur Social Science chunte hi Digraj Sir test khud active ho jaata hai!';
      }
      return 'Real exam confidence comes from testing yourself, right? Right here in Board Practice, challenge yourself with chapter-locked quizzes, eighty mark mock exams, competency answers, and flashcards—plus selecting Social Science opens the Digraj Sir test bank!';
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
        return 'अब किताबें और सैंपल पेपर ढूंढने में बिल्कुल समय बर्बाद नहीं होगा। रिसोर्सेस वॉल्ट में ऊपर सीबीएसई के आधिकारिक पोर्टल हैं और नीचे चार-स्टेप फाइंडर—साथ में ई-पाठशाला और दीक्षा का बैकअप लिंक भी, ताकि कोई पीडीएफ कभी न अटके।';
      }
      if (lang === 'hinglish') {
        return 'Ab books ya sample papers dhoondhne mein time waste bilkul nahi hoga! Resources Vault mein official board papers aur easy 4-step finder wizard hai, aur har NCERT book ke saath e-Pathshala aur Diksha ka backup mirror bhi juda hai.';
      }
      return 'No more hunting around for study material! The Resources Vault organizes official sample papers and past papers with a simple four-step finder, pairing NCERT chapters with reliable e Pathshala and Diksha backup mirrors.';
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
        return 'एक शांत और पक्का रूटीन बड़ी से बड़ी परीक्षा आसान कर देता है। स्मार्ट प्लानर में आप अपने रोज़ के स्टडी टाइम स्लॉट सजा सकते हैं और ठीक साथ में विषय-वार बोर्ड डेट-शीट सेट करके हर पेपर का असली काउंटडाउन देख सकते हैं।';
      }
      if (lang === 'hinglish') {
        return 'Ek calm aur clear routine har tough exam ko easy bana deta hai. Smart Planner mein apna daily timetable slot-by-slot plan karein, aur right side mein apni Board Date-Sheet set karke har subject ka exact countdown dekhein.';
      }
      return 'A calm daily routine takes away half the exam stress. Inside Smart Planner, map out your daily study blocks right alongside your editable Board Exam Date-Sheet so every paper stays peacefully on track.';
    },
  },
  {
    id: 'insights-analytics',
    screen: 'insights',
    targetSelector: '[data-guide-target="insights-panels"]',
    minStayMs: 7400,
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
        return 'अब आइए इंसाइट्स में, जहाँ आपकी पूरी मेहनत का साफ़ आईना दिखता है! यहाँ आप इंटरैक्टिव प्रोग्रेस ग्राफ देख सकते हैं, सब्जेक्ट पेस व रेड-येलो-ग्रीन ज़ोन ड्रॉपडाउन जाँच सकते हैं, और ठीक उन टॉपिक्स को पकड़ सकते हैं जिनमें थोड़ा और अभ्यास चाहिए।';
      }
      if (lang === 'hinglish') {
        return 'Ab chalte hain Insights mein—jahan aapki mehnat ka clear mirror dikhta hai! Yahan interactive Syllabus Trajectory Graph hai, Subject Pace aur Priority Zone dropdown hai, aur Focus Topics tab aapko batata hai kis chapter par extra dhyan dena hai.';
      }
      return 'Welcome to Study Insights—your honest, motivating mirror of progress! Explore your interactive Syllabus Trajectory Graph, switch to Subject Pace and Priority Zones, or open Focus Topics to see the exact concepts worth revisiting next.';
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
        return 'यह मेरा सबसे पसंदीदा कोना है—आपका थ्रीडी फोकस गार्डन! जैसे ही आप पढ़ाई का टाइमर चलाते हैं, आपका नन्हा पौधा आठ चरणों में खिलकर बड़ा पेड़ बनता है, और ध्यान भटकने पर पत्तियाँ आपको प्यार से वापस फोकस करने की याद दिलाती हैं।';
      }
      if (lang === 'hinglish') {
        return 'Yeh section sach mein dil jeet leta hai—aapka Three D Focus Garden! Jaise hi aap timer start karte hain, aapka 3D plant 8 stages mein grow karta hai, aur distract hone par girne waali leaves aapko focus mein rehne ki pyaari yaad dilaati hain.';
      }
      return 'Now this might become your favorite spot—your Three D Focus Garden! Every study sprint nurtures your virtual tree through eight growth stages, while gentle leaf-shedding nudges keep distractions away.';
    },
  },
  {
    id: 'aura-ai-studio',
    screen: 'aura-ai',
    targetSelector: '[data-guide-target="aura-ai-workspace"]',
    minStayMs: 7200,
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
        return 'देर रात कोई सवाल अटक जाए तो घबराएं नहीं! गोलबीम एआई सूट में माइंड डेस्क ट्यूटर, कैनवास क्राफ्ट डायग्राम, वॉइस ब्रीफिंग और सोनिक फ्लो फोकस म्यूज़िक जैसे शानदार टूल्स हर समय आपकी मदद के लिए हाज़िर हैं।';
      }
      if (lang === 'hinglish') {
        return 'Late night agar koi tough doubt aa jaaye, toh tension bilkul mat lijiye! Goalbeam AI Suite mein Mind Desk Tutor, Canvas Craft visual diagrams, Pulse Radar web search aur Sonic Flow focus music har pal aapke saath hain.';
      }
      return 'Stuck on a tricky doubt late at night? Open the Goalbeam AI Suite for Mind Desk tutoring, Canvas Craft diagrams, live web search on Pulse Radar, audio briefings, and calming Sonic Flow study music.';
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
        return 'और अंत में प्रोफाइल और सेटिंग्स! यहाँ अपना Google अकाउंट जोड़कर आप किसी भी फोन या लैपटॉप पर अपनी स्ट्रीक और प्रोग्रेस सुरक्षित सिंक रख सकते हैं, साथ ही पच्चीस भाषाओं में से अपनी पसंदीदा भाषा भी चुन सकते हैं।';
      }
      if (lang === 'hinglish') {
        return 'Aur aakhir mein aate hain Profile aur Settings par! Yahan Google Cloud Sync connect karke aap apne kisi bhi phone ya laptop par apni streak aur progress hamesha live safe rakh sakte hain, aur 25 languages mein padhai kar sakte hain.';
      }
      return 'And finally, Profile and Settings! Connect your Google account here for seamless Cross-Device Cloud Sync so your streaks and chapters follow you everywhere, plus pick from twenty five comfortable study languages.';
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
        return `बधाई हो ${who}अब आप गोलबीम के हर फीचर से पूरी तरह वाकिफ़ हैं! पूरे आत्मविश्वास के साथ अपनी पहली पढ़ाई की शुरुआत करें—मैं जानता हूँ आप कमाल करेंगे। ऑल द बेस्ट!`;
      }
      if (lang === 'hinglish') {
        const who = viewerName ? `${viewerName}, ` : '';
        return `Shaabash ${who}ab aapko Goalbeam ke saare smart features bilkul ache se samajh aa gaye hain! Poore confidence ke saath apni board prep shuru kijiye—aap definitely rock karenge!`;
      }
      const who = viewerName ? `, ${viewerName}` : '';
      return `And that is the full tour${who}! Everything here is built to keep you calm, consistent, and proud of your progress. Whenever you are ready, close this card and crush your study goals!`;
    },
  },
];
