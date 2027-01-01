/**
 * story-scenes-mirrowen.js — Mirrowen's story pictures: the mechanism each bench worked out, drawn from the bench's own tables.
 *
 * Same contract as `story-scenes.js`: pure functions of `t` on a 960-wide plate (scaled up by the registry), SCOURED PLATE palette, no
 * glow, every figure read from `matterdata.js`. Pure over a 2D context: importable in Node (`verify:story`).
 */

import { SUBSTANCES, HYDRATION, boilingPoint, PHASE_WATER, stockVolume } from '../learn/engine/matterdata.js';
import { BOND_ENTHALPIES } from '../learn/engine/thermodata.js';
import { GLYPHS, inkOf } from '../learn/table/kits/matter-parts.js';
import { C as KIT, disc, line, legacyText as text, ground } from './story-kit.js';
import { win, ease, lerp } from './story-sim.js';
import { Q1_SCENES } from './story-scenes-mirrowen-q1.js';
import { Q3_SCENES } from './story-scenes-mirrowen-q3.js';
import { Q4_SCENES } from './story-scenes-mirrowen-q4.js';
import { Q5_SCENES } from './story-scenes-mirrowen-q5.js';
import { Q6_SCENES } from './story-scenes-mirrowen-q6.js';
import { Q7_SCENES } from './story-scenes-mirrowen-q7.js';
import { Q11_SCENES } from './story-scenes-mirrowen-q11.js';
import { MIRROWEN_PAST_AP_SCENES } from './story-scenes-past-ap.js';
import { MIRROWEN_PAST_AP_2 } from './story-scenes-past-ap-2.js';

const C = { ...KIT, cold: '#6f8fb0', warm: '#c0652b' };

/** A molecule from the kit's glyph: its atoms as discs and rods, `unit` pixels to a bond, centred on (cx, cy). */
function molecule(ctx, id, cx, cy, unit) {
  const g = GLYPHS[id];
  if (!g) { disc(ctx, cx, cy, unit * 0.34, inkOf(id)); return; }
  for (const [i, j] of g.bonds) line(ctx, cx + g.atoms[i][1] * unit, cy - g.atoms[i][2] * unit, cx + g.atoms[j][1] * unit, cy - g.atoms[j][2] * unit, C.dust, Math.max(2, unit * 0.1));
  for (const [el, x, y] of g.atoms) disc(ctx, cx + x * unit, cy - y * unit, el === 'H' ? unit * 0.2 : unit * 0.3, inkOf(el), C.steel);
}

const kj = v => (v < 1 ? (v + 1e-9).toFixed(2) : v < 100 ? (v + 1e-9).toFixed(1) : String(Math.round(v)));

/* ---- q2-grip: a bigger cloud holds harder; light water out-grips heavier hydrogen sulfide; both are tiny beside a bond ---- */
const NOBLE = ['He', 'Ne', 'Ar', 'Xe'];
const OH2 = 2 * BOND_ENTHALPIES['O-H'].dH; // both O–H bonds of every molecule in a mole of water

