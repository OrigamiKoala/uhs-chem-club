/**
 * kits/pot-weigh.js — the instruments that turn a mass into a formula (benches `q10-formula`, `q11-leftover`).
 *
 * THE WEIGHING STATION (fixture `station`): one piece of apparatus and a balance. `art` says which apparatus stands there:
 *   'crucible'  a crucible over a burner; gas leaves while the reading still falls
 *   'filter'    a funnel, its paper and the solid caught on it
 *   'syringe'   a gas syringe whose plunger stands at the volume read
 * `samples` is a list of `{ name, words, steps: [{ name, reads: [[label, text], ...], gas, fill, tint, parts }] }`. A dial picks the
 * sample when there are two or more, another the step. The key weighs what the dials say; every reading taken stays on the plate, so
 * two runs can be compared. `parts` (`[[species, count, phase], ...]`) draws what is on the pan as particles.
 *
 * THE COMBUSTION TRAIN (fixture `train`): the sample burns in oxygen; the gases pass one tube that holds back only water and a second
 * that holds back only carbon dioxide; each tube's gain in mass is read. `burnMasses` works the readings out from the sample's formula.
 *
 * THE FORMULA BUILDER (fixture `subs`): one dial per element, and the formula they make.
 *
 * THE BEND GRAPH (fixture `bend`): the mass of solid against the volume of solution added, one point per press. It rises while the
 * added ion is the one that runs out, then stays flat.
 */

import * as THREE from 'three';
import { rigOf, still } from './rig3d.js';
import { glassEdges } from '../../../three/labware.js';
import { box, poly } from './glass-shapes.js';
import { PLATE_COLORS } from '../../engine/plates.js';
import { addTourText } from '../tour.js';
import { addTourDemo, stageDemo } from '../tour-demo.js';
import { registerFixture } from './pot-registry.js';
import { frameOf, say } from './pot-draw.js';
import { dialAt } from './pot-read.js';
import { fineMass, parseFormula, pretty } from '../../engine/reactdata.js';
import { gateRun } from './commit-gate.js';
import { layoutPanel, inkOf, sketchOf } from './particle-panel.js';
import { paintRegroup, playClock } from './regroup-flat.js';

const { amber: AMBER, dust: DUST, steel: STEEL } = PLATE_COLORS;
/** The small labels beside a reading: `PLATE_COLORS.dim` is too dark to read at this size. */
const DIM = '#8f8778';
const DARK = '#100f0c';

/* ------------------------------------------------------------------
   WHAT IS READ
   ------------------------------------------------------------------ */

/** What the dry and wet solids on the pan and in the crucible look like: the colour of each substance. */
export const SOLID_TINT = {
  feso4Wet: '#7fa98c', feso4Part: '#b3c4b2', feso4Dry: '#dedbd0', salt: '#e6e0d2', agcl: '#d8d2dc', baso4: '#f0ece2',
  cu2o: '#8c3b26', cuo: '#26231f', copper: '#b8693a', fe3o4: '#1f1d1b', iron: '#8a8c8e',
  limestone: '#cdbf9f', limePart: '#d6cbb0', lime: '#ded6c0', cuoh2Wet: '#6f9fb8', cuoh2: '#7fb0c8', cuoh2Copper: '#9fb0a8'
};

/** The masses of water and carbon dioxide a sample gives when it burns completely, in grams. */
export function burnMasses(formula, grams) {
  const n = grams / fineMass(formula); const c = parseFormula(formula);
  return { h2o: ((c.H || 0) / 2) * n * fineMass('H2O'), co2: (c.C || 0) * n * fineMass('CO2') };
}

export function stationRead(state, fid) {
  const f = state.fixtures[fid]; const p = f.props;
  const si = f.dials.sample ? dialAt(state, fid, 'sample') - 1 : 0;
  const sample = p.samples[si];
  const ti = Math.min(sample.steps.length - 1, f.dials.step ? dialAt(state, fid, 'step') - 1 : 0);
  const took = (s, t) => state.recorder.rows.some(r => r.label === `${fid}|${s}|${t}`);
  return { f, si, ti, sample, step: sample.steps[ti], sig: `${fid}|${si}|${ti}`, ran: took(si, ti), took };
}
/** Whether every step of every sample has been weighed, or the first that has not. */
export function stationTodo(state, fid) {
  const { f, took } = stationRead(state, fid);
  for (let s = 0; s < f.props.samples.length; s++) for (let t = 0; t < f.props.samples[s].steps.length; t++) if (!took(s, t)) return { sample: f.props.samples[s], step: f.props.samples[s].steps[t] };
  return null;
}
export const trainRead = (state, fid) => { const f = state.fixtures[fid]; return { f, ran: state.recorder.rows.some(r => r.label === `${fid}|burn`), ...burnMasses(f.props.formula, f.props.grams) }; };
/** The counts the formula builder stands at. */
export const subsRead = (state, fid) => Object.fromEntries(state.fixtures[fid].props.elements.map(el => [el, dialAt(state, fid, el)]));
export const bendMass = (p, mL) => Math.min(mL, p.bendMl) * p.perMl;
export const bendRows = (state, fid) => state.recorder.rows.filter(r => r.label.startsWith(`${fid}|`)).map(r => ({ mL: r.x, g: r.y }));

/* ------------------------------------------------------------------
   SHARED DRAWING
   ------------------------------------------------------------------ */

