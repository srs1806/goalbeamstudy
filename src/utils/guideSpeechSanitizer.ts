export type GuideVoiceLanguage = 'hi' | 'hinglish' | 'en';

/**
 * Strip emojis, markdown formatting, URLs, and rewrite awkward tokens so the voice
 * speaks naturally and smoothly without choppy letter-by-letter pauses.
 * Shared identically between browser client and server cache warmer so SHA-256 keys match.
 */
export function sanitizeGuideSpeechText(
  rawText: string,
  lang: GuideVoiceLanguage
): string {
  const andWord = lang === 'hi' ? 'और' : 'aur';
  const percentWord = lang === 'hi' ? 'प्रतिशत' : 'percent';
  const markWord = lang === 'hi' ? 'मार्क' : 'mark';
  const resolvedAndWord = lang === 'en' ? 'and' : andWord;

  return String(rawText || '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, ' ')
    .replace(/https?:\/\/[^\s]+/gi, 'official portal link')
    .replace(/[*_`~#]+/g, '')
    .replace(/\bGOALBEAM\b/gi, 'Goalbeam')
    .replace(/\bDIKSHA\b/gi, 'Diksha')
    .replace(/\bePathshala\b/gi, 'e-Pathshala')
    .replace(/\bDSR\b/g, 'Digraj Sir')
    .replace(/\bSST\b/g, 'Social Science')
    .replace(/\bPYQs?\b/gi, (m) => (m.endsWith('s') ? 'previous year papers' : 'previous year paper'))
    .replace(/\bSQPs?\b/gi, (m) => (m.endsWith('s') ? 'sample papers' : 'sample paper'))
    .replace(/\bMCQs?\b/gi, (m) => (m.endsWith('s') ? 'multiple choice quizzes' : 'multiple choice quiz'))
    .replace(/\bPWA\b/g, 'offline app')
    .replace(/\bKPIs?\b/gi, 'key progress targets')
    .replace(/\bMindDesk\b/gi, 'Mind Desk')
    .replace(/\bCanvasCraft\b/gi, 'Canvas Craft')
    .replace(/\bPulseRadar\b/gi, 'Pulse Radar')
    .replace(/\bScholarCast\b/gi, 'Scholar Cast')
    .replace(/\bSonicFlow\b/gi, 'Sonic Flow')
    .replace(/\b3D\b/g, '3 D')
    .replace(/\b16:9\b/g, '16 by 9 widescreen')
    .replace(/\b5:00 AM\b/gi, '5 AM')
    .replace(/\b95\+/g, '95 plus')
    .replace(/\b80-Mark\b/gi, `80 ${markWord}`)
    .replace(/(\d+)\s*%/g, `$1 ${percentWord}`)
    .replace(/\s*&\s*/g, ` ${resolvedAndWord} `)
    .replace(/\s*[·•|—–]+\s*/g, ', ')
    .replace(/([A-Za-z\u0900-\u097F])\s*\/\s*([A-Za-z\u0900-\u097F])/g, '$1, $2')
    .replace(/\s*\/\s*/g, ', ')
    .replace(/,\s*,+/g, ',')
    .replace(/\s+/g, ' ')
    .trim();
}
