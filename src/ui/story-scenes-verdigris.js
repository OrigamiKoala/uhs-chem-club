/**
 * story-scenes-verdigris.js — the story painters of Verdigris (unit09), spread into `SCENES` (`story-scenes.js`) through `legacy()`:
 * a 960-wide plate, a pure function of `t`, every number on screen counted from what is drawn or read from the bench's own planners
 * (`engine/phdata.js` through `table/kits/ph-read.js`, the same windows, species and constants the flasks and the rig print).
 *
 * `weak-windows` (q3-weak): beat one shows the window of 0.10 M hydrochloric acid and of 0.10 M acetic acid, 200 molecules each, and counts
 * those that lose their hydrogen as it is drawn; beat two does the same for acetic acid at three strengths; beat three multiplies the species of each flask the way the ratio
 * rig did and prints the product of the numbers shown; beat four multiplies Ka by Kb for three acids and their bases.
 */

import { fmt, ACIDS, BASES } from '../learn/engine/phdata.js';
import {
  flaskSol, windowOf, speciesOf, ionizedCells, cellGrid, seedOf
} from '../learn/table/kits/ph-read.js';
import { VERDIGRIS_PAST_AP_SCENES } from './story-scenes-past-ap.js';
import { C, text, ground, win, ease, disc, line } from './story-kit.js';

const HCL = { id: 'hcl', c: 0.10 };
const acetic = c => ({ id: 'acetic', c });
const ACETIC = acetic(0.10);
const STRENGTHS = [0.10, 0.010, 0.0010].map(acetic);

/** Scientific notation formatted for LaTeX canvas math (`1.80 \times 10^{-5}`). */
function texSci(x, sig = 2) {
  if (!Number.isFinite(x) || x === 0) return '0';
  const [m, e] = x.toExponential(Math.max(0, sig - 1)).split('e');
  const exp = Number(e);
  return exp === 0 ? m : `${m} \\times 10^{${exp}}`;
}

/**
 * One window of a flask: its 200 acid molecules, each drawn as a small ball-and-stick acid with its hydrogen bonded on. The first `p` share
 * of the molecules that have ionized lose that hydrogen, which sits apart as an amber H3O+ beside the anion left behind.
 * Returns the ionized molecules drawn, counted as they are drawn.
 */
function windowPic(ctx, solute, p, x, y, w, h) {
  const props = { solute };
  const win0 = windowOf(props);
  ctx.fillStyle = '#100f0c'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = C.steel; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  const cells = cellGrid(win0.units, 20, x + 5, y + 5, w - 10, h - 10);
  const gone = ionizedCells(win0.units, win0.ionized, seedOf(props));
  const drawn = new Set([...gone].slice(0, Math.round(win0.ionized * p)));
  const core = solute.id === 'hcl' ? '#78a142' : '#948d82';
  let pairs = 0;
  cells.forEach((c, i) => {
    const R = Math.min(c.cw, c.ch) * 0.3;
    if (drawn.has(i)) {
      pairs++;
      disc(ctx, c.x - R * 0.45, c.y, R, core, '#1a1712');
      disc(ctx, c.x + R * 1.05, c.y - R * 0.55, R * 0.72, C.amber, '#1a1712');
    } else {
      line(ctx, c.x - R * 0.45, c.y, c.x + R * 0.75, c.y, '#8c8376', Math.max(1, R * 0.28));
      disc(ctx, c.x - R * 0.45, c.y, R, core, '#1a1712');
      disc(ctx, c.x + R * 0.8, c.y, R * 0.55, '#efe8da', '#1a1712');
    }
  });
  return { pairs, units: win0.units, sol: flaskSol(props) };
}

/** Beats one and two: each flask's formula or strength over its window, the count of ionized molecules and the pH under it. */
function drawWindows(ctx, w, solutes, p, titles, ww, wh, y) {
  const gap = (w - ww * solutes.length) / (solutes.length + 1);
  solutes.forEach((s, i) => {
    const x = gap + i * (ww + gap);
    text(ctx, titles[i], x + ww / 2, y - 22, { size: 24, color: C.dust, weight: 700 });
    const r = windowPic(ctx, s, p, x, y, ww, wh);
    text(ctx, `$\\frac{${r.pairs}}{${r.units}}$`, x + ww / 2, y + wh + 34, { size: 24, color: C.amber, weight: 700 });
    text(ctx, `pH ${fmt(r.sol.pH, 2)}`, x + ww / 2, y + wh + 78, { size: 22, color: C.text, weight: 700 });
  });
}

const PCT_TEX = c => `$${Number(c).toPrecision(2)}\\text{ M}$`;

function weakWindows(ctx, w, h, t) {
  ground(ctx, w, h);
  if (t < 0.28) {
    const p = ease(win(t, 0.02, 0.2));
    drawWindows(ctx, w, [HCL, ACETIC], p, ['$\\ce{HCl}$', '$\\ce{CH3COOH}$'], 360, 180, 90);
    return;
  }
  if (t < 0.56) {
    const p = ease(win(t, 0.3, 0.48));
    drawWindows(ctx, w, STRENGTHS, p, STRENGTHS.map(s => PCT_TEX(s.c)), 270, 135, 110);
    return;
  }
  if (t < 0.78) {
    const k = ease(win(t, 0.58, 0.74));
    text(ctx, '$K_a = \\frac{[\\ce{H3O+}][\\ce{CH3COO-}]}{[\\ce{CH3COOH}]}$', w / 2, 52, { size: 24, color: C.dust });
    STRENGTHS.forEach((s, i) => {
      const y = 170 + i * 110;
      const sp = speciesOf({ solute: s });
      const prod = (sp.H * sp.A) / sp.HA;
      text(ctx, PCT_TEX(s.c), 96, y, { size: 24, color: C.dust, weight: 700, align: 'left' });
      text(ctx, `$\\frac{(${texSci(sp.H, 3)})(${texSci(sp.A, 3)})}{${texSci(sp.HA, 3)}}$`, 430, y, { size: 21, color: C.text, weight: 700, align: 'center' });
      if (k > 0.35 + i * 0.2) text(ctx, `$= ${texSci(prod, 3)}$`, 690, y, { size: 25, color: C.amber, weight: 700, align: 'left' });
    });
    return;
  }
  const k = ease(win(t, 0.8, 0.9));
  const pairs = [
    ['$\\ce{CH3COOH}$ / $\\ce{CH3COO-}$', ACIDS.acetic.Ka, BASES.acetate.Kb],
    ['$\\ce{NH4+}$ / $\\ce{NH3}$', ACIDS.nh4.Ka, BASES.nh3.Kb],
    ['$\\ce{HF}$ / $\\ce{F-}$', ACIDS.hf.Ka, BASES.fluoride.Kb]
  ];
  text(ctx, '$K_a \\times K_b$', 470, 60, { size: 26, color: C.dust, weight: 700 });
  pairs.forEach(([name, Ka, Kb], i) => {
    const y = 160 + i * 112;
    text(ctx, name, 64, y, { size: 22, color: C.dust, weight: 700, align: 'left' });
    text(ctx, `$(${texSci(Ka, 2)})(${texSci(Kb, 2)})$`, 470, y, { size: 21, color: C.text, weight: 700, align: 'center' });
    if (k > 0.2 + i * 0.25) text(ctx, `$= ${texSci(Ka * Kb, 2)}$`, 690, y, { size: 25, color: C.amber, weight: 700, align: 'left' });
  });
}

export const VERDIGRIS_SCENES = { 'weak-windows': weakWindows, ...VERDIGRIS_PAST_AP_SCENES };