const gatePart = (gate, gateMsg) => (gate ? { gate, gateMsg } : {});
/** One molecule, drawn at a place in fixture units; `u` is the size of one atom spacing. */
function molecule(ctx, F, f, x, y, u, alpha = 1) {
  paintRegroup(ctx, { atoms: sketchOf(f).map(([el, dx, dy]) => ({ el, x: F.x(x + dx * u), y: F.y(y + dy * u), r: F.len(u * (el === 'H' ? 0.32 : 0.45)), alpha })), hollows: [] }, { X: v => v, Y: v => v, L: v => v, ink: inkOf, ring: AMBER, edge: '#2e2a26' });
}
/* ------------------------------------------------------------------
   THE WEIGHING STATION
   ------------------------------------------------------------------ */

const ART_W = 26; const READ_W = 33;
/** The gas syringe across its space: where its barrel starts, how long the barrel is, how long its plunger. */
const SYRINGE = { x: 3, len: 10.5, rod: 11.4 };

export function stationFixture(id, at, { art, samples, sampleLabel = 'Sample', stepLabel = 'Step', runLabel = 'Weigh', title = 'Weighing station', body = 31, panelW = 34, gate = null, gateMsg = '' } = {}) {
  const dials = {}; const grab = {};
  const longest = samples.reduce((a, x) => (x.steps.length > a.steps.length ? x : a));
  if (samples.length > 1) { dials.sample = { min: 1, max: samples.length, step: 1, value: 1, label: sampleLabel, labels: samples.map(x => x.name) }; grab.sample = 3.4; }
  if (longest.steps.length > 1) { dials.step = { min: 1, max: longest.steps.length, step: 1, value: 1, label: stepLabel, labels: longest.steps.map(x => x.name) }; grab.step = 3.4; }
  const nd = Object.keys(dials).length;
  const parts = samples.some(x => x.steps.some(t => t.parts));
  const top = (nd ? 16 + (nd - 1) * 9.5 : 8.4) + 3.6;
  const w = ART_W + (parts ? panelW + 2 : 0) + READ_W + 7;
  return {
    id, kind: 'station', label: title, at: { ...at }, size: { w, h: Math.round((top + body + 8) * 10) / 10 }, dials, runLabel,
    props: { backdrop: true, live: true, art, samples, body, parts, panelW, ctop: top, ...gatePart(gate, gateMsg), ...(nd ? { grab, dialIndent: 5, rowPitch: 9.5 } : {}) }
  };
}

function runStation(state, fid) {
  const r = stationRead(state, fid);
  return gateRun(state, r.f) || { x: 1000 * (r.ti + 1), y: 1000 * (r.si + 1), label: r.sig };
}

const SOLID = '#d9d4c8';
/** The flat apparatus in a 26 x `h` space whose top-left is (x, y). */
const ART_FLAT = {
  crucible(ctx, F, x, y, h, step, t, ran) {
    const cx = x + 13; const foot = y + h;
    poly(ctx, F, [[cx - 9, foot], [cx - 6.4, y + h * 0.5]], null, STEEL, true); poly(ctx, F, [[cx + 9, foot], [cx + 6.4, y + h * 0.5]], null, STEEL, true);
    poly(ctx, F, [[cx - 8.4, y + h * 0.5], [cx + 8.4, y + h * 0.5]], null, STEEL, true);
    box(ctx, F, cx - 1.6, y + h * 0.74, 3.2, h * 0.26, '#5d4a2a', null); box(ctx, F, cx - 4, foot - 1.4, 8, 1.4, '#3a3732', null);
    if (step.hot !== false) { poly(ctx, F, [[cx - 1.5, y + h * 0.73], [cx - 2, y + h * 0.62], [cx, y + h * 0.52], [cx + 2, y + h * 0.62], [cx + 1.5, y + h * 0.73]], '#d8893a', null); }
    poly(ctx, F, [[cx - 6, y + h * 0.24], [cx + 6, y + h * 0.24], [cx + 3.8, y + h * 0.49], [cx - 3.8, y + h * 0.49]], '#8d887c', DUST);
    const lv = 0.2 + 0.7 * (step.fill ?? 0.7); const top = y + h * (0.48 - 0.21 * lv); const half = 3.8 + 2.2 * lv * 0.84;
    poly(ctx, F, [[cx - half + 0.4, top], [cx + half - 0.4, top], [cx + 3.4, y + h * 0.475], [cx - 3.4, y + h * 0.475]], step.tint || SOLID, null);
    if (step.gas) for (let i = 0; i < 3; i++) { const k = still() ? 0.3 + i * 0.25 : (t * 0.28 + i / 3) % 1; molecule(ctx, F, step.gas, cx - 3.6 + i * 3.6, y + h * 0.22 - k * h * 0.2, 1.15, 1 - k); }
  },
  filter(ctx, F, x, y, h, step) {
    const cx = x + 13;
    poly(ctx, F, [[cx - 9.5, y + 1], [cx + 9.5, y + 1], [cx + 1.2, y + h * 0.44], [cx + 1.2, y + h * 0.62], [cx - 1.2, y + h * 0.62], [cx - 1.2, y + h * 0.44]], DARK, STEEL);
    poly(ctx, F, [[cx - 7.6, y + 1.8], [cx + 7.6, y + 1.8], [cx, y + h * 0.42]], '#b8b09c', null);
    const k = 0.35 + 0.5 * (step.fill ?? 0.7); poly(ctx, F, [[cx - 7.6 * k, y + h * 0.42 - (h * 0.42 - 1.8) * k], [cx + 7.6 * k, y + h * 0.42 - (h * 0.42 - 1.8) * k], [cx, y + h * 0.41]], step.tint || '#f0ece2', null);
    poly(ctx, F, [[cx - 2.4, y + h * 0.5], [cx + 2.4, y + h * 0.5], [cx + 2.4, y + h * 0.62], [cx + 9, y + h], [cx - 9, y + h], [cx - 2.4, y + h * 0.62]], null, STEEL);
    poly(ctx, F, [[cx - 6.2, y + h * 0.83], [cx + 6.2, y + h * 0.83], [cx + 8.4, y + h - 0.5], [cx - 8.4, y + h - 0.5]], '#4b6072', null);
  },
  syringe(ctx, F, x, y, h, step) {
    const y0 = y + h * 0.36; const bh = h * 0.24; const { x: b0, len, rod } = SYRINGE; const px = x + b0 + len * Math.min(1, (step.mL ?? 0) / 100);
    box(ctx, F, x + b0, y0, len, bh, DARK, STEEL);
    box(ctx, F, x + b0 + 0.2, y0 + 0.4, Math.max(0, px - x - b0 - 0.2), bh - 0.8, '#4b5a63', null);
    box(ctx, F, px, y0 + 0.4, 1.3, bh - 0.8, '#7b6a4a', null); box(ctx, F, px + 1.3, y0 + bh / 2 - 0.5, rod - 2.3, 1, STEEL, null);
    box(ctx, F, px + rod - 1, y0 + 0.4, 1, bh - 0.8, STEEL, null); box(ctx, F, x + 0.4, y0 + bh / 2 - 0.5, 2.6, 1, STEEL, null);
    for (let m = 0; m <= 100; m += 20) { box(ctx, F, x + 3 + len * m / 100 - 0.08, y0 + bh, 0.16, 1.5, DIM, null); if (m % 50 === 0) say(ctx, String(m), F.x(x + 3 + len * m / 100), F.y(y0 + bh + 3.2), F.size(1.8, 5.4), { align: 'center', color: DIM }); }
    say(ctx, 'mL', F.x(x + 3 + len / 2), F.y(y0 + bh + 6.4), F.size(1.8, 5.4), { align: 'center', color: DIM });
  }
};

