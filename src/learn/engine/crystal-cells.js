/**
 * engine/crystal-cells.js — unit cells as data: which ion sits where, how much of it belongs to one cell, and the solid model of it.
 * Pure. Used by Ligar's q13-cells and q14-ionic, by their practice and by the worlds' checks.
 *
 * A cell's edge is 1 here; `SITES` are fractions of it. `share` is worked out from the place, never written down.
 */

import { colourOf } from './molecules3d.js';

const corner = []; const face = []; const edge = []; const body = [[0.5, 0.5, 0.5]];
for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) corner.push([x, y, z]);
for (let a = 0; a < 3; a++) for (const s of [0, 1]) { const p = [0.5, 0.5, 0.5]; p[a] = s; face.push(p); }
for (let a = 0; a < 3; a++) for (const s of [0, 1]) for (const t of [0, 1]) { const p = [0, 0, 0]; p[a] = 0.5; p[(a + 1) % 3] = s; p[(a + 2) % 3] = t; edge.push(p); }
const quarter = []; for (const x of [0.25, 0.75]) for (const y of [0.25, 0.75]) for (const z of [0.25, 0.75]) quarter.push([x, y, z]);
/** Four of the eight, no two side by side. */
const half = quarter.filter(p => p.filter(v => v > 0.5).length % 2 === 0);
export const SITES = Object.freeze({ corner, face, edge, body, quarter, half });

/** The part of an atom at `p` that lies inside the cell: a half for each face of the cell it is centred on. */
export const shareAt = p => p.reduce((s, v) => (v === 0 || v === 1 ? s / 2 : s), 1);

/** Each cell: what stands at which places, and how large it is drawn (a share of the cell's edge). */
export const CELLS = Object.freeze({
  sc: { name: 'Simple cubic', atoms: [['Po', 'corner', 0.5]] },
  bcc: { name: 'Body-centered cubic', atoms: [['Fe', 'corner', Math.sqrt(3) / 4], ['Fe', 'body', Math.sqrt(3) / 4]] },
  fcc: { name: 'Face-centered cubic', atoms: [['Cu', 'corner', Math.SQRT2 / 4], ['Cu', 'face', Math.SQRT2 / 4]] },
  cscl: { name: 'Cesium chloride', atoms: [['Cl', 'corner', 0.44], ['Cs', 'body', 0.42]] },
  nacl: { name: 'Sodium chloride', atoms: [['Cl', 'corner', 0.32], ['Cl', 'face', 0.32], ['Na', 'edge', 0.18], ['Na', 'body', 0.18]] },
  zns: { name: 'Zinc sulfide', atoms: [['S', 'corner', 0.3], ['S', 'face', 0.3], ['Zn', 'half', 0.13]] },
  caf2: { name: 'Calcium fluoride', atoms: [['Ca', 'corner', 0.2], ['Ca', 'face', 0.2], ['F', 'quarter', 0.23]] },
  catio3: { name: 'Perovskite', atoms: [['Ti', 'corner', 0.16], ['O', 'edge', 0.3], ['Ca', 'body', 0.34]] },
  mgcni3: { name: 'Sealed cell', atoms: [['Mg', 'corner', 0.36], ['Ni', 'face', 0.3], ['C', 'body', 0.16]] }
});

/** How many of each element belong to one cell. */
export function contentsOf(id) {
  const n = {};
  for (const [el, site] of CELLS[id].atoms) n[el] = (n[el] || 0) + SITES[site].reduce((s, p) => s + shareAt(p), 0);
  return n;
}

/** How many of `b` touch each `a`: the neighbours at the shortest distance, counted through the repeating lattice. */
export function neighbours(id, a, b) {
  const list = el => CELLS[id].atoms.filter(x => x[0] === el).flatMap(x => SITES[x[1]]);
  const from = list(a)[0]; const far = new Map();
  for (const p of list(b)) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) {
    const d = [p[0] + i - from[0], p[1] + j - from[1], p[2] + k - from[2]]; const r = Math.hypot(...d); if (r > 1e-6) far.set(d.map(v => v.toFixed(4)).join(), r);
  }
  const near = Math.min(...far.values()); return [...far.values()].filter(r => r < near + 1e-4).length;
}

const INK = { Po: '#9a8f9c', Fe: '#8d6a55', Cu: '#b8703a', Cl: '#78a142', Cs: '#9a7a9c', Na: '#c8bfa9', S: '#c9b04a', Zn: '#8fa3b4', Ca: '#d2cab6', F: '#8fb06f', Ti: '#7f95ad', O: '#b0563a', Mg: '#c3ccd2', Ni: '#8ba07f', C: '#4d4943', K: '#a88fae', Br: '#8a4a32' };
export const inkOf = el => INK[el] || colourOf(el);
const at = p => p.map(v => v - 0.5);

