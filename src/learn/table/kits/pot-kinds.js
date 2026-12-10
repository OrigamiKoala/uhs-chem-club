/**
 * kits/pot-kinds.js — the instruments and pieces of Kettle's q8-kinds, registered on the pot kit (`pot-registry.js`).
 *
 *   THE VESSEL (`kvessel`)             a 3D glass flask carrying one reaction; placed on the particle view's test plate to inspect,
 *                                      then sorted into a tray.
 *   THE WINDOW (fixture `kwindow`)     one reaction at a time, drawn as the atoms each side holds. Three modes:
 *                                        pieces     what joins and what splits (synthesis, decomposition)
 *                                        proton     the hydrogen ion that passes from one molecule to another (acid-base), tinted amber
 *                                        electrons  the electrons that leave one atom and fly across to another (oxidation, reduction)
 *   THE OXIDATION WALKTHROUGH (`oxwalk`) step-by-step (1-4) interactive worked example showing how to calculate an oxidation number.
 *   THE BURNER (fixture `burner`)      a fuel seat + a 3D glass combustion chamber showing CH4 + O2 flying around, igniting in a flame,
 *                                      and forming CO2 flying around + H2O droplets/condensation.
 *   THE GAS RIG (fixture `gasrig`)     a gas jar on a seat; pressing "Test" runs all four gas tests at once (no dial).
 *   THE KINDS BOARD (fixture `kboard`) reaction cards (`rxn`, clicked to label) paired with a clickable Reaction Types panel (`klook`).
 *
 * Every reading is a planner's answer (`engine/reactdata-kinds.js`, `engine/reactdata.js`): a painter prints it and decides nothing.
 */

import * as THREE from 'three';
import { PLATE_COLORS } from '../../engine/plates.js';
import { addTourText } from '../tour.js';
import { registerFixture, registerPiece } from './pot-registry.js';
import { frameOf, topOf, say, slab } from './pot-draw.js';
import { seatedIn, dialAt } from './pot-read.js';
import { contentTop } from './heat-draw.js';
import { buildLabContainer3d } from './pot-props3d.js';
import { regroupScene, paintRegroup, playClock } from './regroup-flat.js';
import { parseEquation, parseFormula, pretty, chargeText, equationText } from '../../engine/reactdata.js';
import {
  KINDS, KIND_LABEL, GAS_TEST_ORDER, GAS_TESTS, oxNumbers, electronFlow, protonTransfer, kindsFull, oxygenOf, gasTest, burnPlan
} from '../../engine/reactdata-kinds.js';

const AMBER = PLATE_COLORS.amber;
const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const TEXT = PLATE_COLORS.text;

const EQ = new Map();
export const equationOf = text => { if (!EQ.has(text)) EQ.set(text, parseEquation(text)); return EQ.get(text); };
const sgn = v => (v > 0 ? `+${v}` : String(v).replace('-', '−'));

/* ------------------------------------------------------------------
   ATOMS AS DRAWN: a species is a small cluster of discs
   ------------------------------------------------------------------ */

const ATOM_INK = { H: '#d8d2c4', C: '#4a4640', O: '#a0522d', N: '#6f8fb0', Cl: '#c9b66a', Na: '#b4ab97', Mg: '#8b8576', Ca: '#cfc8b8', S: '#c9b66a', Zn: '#8a9aa6', Cu: '#b0703a', Fe: '#9aa0a6', Mn: '#8a5f8a', Ag: '#b0b6bc' };
const ATOM_R = { H: 0.5, O: 0.68, N: 0.68, C: 0.7, Cl: 0.78, Na: 0.8, Mg: 0.8, Ca: 0.85, S: 0.78, Zn: 0.8, Cu: 0.8, Fe: 0.8, Mn: 0.8, Ag: 0.85 };
const inkOfAtom = el => ATOM_INK[el] || '#b8afa0';