function paintStation(ctx, f, state, b) {
  const F = frameOf(b); const p = f.props; const r = stationRead(state, f.id);
  const y = p.ctop; const h = p.body;
  if (r.sample.words) say(ctx, r.sample.words, F.x(3), F.y(y - 2.4), F.size(2.2, 6.4), { color: DUST, weight: 700, maxW: F.len(f.size.w - 6) });
  if (!b.bodies) ART_FLAT[p.art](ctx, F, 1.5, y, h, r.step, b.clock || 0, r.ran);
  const px = ART_W + 3;
  if (p.parts) {
    box(ctx, F, px, y, p.panelW, h);
    if (r.ran && r.step.parts) {
      const L = layoutPanel(r.step.parts, p.panelW, h - 1.5);
      paintRegroup(ctx, { atoms: L.mols.flatMap(m => m.atoms).map(a => ({ ...a, x: F.x(px + a.x), y: F.y(y + 0.8 + a.y), r: F.len(a.r) })), hollows: [] }, { X: v => v, Y: v => v, L: v => v, ink: inkOf, ring: AMBER, edge: '#2e2a26' });
      for (const n of L.names) say(ctx, n.text, F.x(px + n.x), F.y(y + 0.8 + n.y), F.size(2.0, 6), { align: 'center', color: DUST, weight: 600, maxW: F.len(n.w) });
    }
  }
  const rx = px + (p.parts ? p.panelW + 2 : 0); const rw = f.size.w - rx - 2.5;
  box(ctx, F, rx, y, rw, h);
  const now = r.ran ? r.step.reads : r.step.reads.map(([k]) => [k, '']);
  now.forEach(([k, v], i) => {
    say(ctx, k, F.x(rx + 1.6), F.y(y + 2.6 + i * 7.4), F.size(1.9, 5.8), { color: DIM, maxW: F.len(rw - 3) });
    if (v) say(ctx, v, F.x(rx + 1.6), F.y(y + 6 + i * 7.4), F.size(2.9, 7.4), { color: AMBER, weight: 700, maxW: F.len(rw - 3) });
  });
  // The first reading of every step already taken, so runs can be compared.
  const list = r.sample.steps.map((s, i) => [s, r.took(r.si, i), i]).filter(x => x[1]);
  if (r.sample.steps.length > 1) {
    const y0 = y + 3 + now.length * 7.4;
    list.forEach(([s, , i], k) => {
      say(ctx, s.name, F.x(rx + 1.6), F.y(y0 + 1.4 + k * 3.3), F.size(1.8, 5.6), { color: i === r.ti ? AMBER : DUST, maxW: F.len(rw * 0.58) });
      say(ctx, s.reads[0][1], F.x(rx + rw - 1.6), F.y(y0 + 1.4 + k * 3.3), F.size(1.8, 5.6), { align: 'right', color: i === r.ti ? AMBER : DUST, weight: 700, maxW: F.len(rw * 0.38) });
    });
  }
}

