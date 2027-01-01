/**
 * kits/form-bands.js — the instruments of Lodestone's q9-bands.
 *
 *   ROW OF SODIUM (`fbrow`)     the levels of 2, 4, 8 and very many sodium atoms
 *   THREE SOLIDS (`fbthree`)    the top bands of three solids near absolute zero
 *   WARMED (`fbwarm`)           a copper bar and a silicon wafer, and how many electrons in each are free to move
 *   DOPANT (`fbdope`)           silicon's own lattice with one atom in it swapped
 *   PANEL (`fbpanel`)           a solar cell, its gap, and light
 *   THREE METALS (`fbmelt`)     cesium, tungsten and mercury, and how full their bands are
 *   UNKNOWN WAFER (`fbwafer`)   a wafer and the light it absorbs
 */

import { defineForm, TURN_CELLS, turnRow, yawAt, tx, lookOf } from './form-parts.js';
import { instrumentFixture, column } from './instrument.js';
import { INKS, dialAt, paintGraph, sample } from './graph-draw.js';
import { rowLevels, GAP, SD, OUTER, NM_GE } from '../../engine/structdata-bands.js';
import { tetra } from '../../engine/structdata-solids.js';
import { addTourText } from '../tour.js';

const CM = 100;
const FULL = '#c98a34'; const EMPTY = '#4a4f57';
/** One band as a block: its full part in amber, the rest empty. */
function band(ctx, F, x, y, w, h, full) {
  ctx.fillStyle = EMPTY; ctx.fillRect(F.x(x), F.y(y), F.len(w), F.len(h)); ctx.fillStyle = FULL; ctx.fillRect(F.x(x), F.y(y + h * (1 - full)), F.len(w), F.len(h * full)); ctx.strokeStyle = INKS.steel; ctx.lineWidth = 1; ctx.strokeRect(F.x(x), F.y(y), F.len(w), F.len(h));
}

/* ------------------------------------------------------------------ a row of sodium */

const HOW = ['2', '4', '8', 'Very many'];
export const fbrowFixture = (id, at, title = 'Sodium, atom by atom') => instrumentFixture('fbrow', id, at, { title, cells: { n: ['Atoms', HOW] } });
defineForm('fbrow', {
  rows: () => [{ dial: 'n', label: 'Atoms', lead: 11, labels: HOW, x0: 4, x1: 62, y: 3, h: 7 }],
  draw(ctx, F, f) {
    const k = dialAt(f, 'n'); const n = [2, 4, 8, 60][k - 1]; const y0 = 50; const h = 30;
    if (k < 4) rowLevels(n).forEach((e, i) => {
      const y = y0 - e * h; ctx.strokeStyle = INKS.text; ctx.lineWidth = Math.max(1.5, F.len(0.4)); ctx.beginPath(); ctx.moveTo(F.x(18), F.y(y)); ctx.lineTo(F.x(48), F.y(y)); ctx.stroke(); ctx.lineWidth = 1;
      if (i < n / 2) for (const dx of [-3, 3]) { ctx.fillStyle = INKS.amber; ctx.beginPath(); ctx.arc(F.x(33 + dx), F.y(y), Math.max(2.4, F.len(0.85)), 0, Math.PI * 2); ctx.fill(); }
    }); else { ctx.fillStyle = EMPTY; ctx.fillRect(F.x(18), F.y(y0 - h), F.len(30), F.len(h)); ctx.strokeStyle = INKS.steel; ctx.strokeRect(F.x(18), F.y(y0 - h), F.len(30), F.len(h)); }
    tx(ctx, F, k < 4 ? `${n} levels from ${n} 3s orbitals` : 'A band of levels', 33, 57, 2.3); tx(ctx, F, 'Energy goes up', 9, 35, 1.9, INKS.dust, 'center', 15);
    column(ctx, F, 91, 54, [['Each Na atom brings', 15, INKS.text, 2.4], ['1 orbital and 1 electron', 21, INKS.text, 2.4], ['A level holds 2 electrons', 33, INKS.text, 2.4], ['The crystal asked about:', 46, INKS.dust, 2.2], ['$1.0 \\times 10^{20}$ atoms', 54, INKS.amber, 2.9]]);
  }
});

/* ------------------------------------------------------------------ three solids */

