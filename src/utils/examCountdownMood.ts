export type ExamUrgencyTier =
  | 'danger-red'
  | 'urgent-amber'
  | 'breeze-teal'
  | 'scenic-green';

export interface ExamCountdownMoodTheme {
  tier: ExamUrgencyTier;
  badgeText: string;
  headlineLabel: string;
  subLabel: string;
  isDanger: boolean;
  isScenicGreen: boolean;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  hillBack: string;
  hillMid: string;
  hillFront: string;
  glowColor: string;
  accentHex: string;
  borderHex: string;
  textStrokeHex: string;
  textFillHex: string;
  subTextHex: string;
  badgeBgHex: string;
  badgeTextHex: string;
  cssCardGradient: string;
  cssBorderClass: string;
}

/**
 * Classifies exam proximity into visual mood tiers:
 * - <= 14 days: Red & Danger Mode (urgent warning)
 * - 15..29 days: Intense Amber-Crimson Sunset Alert
 * - 30..59 days: Calm Teal-Amber Breeze Horizon
 * - >= 60 days: Lush Green & Beautiful Scenery Mode
 */
export function getExamUrgencyTheme(daysLeftRaw: number): ExamCountdownMoodTheme {
  const daysLeft = Math.max(0, Math.round(Number.isFinite(daysLeftRaw) ? daysLeftRaw : 0));

  if (daysLeft <= 14) {
    return {
      tier: 'danger-red',
      badgeText: daysLeft <= 1 ? 'EXAM DAY ALERT' : 'DANGER MODE · FINAL DAYS',
      headlineLabel:
        daysLeft === 0
          ? 'Exam Date Passed'
          : daysLeft === 1
          ? '1 Day Remaining!'
          : `${daysLeft} Days Remaining!`,
      subLabel:
        daysLeft <= 3
          ? 'Critical Final Hours — Stay Sharp & Focused'
          : 'Danger Zone Closer — Lock In Every Revision Hour',
      isDanger: true,
      isScenicGreen: false,
      skyTop: '#160206',
      skyMid: '#4c0519',
      skyBottom: '#991b1b',
      hillBack: '#3b0712',
      hillMid: '#26040b',
      hillFront: '#120205',
      glowColor: 'rgba(239, 68, 68, 0.78)',
      accentHex: '#ef4444',
      borderHex: '#f87171',
      textStrokeHex: '#450a0a',
      textFillHex: '#ffffff',
      subTextHex: '#fecaca',
      badgeBgHex: 'rgba(220, 38, 38, 0.88)',
      badgeTextHex: '#ffffff',
      cssCardGradient:
        'linear-gradient(145deg, #1b0308 0%, #4c0519 42%, #991b1b 78%, #450a0a 100%)',
      cssBorderClass: 'border-red-500/85',
    };
  }

  if (daysLeft < 30) {
    return {
      tier: 'urgent-amber',
      badgeText: 'FINAL SPRINT APPROACHING',
      headlineLabel: `${daysLeft} Days Remaining`,
      subLabel: 'Exams Getting Closer — Keep High Momentum',
      isDanger: false,
      isScenicGreen: false,
      skyTop: '#2a0d05',
      skyMid: '#7c2d12',
      skyBottom: '#c2410c',
      hillBack: '#5b1e0a',
      hillMid: '#3b1206',
      hillFront: '#1e0803',
      glowColor: 'rgba(251, 146, 60, 0.72)',
      accentHex: '#f97316',
      borderHex: '#fb923c',
      textStrokeHex: '#431407',
      textFillHex: '#fffbeb',
      subTextHex: '#fed7aa',
      badgeBgHex: 'rgba(234, 88, 12, 0.86)',
      badgeTextHex: '#ffffff',
      cssCardGradient:
        'linear-gradient(145deg, #270b04 0%, #7c2d12 45%, #b45309 80%, #431407 100%)',
      cssBorderClass: 'border-orange-400/80',
    };
  }

  if (daysLeft < 60) {
    return {
      tier: 'breeze-teal',
      badgeText: 'STEADY BOARD HORIZON',
      headlineLabel: `${daysLeft} Days Remaining`,
      subLabel: 'Balanced Runway — Build Daily Mastery Step by Step',
      isDanger: false,
      isScenicGreen: false,
      skyTop: '#062c30',
      skyMid: '#0f766e',
      skyBottom: '#14b8a6',
      hillBack: '#115e59',
      hillMid: '#0d4a45',
      hillFront: '#06332f',
      glowColor: 'rgba(52, 211, 153, 0.62)',
      accentHex: '#2dd4bf',
      borderHex: '#34d399',
      textStrokeHex: '#042f2e',
      textFillHex: '#f0fdfa',
      subTextHex: '#ccfbf1',
      badgeBgHex: 'rgba(13, 148, 136, 0.86)',
      badgeTextHex: '#ffffff',
      cssCardGradient:
        'linear-gradient(145deg, #06282d 0%, #0f766e 48%, #10b981 84%, #064e3b 100%)',
      cssBorderClass: 'border-teal-400/75',
    };
  }

  return {
    tier: 'scenic-green',
    badgeText: 'LUSH GREEN HORIZON · AMPLE TIME',
    headlineLabel: `${daysLeft} Days Remaining`,
    subLabel: 'Calm Scenic Start — Enjoy Steady, Stress-Free Prep',
    isDanger: false,
    isScenicGreen: true,
    skyTop: '#043828',
    skyMid: '#059669',
    skyBottom: '#6ee7b7',
    hillBack: '#15803d',
    hillMid: '#166534',
    hillFront: '#064e3b',
    glowColor: 'rgba(167, 243, 208, 0.78)',
    accentHex: '#34d399',
    borderHex: '#6ee7b7',
    textStrokeHex: '#022c22',
    textFillHex: '#ffffff',
    subTextHex: '#ecfdf5',
    badgeBgHex: 'rgba(5, 150, 105, 0.86)',
    badgeTextHex: '#ffffff',
    cssCardGradient:
      'linear-gradient(145deg, #043927 0%, #059669 44%, #34d399 78%, #065f46 100%)',
    cssBorderClass: 'border-emerald-400/80',
  };
}

