/**
 * kits/cell-agents.js — the instruments of Brinewire's q7-agents (Redox in Depth), on the cell kit.
 *
 *   COUNTING (`oxcount`)   a drawn molecule with each bond's electrons beside the atom that counts them
 *   SULFUR (`oxmean`)      two ions with more than one sulfur, and the average of their oxidation numbers
 *   TWO HALVES (`oxbase`)  a half-reaction each way in base, each taken a number of times, and what is left over
 *   BOTH WAYS (`oxboth`)   chlorine let into base: where each atom's oxidation number goes
 *   PERMANGANATE (`oxmedium`) one ion, three solutions, three colors
 *   THREE CUPS (`oxready`)   permanganate in acid, in neutral water and in strong base, before anything reduces it
 *   BURETTE (`oxburet`)      permanganate run into a flask until the pink stays: against oxalate, iron from an ore, or iron left over
 *
 * Every figure is `engine/celldata-agents.js`'s. At 3D On the burette, its stand and the flask are the laboratories' own (`rig3d.js`).
 */

import { registerFixture } from './cell-registry.js';
import { INKS, dialAt } from './graph-draw.js';
import { say } from './matter-draw.js';
import { panelFixture, panelHandler } from './panel-draw.js';
import { rigOf } from './rig3d.js';
import { CARBONS, oxOf, SULFURS, averageS, balanceAt, MEDIA, OXALATE, ORE, BACK } from '../../engine/celldata-agents.js';