/** Positions (in atom spacings) of the atoms of the small molecules the bench draws; every other species is a packed cluster. */
const SKETCH = {
  H2: [['H', -0.5, 0], ['H', 0.5, 0]], O2: [['O', -0.5, 0], ['O', 0.5, 0]], N2: [['N', -0.5, 0], ['N', 0.5, 0]], Cl2: [['Cl', -0.55, 0], ['Cl', 0.55, 0]],
  HCl: [['H', -0.5, 0], ['Cl', 0.55, 0]], NaCl: [['Na', -0.55, 0], ['Cl', 0.55, 0]], CO: [['C', -0.5, 0], ['O', 0.5, 0]],
  H2O: [['O', 0, -0.35], ['H', -0.85, 0.45], ['H', 0.85, 0.45]],
  NH3: [['N', 0, -0.4], ['H', -0.95, 0.4], ['H', 0, 0.75], ['H', 0.95, 0.4]],
  CH4: [['C', 0, 0], ['H', -0.9, -0.8], ['H', 0.9, -0.8], ['H', -0.9, 0.8], ['H', 0.9, 0.8]],
  CO2: [['O', -1.1, 0], ['C', 0, 0], ['O', 1.1, 0]],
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

/** Half the width a species takes, in spacings. */
const halfWidth = formula => Math.max(...sketchOf(formula).map(a => Math.abs(a[1]) + (ATOM_R[a[0]] || 0.5) * 0.62)) + 0.1;

/* ------------------------------------------------------------------
   THE REACTION VESSEL PIECE (`kvessel` — 3D flask placed on the test plate)
   ------------------------------------------------------------------ */

export const KVESSEL_RECT = Object.freeze({ hw: 8.2, hh: 5.8 });

const VESSEL_TINTS = ['#6f8fb0', '#9a8462', '#5f8a78', '#8a6f8a', '#7c8b68', '#a07254'];

/** A 3D reaction vessel carrying one reaction (`eq`) to lay on the test plate and sort into a tray. */
export const kvessel = (id, label, at, { eq, color = '' } = {}, extra = {}) => ({
  id, kind: 'kvessel', label, at, props: { eq, color: color || VESSEL_TINTS[Math.abs(id.charCodeAt(id.length - 1)) % VESSEL_TINTS.length] }, ...extra
});

function paintKvessel(ctx, p, state, o) {
  const box = slab(ctx, o, KVESSEL_RECT, '#1d1a16');
  const sc = o.sc;
  const cx = o.x;
  const topY = box.y0 + 1.3 * sc;
  const botY = box.y0 + 6.4 * sc;
  ctx.fillStyle = p.props.color || '#6f8fb0';
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(cx - 2.6 * sc, botY);
  ctx.lineTo(cx + 2.6 * sc, botY);
  ctx.lineTo(cx + 1.6 * sc, botY - 2.2 * sc);
  ctx.lineTo(cx - 1.6 * sc, botY - 2.2 * sc);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = DUST;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(cx - 1.0 * sc, topY);
  ctx.lineTo(cx - 1.0 * sc, topY + 1.6 * sc);
  ctx.lineTo(cx - 2.8 * sc, botY);
  ctx.lineTo(cx + 2.8 * sc, botY);
  ctx.lineTo(cx + 1.0 * sc, topY + 1.6 * sc);
  ctx.lineTo(cx + 1.0 * sc, topY);
  ctx.stroke();
  say(ctx, p.label, o.x, box.y0 + box.h - 2.5 * sc, Math.max(6.2, 1.95 * sc), { align: 'center', weight: 700, maxW: box.w - 1.4 * sc });
}

registerPiece('kvessel', {
  kind: { r: 7, rect: KVESSEL_RECT, nojoin: true },
  paint: paintKvessel,
  piece3d: (p, state, c) => buildLabContainer3d(c, {
    shape: 'flask',
    fillKind: 'liquid',
    fillColor: p.props.color || '#6f8fb0',
    fillAlpha: 0.58,
    fillLevel: 0.45,
    title: p.label,
    subtitle: 'vessel'
  }),
  faceKey: p => `kvessel|${p.label}|${p.props.color || ''}`,
  printed: p => String(p.label)
});

/* ------------------------------------------------------------------
   THE WINDOW (`kwindow`)
   ------------------------------------------------------------------ */

const SEAT = { w: 18, h: 13 };

/**
 * The particle view window.
 * `mode`: 'pieces' | 'proton' | 'electrons'.
 * When `slot: true`, a `kvessel` piece is laid onto the test plate instead of picking from a dial; returns `{ fixture, slot, slotId }`.
 * Otherwise (`cases` array of 1+ `{ name, eq }`), returns the fixture directly.
 */
export function windowFixture(id, at, { mode, cases = [], slot = false, dialLabel = 'Vessel', title = 'Particle view', w = slot ? 94 : 84, runLabel = 'Run', picture = 27 } = {}) {
  if (slot) {
    const top = contentTop(0);
    const h = Math.round((top + picture + 7.5) * 10) / 10;
    const x0 = at.x - w / 2;
    const y0 = at.y - h / 2;
    const seat = `${id}.seat`;
    return {
      fixture: {
        id, kind: 'kwindow', label: title, at: { ...at }, size: { w, h }, dials: {}, runLabel,
        props: { backdrop: true, mode, cases, seat, picture, ctop: top, live: true }
      },
      slot: { id: seat, label: 'Test plate', at: { x: x0 + 11.5, y: y0 + top + picture * 0.52 }, size: { ...SEAT }, accepts: ['kvessel'] },
      slotId: seat,
      size: { w, h }
    };
  }
  const shortLabel = name => (dialLabel && name.startsWith(`${dialLabel} `) ? name.slice(dialLabel.length + 1) : name);
  const dials = cases.length > 1 ? { pot: { min: 1, max: cases.length, step: 1, value: 1, label: dialLabel, labels: cases.map(c => shortLabel(c.name)) } } : {};
  const nd = Object.keys(dials).length;
  const top = nd ? 16.0 + (nd - 1) * 8.0 : contentTop(0);
  const h = Math.round((top + picture + 7.5) * 10) / 10;
  return {
    id, kind: 'kwindow', label: title, at: { ...at }, size: { w, h }, dials, runLabel,
    props: { backdrop: true, mode, cases, picture, ctop: top, live: true, ...(nd ? { grab: { pot: 3.4 }, dialIndent: 5 } : {}) }
  };
}

/** What the window reads for the seated vessel (slot mode) or the active case. */
export function windowRead(state, fid) {
  const f = state.fixtures[fid];
  const p = f.props;
  if (p.seat) {
    const vessel = seatedIn(state, p.seat);
    if (!vessel || !vessel.props?.eq) return { f, vessel: null, idx: -1, c: null, sig: null, ran: false, eq: null, proton: null, flow: null };
    const idx = p.cases.findIndex(x => x.id === vessel.id || x.eq === vessel.props.eq);
    const sig = `${fid}|${vessel.id}`;
    const ran = state.recorder.rows.some(r => r.label === sig);
    const eq = equationOf(vessel.props.eq);
    return { f, vessel, idx, c: { name: vessel.label, eq: vessel.props.eq }, sig, ran, eq, proton: p.mode === 'proton' ? protonTransfer(eq) : null, flow: p.mode === 'electrons' ? electronFlow(eq) : null };
  }
  const idx = f.dials.pot ? dialAt(state, fid, 'pot') - 1 : 0;
  const c = p.cases[idx];
  const sig = `${fid}|${idx}`;
  const ran = state.recorder.rows.some(r => r.label === sig);
  const eq = equationOf(c.eq);
  return { f, vessel: null, idx, c, sig, ran, eq, proton: p.mode === 'proton' ? protonTransfer(eq) : null, flow: p.mode === 'electrons' ? electronFlow(eq) : null };
}

function runWindow(state, fid) {
  const r = windowRead(state, fid);
  if (r.f.props.seat && !r.vessel) return { noop: 'Place a vessel on the test plate first.' };
  return { x: Math.max(1, r.idx + 1), y: 1, label: r.sig };
}

/**
 * Lay out one side of a reaction: each species `n` times side by side, a "+" between species.
 * `mark` highlights one atom of one copy (`{ f, copy, atom }`) by tinting it amber (no detached 2D ring).
 */
function layoutSide(F, side, x0, x1, cy, mark) {
  const hws = side.map(s => halfWidth(s.f));
  let total = 0;
  side.forEach((s, i) => { total += s.n * (2 * hws[i] + 0.5) + 1.1; });
  total -= 1.1;
  const px = F.len(x1 - x0);
  const u = Math.min(F.len(2.7), px / Math.max(total, 1));
  let x = F.x(x0) + (px - total * u) / 2;
  const mols = []; const names = []; const pluses = [];
  side.forEach((s, i) => {
    const hw = hws[i];
    const groupW = s.n * (2 * hw + 0.5) * u;
    for (let k = 0; k < s.n; k++) {
      const cx = x + hw * u; const y = F.y(cy);
      const hit = mark && mark.f === s.f && k === mark.copy ? mark.atom : -1;
      mols.push({
        f: s.f,
        atoms: sketchOf(s.f).map(([el, dx, dy], a) => ({
          el: a === hit ? 'H+' : el,
          x: cx + dx * u,
          y: y + dy * u,
          r: ATOM_R[el] ? ATOM_R[el] * u * 0.62 : u * 0.45,
          mark: false
        }))
      });
      x += (2 * hw + 0.5) * u;
    }
    names.push({ text: `${s.n > 1 ? `${s.n} ` : ''}${pretty(s.f)}`, x: x - groupW / 2 - 0.25 * u });
    if (i < side.length - 1) { pluses.push(x + 0.3 * u); x += 1.1 * u; }
  });
  return { mols, names, pluses };
}

/** Draw a side's names and "+" signs (`cy` the row's centre in table units). */
function labelSide(ctx, F, L, cy) {
  for (const n of L.names) say(ctx, n.text, n.x, F.y(cy + 7.2), F.size(2.1, 6.2), { align: 'center', color: DUST, weight: 600, maxW: F.len(18) });
  for (const x of L.pluses) say(ctx, '+', x, F.y(cy), F.size(2.6, 7), { align: 'center', color: DIM });
}

const protonInk = el => (el === 'H+' ? AMBER : inkOfAtom(el));

/** Draw one side of a reaction as it stands. */
function drawSide(ctx, F, side, x0, x1, cy, mark) {
  const L = layoutSide(F, side, x0, x1, cy, mark);
  paintRegroup(ctx, { atoms: L.mols.flatMap(m => m.atoms), hollows: [] }, { X: v => v, Y: v => v, L: v => v, ink: protonInk, ring: AMBER, edge: '#2e2a26' });
  labelSide(ctx, F, L, cy);
}

/** The hydrogen that moves: the first H of the donor. */
const donorAtom = f => sketchOf(f).findIndex(a => a[0] === 'H');

function paintWindow(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const r = windowRead(state, f.id);
  const top = topOf(f, b.lay);
  const px = p.seat ? 23.0 : 2.5;
  const pw = f.size.w - px - 2.5;
  const ph = p.picture;
  ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(px), F.y(top), F.len(pw), F.len(ph));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(px)) + 0.5, Math.round(F.y(top)) + 0.5, Math.round(F.len(pw)), Math.round(F.len(ph)));
  const mid = px + pw / 2;
  const cy = top + ph * 0.46;
  if (p.seat && !r.vessel) {
    say(ctx, 'Place a vessel on the test plate', F.x(mid), F.y(cy), F.size(2.3, 6.4), { align: 'center', color: DIM, maxW: F.len(pw - 6) });
    return;
  }
  ctx.strokeStyle = STEEL; ctx.beginPath(); ctx.moveTo(F.x(mid), F.y(top + 1)); ctx.lineTo(F.x(mid), F.y(top + ph - 1)); ctx.stroke();
  say(ctx, 'BEFORE', F.x(px + 1.5), F.y(top + 2.2), F.size(2, 6), { color: DIM });
  say(ctx, 'AFTER', F.x(mid + 1.5), F.y(top + 2.2), F.size(2, 6), { color: DIM });
  if (p.mode === 'electrons') { paintElectrons(ctx, F, f, r, px, mid, pw, top, ph, b.clock); return; }
  // In proton mode, tint the transferring H+ atom amber (a solid 3D sphere, never a detached 2D ring).
  const mark = r.proton ? { f: r.proton.donor, copy: 0, atom: donorAtom(r.proton.donor) } : null;
  if (!r.ran) {
    drawSide(ctx, F, r.eq.lhs, px + 1, mid - 1, cy, mark);
    say(ctx, 'press Run', F.x(mid + pw / 4), F.y(cy), F.size(2.2, 6), { align: 'center', color: DIM });
    return;
  }
  // Run: the left side's atoms come apart and regroup into the right side's molecules.
  // Keep `el: 'H'` during regroup matching so H+ matches the product H, then tint it amber during painting.
  const left = layoutSide(F, r.eq.lhs, px + 1, mid - 1, cy, mark);
  const right = layoutSide(F, r.eq.rhs, mid + 1, px + pw - 1, cy, null);
  const normMols = mols => mols.map(m => ({ ...m, atoms: m.atoms.map(a => (a.el === 'H+' ? { ...a, el: 'H', tintAmber: true } : a)) }));
  const leftNorm = normMols(left.mols);
  const scene = regroupScene(leftNorm, right.mols, playClock(`kwindow|${f.id}`, r.sig, b.clock));
  // Preserve amber tint on the proton atom without drawing any flat ring.
  if (mark) {
    const donorMol = leftNorm.find(m => m.f === mark.f);
    const tagged = donorMol?.atoms?.[mark.atom];
    if (tagged) {
      // Find the corresponding atom in scene (first H from the donor) by matching initial position or tinting first moving H
      const hAtom = scene.atoms.find(a => a.el === 'H');
      if (hAtom) hAtom.el = 'H+';
    }
  }
  paintRegroup(ctx, scene, { X: v => v, Y: v => v, L: v => v, ink: protonInk, ring: AMBER, edge: '#2e2a26' });
  labelSide(ctx, F, left, cy); labelSide(ctx, F, right, cy);
}

