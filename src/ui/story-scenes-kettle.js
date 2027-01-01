/**
 * story-scenes-kettle.js — the pictures behind Kettle's story animations.
 *
 * Same rules as `story-scenes.js`, which spreads `KETTLE_SCENES` into its `SCENES`: each painter draws one frame of a scene from a
 * progress `t` in [0, 1] on a 960 x 540 plate (the registry scales it up), is a pure function of `t`, draws in the SCOURED PLATE
 * palette, and draws from the numbers the bench measured. EVERY NUMBER ON SCREEN IS COUNTED FROM WHAT IS DRAWN: a scoop's tally is
 * the atoms in it, a mass is the listed masses of the atoms drawn, a yield bar is `reactdata.js` applied to the tons shown.
 *
 * Pure over a 2D context: importable in Node (`verify:story` draws every scene on a stub context).
 */

import { ATOMIC, molarMass, parseEquation, reactPlan } from '../learn/engine/reactdata.js';
import { C, disc, line, legacyText as text, ground, win, ease } from './story-kit.js';

import { Q2_SCENES } from './story-scenes-kettle-q2.js';
import { Q3_SCENES } from './story-scenes-kettle-q3.js';
import { Q4_SCENES } from './story-scenes-kettle-q4.js';
import { Q5_SCENES } from './story-scenes-kettle-q5.js';
import { Q8_SCENES } from './story-scenes-kettle-q8.js';
import { Q9_SCENES } from './story-scenes-kettle-q9.js';
import { NEW_SCENES } from './story-scenes-kettle-new.js';
import { ION_SCENES } from './story-scenes-kettle-ions.js';
import { BOSS_SCENES } from './story-scenes-kettle-boss.js';

const fs = h => Math.max(11, h * 0.04);

function box(ctx, x, y, w, h, fill, stroke = C.steel, lw = 1) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

const INK = { H: '#d6cebd', O: '#9a4a2e', N: '#6f8fb0', Fe: '#9aa0a6' };
const RADIUS = { H: 0.017, O: 0.026, N: 0.024 };

/** One water molecule centred on (x, y): an oxygen with two hydrogens on it. Returns its atoms, so the scene can count them. */
function water(ctx, x, y, u, a = 1) {
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * a;
  const atoms = [['O', x, y], ['H', x - u * 0.9, y + u * 0.75], ['H', x + u * 0.9, y + u * 0.75]];
  line(ctx, x, y, atoms[1][1], atoms[1][2], C.dim, 2);
  line(ctx, x, y, atoms[2][1], atoms[2][2], C.dim, 2);
  for (const [el, ax, ay] of atoms) disc(ctx, ax, ay, u * (el === 'O' ? 0.62 : 0.4), INK[el]);
  ctx.globalAlpha = prev;
  return atoms.map(a2 => a2[0]);
}

const tally = els => els.reduce((m, e) => { m[e] = (m[e] || 0) + 1; return m; }, {});
const massOf = counts => Object.entries(counts).reduce((s, [el, n]) => s + n * ATOMIC[el], 0);

/* ---- q1-recipe: three scoops, one recipe ---- */
const SCOOPS = [8, 12, 10];