/**
 * Clean notification title and body containing ONLY how many days remain for the exam
 * (never whole targets/chapter lists). User clicks "View Your Target" to open app/website.
 */
export function buildExamDaysNotificationCopy(
  daysLeftRaw: number,
  firstPaperDate?: string
): { title: string; body: string } {
  const daysLeft = Math.max(0, Math.round(Number.isFinite(daysLeftRaw) ? daysLeftRaw : 0));
  const theme = getExamUrgencyTheme(daysLeft);
  const dateSuffix = firstPaperDate ? ` (${firstPaperDate})` : '';

  if (daysLeft === 0) {
    return {
      title: '📋 CBSE Board Exam Date Reached',
      body: `Update your next paper date${dateSuffix} inside Exam Date-Sheet. Tap "View Your Target" to open Goalbeam.`,
    };
  }

  if (daysLeft === 1) {
    return {
      title: '🚨 1 Day Remaining for Exam!',
      body: `Today is Exam Day (1 full day left)${dateSuffix}. Tap "View Your Target" to open Goalbeam.`,
    };
  }

  if (theme.isDanger) {
    return {
      title: `🚨 ${daysLeft} Days Remaining for Exam!`,
      body: `Board exam alert: ${daysLeft} days left until your 1st Board Paper${dateSuffix}. Tap "View Your Target" to open Goalbeam.`,
    };
  }

  if (theme.tier === 'urgent-amber') {
    return {
      title: `⏳ ${daysLeft} Days Remaining for Exam`,
      body: `${daysLeft} days left for your CBSE Class 10 Board Exam${dateSuffix}. Tap "View Your Target" to open Goalbeam.`,
    };
  }

  return {
    title: `🌿 ${daysLeft} Days Remaining for Exam`,
    body: `${daysLeft} days left for your CBSE Class 10 Board Exam${dateSuffix}. Tap "View Your Target" to open Goalbeam.`,
  };
}

export async function waitForHandwritingFontsReady(maxWaitMs = 450): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('700 44px "Kaushan Script"').catch(() => {}),
        document.fonts.load('700 32px "Caveat"').catch(() => {}),
        document.fonts.ready,
      ]),
      new Promise<void>((resolve) => setTimeout(resolve, maxWaitMs)),
    ]);
  } catch {
    // Proceed cleanly with font stack fallback
  }
}