/**
 * Animated electron transfer view (Stage 5): before Run shows Zn with its 2 valence electrons and Cu2+ with none;
 * after Run, the 2 electrons physically detach from Zn and fly in smooth arcs across to Cu2+ (forming Zn2+ and Cu).
 */
function paintElectrons(ctx, F, f, r, px, mid, pw, top, ph, clock = 0) {
  const cy = top + ph * 0.46;
  const flow = r.flow;
  if (!flow) { say(ctx, 'no electrons move', F.x(mid), F.y(cy), F.size(2.4, 6.5), { align: 'center', color: DIM }); return; }
  const rows = [...flow.lost.map(x => ({ ...x, lost: true })), ...flow.gained.map(x => ({ ...x, lost: false }))];
  const slotW = (pw / 2 - 2) / rows.length;
  const ease = k => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };
  const lerp = (a, b, s) => a + (b - a) * s;

  const posOf = (side, i) => ({
    x: F.x((side === 'L' ? px + 1 : mid + 1) + slotW * (i + 0.5)),
    y: F.y(cy)
  });

  const drawAtom = (el, charge, pos) => {
    ctx.fillStyle = inkOfAtom(el); ctx.strokeStyle = '#2e2a26';
    ctx.beginPath(); ctx.arc(pos.x, pos.y, F.len(2.3), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    say(ctx, `${el}${charge ? chargeText(charge) : ''}`, pos.x, F.y(cy + 7.2), F.size(2.4, 6.5), { align: 'center', color: DUST, weight: 700 });
  };

  const dotR = Math.max(2.2, F.len(0.68));
  const drawDot = (x, y) => {
    ctx.fillStyle = AMBER;
    ctx.beginPath(); ctx.arc(x, y, dotR, 0, Math.PI * 2); ctx.fill();
  };

  // Draw BEFORE atoms
  rows.forEach((x, i) => {
    drawAtom(x.el, x.lost ? 0 : x.fromNumber, posOf('L', i));
  });

  if (!r.ran) {
    // Show electrons resting on the donor (Zn) before Run
    rows.forEach((x, i) => {
      if (!x.lost) return;
      const p = posOf('L', i);
      for (let k = 0; k < x.electrons; k++) {
        const a = (k / x.electrons) * Math.PI * 2 - Math.PI / 2;
        drawDot(p.x + Math.cos(a) * F.len(4.0), p.y + Math.sin(a) * F.len(4.0));
      }
    });
    say(ctx, 'press Run', F.x(mid + pw / 4), F.y(cy), F.size(2.2, 6), { align: 'center', color: DIM });
    return;
  }

  // Draw AFTER atoms
  rows.forEach((x, i) => {
    drawAtom(x.el, x.lost ? x.toNumber : 0, posOf('R', i));
  });

  // Animate electrons flying from donor on BEFORE side (Zn) across to acceptor on BEFORE/AFTER side (Cu2+ -> Cu)
  const CYCLE_E = 4.2;
  const rawT = playClock(`kwindow-e|${f.id}`, r.sig, clock);
  const k = ((rawT % CYCLE_E) + CYCLE_E) % CYCLE_E;
  const fly = ease((k - 0.35) / 1.85);

  const donorIdx = rows.findIndex(x => x.lost);
  const accIdx = rows.findIndex(x => !x.lost);
  if (donorIdx >= 0 && accIdx >= 0) {
    const n = rows[donorIdx].electrons;
    const fromL = posOf('L', donorIdx);
    const toL = posOf('L', accIdx);
    const toR = posOf('R', accIdx);
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2 - Math.PI / 2;
      const ox = Math.cos(a) * F.len(4.0);
      const oy = Math.sin(a) * F.len(4.0);
      // Electron 1 & 2 leave Zn on the left and arc smoothly onto Cu on the right (and also show on Cu2+ -> Cu)
      const sx = fromL.x + ox;
      const sy = fromL.y + oy;
      const ex = toR.x + ox;
      const ey = toR.y + oy;
      const arcLift = Math.sin(Math.PI * fly) * F.len(j % 2 === 0 ? 5.2 : -3.4);
      drawDot(lerp(sx, ex, fly), lerp(sy, ey, fly) - arcLift);
      // Secondary cue on the left side showing departure from Zn toward Cu2+
      if (fly > 0.05 && fly < 0.95) {
        const mx = lerp(fromL.x + ox, toL.x + ox, fly);
        const my = lerp(fromL.y + oy, toL.y + oy, fly) - Math.sin(Math.PI * fly) * F.len(j % 2 === 0 ? 3.2 : -2.2);
        drawDot(mx, my);
      }
    }
  }
}

registerFixture('kwindow', { paint: paintWindow, run: runWindow });

/* ------------------------------------------------------------------
   OXIDATION NUMBER STEP-BY-STEP WALKTHROUGH (`oxwalk` — pure 2D, no sphere distortion)
   ------------------------------------------------------------------ */

/** The numbers worked out for a species: one row per element, then total beside the species' charge. */
export function workedRows(species, charge = 0) {
  const nums = oxNumbers(species, charge);
  const rows = Object.entries(parseFormula(species)).map(([el, n]) => ({ el, n, on: nums[el], sum: nums[el] * n }));
  return { rows, total: rows.reduce((s, r) => s + r.sum, 0), charge };
}