function threeScoops(ctx, w, h, t) {
  ground(ctx, w, h);
  const u = h * 0.034;
  const per = w * 0.3;
  const counted = [];
  SCOOPS.forEach((n, k) => {
    const x0 = w * 0.04 + k * (per + w * 0.02);
    box(ctx, x0, h * 0.12, per, h * 0.46, '#16140f', C.steel);
    const els = [];
    const cols = 4;
    for (let i = 0; i < n; i++) {
      const cx = x0 + per * (0.14 + 0.24 * (i % cols));
      const cy = h * 0.19 + Math.floor(i / cols) * h * 0.115;
      const appear = ease(win(t, 0.02 + k * 0.05, 0.18 + k * 0.05));
      if (appear > 0.01) els.push(...water(ctx, cx, cy, u, appear));
    }
    counted.push(tally(els));
  });
  // The tally of each scoop: counted from the atoms just drawn.
  if (t > 0.12) {
    counted.forEach((c, k) => {
      const x0 = w * 0.04 + k * (per + w * 0.02);
      text(ctx, `H ${c.H || 0}   O ${c.O || 0}`, x0 + per / 2, h * 0.63, { size: fs(h) * 1.1, color: C.dust, weight: 700 });
    });
  }
  // Beat two: loose hydrogens added to the middle scoop do not change what the molecule is.
  const loose = Math.round(7 * ease(win(t, 0.3, 0.5)));
  if (loose > 0) {
    const x0 = w * 0.04 + (per + w * 0.02);
    for (let i = 0; i < loose; i++) disc(ctx, x0 + per * (0.12 + 0.12 * i), h * 0.545, u * 0.4, INK.H);
    text(ctx, `${loose} loose H beside ${SCOOPS[1]} molecules`, x0 + per / 2, h * 0.7, { size: fs(h), color: C.amber });
  }
  // Beat three: the same atoms weigh the same loose and joined.
  const pw = ease(win(t, 0.52, 0.72));
  if (pw > 0.01) {
    const loosePan = massOf({ H: 2, O: 1 });
    const joinedPan = massOf(tally(['O', 'H', 'H']));
    box(ctx, w * 0.1, h * 0.76, w * 0.26, h * 0.1 * pw, '#100f0c', C.steel);
    box(ctx, w * 0.64, h * 0.76, w * 0.26, h * 0.1 * pw, '#100f0c', C.steel);
    if (pw > 0.8) {
      text(ctx, `loose H, H, O: ${loosePan.toFixed(1)}`, w * 0.23, h * 0.81, { size: fs(h), color: C.dust });
      text(ctx, `one molecule: ${joinedPan.toFixed(1)}`, w * 0.77, h * 0.81, { size: fs(h), color: C.dust });
    }
  }
  // Beat four: the share of the weight that is oxygen, counted from the three atoms.
  const sh = ease(win(t, 0.76, 0.96));
  if (sh > 0.01) {
    const total = massOf({ H: 2, O: 1 });
    const frac = ATOMIC.O / total;
    const bx = w * 0.1; const bw = w * 0.8; const by = h * 0.9;
    box(ctx, bx, by, bw, h * 0.035, '#100f0c', C.steel);
    ctx.fillStyle = INK.O;
    ctx.fillRect(bx + 1, by + 1, (bw - 2) * frac * sh, h * 0.035 - 2);
    text(ctx, `oxygen ${(frac * 100).toFixed(1)} of every 100 parts by mass`, w / 2, by - h * 0.03, { size: fs(h), color: C.amber, weight: 700 });
  }
}

/* ---- q6-stoich: what forty tons of ore can give ---- */
const EQ = parseEquation('Fe2O3 + 3 CO -> 2 Fe + 3 CO2');
const ORE_TONS = 40;
const CLAIMED_TONS = 50;
// Tons are kilograms times a thousand; the moles are the same in any unit, so work in kilomoles.
const POSSIBLE = (() => {
  const kmol = (ORE_TONS * 1000) / molarMass('Fe2O3');
  return reactPlan(EQ, { Fe2O3: kmol }).made.Fe * molarMass('Fe') / 1000;
})();

/** One H2 molecule: two hydrogens joined by a single bond stick. */
function h2Mol(ctx, x, y, u, a = 1, dim = false) {
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * a;
  const dx = u * 0.52;
  const col = dim ? C.dim : INK.H;
  line(ctx, x - dx, y, x + dx, y, dim ? '#3a3731' : C.dust, Math.max(1.5, u * 0.14));
  disc(ctx, x - dx, y, u * 0.38, col);
  disc(ctx, x + dx, y, u * 0.38, col);
  ctx.globalAlpha = prev;
}

/** One O2 molecule: two oxygens joined by a double bond (two parallel sticks). */
function o2Mol(ctx, x, y, u, a = 1, dim = false) {
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * a;
  const dx = u * 0.7;
  const dy = u * 0.16;
  const col = dim ? C.dim : INK.O;
  const bondCol = dim ? '#3a3731' : C.dust;
  line(ctx, x - dx, y - dy, x + dx, y - dy, bondCol, Math.max(1.5, u * 0.12));
  line(ctx, x - dx, y + dy, x + dx, y + dy, bondCol, Math.max(1.5, u * 0.12));
  disc(ctx, x - dx, y, u * 0.56, col);
  disc(ctx, x + dx, y, u * 0.56, col);
  ctx.globalAlpha = prev;
}

/** One NH3 molecule: a central nitrogen bonded to three hydrogens with sticks. */
function nh3Mol(ctx, x, y, u, a = 1) {
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * a;
  const hs = [
    [x - u * 0.85, y + u * 0.62],
    [x, y + u * 0.92],
    [x + u * 0.85, y + u * 0.62]
  ];
  for (const [hx, hy] of hs) line(ctx, x, y, hx, hy, C.dust, Math.max(1.5, u * 0.12));
  disc(ctx, x, y, u * 0.56, INK.N);
  for (const [hx, hy] of hs) disc(ctx, hx, hy, u * 0.34, INK.H);
  ctx.globalAlpha = prev;
}

