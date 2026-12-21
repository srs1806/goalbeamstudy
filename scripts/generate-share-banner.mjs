#!/usr/bin/env node
/**
 * Automated Share Banner Generator (`npm run banner`)
 * Reads live website brand, logo, URL, and feature cards directly from:
 *   - src/data/siteCatalog.json
 *   - public/logo.png
 * Outputs crisp 1200x630 `public/share-banner.png` (and keeps `public/og-card.png` identical).
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const CATALOG_PATH = path.join(ROOT_DIR, 'src/data/siteCatalog.json');
const LOGO_PATH = path.join(ROOT_DIR, 'public/logo.png');
const OUT_BANNER_PATH = path.join(ROOT_DIR, 'public/share-banner.png');
const OUT_OG_COPY_PATH = path.join(ROOT_DIR, 'public/og-card.png');
const CACHE_HASH_PATH = path.join(ROOT_DIR, '.cache/share-banner.hash');

function sanitizeAsciiText(str = '') {
  return String(str)
    .replace(/·/g, ' | ')
    .replace(/—/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeDrawText(str = '') {
  return sanitizeAsciiText(str).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function rgbaToHexColor(colorStr, fallback = '#38bdf8') {
  const s = String(colorStr || '').trim();
  if (s.startsWith('#')) return s;
  const match = s.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (!match) return fallback;
  const r = Number(match[1]).toString(16).padStart(2, '0');
  const g = Number(match[2]).toString(16).padStart(2, '0');
  const b = Number(match[3]).toString(16).padStart(2, '0');
  return `#${r}${g}${b}`;
}

export function computeBannerSourceHash() {
  const hash = crypto.createHash('sha256');
  for (const file of [CATALOG_PATH, LOGO_PATH, __filename]) {
    if (fs.existsSync(file)) {
      hash.update(fs.readFileSync(file));
    }
  }
  return hash.digest('hex');
}

function pickFont(candidates, fallback = 'DejaVu-Sans') {
  try {
    const out = execFileSync('convert', ['-list', 'font'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    for (const c of candidates) {
      if (out.includes(`Font: ${c}`)) return c;
    }
  } catch {
    // ignore
  }
  return fallback;
}

export function generateShareBannerIfNeeded({ force = false } = {}) {
  if (!fs.existsSync(CATALOG_PATH)) {
    throw new Error(`Missing catalog file: ${CATALOG_PATH}`);
  }

  const nextHash = computeBannerSourceHash();
  const prevHash = fs.existsSync(CACHE_HASH_PATH)
    ? fs.readFileSync(CACHE_HASH_PATH, 'utf8').trim()
    : '';

  if (
    !force &&
    prevHash === nextHash &&
    fs.existsSync(OUT_BANNER_PATH) &&
    fs.existsSync(OUT_OG_COPY_PATH)
  ) {
    return { regenerated: false, outputPath: OUT_BANNER_PATH };
  }

  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  const cacheDir = path.dirname(CACHE_HASH_PATH);
  fs.mkdirSync(cacheDir, { recursive: true });

  const boldFont = pickFont(['DejaVu-Sans-Bold', 'Liberation-Sans-Bold', 'JetBrains-Mono-Bold']);
  const regularFont = pickFont(['DejaVu-Sans', 'Liberation-Sans']);
  const monoFont = pickFont(['JetBrains-Mono-Bold', 'DejaVu-Sans-Mono-Bold', 'DejaVu-Sans-Bold']);

  const brandName = String(catalog.name || 'GOALBEAM');
  const emojiBadge = String(catalog.emojiBadge || 'CLASS 10 CBSE');
  const statusBadge = String(catalog.statusBadge || 'FREE · IN-APP VAULT');
  const tagline = String(catalog.tagline || '');
  const creator = String(catalog.creator || 'by Shahid Shaikh');
  const liveUrl = String(catalog.fallbackUrl || '').replace(/\/+$/, '');
  const srsHubUrl = String(catalog.srsHubUrl || 'https://srshub.ai.studio/');
  const srsHubLabel = String(catalog.srsHubLabel || 'SRS Hub');
  const srsHubLine = `${srsHubLabel}: ${srsHubUrl}`;
  const cards = (catalog.featureCards || []).slice(0, 4);

  const badgeX = Math.max(526, 214 + brandName.length * 38);
  const urlFontSize = liveUrl.length > 74 ? 12 : liveUrl.length > 62 ? 13 : 14;

  const args = [
    '-size',
    '1200x630',
    'radial-gradient:#102036-#060a13',
    // Subtle emerald top-left & cyan bottom-right atmospheric glow circles
    '(',
    '-size',
    '1200x630',
    'xc:none',
    '-fill',
    'rgba(16,185,129,0.14)',
    '-draw',
    'circle 190,115 190,340',
    '-fill',
    'rgba(56,189,248,0.12)',
    '-draw',
    'circle 1020,490 1020,230',
    '-blur',
    '0x65',
    ')',
    '-compose',
    'Screen',
    '-composite',
    '-compose',
    'Over',
    // Outer frame card
    '-fill',
    'rgba(13,20,34,0.92)',
    '-stroke',
    'rgba(56,189,248,0.28)',
    '-strokewidth',
    '2',
    '-draw',
    'roundrectangle 28,28 1172,602 24,24',
    // Circular crest background behind logo
    '-fill',
    'rgba(16,24,40,0.98)',
    '-stroke',
    'rgba(56,189,248,0.48)',
    '-strokewidth',
    '2.5',
    '-draw',
    'circle 126,118 126,172',
    // Header Brand Title & Tagline
    '-stroke',
    'none',
    '-font',
    boldFont,
    '-pointsize',
    '48',
    '-fill',
    '#f8fafc',
    '-annotate',
    '+198+116',
    escapeDrawText(brandName),
    // CBSE Pill
    '-fill',
    'rgba(56,189,248,0.15)',
    '-stroke',
    'rgba(56,189,248,0.48)',
    '-strokewidth',
    '1.5',
    '-draw',
    `roundrectangle ${badgeX},82 ${badgeX + 162},116 17,17`,
    '-stroke',
    'none',
    '-font',
    monoFont,
    '-pointsize',
    '14',
    '-fill',
    '#38bdf8',
    '-annotate',
    `+${badgeX + 21}+104`,
    escapeDrawText(emojiBadge),
    // Free / Status Pill
    '-fill',
    'rgba(16,185,129,0.14)',
    '-stroke',
    'rgba(16,185,129,0.48)',
    '-strokewidth',
    '1.5',
    '-draw',
    'roundrectangle 886,82 1126,118 18,18',
    '-stroke',
    'none',
    '-font',
    monoFont,
    '-pointsize',
    '13',
    '-fill',
    '#34d399',
    '-annotate',
    '+906+105',
    escapeDrawText(statusBadge),
    // Tagline
    '-font',
    regularFont,
    '-pointsize',
    '21',
    '-fill',
    '#94a3b8',
    '-annotate',
    '+198+152',
    escapeDrawText(tagline),
  ];

  // 4 Feature Cards
  const cardCoords = [
    { x: 74, y: 218 },
    { x: 616, y: 218 },
    { x: 74, y: 380 },
    { x: 616, y: 380 },
  ];

  cards.forEach((card, idx) => {
    const pos = cardCoords[idx];
    const accent = rgbaToHexColor(card.accent, '#38bdf8');
    const border = card.border || 'rgba(56,189,248,0.38)';
    args.push(
      '-fill',
      'rgba(17,25,41,0.95)',
      '-stroke',
      border,
      '-strokewidth',
      '1.6',
      '-draw',
      `roundrectangle ${pos.x},${pos.y} ${pos.x + 510},${pos.y + 140} 18,18`,
      '-stroke',
      'none',
      '-fill',
      accent,
      '-draw',
      `roundrectangle ${pos.x + 24},${pos.y + 18} ${pos.x + 70},${pos.y + 23} 2.5,2.5`,
      '-font',
      boldFont,
      '-pointsize',
      '23',
      '-fill',
      '#f1f5f9',
      '-annotate',
      `+${pos.x + 24}+${pos.y + 60}`,
      escapeDrawText(card.title),
      '-font',
      regularFont,
      '-pointsize',
      '16',
      '-fill',
      '#94a3b8',
      '-annotate',
      `+${pos.x + 24}+${pos.y + 92}`,
      escapeDrawText(card.line1),
      '-fill',
      '#cbd5e1',
      '-annotate',
      `+${pos.x + 24}+${pos.y + 117}`,
      escapeDrawText(card.line2)
    );
  });

  // Bottom URL Bar (Goalbeam live URL + SRS Hub URL + Creator)
  args.push(
    '-fill',
    'rgba(9,14,25,0.96)',
    '-stroke',
    'rgba(148,163,184,0.26)',
    '-strokewidth',
    '1',
    '-draw',
    'roundrectangle 74,536 1126,588 12,12',
    '-stroke',
    'none',
    '-font',
    monoFont,
    '-pointsize',
    String(urlFontSize),
    '-fill',
    '#38bdf8',
    '-annotate',
    '+96+557',
    escapeDrawText(liveUrl),
    '-font',
    monoFont,
    '-pointsize',
    '13',
    '-fill',
    '#34d399',
    '-annotate',
    '+96+578',
    escapeDrawText(srsHubLine),
    '-font',
    boldFont,
    '-pointsize',
    '14',
    '-fill',
    '#94a3b8',
    '-gravity',
    'NorthEast',
    '-annotate',
    '+96+558',
    escapeDrawText(creator),
    '-gravity',
    'NorthWest'
  );

  // Circular Brand Logo Composite
  if (fs.existsSync(LOGO_PATH)) {
    args.push(
      '(',
      LOGO_PATH,
      '-resize',
      '92x92^',
      '-gravity',
      'Center',
      '-extent',
      '92x92',
      '(',
      '-size',
      '92x92',
      'xc:black',
      '-fill',
      'white',
      '-draw',
      'circle 46,46 46,91',
      ')',
      '-alpha',
      'off',
      '-compose',
      'CopyOpacity',
      '-composite',
      ')',
      '-gravity',
      'NorthWest',
      '-geometry',
      '+80+72',
      '-compose',
      'Over',
      '-composite'
    );
  }

  args.push(`PNG32:${OUT_BANNER_PATH}`);

  execFileSync('convert', args, { stdio: 'pipe' });
  fs.copyFileSync(OUT_BANNER_PATH, OUT_OG_COPY_PATH);
  fs.writeFileSync(CACHE_HASH_PATH, nextHash, 'utf8');
  return { regenerated: true, outputPath: OUT_BANNER_PATH };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const force = process.argv.includes('--force');
  const result = generateShareBannerIfNeeded({ force });
  console.log(
    result.regenerated
      ? `[share-banner] Generated 1200x630 banner -> ${path.relative(ROOT_DIR, result.outputPath)}`
      : `[share-banner] Banner already up to date -> ${path.relative(ROOT_DIR, result.outputPath)}`
  );
}