/**
 * Step-by-step worked example for calculating an oxidation number.
 * Advances through 4 clear steps via "Next step" or clicking step tabs 1–4.
 */
export function oxwalkFixture(id, at, { species, charge = 0, unknown, title = 'Step-by-step example', w = 88, h = 44 } = {}) {
  const stepTabs = [1, 2, 3, 4].map((n, i) => ({
    x0: 3.5 + i * 11, x1: 13.5 + i * 11, y0: 6.0, y1: 11.2,
    dial: 'step', value: n, label: `Step ${n}`
  }));
  return {
    id, kind: 'oxwalk', label: title, at: { ...at }, size: { w, h },
    dials: { step: { min: 1, max: 4, step: 1, value: 1, label: 'Step' } },
    runLabel: 'Next step',
    props: { backdrop: true, species, charge, unknown, hidden: ['step'], taps: stepTabs }
  };
}

function runOxwalk(state, fid) {
  const f = state.fixtures[fid];
  const cur = dialAt(state, fid, 'step');
  const next = cur >= 4 ? 1 : cur + 1;
  f.dials.step.value = next;
  return { x: next, y: 1, label: `${fid}|step${next}` };
}

function paintOxwalk(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const step = dialAt(state, f.id, 'step');
  const w = f.size.w;
  const h = f.size.h;
  const q = p.charge || 0;
  const nums = oxNumbers(p.species, q);
  const formula = parseFormula(p.species);
  const unk = p.unknown;
  const unkVal = nums[unk];
  const oCount = formula.O || 0;
  const oSum = oCount * -2;

  // Step selector pills 1..4
  for (let i = 1; i <= 4; i++) {
    const bx = 3.5 + (i - 1) * 11;
    const active = i === step;
    ctx.fillStyle = active ? '#3b2e14' : '#16140f';
    ctx.fillRect(F.x(bx), F.y(6.0), F.len(10), F.len(5.2));
    ctx.strokeStyle = active ? AMBER : STEEL;
    ctx.lineWidth = active ? 1.5 : 1;
    ctx.strokeRect(Math.round(F.x(bx)) + 0.5, Math.round(F.y(6.0)) + 0.5, Math.round(F.len(10)), Math.round(F.len(5.2)));
    say(ctx, `Step ${i}`, F.x(bx + 5), F.y(8.7), F.size(1.85, 5.8), { align: 'center', color: active ? AMBER : DUST, weight: active ? 700 : 500 });
  }
  ctx.lineWidth = 1;

  // Main panel
  const py = 12.6;
  const ph = h - py - 8.2;
  ctx.fillStyle = '#100f0c';
  ctx.fillRect(F.x(2.5), F.y(py), F.len(w - 5), F.len(ph));
  ctx.strokeStyle = STEEL;
  ctx.strokeRect(Math.round(F.x(2.5)) + 0.5, Math.round(F.y(py)) + 0.5, Math.round(F.len(w - 5)), Math.round(F.len(ph)));

  // Left: clean uniform molecule diagram with oxidation-number badges lighting up by step
  const cx = 16.5;
  const cy = py + ph * 0.46;
  const R = 2.6;
  const D = 7.4;
  const angles = oCount === 2 ? [Math.PI, 0] : Array.from({ length: oCount }, (_, k) => -Math.PI / 2 + (k * 2 * Math.PI) / oCount);

  // Bond lines
  ctx.strokeStyle = DUST;
  ctx.lineWidth = 1.6;
  for (const a of angles) {
    ctx.beginPath();
    ctx.moveTo(F.x(cx), F.y(cy));
    ctx.lineTo(F.x(cx + Math.cos(a) * D), F.y(cy + Math.sin(a) * D));
    ctx.stroke();
  }
  ctx.lineWidth = 1;

  const drawBadgeAtom = (x, y, el, badge, lit) => {
    ctx.fillStyle = inkOfAtom(el);
    ctx.strokeStyle = lit ? AMBER : '#2e2a26';
    ctx.lineWidth = lit ? 2 : 1;
    ctx.beginPath();
    ctx.arc(F.x(x), F.y(y), F.len(R), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 1;
    say(ctx, el, F.x(x), F.y(y), F.size(2.0, 6.2), { align: 'center', color: '#f2eee6', weight: 700 });
    if (badge) {
      say(ctx, badge, F.x(x), F.y(y - R - 2.1), F.size(1.9, 6), { align: 'center', color: AMBER, weight: 700 });
    }
  };

  drawBadgeAtom(cx, cy, unk, step >= 4 ? sgn(unkVal) : '?', step >= 4);
  for (const a of angles) {
    drawBadgeAtom(cx + Math.cos(a) * D, cy + Math.sin(a) * D, 'O', step >= 2 ? '−2' : '', step >= 2);
  }
  say(ctx, `${pretty(p.species)}${q ? chargeText(q) : ''}`, F.x(cx), F.y(py + ph - 2.2), F.size(2.3, 6.6), { align: 'center', color: TEXT, weight: 700 });

  // Right: progressive step-by-step calculation
  const rx = 33.5;
  const maxW = F.len(w - rx - 4);
  const chargeWord = q === 0 ? '0 (neutral molecule)' : `${sgn(q)} (overall ion charge)`;
  const lines = [
    { at: 1, head: `1. Total must equal ${chargeWord}:`, eq: `${unk}  +  ${oCount} × O  =  ${sgn(q)}` },
    { at: 2, head: '2. Each oxygen is −2:', eq: `${unk}  +  ${oCount} × (−2)  =  ${sgn(q)}` },
    { at: 3, head: '3. Multiply the oxygens:', eq: `${unk}  +  (${sgn(oSum)})  =  ${sgn(q)}` },
    { at: 4, head: `4. Solve for ${unk}:`, eq: `${unk}  =  ${sgn(unkVal)}   (check: ${sgn(unkVal)} + ${sgn(oSum)} = ${sgn(q)})` }
  ];

  let y = py + 3.0;
  for (const l of lines) {
    if (l.at > step) break;
    const isCur = l.at === step;
    say(ctx, l.head, F.x(rx), F.y(y), F.size(1.85, 5.8), { color: isCur ? DUST : DIM, weight: isCur ? 600 : 400, maxW });
    say(ctx, l.eq, F.x(rx + 1.5), F.y(y + 2.6), F.size(2.15, 6.2), { color: isCur ? AMBER : TEXT, weight: 700, maxW });
    y += 5.5;
  }
}

registerFixture('oxwalk', { paint: paintOxwalk, run: runOxwalk });

/* ------------------------------------------------------------------
   THE GAS JAR, THE 3D COMBUSTION BURNER, AND THE DIAL-FREE GAS RIG
   ------------------------------------------------------------------ */

export const GJAR_RECT = Object.freeze({ hw: 8.5, hh: 6.6 });

/** A jar of gas. `gas` is the formulas it holds (kept off the face); `label` is what the jar says ("Sample A"). */
export const gjar = (id, label, at, { gas = [], empty = false } = {}, extra = {}) => ({
  id, kind: 'gjar', label, at, props: { gas: [...gas], ...(empty ? { empty: true } : { filled: true }) }, ...extra
});

function paintGjar(ctx, p, state, o) {
  const box = slab(ctx, o, GJAR_RECT, '#1d1a16');
  const sc = o.sc;
  const bx = o.x - 3.4 * sc; const by = box.y0 + 1.6 * sc; const bw = 6.8 * sc; const bh = 4.4 * sc;
  ctx.strokeStyle = DUST; ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(bx) + 0.5, Math.round(by) + 0.5, Math.round(bw), Math.round(bh));
  if (p.props.filled) { ctx.fillStyle = '#8a948a'; ctx.globalAlpha = 0.28; ctx.fillRect(bx + 1, by + 1, bw - 2, bh - 2); ctx.globalAlpha = 1; }
  ctx.fillStyle = STEEL; ctx.fillRect(bx - 0.4 * sc, by - 0.9 * sc, bw + 0.8 * sc, 0.9 * sc);
  say(ctx, p.label, o.x, box.y0 + box.h - 5.1 * sc, Math.max(6.2, 1.95 * sc), { align: 'center', weight: 700, maxW: box.w - 1.4 * sc });
  say(ctx, p.props.empty ? 'empty' : 'gas', o.x, box.y0 + box.h - 2.6 * sc, Math.max(5.8, 1.8 * sc), { align: 'center', color: DUST, maxW: box.w - 1.4 * sc });
}

