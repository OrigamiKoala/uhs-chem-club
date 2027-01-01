/**
 * kits/cell-power.js — the instruments of Brinewire's q8-compete (Which Ion Goes First), on the cell kit.
 *
 *   ONE CATHODE (`onecath`)  three metal ions in one bath, and what coats the cathode as the supply is turned up
 *   LEFT OVER (`leftover`)   the potential silver needs as it runs out, against copper's
 *   IN WATER (`inwater`)     what came off the cathode in four salt solutions
 *   COATING (`coating`)      a copper bath, its ammeter and clock, and the balance
 *   CAR BATTERY (`leadacid`) one lead–acid cell, charged, half used and flat
 *   TWO CANS (`twocans`)     a dry cell and an alkaline cell at the same load
 *   FUEL CELL (`fuels`)      a fuel fed to one side and oxygen to the other
 *   LIGHT (`lightcell`)      three cells that a lamp drives
 *
 * Every figure is `engine/celldata-power.js`'s. At 3D On the baths, plates, cans and lamp are the laboratories' own parts (`rig3d.js`).
 */

import * as THREE from 'three';
import { registerFixture } from './cell-registry.js';
import { INKS, dialAt, sample } from './graph-draw.js';
import { say } from './matter-draw.js';
import { panelFixture, panelHandler } from './panel-draw.js';
import { rigOf } from './rig3d.js';
import { RAMP, CU_START, CU_CONC, agPotential, WATER_E, SALTS, YIELD, LEAD, dryV, alkaliV, FUELS, LIGHTS, CELLS, lit } from '../../engine/celldata-power.js';

