/**
 * mirrowen-explainers.js — compact, visuals-only looping SCOURED PLATE animations for Mirrowen reward cards.
 *
 * ZERO TEXT inside the animations (visuals only). DPR-scaled with matte shaded spheres and cylindrical bonds.
 */

import { GLYPHS, inkOf } from '../learn/table/kits/matter-parts.js';
import { PALETTE, mountCanvasExplainer, paintPlate, shadedSphere, shadedRod } from './explainer-kit.js';

const DUST = '#b8afa0';
const AMBER = PALETTE.amber;
const STEEL_BLUE = PALETTE.air;

function drawMol(ctx, id, cx, cy, unit, ang = 0) {
  const g = GLYPHS[id];
  if (!g) return;
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const at = ([, x, y]) => [cx + (x * c - y * s) * unit, cy - (x * s + y * c) * unit];
  for (const [i, j] of g.bonds) {
    const [x0, y0] = at(g.atoms[i]);
    const [x1, y1] = at(g.atoms[j]);
    shadedRod(ctx, x0, y0, x1, y1, Math.max(2, unit * 0.17), DUST);
  }
  for (const a of g.atoms) {
    const [x, y] = at(a);
    const r = a[0] === 'H' ? unit * 0.25 : unit * 0.37;
    shadedSphere(ctx, x, y, r, inkOf(a[0]));
  }
}

/** Visuals-only LDF: small pair (top) vs large polarizable clouds (bottom) shifting in sync. */
function paintLdf(ctx, w, h, t) {
  paintPlate(ctx, w, h, t);
  const lop = Math.sin(t * 2.8);
  const scale = Math.min(w / 240, h / 96);
  const rows = [
    { y: h * 0.30, r: 11 * scale, shift: 2.2 * scale, gap: 32 * scale, lw: 1.2 },
    { y: h * 0.71, r: 21 * scale, shift: 7.5 * scale, gap: 40 * scale, lw: 2.6 }
  ];
  for (const row of rows) {
    const x0 = w * 0.5 - row.gap;
    const x1 = w * 0.5 + row.gap;
    const dx = lop * row.shift;
    ctx.save();
    ctx.globalAlpha = 0.22 + 0.78 * Math.abs(lop);
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = row.lw;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(x0 + row.r * 0.7, row.y);
    ctx.lineTo(x1 - row.r * 0.7, row.y);
    ctx.stroke();
    ctx.restore();
    for (const x of [x0, x1]) {
      const rx = row.r * (1 + 0.14 * Math.abs(lop));
      const ry = row.r * (1 - 0.08 * Math.abs(lop));
      const g = ctx.createRadialGradient(x + dx - rx * 0.25, row.y - ry * 0.25, 2, x + dx, row.y, rx * 1.05);
      if (lop >= 0) {
        g.addColorStop(0, 'rgba(229, 155, 36, 0.36)');
        g.addColorStop(1, 'rgba(229, 155, 36, 0.08)');
      } else {
        g.addColorStop(0, 'rgba(125, 139, 150, 0.36)');
        g.addColorStop(1, 'rgba(125, 139, 150, 0.08)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x + dx, row.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(214, 196, 168, 0.42)';
      ctx.lineWidth = 1;
      ctx.stroke();
      shadedSphere(ctx, x, row.y, Math.max(2.6, row.r * 0.22), PALETTE.bone, { rim: false });
    }
  }
}

/** Visuals-only Ion-Dipole: cation in the center pulling water molecules with oxygen ends inward. */
function paintIonDipole(ctx, w, h, t) {
  paintPlate(ctx, w, h, t);
  const cx = w * 0.5;
  const cy = h * 0.5;
  const s = Math.min(w / 240, h / 96);
  const pull = 0.5 + 0.5 * Math.sin(t * 1.9);
  const dist = (42 - pull * 10) * s;

  const angles = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];
  angles.forEach((a, i) => {
    const mx = cx + Math.cos(a) * dist;
    const my = cy + Math.sin(a) * dist;
    ctx.save();
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([3, 3]);
    ctx.globalAlpha = 0.4 + 0.52 * pull;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 11 * s, cy + Math.sin(a) * 11 * s);
    ctx.lineTo(cx + Math.cos(a) * (dist - 8 * s), cy + Math.sin(a) * (dist - 8 * s));
    ctx.stroke();
    ctx.restore();
    const faceIn = -a - Math.PI / 2 + Math.sin(t * 3 + i) * 0.08;
    drawMol(ctx, 'H2O', mx, my, 9.5 * s, faceIn);
  });
  shadedSphere(ctx, cx, cy, 10 * s, STEEL_BLUE, { shadow: true });
}

/** Visuals-only Shape & Contact: two long chains side by side vs two compact spheres. */
function paintShapeContact(ctx, w, h, t) {
  paintPlate(ctx, w, h, t);
  const s = Math.min(w / 240, h / 96);
  const osc = Math.sin(t * 2.2) * 2.2 * s;
  const lx = w * 0.28;
  const ly1 = h * 0.35 - osc * 0.5;
  const ly2 = h * 0.65 + osc * 0.5;
  ctx.save();
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([3, 3]);
  for (let i = -2; i <= 2; i++) {
    const x = lx + i * 12.5 * s;
    ctx.beginPath();
    ctx.moveTo(x, ly1 + 5 * s);
    ctx.lineTo(x, ly2 - 5 * s);
    ctx.stroke();
  }
  ctx.restore();
  drawMol(ctx, 'C5H12', lx, ly1, 13.5 * s, 0);
  drawMol(ctx, 'C5H12', lx, ly2, 13.5 * s, 0);

  ctx.strokeStyle = PALETTE.rim;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(w * 0.56, 10);
  ctx.lineTo(w * 0.56, h - 10);
  ctx.stroke();

  const rx1 = w * 0.70 - osc;
  const rx2 = w * 0.86 + osc;
  const ry = h * 0.5;
  ctx.save();
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(rx1 + 10 * s, ry);
  ctx.lineTo(rx2 - 10 * s, ry);
  ctx.stroke();
  ctx.restore();
  drawMol(ctx, 'neoC5', rx1, ry, 10.5 * s, 0.2);
  drawMol(ctx, 'neoC5', rx2, ry, 10.5 * s, -0.2);
}

const SCENES = {
  ldf: paintLdf,
  'ion-dipole': paintIonDipole,
  'shape-contact': paintShapeContact
};

export function mountMirrowenExplainer(host, kind) {
  const draw = SCENES[kind];
  if (!draw || !host) return { dispose() {} };
  const wrapper = document.createElement('div');
  wrapper.className = 'lq-reward-anim';
  wrapper.style.cssText = 'display:block;width:240px;height:96px;flex-shrink:0;';
  host.prepend(wrapper);
  const mounted = mountCanvasExplainer(wrapper, {
    width: 240,
    height: 96,
    stillTime: 1.0,
    draw: (ctx, w, h, t) => draw(ctx, w, h, t)
  });
  return {
    dispose() {
      mounted.dispose();
      wrapper.remove();
    }
  };
}