registerPiece('gjar', {
  kind: { r: 7, rect: GJAR_RECT, nojoin: true },
  paint: paintGjar,
  piece3d: (p, state, c) => buildLabContainer3d(c, {
    shape: 'gas',
    fillKind: p.props.empty ? 'empty' : 'gas',
    fillColor: '#8a948a',
    frosted: !p.props.empty,
    title: p.label,
    subtitle: p.props.empty ? 'empty' : 'gas'
  }),
  faceKey: p => `gjar|${p.label}|${p.props.filled ? 1 : 0}|${p.props.empty ? 1 : 0}`,
  printed: p => String(p.label)
});

/**
 * The combustion chamber (`burner`): a seat for the fuel jar on the left, a 3D glass combustion vessel in the center,
 * and a live particle legend/status on the right. Pressing "Burn" ignites CH4 + O2 with a flame and forms flying CO2 + H2O.
 */
export function burnerFixture(id, at, { title = 'Burner', runLabel = 'Burn', w = 92, h = 40 } = {}) {
  const x0 = at.x - w / 2;
  const y0 = at.y - h / 2;
  const fuel = `${id}.fuel`;
  return {
    fixture: {
      id, kind: 'burner', label: title, at: { ...at }, size: { w, h }, dials: {}, runLabel,
      props: { backdrop: true, fuel, live: true }
    },
    slots: [
      { id: fuel, label: 'Fuel', at: { x: x0 + 11.5, y: y0 + 20 }, size: { ...SEAT } }
    ],
    fuelSlot: fuel,
    size: { w, h }
  };
}

/** The burner's reading: the fuel jar on it, what burning that fuel makes, and whether Burn has been pressed. */
export function burnerRead(state, fid) {
  const p = state.fixtures[fid].props;
  const fuel = seatedIn(state, p.fuel);
  const plan = fuel?.props.species ? burnPlan(fuel.props.species) : null;
  const ran = Boolean(fuel && state.recorder.rows.some(r => r.label === `${fid}|${fuel.id}`));
  return { fuel, plan, ran };
}

