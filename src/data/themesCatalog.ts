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

export interface ThemeIdentity {
  key: ThemeMode;
  name: string;
  imageUrl: string;
  placeholderUrl: string;
  swatchClass: string;
}

export const THEME_IDENTITIES: ThemeIdentity[] = [
  {
    key: 'dark',
    name: 'Dusk',
    imageUrl: duskIcon,
    placeholderUrl: THEME_DUSK_PLACEHOLDER,
    swatchClass: 'bg-[#38bdf8] border border-[#f1f5f9]/40',
  },
  {
    key: 'light',
    name: 'Pearl',
    imageUrl: pearlIcon,
    placeholderUrl: THEME_PEARL_PLACEHOLDER,
    swatchClass: 'bg-[#f8fafc] border border-[#0284c7]',
  },
  {
    key: 'gold',
    name: 'Amber',
    imageUrl: amberIcon,
    placeholderUrl: THEME_AMBER_PLACEHOLDER,
    swatchClass: 'bg-[#eab308] border border-[#fefce8]/45',
  },
  {
    key: 'matrix',
    name: 'Jade',
    imageUrl: jadeIcon,
    placeholderUrl: THEME_JADE_PLACEHOLDER,
    swatchClass: 'bg-[#22c55e] border border-[#ecfdf5]/40',
  },
  {
    key: 'cyberpunk',
    name: 'Prism',
    imageUrl: prismIcon,
    placeholderUrl: THEME_PRISM_PLACEHOLDER,
    swatchClass: 'bg-gradient-to-tr from-[#00f0ff] to-[#f43f5e] border border-[#f5f3ff]/40',
  },
];

export function getThemeIdentity(theme: ThemeMode): ThemeIdentity {
  return THEME_IDENTITIES.find((t) => t.key === theme) || THEME_IDENTITIES[0];
}