export const fbthreeFixture = (id, at, title = 'Three solids') => instrumentFixture('fbthree', id, at, { title });
defineForm('fbthree', {
  draw(ctx, F) {
    [['A', null], ['B', GAP.C], ['C', GAP.Si]].forEach(([name, gap], i) => {
      const x = 22 + i * 38; tx(ctx, F, name, x, 5.5, 3.4, INKS.amber);
      if (gap == null) band(ctx, F, x - 11, 23, 22, 26, 0.5); else { const g = gap * 3.3; band(ctx, F, x - 11, 42, 22, 11, 1); band(ctx, F, x - 11, 42 - g - 9, 22, 9, 0); tx(ctx, F, `${gap} eV gap`, x, 42 - g / 2, 2.1); }
    });
    tx(ctx, F, 'Amber: full levels.  Gray: empty levels.  Near absolute zero.', 60, 59.6, 2.1, INKS.dust, 'center', 114);
  }
});

/* ------------------------------------------------------------------ warmed */

const HEATS = ['300 K', '400 K']; const FREE = { Cu: ['8.5 \\times 10^{22}', '8.5 \\times 10^{22}'], Si: ['1.0 \\times 10^{10}', '5 \\times 10^{12}'] };
const tile = (L, M, w, d) => { L.slab(M.white, w, 0.008, d, 0, 0.004, 0, 0.0015); };
/** A polished wafer lying flat: dark glass-bright silicon with its one cut edge. */
const waferMat = (std, color = '#3a3f49') => std({ color, roughness: 0.13, metalness: 0.75 });
export const fbwarmFixture = (id, at, title = 'Copper and silicon') => instrumentFixture('fbwarm', id, at, { title, cells: { t: ['Temperature', HEATS] } });
defineForm('fbwarm', {
  rows: () => [{ dial: 't', label: 'Temperature', lead: 19, labels: HEATS, x0: 30, x1: 90, y: 3, h: 7 }],
  rig: ({ L, M, piece, std }) => {
    const cu = std({ color: '#a8562c', roughness: 0.3, metalness: 1 }); const si = waferMat(std);
    piece(30, 0, 27, CM, () => { tile(L, M, 0.34, 0.16); L.slab(cu, 0.26, 0.022, 0.04, 0, 0.0195, 0, 0.0025); for (const s of [-1, 1]) { L.slab(M.nickel, 0.016, 0.03, 0.05, s * 0.105, 0.0235, 0, 0.002); L.screw(M.brass, 0.005, s * 0.105, 0.039, 0); } });
    piece(90, 0, 27, CM, () => { tile(L, M, 0.34, 0.16); L.lathe(si, L.soft([[0, 0], [0.068, 0], [0.068, 0.0014], [0, 0.0014]], 0.0004), 0, 0.0084, 0, { n: 72 }); for (const s of [-1, 1]) { L.slab(M.nickel, 0.012, 0.012, 0.012, s * 0.046, 0.0158, 0, 0.0015); L.screw(M.brass, 0.004, s * 0.046, 0.0222, 0); } });
    return { sync() {} };
  },
  draw(ctx, F, f, b) {
    if (!b.bodies) { ctx.fillStyle = '#cfcbc2'; for (const x of [13, 73]) ctx.fillRect(F.x(x), F.y(19), F.len(34), F.len(16)); ctx.fillStyle = '#b8703a'; ctx.fillRect(F.x(17), F.y(25), F.len(26), F.len(4)); ctx.fillStyle = '#3a3f49'; ctx.beginPath(); ctx.arc(F.x(90), F.y(27), F.len(6.8), 0, Math.PI * 2); ctx.fill(); }
    const t = dialAt(f, 't') - 1; for (const [x, name, k] of [[30, 'Copper', 'Cu'], [90, 'Silicon', 'Si']]) { tx(ctx, F, name, x, 40, 2.7, INKS.amber); tx(ctx, F, `Free electrons: $${FREE[k][t]}\\,\\frac{1}{\\text{cm}^3}$`, x, 47.5, 2.3); }
    tx(ctx, F, 'In both, warmer atoms vibrate more and get in the way of moving electrons', 60, 59, 2.1, INKS.dust, 'center', 112);
  }
});

/* ------------------------------------------------------------------ a dopant */

