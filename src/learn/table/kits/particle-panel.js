/**
 * kits/particle-panel.js — small molecules as discs, and a panel of them laid out by species. Pure: no THREE and no DOM, so the
 * vessels (`pot-kinds.js`, `pot-predict.js`, `pot-weigh.js`) and the story animations draw the same particles.
 */

import { chargeText, parseFormula, pretty } from '../../engine/reactdata.js';
import { splitCharge, colourOf } from '../../engine/molecules3d.js';

/** Positions (in atom spacings) of the atoms of the small molecules the bench draws; every other species is a packed cluster. */
const SKETCH = {
  e: [['e', 0, 0]],
  H2: [['H', -0.5, 0], ['H', 0.5, 0]], O2: [['O', -0.5, 0], ['O', 0.5, 0]], N2: [['N', -0.5, 0], ['N', 0.5, 0]], Cl2: [['Cl', -0.55, 0], ['Cl', 0.55, 0]],
  HCl: [['H', -0.5, 0], ['Cl', 0.55, 0]], NaCl: [['Na', -0.55, 0], ['Cl', 0.55, 0]], CO: [['C', -0.5, 0], ['O', 0.5, 0]],
  H2O: [['O', 0, -0.35], ['H', -0.85, 0.45], ['H', 0.85, 0.45]],
  NH3: [['N', 0, -0.4], ['H', -0.95, 0.4], ['H', 0, 0.75], ['H', 0.95, 0.4]],
  CH4: [['C', 0, 0], ['H', -0.9, -0.8], ['H', 0.9, -0.8], ['H', -0.9, 0.8], ['H', 0.9, 0.8]],
  NO2: [['N', 0, -0.3], ['O', -0.95, 0.35], ['O', 0.95, 0.35]],
  N2O4: [['N', -0.5, 0], ['N', 0.5, 0], ['O', -1.15, -0.85], ['O', -1.15, 0.85], ['O', 1.15, -0.85], ['O', 1.15, 0.85]],
  CO2: [['O', -1.1, 0], ['C', 0, 0], ['O', 1.1, 0]],
  A: [['A', 0, 0]], HA: [['A', -0.35, 0], ['H', 0.6, 0]],
  HF: [['H', -0.5, 0], ['F', 0.5, 0]], OH: [['O', -0.4, 0], ['H', 0.5, 0]],
  NH4: [['N', 0, 0], ['H', -0.9, -0.8], ['H', 0.9, -0.8], ['H', -0.9, 0.8], ['H', 0.9, 0.8]],
  NO3: [['N', 0, 0], ['O', 0, -1.05], ['O', -0.95, 0.6], ['O', 0.95, 0.6]],
  CO3: [['C', 0, 0], ['O', 0, -1.05], ['O', -0.95, 0.6], ['O', 0.95, 0.6]],
  'Ca3(PO4)2': [['Ca', 0, 0], ['Ca', -2.6, 0], ['Ca', 2.6, 0], ['P', -1.3, 0], ['P', 1.3, 0], ['O', -1.3, -1.05], ['O', -1.3, 1.05], ['O', -2.05, -0.95], ['O', -0.5, 0.95], ['O', 1.3, -1.05], ['O', 1.3, 1.05], ['O', 0.5, -0.95], ['O', 2.05, 0.95]],
  CH3OH: [['C', -0.6, 0], ['H', -1.45, -0.6], ['H', -1.45, 0.6], ['H', -0.6, -1.05], ['O', 0.55, 0], ['H', 1.35, 0.55]],
  CH3COO: [['C', -0.7, 0], ['H', -1.55, -0.6], ['H', -1.55, 0.6], ['H', -0.7, -1.05], ['C', 0.45, 0], ['O', 1.1, -0.95], ['O', 1.1, 0.95]],
  CH3COOH: [['C', -0.9, 0], ['H', -1.75, -0.6], ['H', -1.75, 0.6], ['H', -0.9, -1.05], ['C', 0.25, 0], ['O', 0.9, -0.95], ['O', 0.9, 0.95], ['H', 1.8, 0.95]],
  NaOH: [['Na', -1.0, 0], ['O', 0.1, 0], ['H', 0.95, 0]],
  NH4Cl: [['N', -0.6, 0], ['H', -1.4, -0.85], ['H', -1.4, 0.85], ['H', 0.15, -1.0], ['H', 0.15, 1.0], ['Cl', 1.55, 0]]
};
const HEX = [[0, 0], [1, 0], [-1, 0], [0.5, 0.87], [-0.5, 0.87], [0.5, -0.87], [-0.5, -0.87], [1.5, 0.87], [-1.5, 0.87], [1.5, -0.87]];