const RED = '#c8553d'; const GRAY = '#6b6f73'; const PALE = '#e8e8e0'; const YELLOW = '#c9a93a'; const GREEN = '#8a9a5a';
const plus = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}`;
const ball = (ctx, F, x, y, r, ink, name, dark = true) => { ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(F.x(x), F.y(y), F.len(r), 0, Math.PI * 2); ctx.fill(); if (name) say(ctx, name, F.x(x), F.y(y), F.size(r * 0.95, 5.2), { align: 'center', color: dark ? '#14110c' : '#f2efe6', weight: 700 }); };
const bond = (ctx, F, x0, y0, x1, y1, n = 1) => { const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2; ctx.strokeStyle = '#a9b4b8'; ctx.lineWidth = Math.max(1.6, F.len(0.4)); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 1.5; ctx.beginPath(); ctx.moveTo(F.x(x0 + Math.cos(a) * o), F.y(y0 + Math.sin(a) * o)); ctx.lineTo(F.x(x1 + Math.cos(a) * o), F.y(y1 + Math.sin(a) * o)); ctx.stroke(); } ctx.lineWidth = 1; };
const electron = (ctx, F, x, y, mine) => { ctx.fillStyle = mine ? INKS.amber : '#7fa3bf'; ctx.beginPath(); ctx.arc(F.x(x), F.y(y), Math.max(2, F.len(0.62)), 0, Math.PI * 2); ctx.fill(); };

/* ------------------------------------------------------------------ oxcount */

export const oxCountFixture = (id, at, { title = 'Electrons counted to one carbon' } = {}) =>
  panelFixture('oxcount', id, at, { title, cells: [{ dial: 'mol', name: 'Molecule', labels: CARBONS.map(c => c.name), x0: 3, x1: 78, y: 2, h: 6.6 }] });
/** The atoms round the carbon on the right: [x, y, r, ink, name, bonds, electrons counted to the carbon]. */
const ROUND = {
  ethanol: [[13, 33, 3.6, GRAY, 'C', 1, 1], [32, 19, 2.6, PALE, 'H', 1, 2], [32, 47, 2.6, PALE, 'H', 1, 2], [51, 33, 3.6, RED, 'O', 1, 0]],
  ethanal: [[13, 33, 3.6, GRAY, 'C', 1, 1], [44, 46, 2.6, PALE, 'H', 1, 2], [46, 21, 3.6, RED, 'O', 2, 0]],
  acid: [[13, 33, 3.6, GRAY, 'C', 1, 1], [46, 21, 3.6, RED, 'O', 2, 0], [46, 45, 3.6, RED, 'O', 1, 0]]
};
function drawCarbon(ctx, F, f) {
  const c = CARBONS[dialAt(f, 'mol') - 1]; const cx = 32; const cy = 33; const known = c.id !== 'acid';
  for (const [x, y, r, ink, name, n, mine] of ROUND[c.id]) {
    bond(ctx, F, cx, cy, x, y, n); const a = Math.atan2(y - cy, x - cx); const d = Math.hypot(x - cx, y - cy);
    if (known) {
      // Each bond's two electrons, amber by the carbon that counts them, blue by the atom that does.
      for (let k = 0; k < n * 2; k++) { const side = k < mine; const at = side ? 5.4 : d - r - 1.7; const off = n === 1 ? (mine === 1 ? 0 : (k % 2 ? 1 : -1) * 1.15) : ((k % 4) - 1.5) * 1.15; electron(ctx, F, cx + Math.cos(a) * at - Math.sin(a) * off, cy + Math.sin(a) * at + Math.cos(a) * off, side); }
    }
    ball(ctx, F, x, y, r, ink, name, ink !== GRAY);
  }
  const O = c.id === 'ethanol' ? [58.5, 33, 51, 33] : c.id === 'acid' ? [54, 49, 46, 45] : null;
  if (O) { bond(ctx, F, O[2] + 3, O[3] + (O[1] - O[3]) * 0.4, O[0], O[1]); ball(ctx, F, O[0], O[1], 2.6, PALE, 'H'); }
  for (const [x, y] of [[6, 27], [6, 39], [13, 23]]) { bond(ctx, F, 13, 33, x, y); ball(ctx, F, x, y, 2.4, PALE, 'H'); }
  ball(ctx, F, 13, 33, 3.6, GRAY, 'C', false); ctx.strokeStyle = INKS.amber; ctx.lineWidth = Math.max(1.6, F.len(0.4)); ball(ctx, F, cx, cy, 3.8, GRAY, 'C', false); ctx.beginPath(); ctx.arc(F.x(cx), F.y(cy), F.len(4.3), 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1;
  say(ctx, 'Attraction for electrons: O > C > H', F.x(30), F.y(58.5), F.size(2.2, 5.2), { align: 'center', color: INKS.dust, weight: 700 });
}
registerFixture('oxcount', panelHandler(f => {
  const c = CARBONS[dialAt(f, 'mol') - 1]; const known = c.id !== 'acid';
  return { rows: { x: 68, y: 21, w: 48, step: 11, size: 2.5, split: 0.72, list: [['A free carbon atom has', '4', INKS.text], ['Electrons counted to it', known ? String(c.own) : '?'], ['Oxidation number', known ? plus(oxOf(c)) : '?']] } };
}, { draw: drawCarbon, live: false }));

/* ------------------------------------------------------------------ oxmean */

export const oxMeanFixture = (id, at, { title = 'More than one sulfur' } = {}) =>
  panelFixture('oxmean', id, at, { title, cells: [{ dial: 'ion', name: 'Ion', labels: ['$\\ce{S2O3^{2-}}$', '$\\ce{S4O6^{2-}}$'], plain: ['S2O3 2-', 'S4O6 2-'], x0: 3, x1: 48, y: 2, h: 7 }] });
function drawSulfur(ctx, F, f) {
  const two = dialAt(f, 'ion') === 1; const S = two ? [[25, 34], [38, 34]] : [[13.5, 34], [25.5, 34], [37.5, 34], [49.5, 34]]; const ends = two ? [[0, -1]] : [[0, -1], [3, 1]];
  S.slice(1).forEach((p, i) => bond(ctx, F, S[i][0], S[i][1], p[0], p[1], 1));
  for (const [i, d] of ends) for (const [dx, dy] of [[d * 7.4, 0], [d * 1.2, -9], [d * 1.2, 9]]) { bond(ctx, F, S[i][0], S[i][1], S[i][0] + dx, S[i][1] + dy); ball(ctx, F, S[i][0] + dx, S[i][1] + dy, 3, RED, 'O'); }
  S.forEach(([x, y]) => ball(ctx, F, x, y, 3.9, YELLOW, 'S'));
}
registerFixture('oxmean', panelHandler(f => {
  const i = dialAt(f, 'ion') - 1; const s = SULFURS[i];
  return { rows: { x: 67, y: 20, w: 49, step: 10, size: 2.6, split: 0.72, list: [['Oxygen atoms, −2 each', String(s.O), INKS.text], ['Sulfur atoms', String(s.S), INKS.text], ['Charge on the ion', '2−', INKS.text], ['Average for sulfur', i ? '?' : plus(averageS(s))]] } };
}, { draw: drawSulfur, live: false }));

/* ------------------------------------------------------------------ oxbase */

export const oxBaseFixture = (id, at, { title = 'Two halves in base' } = {}) =>
  panelFixture('oxbase', id, at, { title, cells: [
    { dial: 'a', name: 'Times the first half', labels: ['1', '2', '3', '4'], x0: 88, x1: 116, y: 12, h: 6.6 }, { dial: 'b', name: 'Times the second half', labels: ['1', '2', '3', '4'], x0: 88, x1: 116, y: 26, h: 6.6 }] });
registerFixture('oxbase', panelHandler(f => {
  const a = dialAt(f, 'a'); const b = dialAt(f, 'b'); const r = balanceAt(a, b); const even = r.taken === r.given; const ink = even ? INKS.amber : INKS.dust;
  return {
    lines: [
      ['Take it this many times', 102, 8, 2, INKS.dust, { maxW: 34 }],
      ['$\\ce{MnO4- + 2H2O + 3e- -> MnO2 + 4OH-}$', 4, 15.3, 2.75, INKS.text, { align: 'left', maxW: 82 }], ['$\\ce{CN- + 2OH- -> OCN- + H2O + 2e-}$', 4, 29.3, 2.75, INKS.text, { align: 'left', maxW: 82 }],
      ['Electrons taken', 20, 41, 2.2, INKS.dust], [String(r.taken), 20, 48, 4, ink], ['Electrons given', 48, 41, 2.2, INKS.dust], [String(r.given), 48, 48, 4, ink],
      ['$\\ce{MnO4-}$ used', 78, 41, 2.3, INKS.dust], [String(a), 78, 48, 4], ['$\\ce{CN-}$ used', 103, 41, 2.3, INKS.dust], [String(b), 103, 48, 4],
      [even ? 'The electrons match.' : 'The electrons do not match yet.', 60, 57.5, 2.4, even ? INKS.text : INKS.dust]
    ]
  };
}, { live: false }));

/* ------------------------------------------------------------------ oxboth */

export const oxBothFixture = (id, at, { title = 'Chlorine in cold base' } = {}) =>
  panelFixture('oxboth', id, at, { clear: 42, title, cells: [{ dial: 'go', name: 'Reaction', labels: ['Before', 'After'], x0: 3, x1: 44, y: 2, h: 6.6 }] });
registerFixture('oxboth', panelHandler(f => {
  const done = dialAt(f, 'go') === 2;
  const oh = n => ({ f: 'OH-', phase: 'aq', n, color: RED, r: 1.2 });
  return {
    glass: [{ key: 'cup', win: { x: 5, y: 15, w: 36, h: 36 }, shape: 'beaker', h: 24, level: 0.8, tint: done ? '#b9c4b0' : '#c3cf8e', contents: done ? [{ f: 'Cl-', phase: 'aq', n: 5, color: GREEN, r: 1.6 }, { f: 'ClO-', phase: 'aq', n: 5, color: '#d9d27a', r: 1.8 }, oh(2)] : [{ f: 'Cl2', phase: 'aq', n: 5, color: '#c3cf6e', r: 1.9 }, oh(12)] }],
    key: { list: done ? [{ color: GREEN, f: 'Cl-', label: '$\\ce{Cl-}$' }, { color: '#d9d27a', f: 'ClO-', label: '$\\ce{ClO-}$' }, { color: RED, f: 'OH-', label: '$\\ce{OH-}$' }] : [{ color: '#c3cf6e', f: 'Cl2', label: '$\\ce{Cl2}$' }, { color: RED, f: 'OH-', label: '$\\ce{OH-}$' }], x: 3, y: 55.4, w: 40 },
    lines: [['Oxidation number of chlorine', 83, 13, 2.3, INKS.dust], ['$\\ce{Cl2 + 2OH- -> Cl- + ClO- + H2O}$', 83, 58, 2.4, INKS.text, { maxW: 66 }]]
  };
}, {
  draw(ctx, F, f) {
    const done = dialAt(f, 'go') === 2; const Y = v => 33 - v * 11;
    for (const v of [1, 0, -1]) { ctx.strokeStyle = INKS.axis; ctx.beginPath(); ctx.moveTo(F.x(62), F.y(Y(v))); ctx.lineTo(F.x(112), F.y(Y(v))); ctx.stroke(); say(ctx, plus(v), F.x(58), F.y(Y(v)), F.size(2.6, 5.6), { align: 'right', color: INKS.text, weight: 700 }); }
    const arrow = (x, y0, y1) => { const d = Math.sign(y1 - y0); ctx.strokeStyle = INKS.amber; ctx.lineWidth = Math.max(1.6, F.len(0.34)); ctx.beginPath(); ctx.moveTo(F.x(x), F.y(y0)); ctx.lineTo(F.x(x), F.y(y1)); ctx.moveTo(F.x(x - 1), F.y(y1 - d * 1.6)); ctx.lineTo(F.x(x), F.y(y1)); ctx.lineTo(F.x(x + 1), F.y(y1 - d * 1.6)); ctx.stroke(); ctx.lineWidth = 1; };
    if (done) { arrow(76, Y(0) - 0.6, Y(1) + 3.4); arrow(98, Y(0) + 0.6, Y(-1) - 3.4); ball(ctx, F, 76, Y(1), 2.8, '#d9d27a', 'Cl'); ball(ctx, F, 98, Y(-1), 2.8, GREEN, 'Cl'); } else { ball(ctx, F, 76, Y(0), 2.8, '#c3cf6e', 'Cl'); ball(ctx, F, 98, Y(0), 2.8, '#c3cf6e', 'Cl'); }
  }
}));

/* ------------------------------------------------------------------ oxmedium */

export const oxMediumFixture = (id, at, { title = 'One ion, three solutions' } = {}) =>
  panelFixture('oxmedium', id, at, { clear: 42, title, cells: [{ dial: 'm', name: 'Solution', labels: MEDIA.map(m => m.name), x0: 3, x1: 78, y: 2, h: 6.6 }] });
registerFixture('oxmedium', panelHandler(f => {
  const m = MEDIA[dialAt(f, 'm') - 1]; const solid = m.id === 'neutral';
  return {
    glass: [{ key: 'cup', win: { x: 5, y: 15, w: 36, h: 36 }, shape: 'beaker', h: 24, level: 0.8, tint: m.tint, alpha: 0.55, sig: m.id, contents: [{ f: m.sp, phase: solid ? 's' : 'aq', n: solid ? 22 : 7, color: solid ? '#4a3524' : m.id === 'acid' ? '#e3c9cf' : '#3f7a4e', r: 1.6 }] }],
    key: { list: [{ color: solid ? '#4a3524' : m.id === 'acid' ? '#e3c9cf' : '#3f7a4e', f: m.sp, label: `$\\ce{${m.f}}$` }], x: 16, y: 55.4, w: 14 },
    rows: { x: 50, y: 21, w: 66, step: 10.5, size: 2.7, split: 0.56, list: [['Starts as', '$\\ce{MnO4-}$, purple', INKS.text], ['Ends as', `$\\ce{${m.f}}$`], ['Looks', m.look, INKS.text], ['Electrons gained', m.id === 'acid' ? '5' : '?']] }
  };
}));

/* ------------------------------------------------------------------ oxready */

const CUPS = [['In acid', 2, 6, 0], ['In neutral water', 42, 1, 1], ['In strong base', 82, 0, 6]];
/** The three solutions before the reduction: the same purple, and how much acid each one has. */
export const oxReadyFixture = (id, at, { title = 'One permanganate ion, three solutions' } = {}) => panelFixture('oxready', id, at, { title });
registerFixture('oxready', panelHandler(() => ({
  glass: CUPS.map(([, x, h, oh], i) => ({ key: `cup${i}`, win: { x: x + 1, y: 8, w: 34, h: 36 }, shape: 'beaker', h: 15, level: 0.8, tint: '#6b2a70', alpha: 0.5, contents: [{ f: 'MnO4-', phase: 'aq', n: 4, color: '#c07ac4', r: 1.7 }, { f: 'H+', phase: 'aq', n: h, color: PALE, r: 1 }, { f: 'OH-', phase: 'aq', n: oh, color: RED, r: 1.2 }] })),
  key: { list: [{ color: '#c07ac4', f: 'MnO4-', label: '$\\ce{MnO4-}$' }, { color: PALE, f: 'H+', label: '$\\ce{H+}$' }, { color: RED, f: 'OH-', label: '$\\ce{OH-}$' }], x: 30, y: 58, w: 60 },
  lines: CUPS.map(([name, x]) => [name, x + 18, 50, 2.6])
})));

/* ------------------------------------------------------------------ oxburet */

const RUNS = {
  oxalate: { full: OXALATE.mL, title: 'Permanganate against oxalate', eq: '$\\ce{2MnO4- + 5C2O4^{2-} + 16H+ -> 2Mn^{2+} + 10CO2 + 8H2O}$', rows: [['$\\ce{Na2C2O4}$ in the flask', `${OXALATE.g.toFixed(4)} g`], ['Molar mass of $\\ce{Na2C2O4}$', `$${OXALATE.M.toFixed(1)}\\,\\frac{\\text{g}}{\\text{mol}}$`]], bulk: [{ f: 'C2O4^2-', phase: 'aq', color: '#c8bfae', r: 1.7 }, 10], made: null, base: '#c3d0d4' },
  ore: { full: ORE.mL, title: 'Iron from an ore', eq: '$\\ce{MnO4- + 5Fe^{2+} + 8H+ -> Mn^{2+} + 5Fe^{3+} + 4H2O}$', rows: [['Ore dissolved', `${ORE.g.toFixed(3)} g`], ['$\\ce{MnO4-}$ in the burette', `$${ORE.c.toFixed(4)}\\,\\frac{\\text{mol}}{\\text{L}}$`]], bulk: [{ f: 'Fe2+', phase: 'aq', color: '#8fae8a', r: 1.5 }, 10], made: { f: 'Fe3+', phase: 'aq', color: '#c98d3a', r: 1.5 }, base: '#b9ccb4' },
  back: { full: BACK.mL, title: 'The iron left over', eq: '$\\ce{MnO2 + 2Fe^{2+} + 4H+ -> Mn^{2+} + 2Fe^{3+} + 2H2O}$', rows: [['Black ore', `${BACK.g.toFixed(3)} g`], ['$\\ce{Fe^{2+}}$ poured on it', `${BACK.feL.toFixed(2)} mL, $${BACK.feC.toFixed(3)}\\,\\frac{\\text{mol}}{\\text{L}}$`], ['$\\ce{MnO4-}$ in the burette', `$${BACK.c.toFixed(4)}\\,\\frac{\\text{mol}}{\\text{L}}$`]], bulk: [{ f: 'Fe2+', phase: 'aq', color: '#8fae8a', r: 1.5 }, 5], made: { f: 'Fe3+', phase: 'aq', color: '#c98d3a', r: 1.5 }, base: '#c9bf9a' }
};
const stops = r => [0, r.full / 2, r.full - 0.5, r.full];
export const oxBuretFixture = (id, at, { run = 'oxalate', title = RUNS[run].title } = {}) =>
  panelFixture('oxburet', id, at, { title, run, cells: [{ dial: 'mL', name: 'Run in', label: 'mL', lead: 9, labels: stops(RUNS[run]).map(v => v.toFixed(2)), x0: 36, x1: 116, y: 2, h: 6.6 }] });
export const buretNow = f => { const r = RUNS[f.props.run]; const k = dialAt(f, 'mL') - 1; return { r, k, mL: stops(r)[k], done: k === 3, left: 1 - stops(r)[k] / r.full }; };
const PURPLE = '#5b1f5e'; const PINK = '#d9a3bd';
const BX = 17; const FLASK = { x: 6, y: 37, w: 22, h: 20 };
function drawBuret(ctx, F, f, b) {
  if (b.bodies) return;
  const q = buretNow(f); const box = (x, y, w, h, ink) => { ctx.fillStyle = ink; ctx.fillRect(F.x(x), F.y(y), F.len(w), F.len(h)); };
  box(3, 4, 1.2, 55, '#4a4c4d'); box(1.6, 58, 27, 1.8, '#3a3c3d'); box(4, 14, 11, 1.2, '#8d9294');
  const top = 6; const tall = 25; const lvl = (q.mL / 50) * tall; box(BX - 2, top, 4, tall, 'rgba(160,185,195,0.16)'); box(BX - 1.7, top + lvl, 3.4, tall - lvl, PURPLE); ctx.strokeStyle = '#a9b4b8'; ctx.strokeRect(F.x(BX - 2), F.y(top), F.len(4), F.len(tall));
  for (let m = 0; m <= 50; m += 10) { box(BX - 3.2, top + (m / 50) * tall, 1.2, 0.16, INKS.dust); say(ctx, String(m), F.x(BX - 3.8), F.y(top + (m / 50) * tall), F.size(1.5, 5), { align: 'right', color: INKS.dust }); }
  box(BX - 0.5, top + tall, 1, 5, '#a9b4b8'); box(BX - 1.8, top + tall + 1.6, 3.6, 1, '#d8d4c8');
  const P = [[BX - 2, FLASK.y], [BX + 2, FLASK.y], [BX + 2, FLASK.y + 5], [BX + 10.4, FLASK.y + FLASK.h], [BX - 10.4, FLASK.y + FLASK.h], [BX - 2, FLASK.y + 5]];
  ctx.fillStyle = q.done ? PINK : q.r.base; ctx.globalAlpha = 0.7; ctx.beginPath(); for (const [i, [x, y]] of [[BX - 5.4, FLASK.y + 11.6], [BX + 5.4, FLASK.y + 11.6], P[3], P[4]].entries()) ctx[i ? 'lineTo' : 'moveTo'](F.x(x), F.y(y)); ctx.fill(); ctx.globalAlpha = 1;
  ctx.strokeStyle = '#a9b4b8'; ctx.beginPath(); P.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](F.x(x), F.y(y))); ctx.closePath(); ctx.stroke();
}
const burette = panelHandler(f => {
  const q = buretNow(f); const [kind, n] = q.r.bulk; const left = Math.round(n * q.left);
  return {
    glass: [{ key: 'lens', name: 'In the flask', win: { x: 36, y: 17, w: 23, h: 24 }, h: 10, level: 0.96, tint: q.done ? PINK : q.r.base, sig: `k${q.k}`, contents: [...(left ? [{ ...kind, n: left }] : []), ...(q.r.made && n - left ? [{ ...q.r.made, n: n - left }] : []), ...(q.k ? [{ f: 'Mn2+', phase: 'aq', n: Math.min(4, q.k + 1), color: '#e3c9cf', r: 1.3 }] : []), ...(q.done ? [{ f: 'MnO4-', phase: 'aq', n: 1, color: '#a04aa0', r: 1.9 }] : [])] }],
    key: { list: [...(left ? [{ color: kind.color, f: kind.f, label: `$\\ce{${kind.f.replace('2-', '{2-}').replace('2+', '^{2+}').replace('^{2-}', '^{2-}')}}$` }] : []), ...(q.k ? [{ color: '#e3c9cf', f: 'Mn2+', label: '$\\ce{Mn^{2+}}$' }] : []), ...(q.done ? [{ color: '#a04aa0', f: 'MnO4-', label: '$\\ce{MnO4-}$' }] : [])], x: 33, y: 45, w: 30 },
    rows: { x: 66, y: 17, w: 51, step: 8.6, size: 2.4, split: 0.52, list: [...q.r.rows.map(([a, v]) => [a, v, INKS.text]), ['Run in so far', `${q.mL.toFixed(2)} mL`], ['Color', q.done ? 'pink stays' : q.k ? 'pink fades' : 'no pink', INKS.text]] },
    lines: [[q.r.eq, 75, 57.5, 2.3, INKS.text, { maxW: 86 }]]
  };
}, {
  draw: drawBuret,
  build: (f, state, c) => rigOf(c, ({ M, L, piece, drop, std }) => {
    const ink = std({ color: PURPLE, roughness: 0.12, transparent: true, opacity: 0.93 }); const wet = std({ color: buretNow(f).r.base, roughness: 0.08, transparent: true, opacity: 0.62 });
    piece(BX, 0, 50, 50, () => { L.at(0, 0, -0.07, () => { L.stand(0.76); L.clamp(0.52, 0.1, 0.0085); L.clamp(0.4, 0.1, 0.0085); }); L.at(0, 0, 0.03, () => L.open('conical', 0.16, { of: wet, level: 0.34 })); });
    const tube = q => piece(BX, 9.5, 50, 50, () => L.at(0, 0, 0.03, () => L.burette(0.54, { of: ink, level: 0.9 * (1 - q.mL / 50) + 0.05 })));
    let was = buretNow(f); let g = tube(was); const tint = q => wet.color.set(q.done ? PINK : q.r.base); tint(was);
    return { sync(fx) { const q = buretNow(fx); if (q.k === was.k) return; drop(g); g = tube(q); tint(q); was = q; } };
  })
});
registerFixture('oxburet', { ...burette, live: () => true });
