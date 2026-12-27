/**
 * bellows-explainers.js — short looping 2D SCOURED PLATE particle-mechanism animations
 * for Bellows reward cards (Boyle's law, Charles's law, partial pressure, Graham's law).
 * Zero prose sentences; only apparatus, particles, and minimal numeric readouts.
 * Respects reduced motion (`still`: draws the final frame without looping).
 */

import { BELLOWS_SCENES } from './story-scenes-bellows.js';
import { PALETTE, mountCanvasExplainer, paintPlate, shadedSphere, drawLabel } from './explainer-kit.js';
import { win, ease, integrate, crowdOf, placeOf, wallHits } from './story-sim.js';

const BOYLE_CROWD = crowdOf(28, 71);
const CHARLES_CROWD = crowdOf(24, 83);

function drawCylinder(ctx, x, y, w, h, curW, warm = 0) {
  // Recessed dark chamber interior
  const bg = ctx.createLinearGradient(0, y, 0, y + h);
  bg.addColorStop(0, warm > 0 ? `rgba(${Math.round(28 + warm * 24)}, ${Math.round(20 + warm * 8)}, 14, 1)` : '#12100d');
  bg.addColorStop(1, '#090807');
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);

  // Subtle tick scale along bottom edge of cylinder
  ctx.strokeStyle = 'rgba(214, 196, 168, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < 8; i++) {
    const tx = Math.round(x + (w * i) / 8) + 0.5;
    ctx.moveTo(tx, y + h - 8);
    ctx.lineTo(tx, y + h);
  }
  ctx.stroke();

  // Machined outer wall bezel
  ctx.strokeStyle = PALETTE.steel;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

  // Piston head (machined titanium slab) & pushrod
  const px = x + curW;
  const pGrad = ctx.createLinearGradient(px - 8, 0, px + 4, 0);
  pGrad.addColorStop(0, '#cfc8b8');
  pGrad.addColorStop(0.45, '#8c8376');
  pGrad.addColorStop(1, '#38363f');
  ctx.fillStyle = pGrad;
  ctx.fillRect(px - 7, y - 5, 11, h + 10);
  ctx.strokeStyle = '#080708';
  ctx.lineWidth = 1;
  ctx.strokeRect(px - 7.5, y - 5.5, 12, h + 11);

  const rodY = y + h * 0.5;
  const rodGrad = ctx.createLinearGradient(0, rodY - 4, 0, rodY + 4);
  rodGrad.addColorStop(0, '#b8afa0');
  rodGrad.addColorStop(0.5, '#5f574e');
  rodGrad.addColorStop(1, '#26231e');
  ctx.fillStyle = rodGrad;
  ctx.fillRect(px + 4, rodY - 4, Math.max(8, x + w + 24 - (px + 4)), 8);
}

/** Boyle's law: piston halves volume, wall collisions double. */
function boyleScene(ctx, w, h, t) {
  paintPlate(ctx, w, h, t * 5.5);
  const s = ease(win(t, 0.15, 0.65));
  const frac = 1 - 0.5 * s;
  const rate = u => 6 / (1 - 0.5 * ease(win(u, 0.15, 0.65)));
  const tau = integrate(rate, t);
  const tau0 = integrate(rate, Math.max(0, t - 0.06));
  const hits = wallHits(BOYLE_CROWD, tau0, tau);

  const bx = Math.round(w * 0.08);
  const by = Math.round(h * 0.2);
  const maxW = Math.round(w * 0.52);
  const bh = Math.round(h * 0.58);
  const curW = maxW * frac;
  drawCylinder(ctx, bx, by, maxW, bh, curW, 0);

  for (const p of BOYLE_CROWD) {
    const [u, v] = placeOf(p, tau);
    shadedSphere(ctx, bx + 7 + u * Math.max(12, curW - 18), by + 7 + v * (bh - 14), 4.2, PALETTE.bone, { rim: false });
  }
  for (const k of hits) {
    const a = 1 - k.age;
    if (a <= 0) continue;
    ctx.save();
    ctx.globalAlpha = Math.min(1, a * 1.3);
    ctx.fillStyle = PALETTE.amber;
    if (k.wall === 'L') ctx.fillRect(bx - 2, by + k.along * bh - 4, 5, 8);
    else if (k.wall === 'R') ctx.fillRect(bx + curW - 9, by + k.along * bh - 4, 5, 8);
    else if (k.wall === 'T') ctx.fillRect(bx + k.along * curW - 4, by - 2, 8, 5);
    else ctx.fillRect(bx + k.along * curW - 4, by + bh - 3, 8, 5);
    ctx.restore();
  }

  const rx = Math.round(w * 0.72);
  const vol = 24 * frac;
  const p = 104 / frac;
  drawLabel(ctx, 'V', rx, by + bh * 0.26, { size: 11, color: PALETTE.dim, align: 'left' });
  drawLabel(ctx, `${vol.toFixed(1)} L`, rx + 26, by + bh * 0.26, { size: 15, color: PALETTE.bone, align: 'left', weight: 700 });
  drawLabel(ctx, 'P', rx, by + bh * 0.56, { size: 11, color: PALETTE.dim, align: 'left' });
  drawLabel(ctx, `${Math.round(p)} kPa`, rx + 26, by + bh * 0.56, { size: 16, color: PALETTE.amber, align: 'left', weight: 700 });
  drawLabel(ctx, `${(1 / frac).toFixed(1)}×`, rx + 26, by + bh * 0.84, { size: 13, color: PALETTE.gold, align: 'left', weight: 600 });
}