/** The atoms of a species as `[element, dx, dy]` in spacings; an unlisted species is a packed cluster, atoms of one element side by side. */
export function sketchOf(formula) {
  if (SKETCH[formula]) return SKETCH[formula];
  const atoms = [];
  for (const [el, n] of Object.entries(parseFormula(formula))) for (let i = 0; i < n; i++) atoms.push(el);
  const pos = atoms.map((el, i) => [el, ...(HEX[i] || [i * 0.9, 0])]);
  const cx = pos.reduce((s, a) => s + a[1], 0) / pos.length;
  const cy = pos.reduce((s, a) => s + a[2], 0) / pos.length;
  return pos.map(([el, x, y]) => [el, x - cx, y - cy]);
}

/** A species as printed: `Cu²⁺`, `CH₃COO⁻`. */
export const speciesText = f => { const c = splitCharge(f); return `${pretty(c.f)}${c.q ? chargeText(c.q) : ''}`; };

const INK = { e: '#d99423', A: '#7d9a6b', H: '#d8d2c4', C: '#4a4640', O: '#a0522d', N: '#6f8fb0', Cl: '#c9b66a', Na: '#b4ab97', Mg: '#8b8576', Ca: '#cfc8b8', S: '#c9b66a', Zn: '#8a9aa6', Pt: '#a7a49c', Cu: '#b0703a', Fe: '#9aa0a6', Ag: '#b0b6bc' };
const RADIUS = { H: 0.5, O: 0.68, N: 0.68, C: 0.7, F: 0.64 };
export const inkOf = el => INK[el] || colourOf(el);
const radiusOf = el => RADIUS[el] || 0.8;
const bodyOf = f => sketchOf(splitCharge(f).f);
const spanOf = (f, k) => Math.max(...bodyOf(f).map(a => Math.abs(a[k]) + radiusOf(a[0]) * 0.62)) + 0.1;

/**
 * Stand one side's particles in a panel: each species a block of its copies with its name under it, blocks filling rows from the
 * top, solids on the lowest row. The scale is the largest that fits, so a crowded side is drawn smaller, never cut off.
 */
export function layoutPanel(list, w, h) {
  const loose = list.filter(e => e[2] !== 's'); const solid = list.filter(e => e[2] === 's');
  for (let u = 3.8; u > 0.5; u -= 0.1) {
    const rows = []; let fits = true;
    for (const part of [loose, solid]) {
      let row = null;
      for (const [f, n, phase] of part) {
        const cw = 2 * spanOf(f, 1) * u + 0.5 * u; const ch = 2 * spanOf(f, 2) * u + 0.7;
        let cols = Math.min(n, Math.max(1, Math.floor((w - 2) / cw)));
        if (n > 4) cols = Math.min(cols, Math.ceil(Math.sqrt(n * 1.6 * ch / cw)));
        const b = { f, n, phase, cols, cw, ch, w: Math.max(cols * cw, speciesText(f).length * 1.25), h: Math.ceil(n / cols) * ch + 3.4 };
        if (b.w > w - 2) fits = false;
        if (!row || row.w + b.w + 1.6 > w - 2) { row = { w: 0, h: 0, blocks: [] }; rows.push(row); }
        row.blocks.push(b); row.w += b.w + (row.blocks.length > 1 ? 1.6 : 0); row.h = Math.max(row.h, b.h);
      }
    }
    const tall = rows.reduce((s, r) => s + r.h, 0);
    if (!fits || tall > h) continue;
    const gap = (h - tall) / (rows.length + 1);
    const mols = []; const names = []; let y = gap;
    for (const r of rows) {
      const spread = Math.min(4, (w - 2 - r.w) / (r.blocks.length + 1)); let x = (w - r.w - spread * (r.blocks.length - 1)) / 2;
      for (const b of r.blocks) {
        const x0 = x + (b.w - b.cols * b.cw) / 2; const y0 = y + r.h - b.h;
        for (let i = 0; i < b.n; i++) {
          const cx = x0 + (i % b.cols + 0.5) * b.cw; const cy = y0 + (Math.floor(i / b.cols) + 0.5) * b.ch;
          mols.push({ f: b.f, phase: b.phase, atoms: bodyOf(b.f).map(([el, dx, dy]) => ({ el, x: cx + dx * u, y: cy + dy * u, r: radiusOf(el) * u * 0.62 })) });
        }
        names.push({ text: speciesText(b.f), x: x + b.w / 2, y: y + r.h - 1.5, w: b.w + 1.2 });
        x += b.w + spread + 1.6;
      }
      y += r.h;
    }
    return { mols, names, u };
  }
  return { mols: [], names: [], u: 0 };
}
