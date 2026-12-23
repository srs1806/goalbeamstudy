import { ThemeMode } from '../types/tracker';
import duskIcon from '../assets/images/theme_icon_dusk_1795603121631.jpg';
import pearlIcon from '../assets/images/theme_icon_pearl_1795603122380.jpg';
import {
  THEME_DUSK_PLACEHOLDER,
  THEME_PEARL_PLACEHOLDER,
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
];

export function getThemeIdentity(theme: ThemeMode): ThemeIdentity {
  return theme === 'light' ? THEME_IDENTITIES[1] : THEME_IDENTITIES[0];
}
