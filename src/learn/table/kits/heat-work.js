/**
 * kits/heat-work.js — the instruments of Ember Reach's q8-work (Heat and Work), on the heat kit.
 *
 *   LAGGED CYLINDER (`push`)  one gas let out three ways, its volume and its temperature
 *   THREE RUNS (`runs`)       heat into a gas and a piston's travel against a steady pressure
 *   ONE JOURNEY (`paths`)     the same two ends on a pressure-volume plot, joined three ways
 *   BOMB (`bomb`)             a sealed steel vessel under water: a fuel that is known, then one that is not
 *   MOLDS (`molds`)           the ammonia reaction in a vessel that cannot grow, and what one that can would have done
 *   SQUEEZE (`squeeze`)       a gas pressed in a lagged cylinder and in a bath
 *   FREEZING (`freezesum`)    a mole of water freezing: its own entropy, and the heat it gives the room
 *   DETOUR (`detour`)         a hot reaction, and the way round through 298 K
 *
 * Every figure is `engine/thermodata-work.js`'s. At 3D On the cylinders are glass with a steel piston and the bomb is `engine/bomb3d.js`.
 */

import { registerFixture } from './heat-registry.js';
import { INKS, dialAt, sample } from './graph-draw.js';
import { panelFixture, panelHandler } from './panel-draw.js';
import { buildBomb } from '../../engine/bomb3d.js';
import { PUSH, RUNS, PATHS, pathQ, ENDS, BOMB, NH3, NH3_U, RT_KJ, squeezeP, squeezeT, FREEZE, HOT } from '../../engine/thermodata-work.js';