const HALF = Math.PI / 2;
const ART_SOLID = {
  crucible: ({ s, M, L, piece, std }, y, h) => {
    const cx = 14.5, cy = y + h * 0.55, K = 80, fill = std({ color: SOLID, roughness: 0.95 });
    const outer = std({ color: '#5f7fc4', emissive: '#3a5fb8', emissiveIntensity: 0.7, transparent: true, opacity: 0.3, depthWrite: false }), inner = std({ color: '#a9cdf0', emissive: '#7fb4ee', emissiveIntensity: 1.1, transparent: true, opacity: 0.6, depthWrite: false });
    // A tripod and a pipeclay triangle, the burner under them with its hose, the crucible sitting in the triangle.
    piece(cx, 0, cy, K, () => {
      L.tripod(0.168, 0.075, { gauze: false }); L.bunsen({ h: 0.094, hose: [[0.012, 0.012, -0.09], [0.03, 0.007, -0.12], [0.075, 0.007, -0.125], [0.12, 0.007, -0.1]] });
      for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3, p = k => [Math.cos(a) * 0.026 - Math.sin(a) * k, 0.171, Math.sin(a) * 0.026 + Math.cos(a) * k]; L.rod(M.nickel, p(-0.082), p(0.082), 0.0011, 6); L.rod(M.bisque, p(-0.042), p(0.042), 0.0042, 14); }
      L.at(0, 0.152, 0, () => L.crucible(0.076, { level: 0.6 }));
    });
    const fl = piece(cx, 0.096 * K, cy, K, () => { L.lathe(outer, [[0.0066, 0], [0.0125, 0.014], [0.0135, 0.026], [0.009, 0.044], [0.003, 0.058], [0, 0.062]], 0, 0, 0, { n: 20 }); L.lathe(inner, [[0.0055, 0], [0.0062, 0.008], [0.003, 0.022], [0, 0.028]], 0, 0, 0, { n: 16 }); });
    const pile = piece(cx, 0.168 * K, cy, K, () => { L.lathe(fill, [[0.0262, 0], [0.04, 0.03], [0.036, 0.035], [0.022, 0.041], [0.009, 0.045], [0, 0.044]], 0, 0, 0, { n: 19 }); for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 0.034 * Math.sqrt((i * 0.618) % 1), e = 0.002 + (i % 4) * 0.0009; L.slab(fill, e, e, e, Math.cos(a) * d, 0.0445 - d * 0.22, Math.sin(a) * d, 0.0004, [a, i, a * 3]); } });
    const steam = [0, 1, 2].map(i => { const m = glassEdges(std({ color: '#c9ccd0', transparent: true, opacity: 0.3, depthWrite: false, roughness: 1 }), { clear: 0.13, edge: 0 }); return { g: piece(cx, 0.23 * K, cy, K, () => { for (let j = 0; j < 7; j++) L.ball(m, 0.012 + (j % 3) * 0.004, Math.cos(j * 2.1 + i) * 0.01, j * 0.006, Math.sin(j * 2.1 + i) * 0.01); }) }; });   // thickest through its middle, nothing at its edge
    let gas = false, t = 0; const y0 = steam[0].g.position.y;
    return {
      show(step) { fill.color.set(step.tint || SOLID); const q = 0.78 + 0.22 * (step.fill ?? 0.7); pile.scale.set(K * s * q, K * s * (0.35 + 0.65 * (step.fill ?? 0.7)), K * s * q); gas = Boolean(step.gas); fl.visible = step.hot !== false; },
      tick(dt, quiet) { if (!quiet) t += dt; fl.scale.y = K * s * (1 + 0.05 * Math.sin(t * 23) + 0.04 * Math.sin(t * 37)); steam.forEach(({ g }, i) => { const k = (t * 0.28 + i / 3) % 1; g.visible = gas; g.position.y = y0 + k * 12 * s; g.rotation.y = t * 0.6 + i; g.scale.setScalar(K * s * (0.5 + k * 1.2) * Math.min(1, (1 - k) * 4)); }); }
    };
  },
  filter: ({ s, M, L, piece, std }, y, h) => {
    // A flask under a funnel held in a ring; the paper folded in it, and on the paper what was caught.
    const cx = 14.5, cy = y + h * 0.55, K = 90, fill = std({ color: '#f0ece2', roughness: 0.92 });
    piece(cx, 0, cy, K, () => { L.open('conical', 0.17, { of: M.pale, level: 0.2, n: 30 }); L.at(0, 0.108, 0, () => L.funnel(0.078, { paper: true, long: 0.075 })); });
    piece(cx, 0, cy - 0.105 * K, K, () => { L.stand(0.31, { w: 0.15, d: 0.21 }); L.ringArm(0.212, 0.105, 0.036); });
    const pile = piece(cx, 0.187 * K, cy, K, () => { L.lathe(fill, [[0.001, 0], [0.047, 0.049], [0.04, 0.0525], [0.021, 0.051], [0.008, 0.054], [0, 0.0535]], 0, 0, 0, { n: 21 }); for (let i = 0; i < 30; i++) { const a = i * 2.4, d = 0.04 * Math.sqrt((i * 0.618) % 1), e = 0.0018 + (i % 3) * 0.001; L.slab(fill, e, e, e, Math.cos(a) * d, 0.0535, Math.sin(a) * d, 0.0004, [a, i, a * 3]); } });
    return { show(step) { fill.color.set(step.tint || '#f0ece2'); pile.scale.setScalar(K * s * (0.55 + 0.45 * (step.fill ?? 0.7))); } };
  },
  syringe: ({ s, M, L, piece, std }, y, h) => {
    // A glass syringe lying in two clamps. Its plunger is one stiff piece, ground glass with a thumb plate, and moves out as the gas comes in.
    const cy = y + h * 0.48, K = 80, up = 8, Y = up / K, LEN = SYRINGE.len / K, R = 2.8 / K, x0 = SYRINGE.x + 1.5, gasOf = std({ color: '#9fb4c0', transparent: true, opacity: 0.2, depthWrite: false }), ground = std({ color: '#d5dcdc', roughness: 0.75, transparent: true, opacity: 0.72 });
    piece(x0, 0, cy, K, () => {
      L.at(0, Y, 0, { rot: [0, 0, -HALF] }, () => {
        L.lathe(M.glass, L.soft([[0.0045, -0.032], [0.0055, -0.004], [R * 0.5, 0], [R, 0.004], [R, LEN + 0.012], [R * 1.42, LEN + 0.014], [R * 1.42, LEN + 0.018], [R, LEN + 0.02]], 0.003), 0, 0, 0, { n: 34 }); L.scale(R, 0.004, 0.004 + LEN - 0.004, 20, { t: 0.0008, face: Math.PI });
        L.bent(M.gum, [[0, -0.02, 0], [0, -0.034, 0], [-0.0, -0.043, 0.012], [0.03, -0.045, 0.03], [Y - 0.007, -0.03, 0.06]], 0.0072, 10, 26);
      });
      for (const x of [LEN * 0.2, LEN * 0.82]) L.at(x, 0, -0.085, () => { L.stand(Y + 0.06, { w: 0.075, d: 0.15 }); L.slab(M.iron, 0.024, 0.03, 0.026, 0, Y, 0.001, 0.003); L.rod(M.nickel, [0, Y, 0.012], [0, Y, 0.085 - R - 0.008], 0.0045, 10); for (const q of [-1, 1]) L.bent(M.iron, [[0, Y + q * 0.007, 0.085 - R - 0.012], [0, Y + q * (R + 0.008), 0.085 - R * 0.6], [0, Y + q * (R + 0.005), 0.085], [0, Y + q * R * 0.6, 0.085 + R * 0.92]], 0.0036, 8, 16); });
    });
    const gas = piece(x0, up, cy, K, () => L.rod(gasOf, [0, 0, 0], [1, 0, 0], R * 0.93, 26));
    const plunger = piece(x0, up, cy, K, () => L.at(0, 0, 0, { rot: [0, 0, -HALF] }, () => { const e = SYRINGE.rod / K; L.lathe(ground, L.soft([[0, 0], [R * 0.95, 0], [R * 0.95, 0.018], [R * 0.4, 0.024], [R * 0.4, e - 0.006], [R * 1.0, e - 0.004], [R * 1.0, e], [0, e]], 0.002), 0, 0, 0, { n: 30 }); }));
    const at0 = plunger.position.x;
    return { show(step) { const g = LEN * Math.min(1, (step.mL ?? 0) / 100); gas.visible = g > 0; gas.scale.x = Math.max(1e-4, g) * K * s; plunger.position.x = at0 + g * K * s; } };
  }
};