/** Charles's law: doubling kelvin doubles volume at constant pressure. */
function charlesScene(ctx, w, h, t) {
  paintPlate(ctx, w, h, t * 5.5);
  const s = ease(win(t, 0.15, 0.7));
  const T = 293 + 293 * s;
  const frac = 0.5 + 0.5 * s;
  const rate = u => 5 * Math.sqrt((293 + 293 * ease(win(u, 0.15, 0.7))) / 293);
  const tau = integrate(rate, t);

  const bx = Math.round(w * 0.08);
  const by = Math.round(h * 0.2);
  const maxW = Math.round(w * 0.52);
  const bh = Math.round(h * 0.58);
  const curW = maxW * frac;
  drawCylinder(ctx, bx, by, maxW, bh, curW, s);

  for (const p of CHARLES_CROWD) {
    const [u, v] = placeOf(p, tau);
    shadedSphere(ctx, bx + 7 + u * Math.max(12, curW - 18), by + 7 + v * (bh - 14), 4.2, s > 0.35 ? PALETTE.amber : PALETTE.bone, { rim: false });
  }

  const rx = Math.round(w * 0.72);
  const vol = 24 * (T / 293);
  drawLabel(ctx, 'T', rx, by + bh * 0.26, { size: 11, color: PALETTE.dim, align: 'left' });
  drawLabel(ctx, `${Math.round(T)} K`, rx + 26, by + bh * 0.26, { size: 15, color: PALETTE.amber, align: 'left', weight: 700 });
  drawLabel(ctx, 'V', rx, by + bh * 0.56, { size: 11, color: PALETTE.dim, align: 'left' });
  drawLabel(ctx, `${vol.toFixed(1)} L`, rx + 26, by + bh * 0.56, { size: 16, color: PALETTE.bone, align: 'left', weight: 700 });
  drawLabel(ctx, 'P', rx, by + bh * 0.84, { size: 11, color: PALETTE.dim, align: 'left' });
  drawLabel(ctx, '101 kPa', rx + 26, by + bh * 0.84, { size: 13, color: PALETTE.steel, align: 'left', weight: 600 });
}

const SCENES = {
  boyle: boyleScene,
  charles: charlesScene,
  'mix-share': BELLOWS_SCENES['mix-share'],
  'leak-race': BELLOWS_SCENES['leak-race']
};

export function mountBellowsExplainer(view, spec, still = false) {
  const fn = SCENES[spec.scene];
  if (!fn) return () => {};
  const isLegacy = spec.scene === 'mix-share' || spec.scene === 'leak-race';

  const mounted = mountCanvasExplainer(view, {
    height: '100%',
    still,
    period: 5.5,
    stillTime: 0.95,
    draw: (ctx, w, h, t) => {
      if (isLegacy) {
        // Legacy story painters draw in 960x540 space.
        ctx.save();
        const s = Math.min(w / 960, h / 540);
        const ox = (w - 960 * s) * 0.5;
        const oy = (h - 540 * s) * 0.5;
        paintPlate(ctx, w, h, t * 5.5);
        ctx.translate(ox, oy);
        ctx.scale(s, s);
        fn(ctx, 960, 540, t);
        ctx.restore();
      } else {
        fn(ctx, w, h, t);
      }
    }
  });
  return () => mounted.dispose();
}
