/**
 * mirrowen-explainers.js — compact, visuals-only looping animations for Mirrowen reward cards.
 *
 * ZERO TEXT inside the animations (visuals only). Each animation runs on a small SCOURED PLATE
 * canvas inside `.lq-reward` and stops cleanly on dispose.
 */

import { GLYPHS, inkOf } from '../learn/table/kits/matter-parts.js';

const BG = '#100f0c';
const STEEL = '#4a453d';
const DUST = '#b8afa0';
const AMBER = '#e59b24';
const COLD = '#6f8fb0';

function drawMol(ctx, id, cx, cy, unit, ang = 0) {
  const g = GLYPHS[id];
  if (!g) return;
  const c = Math.cos(ang); const s = Math.sin(ang);
  const at = ([, x, y]) => [cx + (x * c - y * s) * unit, cy - (x * s + y * c) * unit];
  ctx.strokeStyle = DUST; ctx.lineWidth = Math.max(1.5, unit * 0.16);
  for (const [i, j] of g.bonds) {
    const [x0, y0] = at(g.atoms[i]); const [x1, y1] = at(g.atoms[j]);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  for (const a of g.atoms) {
    const [x, y] = at(a);
    const r = a[0] === 'H' ? unit * 0.24 : unit * 0.36;
    ctx.fillStyle = inkOf(a[0]);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = STEEL; ctx.lineWidth = 1; ctx.stroke();
  }
}

/** Visuals-only LDF: small pair (top) vs large polarizable clouds (bottom) shifting in sync. */
function paintLdf(ctx, w, h, t) {
  ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
  const lop = Math.sin(t * 2.8);
  const rows = [
    { y: h * 0.28, r: 14, shift: 2.5, gap: 38, lw: 1.2 },
    { y: h * 0.72, r: 28, shift: 9.5, gap: 46, lw: 3.0 }
  ];
  for (const row of rows) {
    const x0 = w * 0.5 - row.gap;
    const x1 = w * 0.5 + row.gap;
    const dx = lop * row.shift;
    // Attraction dashes strengthen when clouds shift together
    ctx.save();
    ctx.globalAlpha = 0.2 + 0.8 * Math.abs(lop);
    ctx.strokeStyle = AMBER; ctx.lineWidth = row.lw; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(x0 + row.r * 0.7, row.y); ctx.lineTo(x1 - row.r * 0.7, row.y); ctx.stroke();
    ctx.restore();
    for (const x of [x0, x1]) {
      // Soft shifting electron cloud (ellipse stretched toward lop)
      ctx.save();
      ctx.fillStyle = lop >= 0 ? 'rgba(229,155,36,0.22)' : 'rgba(111,143,176,0.22)';
      ctx.beginPath();
      ctx.ellipse(x + dx, row.y, row.r * (1 + 0.14 * Math.abs(lop)), row.r * (1 - 0.08 * Math.abs(lop)), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = DUST; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.restore();
      // Nucleus core
      ctx.fillStyle = '#dcd6cc';
      ctx.beginPath(); ctx.arc(x, row.y, Math.max(3, row.r * 0.2), 0, Math.PI * 2); ctx.fill();
    }
  }
}

/** Visuals-only Ion-Dipole: cation in the center pulling water molecules with oxygen ends inward. */
function paintIonDipole(ctx, w, h, t) {
  ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
  const cx = w * 0.5; const cy = h * 0.5;
  const pull = 0.5 + 0.5 * Math.sin(t * 1.9);
  const dist = 56 - pull * 14;
  // Ion at center
  ctx.fillStyle = COLD;
  ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = DUST; ctx.lineWidth = 1.5; ctx.stroke();
  // Four water molecules turning their oxygen (top of glyph) toward the ion
  const angles = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];
  angles.forEach((a, i) => {
    const mx = cx + Math.cos(a) * dist;
    const my = cy + Math.sin(a) * dist;
    ctx.save();
    ctx.strokeStyle = AMBER; ctx.lineWidth = 1.8; ctx.setLineDash([3, 3]);
    ctx.globalAlpha = 0.45 + 0.5 * pull;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16); ctx.lineTo(cx + Math.cos(a) * (dist - 10), cy + Math.sin(a) * (dist - 10)); ctx.stroke();
    ctx.restore();
    // Point O atom (at +y in glyph, i.e., -canvasY) toward center
    const faceIn = -a - Math.PI / 2 + Math.sin(t * 3 + i) * 0.08;
    drawMol(ctx, 'H2O', mx, my, 12, faceIn);
  });
}

/** Visuals-only Shape & Contact: two long chains side by side (many contact dashes) vs two compact spheres (one dash). */
function paintShapeContact(ctx, w, h, t) {
  ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
  const osc = Math.sin(t * 2.2) * 3;
  // Left: two n-pentane chains aligned horizontally, 5 contact lines between them
  const lx = w * 0.28;
  const ly1 = h * 0.36 - osc * 0.5;
  const ly2 = h * 0.64 + osc * 0.5;
  ctx.save();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 1.8; ctx.setLineDash([3, 3]);
  for (let i = -2; i <= 2; i++) {
    const x = lx + i * 16;
    ctx.beginPath(); ctx.moveTo(x, ly1 + 6); ctx.lineTo(x, ly2 - 6); ctx.stroke();
  }
  ctx.restore();
  drawMol(ctx, 'C5H12', lx, ly1, 18, 0);
  drawMol(ctx, 'C5H12', lx, ly2, 18, 0);

  // Divider
  ctx.strokeStyle = STEEL; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(w * 0.56, 14); ctx.lineTo(w * 0.56, h - 14); ctx.stroke();

  // Right: two compact neopentane molecules touching at one point
  const rx1 = w * 0.71 - osc;
  const rx2 = w * 0.85 + osc;
  const ry = h * 0.5;
  ctx.save();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 1.6; ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.moveTo(rx1 + 14, ry); ctx.lineTo(rx2 - 14, ry); ctx.stroke();
  ctx.restore();
  drawMol(ctx, 'neoC5', rx1, ry, 14, 0.2);
  drawMol(ctx, 'neoC5', rx2, ry, 14, -0.2);
}

const SCENES = {
  ldf: paintLdf,
  'ion-dipole': paintIonDipole,
  'shape-contact': paintShapeContact
};

export function mountMirrowenExplainer(host, kind) {
  const draw = SCENES[kind];
  if (!draw || !host) return { dispose() {} };
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 128;
  canvas.className = 'lq-reward-anim';
  canvas.style.cssText = 'display:block;width:240px;height:96px;border:1px solid var(--plate-500);background:#100f0c;flex-shrink:0;';
  host.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  let raf = 0; let stopped = false;
  const t0 = performance.now();
  const frame = now => {
    if (stopped) return;
    const t = reduced ? 1.0 : (now - t0) / 1000;
    draw(ctx, canvas.width, canvas.height, t);
    if (!reduced) raf = requestAnimationFrame(frame);
  };
  frame(t0);
  return {
    dispose() {
      stopped = true;
      cancelAnimationFrame(raf);
      canvas.remove();
    }
  };
}