const GAS = '#b9d0e2'; const COOL = '#8a9a5a';
const CYL = { x: 9, y: 17, w: 24, h: 38 };
const he = n => [{ f: 'He', phase: 'g', n, color: GAS, r: 1.15 }];
const minus = v => String(v).replace('-', '−');
const signed = (v, d = 0) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/,/g, ' ')}`;

/* ------------------------------------------------------------------ push */

export const pushFixture = (id, at, { title = 'A gas let out' } = {}) =>
  panelFixture('push', id, at, { clear: 36, title, cells: [{ dial: 'run', name: 'The piston', labels: PUSH.runs.map(r => r.name), x0: 3, x1: 108, y: 2, h: 6.6 }] });
registerFixture('push', panelHandler(f => {
  const r = PUSH.runs[dialAt(f, 'run') - 1];
  return {
    glass: [{ key: 'cyl', win: CYL, piston: 0.4 * r.V, speed: 9 * Math.sqrt(r.T / 300), weights: r.id === 'load' ? 2 : 0, contents: he(16) }],
    rows: { x: 48, y: 21, w: 66, step: 10, size: 2.8, list: [['Volume', `1.00 to ${r.V.toFixed(2)} L`, INKS.text], ['Temperature at the start', `${PUSH.T0} K`, INKS.text], ['Temperature at the end', `${r.T} K`], ['Energy given to the weight', `${r.lifted} J`]] },
    lines: [['Lagged: no heat in or out', 81, 59, 2.1, INKS.dust]]
  };
}));

/* ------------------------------------------------------------------ pinned */

/** The lagged cylinder before its pin is pulled. */
export const pinnedFixture = (id, at, { title = 'Before the pin is pulled' } = {}) => panelFixture('pinned', id, at, { clear: 36, title });
registerFixture('pinned', panelHandler(() => ({
  glass: [{ key: 'cyl', win: CYL, piston: 0.4, speed: 9, weights: 2, contents: he(16) }],
  rows: { x: 48, y: 24, w: 66, step: 12, size: 2.8, list: [['Volume', '1.00 L', INKS.text], ['Temperature', `${PUSH.T0} K`, INKS.text], ['On the piston', 'a weight', INKS.text]] },
  lines: [['Lagged: no heat in or out', 81, 59, 2.1, INKS.dust]]
})));

/* ------------------------------------------------------------------ runs */

export const runsFixture = (id, at, { title = 'Heat in, piston out' } = {}) =>
  panelFixture('runs', id, at, { clear: 36, title, cells: [{ dial: 'run', name: 'Run', labels: ['Run 1', 'Run 2', 'Run 3'], x0: 3, x1: 60, y: 2, h: 6.6 }] });
registerFixture('runs', panelHandler(f => {
  const i = dialAt(f, 'run') - 1; const r = RUNS[i]; const V = [0.42, 0.24, 0.8][i];
  return {
    glass: [{ key: 'cyl', win: CYL, piston: V, speed: 8, contents: he(16) }],
    rows: { x: 48, y: 20, w: 66, step: 9.2, size: 2.7, split: 0.66, list: [
      [r.q < 0 ? 'Heat taken out of the gas' : 'Heat put into the gas', `${Math.abs(r.q)} J`],
      ['Change in volume', `${signed(r.dV, 2)} L`], ['Steady outside pressure', r.P ? `${r.P} kPa` : 'piston locked'],
      ['Change in energy, $\\Delta U$', i === 2 ? '?' : `${signed(r.q - r.P * r.dV)} J`, INKS.text]] },
    lines: [['$1\\,\\text{kPa}\\cdot\\text{L} = 1\\text{ J}$', 81, 59, 2.4, INKS.dust]]
  };
}));

/* ------------------------------------------------------------------ paths */

export const pathsFixture = (id, at, { title = 'Three ways from A to B' } = {}) =>
  panelFixture('paths', id, at, { clear: 36, title, seen: [1], cells: [{ dial: 'path', name: 'Way', labels: PATHS.map(p => p.name), x0: 3, x1: 108, y: 2, h: 6.6 }] });
const markPaths = state => { for (const f of Object.values(state.fixtures || {})) if (f.kind === 'paths') { const v = dialAt(f, 'path'); if (!(f.props.seen || []).includes(v)) f.props.seen = [...(f.props.seen || []), v]; } };
registerFixture('paths', panelHandler(f => {
  const now = dialAt(f, 'path') - 1; const seen = f.props.seen || [1];
  return {
    graph: {
      x: 13, y: 15, w: 47, h: 36, xr: [0, 36], yr: [0, 240], xTicks: [0, 10, 20, 30], yTicks: [0, 100, 200], xLabel: 'Volume, L', yLabel: 'Pressure, kPa', yLabelY: 12.6,
      curves: [{ pts: PATHS[now].pts, color: INKS.amber, lw: 0.6 }],
      points: [{ x: ENDS.a[0], y: ENDS.a[1], color: INKS.text, r: 1.1, label: 'A', dx: -2.4, dy: -1.6, align: 'right' }, { x: ENDS.b[0], y: ENDS.b[1], color: INKS.text, r: 1.1, label: 'B', dx: 2, dy: 1.4 }]
    },
    lines: [
      ['Heat in, J', 94, 20, 2.1, INKS.dust, { maxW: 14 }], ['Work on gas, J', 111, 20, 2.1, INKS.dust, { maxW: 15 }],
      ...PATHS.flatMap((p, i) => { const y = 28.5 + i * 8.6; const ink = i === now ? INKS.amber : INKS.text; return [[p.name, 65, y, 2.1, ink, { align: 'left', maxW: 20 }], ...(seen.includes(i + 1) ? [[signed(pathQ(p)), 94, y, 2.6, ink], [signed(p.w), 111, y, 2.6, ink]] : [])]; })
    ]
  };
}, { settle: markPaths }));

/* ------------------------------------------------------------------ bomb */

export const bombFixture = (id, at, { title = 'A sealed bomb under water' } = {}) =>
  panelFixture('bomb', id, at, { clear: 46, title, cells: [{ dial: 'fuel', name: 'Fuel', labels: [BOMB.known.name, BOMB.asked.name], x0: 3, x1: 66, y: 2, h: 6.6 }] });
const bombNow = f => (dialAt(f, 'fuel') === 1 ? BOMB.known : BOMB.asked);
function drawBomb(ctx, F, f, b) {
  if (b.bodies) return;
  const box = (x, y, w, h, ink) => { ctx.fillStyle = ink; ctx.fillRect(F.x(x), F.y(y), F.len(w), F.len(h)); };
  box(5, 15, 36, 40, '#2f3d38'); box(8, 15, 30, 37, '#8b8375'); box(10, 18, 26, 34, '#a4a8aa'); box(11, 21, 24, 30, '#5d7f92');
  box(17.5, 30, 11, 20, '#c3c7c8'); box(16.4, 29, 13.2, 5, '#8d9294'); box(21.8, 26, 2.4, 3, '#a8874a'); box(19.4, 36.5, 7.2, 10.5, '#4b4136');
  ctx.strokeStyle = '#1b1a19'; ctx.lineWidth = Math.max(1.4, F.len(0.3)); for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(F.x(23 + s * 3), F.y(29)); ctx.lineTo(F.x(23 + s * 3), F.y(15)); ctx.stroke(); } ctx.lineWidth = 1;
  box(32, 12.4, 1.5, 34, '#dfe5e6'); box(32.45, 34 - 1.7 * bombNow(f).rise, 0.6, 12 + 1.7 * bombNow(f).rise, '#b5382c'); box(12.6, 13, 0.7, 30, '#c3c7c8'); const t = Math.cos(b.clock * 9) * 1.9; box(12.95 - Math.abs(t), 41, Math.abs(t) * 2, 1.2, '#c3c7c8');
}
registerFixture('bomb', {
  ...panelHandler(f => {
    const r = bombNow(f); const known = r === BOMB.known;
    return { rows: { x: 52, y: 21, w: 63, step: 10, size: 2.8, split: 0.68, list: [['Fuel burned', `${r.g.toFixed(2)} g`, INKS.text], ['Rise in temperature', `${r.rise.toFixed(2)} K`], ['Energy from each gram', known ? `${r.per} kJ` : '?']] }, lines: [['Same bomb, same water both times', 83, 55, 2.1, INKS.dust]] };
  }, {
    draw: drawBomb,
    build(f, state, c) {
      const { THREE, scale: s, toPlate, own, box, ground } = c; const g = new THREE.Group();
      const bomb = buildBomb(THREE, { r: 15 * s, own }); const p = toPlate({ x: box.x0 + 23, y: box.y0 + 37 }); bomb.position.set(p.x, ground + 0.001, p.z); g.add(bomb);
      let want = bombNow(f).rise; let now = want; bomb.userData.set({ rise: now });
      g.userData.update = fx => { want = bombNow(fx).rise; }; g.userData.sync = g.userData.update;
      g.userData.tick = (dt, still) => { bomb.userData.tick(dt, still); if (Math.abs(want - now) > 0.005) { now = still ? want : now + (want - now) * Math.min(1, dt * 1.6); bomb.userData.set({ rise: now }); } };
      return g;
    }
  }), live: () => true
});

/* ------------------------------------------------------------------ molds: a vessel that cannot grow, and one that can */

const AMM = [{ f: 'N2', phase: 'g', n: 4, color: '#8fa9d6', r: 1.4 }, { f: 'H2', phase: 'g', n: 12, color: '#e8e8e0', r: 1 }]; const MADE = [{ f: 'NH3', phase: 'g', n: 8, color: COOL, r: 1.5 }];
export const moldsFixture = (id, at, { title = 'Making ammonia at 298 K' } = {}) =>
  panelFixture('molds', id, at, { clear: 52, title, cells: [{ dial: 'go', name: 'Reaction', labels: ['Before', 'After'], x0: 3, x1: 44, y: 2, h: 6.6 }] });
registerFixture('molds', panelHandler(f => {
  const done = dialAt(f, 'go') === 2; const gas = done ? MADE : AMM;
  return {
    glass: [{ key: 'locked', win: { x: 5, y: 17, w: 20, h: 32 }, name: 'Locked', piston: 0.8, contents: gas }, { key: 'free', win: { x: 31, y: 17, w: 20, h: 32 }, name: 'Free to move', piston: done ? 0.4 : 0.8, contents: gas }],
    lines: [['$\\ce{N2(g) + 3H2(g) -> 2NH3(g)}$', 28, 57, 2.5, INKS.text, { maxW: 50 }]],
    rows: { x: 58, y: 21, w: 58, step: 10, size: 2.6, split: 0.68, list: [['Heat given out, locked', `${Math.abs(NH3_U).toFixed(1)} kJ`], ['Gas before', '4 mol', INKS.text], ['Gas after', '2 mol', INKS.text], ['$RT$ at 298 K', `$${RT_KJ}\\,\\frac{\\text{kJ}}{\\text{mol}}$`, INKS.text]] }
  };
}));

/* ------------------------------------------------------------------ squeeze */

const SQ = [1.00, 0.75, 0.50];
export const squeezeFixture = (id, at, { title = 'One gas, pressed two ways' } = {}) =>
  panelFixture('squeeze', id, at, { title, cells: [{ dial: 'V', name: 'Volume, L', label: '$V$, L', lead: 10, labels: SQ.map(v => v.toFixed(2)), x0: 3, x1: 58, y: 2, h: 6.6 }] });
registerFixture('squeeze', panelHandler(f => {
  const V = SQ[dialAt(f, 'V') - 1]; const w = { y: 18, w: 18, h: 29 };
  return {
    glass: [{ key: 'lag', name: 'Lagged', win: { ...w, x: 5 }, piston: 0.85 * V, speed: 8 * Math.sqrt(squeezeT(V, true) / 300), contents: he(12) }, { key: 'bath', name: 'In a bath', win: { ...w, x: 31 }, piston: 0.85 * V, speed: 8, contents: he(12) }],
    lines: [[`${squeezeP(V, true).toFixed(0)} kPa`, 14, 51.4, 2.7, INKS.amber], [`${squeezeT(V, true).toFixed(0)} K`, 14, 57, 2.5], [`${squeezeP(V, false).toFixed(0)} kPa`, 40, 51.4, 2.7, INKS.blue], ['300 K', 40, 57, 2.5]],
    graph: {
      x: 69, y: 15, w: 46, h: 35, xr: [0.4, 1.05], yr: [80, 340], xTicks: [[0.5, '0.50'], [0.75, '0.75'], [1, '1.00']], yTicks: [100, 200, 300], xLabel: 'Volume, L', yLabel: 'Pressure, kPa', yLabelY: 12.6,
      curves: [{ pts: sample(v => squeezeP(v, true), 0.5, 1, 30), color: INKS.amber, lw: 0.5 }, { pts: sample(v => squeezeP(v, false), 0.5, 1, 30), color: INKS.blue, lw: 0.5 }],
      points: [{ x: V, y: squeezeP(V, true), color: INKS.amber, r: 1.1 }, { x: V, y: squeezeP(V, false), color: INKS.blue, r: 1.1 }]
    }
  };
}));

/* ------------------------------------------------------------------ freezesum */

export const freezeSumFixture = (id, at, { title = 'One mole of water, freezing' } = {}) =>
  panelFixture('freezesum', id, at, { title });
registerFixture('freezesum', panelHandler(() => ({
  glass: [{ key: 'cup', win: { x: 7, y: 13, w: 34, h: 40 }, shape: 'beaker', h: 24, level: 0.7, tint: '#9dbccb', tempC: -10, contents: [{ f: 'H2O', phase: 's', n: 26, color: '#d5e3ea', r: 1.25 }, { f: 'H2O', phase: 'l', n: 14, color: '#6f9cc0', r: 1.15 }] }],
  rows: { x: 52, y: 18, w: 63, step: 10, size: 2.7, split: 0.62, list: [['Water and surroundings', `${FREEZE.T} K`], ['Heat to the surroundings', `${-FREEZE.dH.toFixed(2)} kJ`], ['Entropy change of the water', `$${minus(FREEZE.dS.toFixed(1))}\\,\\frac{\\text{J}}{\\text{K}}$`], ['Total entropy change', '?', INKS.text]] }
})));

/* ------------------------------------------------------------------ detour */

export const detourFixture = (id, at, { title = 'The way round' } = {}) =>
  panelFixture('detour', id, at, { title });
function drawDetour(ctx, F) {
  const line = (x0, y0, x1, y1, ink, dash) => { const a = Math.atan2(y1 - y0, x1 - x0); ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.8, F.len(0.35)); ctx.setLineDash(dash ? [5, 4] : []); ctx.beginPath(); ctx.moveTo(F.x(x0), F.y(y0)); ctx.lineTo(F.x(x1), F.y(y1)); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); for (const s of [-0.45, 0.45]) { ctx.moveTo(F.x(x1), F.y(y1)); ctx.lineTo(F.x(x1 - Math.cos(a + s) * 2.2), F.y(y1 - Math.sin(a + s) * 2.2)); } ctx.stroke(); ctx.lineWidth = 1; };
  line(42, 12, 76, 12, INKS.text, true); line(24, 17, 24, 35, INKS.blue); line(42, 40, 76, 40, INKS.amber); line(95, 35, 95, 17, '#c8553d');
}
registerFixture('detour', panelHandler(() => ({
  lines: [
    [`${HOT.T1} K`, 6, 12, 2.3, INKS.dust], [`${HOT.T0} K`, 6, 40, 2.3, INKS.dust],
    ['$\\ce{N2 + 3H2}$', 26, 12, 3], ['$\\ce{2NH3}$', 95, 12, 3], ['$\\ce{N2 + 3H2}$', 26, 40, 3], ['$\\ce{2NH3}$', 95, 40, 3],
    ['$\\Delta H = \\,?$', 59, 8.4, 2.8], ['cool down', 27, 26, 2.3, INKS.blue, { align: 'left' }], ['$\\Delta H = -92.2$ kJ', 59, 36.4, 2.6, INKS.amber], ['warm up', 98, 26, 2.3, '#c8553d', { align: 'left' }],
    ['Heat to warm one mole by 1 K, J', 20, 56, 2.1, INKS.dust, { maxW: 36 }], ...[['N2', 58], ['H2', 80], ['NH3', 102]].flatMap(([k, x]) => [[`$\\ce{${k}}$`, x, 52, 2.6], [HOT.cp[k].toFixed(1), x, 58.6, 2.8, INKS.amber]])
  ]
}), { draw: drawDetour }));