function dressStation(f, state, c) {
  return rigOf(c, kit => {
    const live = ART_SOLID[f.props.art](kit, f.props.ctop, f.props.body);
    live.show(stationRead(state, f.id).step);
    return { sync: (fx, st) => live.show(stationRead(st, fx.id).step), tick: live.tick };
  });
}
registerFixture('station', { paint: paintStation, run: runStation, dress3d: dressStation });

/* ------------------------------------------------------------------
   THE COMBUSTION TRAIN
   ------------------------------------------------------------------ */

export function trainFixture(id, at, { formula, grams, name = 'Sample', title = 'Combustion train', w = 118 } = {}) {
  return { id, kind: 'train', label: title, at: { ...at }, size: { w, h: 51 }, dials: {}, runLabel: 'Burn', props: { backdrop: true, live: true, formula, grams, name, ctop: 8.4 } };
}
const runTrain = (state, fid) => { const r = trainRead(state, fid); return { x: Math.round(r.h2o * 1e4) / 1e4, y: Math.round(r.co2 * 1e4) / 1e4, label: `${fid}|burn` }; };

const TRAIN = { fire: 18, h2o: 59, co2: 95, pipe: 21 };
function paintTrain(ctx, f, state, b) {
  const F = frameOf(b); const r = trainRead(state, f.id); const y = TRAIN.pipe;
  if (!b.bodies) {
    box(ctx, F, 1.5, y - 0.6, f.size.w - 5, 1.2, '#2b2f31', STEEL);
    box(ctx, F, 6, y - 7, 25, 14, '#3a2d26', STEEL); box(ctx, F, 9, y - 3.4, 19, 6.8, DARK, STEEL);
    for (const [x, tint] of [[TRAIN.h2o, '#54616b'], [TRAIN.co2, '#6b6250']]) { box(ctx, F, x - 11, y - 5, 22, 10, DARK, STEEL); ctx.fillStyle = tint; for (let i = 0; i < 40; i++) ctx.fillRect(F.x(x - 10 + (i * 7.3) % 19.4), F.y(y - 4.2 + (i * 3.1) % 7.8), F.len(0.8), F.len(0.8)); }
  }
  // What happens to the gases: water stops in the first tube, carbon dioxide passes it and stops in the second.
  if (r.ran) {
    const t = playClock(`train|${f.id}`, `${f.id}|burn`, b.clock || 0); const end = still();
    for (let i = 0; i < 6; i++) {
      const wet = i % 2 === 0; const goal = (wet ? TRAIN.h2o : TRAIN.co2) + (i - 2.5) * 2.6; const from = TRAIN.fire + 8; const k = end ? 1 : Math.max(0, Math.min(1, (t - i * 0.35) / (wet ? 1.8 : 3)));
      molecule(ctx, F, wet ? 'H2O' : 'CO2', from + (goal - from) * k, y + (k >= 1 ? ((i >> 1) - 1) * 2.4 : 0), 1.25);
    }
  } else { ctx.fillStyle = SOLID; ctx.fillRect(F.x(14), F.y(y + 1.6), F.len(9), F.len(1.4)); }
  const label = (x, a, q, v) => {
    say(ctx, a, F.x(x), F.y(y + 11), F.size(2.2, 6.2), { align: 'center', color: DUST, weight: 700, maxW: F.len(33) });
    say(ctx, q, F.x(x), F.y(y + 14.6), F.size(1.9, 5.8), { align: 'center', color: DIM, maxW: F.len(33) });
    if (v) say(ctx, v, F.x(x), F.y(y + 18.4), F.size(3, 7.6), { align: 'center', color: AMBER, weight: 700, maxW: F.len(33) });
  };
  label(TRAIN.fire, f.props.name, 'Mass burned in O₂', `${f.props.grams.toFixed(3)} g`);
  label(TRAIN.h2o, 'Holds back H₂O', 'Mass gained', r.ran ? `${r.h2o.toFixed(3)} g` : '');
  label(TRAIN.co2, 'Holds back CO₂', 'Mass gained', r.ran ? `${r.co2.toFixed(3)} g` : '');
}
function dressTrain(f, state, c) {
  return rigOf(c, ({ M, L, piece, std, own }) => {
    const y = TRAIN.pipe, K = 100, U = 8 / K, clay = [std({ color: '#7d6450', roughness: 0.95 }), std({ color: '#8d735c', roughness: 0.95 }), std({ color: '#665040', roughness: 0.95 })], hot = std({ color: '#3b241a', emissive: '#d2581c', emissiveIntensity: 0, roughness: 0.9 }), wire = std({ color: '#4a4744', emissive: '#e0601c', emissiveIntensity: 0, roughness: 0.5, metalness: 0.5 }), solid = std({ color: SOLID, roughness: 0.95 });
    // THE FURNACE: firebrick laid in courses, in a corset of angle iron, a wound heating wire round the tube's bed.
    piece(TRAIN.fire, 0, y, K, () => {
      const course = (y0, z, d, n, shift) => { const w = 0.24 / n; for (let i = 0; i < n + shift; i++) { const a = Math.max(-0.12, -0.12 + (i - shift / 2) * w), b = Math.min(0.12, -0.12 + (i + 1 - shift / 2) * w); L.slab(clay[(i * 5 + Math.round(y0 * 300) + (z > 0 ? 1 : 0)) % 3], b - a - 0.0016, 0.0288, d, (a + b) / 2, y0 + 0.015, z + ((i * 7) % 3 - 1) * 0.0005, 0.0022); } };
      course(0, 0.0275, 0.0535, 4, 0); course(0, -0.0275, 0.0535, 4, 0); for (const q of [-1, 1]) for (let i = 0; i < 3; i++) course(0.031 + i * 0.0302, q * 0.044, 0.022, 4, (i + 1) % 2);
      for (const a of [-1, 1]) { for (const b of [-1, 1]) { L.slab(M.iron, 0.016, 0.126, 0.0022, a * 0.1135, 0.063, b * 0.0562, 0.0006); L.slab(M.iron, 0.0022, 0.126, 0.016, a * 0.1216, 0.063, b * 0.0493, 0.0006); L.lathe(M.iron, [[0.0048, 0], [0.0048, 0.004], [0, 0.0042]], a * 0.112, 0.1, b * 0.0572, { n: 6, rot: [b * HALF, 0, 0] }); L.lathe(M.iron, [[0.0048, 0], [0.0048, 0.004], [0, 0.0042]], a * 0.112, 0.02, b * 0.0572, { n: 6, rot: [b * HALF, 0, 0] }); } L.rod(M.iron, [a * 0.112, 0.128, -0.056], [a * 0.112, 0.128, 0.056], 0.0024, 8); }
      L.slab(hot, 0.2, 0.004, 0.062, 0, 0.033, 0, 0); const coil = []; for (let i = 0; i <= 260; i++) { const a = i / 260, w = a * Math.PI * 2 * 15; coil.push([-0.095 + 0.19 * a, 0.0505 + Math.cos(w) * 0.0045, Math.sin(w) * 0.026]); } L.bent(wire, coil, 0.0014, 5, 420);
      L.at(0, U, 0, { rot: [0, 0, -HALF] }, () => { L.lathe(M.glass, L.soft([[0.007, -0.168], [0.007, -0.152], [0.024, -0.142], [0.024, 0.142], [0.007, 0.152], [0.007, 0.168]], 0.006), 0, 0, 0, { n: 32 }); });
      // The boat, and the sample in it.
      L.slab(M.china, 0.08, 0.0018, 0.022, 0, U - 0.0215, 0, 0.0006); for (const q of [-1, 1]) { L.slab(M.china, 0.08, 0.011, 0.0018, 0, U - 0.0165, q * 0.0118, 0.0006, [q * 0.24, 0, 0]); L.slab(M.china, 0.0018, 0.011, 0.024, q * 0.04, U - 0.0165, 0, 0.0006, [0, 0, -q * 0.24]); }
    });
    const sample = piece(TRAIN.fire, 0, y, K, () => { L.slab(solid, 0.07, 0.006, 0.019, 0, U - 0.0165, 0, 0.0025); for (let i = 0; i < 60; i++) { const e = 0.0016 + (i % 4) * 0.0007; L.slab(solid, e, e, e, ((i * 0.618) % 1 - 0.5) * 0.066, U - 0.0132, ((i * 0.324) % 1 - 0.5) * 0.016, 0, [i, i * 2, i * 3]); } });
    // THE TWO ABSORPTION TUBES, packed with grains between plugs of glass wool, on their cradles, a bung in each end.
    for (const [n, [x, tint]] of [[TRAIN.h2o, '#c9d2d6'], [TRAIN.co2, '#b7a27a']].entries()) piece(x, 0, y, K, g => {
      L.at(0, U, 0, { rot: [0, 0, -HALF] }, () => { L.lathe(M.glass, L.soft([[0.03, -0.112], [0.0315, -0.11], [0.03, -0.106], [0.03, 0.106], [0.0315, 0.11], [0.03, 0.112]], 0.002), 0, 0, 0, { n: 36 }); });
      for (const q of [-1, 1]) {
        L.lathe(M.gum, L.soft([[0, -0.012], [0.0275, -0.012], [0.0312, 0.012], [0, 0.012]], 0.0015), q * 0.112, U, 0, { n: 30, rot: [0, 0, -q * HALF] }); L.lathe(M.sheet, L.soft([[0, 0], [0.028, 0], [0.028, 0.012], [0, 0.012]], 0.004), q * 0.087, U, 0, { n: 22, rot: [0, 0, -q * HALF] });
        L.slab(M.iron, 0.03, 0.006, 0.074, q * 0.07, 0.003, 0, 0.0018); L.rod(M.nickel, [q * 0.07, 0.006, 0], [q * 0.07, U - 0.034, 0], 0.0042, 14); L.bent(M.iron, [[q * 0.07, U - 0.009, -0.0335], [q * 0.07, U - 0.0245, -0.0235], [q * 0.07, U - 0.0335, 0], [q * 0.07, U - 0.0245, 0.0235], [q * 0.07, U - 0.009, 0.0335]], 0.0032, 8, 24);
      }
      const N = 520, grains = new THREE.InstancedMesh(own(new THREE.IcosahedronGeometry(0.0041, 0)), std({ color: tint, roughness: 0.9 }), N), m4 = new THREE.Matrix4(), e = new THREE.Euler(), q4 = new THREE.Quaternion(), pos = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
      for (let i = 0; i < N; i++) { const a = i * 2.39996, r = 0.0248 * Math.sqrt((i * 0.754877) % 1); pos.set(-0.079 + ((i * 0.569840 + n * 0.3) % 1) * 0.158, U + Math.min(0.018, Math.sin(a) * r), Math.cos(a) * r); m4.compose(pos, q4.setFromEuler(e.set(i, i * 1.7, i * 0.6)), sc.set(0.7 + (i % 5) * 0.13, 0.7 + (i % 3) * 0.2, 0.75 + (i % 4) * 0.14)); grains.setMatrixAt(i, m4); grains.setColorAt(i, col.setScalar(0.72 + ((i * 0.41) % 1) * 0.28)); }
      grains.computeBoundingSphere(); g.add(grains);
    });
    // The joins: glass butted to glass inside a sleeve of hose.
    piece(0, 0, y, K, () => { for (const [a, b] of [[0.015, 0.03], [0.33, 0.49], [0.69, 0.85], [1.05, 1.13]]) { L.rod(M.glass, [a, U, 0], [b, U, 0], 0.0058, 16); } for (const a of [0.41, 0.77]) L.lathe(M.gum, L.soft([[0.006, -0.03], [0.0088, -0.03], [0.0088, 0.03], [0.006, 0.03]], 0.001), a, U, 0, { n: 18, rot: [0, 0, HALF] }); });
    let ran = false, k = 0; const set = st => { ran = trainRead(st, f.id).ran; sample.visible = !ran; }; set(state);
    return { sync: (fx, st) => set(st), tick(dt, quiet) { k = quiet ? Number(ran) : Math.min(1, Math.max(0, k + (ran ? dt : -dt))); hot.emissiveIntensity = 0.9 * k; wire.emissiveIntensity = 1.8 * k; } };
  });
}
registerFixture('train', { paint: paintTrain, run: runTrain, dress3d: dressTrain });