function furnaceLedger(ctx, w, h, t) {
  ground(ctx, w, h);
  const fadeForFurnace = 1 - ease(win(t, 0.70, 0.76));

  // Beat one (0 to 0.25): two H2 and one O2 make two H2O — all ball-and-stick molecules.
  const a = ease(win(t, 0.0, 0.2));
  ctx.globalAlpha = (1 - 0.75 * ease(win(t, 0.26, 0.32))) * fadeForFurnace;
  if (ctx.globalAlpha > 0.01) {
    const u = h * 0.032;
    const y = h * 0.19;
    h2Mol(ctx, w * 0.11, y, u * a, 1);
    h2Mol(ctx, w * 0.20, y, u * a, 1);
    o2Mol(ctx, w * 0.32, y, u * a, 1);
    if (a > 0.5) {
      text(ctx, `2 H₂ + O₂: ${(2 * 2 * ATOMIC.H + 2 * ATOMIC.O).toFixed(1)}`, w * 0.21, y + h * 0.08, { size: fs(h), color: C.dust });
      const waters = tally(['O', 'H', 'H']);
      text(ctx, `2 H₂O: ${(2 * massOf(waters)).toFixed(1)}`, w * 0.67, y + h * 0.08, { size: fs(h), color: C.dust });
      line(ctx, w * 0.43, y, w * 0.53, y, C.amber, 2);
      water(ctx, w * 0.62, y - h * 0.012, u, a);
      water(ctx, w * 0.72, y - h * 0.012, u, a);
    }
  }
  ctx.globalAlpha = 1;

  // Beat two (0.25 to 0.5): the mole ratio, 6 H2 -> 4 NH3, shown as actual ball-and-stick H2 and NH3 molecules.
  const b = ease(win(t, 0.26, 0.46));
  ctx.globalAlpha = (1 - 0.75 * ease(win(t, 0.5, 0.56))) * fadeForFurnace;
  if (b > 0.01 && ctx.globalAlpha > 0.01) {
    const y = h * 0.44; const u = h * 0.028;
    for (let i = 0; i < 6; i++) {
      const col = i % 3; const row = Math.floor(i / 3);
      h2Mol(ctx, w * (0.10 + 0.095 * col), y + (row - 0.5) * h * 0.08, u * b, 1);
    }
    line(ctx, w * 0.39, y, w * 0.48, y, C.amber, 2);
    for (let i = 0; i < 4; i++) {
      nh3Mol(ctx, w * (0.56 + 0.10 * i), y - h * 0.015, u * b, 1);
    }
    if (b > 0.7) text(ctx, '6 H₂ → 4 NH₃: the ratio is 3 to 2', w * 0.48, y + h * 0.105, { size: fs(h), color: C.dust });
  }
  ctx.globalAlpha = 1;

  // Beat three (0.5 to 0.72): limiting reactant — 5 H2 + 2 O2 as ball-and-stick molecules, 4 H2 and 2 O2 react, 1 H2 left.
  const c = ease(win(t, 0.5, 0.68));
  ctx.globalAlpha = fadeForFurnace;
  if (c > 0.01 && ctx.globalAlpha > 0.01) {
    const y = h * 0.72; const u = h * 0.028;
    const plan = reactPlan(parseEquation('2 H2 + O2 -> 2 H2O'), { H2: 5, O2: 2 });
    const reactedH2 = 5 - plan.left.H2;
    for (let i = 0; i < 5; i++) {
      h2Mol(ctx, w * (0.09 + 0.068 * i), y, u, 1, c > 0.6 && i < reactedH2);
    }
    for (let i = 0; i < 2; i++) {
      o2Mol(ctx, w * (0.47 + 0.085 * i), y, u, 1, c > 0.6);
    }
    if (c > 0.7) text(ctx, `oxygen gone, ${plan.left.H2} H₂ left`, w * 0.77, y, { size: fs(h), color: C.amber, weight: 700 });
  }
  ctx.globalAlpha = 1;

  // Beat four (0.72 to 1): animated blast furnace — 40.0 t iron ore enters on the left, at most 28.0 t iron exits on the right.
  const d = ease(win(t, 0.74, 0.96));
  if (d > 0.01) {
    ctx.globalAlpha = ease(win(t, 0.72, 0.78));
    // Left conveyor / chute carrying iron ore into the furnace
    const beltY = h * 0.44;
    box(ctx, w * 0.05, beltY, w * 0.34, h * 0.028, '#1a1713', C.steel);
    for (let i = 0; i < 5; i++) {
      const p = ((i / 5) + d * 0.75) % 1;
      const ox = w * 0.07 + p * (w * 0.30);
      const oy = beltY - h * 0.022;
      ctx.fillStyle = '#8a4a32';
      ctx.fillRect(ox - w * 0.018, oy - h * 0.022, w * 0.036, h * 0.042);
      ctx.strokeStyle = '#c07a58'; ctx.lineWidth = 1;
      ctx.strokeRect(ox - w * 0.018, oy - h * 0.022, w * 0.036, h * 0.042);
    }
    text(ctx, `IRON ORE IN: ${ORE_TONS.toFixed(1)} t`, w * 0.21, beltY - h * 0.10, { size: fs(h) * 1.05, color: '#d4906e', weight: 700 });
    text(ctx, 'Fe₂O₃', w * 0.21, beltY - h * 0.055, { size: fs(h) * 0.9, color: C.dust });

    // Center blast furnace silhouette
    const fx = w * 0.49;
    ctx.fillStyle = '#201d18';
    ctx.strokeStyle = C.steel;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fx - w * 0.045, h * 0.18);
    ctx.lineTo(fx + w * 0.045, h * 0.18);
    ctx.lineTo(fx + w * 0.085, h * 0.56);
    ctx.lineTo(fx + w * 0.075, h * 0.78);
    ctx.lineTo(fx - w * 0.075, h * 0.78);
    ctx.lineTo(fx - w * 0.085, h * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Glowing amber hearth inside the furnace
    const glow = 0.55 + 0.35 * Math.sin(t * 28);
    ctx.fillStyle = `rgba(229, 155, 36, ${0.35 + 0.3 * glow})`;
    ctx.fillRect(fx - w * 0.052, h * 0.56, w * 0.104, h * 0.14);
    ctx.strokeStyle = C.amber; ctx.lineWidth = 1.5;
    ctx.strokeRect(fx - w * 0.052, h * 0.56, w * 0.104, h * 0.14);
    text(ctx, 'FURNACE', fx, h * 0.36, { size: fs(h) * 0.95, color: C.pale, weight: 700 });

    // Right output track: iron ingots coming out the tap spout (max 28.0 t)
    const outY = h * 0.64;
    box(ctx, fx + w * 0.075, outY, w * 0.35, h * 0.028, '#1a1713', C.steel);
    const nIngots = Math.max(1, Math.round(4 * d));
    for (let i = 0; i < nIngots; i++) {
      const p = Math.min(1, d * 1.15 - i * 0.18);
      if (p <= 0) continue;
      const ix = fx + w * 0.095 + p * (w * 0.28) * (1 - i * 0.2);
      const iy = outY - h * 0.022;
      ctx.fillStyle = INK.Fe;
      ctx.fillRect(ix - w * 0.02, iy - h * 0.018, w * 0.04, h * 0.036);
      ctx.strokeStyle = C.pale; ctx.lineWidth = 1;
      ctx.strokeRect(ix - w * 0.02, iy - h * 0.018, w * 0.04, h * 0.036);
    }
    text(ctx, `MAX IRON OUT: ${POSSIBLE.toFixed(1)} t`, w * 0.76, outY - h * 0.105, { size: fs(h) * 1.05, color: C.pale, weight: 700 });
    text(ctx, 'theoretical yield (Fe)', w * 0.76, outY - h * 0.06, { size: fs(h) * 0.85, color: C.dust });

    // Bottom callout: ledger claim vs physical maximum
    if (d > 0.55) {
      box(ctx, w * 0.18, h * 0.83, w * 0.64, h * 0.105, '#1a1110', C.danger, 1.5);
      text(ctx, `Ledger claims ${CLAIMED_TONS.toFixed(1)} t — impossible (max ${POSSIBLE.toFixed(1)} t from ${ORE_TONS.toFixed(1)} t ore)`, w * 0.5, h * 0.882, { size: fs(h) * 0.98, color: C.danger, weight: 700 });
    }
    ctx.globalAlpha = 1;
  }
}

export const KETTLE_SCENES = {
  'three-scoops': threeScoops,
  'furnace-ledger': furnaceLedger,
  ...Q2_SCENES, ...Q3_SCENES, ...Q4_SCENES, ...Q5_SCENES, ...Q8_SCENES, ...Q9_SCENES, ...NEW_SCENES, ...ION_SCENES, ...BOSS_SCENES
};