const SWAP = ['Si', 'B', 'P', 'Ge'];
/** Seventeen atoms of the diamond lattice round one site. */
const lattice = mid => {
  const pts = [[0, 0, 0]]; const rods = []; const link = (a, b) => rods.push({ a, b, r: 0.055, color: '#9ba0a2' });
  for (const d of tetra) { const p = d.slice(); pts.push(p); link([0, 0, 0], p); for (const e of tetra) { const dot = d[0] * e[0] + d[1] * e[1] + d[2] * e[2]; if (dot < 0.9) { const q = p.map((v, i) => v - e[i]); pts.push(q); link(p, q); } } }
  const si = { r: 0.25, color: '#7c8794' }; const look = mid === 'Si' ? si : mid === 'Ge' ? { r: 0.28, color: '#a88a66' } : mid === 'B' ? { r: 0.2, color: lookOf('B').color } : { r: 0.24, color: lookOf('P').color };
  return { balls: pts.map((p, i) => ({ p, ...(i ? si : look) })), rods, lobes: [], box: null, reach: 1.95 };
};
export const fbdopeFixture = (id, at, title = 'One atom in silicon') => instrumentFixture('fbdope', id, at, { title, cells: { mid: ['Middle atom', SWAP], ...TURN_CELLS } });
defineForm('fbdope', {
  rows: () => [{ dial: 'mid', label: 'Middle atom', lead: 19, labels: SWAP, x0: 4, x1: 62, y: 3, h: 7 }, turnRow(8, 50, 57.4, 9)],
  models: f => [{ key: 'lattice', x: 9, y: 15, w: 38, h: 40, grow: 0.95, model: lattice(SWAP[dialAt(f, 'mid') - 1]), yaw: yawAt(f) }],
  draw(ctx, F, f) {
    const el = SWAP[dialAt(f, 'mid') - 1]; column(ctx, F, 91, 54, [['Outer electrons of the middle atom', 14, INKS.dust, 2.1], [`${el}: ${OUTER[el]}`, 22, INKS.amber, 3.4], ['It makes 4 bonds,', 34, INKS.text, 2.5], ['with 2 electrons in each', 40, INKS.text, 2.5], ['Each neighbor gives 1 to its bond', 51, INKS.text, 2.2]]);
  }
});

/* ------------------------------------------------------------------ a solar cell */

/** A solar cell on a tilted stand: blue-black silicon under glass, printed silver fingers and two ribbons, in an anodized frame. */
const panelRig = ({ L, M, piece, std }) => {
  const cell = std({ color: '#0d1626', roughness: 0.22, metalness: 0.35 }); const silver = std({ color: '#a9aeb2', roughness: 0.4, metalness: 0.9 }); const frame = std({ color: '#7d8286', roughness: 0.42, metalness: 0.9 });
  piece(28, 0, 34, CM, () => {
    for (const s of [-1, 1]) { L.rod(frame, [s * 0.11, 0.004, 0.07], [s * 0.11, 0.004, -0.07], 0.004, 10); L.rod(frame, [s * 0.11, 0.004, -0.066], [s * 0.11, 0.098, -0.05], 0.004, 10); }
    L.at(0, 0.058, 0, { rot: [0.62, 0, 0] }, () => {
      L.slab(frame, 0.27, 0.012, 0.19, 0, 0, 0, 0.0015); L.slab(cell, 0.252, 0.002, 0.172, 0, 0.0066, 0, 0.0004); for (let i = 0; i < 21; i++) L.slab(silver, 0.25, 0.0005, 0.0006, 0, 0.0079, -0.08 + i * 0.008, 0.0001); for (const x of [-0.06, 0.06]) L.slab(silver, 0.0036, 0.0008, 0.17, x, 0.0081, 0, 0.0002);
      for (const x of [-0.126, 0.126]) L.slab(frame, 0.006, 0.005, 0.19, x, 0.0085, 0, 0.0008); for (const z of [-0.088, 0.088]) L.slab(frame, 0.246, 0.005, 0.006, 0, 0.0085, z, 0.0008);
    });
    for (const [s, m] of [[-1, M.rubber], [1, M.copper || M.brass]]) L.bent(m, [[s * 0.06, 0.1, -0.07], [s * 0.075, 0.05, -0.095], [s * 0.1, 0.004, -0.1], [s * 0.18, 0.003, -0.07]], 0.0018, 8, 30);
  });
  return { sync() {} };
};
export const fbpanelFixture = (id, at, title = 'Silicon solar cell') => instrumentFixture('fbpanel', id, at, { title });
defineForm('fbpanel', {
  rig: panelRig,
  draw(ctx, F, f, b) {
    if (!b.bodies) { ctx.fillStyle = '#16233a'; ctx.fillRect(F.x(13), F.y(17), F.len(30), F.len(24)); ctx.strokeStyle = '#a9aeb2'; ctx.lineWidth = 1; for (let i = 1; i < 12; i++) { ctx.beginPath(); ctx.moveTo(F.x(13), F.y(17 + i * 2)); ctx.lineTo(F.x(43), F.y(17 + i * 2)); ctx.stroke(); } ctx.lineWidth = Math.max(2, F.len(0.5)); for (const x of [21, 35]) { ctx.beginPath(); ctx.moveTo(F.x(x), F.y(17)); ctx.lineTo(F.x(x), F.y(41)); ctx.stroke(); } ctx.strokeStyle = '#7d8286'; ctx.strokeRect(F.x(13), F.y(17), F.len(30), F.len(24)); ctx.lineWidth = 1; }
    tx(ctx, F, 'Silicon solar cell', 28, 52, 2.5);
    column(ctx, F, 88, 58, [['Gap of silicon: 1.12 eV', 9, INKS.amber, 2.9], ['$E = \\frac{hc}{\\lambda}$', 22, INKS.text, 3.2], ['$1\\text{ eV} = 1.602 \\times 10^{-19}\\text{ J}$', 35, INKS.text, 2.5], ['$h = 6.626 \\times 10^{-34}\\text{ J}\\cdot\\text{s}$', 44, INKS.text, 2.5], ['$c = 3.00 \\times 10^{8}\\,\\frac{\\text{m}}{\\text{s}}$', 54, INKS.text, 2.5]]);
  }
});