/* ------------------------------------------------------------------
   THE FORMULA BUILDER
   ------------------------------------------------------------------ */

export function subsFixture(id, at, { elements, max = 12, title = 'Formula', w = 46 } = {}) {
  const dials = Object.fromEntries(elements.map(el => [el, { min: 0, max, step: 1, value: 0, label: el }]));
  return { id, kind: 'subs', label: title, at: { ...at }, size: { w, h: 16 + elements.length * 9.5 + 3 }, dials, noRun: true, props: { backdrop: true, elements, rowPitch: 9.5, grab: Object.fromEntries(elements.map(el => [el, 3.4])), dialIndent: 5 } };
}
/** `{C: 3, H: 8}` as printed: `C₃H₈`; an element at 0 is left out. */
export const formulaOf = n => pretty(Object.entries(n).filter(([, k]) => k > 0).map(([el, k]) => `${el}${k > 1 ? k : ''}`).join(''));
registerFixture('subs', {
  paint(ctx, f, state, b) {
    const F = frameOf(b);
    say(ctx, formulaOf(subsRead(state, f.id)) || '–', F.x(f.size.w / 2), F.y(f.size.h - 5.4), F.size(4, 9), { align: 'center', color: AMBER, weight: 700, maxW: F.len(f.size.w - 5) });
  }
});