function paintBurner(ctx, f, state, b) {
  const F = frameOf(b);
  const r = burnerRead(state, f.id);
  const w = f.size.w;
  const h = f.size.h;
  const clock = b.clock || 0;

  // Center chamber pad (under the 3D glass vessel in 3D; shows 2D molecules in 2D)
  const vx = 24;
  const vy = 6.5;
  const vw = 36;
  const vh = h - 14.5;
  ctx.fillStyle = '#100f0c';
  ctx.fillRect(F.x(vx), F.y(vy), F.len(vw), F.len(vh));
  ctx.strokeStyle = STEEL;
  ctx.strokeRect(Math.round(F.x(vx)) + 0.5, Math.round(F.y(vy)) + 0.5, Math.round(F.len(vw)), Math.round(F.len(vh)));

  // 2D molecule animation inside the chamber (visible in 2D mode; 3D mode stands real 3D molecules in the glass vessel above it)
  if (!b.bodies) {
    const t = r.ran ? playClock(`burner2d|${f.id}`, r.fuel.id, clock) : clock;
    const inFlame = r.ran && t < 1.1;
    const afterFlame = r.ran && t >= 0.65;
    if (inFlame) {
      const fx = F.x(vx + vw / 2);
      const fy = F.y(vy + vh - 3);
      ctx.fillStyle = 'rgba(235, 128, 36, 0.72)';
      ctx.beginPath(); ctx.moveTo(fx - F.len(6), fy); ctx.quadraticCurveTo(fx, F.y(vy + 3), fx + F.len(6), fy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255, 218, 122, 0.85)';
      ctx.beginPath(); ctx.moveTo(fx - F.len(3), fy); ctx.quadraticCurveTo(fx, F.y(vy + 8), fx + F.len(3), fy); ctx.closePath(); ctx.fill();
    }
    const drawMol2d = (formula, cxu, cyu, u) => {
      for (const [el, dx, dy] of sketchOf(formula)) {
        ctx.fillStyle = inkOfAtom(el);
        ctx.beginPath();
        ctx.arc(F.x(cxu + dx * u), F.y(cyu + dy * u), F.len((ATOM_R[el] || 0.5) * u * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
    };
    if (!afterFlame && r.fuel) {
      for (let i = 0; i < 3; i++) {
        const mx = vx + 8 + ((i * 11 + Math.sin(clock * 1.4 + i * 2) * 3) % (vw - 14));
        const my = vy + 6 + ((i * 7 + Math.cos(clock * 1.6 + i) * 3) % (vh - 12));
        drawMol2d('CH4', mx, my, 1.5);
      }
      for (let i = 0; i < 4; i++) {
        const mx = vx + 6 + ((i * 8.5 + Math.cos(clock * 1.8 + i * 1.7) * 3) % (vw - 12));
        const my = vy + 5 + ((i * 6 + Math.sin(clock * 1.5 + i * 2.1) * 3) % (vh - 10));
        drawMol2d('O2', mx, my, 1.4);
      }
    } else if (afterFlame) {
      for (let i = 0; i < 3; i++) {
        const mx = vx + 8 + ((i * 10 + Math.sin(clock * 1.5 + i * 2.1) * 3.5) % (vw - 14));
        const my = vy + 5 + ((i * 4.5 + Math.cos(clock * 1.3 + i) * 2.2) % (vh * 0.5));
        drawMol2d('CO2', mx, my, 1.4);
      }
      // Water pool + H2O molecules at bottom
      ctx.fillStyle = 'rgba(111, 143, 176, 0.32)';
      ctx.fillRect(F.x(vx + 1), F.y(vy + vh - 6), F.len(vw - 2), F.len(5));
      for (let i = 0; i < 4; i++) {
        drawMol2d('H2O', vx + 6 + i * 8, vy + vh - 4.2 + Math.sin(clock * 1.1 + i) * 0.6, 1.3);
      }
    }
  }

  // Right status panel: clear key of what is inside the vessel
  const rx = 63;
  const rw = w - rx - 2.5;
  ctx.fillStyle = '#100f0c';
  ctx.fillRect(F.x(rx), F.y(vy), F.len(rw), F.len(vh));
  ctx.strokeStyle = STEEL;
  ctx.strokeRect(Math.round(F.x(rx)) + 0.5, Math.round(F.y(vy)) + 0.5, Math.round(F.len(rw)), Math.round(F.len(vh)));

  say(ctx, 'IN VESSEL', F.x(rx + 2), F.y(vy + 2.6), F.size(1.85, 5.8), { color: DIM });
  if (!r.fuel) {
    say(ctx, 'O₂ gas', F.x(rx + 2), F.y(vy + 7.5), F.size(2.1, 6.2), { color: DUST, weight: 600 });
    say(ctx, 'Add fuel jar', F.x(rx + 2), F.y(vy + 13), F.size(1.9, 5.8), { color: DIM });
  } else if (!r.ran) {
    say(ctx, 'CH₄ (methane)', F.x(rx + 2), F.y(vy + 7.5), F.size(2.1, 6.2), { color: TEXT, weight: 700, maxW: F.len(rw - 4) });
    say(ctx, '+ O₂ (oxygen)', F.x(rx + 2), F.y(vy + 12.2), F.size(2.1, 6.2), { color: DUST, weight: 600, maxW: F.len(rw - 4) });
    say(ctx, 'Press Burn', F.x(rx + 2), F.y(vy + 18.5), F.size(1.95, 6), { color: AMBER, weight: 700 });
  } else {
    say(ctx, 'CO₂ gas', F.x(rx + 2), F.y(vy + 7.5), F.size(2.2, 6.4), { color: AMBER, weight: 700, maxW: F.len(rw - 4) });
    say(ctx, '+ H₂O (water)', F.x(rx + 2), F.y(vy + 12.5), F.size(2.2, 6.4), { color: AMBER, weight: 700, maxW: F.len(rw - 4) });
    say(ctx, 'CH₄ + 2 O₂ → CO₂ + 2 H₂O', F.x(rx + 2), F.y(vy + 19.2), F.size(1.75, 5.6), { color: DUST, maxW: F.len(rw - 3.5) });
  }
  say(ctx, 'SUPPLIED: oxygen (O₂)', F.x(3.5), F.y(h - 3.2), F.size(1.85, 5.8), { color: DIM });
}

function runBurner(state, fid) {
  const r = burnerRead(state, fid);
  if (!r.fuel) return { noop: 'Place the methane jar on the fuel seat first.' };
  return { x: 1, y: 1, label: `${fid}|${r.fuel.id}` };
}

/**
 * 3D glass combustion vessel mounted on the burner fixture:
 * - Shows 3D CH4 + O2 molecules flying around inside the glass cylinder.
 * - On "Burn", flares a 3D flame, then transitions to flying 3D CO2 molecules + H2O condensation droplets & water pool!
 */
function dressBurner(f, state, c) {
  const { scale: s, toPlate, own, ground } = c;
  const g = new THREE.Group();
  const x0 = f.at.x - f.size.w / 2;
  const y0 = f.at.y - f.size.h / 2;
  const cx = x0 + 42;
  const cy = y0 + 19.5;
  const pos = toPlate({ x: cx, y: cy });
  g.position.set(pos.x, ground, pos.z);

  const R = 13.5 * s;
  const H = 22 * s;

  // Cast-iron burner base & brass collar
  const baseMat = own(new THREE.MeshStandardMaterial({ color: 0x221f1a, roughness: 0.72, metalness: 0.35 }));
  const brassMat = own(new THREE.MeshStandardMaterial({ color: 0x9c7b38, roughness: 0.38, metalness: 0.8 }));
  const base = new THREE.Mesh(own(new THREE.CylinderGeometry(R * 1.06, R * 1.12, 0.014, 32)), baseMat);
  base.position.y = 0.007;
  base.castShadow = true; base.receiveShadow = true;
  g.add(base);

  const collar = new THREE.Mesh(own(new THREE.TorusGeometry(R * 1.01, 0.005, 10, 32)), brassMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.016;
  g.add(collar);

  // Translucent glass cylinder chamber
  const glassMat = own(new THREE.MeshStandardMaterial({
    color: 0xd8e4e8, roughness: 0.08, metalness: 0.04, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide
  }));
  const glass = new THREE.Mesh(own(new THREE.CylinderGeometry(R, R, H, 32, 1, true)), glassMat);
  glass.position.y = 0.016 + H / 2;
  glass.renderOrder = 4;
  g.add(glass);

  const topRim = new THREE.Mesh(own(new THREE.TorusGeometry(R, 0.0045, 10, 32)), brassMat);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.y = 0.016 + H;
  g.add(topRim);

  // Atom materials & shared sphere geometry
  const sph = own(new THREE.SphereGeometry(1, 14, 12));
  const matC = own(new THREE.MeshStandardMaterial({ color: 0x3f3c37, roughness: 0.45, metalness: 0.1 }));
  const matH = own(new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.35, metalness: 0.05 }));
  const matO = own(new THREE.MeshStandardMaterial({ color: 0xb84a2a, roughness: 0.38, metalness: 0.08 }));
  const atomR = 0.0095;

  const makeMol = (kind) => {
    const mg = new THREE.Group();
    const addBall = (mat, r, x, y, z) => {
      const m = new THREE.Mesh(sph, mat);
      m.scale.setScalar(r);
      m.position.set(x, y, z);
      mg.add(m);
    };
    if (kind === 'CH4') {
      addBall(matC, atomR * 1.1, 0, 0, 0);
      const d = atomR * 1.25;
      addBall(matH, atomR * 0.72, d, d * 0.7, 0);
      addBall(matH, atomR * 0.72, -d, d * 0.7, 0);
      addBall(matH, atomR * 0.72, 0, -d * 0.7, d);
      addBall(matH, atomR * 0.72, 0, -d * 0.7, -d);
    } else if (kind === 'O2') {
      addBall(matO, atomR * 0.95, -atomR * 0.78, 0, 0);
      addBall(matO, atomR * 0.95, atomR * 0.78, 0, 0);
    } else if (kind === 'CO2') {
      addBall(matC, atomR * 1.05, 0, 0, 0);
      addBall(matO, atomR * 0.92, -atomR * 1.65, 0, 0);
      addBall(matO, atomR * 0.92, atomR * 1.65, 0, 0);
    } else if (kind === 'H2O') {
      addBall(matO, atomR * 0.92, 0, 0, 0);
      addBall(matH, atomR * 0.68, -atomR * 1.05, atomR * 0.75, 0);
      addBall(matH, atomR * 0.68, atomR * 1.05, atomR * 0.75, 0);
    }
    return mg;
  };

  // Reactants group (CH4 + O2)
  const reactants = new THREE.Group();
  const rMols = [];
  for (let i = 0; i < 3; i++) {
    const m = makeMol('CH4');
    rMols.push({ m, ph: i * 2.1, spd: 1.15 + i * 0.18, rad: R * (0.28 + (i % 2) * 0.25), y0: 0.04 + (i + 0.5) * (H * 0.26) });
    reactants.add(m);
  }
  for (let i = 0; i < 6; i++) {
    const m = makeMol('O2');
    rMols.push({ m, ph: i * 1.05 + 0.4, spd: 1.45 + (i % 3) * 0.22, rad: R * (0.48 + (i % 2) * 0.18), y0: 0.035 + ((i % 4) + 0.4) * (H * 0.21) });
    reactants.add(m);
  }
  g.add(reactants);

  // Products group (CO2 flying high + H2O molecules + water pool & condensation droplets on the glass)
  const products = new THREE.Group();
  const pMols = [];
  for (let i = 0; i < 3; i++) {
    const m = makeMol('CO2');
    pMols.push({ m, ph: i * 2.09, spd: 1.3 + i * 0.2, rad: R * (0.35 + (i % 2) * 0.22), y0: 0.016 + H * (0.58 + i * 0.11) });
    products.add(m);
  }
  for (let i = 0; i < 5; i++) {
    const m = makeMol('H2O');
    pMols.push({ m, ph: i * 1.25, spd: 0.65 + (i % 2) * 0.15, rad: R * (0.25 + (i % 3) * 0.2), y0: 0.028 + (i % 2) * 0.016 });
    products.add(m);
  }
  const waterMat = own(new THREE.MeshStandardMaterial({
    color: 0x6f98b8, roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.58, depthWrite: false
  }));
  const pool = new THREE.Mesh(own(new THREE.CylinderGeometry(R * 0.94, R * 0.94, 0.018, 28)), waterMat);
  pool.position.y = 0.016 + 0.009;
  pool.renderOrder = 3;
  products.add(pool);
  // Condensation droplets on the inner glass wall
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + (i % 3) * 0.15;
    const drop = new THREE.Mesh(sph, waterMat);
    drop.scale.set(0.0045, 0.006, 0.0045);
    drop.position.set(Math.cos(a) * R * 0.94, 0.036 + (i % 5) * (H * 0.13), Math.sin(a) * R * 0.94);
    drop.renderOrder = 3;
    products.add(drop);
  }
  products.visible = false;
  g.add(products);

  // 3D Flame group (flares up when Burn is pressed!)
  const flame = new THREE.Group();
  const outerFlame = new THREE.Mesh(
    own(new THREE.ConeGeometry(R * 0.52, H * 0.72, 20)),
    own(new THREE.MeshBasicMaterial({ color: 0xeb7820, transparent: true, opacity: 0.82, depthWrite: false }))
  );
  outerFlame.position.y = 0.02 + H * 0.36;
  const innerFlame = new THREE.Mesh(
    own(new THREE.ConeGeometry(R * 0.28, H * 0.48, 18)),
    own(new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.92, depthWrite: false }))
  );
  innerFlame.position.y = 0.02 + H * 0.24;
  flame.add(outerFlame, innerFlame);
  flame.visible = false;
  g.add(flame);

  let curState = state;
  let clock = 0;
  let burnElapsed = -1;
  let wasRan = burnerRead(state, f.id).ran;
  if (wasRan) burnElapsed = 2.0;

  const sync = (nf, ns) => {
    curState = ns || curState;
    const nowRan = burnerRead(curState, f.id).ran;
    if (nowRan && !wasRan) burnElapsed = 0;
    else if (!nowRan) burnElapsed = -1;
    wasRan = nowRan;
  };

  g.userData.sync = sync;
  g.userData.update = sync;
  g.userData.tick = (dt, still) => {
    const step = still ? 0 : Math.min(dt, 0.05);
    clock += step;
    const r = burnerRead(curState, f.id);
    if (r.ran && burnElapsed >= 0) burnElapsed += step;

    const showFlame = r.ran && burnElapsed >= 0 && burnElapsed < 1.25;
    const showProducts = r.ran && burnElapsed >= 0.65;
    const showReactants = Boolean(r.fuel) && !showProducts;

    reactants.visible = showReactants;
    products.visible = showProducts;
    flame.visible = showFlame;

    if (showFlame) {
      const env = Math.sin((burnElapsed / 1.25) * Math.PI);
      const flick = 0.92 + 0.14 * Math.sin(clock * 28);
      flame.scale.set(0.5 + 0.55 * env, (0.35 + 0.75 * env) * flick, 0.5 + 0.55 * env);
    }
    const animateList = (list, yAmp) => {
      for (const item of list) {
        const a = item.ph + clock * item.spd;
        item.m.position.set(
          Math.cos(a) * item.rad,
          item.y0 + Math.sin(clock * item.spd * 1.4 + item.ph) * yAmp,
          Math.sin(a * 0.92) * item.rad
        );
        item.m.rotation.set(a * 0.6, a * 0.9, 0);
      }
    };
    if (showReactants) animateList(rMols, H * 0.08);
    if (showProducts) animateList(pMols, H * 0.05);
  };
  return g;
}

