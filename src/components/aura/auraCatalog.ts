export type AuraWorkspaceId =
  | 'hub'
  | 'minddesk'
  | 'canvas'
  | 'scenereel'
  | 'kinetipic'
  | 'sonicflow'
  | 'voxpulse'
  | 'pulseradar'
  | 'echonote'
  | 'scholarcast';

export type AuraCategory = 'all' | 'conversation' | 'visual' | 'audio-research';

export type AuraFocusTier = 'core-study' | 'creative-audio';

export interface AuraWorkspaceMeta {
  id: Exclude<AuraWorkspaceId, 'hub'>;
  name: string;
  tagline: string;
  category: Exclude<AuraCategory, 'all'>;
  tier: AuraFocusTier;
  accentGradient: string;
  accentText: string;
  accentBorder: string;
}

export const AURA_WORKSPACES: AuraWorkspaceMeta[] = [
  {
    id: 'minddesk',
    name: 'MindDesk Dialogue',
    tagline: 'Multi-turn academic chat with memory, personas & reasoning tiers',
    category: 'conversation',
    tier: 'core-study',
    accentGradient: 'bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--accent-primary)]',
    accentText: 'text-[var(--accent-primary)]',
    accentBorder: 'hover:border-[var(--accent-primary)]/60',
  },
  {
    id: 'pulseradar',
    name: 'PulseRadar Search',
    tagline: 'Live web intelligence with verified CBSE sources and direct PDF links',
    category: 'audio-research',
    tier: 'core-study',
    accentGradient: 'bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--accent-primary)]',
    accentText: 'text-[var(--accent-primary)]',
    accentBorder: 'hover:border-[var(--accent-primary)]/60',
  },
  {
    id: 'echonote',
    name: 'EchoNote Scribe',
    tagline: 'Convert voice recordings or uploaded audio lectures into clean study notes',
    category: 'audio-research',
    tier: 'core-study',
    accentGradient: 'bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--accent-primary)]',
    accentText: 'text-[var(--accent-primary)]',
    accentBorder: 'hover:border-[var(--accent-primary)]/60',
  },
  {
    id: 'voxpulse',
    name: 'VoxPulse Live',
    tagline: 'Real-time two-way spoken study mentor with selectable voices & live subtitles',
    category: 'conversation',
    tier: 'core-study',
    accentGradient: 'bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--accent-primary)]',
    accentText: 'text-[var(--accent-primary)]',
    accentBorder: 'hover:border-[var(--accent-primary)]/60',
  },
  {
    id: 'canvas',
    name: 'CanvasCraft Studio',
    tagline: 'Generate study diagrams and customize uploaded notes with live filters',
    category: 'visual',
    tier: 'core-study',
    accentGradient: 'bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--accent-primary)]',
    accentText: 'text-[var(--accent-primary)]',
    accentBorder: 'hover:border-[var(--accent-primary)]/60',
  },
  {
    id: 'scholarcast',
    name: 'ScholarCast Briefing',
    tagline: 'Dual-host audio discussion synced with whiteboard slides & 5-mark keys',
    category: 'conversation',
    tier: 'creative-audio',
    accentGradient: 'bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--accent-primary)]',
    accentText: 'text-[var(--accent-primary)]',
    accentBorder: 'hover:border-[var(--accent-primary)]/60',
  },
  {
    id: 'scenereel',
    name: 'SceneReel Director',
    tagline: 'Turn text prompts into animated 16:9 or 9:16 motion reels & WebM exports',
    category: 'visual',
    tier: 'creative-audio',
    accentGradient: 'bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--accent-primary)]',
    accentText: 'text-[var(--accent-primary)]',
    accentBorder: 'hover:border-[var(--accent-primary)]/60',
  },
  {
    id: 'kinetipic',
    name: 'KinetiPic Animator',
    tagline: 'Transform static photos and diagrams into smooth motion sequences',
    category: 'visual',
    tier: 'creative-audio',
    accentGradient: 'bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--accent-primary)]',
    accentText: 'text-[var(--accent-primary)]',
    accentBorder: 'hover:border-[var(--accent-primary)]/60',
  },
  {
    id: 'sonicflow',
    name: 'SonicFlow Composer',
    tagline: 'Compose focus beats, chord progressions & lyrics as 30s clips or full tracks',
    category: 'audio-research',
    tier: 'creative-audio',
    accentGradient: 'bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--accent-primary)]',
    accentText: 'text-[var(--accent-primary)]',
    accentBorder: 'hover:border-[var(--accent-primary)]/60',
  },
];