/* ------------------------------------------------------------------
   THE BEND GRAPH (flat at 3D On too: a graph is flat)
   ------------------------------------------------------------------ */

export function bendFixture(id, at, { bendMl, perMl, maxMl = 50, stepMl = 10, maxG = 0.8, dialLabel = 'Added', yName = 'Mass of dry solid (g)', xName = 'Volume added (mL)', title = 'Solid collected', w = 92, h = 66 } = {}) {
  const n = Math.round(maxMl / stepMl);
  return {
    id, kind: 'bend', label: title, at: { ...at }, size: { w, h }, runLabel: 'Collect',
    dials: { add: { min: 1, max: n, step: 1, value: 1, label: dialLabel, labels: Array.from({ length: n }, (_, i) => `${(i + 1) * stepMl} mL`) } },
    props: { backdrop: true, bendMl, perMl, maxMl, stepMl, maxG, yName, xName, grab: { add: 3.4 }, dialIndent: 5, ctop: 18 }
  };
}
registerFixture('bend', {
  run(state, fid) { const p = state.fixtures[fid].props; const mL = dialAt(state, fid, 'add') * p.stepMl; return { x: mL, y: Math.round(bendMass(p, mL) * 1e3) / 1e3, label: `${fid}|${mL}` }; },
  paint(ctx, f, state, b) {
    const F = frameOf(b); const p = f.props; const x0 = 13; const y0 = p.ctop; const gw = f.size.w - x0 - 4; const gh = f.size.h - y0 - 16;
    const X = v => F.x(x0 + gw * v / p.maxMl); const Y = v => F.y(y0 + gh * (1 - v / p.maxG));
    box(ctx, F, x0, y0, gw, gh);
    ctx.strokeStyle = '#2b2822'; ctx.beginPath();
    for (let v = 2; v < p.maxMl; v += 2) if (v % 10) { ctx.moveTo(X(v), Y(0)); ctx.lineTo(X(v), Y(0) - F.len(1)); }
    for (let v = 10; v < p.maxMl; v += 10) { ctx.moveTo(X(v), Y(0)); ctx.lineTo(X(v), Y(p.maxG)); }
    for (let v = 0.2; v < p.maxG - 0.01; v += 0.2) { ctx.moveTo(X(0), Y(v)); ctx.lineTo(X(p.maxMl), Y(v)); }
    ctx.stroke();
    for (let v = 0; v <= p.maxMl; v += 10) say(ctx, String(v), X(v), F.y(y0 + gh + 2.4), F.size(2, 5.8), { align: 'center', color: DIM });
    for (let v = 0; v <= p.maxG + 0.01; v += 0.2) say(ctx, v.toFixed(1), F.x(x0 - 1.2), Y(v), F.size(2, 5.8), { align: 'right', color: DIM });
    say(ctx, p.yName, F.x(x0 + 1.4), F.y(y0 - 2), F.size(2, 6), { color: DUST }); say(ctx, p.xName, F.x(x0 + gw / 2), F.y(y0 + gh + 5.6), F.size(2, 6), { align: 'center', color: DUST });
    const rows = bendRows(state, f.id);
    const line = (a, z, dash) => { ctx.strokeStyle = STEEL; ctx.setLineDash(dash ? [F.len(1), F.len(0.8)] : []); ctx.beginPath(); ctx.moveTo(X(a[0]), Y(a[1])); ctx.lineTo(X(z[0]), Y(z[1])); ctx.stroke(); ctx.setLineDash([]); };
    // Two points on the rise fix its line; two on the flat part fix the other. Each is drawn on as far as the graph goes.
    const rise = new Set(rows.filter(r => r.mL < p.bendMl).map(r => r.mL)); const flat = new Set(rows.filter(r => r.mL >= p.bendMl).map(r => r.mL));
    if (rise.size > 1) line([0, 0], [Math.min(p.maxMl, p.maxG / p.perMl), Math.min(p.maxG, p.maxMl * p.perMl)], true);
    if (flat.size > 1) line([0, p.bendMl * p.perMl], [p.maxMl, p.bendMl * p.perMl], true);
    for (const r of rows) { ctx.fillStyle = AMBER; ctx.beginPath(); ctx.arc(X(r.mL), Y(r.g), F.len(1), 0, Math.PI * 2); ctx.fill(); }
    const last = rows.find(r => r.mL === dialAt(state, f.id, 'add') * p.stepMl);
    say(ctx, last ? `${last.g.toFixed(3)} g` : '', F.x(3), F.y(f.size.h - 4.6), F.size(2.8, 7), { color: AMBER, weight: 700 });
  }
});