registerFixture('burner', { paint: paintBurner, run: runBurner, dress3d: dressBurner });

/** The gas rig: a seat for a gas jar and a single "Test" button that runs all four gas tests at once (no dial). */
export function gasrigFixture(id, at, { title = 'Gas tests', runLabel = 'Test', w = 68 } = {}) {
  const top = contentTop(0);
  const h = Math.round((top + 16.5 + 4.5) * 10) / 10;
  const x0 = at.x - w / 2; const y0 = at.y - h / 2;
  const seat = `${id}.seat`;
  return {
    fixture: { id, kind: 'gasrig', label: title, at: { ...at }, size: { w, h }, dials: {}, runLabel, props: { backdrop: true, seat, ctop: top } },
    slot: { id: seat, label: ' ', at: { x: x0 + 12, y: y0 + top + 8.2 }, size: { ...SEAT } },
    slotId: seat, size: { w, h }
  };
}

/** What all four tests show for the jar on the rig once "Test" has been pressed, else null. */
export function rigRead(state, fid) {
  const f = state.fixtures[fid];
  const jar = seatedIn(state, f.props.seat);
  const tested = Boolean(jar && state.recorder.rows.some(r => r.label === `${fid}|${jar.id}|all`));
  const shown = {};
  for (const t of GAS_TEST_ORDER) {
    shown[t] = tested ? gasTest(jar.props.gas, t) : null;
  }
  return { f, jar, tested, shown };
}

function paintRig(ctx, f, state, b) {
  const F = frameOf(b);
  const r = rigRead(state, f.id);
  const top = topOf(f, b.lay);
  const w = f.size.w;
  let y = top + 2.4;
  for (const t of GAS_TEST_ORDER) {
    const res = r.shown[t];
    say(ctx, GAS_TESTS[t].label, F.x(24), F.y(y), F.size(2.0, 5.8), { color: res ? TEXT : DUST, weight: res ? 700 : 500 });
    say(ctx, res ? res.text : 'not tested', F.x(w - 2.5), F.y(y), F.size(2.0, 5.8), { align: 'right', color: res ? AMBER : DIM, weight: res ? 700 : 500, maxW: F.len(w - 42) });
    y += 4.0;
  }
}

function runRig(state, fid) {
  const r = rigRead(state, fid);
  if (!r.jar) return { noop: 'Put a gas jar on the seat first.' };
  if (r.jar.props.empty) return { noop: 'The jar is empty.' };
  return { x: 1, y: 1, label: `${fid}|${r.jar.id}|all` };
}

registerFixture('gasrig', { paint: paintRig, run: runRig });

/* ------------------------------------------------------------------
   REACTION CARDS, THE KINDS BOARD, AND THE CLICKABLE REACTION TYPES PANEL
   ------------------------------------------------------------------ */

export const RXN_RECT = Object.freeze({ hw: 25.5, hh: 2.95 });

/** A reaction card: its equation (states and all). Clicked, it toggles the currently selected reaction type. */
export const rxn = (id, eqText, at, extra = {}) => ({
  id, kind: 'rxn', label: equationText(equationOf(eqText)), at, props: { eq: eqText, markable: true, marks: {} }, ...extra
});

const KIND_BADGE = { synthesis: 'S', decomposition: 'D', combustion: 'C', 'acid-base': 'A', redox: 'R' };
const KIND_RULE = {
  synthesis: '2+ substances join into 1',
  decomposition: '1 substance splits into 2+',
  combustion: 'burns in O₂',
  'acid-base': 'H⁺ transfers to another molecule',
  redox: 'electrons / oxidation numbers change'
};

function paintRxn(ctx, p, state, o) {
  const lit = Boolean(p.props.flipped);
  const box = slab(ctx, { ...o, lit }, RXN_RECT, lit ? '#33290f' : '#2a2620');
  say(ctx, p.label, o.x, o.y, Math.max(7.2, 2.2 * o.sc), { align: 'center', weight: 600, maxW: box.w - 2.4 * o.sc, color: lit ? AMBER : TEXT });
}

registerPiece('rxn', {
  kind: { r: 6.5, rect: RXN_RECT, nojoin: true },
  paint: paintRxn,
  faceKey: p => `rxn|${p.label}|${p.props.flipped ? 1 : 0}`,
  printed: p => String(p.label)
});

/** The kinds board: shows each card's labeled reaction types below it. */
export function kboardFixture(id, at, { rows, title = 'Furnace log', w = 104, h = 60 } = {}) {
  return { id, kind: 'kboard', label: title, at: { ...at }, size: { w, h }, dials: {}, noRun: true, props: { backdrop: true, rows: rows.map(r => ({ ...r })) } };
}

