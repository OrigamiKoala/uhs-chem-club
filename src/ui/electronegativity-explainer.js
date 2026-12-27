/**
 * electronegativity-explainer.js — Animated SCOURED PLATE explainer showing a more electronegative
 * atom shifting the shared bonding electron pair closer to itself.
 *
 * Mounted by `model-viewer.js` for `reward.model = { type: 'electronegativity-pull', ... }`.
 * Pure 2D canvas (DPR-scaled, respects reduced motion, SCOURED PLATE palette, minimal symbols only).
 */

import { PALETTE, mountCanvasExplainer, paintPlate, shadedSphere, shadedRod, contactShadow, drawLabel } from './explainer-kit.js';

const ATOM_COLORS = {
  H: { fill: '#a49c90', text: '#0f0e11', r: 22 },
  C: { fill: '#4a4854', text: '#dcd6cc', r: 28 },
  N: { fill: '#7d8b96', text: '#0f0e11', r: 27 },
  O: { fill: '#ab5722', text: '#fbf9f5', r: 26 },
  F: { fill: '#78a142', text: '#0f0e11', r: 25 },
  Cl: { fill: '#3f4a2a', text: '#dcd6cc', r: 30 }
};

const ease = x => {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
};

function pullPhase(tSec) {
  const p = (tSec % 5.4) / 5.4;
  if (p < 0.16) return 0;
  if (p < 0.52) return ease((p - 0.16) / 0.36);
  if (p < 0.84) return 1;
  return 1 - ease((p - 0.84) / 0.16);
}

function drawAtom(ctx, x, y, r, sym, en, delta, deltaAlpha) {
  const st = ATOM_COLORS[sym] || { fill: '#8c8376', text: '#dcd6cc', r: 26 };
  contactShadow(ctx, x + r * 0.14, y + r * 1.05, r * 0.9, r * 0.22, 0.42);
  shadedSphere(ctx, x, y, r, st.fill);

  drawLabel(ctx, sym, x, y + 1, { size: Math.round(r * 0.68), color: st.text, weight: 700 });
  drawLabel(ctx, `${en.toFixed(1)}`, x, y + r + 14, { size: 11, color: PALETTE.steel, weight: 600 });

  if (delta && deltaAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = deltaAlpha;
    drawLabel(ctx, delta, x, y - r - 12, {
      size: 13,
      color: delta.includes('−') ? PALETTE.amber : PALETTE.patina,
      weight: 700
    });
    ctx.restore();
  }
}

function drawFrame(ctx, w, h, spec, tSec, still) {
  const leftSym = spec.left || 'H';
  const rightSym = spec.right || 'F';
  const enLeft = spec.enLeft ?? 2.2;
  const enRight = spec.enRight ?? 4.0;
  const showDelta = Boolean(spec.showDelta);

  const pull = still ? 1 : pullPhase(tSec);
  const diff = Math.max(0.2, enRight - enLeft);
  const maxShift = Math.min(0.68, 0.36 + diff * 0.16);
  const shift = pull * maxShift;

  paintPlate(ctx, w, h, tSec);

  const cy = Math.round(h * 0.54);
  const span = Math.min(w * 0.54, 224);
  const lx = w * 0.5 - span * 0.5;
  const rx = w * 0.5 + span * 0.5;
  const scale = Math.min(1, w / 360);
  const rL = (ATOM_COLORS[leftSym]?.r || 24) * scale;
  const rR = (ATOM_COLORS[rightSym]?.r || 26) * scale;

  // Shaded cylindrical bond rod
  shadedRod(ctx, lx + rL * 0.6, cy, rx - rR * 0.6, cy, 5, '#6b625a');

  // Shared electron density cloud (warm amber shading shifting toward stronger atom)
  const midX = (lx + rx) * 0.5;
  const pairMinX = lx + rL + 12;
  const pairMaxX = rx - rR - 12;
  const eX = midX + shift * (pairMaxX - midX);
  const cloudCx = midX + shift * (rx - midX) * 0.52;
  const cloudRx = span * 0.34 + rR * 0.5;
  const cloudRy = Math.max(rL, rR) * (1.22 + shift * 0.22);

  ctx.save();
  const cloudGrad = ctx.createRadialGradient(eX + shift * 10, cy, 4, cloudCx, cy, cloudRx * 1.1);
  cloudGrad.addColorStop(0, `rgba(229, 155, 36, ${(0.24 + pull * 0.14).toFixed(3)})`);
  cloudGrad.addColorStop(0.55, `rgba(229, 155, 36, ${(0.09 + pull * 0.06).toFixed(3)})`);
  cloudGrad.addColorStop(1, 'rgba(229, 155, 36, 0)');
  ctx.fillStyle = cloudGrad;
  ctx.beginPath();
  ctx.ellipse(cloudCx, cy, cloudRx, cloudRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Dipole shift arrow above the bond (no prose label)
  const arrowY = cy - Math.max(rL, rR) - 18;
  const arrowLen = (rx - lx) * (0.28 + 0.44 * pull);
  const a0 = midX - arrowLen * 0.5;
  const a1 = midX + arrowLen * 0.5;
  if (pull > 0.06) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, pull * 1.35);
    ctx.strokeStyle = PALETTE.amber;
    ctx.fillStyle = PALETTE.amber;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(a0, arrowY);
    ctx.lineTo(a1, arrowY);
    ctx.moveTo(a0 + 6, arrowY - 4);
    ctx.lineTo(a0 + 6, arrowY + 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(a1, arrowY);
    ctx.lineTo(a1 - 7, arrowY - 4.5);
    ctx.lineTo(a1 - 7, arrowY + 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Directional chevrons between pair and stronger atom
  if (pull > 0.08) {
    const chevStart = eX + 14;
    const chevEnd = rx - rR - 4;
    if (chevEnd > chevStart + 6) {
      const travel = still ? 0.5 : (tSec * 1.5) % 1;
      for (let i = 0; i < 3; i++) {
        const u = (i / 3 + travel) % 1;
        const cx = chevStart + u * (chevEnd - chevStart);
        const a = Math.sin(u * Math.PI) * pull * 0.7;
        ctx.save();
        ctx.strokeStyle = `rgba(229, 155, 36, ${a.toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - 4, cy - 5);
        ctx.lineTo(cx + 2, cy);
        ctx.lineTo(cx - 4, cy + 5);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  drawAtom(ctx, lx, cy, rL, leftSym, enLeft, showDelta ? 'δ+' : null, pull);
  drawAtom(ctx, rx, cy, rR, rightSym, enRight, showDelta ? 'δ−' : null, pull);

  // Two shaded bonding electrons
  const bob = still ? 0 : Math.sin(tSec * 4.2) * 1.4;
  shadedSphere(ctx, Math.max(pairMinX, eX), cy - 7 + bob, 4.4, PALETTE.amber, { highlightHex: '#fff4d6' });
  shadedSphere(ctx, Math.max(pairMinX, eX), cy + 7 - bob, 4.4, PALETTE.amber, { highlightHex: '#fff4d6' });
}

export function mountElectronegativityExplainer(view, spec, still) {
  const mounted = mountCanvasExplainer(view, {
    height: '100%',
    still,
    stillTime: 3.0,
    border: false,
    draw: (ctx, w, h, tSec, reduced) => drawFrame(ctx, w, h, spec, tSec, reduced)
  });
  return () => mounted.dispose();
}