const AG = '#d8d8d4'; const CU = '#b5673a'; const ZN = '#7d8a94'; const PB = '#4d5154'; const WHITE = '#e6e3da';
const volts = (v, d = 2) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(d)} V`;
const BATH = { x: 5, y: 15, w: 40, h: 38 };
const rect = (ctx, F, x, y, w, h, ink) => { ctx.fillStyle = ink; ctx.fillRect(F.x(x), F.y(y), F.len(w), F.len(h)); };
/** Two plates in a bath and the wires up from them (flat). The cathode is on the left. */
function plates(ctx, F, [left, right], { top = BATH.y - 1, h = 32, w = 2.6, xs = [14, 36] } = {}) { xs.forEach((x, i) => { rect(ctx, F, x - w / 2, top, w, h, i ? right : left); rect(ctx, F, x - 0.25, top - 3, 0.5, 3, '#a8874a'); }); }
/** Beads of metal on the plate's inner face. */
function coat(ctx, F, list, x) { let k = 0; for (const [n, ink] of list) for (let i = 0; i < n; i++, k++) { ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(F.x(x + 1 + Math.floor(k / 12) * 1.7), F.y(BATH.y + 9.4 + (k % 12) * 1.8), Math.max(1.8, F.len(0.95)), 0, Math.PI * 2); ctx.fill(); } }

/** A glass bath with two plates hung from a wooden bar, at 3D On. `coatOf(f)` -> [thickness 0..1, color] on the left plate. */
const bathRig = (coatOf, ink, inks) => (f, state, c) => rigOf(c, ({ M, L, piece, drop, std }) => {
  const plate = inks.map(color => std({ color, roughness: 0.36, metalness: 0.85 })); const K = 118; const Y = BATH.y + BATH.h / 2;
  piece(BATH.x + BATH.w / 2, 0, Y, K, () => {
    L.at(0, 0.17, 0, () => L.slab(M.oak, 0.31, 0.016, 0.03, 0, 0, 0, 0.004));
    for (const [i, x] of [-0.093, 0.093].entries()) { L.slab(plate[i], 0.012, 0.15, 0.075, x, 0.1, 0, 0.0015); L.rod(M.brass, [x, 0.17, 0], [x, 0.205, 0], 0.004, 10); L.ball(M.brass, 0.0075, x, 0.205, 0); L.bent(i ? M.gum : M.ink, [[x, 0.2, 0], [x * 1.4, 0.23, -0.03], [x * 1.9, 0.14, -0.12], [x * 1.9, 0.004, -0.16]], 0.0028, 8, 24); }
  });
  let was = ''; let g = null; const mat = std({ color: '#888888', roughness: 0.55, metalness: 0.8 });
  const show = fx => { const [t, color] = coatOf(fx); const key = `${t}|${color}`; if (key === was) return; was = key; if (g) drop(g); g = null; if (t > 0) { mat.color.set(color); g = piece(BATH.x + BATH.w / 2, 0, Y, K, () => { for (let i = 0; i < 26; i++) { const r = 0.0035 + 0.006 * t * ((i * 37) % 10) / 10; L.ball(mat, r, -0.085, 0.045 + ((i * 53) % 100) / 1000, ((i * 71) % 64) / 1000 - 0.032, 1); } }); } };
  show(f); return { sync: show };
});

/* ------------------------------------------------------------------ onecath */

export const oneCathodeFixture = (id, at, { title = 'Three ions, one cathode' } = {}) =>
  panelFixture('onecath', id, at, { clear: 46, title, cells: [{ dial: 'V', name: 'Cathode potential, V', label: 'V', lead: 8, labels: RAMP.map(r => volts(r.V, 1).replace(' V', '').replace('+0.0', '0')), x0: 3, x1: 84, y: 2, h: 6.6 }] });
registerFixture('onecath', panelHandler(f => {
  const r = RAMP[dialAt(f, 'V') - 1];
  return {
    glass: [{ key: 'bath', win: BATH, h: 18, level: 0.78, tint: '#7fa3bf', sig: `r${r.V}`, contents: [{ f: 'Ag+', phase: 'aq', n: r.Ag ? (r.Cu ? 0 : 1) : 5, color: AG, r: 1.4 }, { f: 'Cu2+', phase: 'aq', n: r.Cu ? (r.Zn ? 0 : 2) : 5, color: CU, r: 1.3 }, { f: 'Zn2+', phase: 'aq', n: r.Zn ? 2 : 5, color: ZN, r: 1.3 }] }],
    key: { list: [{ color: AG, f: 'Ag+', label: 'silver' }, { color: CU, f: 'Cu2+', label: 'copper' }, { color: ZN, f: 'Zn2+', label: 'zinc' }], x: 4, y: 57.6, w: 42 },
    lines: [['Ion', 60, 18, 2.2, INKS.dust], ['Charge', 77, 18, 2.2, INKS.dust], ['Mass, g/mol', 94, 18, 2.2, INKS.dust, { maxW: 17 }], ['$E^\\circ$, V', 111, 18, 2.4, INKS.dust],
      ...[['Ag+', '1+', '108', '+0.80', r.Ag], ['Cu^{2+}', '2+', '64', '+0.34', r.Cu], ['Zn^{2+}', '2+', '65', '−0.76', r.Zn]].flatMap(([ion, z, m, e, on], i) => { const y = 27 + i * 8.4; const ink = on ? INKS.amber : INKS.text; return [[`$\\ce{${ion}}$`, 60, y, 2.8, ink], [z, 77, y, 2.6, ink], [m, 94, y, 2.6, ink], [e, 111, y, 2.6, ink]]; }),
      ['Amber: coating the cathode now', 85, 54, 2.1, INKS.dust]]
  };
}, {
  draw(ctx, F, f, b) { if (b.bodies) return; const r = RAMP[dialAt(f, 'V') - 1]; plates(ctx, F, ['#8d9294', '#8d9294']); coat(ctx, F, [[r.Ag, AG], [r.Cu, CU], [r.Zn, ZN]], 15.4); },
  build: bathRig(f => { const r = RAMP[dialAt(f, 'V') - 1]; return [(r.Ag + r.Cu + r.Zn) / 38, r.Zn ? ZN : r.Cu ? CU : AG]; }, null, ['#9a9ea0', '#9a9ea0'])
}));

/* ------------------------------------------------------------------ cathready */

/** The same bath with the supply still off: the three ions, and what each would take at the cathode. */
export const cathodeReadyFixture = (id, at, { title = 'Supply off' } = {}) => panelFixture('cathready', id, at, { clear: 46, title });
registerFixture('cathready', panelHandler(() => ({
  glass: [{ key: 'bath', win: BATH, h: 18, level: 0.78, tint: '#7fa3bf', contents: [{ f: 'Ag+', phase: 'aq', n: 5, color: AG, r: 1.4 }, { f: 'Cu2+', phase: 'aq', n: 5, color: CU, r: 1.3 }, { f: 'Zn2+', phase: 'aq', n: 5, color: ZN, r: 1.3 }] }],
  key: { list: [{ color: AG, f: 'Ag+', label: 'silver' }, { color: CU, f: 'Cu2+', label: 'copper' }, { color: ZN, f: 'Zn2+', label: 'zinc' }], x: 4, y: 57.6, w: 42 },
  lines: [['At the cathode', 85, 16, 2.4, INKS.dust], ['$\\ce{Ag+ + e- -> Ag}$', 85, 27, 3.2], ['$\\ce{Cu^{2+} + 2e- -> Cu}$', 85, 37, 3.2], ['$\\ce{Zn^{2+} + 2e- -> Zn}$', 85, 47, 3.2]]
}), {
  draw(ctx, F, f, b) { if (!b.bodies) plates(ctx, F, ['#8d9294', '#8d9294']); },
  build: bathRig(() => [0, AG], null, ['#9a9ea0', '#9a9ea0'])
}));

/* ------------------------------------------------------------------ leftover */

export const leftoverFixture = (id, at, { title = 'Silver running out' } = {}) =>
  panelFixture('leftover', id, at, { title });
registerFixture('leftover', panelHandler(() => ({
  graph: {
    x: 16, y: 10, w: 58, h: 41, xr: [-11, 0], yr: [0.1, 0.9], xTicks: [[-10, '$10^{-10}$'], [-8, '$10^{-8}$'], [-6, '$10^{-6}$'], [-4, '$10^{-4}$'], [-2, '$10^{-2}$'], [0, '1']], yTicks: [0.2, 0.4, 0.6, 0.8], xLabel: 'Silver left, $\\frac{\\text{mol}}{\\text{L}}$', yLabel: 'Potential, V', yLabelY: 7.6,
    curves: [{ pts: sample(agPotential, -11, 0, 2), color: AG, lw: 0.55 }], points: [{ x: 0, y: 0.80, color: AG, r: 1.1 }]
  },
  rows: { x: 81, y: 17, w: 35, step: 0.1, size: 2.4, list: [] },
  lines: [['Silver', 98, 13, 2.3, AG], ['$E^\\circ = +0.80$ V', 98, 19.6, 2.5], ['Copper', 98, 31, 2.3, CU], ['$E^\\circ = +0.34$ V', 98, 37.6, 2.5], [`$[\\ce{Cu^{2+}}] = ${CU_CONC.toFixed(2)}\\,\\frac{\\text{mol}}{\\text{L}}$`, 98, 45.6, 2.5], ['25 °C', 98, 54, 2.2, INKS.dust]]
}), { live: false }));

/* ------------------------------------------------------------------ inwater */

export const inWaterFixture = (id, at, { title = 'Four salts in water' } = {}) =>
  panelFixture('inwater', id, at, { clear: 46, title, cells: [{ dial: 's', name: 'Salt', labels: SALTS.map(s => `$\\ce{${s.f}}$`), plain: SALTS.map(s => s.f), x0: 3, x1: 100, y: 2, h: 6.8 }] });
registerFixture('inwater', panelHandler(f => {
  const s = SALTS[dialAt(f, 's') - 1];
  return {
    glass: [{ key: 'bath', win: BATH, h: 18, level: 0.78, tint: s.f === 'CuSO4' ? '#5d8fc4' : '#8fa9b5', sig: s.f, contents: [{ f: s.sp, phase: 'aq', n: s.solid ? 3 : 7, color: s.solid || '#b9a0cf', r: 1.4 }, { f: 'H2O', phase: 'aq', n: 10, color: '#6f9cc0', r: 1.1 }] }],
    rows: { x: 54, y: 21, w: 62, step: 10.5, size: 2.6, split: 0.62, list: [[`$\\ce{${s.ion}}$ to metal`, volts(s.E)], ['Water to $\\ce{H2}$, at pH 7', volts(WATER_E), INKS.text], ['At the cathode', s.got || '?']] }
  };
}, {
  draw(ctx, F, f, b) {
    if (b.bodies) return; const s = SALTS[dialAt(f, 's') - 1]; plates(ctx, F, ['#8d9294', '#8d9294']);
    if (s.solid) coat(ctx, F, [[22, s.solid]], 15.4); else if (s.got) for (let i = 0; i < 12; i++) { const t = (b.clock * 0.3 + i * 0.083) % 1; ctx.strokeStyle = '#dfe9ec'; ctx.beginPath(); ctx.arc(F.x(16.6 + ((i * 7) % 5) * 0.7), F.y(46 - t * 22), Math.max(1.6, F.len(0.75)), 0, Math.PI * 2); ctx.stroke(); }
  },
  build: bathRig(f => { const s = SALTS[dialAt(f, 's') - 1]; return [s.solid ? 0.7 : 0, s.solid || '#000000']; }, null, ['#9a9ea0', '#9a9ea0'])
}));

/* ------------------------------------------------------------------ coating */

export const coatingFixture = (id, at, { title = 'Copper on a plate' } = {}) => panelFixture('coating', id, at, { clear: 46, title });
registerFixture('coating', panelHandler(() => ({
  glass: [{ key: 'bath', win: BATH, h: 18, level: 0.78, tint: '#5d8fc4', contents: [{ f: 'Cu2+', phase: 'aq', n: 7, color: CU, r: 1.4 }, { f: 'H2O', phase: 'aq', n: 10, color: '#6f9cc0', r: 1.1 }] }],
  rows: { x: 54, y: 18, w: 62, step: 9.4, size: 2.7, split: 0.62, list: [['Current', `${YIELD.I.toFixed(2)} A`], ['Time', `${YIELD.t} s`], ['Copper on the plate', `${YIELD.g.toFixed(3)} g`], ['Molar mass of $\\ce{Cu}$', `$${YIELD.M}\\,\\frac{\\text{g}}{\\text{mol}}$`, INKS.text]] },
  lines: [['Some gas came off the plate as well', 85, 56, 2.1, INKS.dust]]
}), {
  draw(ctx, F, f, b) { if (b.bodies) return; plates(ctx, F, ['#8d9294', CU]); coat(ctx, F, [[22, CU]], 15.4); for (let i = 0; i < 5; i++) { const t = (b.clock * 0.3 + i * 0.2) % 1; ctx.strokeStyle = '#dfe9ec'; ctx.beginPath(); ctx.arc(F.x(20 + (i % 3)), F.y(46 - t * 22), Math.max(1.5, F.len(0.7)), 0, Math.PI * 2); ctx.stroke(); } },
  build: bathRig(() => [0.7, CU], null, ['#9a9ea0', CU])
}));

/* ------------------------------------------------------------------ leadacid */

export const leadFixture = (id, at, { title = 'One cell of a car battery' } = {}) =>
  panelFixture('leadacid', id, at, { clear: 46, title, cells: [{ dial: 's', name: 'State', labels: LEAD.map(l => l.name), x0: 3, x1: 78, y: 2, h: 6.6 }] });
const leadNow = f => LEAD[dialAt(f, 's') - 1];
registerFixture('leadacid', panelHandler(f => {
  const r = leadNow(f);
  return {
    glass: [{ key: 'bath', win: { ...BATH, h: 34 }, h: 18, level: 0.8, tint: '#b8b48e', sig: r.name, contents: [{ f: 'H+', phase: 'aq', n: r.acid, color: '#d44d3d', r: 1 }, { f: 'SO4^2-', phase: 'aq', n: Math.ceil(r.acid / 2), color: '#c9a93a', r: 1.7 }, { f: 'H2O', phase: 'aq', n: 14 - r.acid, color: '#6f9cc0', r: 1.1 }] }],
    key: { list: [{ color: '#d44d3d', f: 'H+', label: '$\\ce{H+}$' }, { color: '#c9a93a', f: 'SO4^2-', label: '$\\ce{SO4^{2-}}$' }, { color: WHITE, label: '$\\ce{PbSO4}$' }], x: 3, y: 53, w: 44 },
    rows: { x: 54, y: 20, w: 62, step: 10, size: 2.7, split: 0.62, list: [['Whole battery', `${r.V.toFixed(1)} V`], ['Density of the liquid', `$${r.d.toFixed(2)}\\,\\frac{\\text{g}}{\\text{mL}}$`], ['Water has', '$1.00\\,\\frac{\\text{g}}{\\text{mL}}$', INKS.text]] },
    lines: [['$\\ce{Pb + PbO2 + 2H2SO4 -> 2PbSO4 + 2H2O}$', 60, 60, 2.5, INKS.text, { maxW: 100 }]]
  };
}, {
  draw(ctx, F, f, b) { if (b.bodies) return; const r = leadNow(f); plates(ctx, F, [PB, '#5a3d2a'], { w: 4, h: 30 }); for (const x of [16, 33.6]) for (let i = 0; i < r.white; i++) rect(ctx, F, x + (i % 2) * 0.5, BATH.y + 5 + i * 1.95, 1.2, 1.6, WHITE); },
  build: (f, state, c) => rigOf(c, ({ M, L, piece, std }) => {
    const white = std({ color: WHITE, roughness: 0.95 }); const lead = std({ color: PB, roughness: 0.6, metalness: 0.7 }); const dioxide = std({ color: '#4a2f20', roughness: 0.9 }); const K = 118; const mats = [lead, dioxide];
    piece(BATH.x + BATH.w / 2, 0, BATH.y + 17, K, () => {
      [-0.093, 0.093].forEach((x, k) => { L.slab(lead, 0.016, 0.012, 0.092, x, 0.155, 0, 0.002); L.slab(lead, 0.016, 0.01, 0.092, x, 0.02, 0, 0.002); for (let i = 0; i < 5; i++) L.slab(lead, 0.014, 0.13, 0.004, x, 0.088, -0.042 + i * 0.021, 0.001); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) L.slab(mats[k], 0.01, 0.022, 0.015, x, 0.036 + j * 0.026, -0.0315 + i * 0.021, 0.002); L.slab(lead, 0.016, 0.045, 0.016, x, 0.18, -0.03, 0.002); L.rod(M.brass, [x, 0.2, -0.03], [x, 0.222, -0.03], 0.008, 14); });
    });
    const pale = [lead, dioxide].map(m => m.color.clone()); const show = fx => { const k = leadNow(fx).white / 16; mats.forEach((m, i) => { if (i) m.color.copy(pale[i]).lerp(white.color, k); }); lead.color.copy(pale[0]).lerp(white.color, k * 0.8); lead.metalness = 0.7 * (1 - k); };
    show(f); return { sync: show };
  })
}));

/* ------------------------------------------------------------------ twocans */

const HOURS = [0, 2, 4, 6];
export const twoCansFixture = (id, at, { title = 'Two cans, one load' } = {}) =>
  panelFixture('twocans', id, at, { clear: 54, title, cells: [{ dial: 'h', name: 'Hours', label: 'hours', lead: 12, labels: HOURS.map(String), x0: 3, x1: 62, y: 2, h: 6.6 }] });
registerFixture('twocans', panelHandler(f => {
  const h = HOURS[dialAt(f, 'h') - 1];
  return {
    graph: {
      x: 78, y: 13, w: 38, h: 28, xr: [0, 6.4], yr: [0.6, 1.7], xTicks: [0, 2, 4, 6], yTicks: [0.8, 1.2, 1.6], xLabel: 'Hours', yLabel: 'Volts', yLabelY: 10.4,
      curves: [{ pts: sample(dryV, 0, 6, 30), color: INKS.blue, lw: 0.5 }, { pts: sample(alkaliV, 0, 6, 30), color: INKS.amber, lw: 0.5 }], points: [{ x: h, y: dryV(h), color: INKS.blue, r: 1.1 }, { x: h, y: alkaliV(h), color: INKS.amber, r: 1.1 }]
    },
    lines: [['Dry cell', 17, 13.4, 2.2, INKS.blue], ['Alkaline cell', 47, 13.4, 2.2, INKS.amber], [`${dryV(h).toFixed(2)} V`, 17, 45.4, 2.8, INKS.blue], [`${alkaliV(h).toFixed(2)} V`, 47, 45.4, 2.8, INKS.amber],
      ['$\\ce{Zn(s) + 2MnO2(s) + 2NH4+(aq) -> Zn^{2+}(aq) + Mn2O3(s) + 2NH3(aq) + H2O(l)}$', 60, 53.4, 2, INKS.blue, { maxW: 114 }], ['$\\ce{Zn(s) + 2MnO2(s) -> ZnO(s) + Mn2O3(s)}$', 60, 60, 2.2, INKS.amber, { maxW: 100 }]]
  };
}, {
  live: false,
  draw(ctx, F, f, b) { if (b.bodies) return; for (const [x, skin, core] of [[17, '#7d8a94', '#2b2b2b'], [47, '#4a4c4d', '#7d8a94']]) { rect(ctx, F, x - 7, 18, 14, 23, skin); rect(ctx, F, x - 5.4, 19.4, 10.8, 20.2, '#3a2c22'); rect(ctx, F, x - 1.6, 17, 3.2, 21, core); rect(ctx, F, x - 2.4, 16, 4.8, 1.6, '#a8874a'); } },
  build: (f, state, c) => rigOf(c, ({ M, L, piece, std }) => {
    const zinc = std({ color: ZN, roughness: 0.42, metalness: 0.85 }); const jacket = std({ color: '#2f3336', roughness: 0.38, metalness: 0.75 }); const paper = std({ color: '#b9ad93', roughness: 0.95 }); const black = std({ color: '#1f1b18', roughness: 0.98 }); const carbon = std({ color: '#2a2b2c', roughness: 0.55, metalness: 0.2 }); const paste = std({ color: '#8b9196', roughness: 0.7, metalness: 0.3 });
    // Each can is cut away at the front, so the layers inside are seen.
    const half = (mat, pts) => { mat.side = THREE.DoubleSide; L.add(mat, new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 40, Math.PI * 0.3, Math.PI * 1.4), 0, 0, 0); };
    [[17, zinc, black, carbon], [47, jacket, black, paste]].forEach(([x, skin, mix, core], k) => piece(x, 0, 30, 150, () => {
      const shell = (mat, r, h, y = 0.004) => half(mat, [[r - 0.0016, y], [r, y], [r, y + h], [r - 0.0016, y + h], [r - 0.0016, y]]);
      shell(skin, 0.04, 0.12); shell(k ? mix : paper, 0.037, 0.114); if (k) shell(paper, 0.022, 0.112);
      L.lathe(skin, [[0, 0.001], [0.036, 0], [0.04, 0.004], [0, 0.006]], 0, 0, 0, { n: 40 }); half(k ? core : mix, [[0, 0.006], [k ? 0.019 : 0.034, 0.006], [k ? 0.019 : 0.034, 0.108], [0, 0.109]]);
      L.rod(k ? M.brass : core, [0, 0.008, 0], [0, 0.126, 0], k ? 0.0022 : 0.007, 18); L.lathe(M.steel, [[0, 0.126], [0.009, 0.126], [0.01, 0.129], [0.009, 0.133], [0, 0.134]], 0, 0, 0, { n: 24 }); L.lathe(M.gum, [[0.01, 0.118], [0.038, 0.118], [0.0385, 0.124], [0.01, 0.125]], 0, 0, 0, { n: 36 });
    }));
    return {};
  })
}));

/* ------------------------------------------------------------------ fuels */

export const fuelsFixture = (id, at, { title = 'Two fuels, one cell' } = {}) =>
  panelFixture('fuels', id, at, { clear: 56, title, cells: [{ dial: 'u', name: 'Fuel', labels: ['$\\ce{H2}$', '$\\ce{CH4}$'], plain: ['H2', 'CH4'], x0: 3, x1: 40, y: 2, h: 6.8 }] });
const FU = { l: { x: 5, y: 16, w: 13, h: 34 }, r: { x: 37, y: 16, w: 13, h: 34 } };
registerFixture('fuels', panelHandler(f => {
  const i = dialAt(f, 'u') - 1; const u = FUELS[i];
  return {
    glass: [{ key: 'fuel', name: 'fuel in', win: FU.l, h: 16, sealed: true, sig: u.f, contents: [{ f: u.f, phase: 'g', n: 9, color: i ? '#8d8f86' : '#e8e8e0', r: i ? 1.5 : 1 }] }, { key: 'air', name: '$\\ce{O2}$ in', win: FU.r, h: 16, sealed: true, contents: [{ f: 'O2', phase: 'g', n: 9, color: '#c8553d', r: 1.3 }] }],
    rows: { x: 58, y: 22, w: 58, step: 10.5, size: 2.6, split: 0.62, list: [['Free energy, for each mole of fuel', `$${u.G}$ kJ`], ['Electrons from each fuel molecule', i ? '?' : '2'], ['Greatest voltage', i ? '?' : '1.23 V']] },
    lines: [[u.eq, 60, 58, 2.7]]
  };
}, {
  draw(ctx, F, f, b) {
    if (b.bodies) return; rect(ctx, F, 19, 14, 3, 38, '#3a3c3d'); rect(ctx, F, 33, 14, 3, 38, '#3a3c3d'); rect(ctx, F, 22, 14, 11, 38, '#7a7466'); say(ctx, '$\\ce{H+}$', F.x(27.5), F.y(33), F.size(2.6, 5.4), { align: 'center', color: INKS.text, weight: 700 });
    ctx.strokeStyle = '#a8874a'; ctx.lineWidth = Math.max(1.5, F.len(0.35)); ctx.beginPath(); ctx.moveTo(F.x(20.5), F.y(14)); ctx.lineTo(F.x(20.5), F.y(11.4)); ctx.lineTo(F.x(34.5), F.y(11.4)); ctx.lineTo(F.x(34.5), F.y(14)); ctx.stroke(); ctx.lineWidth = 1;
    const t = (b.clock * 0.25) % 1; for (let i = 0; i < 4; i++) { ctx.fillStyle = INKS.amber; ctx.beginPath(); ctx.arc(F.x(20.5 + 14 * ((t + i / 4) % 1)), F.y(11.4), Math.max(1.8, F.len(0.6)), 0, Math.PI * 2); ctx.fill(); }
  },
  build: (f, state, c) => rigOf(c, ({ M, L, piece, std }) => {
    const graphite = std({ color: '#2c2d2e', roughness: 0.62, metalness: 0.25 }); const skin = std({ color: '#cfc7b2', roughness: 0.5 }); const cloth = std({ color: '#1c1c1c', roughness: 1 });
    // A real stack: two graphite blocks and end plates bolted either side of a membrane, with gas unions and a wire over the top.
    piece(27.5, 0, 33, 118, () => {
      for (const s of [-1, 1]) { L.slab(graphite, 0.022, 0.15, 0.2, s * 0.02, 0.08, 0, 0.002); L.slab(M.steel, 0.012, 0.16, 0.21, s * 0.038, 0.08, 0, 0.002); L.slab(cloth, 0.004, 0.12, 0.17, s * 0.0065, 0.08, 0, 0.0005); for (const y of [0.018, 0.142]) for (const z of [-0.09, 0, 0.09]) L.screw(M.nickel, 0.007, s * 0.044, y, z, [0, 0, -s * Math.PI / 2]); L.rod(M.brass, [s * 0.044, 0.12, 0.05], [s * 0.066, 0.12, 0.05], 0.008, 12); L.rod(M.brass, [s * 0.02, 0.155, -0.05], [s * 0.02, 0.18, -0.05], 0.004, 10); }
      L.slab(skin, 0.003, 0.158, 0.206, 0, 0.081, 0, 0.0004); L.bent(M.ink, [[-0.02, 0.178, -0.05], [-0.012, 0.21, -0.05], [0.012, 0.21, -0.05], [0.02, 0.178, -0.05]], 0.0028, 8, 16);
    });
    return {};
  })
}));

/* ------------------------------------------------------------------ lightcell */

export const lightCellFixture = (id, at, { title = 'Three cells and a lamp' } = {}) =>
  panelFixture('lightcell', id, at, { title, cells: [{ dial: 'lamp', name: 'Light', labels: LIGHTS.map(l => l.name), x0: 3, x1: 78, y: 2, h: 6.6 }] });
registerFixture('lightcell', panelHandler(f => {
  const L = LIGHTS[dialAt(f, 'lamp') - 1];
  return { lines: CELLS.flatMap((k, i) => { const x = 22 + i * 38; const v = lit(k, L); return [[`Cell ${k.id}`, x, 53, 2.5], [v ? `${v.toFixed(1)} V` : '0 V', x, 59.6, 3.2, v ? INKS.amber : INKS.dust]]; }) };
}, {
  live: true,
  draw(ctx, F, f, b) {
    const Lm = LIGHTS[dialAt(f, 'lamp') - 1];
    CELLS.forEach((k, i) => {
      const x = 22 + i * 38; const on = lit(k, Lm) > 0; const ph = (b.clock * 0.5) % 1;
      if (b.bodies) return;
      rect(ctx, F, x - 12, 36, 24, 3, ['#2b3550', '#4a2f28', '#cfd2cf'][i]); rect(ctx, F, x - 12, 39, 24, 6, '#4a4c4d'); for (let g = 0; g < 5; g++) rect(ctx, F, x - 10 + g * 4.8, 35.4, 0.5, 0.8, '#d8d8d4');
      ctx.strokeStyle = Lm.ink; ctx.lineWidth = Math.max(1.6, F.len(0.34)); const wave = [3.4, 2.5, 1.7][LIGHTS.indexOf(Lm)];
      for (const dx of [-6, 0, 6]) { ctx.beginPath(); for (let s = 0; s <= 30; s++) { const y = 14 + s * 0.68; const px = x + dx + Math.sin((y / wave - ph * 3) * Math.PI * 2) * 0.9; ctx[s ? 'lineTo' : 'moveTo'](F.x(px), F.y(y)); } ctx.stroke(); } ctx.lineWidth = 1;
      if (on) for (let e = 0; e < 4; e++) { const t = (ph + e / 4) % 1; ctx.fillStyle = INKS.amber; ctx.beginPath(); ctx.arc(F.x(x - 9 + e * 6), F.y(43.6 - t * 6), Math.max(1.8, F.len(0.7)), 0, Math.PI * 2); ctx.fill(); }
    });
  },
  build: (f, state, c) => rigOf(c, ({ M, L, piece, std }) => {
    const glow = std({ color: '#ffffff', emissive: LIGHTS[0].ink, emissiveIntensity: 1.6, roughness: 0.4 }); const faces = ['#1f2a47', '#3b231d', '#d3d6d2'].map((color, i) => std({ color, roughness: i === 2 ? 0.55 : 0.14, metalness: i === 2 ? 0 : 0.25 })); const frame = std({ color: '#8b8f91', roughness: 0.4, metalness: 0.85 });
    CELLS.forEach((k, i) => piece(22 + i * 38, 0, 33, 150, () => {
      L.slab(frame, 0.17, 0.012, 0.12, 0, 0.006, 0, 0.002); L.slab(faces[i], 0.156, 0.004, 0.106, 0, 0.0135, 0, 0.0005);
      for (let g = 0; g < 9; g++) L.slab(M.nickel, 0.0008, 0.0006, 0.1, -0.07 + g * 0.0175, 0.0158, 0, 0); for (const z of [-0.018, 0.018]) L.slab(M.nickel, 0.152, 0.0008, 0.0035, 0, 0.0159, z, 0);
      for (const s of [-1, 1]) { L.rod(M.brass, [s * 0.07, 0.012, 0.05], [s * 0.07, 0.03, 0.05], 0.0045, 12); L.bent(s > 0 ? M.gum : M.ink, [[s * 0.07, 0.027, 0.05], [s * 0.08, 0.03, 0.09], [s * 0.05, 0.004, 0.13]], 0.0022, 8, 16); }
    }));
    piece(60, 0, 15, 150, () => { for (const s of [-1, 1]) { L.slab(M.iron, 0.05, 0.01, 0.09, s * 0.33, 0.005, 0, 0.002); L.rod(M.steel, [s * 0.33, 0.01, 0], [s * 0.33, 0.2, 0], 0.006, 12); } L.rod(M.steel, [-0.33, 0.2, 0], [0.33, 0.2, 0], 0.007, 14); L.lathe(frame, [[0.02, 0], [0.026, 0.004], [0.026, 0.6], [0.02, 0.604]], -0.302, 0.17, 0, { n: 20, rot: [0, 0, -Math.PI / 2] }); L.rod(glow, [-0.28, 0.152, 0.006], [0.28, 0.152, 0.006], 0.011, 18); });
    const show = fx => glow.emissive.set(LIGHTS[dialAt(fx, 'lamp') - 1].ink); show(f); return { sync: show };
  })
}));
