/**
 * story-scenes-teeter-q7.js — the story painter of Teeter's bench 7 (`q7-dissolve`), spread into `TEETER_SCENES` (`story-scenes-teeter.js`).
 * Purely visual, text-free animations:
 *   Beat 1 (0..0.26): Scoops enter beaker -> dissolved ions rise to saturation -> extra scoops pile up as solid on bottom
 *   Beat 2 (0.26..0.50): Crystal surface close-up at saturation -> equal ions breaking off and landing back on
 *   Beat 3 (0.50..0.76): Two beakers side by side -> 2:1 salt visibly holds more dissolved ions than 1:1 salt
 *   Beat 4 (0.76..1.00): Common ion poured into saturated beaker -> equilibrium shifts left, solid grows on bottom
 */

import { C, ground, win, ease } from './story-kit.js';

const CAT = '#c0652b';
const AN = '#4c9be8';

function dot(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

function beaker(ctx, x, y, w, h, { solidRows = 0, nCat = 0, nAn = 0, seed = 1 } = {}) {
  ctx.fillStyle = '#1b2227'; ctx.fillRect(x + 3, y + h * 0.14, w - 6, h * 0.86 - 3);
  ctx.strokeStyle = C.steel; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y); ctx.stroke(); ctx.lineWidth = 1;
  const cols = Math.floor((w - 28) / 22);
  for (let r = 0; r < solidRows; r++) for (let c = 0; c < cols; c++) {
    dot(ctx, x + 20 + c * 22, y + h - 14 - r * 18, 7.5, (r + c) % 2 === 0 ? CAT : AN);
  }
  const top = y + h * 0.22; const bot = y + h - 22 - solidRows * 18;
  for (let i = 0; i < nCat; i++) {
    dot(ctx, x + 24 + (((i + seed) * 61) % (w - 48)), top + (((i + seed) * 43) % Math.max(20, bot - top)), 8, CAT);
  }
  for (let i = 0; i < nAn; i++) {
    dot(ctx, x + 24 + (((i + seed + 7) * 73) % (w - 48)), top + (((i + seed + 3) * 53) % Math.max(20, bot - top)), 8, AN);
  }
}

function solubilityTrade(ctx, w, h, t) {
  ground(ctx, w, h);
  if (t <= 0.26) {
    const u = ease(win(t, 0.02, 0.24));
    const ions = Math.min(14, Math.round(u * 22));
    const solid = u > 0.55 ? Math.round((u - 0.55) / 0.45 * 3) : 0;
    beaker(ctx, w * 0.30, h * 0.16, w * 0.40, h * 0.72, { solidRows: solid, nCat: ions, nAn: ions, seed: 3 });
    if (u < 0.9) {
      const sy = h * 0.06 + ((u * 5) % 1) * h * 0.16;
      dot(ctx, w * 0.49, sy, 8, CAT);
      dot(ctx, w * 0.52, sy + 6, 8, AN);
    }
  } else if (t <= 0.50) {
    const u = win(t, 0.26, 0.50);
    const bx = w * 0.18; const bw = w * 0.64; const by = h * 0.16; const bh = h * 0.70;
    ctx.fillStyle = '#1b2227'; ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = C.steel; ctx.lineWidth = 3; ctx.strokeRect(bx, by, bw, bh); ctx.lineWidth = 1;
    // Crystal rows at bottom
    const cols = 16;
    for (let r = 0; r < 3; r++) for (let c = 0; c < cols; c++) {
      dot(ctx, bx + 26 + c * 36, by + bh - 18 - r * 26, 11, (r + c) % 2 === 0 ? CAT : AN);
    }
    // Equal ions rising (left half) and landing (right half)
    for (let k = 0; k < 4; k++) {
      const phUp = (u * 3 + k * 0.25) % 1;
      const phDn = (u * 3 + k * 0.25 + 0.5) % 1;
      dot(ctx, bx + 90 + k * 66, by + bh - 96 - phUp * (bh * 0.52), 11, k % 2 === 0 ? CAT : AN);
      dot(ctx, bx + bw * 0.54 + k * 66, by + 36 + phDn * (bh * 0.52), 11, k % 2 === 0 ? AN : CAT);
    }
  } else if (t <= 0.76) {
    const u = ease(win(t, 0.52, 0.72));
    // Left: 1:1 salt (fewer dissolved ions), Right: 2:1 salt (visibly more dissolved ions)
    beaker(ctx, w * 0.10, h * 0.18, w * 0.34, h * 0.68, { solidRows: 2, nCat: Math.round(5 * u), nAn: Math.round(5 * u), seed: 11 });
    beaker(ctx, w * 0.56, h * 0.18, w * 0.34, h * 0.68, { solidRows: 1, nCat: Math.round(16 * u), nAn: Math.round(8 * u), seed: 19 });
  } else {
    const uPour = ease(win(t, 0.77, 0.88));
    const uPrecip = ease(win(t, 0.85, 0.98));
    const solid = 1 + Math.round(3 * uPrecip);
    const nCat = Math.max(2, 10 - Math.round(7 * uPrecip));
    const nAn = 10 + Math.round(10 * uPour) - Math.round(5 * uPrecip);
    beaker(ctx, w * 0.30, h * 0.16, w * 0.40, h * 0.70, { solidRows: solid, nCat, nAn, seed: 29 });
    if (uPour > 0.05 && uPour < 0.95) {
      for (let i = 0; i < 4; i++) dot(ctx, w * 0.55 + (i % 2) * 18, h * 0.04 + ((uPour * 3 + i * 0.25) % 1) * h * 0.24, 8, AN);
    }
  }
}

export const TEETER_Q7_SCENES = {
  'solubility-trade': solubilityTrade
};
