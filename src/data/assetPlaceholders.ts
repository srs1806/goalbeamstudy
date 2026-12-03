import logoImg256 from '../assets/logo-256.png';
import duskIcon from '../assets/images/theme_icon_dusk_1795603121631.jpg';
import pearlIcon from '../assets/images/theme_icon_pearl_1795603122380.jpg';
import amberIcon from '../assets/images/theme_icon_amber_1795603123017.jpg';
import jadeIcon from '../assets/images/theme_icon_jade_1795603123011.jpg';
import prismIcon from '../assets/images/theme_icon_prism_1795603123251.jpg';

function toSvgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// Ultra-lightweight (<300B) low-resolution blurred inline placeholders matching each asset's exact palette
export const LOGO_LOW_RES_PLACEHOLDER = toSvgDataUri(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><defs><radialGradient id="g" cx="50%" cy="46%" r="55%"><stop offset="0%" stop-color="#38bdf8"/><stop offset="48%" stop-color="#0f2942"/><stop offset="100%" stop-color="#03050a"/></radialGradient></defs><rect width="16" height="16" fill="#03050a"/><circle cx="8" cy="8" r="7" fill="url(#g)"/><path d="M9 3L5 8.5h3L7 13l4-5.5H8z" fill="#fbbf24" opacity=".8"/></svg>`
);

export const THEME_DUSK_PLACEHOLDER = toSvgDataUri(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><defs><linearGradient id="d" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0b1324"/><stop offset="55%" stop-color="#0369a1"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient></defs><rect width="8" height="8" fill="url(#d)"/></svg>`
);

export const THEME_PEARL_PLACEHOLDER = toSvgDataUri(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><defs><linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f8fafc"/><stop offset="55%" stop-color="#bae6fd"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient></defs><rect width="8" height="8" fill="url(#p)"/></svg>`
);

export const THEME_AMBER_PLACEHOLDER = toSvgDataUri(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1c150a"/><stop offset="55%" stop-color="#b45309"/><stop offset="100%" stop-color="#fde047"/></linearGradient></defs><rect width="8" height="8" fill="url(#a)"/></svg>`
);

export const THEME_JADE_PLACEHOLDER = toSvgDataUri(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><defs><linearGradient id="j" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#051408"/><stop offset="55%" stop-color="#15803d"/><stop offset="100%" stop-color="#4ade80"/></linearGradient></defs><rect width="8" height="8" fill="url(#j)"/></svg>`
);

export const THEME_PRISM_PLACEHOLDER = toSvgDataUri(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><defs><linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#180a2b"/><stop offset="50%" stop-color="#e11d48"/><stop offset="100%" stop-color="#22d3ee"/></linearGradient></defs><rect width="8" height="8" fill="url(#r)"/></svg>`
);

export const DEFAULT_LOW_RES_PLACEHOLDER = toSvgDataUri(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><defs><linearGradient id="n" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs><rect width="8" height="8" fill="url(#n)"/></svg>`
);

export const ASSET_LOW_RES_PLACEHOLDERS: Record<string, string> = {
  [logoImg256]: LOGO_LOW_RES_PLACEHOLDER,
  [duskIcon]: THEME_DUSK_PLACEHOLDER,
  [pearlIcon]: THEME_PEARL_PLACEHOLDER,
  [amberIcon]: THEME_AMBER_PLACEHOLDER,
  [jadeIcon]: THEME_JADE_PLACEHOLDER,
  [prismIcon]: THEME_PRISM_PLACEHOLDER,
};

export function getAssetPlaceholder(src?: string): string {
  if (!src) return DEFAULT_LOW_RES_PLACEHOLDER;
  if (ASSET_LOW_RES_PLACEHOLDERS[src]) {
    return ASSET_LOW_RES_PLACEHOLDERS[src];
  }
  if (src.includes('logo')) {
    return LOGO_LOW_RES_PLACEHOLDER;
  }
  return DEFAULT_LOW_RES_PLACEHOLDER;
}