/* ------------------------------------------------------------------
   TOUR WORDS
   ------------------------------------------------------------------ */

const FORMULA = () => import('../../quests/unit07/q10-formula.js');
const LEFTOVER = () => import('../../quests/unit07/q11-leftover.js');
/** Only the dials and the key of the tool, never a card or a typed figure. */
const toolOnly = a => a.run || a.setDial;
addTourDemo('pot:fx_station', () => stageDemo(FORMULA, 4, { max: 4, keep: toolOnly }));
addTourDemo('pot:fx_train', () => stageDemo(FORMULA, 0, { keep: a => a.run }));
addTourDemo('pot:fx_bend', () => stageDemo(LEFTOVER, 5, { max: 4, keep: toolOnly }));
/** The counts are set to 2 and 2, which is no stage's answer. */
addTourDemo('pot:fx_subs', async () => {
  const d = await stageDemo(FORMULA, 0, { keep: a => a.setDial });
  return { ...d, steps: d.steps.map(s => ({ ...s, action: { setDial: { ...s.action.setDial, value: 2 } } })) };
});
addTourText({
  'pot:station': {
    title: 'Weighing station', dials: false,
    text: f => { const names = Object.values(f.dials).map(d => `"${d.label}"`).join(' and '); return `${names ? `Set ${names}, then press` : 'Press'} "${f.runLabel}" to take a reading. Earlier readings stay in the list.`; }
  },
  'pot:train': { title: 'Combustion train', text: 'Press "Burn" to burn the sample in oxygen. Each tube is weighed before and after, and its gain in mass is shown.' },
  'pot:subs': { title: 'Formula', dials: false, text: 'Set how many atoms of each element are in the formula.' },
  'pot:bend': { title: 'Solid collected', dials: false, text: 'Choose a volume and press "Collect". Each press adds one point to the graph.' }
}, {});
