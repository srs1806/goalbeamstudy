import { FALLBACK_SITE_ORIGIN, getAppAssetUrl } from './seoMetadata';

export interface GeneratedShareBanner {
  dataUrl: string;
  blob: Blob;
  file: File;
}

export function getShareWebsiteUrl(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }
  return FALLBACK_SITE_ORIGIN;
}

export function buildShareInvitationMessage(websiteUrl: string): string {
  const cleanUrl = (websiteUrl || getShareWebsiteUrl()).replace(/\/+$/, '');
  return [
    '⚡ GOALBEAM — Free CBSE Class 10 Board Study Companion',
    '',
    'Everything you need to score 95%+ in Class 10 Boards, free & offline-ready:',
    '• 54 CBSE Subjects & Chapters with Red/Yellow/Green board weightage zones',
    '• 10-MCQ Sprints, DIGRAJ SST Tests & 2M/3M/5M Subjective Answer Studio',
    '• Official CBSE & NCERT Vault (2026-27 SQPs, Topper Copies, PYQs & SST Maps)',
    '• 3D Pomodoro Focus Garden, Daily Streaks, AI Study Studio & Cross-Device Sync',
    '',
    `Open Goalbeam now: ${cleanUrl}`,
  ].join('\n');
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Unable to export share banner PNG.'));
    }, 'image/png');
  });
}

/**
 * Generates a crisp 1200x630 landscape banner image matching Goalbeam's identity,
 * logo, tagline, 4 highlighted feature cards, and live URL at the bottom.
 */