/* ------------------------------------------------------------------ three metals */

const NAMES = { Cs: 'Cesium', W: 'Tungsten', Hg: 'Mercury' };
export const fbmeltFixture = (id, at, title = 'Three metals') => instrumentFixture('fbmelt', id, at, { title });
defineForm('fbmelt', {
  /** Cesium sealed in a glass ampoule, a ground tungsten rod, a pool of mercury in a watch glass. */
  rig: ({ L, M, piece, std }) => {
    const gold = std({ color: '#a8894a', roughness: 0.28, metalness: 1 }); const gray = std({ color: '#5d6165', roughness: 0.38, metalness: 1 }); const pool = std({ color: '#a4a9ad', roughness: 0.05, metalness: 1 });
    piece(23, 0, 48, CM, () => { L.at(-0.075, 0.0165, 0, { rot: [0, 0, -Math.PI / 2] }, () => { L.lathe(M.glass, L.soft([[0, 0], [0.015, 0.001], [0.016, 0.006], [0.016, 0.106], [0.012, 0.118], [0.0045, 0.126], [0.003, 0.148], [0, 0.152]], 0.002), 0, 0, 0, { n: 30 }); L.lathe(gold, L.soft([[0, 0.003], [0.0138, 0.004], [0.0138, 0.07], [0, 0.072]], 0.002), 0, 0, 0, { n: 28 }); }); });
    piece(60, 0, 48, CM, () => { L.at(-0.08, 0.0085, 0, { rot: [0, 0, -Math.PI / 2] }, () => L.lathe(gray, L.soft([[0, 0], [0.0085, 0], [0.0085, 0.16], [0, 0.16]], 0.0008), 0, 0, 0, { n: 32 })); });
    piece(97, 0, 48, CM, () => { L.lathe(M.glass, L.soft([[0, 0.001], [0.03, 0.003], [0.056, 0.013], [0.058, 0.013], [0.031, 0.0015], [0, 0]], 0.001), 0, 0, 0, { n: 40 }); L.lathe(pool, L.soft([[0, 0.0032], [0.031, 0.0045], [0.034, 0.0066], [0.031, 0.0084], [0, 0.0088]], 0.002), 0, 0, 0, { n: 40 }); });
    return { sync() {} };
  },
  draw(ctx, F, f, b) {
    if (!b.bodies) { ctx.fillStyle = '#c9a45a'; ctx.fillRect(F.x(16), F.y(46), F.len(8), F.len(3.4)); ctx.strokeStyle = INKS.steel; ctx.strokeRect(F.x(15), F.y(45.4), F.len(15), F.len(4.6)); ctx.fillStyle = '#8c9196'; ctx.fillRect(F.x(52), F.y(47), F.len(16), F.len(1.9)); ctx.fillStyle = '#c9ced2'; ctx.beginPath(); ctx.ellipse(F.x(97), F.y(48), F.len(4.6), F.len(1.5), 0, 0, Math.PI * 2); ctx.fill(); }
    SD.forEach(([el, n], i) => {
      const x = 23 + i * 37; tx(ctx, F, NAMES[el], x, 5, 2.7, INKS.amber); band(ctx, F, x - 9, 10, 18, 24, n / 12); ctx.strokeStyle = INKS.text; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(F.x(x - 10.5), F.y(22)); ctx.lineTo(F.x(x + 10.5), F.y(22)); ctx.stroke(); ctx.setLineDash([]); tx(ctx, F, `${n} of 12 electrons`, x, 38.6, 2.2);
    });
    tx(ctx, F, 'Below the dashed line: bonding levels.  Above it: antibonding levels.', 60, 58.6, 2.1, INKS.dust, 'center', 112);
  }
});

