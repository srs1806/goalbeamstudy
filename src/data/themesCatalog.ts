import { ThemeMode } from '../types/tracker';
import duskIcon from '../assets/images/theme_icon_dusk_1795603121631.jpg';
import pearlIcon from '../assets/images/theme_icon_pearl_1795603122380.jpg';
import amberIcon from '../assets/images/theme_icon_amber_1795603123017.jpg';
import jadeIcon from '../assets/images/theme_icon_jade_1795603123011.jpg';
import prismIcon from '../assets/images/theme_icon_prism_1795603123251.jpg';
import {
  THEME_DUSK_PLACEHOLDER,
  THEME_PEARL_PLACEHOLDER,
  THEME_AMBER_PLACEHOLDER,
  THEME_JADE_PLACEHOLDER,
  THEME_PRISM_PLACEHOLDER,
} from './assetPlaceholders';

export interface ThemeOpticalTokens {
  veilBg: string;
  haloBg: string;
  borderGlow: string;
  borderColor: string;
  prismTint: string;
  mistBg: string;
  coronaColor: string;
  coronaSecondary: string;
  sparkleColor: string;
}

export interface ThemeIdentity {
  key: ThemeMode;
  name: string;
  imageUrl: string;
  placeholderUrl: string;
  swatchClass: string;
  swatches: [string, string, string];
  optical: ThemeOpticalTokens;
}