/**
 * The model of a cell. `view`:
 *   'whole'    every atom entire, standing out past the faces
 *   'cut'      only what lies inside the cell, cut flat at its faces
 *   'open'     small balls at the places, rods between touching neighbours: which ion is where
 */
export function cellModel(id, view = 'whole', { lit = null, colors = {} } = {}) {
  const balls = []; const rods = [];
  for (const [el, site, r] of CELLS[id].atoms) for (const p of SITES[site]) {
    balls.push({ p: at(p), r: view === 'open' ? Math.max(0.075, r * 0.36) : r, color: lit && !(Array.isArray(lit) ? lit : [lit]).includes(el) ? '#5d584f' : colors[el] || inkOf(el), cut: view === 'cut', el });
  }
  if (view === 'open') {
    let near = 9; for (const a of balls) for (const b of balls) if (a !== b && (a.el !== b.el || CELLS[id].atoms.every(x => x[0] === a.el))) near = Math.min(near, Math.hypot(...a.p.map((v, i) => v - b.p[i])));
    for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) { const d = Math.hypot(...balls[i].p.map((v, q) => v - balls[j].p[q])); if (Math.abs(d - near) < 1e-3 && (balls[i].el !== balls[j].el || CELLS[id].atoms.every(x => x[0] === balls[i].el))) rods.push({ a: balls[i].p, b: balls[j].p, r: 0.016, color: '#8f8a7e' }); }
  }
  return { balls: balls.map(({ el, ...b }) => b), rods, box: { min: [-0.5, -0.5, -0.5], max: [0.5, 0.5, 0.5] }, edgeR: 0.011, reach: view === 'cut' ? 0.9 : view === 'open' ? 1.0 : 0.87 + Math.max(...balls.map(b => b.r)) * 0.9 };
}

/** One corner atom and the `n` cells (1, 2, 4 or 8) built up round it. */
export function cornerModel(n) {
  const rods = []; const cells = [[0, 0, 0], [-1, 0, 0], [0, 0, -1], [-1, 0, -1], [0, -1, 0], [-1, -1, 0], [0, -1, -1], [-1, -1, -1]].slice(0, n);
  const seen = new Set();
  for (const c of cells) for (const a of [0, 1]) for (const b of [0, 1]) for (const d of [0, 1, 2]) {
    const p = [0, 0, 0]; p[(d + 1) % 3] = a; p[(d + 2) % 3] = b; const q = [...p]; q[d] = 1; const A = p.map((v, i) => v + c[i]); const B = q.map((v, i) => v + c[i]); const key = [A, B].join('|'); if (seen.has(key)) continue; seen.add(key);
    rods.push({ a: A, b: B, r: 0.02, color: '#aeb2b3' });
  }
  const low = v => [v[0], v[1] - 0.4, v[2]];
  return { balls: [{ p: low([0, 0, 0]), r: 0.46, color: '#b8703a' }], rods: rods.map(r => ({ ...r, a: low(r.a), b: low(r.b) })), box: null, reach: 1.5 };
}

/* ------------------------------------------------------------------ close-packed layers */

const R3 = Math.sqrt(3); const UP = Math.sqrt(2 / 3);
/** Where a layer's balls stand (touching, 1 apart): position A, B or C, `n` layers up from the first. */
export function layerAt(kind, n, half = 1) {
  const off = { A: [0, 0], B: [0.5, R3 / 6], C: [1, R3 / 3] }[kind]; const out = [];
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const x = i + j / 2 + off[0]; const z = j * R3 / 2 + off[1]; if (Math.hypot(x - 0.5, z - R3 / 6) < half + 0.16) out.push([x - 0.5, n * UP, z - R3 / 6]); }
  return out;
}
const LAYER_INK = { A: '#b8703a', B: '#8fa3b4', C: '#78a142' };
/** A stack of layers, bottom first, such as 'ABC'. */
export function stackModel(order) {
  const mid = ((order.length - 1) * UP) / 2; const balls = [];
  [...order].forEach((k, n) => { for (const p of layerAt(k, n, 1.02 - (n === order.length - 1 ? 0.12 : 0))) balls.push({ p: [p[0], p[1] - mid, p[2]], r: 0.499, color: LAYER_INK[k] }); });
  return { balls, rods: [], box: null, reach: 2.0 };
}
export { LAYER_INK };