export async function generateWebsiteShareBanner(
  websiteUrl?: string
): Promise<GeneratedShareBanner> {
  const liveUrl = (websiteUrl || getShareWebsiteUrl()).replace(/\/+$/, '');
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  // Deep obsidian backdrop gradient matching Goalbeam
  const bgGrad = ctx.createRadialGradient(540, 260, 40, 600, 315, 760);
  bgGrad.addColorStop(0, '#0f1b2e');
  bgGrad.addColorStop(1, '#060a13');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1200, 630);

  // Subtle emerald & cyan atmospheric glows
  const emeraldGlow = ctx.createRadialGradient(190, 115, 10, 190, 115, 290);
  emeraldGlow.addColorStop(0, 'rgba(16, 185, 129, 0.22)');
  emeraldGlow.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = emeraldGlow;
  ctx.fillRect(0, 0, 1200, 630);

  const cyanGlow = ctx.createRadialGradient(1020, 490, 10, 1020, 490, 320);
  cyanGlow.addColorStop(0, 'rgba(56, 189, 248, 0.18)');
  cyanGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = cyanGlow;
  ctx.fillRect(0, 0, 1200, 630);

  // Outer frame card
  drawRoundedRect(ctx, 28, 28, 1144, 574, 24);
  ctx.fillStyle = 'rgba(13, 20, 34, 0.92)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
  ctx.stroke();

  // Logo circular crest
  ctx.beginPath();
  ctx.arc(126, 118, 54, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(16, 24, 40, 0.98)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.stroke();

  try {
    const logoImg = await loadImage(getAppAssetUrl('logo.png'));
    ctx.save();
    ctx.beginPath();
    ctx.arc(126, 118, 46, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(logoImg, 80, 72, 92, 92);
    ctx.restore();
  } catch {
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 40px system-ui, -apple-system, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('⚡', 108, 118);
  }

  // Brand Title
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 50px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('GOALBEAM', 198, 116);

  const brandWidth = ctx.measureText('GOALBEAM').width;
  const badgeX = Math.max(486, 214 + brandWidth);

  // CLASS 10 CBSE pill
  drawRoundedRect(ctx, badgeX, 82, 176, 34, 17);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('CLASS 10 CBSE', badgeX + 24, 104);

  // FREE · NO LOGIN WALL badge
  drawRoundedRect(ctx, 898, 82, 228, 36, 18);
  ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.48)';
  ctx.stroke();

  ctx.fillStyle = '#34d399';
  ctx.font = '700 14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('FREE · NO LOGIN WALL', 920, 105);

  // Tagline
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 22px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(
    'CBSE Class 10 Board Study Companion · 100% Free & Offline-Ready',
    198,
    152
  );

  // 4 Highlighted Feature Cards
  const cards = [
    {
      x: 74,
      y: 218,
      accent: '#38bdf8',
      border: 'rgba(56, 189, 248, 0.36)',
      title: '54 CBSE Subjects & Chapters',
      line1: 'Red, Yellow & Green weightage zones',
      line2: 'with compulsory NCERT & PYQ milestones',
    },
    {
      x: 616,
      y: 218,
      accent: '#10b981',
      border: 'rgba(16, 185, 129, 0.36)',
      title: '10-MCQ & DIGRAJ SST Quizzes',
      line1: 'Chapter-locked MCQs, Assertion-Reason',
      line2: '& 2M / 3M / 5M Subjective Answer Studio',
    },
    {
      x: 74,
      y: 380,
      accent: '#f59e0b',
      border: 'rgba(245, 158, 11, 0.36)',
      title: 'Official CBSE & NCERT Vault',
      line1: 'SQPs, Topper Copies, 10-Yr PYQs, SST Map',
      line2: 'Checklist & direct CBSE/NCERT/DIKSHA portals',
    },
    {
      x: 616,
      y: 380,
      accent: '#a855f7',
      border: 'rgba(168, 85, 247, 0.40)',
      title: '3D Focus Garden & AI Studio',
      line1: 'Pomodoro study trees, streaks, AI doubts,',
      line2: 'concept diagrams & cross-device sync',
    },
  ];

  for (const card of cards) {
    drawRoundedRect(ctx, card.x, card.y, 510, 140, 18);
    ctx.fillStyle = 'rgba(17, 25, 41, 0.94)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = card.border;
    ctx.stroke();

    // Top accent bar
    drawRoundedRect(ctx, card.x + 24, card.y + 18, 44, 5, 2.5);
    ctx.fillStyle = card.accent;
    ctx.fill();

    // Title
    ctx.fillStyle = '#f1f5f9';
    ctx.font = '700 24px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(card.title, card.x + 24, card.y + 61);

    // Description lines
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 17px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(card.line1, card.x + 24, card.y + 93);

    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(card.line2, card.x + 24, card.y + 118);
  }

  // Bottom URL bar
  drawRoundedRect(ctx, 74, 542, 1052, 42, 12);
  ctx.fillStyle = 'rgba(9, 14, 25, 0.96)';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.stroke();

  // Dynamic live website URL cleanly fitted inside bottom bar
  const maxUrlWidth = 840;
  let fontSize = 15;
  ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  while (ctx.measureText(liveUrl).width > maxUrlWidth && fontSize > 11) {
    fontSize -= 1;
    ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  }
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(liveUrl, 96, 568);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 14px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('by Shahid Shaikh', 1104, 568);
  ctx.textAlign = 'left';

  const blob = await canvasToBlob(canvas);
  const dataUrl = canvas.toDataURL('image/png');
  const file = new File([blob], 'goalbeam-share-banner.png', { type: 'image/png' });

  return { dataUrl, blob, file };
}

export function triggerBannerDownload(blobUrl: string, filename = 'goalbeam-share-banner.png') {
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function copyInvitationTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to execCommand below
    }
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', 'true');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export async function getShareBannerWithFallback(
  websiteUrl?: string
): Promise<GeneratedShareBanner> {
  try {
    return await generateWebsiteShareBanner(websiteUrl);
  } catch {
    const res = await fetch(getAppAssetUrl('og-card.png'));
    const blob = await res.blob();
    const dataUrl = getAppAssetUrl('og-card.png');
    const file = new File([blob], 'goalbeam-share-banner.png', { type: 'image/png' });
    return { dataUrl, blob, file };
  }
}
