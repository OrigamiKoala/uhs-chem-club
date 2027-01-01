/**
 * kits/heat-cycle.js — the instruments of Ember Reach's q9-lattice (Building a Crystal), on the heat kit.
 *
 *   STAIRS (`stair`)      an energy ladder walked one step at a time, each step named and measured; one figure can be missing
 *   WHICH SALT (`which`)  magnesium with one, two and three chlorines: what each costs and what its crystal gives back
 *   IN PIECES (`atoms`)   methane and its elements, all the way to separate atoms
 *   DISSOLVING (`dissolve`) a crystal pulled into ions, and the ions taken into water
 *   HELD WATER (`order`)  the water round an ion, held still or free, and the entropy measured
 *   OIL (`oilwater`)      one butane molecule among water, and its three figures
 *
 * Every figure is `engine/thermodata-cycle.js`'s. The ladders are graphs and stay flat; the glasses stand up at 3D On.
 */

import { registerFixture } from './heat-registry.js';
import { INKS, dialAt } from './graph-draw.js';
import { say } from './matter-draw.js';
import { panelFixture, panelHandler } from './panel-draw.js';
import { NACL, KBR, MG, METHANE, DISSOLVE, ORDER, OIL } from '../../engine/thermodata-cycle.js';

const UP = '#e59b24'; const DOWN = '#8fb0c9'; const METAL = '#a78bc0'; const CL = '#8a9a5a'; const WATER = '#6f9cc0'; const HELD = '#d5e3ea';
const signed = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}`;

/* ------------------------------------------------------------------ stair */

/** Each ladder: levels in order with what stands on them, the steps between, and which figures are kept back. */
const LADDERS = {
  /** Sodium and chlorine to gas ions; walked with the dial, the last total is asked for. */
  ions: { levels: [['$\\ce{Na(s)}$, $\\frac{1}{2}\\ce{Cl2(g)}$', 0], ['$\\ce{Na(g)}$', 107], ['$\\ce{Na(g)}$, $\\ce{Cl(g)}$', 229], ['$\\ce{Na+(g)}$, $\\ce{Cl(g)}$', 725], ['$\\ce{Na+(g)}$, $\\ce{Cl-(g)}$', 376]], steps: ['+107', '+122', '+496', '−349'], range: [-60, 800], walk: true },
  /** The same, with the solid underneath: the drop to it is asked for. */
  close: { levels: [['$\\ce{Na(s)}$, $\\frac{1}{2}\\ce{Cl2(g)}$', 0], ['$\\ce{Na+(g)}$, $\\ce{Cl-(g)}$', 376], ['$\\ce{NaCl(s)}$', -411]], steps: ['$+376$', '$?$'], direct: '$-411$', range: [-500, 480] },
  /** Potassium bromide with bromine's electron affinity missing. */
  gap: { levels: [['$\\ce{K(s)}$, $\\frac{1}{2}\\ce{Br2(l)}$', 0], ['$\\ce{K(g)}$', 89], ['$\\ce{Br(g)}$ too', 201], ['$\\ce{K+(g)}$, $\\ce{Br(g)}$', 620], ['$\\ce{K+(g)}$, $\\ce{Br-(g)}$', 295], ['$\\ce{KBr(s)}$', -394]], steps: [`+${KBR.sub}`, `+${KBR.atom}`, `+${KBR.ion}`, '$?$', `−${-KBR.lattice}`], direct: '$-394$', range: [-480, 700], hush: 4 }
};
export const stairFixture = (id, at, { title = 'One step at a time', set = 'ions' } = {}) =>
  panelFixture('stair', id, at, { title, set, cells: LADDERS[set].walk ? [{ dial: 'step', name: 'Steps taken', labels: ['0', '1', '2', '3', '4'], x0: 26, x1: 84, y: 2, h: 6.4 }] : [] });
function drawStair(ctx, F, f) {
  const L = LADDERS[f.props.set]; const shown = L.walk ? dialAt(f, 'step') : L.levels.length;
  if (L.walk) say(ctx, 'Steps taken', F.x(24), F.y(5.4), F.size(2.2, 5.2), { align: 'right', color: INKS.dust, weight: 700 });
  const x0 = 4; const w = 112; const y0 = L.walk ? 15 : 8; const h = L.walk ? 41 : 48; const each = w / L.levels.length; const half = each * 0.42;
  const Y = E => y0 + h - ((E - L.range[0]) / (L.range[1] - L.range[0])) * h; const mid = i => x0 + each * (i + 0.5);
  const zero = Y(0); ctx.strokeStyle = INKS.axis; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(F.x(x0), F.y(zero)); ctx.lineTo(F.x(x0 + w), F.y(zero)); ctx.stroke(); ctx.setLineDash([]);
  L.levels.slice(0, shown).forEach(([name, E], i) => {
    ctx.strokeStyle = INKS.text; ctx.lineWidth = Math.max(2, F.len(0.45)); ctx.beginPath(); ctx.moveTo(F.x(mid(i) - half), F.y(Y(E))); ctx.lineTo(F.x(mid(i) + half), F.y(Y(E))); ctx.stroke(); ctx.lineWidth = 1;
    const above = i > 0 && E > L.levels[i - 1][1]; // a level climbed to carries its name on top, clear of the arrow under it
    say(ctx, name, F.x(mid(i)), F.y(Y(E) + (above ? -3 : 3.2)), F.size(2.2, 5.2), { align: 'center', color: INKS.text, weight: 700, maxW: F.len(each * 1.02) });
    if (!i) return;
    const a = L.levels[i - 1][1]; const up = E > a; const ink = up ? UP : DOWN; const x = mid(i) - half + 1.4; const ya = Y(a); const yb = Y(E); const d = Math.sign(yb - ya) || 1;
    ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.8, F.len(0.34)); ctx.beginPath(); ctx.moveTo(F.x(x), F.y(ya)); ctx.lineTo(F.x(x), F.y(yb - d * 0.5)); ctx.moveTo(F.x(x - 1), F.y(yb - d * 2)); ctx.lineTo(F.x(x), F.y(yb - d * 0.4)); ctx.lineTo(F.x(x + 1), F.y(yb - d * 2)); ctx.stroke(); ctx.lineWidth = 1;
    say(ctx, L.steps[i - 1], F.x(x + 2), F.y((ya + yb) / 2 + (Math.abs(ya - yb) < 6 && up ? 1.4 : 0)), F.size(2.7, 5.8), { color: ink, weight: 700 });
  });
  if (L.direct) {
    const E = L.levels.at(-1)[1]; const x = mid(0) - half + 3; ctx.strokeStyle = DOWN; ctx.lineWidth = Math.max(1.8, F.len(0.34)); ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(F.x(x), F.y(zero + 5.6)); ctx.lineTo(F.x(x), F.y(Y(E))); ctx.lineTo(F.x(mid(L.levels.length - 1) - half - 1), F.y(Y(E))); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
    say(ctx, `straight to the solid, ${L.direct}`, F.x(x + 2), F.y(Y(E) - 2.8), F.size(2.3, 5.2), { color: DOWN, weight: 700 });
  }
  say(ctx, 'kJ', F.x(116), F.y(61), F.size(2.1, 5), { align: 'right', color: INKS.dust, weight: 700 });
}
registerFixture('stair', panelHandler(() => ({}), { draw: drawStair, live: false }));

/* ------------------------------------------------------------------ mgas */

/** Magnesium in chlorine before anything happens, and the three salts it might make. */
export const mgGasFixture = (id, at, { title = 'One mole of magnesium in chlorine' } = {}) => panelFixture('mgas', id, at, { clear: 46, title });
registerFixture('mgas', panelHandler(() => ({
  glass: [{ key: 'jar', win: { x: 5, y: 10, w: 36, h: 40 }, shape: 'jar', sealed: true, h: 17, contents: [{ f: 'Mg', phase: 's', n: 26, color: METAL, r: 1.25 }, { f: 'Cl2', phase: 'g', n: 9, color: CL, r: 1.6 }] }],
  key: { list: [{ color: METAL, f: 'Mg', label: 'magnesium' }, { color: CL, f: 'Cl2', label: 'chlorine' }], x: 4, y: 56, w: 40 },
  lines: [['What each atom could do', 84, 14, 2.4, INKS.dust], ...[['MgCl', 'one electron off'], ['MgCl2', 'two electrons off'], ['MgCl3', 'three electrons off']].flatMap(([f, t], i) => [[`$\\ce{${f}}$`, 66, 26 + i * 12, 3.4], [t, 97, 26 + i * 12, 2.6, INKS.dust]])]
})));

/* ------------------------------------------------------------------ which */

export const whichFixture = (id, at, { title = 'One, two or three' } = {}) =>
  panelFixture('which', id, at, { title, cells: [{ dial: 'z', name: 'Formula', labels: MG.map(m => `$\\ce{${m.f}}$`), plain: MG.map(m => m.f), x0: 3, x1: 62, y: 2, h: 6.6 }] });
registerFixture('which', panelHandler(f => {
  const m = MG[dialAt(f, 'z') - 1];
  return {
    bars: { list: [['atoms', m.atoms], ['electrons off', m.pull], ['electrons on', m.gain], ['crystal', m.lattice], ['total', m.sum]].map(([name, v]) => ({ v, name, figure: signed(v), color: name === 'total' ? INKS.text : v > 0 ? UP : DOWN })), x: 5, y: 12, w: 110, h: 44, max: 3000, size: 2.7 },
    lines: [[`Making $\\ce{${m.f}}$ from its elements, kJ`, 60, 60, 2.2, INKS.dust]]
  };
}));

/* ------------------------------------------------------------------ atoms */

export const atomsFixture = (id, at, { title = 'All the way to atoms' } = {}) =>
  panelFixture('atoms', id, at, { title });
registerFixture('atoms', panelHandler(() => ({
  glass: [{ key: 'whole', name: 'One molecule', win: { x: 6, y: 14, w: 26, h: 26 }, h: 11, flat: false, contents: [{ f: 'CH4', phase: 'g', n: 1, color: '#6b6f73', r: 2.6 }] }, { key: 'apart', name: 'Its atoms', win: { x: 40, y: 14, w: 26, h: 26 }, h: 11, contents: [{ f: 'C', phase: 'g', n: 1, color: '#6b6f73', r: 2 }, { f: 'H', phase: 'g', n: 4, color: '#e8e8e0', r: 1.1 }] }],
  lines: [['$\\ce{CH4(g) -> C(g) + 4H(g)}$', 36, 47, 3], ['breaks four $\\ce{C-H}$ bonds', 36, 54, 2.3, INKS.dust]],
  rows: { x: 72, y: 17, w: 45, step: 11, size: 2.5, split: 0.66, list: [['$\\ce{C(s) -> C(g)}$', `+${METHANE.C} kJ`], ['$\\frac{1}{2}\\ce{H2(g) -> H(g)}$', `+${METHANE.H} kJ`], ['$\\Delta H_f$ of $\\ce{CH4(g)}$', `−${-METHANE.Hf} kJ`]] }
}), {
  draw(ctx, F, f, b) {
    if (b.bodies) return;
    const x = 19 + Math.sin(b.clock * 0.7) * 5; const y = 27 + Math.cos(b.clock * 0.9) * 5; const t = b.clock * 0.8;
    const dot = (px, py, r, ink) => { ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(F.x(px), F.y(py), F.len(r), 0, Math.PI * 2); ctx.fill(); };
    for (let i = 0; i < 4; i++) dot(x + Math.cos(t + i * Math.PI / 2) * 2.5, y + Math.sin(t + i * Math.PI / 2) * 2.5, 1.1, '#e8e8e0');
    dot(x, y, 2, '#6b6f73');
  }
}));

/* ------------------------------------------------------------------ dissolve */

export const dissolveFixture = (id, at, { title = 'Crystal to water' } = {}) =>
  panelFixture('dissolve', id, at, { clear: 42, title, cells: [{ dial: 'salt', name: 'Salt', labels: DISSOLVE.map(s => `$\\ce{${s.f}}$`), plain: DISSOLVE.map(s => s.f), x0: 3, x1: 46, y: 2, h: 6.6 }] });
registerFixture('dissolve', panelHandler(f => {
  const s = DISSOLVE[dialAt(f, 'salt') - 1];
  return {
    glass: [{ key: 'cup', win: { x: 5, y: 15, w: 36, h: 36 }, shape: 'beaker', h: 24, level: 0.8, tint: '#9dbccb', sig: s.id, contents: [{ f: s.ion, phase: 'aq', n: 4, color: METAL, r: 1.3 }, { f: 'Cl-', phase: 'aq', n: 4, color: CL, r: 1.6 }, { f: 'H2O', phase: 'aq', n: 14, color: WATER, r: 1 }] }],
    key: { list: [{ color: METAL, f: s.ion, label: `$\\ce{${s.ion}}$` }, { color: CL, f: 'Cl-', label: '$\\ce{Cl-}$' }], x: 11, y: 55.4, w: 26 },
    rows: { x: 50, y: 19, w: 66, step: 9.6, size: 2.6, split: 0.7, list: [['Lattice energy', `${signed(s.lattice)} kJ`], [`Water round $\\ce{${s.ion}}$`, `${signed(s.metal)} kJ`], ['Water round $\\ce{Cl-}$', `${signed(s.cl)} kJ`], ['Heat of solution', s.id === 'nacl' ? '+4 kJ' : '?', INKS.text]] }
  };
}));

/* ------------------------------------------------------------------ order */

export const orderFixture = (id, at, { title = 'Water round an ion' } = {}) =>
  panelFixture('order', id, at, { clear: 48, title, cells: [{ dial: 'salt', name: 'Salt', labels: ORDER.map(s => `$\\ce{${s.f}}$`), plain: ORDER.map(s => s.f), x0: 3, x1: 60, y: 2, h: 6.6 }] });
const OWIN = { x: 5, y: 14, w: 42, h: 40 };
const RINGS = { 'K+': [2], 'Na+': [4], 'Mg2+': [6, 6] };
/** The ion, the water it holds in rings, and the water that tumbles past. */
function drawOrder(ctx, F, f, b) {
  const s = ORDER[dialAt(f, 'salt') - 1]; const cx = OWIN.x + OWIN.w / 2; const cy = OWIN.y + OWIN.h / 2;
  ctx.fillStyle = 'rgba(95,130,150,0.16)'; ctx.fillRect(F.x(OWIN.x), F.y(OWIN.y), F.len(OWIN.w), F.len(OWIN.h)); ctx.strokeStyle = INKS.axis; ctx.strokeRect(F.x(OWIN.x), F.y(OWIN.y), F.len(OWIN.w), F.len(OWIN.h));
  const mol = (x, y, a, held) => { ctx.fillStyle = held ? HELD : WATER; ctx.beginPath(); ctx.arc(F.x(x), F.y(y), Math.max(2.4, F.len(1.35)), 0, Math.PI * 2); ctx.fill(); for (const d of [-0.9, 0.9]) { ctx.beginPath(); ctx.arc(F.x(x + Math.cos(a + d) * 1.6), F.y(y + Math.sin(a + d) * 1.6), Math.max(1.4, F.len(0.72)), 0, Math.PI * 2); ctx.fill(); } };
  const rings = RINGS[s.ion]; const ionR = 1.6 + (s.r - 72) * 0.014; let out = 0;
  rings.forEach((n, k) => { const rr = ionR + 3 + k * 5; out = rr; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + k * 0.5 + Math.sin(b.clock * 2 + i) * 0.03; mol(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, a, true); } });
  for (let i = 0; i < 20 - s.held; i++) { const a = i * 2.4 + b.clock * 0.22 * (i % 2 ? 1 : -1); const rr = Math.max(out + 4, 9 + (i % 4) * 3.1); const x = Math.max(OWIN.x + 3, Math.min(OWIN.x + OWIN.w - 3, cx + Math.cos(a) * rr * 1.1)); const y = Math.max(OWIN.y + 3, Math.min(OWIN.y + OWIN.h - 3, cy + Math.sin(a) * rr)); mol(x, y, b.clock * 2 + i * 1.7, false); }
  ctx.fillStyle = METAL; ctx.beginPath(); ctx.arc(F.x(cx), F.y(cy), F.len(ionR), 0, Math.PI * 2); ctx.fill();
  say(ctx, `$\\ce{${s.ion}}$`, F.x(cx), F.y(cy), F.size(2, 5), { align: 'center', color: '#14110c', weight: 700 });
  for (const [x, ink, t] of [[9, HELD, 'held still'], [28, WATER, 'tumbling']]) { ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(F.x(x), F.y(58.4), Math.max(2.4, F.len(0.9)), 0, Math.PI * 2); ctx.fill(); say(ctx, t, F.x(x + 2), F.y(58.4), F.size(2.1, 5.2), { color: INKS.text, weight: 700 }); }
}
registerFixture('order', panelHandler(f => {
  const s = ORDER[dialAt(f, 'salt') - 1];
  return { rows: { x: 55, y: 19, w: 61, step: 10, size: 2.7, split: 0.62, list: [['Charge on the metal ion', s.z, INKS.text], ['Radius', `${s.r} pm`, INKS.text], ['Ions from each unit', s.f === 'MgCl2' ? '3' : '2', INKS.text], ['Entropy of dissolving', `$${s.dS > 0 ? '+' : ''}${s.dS}\\,\\frac{\\text{J}}{\\text{K}}$`]] } };
}, { draw: drawOrder }));

/* ------------------------------------------------------------------ oilwater */

export const oilFixture = (id, at, { title = 'One oil molecule in water' } = {}) =>
  panelFixture('oilwater', id, at, { title });
function drawOil(ctx, F, f, b) {
  const W = { x: 5, y: 9, w: 46, h: 44 }; const cx = W.x + W.w / 2; const cy = W.y + W.h / 2;
  ctx.fillStyle = 'rgba(95,130,150,0.16)'; ctx.fillRect(F.x(W.x), F.y(W.y), F.len(W.w), F.len(W.h)); ctx.strokeStyle = INKS.axis; ctx.strokeRect(F.x(W.x), F.y(W.y), F.len(W.w), F.len(W.h));
  const dot = (x, y, r, ink) => { ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(F.x(x), F.y(y), Math.max(1.4, F.len(r)), 0, Math.PI * 2); ctx.fill(); };
  const chain = [[-4.5, 0.9], [-1.5, -0.9], [1.5, 0.9], [4.5, -0.9]];
  chain.forEach(([x, y], i) => { const s = y > 0 ? 1 : -1; dot(cx + x - 0.7, cy + y + s * 1.7, 0.8, '#e8e8e0'); dot(cx + x + 0.9, cy + y + s * 1.6, 0.8, '#e8e8e0'); if (!i) dot(cx + x - 1.9, cy + y - 0.6, 0.8, '#e8e8e0'); if (i === 3) dot(cx + x + 1.9, cy + y + 0.6, 0.8, '#e8e8e0'); });
  chain.forEach(([x, y]) => dot(cx + x, cy + y, 1.5, '#5d6165'));
  const n = 14; const at = i => { const a = (i / n) * Math.PI * 2; return [cx + Math.cos(a) * 12.6, cy + Math.sin(a) * 9.4, a]; };
  ctx.strokeStyle = 'rgba(213,227,234,0.55)'; ctx.setLineDash([3, 3]); ctx.lineWidth = Math.max(1, F.len(0.22)); ctx.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = at(i % n); if (i) ctx.lineTo(F.x(x), F.y(y)); else ctx.moveTo(F.x(x), F.y(y)); } ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
  // In the cage a water keeps its hydrogens along the ring, turned toward its neighbors.
  for (let i = 0; i < n; i++) { const [x, y, a] = at(i); for (const d of [Math.PI / 2, -Math.PI / 2]) dot(x + Math.cos(a + d) * 1.5, y + Math.sin(a + d) * 1.5, 0.7, HELD); dot(x, y, 1.3, HELD); }
  for (let i = 0; i < 12; i++) { const c = [[-20, -18], [-9, -19], [4, -18.6], [16, -18], [-20, -7], [20, -9], [-20, 7], [20, 6], [-18, 18], [-6, 18.8], [7, 18.4], [19, 18]][i]; const a = b.clock * 2 + i; for (const d of [-0.9, 0.9]) dot(cx + c[0] + Math.cos(a + d) * 1.5, cy + c[1] + Math.sin(a + d) * 1.5, 0.7, WATER); dot(cx + c[0], cy + c[1], 1.3, WATER); }
}
registerFixture('oilwater', panelHandler(() => ({
  rows: { x: 58, y: 18, w: 58, step: 12, size: 2.8, split: 0.58, list: [['$\\Delta H$ of dissolving', `$${OIL.dH}$ kJ`], ['$\\Delta S$ of dissolving', `$${OIL.dS}\\,\\frac{\\text{J}}{\\text{K}}$`], ['Temperature', `${OIL.T} K`, INKS.text]] },
  lines: [['butane, $\\ce{C4H10}$, in the middle', 28, 58, 2.2, INKS.dust, { maxW: 46 }]]
}), { draw: drawOil, live: true }));