/* ------------------------------------------------------------------ the unknown wafer */

export const fbwaferFixture = (id, at, title = 'Unknown wafer') => instrumentFixture('fbwafer', id, at, { title });
defineForm('fbwafer', {
  rig: ({ L, M, piece, std }) => {
    const face = waferMat(std, '#4a4b50');
    piece(20, 0, 33, CM, () => { L.slab(M.black, 0.16, 0.007, 0.16, 0, 0.0035, 0, 0.002); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; L.lathe(M.nickel, L.soft([[0, 0], [0.004, 0], [0.004, 0.006], [0, 0.007]], 0.0008), Math.sin(a) * 0.056, 0.007, Math.cos(a) * 0.056, { n: 14 }); } L.lathe(face, L.soft([[0, 0], [0.066, 0], [0.066, 0.0014], [0, 0.0014]], 0.0004), 0, 0.0142, 0, { n: 80 }); });
    return { sync() {} };
  },
  draw(ctx, F, f, b) {
    if (!b.bodies) { ctx.fillStyle = '#2a2c30'; ctx.fillRect(F.x(12), F.y(25), F.len(16), F.len(16)); ctx.fillStyle = '#6a6d74'; ctx.beginPath(); ctx.arc(F.x(20), F.y(33), F.len(6.6), 0, Math.PI * 2); ctx.fill(); }
    tx(ctx, F, 'Unknown wafer', 20, 48, 2.4);
    paintGraph(ctx, F, { x: 46, y: 9, w: 68, h: 27, xr: [800, 2400], yr: [0, 1.1], xTicks: [800, 1200, 1600, 2000, 2400], yTicks: [], xLabel: 'Wavelength, nm', yLabel: 'Light absorbed', curves: [{ pts: sample(v => 1 / (1 + Math.exp((v - (NM_GE - 90)) / 24)), 800, 2400, 120), color: INKS.amber, lw: 0.5 }], vlines: [{ x: 1850, label: '1850' }] });
    [['$\\ce{Si}$', GAP.Si], ['$\\ce{GaAs}$', GAP.GaAs], ['$\\ce{Ge}$', GAP.Ge]].forEach(([n, g], i) => tx(ctx, F, `${n}: ${g} eV`, 55 + i * 25, 49.5, 2.4)); tx(ctx, F, '$h = 6.626 \\times 10^{-34}\\text{ J}\\cdot\\text{s}$,  $1\\text{ eV} = 1.602 \\times 10^{-19}\\text{ J}$', 79, 57.6, 2);
  }
});

const T = (title, text) => ({ title, text, dials: false });
addTourText({
  'form:fbrow': T('Sodium, atom by atom', 'Tap a number of atoms to see the levels their 3s orbitals make.'),
  'form:fbthree': T('Three solids', 'The top bands of three solids. Higher on the plate is higher in energy.'),
  'form:fbwarm': T('Copper and silicon', 'Tap a temperature and compare how many electrons are free in each.'),
  'form:fbdope': T('One atom in silicon', 'Tap an element to put it in the middle of the lattice.'),
  'form:fbpanel': T('Silicon solar cell', 'The cell, its gap, and what you need to turn energy into wavelength.'),
  'form:fbmelt': T('Three metals', 'Three metals, and how much of each one\'s band is full.'),
  'form:fbwafer': T('Unknown wafer', 'The wafer, the light it absorbs, and the gaps of three semiconductors.')
});