function gripBars(ctx, w, h, t) {
  ground(ctx, w, h);
  const a = 1 - ease(win(t, 0.3, 0.36));
  if (a > 0) {
    // Beat 1: Helium vs Xenon electron clouds shifting in sync — larger cloud distorts more, stronger LDF attraction.
    ctx.globalAlpha = a;
    const lop = Math.sin(t * 26);
    const pairs = [
      { id: 'He', y: 175, r: 34, shift: 5, gap: 96, lw: 2 },
      { id: 'Xe', y: 375, r: 86, shift: 28, gap: 150, lw: 6 }
    ];
    for (const p of pairs) {
      const x0 = w / 2 - p.gap; const x1 = w / 2 + p.gap;
      const dx = lop * p.shift;
      ctx.save();
      ctx.globalAlpha = a * (0.25 + 0.75 * Math.abs(lop));
      ctx.strokeStyle = C.amber; ctx.lineWidth = p.lw; ctx.setLineDash([8, 8]);
      ctx.beginPath(); ctx.moveTo(x0 + p.r * 0.75, p.y); ctx.lineTo(x1 - p.r * 0.75, p.y); ctx.stroke();
      ctx.restore();
      for (const x of [x0, x1]) {
        ctx.save();
        ctx.globalAlpha = a * 0.28;
        ctx.fillStyle = lop >= 0 ? C.amber : C.cold;
        ctx.beginPath();
        ctx.ellipse(x + dx, p.y, p.r * (1 + 0.14 * Math.abs(lop)), p.r * (1 - 0.08 * Math.abs(lop)), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = a * 0.85;
        ctx.strokeStyle = C.dust; ctx.lineWidth = 2; ctx.stroke();
        ctx.restore();
        disc(ctx, x, p.y, Math.max(8, p.r * 0.18), C.text, C.steel);
      }
      text(ctx, p.id, 110, p.y, { size: 32, color: C.text, weight: 700 });
    }
    ctx.globalAlpha = 1;
  }
  const b = ease(win(t, 0.34, 0.4)) * (1 - ease(win(t, 0.62, 0.68)));
  if (b > 0) {
    // Beat 2: H2O (strong hydrogen bonds) vs H2S (weaker dipole-dipole only).
    ctx.globalAlpha = b;
    const pull = ease(win(t, 0.42, 0.6));
    // Left: H2O pair held tightly by thick amber H-bond
    const wx = 260; const wy = 265;
    const wSep = 62 + pull * 16;
    ctx.save();
    ctx.strokeStyle = C.amber; ctx.lineWidth = 5; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(wx - wSep + 32, wy); ctx.lineTo(wx + wSep - 32, wy); ctx.stroke();
    ctx.restore();
    molecule(ctx, 'H2O', wx - wSep, wy, 48);
    molecule(ctx, 'H2O', wx + wSep, wy, 48);
    text(ctx, 'H₂O', wx, 415, { size: 30, color: C.amber, weight: 700 });

    // Right: H2S pair with thinner dipole-dipole link, separating much further under the same pull
    const sx = 700; const sy = 265;
    const sSep = 74 + pull * 72;
    ctx.save();
    ctx.globalAlpha = b * Math.max(0.15, 1 - pull * 0.85);
    ctx.strokeStyle = C.dust; ctx.lineWidth = 2.5; ctx.setLineDash([5, 7]);
    ctx.beginPath(); ctx.moveTo(sx - sSep + 32, sy); ctx.lineTo(sx + sSep - 32, sy); ctx.stroke();
    ctx.restore();
    molecule(ctx, 'H2S', sx - sSep, sy, 48);
    molecule(ctx, 'H2S', sx + sSep, sy, 48);
    text(ctx, 'H₂S', sx, 415, { size: 30, color: C.dust, weight: 700 });
    ctx.globalAlpha = 1;
  }
  const c = ease(win(t, 0.66, 0.72));
  if (c > 0) {
    // Beat 3: Pulling two water molecules apart (easy) vs trying to snap an O-H covalent bond (hard).
    ctx.globalAlpha = c;
    const p = ease(win(t, 0.72, 0.94));
    // Left: two H2O molecules separate smoothly
    const lx = 260; const ly = 265;
    const sep = 58 + p * 88;
    ctx.save();
    ctx.globalAlpha = c * Math.max(0, 1 - p * 1.4);
    ctx.strokeStyle = C.amber; ctx.lineWidth = 4; ctx.setLineDash([7, 6]);
    ctx.beginPath(); ctx.moveTo(lx - sep + 28, ly); ctx.lineTo(lx + sep - 28, ly); ctx.stroke();
    ctx.restore();
    molecule(ctx, 'H2O', lx - sep, ly, 42);
    molecule(ctx, 'H2O', lx + sep, ly, 42);
    text(ctx, `${kj(SUBSTANCES.H2O.grip)} kJ`, lx, 415, { size: 28, color: C.amber, weight: 700 });

    // Right: one H2O molecule with O-H bond resisting tension (vibrates tightly, barely stretches)
    const rx = 700; const ry = 265;
    const jit = Math.sin(t * 90) * 3 * p;
    const stretch = p * 10;
    const ox = rx - 24 - stretch + jit; const oy = ry;
    const hx = rx + 42 + stretch - jit; const hy = ry;
    line(ctx, ox, oy, hx, hy, C.warm, 7);
    disc(ctx, ox, oy, 24, inkOf('O'), C.steel);
    disc(ctx, hx, hy, 16, inkOf('H'), C.steel);
    text(ctx, `${kj(OH2)} kJ`, rx, 415, { size: 28, color: C.warm, weight: 700 });
    ctx.globalAlpha = 1;
  }
  void lerp; void HYDRATION; void NOBLE;
}

/* ---- boss-undertow: five benches light in turn, each with the figure it measured; the crawler lets go ---- */
function undertowFinale(ctx, w, h, t) {
  ground(ctx, w, h);
  const P4 = ((54 / PHASE_WATER.M) * PHASE_WATER.fus + (54 * PHASE_WATER.cLiquid * 100) / 1000);
  const steps = [
    ['states', 'solid  liquid  gas'],
    ['forces', `${SUBSTANCES.ether.grip.toFixed(1)} to ${SUBSTANCES.H2O.grip.toFixed(1)} kJ`],
    ['boiling', `ethanol ${boilingPoint('ethanol', 45).toFixed(0)} °C at 45 kPa`],
    ['heat', `${P4.toFixed(1)} kJ for 54 g of ice`],
    ['dilution', `${stockVolume(1.5, 0.3, 250).toFixed(0)} mL of 1.50 M stock`]
  ];
  const grip = 1 - ease(win(t, 0.5, 0.78));
  // The crawler: a dark mass over the quay that loses its hold as the benches light and settles once it is done.
  ctx.globalAlpha = 0.25 + 0.75 * grip;
  disc(ctx, 480, 130, 70 * (0.6 + 0.4 * grip), '#2a2926', C.steel);
  ctx.globalAlpha = 1;
  steps.forEach(([name, figure], i) => {
    const on = ease(win(t, 0.02 + i * 0.07, 0.08 + i * 0.07));
    const x = 120 + i * 180;
    ctx.fillStyle = on > 0.05 ? C.amber : C.steel;
    ctx.globalAlpha = 0.35 + 0.65 * on;
    ctx.fillRect(x - 60, 300, 120, 6);
    ctx.globalAlpha = 1;
    text(ctx, name, x, 270, { size: 24, color: on > 0.05 ? C.text : C.dim, weight: 700 });
    ctx.globalAlpha = on;
    text(ctx, figure, x, 350, { size: 18, color: C.text });
    ctx.globalAlpha = 1;
  });
  const drop = ease(win(t, 0.55, 0.85));
  line(ctx, 480, 200, 480, 200 + 120 * drop, C.dust, 2);
  text(ctx, 'brine', 480, 440, { size: 24, color: C.dust });
  void lerp; void HYDRATION;
}

export const MIRROWEN_SCENES = {
  'grip-bars': gripBars,
  'undertow-finale': undertowFinale,
  ...Q1_SCENES,
  ...Q3_SCENES,
  ...Q4_SCENES,
  ...Q5_SCENES,
  ...Q6_SCENES,
  ...Q7_SCENES, ...Q11_SCENES,
  ...MIRROWEN_PAST_AP_SCENES,
  ...MIRROWEN_PAST_AP_2,
};