function drawRoundedRectPath(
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
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawPineTree(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  height: number,
  color: string
) {
  ctx.fillStyle = color;
  const halfW = height * 0.38;
  ctx.beginPath();
  ctx.moveTo(cx, baseY - height);
  ctx.lineTo(cx - halfW * 0.65, baseY - height * 0.48);
  ctx.lineTo(cx - halfW * 0.32, baseY - height * 0.48);
  ctx.lineTo(cx - halfW, baseY);
  ctx.lineTo(cx + halfW, baseY);
  ctx.lineTo(cx + halfW * 0.32, baseY - height * 0.48);
  ctx.lineTo(cx + halfW * 0.65, baseY - height * 0.48);
  ctx.closePath();
  ctx.fill();
}

/**
 * Draws a rich, mood-adaptive Exam Countdown Banner Card onto any canvas box:
 * - Scenic Green Landscape when far away (>= 60 days)
 * - Breeze Teal / Urgent Amber in the middle
 * - Red & Danger Mode when too closer (<= 14 days)
 * Displays ONLY how many days remain in bold, beautiful handwriting + subtle exam date badge.
 */
export function drawExamCountdownScene(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  daysLeftRaw: number,
  options?: {
    firstPaperDate?: string;
    compact?: boolean;
    pulsePhase?: number;
    cornerRadius?: number;
  }
) {
  const daysLeft = Math.max(0, Math.round(Number.isFinite(daysLeftRaw) ? daysLeftRaw : 0));
  const theme = getExamUrgencyTheme(daysLeft);
  const compact = Boolean(options?.compact);
  const pulse = options?.pulsePhase ?? 0.5;
  const radius = options?.cornerRadius ?? (compact ? 12 : 20);

  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, radius);
  ctx.clip();

  // 1. Sky / Danger Backdrop Gradient
  const skyGrad = ctx.createLinearGradient(x, y, x, y + h);
  skyGrad.addColorStop(0, theme.skyTop);
  skyGrad.addColorStop(0.54, theme.skyMid);
  skyGrad.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(x, y, w, h);

  if (theme.isDanger) {
    // RED & DANGER MODE ATMOSPHERE
    // Pulsing Crimson Siren Glow behind countdown
    const dangerSun = ctx.createRadialGradient(
      x + w * 0.5,
      y + h * 0.44,
      w * 0.03,
      x + w * 0.5,
      y + h * 0.44,
      w * (0.48 + pulse * 0.06)
    );
    dangerSun.addColorStop(0, 'rgba(248, 113, 113, 0.52)');
    dangerSun.addColorStop(0.42, 'rgba(220, 38, 38, 0.30)');
    dangerSun.addColorStop(1, 'rgba(69, 10, 10, 0)');
    ctx.fillStyle = dangerSun;
    ctx.fillRect(x, y, w, h);

    // Subtle radar warning rings
    ctx.strokeStyle = 'rgba(254, 202, 202, 0.14)';
    ctx.lineWidth = compact ? 1 : 1.5;
    [0.2, 0.32, 0.45].forEach((rMul) => {
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y + h * 0.45, h * rMul, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Jagged dark mountain horizon silhouette
    ctx.fillStyle = theme.hillBack;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + h * 0.72);
    ctx.lineTo(x + w * 0.18, y + h * 0.58);
    ctx.lineTo(x + w * 0.36, y + h * 0.70);
    ctx.lineTo(x + w * 0.56, y + h * 0.55);
    ctx.lineTo(x + w * 0.78, y + h * 0.68);
    ctx.lineTo(x + w, y + h * 0.56);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = theme.hillFront;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + h * 0.84);
    ctx.quadraticCurveTo(x + w * 0.35, y + h * 0.74, x + w * 0.72, y + h * 0.85);
    ctx.quadraticCurveTo(x + w * 0.9, y + h * 0.89, x + w, y + h * 0.80);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();

    // Diagonal hazard caution stripes along top & bottom edges
    const stripeH = compact ? 5 : 8;
    const stripeStep = compact ? 14 : 20;
    ctx.fillStyle = 'rgba(254, 202, 202, 0.35)';
    for (let sx = -h; sx < w + h; sx += stripeStep) {
      ctx.beginPath();
      ctx.moveTo(x + sx, y);
      ctx.lineTo(x + sx + stripeStep * 0.45, y);
      ctx.lineTo(x + sx + stripeStep * 0.2, y + stripeH);
      ctx.lineTo(x + sx - stripeStep * 0.25, y + stripeH);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x + sx, y + h - stripeH);
      ctx.lineTo(x + sx + stripeStep * 0.45, y + h - stripeH);
      ctx.lineTo(x + sx + stripeStep * 0.2, y + h);
      ctx.lineTo(x + sx - stripeStep * 0.25, y + h);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // SCENIC HORIZON ATMOSPHERE (Lush Green Mountains when far away, Golden/Teal mid-range)
    const sunX = x + w * 0.78;
    const sunY = y + h * 0.24;
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, w * 0.42);
    if (theme.isScenicGreen) {
      sunGlow.addColorStop(0, 'rgba(254, 249, 195, 0.92)');
      sunGlow.addColorStop(0.2, 'rgba(253, 224, 71, 0.45)');
      sunGlow.addColorStop(0.55, 'rgba(110, 231, 183, 0.22)');
      sunGlow.addColorStop(1, 'rgba(5, 150, 105, 0)');
    } else if (theme.tier === 'breeze-teal') {
      sunGlow.addColorStop(0, 'rgba(254, 243, 199, 0.88)');
      sunGlow.addColorStop(0.28, 'rgba(52, 211, 153, 0.35)');
      sunGlow.addColorStop(1, 'rgba(13, 148, 136, 0)');
    } else {
      sunGlow.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
      sunGlow.addColorStop(0.32, 'rgba(251, 146, 60, 0.42)');
      sunGlow.addColorStop(1, 'rgba(194, 65, 12, 0)');
    }
    ctx.fillStyle = sunGlow;
    ctx.fillRect(x, y, w, h);

    // Crisp sun disc
    ctx.fillStyle = theme.isScenicGreen ? 'rgba(254, 249, 195, 0.9)' : 'rgba(253, 224, 71, 0.85)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, compact ? 10 : 20, 0, Math.PI * 2);
    ctx.fill();

    // Drifting soft clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    [
      { cx: x + w * 0.2, cy: y + h * 0.22, rx: w * 0.11, ry: h * 0.055 },
      { cx: x + w * 0.52, cy: y + h * 0.16, rx: w * 0.09, ry: h * 0.045 },
    ].forEach((cl) => {
      ctx.beginPath();
      ctx.ellipse(cl.cx, cl.cy, cl.rx, cl.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cl.cx - cl.rx * 0.38, cl.cy + cl.ry * 0.22, cl.rx * 0.65, cl.ry * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Back Scenic Mountains
    ctx.fillStyle = theme.hillBack;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + h * 0.66);
    ctx.quadraticCurveTo(x + w * 0.18, y + h * 0.45, x + w * 0.38, y + h * 0.62);
    ctx.quadraticCurveTo(x + w * 0.6, y + h * 0.40, x + w * 0.82, y + h * 0.58);
    ctx.quadraticCurveTo(x + w * 0.92, y + h * 0.52, x + w, y + h * 0.60);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();

    // Mid Rolling Valley Hills
    ctx.fillStyle = theme.hillMid;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + h * 0.75);
    ctx.quadraticCurveTo(x + w * 0.28, y + h * 0.63, x + w * 0.56, y + h * 0.77);
    ctx.quadraticCurveTo(x + w * 0.82, y + h * 0.66, x + w, y + h * 0.74);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();

    // Foreground Lush Green Meadow Hill
    ctx.fillStyle = theme.hillFront;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + h * 0.86);
    ctx.quadraticCurveTo(x + w * 0.42, y + h * 0.74, x + w, y + h * 0.86);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();

    // Scenic Pine Trees along foothills
    const treeH = compact ? 15 : 30;
    const treeBase = y + h * 0.87;
    [0.08, 0.13, 0.18, 0.84, 0.90, 0.95].forEach((pos, idx) => {
      drawPineTree(
        ctx,
        x + w * pos,
        treeBase + (idx % 2 === 0 ? 2 : 0),
        treeH * (idx % 2 === 0 ? 1 : 0.78),
        theme.hillFront
      );
    });
  }

  // Soft legibility scrim behind handwritten typography (keeps scenery visible around edges)
  const scrimGrad = ctx.createRadialGradient(
    x + w * 0.5,
    y + h * 0.48,
    w * 0.04,
    x + w * 0.5,
    y + h * 0.48,
    w * 0.52
  );
  scrimGrad.addColorStop(
    0,
    theme.isDanger ? 'rgba(20, 2, 6, 0.54)' : 'rgba(2, 24, 18, 0.42)'
  );
  scrimGrad.addColorStop(1, 'rgba(0, 0, 0, 0.05)');
  ctx.fillStyle = scrimGrad;
  ctx.fillRect(x, y, w, h);

  // Top Pill Badge (Mood Indicator)
  const badgeFontSize = compact ? 8.5 : 12;
  ctx.font = `800 ${badgeFontSize}px system-ui, -apple-system, sans-serif`;
  const badgeLabel = theme.isDanger ? `🚨 ${theme.badgeText}` : `🌿 ${theme.badgeText}`;
  const badgePadX = compact ? 8 : 14;
  const badgeW = Math.min(w - 20, ctx.measureText(badgeLabel).width + badgePadX * 2);
  const badgeH = compact ? 16 : 24;
  const badgeX = x + (w - badgeW) / 2;
  const badgeY = y + (compact ? 8 : 16);

  ctx.fillStyle = theme.badgeBgHex;
  drawRoundedRectPath(ctx, badgeX, badgeY, badgeW, badgeH, badgeH / 2);
  ctx.fill();
  ctx.strokeStyle = theme.borderHex;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = theme.badgeTextHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeLabel, x + w / 2, badgeY + badgeH / 2 + 0.5);

  // MAIN HERO HANDWRITING: Very Bold & Beautiful Handwritten Days Remaining
  const numberStr =
    daysLeft === 0
      ? 'Date Passed'
      : daysLeft === 1
      ? '1 Day Remaining!'
      : `${daysLeft} Days Remaining`;

  const mainFontSize = compact
    ? Math.max(19, Math.min(27, Math.round(h * 0.27)))
    : Math.max(38, Math.min(62, Math.round(w * 0.075)));

  ctx.save();
  ctx.font = `700 ${mainFontSize}px "Kaushan Script", "Pacifico", "Brush Script MT", "Segoe Script", cursive`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const mainY = y + h * (compact ? 0.50 : 0.48);

  // Soft radiant shadow glow
  ctx.shadowColor = theme.glowColor;
  ctx.shadowBlur = compact ? 10 : 22;
  ctx.lineJoin = 'round';
  ctx.lineWidth = compact ? 4.5 : 8;
  ctx.strokeStyle = theme.textStrokeHex;
  ctx.strokeText(numberStr, x + w / 2, mainY);

  // Crisp bright handwritten fill
  ctx.fillStyle = theme.textFillHex;
  ctx.fillText(numberStr, x + w / 2, mainY);
  ctx.restore();

  // Handwritten Subtitle ("for CBSE Class 10 Board Exam")
  const subText = options?.firstPaperDate
    ? `CBSE Class 10 Board Exam · ${options.firstPaperDate}`
    : 'for CBSE Class 10 Board Exam';
  const subFontSize = compact ? 12 : 23;
  ctx.save();
  ctx.font = `700 ${subFontSize}px "Caveat", "Kaushan Script", "Segoe Script", cursive`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = compact ? 2.2 : 3.5;
  ctx.strokeStyle = theme.textStrokeHex;
  const subY = mainY + (compact ? 20 : 42);
  ctx.strokeText(subText, x + w / 2, subY);
  ctx.fillStyle = theme.subTextHex;
  ctx.fillText(subText, x + w / 2, subY);
  ctx.restore();

  // Outer Mood Border Rim
  ctx.strokeStyle = theme.borderHex;
  ctx.lineWidth = compact ? 1.5 : 2.5;
  drawRoundedRectPath(ctx, x + 1, y + 1, w - 2, h - 2, radius);
  ctx.stroke();

  ctx.restore();
}