/**
 * The clickable Reaction Types panel (no dial!): five buttons for Synthesis, Decomposition, Combustion, Acid-base, and Redox.
 * Clicking a button selects that reaction type; clicking a reaction card on the Furnace Log toggles that type on/off.
 */
export function lookFixture(id, at, { w = 42, h = 56, title = 'Reaction types' } = {}) {
  const dials = { look: { min: 1, max: KINDS.length, step: 1, value: 1, label: 'Reaction type', labels: KINDS.map(k => KIND_LABEL[k]) } };
  const btnH = 8.0;
  const gap = 1.4;
  const yStart = 7.4;
  const taps = KINDS.map((k, i) => ({
    x0: 2.5, x1: w - 2.5,
    y0: yStart + i * (btnH + gap),
    y1: yStart + i * (btnH + gap) + btnH,
    dial: 'look', value: i + 1, label: KIND_LABEL[k]
  }));
  return {
    id, kind: 'klook', label: title, at: { ...at }, size: { w, h }, dials, noRun: true,
    props: { backdrop: true, hidden: ['look'], taps, btnH, gap, yStart }
  };
}

registerFixture('klook', {
  paint(ctx, f, state, b) {
    const F = frameOf(b);
    const activeIdx = dialAt(state, f.id, 'look') - 1;
    const { btnH, gap, yStart } = f.props;
    const w = f.size.w;
    KINDS.forEach((k, i) => {
      const y = yStart + i * (btnH + gap);
      const active = i === activeIdx;
      ctx.fillStyle = active ? '#382a0e' : '#16140f';
      ctx.fillRect(F.x(2.5), F.y(y), F.len(w - 5), F.len(btnH));
      ctx.strokeStyle = active ? AMBER : STEEL;
      ctx.lineWidth = active ? 2 : 1;
      ctx.strokeRect(Math.round(F.x(2.5)) + 0.5, Math.round(F.y(y)) + 0.5, Math.round(F.len(w - 5)), Math.round(F.len(btnH)));
      say(ctx, KIND_LABEL[k], F.x(4.4), F.y(y + 3.1), F.size(2.15, 6.4), { color: active ? AMBER : TEXT, weight: 700, maxW: F.len(w - 8) });
      say(ctx, KIND_RULE[k], F.x(4.4), F.y(y + 6.3), F.size(1.65, 5.4), { color: active ? DUST : DIM, maxW: F.len(w - 8) });
    });
    ctx.lineWidth = 1;
  }
});

/** The currently selected reaction type and each card's marks (kind: bool), reconciled with the card's light. */
export function boardRead(state) {
  const f = Object.values(state.fixtures).find(x => x.kind === 'klook');
  if (!f) return null;
  const look = KINDS[dialAt(state, f.id, 'look') - 1];
  const cards = Object.values(state.pieces).filter(p => p.kind === 'rxn');
  const marks = {};
  for (const c of cards) marks[c.id] = { ...(c.props.marks || {}), ...(c.props.atKind === look ? { [look]: Boolean(c.props.flipped) } : {}) };
  return { f, look, cards, marks };
}

/** The reading the board prints for a kind beside one reaction (raw: counts, the oxygen, the hydrogen ion, the oxidation numbers). */
export function readingFor(kind, eq) {
  if (kind === 'synthesis' || kind === 'decomposition') return `${eq.lhs.length} in, ${eq.rhs.length} out`;
  if (kind === 'combustion') { const o = oxygenOf(eq); return o === 'used' ? 'O₂ goes in' : o === 'made' ? 'O₂ comes out' : 'no O₂'; }
  if (kind === 'acid-base') { const t = protonTransfer(eq); return t ? `H⁺: ${pretty(t.donor)} to ${pretty(t.acceptor)}` : 'no H⁺ moves'; }
  const seen = [];
  for (const s of [...eq.lhs, ...eq.rhs]) for (const el of Object.keys(oxNumbers(s.f) || {})) if (!seen.includes(el)) seen.push(el);
  return seen.map(el => {
    const side = list => [...new Set(list.map(s => oxNumbers(s.f)?.[el]).filter(v => v != null))].map(sgn).join('/');
    return `${el} ${side(eq.lhs)}→${side(eq.rhs)}`;
  }).join('  ');
}

function paintBoard(ctx, f, state, b) {
  const F = frameOf(b);
  const bd = boardRead(state);
  const top = f.at.y - f.size.h / 2;
  const w = f.size.w;
  const left = f.at.x - w / 2;
  for (const row of f.props.rows) {
    const dy = row.y + 6.3 - top;
    const dx = row.x - 25.5 - left;
    ctx.fillStyle = '#100f0c';
    ctx.fillRect(F.x(dx), F.y(dy - 2.2), F.len(51), F.len(4.4));
    const cardMarks = bd.marks[row.card] || {};
    const badges = KINDS.filter(k => cardMarks[k]).map(k => KIND_LABEL[k]).join(' · ');
    const lit = cardMarks[bd.look];
    say(ctx, badges || 'none labeled', F.x(dx + 1.2), F.y(dy), F.size(2.0, 6.4), { color: lit ? AMBER : badges ? DUST : DIM, weight: badges ? 700 : 500, maxW: F.len(48.5) });
  }
}

/** Keep what is lit for each kind: the panel's selected kind and the cards' light stay in step. */
function settleKinds(state) {
  const board = Object.values(state.fixtures).find(x => x.kind === 'klook');
  if (!board) return;
  const look = KINDS[dialAt(state, board.id, 'look') - 1];
  for (const c of Object.values(state.pieces)) {
    if (c.kind !== 'rxn') continue;
    const marks = c.props.marks || (c.props.marks = {});
    if (c.props.atKind === look) marks[look] = Boolean(c.props.flipped);
    else { c.props.atKind = look; c.props.flipped = Boolean(marks[look]); }
  }
}

registerFixture('kboard', { paint: paintBoard, settle: settleKinds });

/* ------------------------------------------------------------------
   ANSWERS: what the table says, read by the quest
   ------------------------------------------------------------------ */

/** The kinds the player lit on each card: `{ cardId: Set(kinds) }`. */
export function filedKinds(state) {
  const bd = boardRead(state);
  const out = {};
  if (!bd) return out;
  for (const c of bd.cards) out[c.id] = new Set(Object.entries(bd.marks[c.id]).filter(([, v]) => v).map(([k]) => k));
  return out;
}

/** The kinds a card truly belongs to, from the planner. */
export const kindsOfCard = card => kindsFull(equationOf(card.props.eq));

export { KINDS, KIND_LABEL };

/* ------------------------------------------------------------------
   TOUR WORDS (kit-scoped piece keys so they never collide with Teeter's `pans:rxn`)
   ------------------------------------------------------------------ */

addTourText({
  'pot:kwindow': {
    title: 'Particle view', dials: false,
    text: f => f.props?.seat
      ? 'Place a vessel on the test plate and press "Run" to watch the reaction.'
      : 'Press "Run" to watch the particles react.'
  },
  'pot:oxwalk': {
    title: 'Step-by-step example', dials: false,
    text: 'Press "Next step" (or click steps 1–4) to walk through how an oxidation number is calculated.'
  },
  'pot:burner': {
    title: 'Burner', dials: false,
    text: 'Place the methane jar on the fuel seat and press "Burn" to watch the reaction inside the vessel.'
  },
  'pot:gasrig': {
    title: 'Gas tests', dials: false,
    text: 'Test each gas to determine its contents. Place a gas jar on the seat and press "Test".'
  },
  'pot:klook': {
    title: 'Reaction types', dials: false,
    text: 'Click a reaction type on this panel, then click every reaction card that fits it.'
  }
}, {
  'pot:rxn': ['Reaction cards', 'Click a reaction card to label or unlabel it with the selected reaction type. One reaction can have more than one type.'],
  'pot:kvessel': null,
  gjar: null
});