export const THEME_IDENTITIES: ThemeIdentity[] = [
  {
    key: 'dark',
    name: 'Dusk',
    imageUrl: duskIcon,
    placeholderUrl: THEME_DUSK_PLACEHOLDER,
    swatchClass: 'bg-[#00e5ff] border border-[#f1f5f9]/40',
    swatches: ['#050608', '#0b0d12', '#00e5ff'],
    optical: {
      veilBg:
        'radial-gradient(circle 68vmax at 50% 50%, rgba(11, 13, 18, 0.8) 0%, rgba(5, 6, 8, 0.9) 52%, rgba(3, 4, 6, 0.96) 100%)',
      haloBg:
        'radial-gradient(circle, rgba(0, 229, 255, 0.3) 0%, rgba(56, 189, 248, 0.16) 38%, rgba(15, 23, 42, 0.1) 64%, transparent 78%)',
      borderGlow: '0 0 26px rgba(0, 229, 255, 0.48), 0 0 52px rgba(56, 189, 248, 0.22)',
      borderColor: 'rgba(0, 229, 255, 0.78)',
      prismTint:
        'radial-gradient(circle at 35% 30%, rgba(56, 189, 248, 0.18) 0%, rgba(0, 229, 255, 0.1) 48%, rgba(5, 6, 8, 0.2) 100%)',
      mistBg:
        'radial-gradient(circle, rgba(0, 229, 255, 0.16) 0%, rgba(56, 189, 248, 0.08) 42%, transparent 74%)',
      coronaColor: '#00e5ff',
      coronaSecondary: '#38bdf8',
      sparkleColor: '#e0f2fe',
    },
  },
  {
    key: 'light',
    name: 'Pearl',
    imageUrl: pearlIcon,
    placeholderUrl: THEME_PEARL_PLACEHOLDER,
    swatchClass: 'bg-[#eef2f7] border border-[#075985]',
    swatches: ['#dbe3ee', '#eef2f7', '#075985'],
    optical: {
      veilBg:
        'radial-gradient(circle 68vmax at 50% 50%, rgba(238, 242, 247, 0.84) 0%, rgba(219, 227, 238, 0.9) 52%, rgba(203, 213, 225, 0.94) 100%)',
      haloBg:
        'radial-gradient(circle, rgba(147, 197, 253, 0.56) 0%, rgba(7, 89, 133, 0.24) 38%, rgba(56, 189, 248, 0.12) 64%, transparent 80%)',
      borderGlow: '0 0 26px rgba(7, 89, 133, 0.42), 0 0 52px rgba(3, 105, 161, 0.24)',
      borderColor: 'rgba(7, 89, 133, 0.78)',
      prismTint:
        'radial-gradient(circle at 35% 30%, rgba(226, 232, 240, 0.24) 0%, rgba(3, 105, 161, 0.16) 52%, rgba(7, 89, 133, 0.12) 100%)',
      mistBg:
        'radial-gradient(circle, rgba(125, 211, 252, 0.28) 0%, rgba(7, 89, 133, 0.14) 44%, transparent 76%)',
      coronaColor: '#0369a1',
      coronaSecondary: '#075985',
      sparkleColor: '#eef2f7',
    },
  },
  {
    key: 'gold',
    name: 'Amber',
    imageUrl: amberIcon,
    placeholderUrl: THEME_AMBER_PLACEHOLDER,
    swatchClass: 'bg-[#ffd700] border border-[#fff7cc]/45',
    swatches: ['#0c0a05', '#151107', '#ffd700'],
    optical: {
      veilBg:
        'radial-gradient(circle 68vmax at 50% 50%, rgba(34, 26, 8, 0.74) 0%, rgba(21, 17, 7, 0.86) 52%, rgba(12, 10, 5, 0.94) 100%)',
      haloBg:
        'radial-gradient(circle, rgba(255, 215, 0, 0.44) 0%, rgba(255, 174, 0, 0.24) 38%, rgba(180, 83, 9, 0.14) 64%, transparent 78%)',
      borderGlow: '0 0 30px rgba(255, 215, 0, 0.56), 0 0 60px rgba(255, 174, 0, 0.28)',
      borderColor: 'rgba(255, 215, 0, 0.85)',
      prismTint:
        'radial-gradient(circle at 35% 30%, rgba(255, 247, 204, 0.24) 0%, rgba(255, 215, 0, 0.16) 50%, rgba(255, 174, 0, 0.14) 100%)',
      mistBg:
        'radial-gradient(circle, rgba(255, 215, 0, 0.24) 0%, rgba(255, 174, 0, 0.12) 44%, transparent 76%)',
      coronaColor: '#ffd700',
      coronaSecondary: '#ffae00',
      sparkleColor: '#fff7cc',
    },
  },
  {
    key: 'matrix',
    name: 'Jade',
    imageUrl: jadeIcon,
    placeholderUrl: THEME_JADE_PLACEHOLDER,
    swatchClass: 'bg-[#00ff66] border border-[#d1ffd1]/40',
    swatches: ['#020803', '#061408', '#00ff66'],
    optical: {
      veilBg:
        'radial-gradient(circle 68vmax at 50% 50%, rgba(9, 32, 16, 0.74) 0%, rgba(6, 20, 8, 0.86) 52%, rgba(2, 8, 3, 0.94) 100%)',
      haloBg:
        'radial-gradient(circle, rgba(0, 255, 102, 0.4) 0%, rgba(52, 211, 153, 0.24) 38%, rgba(6, 78, 59, 0.14) 64%, transparent 78%)',
      borderGlow: '0 0 30px rgba(0, 255, 102, 0.54), 0 0 60px rgba(125, 255, 155, 0.26)',
      borderColor: 'rgba(0, 255, 102, 0.84)',
      prismTint:
        'radial-gradient(circle at 35% 30%, rgba(209, 255, 209, 0.22) 0%, rgba(0, 255, 102, 0.15) 50%, rgba(6, 20, 8, 0.16) 100%)',
      mistBg:
        'radial-gradient(circle, rgba(0, 255, 102, 0.22) 0%, rgba(125, 255, 155, 0.12) 44%, transparent 76%)',
      coronaColor: '#00ff66',
      coronaSecondary: '#7dff9b',
      sparkleColor: '#d1ffd1',
    },
  },
  {
    key: 'cyberpunk',
    name: 'Prism',
    imageUrl: prismIcon,
    placeholderUrl: THEME_PRISM_PLACEHOLDER,
    swatchClass: 'bg-gradient-to-tr from-[#00e5ff] to-[#d946ef] border border-[#ffffff]/40',
    swatches: ['#070512', '#d946ef', '#00e5ff'],
    optical: {
      veilBg:
        'radial-gradient(circle 68vmax at 50% 50%, rgba(28, 15, 56, 0.76) 0%, rgba(15, 10, 33, 0.86) 52%, rgba(7, 5, 18, 0.94) 100%)',
      haloBg:
        'radial-gradient(circle, rgba(0, 229, 255, 0.42) 0%, rgba(217, 70, 239, 0.28) 38%, rgba(88, 28, 135, 0.16) 64%, transparent 78%)',
      borderGlow: '0 0 30px rgba(0, 229, 255, 0.56), 0 0 62px rgba(217, 70, 239, 0.34)',
      borderColor: 'rgba(0, 229, 255, 0.84)',
      prismTint:
        'radial-gradient(circle at 35% 30%, rgba(217, 70, 239, 0.24) 0%, rgba(0, 229, 255, 0.16) 50%, rgba(15, 10, 33, 0.18) 100%)',
      mistBg:
        'radial-gradient(circle, rgba(217, 70, 239, 0.22) 0%, rgba(0, 229, 255, 0.14) 44%, transparent 76%)',
      coronaColor: '#00e5ff',
      coronaSecondary: '#d946ef',
      sparkleColor: '#ffffff',
    },
  },
];

export function getThemeIdentity(theme: ThemeMode): ThemeIdentity {
  return THEME_IDENTITIES.find((t) => t.key === theme) || THEME_IDENTITIES[0];
}
