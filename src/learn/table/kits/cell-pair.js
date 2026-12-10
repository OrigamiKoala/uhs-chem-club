/**
 * kits/cell-pair.js — two surfaces and a wire (`cellpair`). Brinewire's why-pass (`docs/teaching-pass/brinewire-why-audit.md`, F3).
 *
 * The surface of each electrode, side by side, joined by the wire over the top. Things that happen at a surface:
 *   LEAVE  an atom of the strip turns into an ion and drifts off; its electrons go into the metal and on along the wire.
 *   LAND   an ion comes down onto the strip, takes electrons from the metal and stays as an atom.
 *   O2     an O₂ molecule at the surface takes four electrons (with water) and leaves as OH⁻ (a rusting nail's other half).
 *   CL2    two Cl⁻ each give an electron to the strip and pair up as Cl₂, which rises.
 *   O2GAS  water molecules give electrons to the strip one at a time; four of them make one O₂.
 *   H2     two H⁺ each take an electron and pair up as H₂.
 *   NA     an Na⁺ takes one electron and stays as sodium metal.
 *
 * In a cell, the FORWARD exchange is an atom leaving the anode while an ion lands on the cathode; the REVERSE is the same backwards. Their rates
 * are mass action on the planner's concentrations: forward ∝ the cathode's ions, reverse ∝ the anode's ions, and forward ÷ reverse = K ÷ Q,
 * with K from E°. The voltmeter reads how lopsided the two are: E = (0.0592 ÷ n) log(forward ÷ reverse), so equal rates read 0 V. That is why
 * a cell stops with both ions still in it, why more product ions lower the voltage, and why a concentration cell (K = 1) runs at all.
 *
 * Linked (`of`) to a galvanic cell, a cell under load, a voltmeter cell, a concentration cell, the nails in brine or the supply bench.
 */

import { registerFixture } from './cell-registry.js';
import { METALS, cellE0, logK, fmt } from '../../engine/celldata.js';
import { protectsIron } from '../../engine/celldata.js';
import { galvRead } from './cell-galv.js';
import { loadRead, ccRead, readRead } from './cell-load.js';
import { supplyRead } from './cell-supply.js';
import { addTourText } from '../tour.js';
import {
  METAL, ION, E_INK, DUST, DIM, TEXT, STEEL, hash, ease, clamp, windowBox, dot, ringAt, key, line, events, wander, chargeText
, closeFrame } from './cell-close-draw.js';

const R_ATOM = 1.5;
const R_ION = 1.4;
const LIFE = 2.6;
const DRAWN_MAX = 1.5; // the faster direction is drawn at this many events a second
const O_INK = '#c46a5a';
const ionLab = id => METALS[id]?.ion || '';
const Nm = id => METALS[id].name[0].toUpperCase() + METALS[id].name.slice(1);

/* ------------------------------------------------------------------ what the pair shows, from its source */

/** Draw rates for a forward and a reverse rate (any units): the larger at DRAWN_MAX; a rate under 1/400 of the other is too rare to draw. */
function drawn(fw, rv) {
  const top = Math.max(fw, rv, 1e-300);
  const s = DRAWN_MAX / top;
  const d = v => (v / top < 1 / 400 ? 0 : v * s);
  return { f: d(fw), r: d(rv) };
}

/** The two rates of a cell: forward ∝ cathode ions, reverse ∝ anode ions ÷ K. Logs are kept so huge K stays finite. */
function cellRates(anode, cathode, cA, cC) {
  const n = 2;
  const lk = logK(cellE0(cathode, anode), n);
  const logRatio = lk + Math.log10(cC) - Math.log10(cA); // log10(forward ÷ reverse)
  const fw = 1; const rv = 10 ** -logRatio;
  return { n, logRatio, ...drawn(fw, rv) };
}

/**
 * The case: `{ left, right, flow, rates, counts, foot }`. A face is `{ title, metal, ink, events: [{ kind, rate, ion }], loose: [...] , liquid }`.
 * `flow` is the net electrons a second along the wire, left to right positive.
 */
export function pairRead(state, f) {
  if (Array.isArray(f.props.of)) {
    // several cells: one at a time, a few seconds each, named in each surface's title
    const ids = f.props.of;
    const id = ids[Math.floor(CLOCK / 7) % ids.length];
    const r = pairRead(state, { ...f, props: { ...f.props, of: id } });
    const name = state.fixtures?.[id]?.label || '';
    if (r && name) { r.left = { ...r.left, title: `${name}: ${r.left.title}` }; }
    return r;
  }
  const src = state.fixtures?.[f.props.of];
  if (!src) return null;
  const k = src.kind;
  if (k === 'cellgalv') {
    const r = galvRead(state, src.id);
    const L = src.props.left; const R = src.props.right;
    const lGives = METALS[L].E0 < METALS[R].E0;
    const an = lGives ? L : R; const ca = lGives ? R : L;
    const on = r.ran && r.link === 'bridge';
    const rate = on ? DRAWN_MAX : 0;
    const face = (m, role) => ({
      title: `${Nm(m)} strip${on ? (role === 'an' ? ': atoms leave' : ': ions land') : ''}`, metal: m,
      events: on ? [{ kind: role === 'an' ? 'leave' : 'land', rate, ion: m }] : [],
      loose: [{ id: m, n: 4 }]
    });
    const faces = lGives ? [face(an, 'an'), face(ca, 'ca')] : [face(ca, 'ca'), face(an, 'an')];
    return { left: faces[0], right: faces[1], flow: on ? (lGives ? rate : -rate) : 0, idle: on ? null : 'Run the cell with the salt tube to watch the surfaces.', counts: on && f.props.count ? { an, ca } : null, mass: Boolean(f.props.mass) };
  }
  if (k === 'cellloadrun' || k === 'cellloadread' || k === 'cellloadcc') {
    let an; let ca; let cA; let cC; let on; let swap = false; let sealed = false;
    if (k === 'cellloadrun') {
      const r = loadRead(state, src.id);
      an = src.props.anode; ca = src.props.cathode; cA = r.now.cAnode; cC = r.now.cCathode; on = r.ran;
    } else if (k === 'cellloadread') {
      const r = readRead(state, src.id);
      an = src.props.left; ca = src.props.right; cA = r.aC; cC = r.cC; on = Boolean(src.props.wired ? r.now : true);
    } else {
      const r = ccRead(state, src.id);
      an = src.props.metal; ca = src.props.metal; on = r.ran; sealed = Boolean(src.props.sealed);
      const cl = src.props.cLeft; const cr = src.props.cRight;
      // the dilute side is the anode: its atoms leave as often as ions land on the crowded side
      if (cl <= cr) { cA = cl; cC = cr; } else { cA = cr; cC = cl; swap = true; }
      if (!on) return { idle: 'Run the cell to watch the surfaces.', left: blankFace(an, cl), right: blankFace(ca, cr), flow: 0 };
    }
    const rr = cellRates(an, ca, cA, cC);
    const fw = on ? rr.f : 0; const rv = on ? rr.r : 0;
    const crowd = c => Math.max(1, Math.min(9, Math.round(6 * Math.sqrt(c))));
    const anodeFace = {
      title: `${Nm(an)} strip${sealed ? '' : `, ${fmtC(cA)} ${ionLab(an)}`}`, metal: an,
      events: [{ kind: 'leave', rate: fw, ion: an }, { kind: 'land', rate: rv, ion: an, back: true }], loose: [{ id: an, n: sealed ? 4 : crowd(cA) }]
    };
    const cathodeFace = {
      title: `${Nm(ca)} strip${sealed ? '' : `, ${fmtC(cC)} ${ionLab(ca)}`}`, metal: ca,
      events: [{ kind: 'land', rate: fw, ion: ca }, { kind: 'leave', rate: rv, ion: ca, back: true }], loose: [{ id: ca, n: sealed ? 4 : crowd(cC) }]
    };
    const faces = swap ? [cathodeFace, anodeFace] : [anodeFace, cathodeFace];
    return { left: faces[0], right: faces[1], flow: on ? (swap ? -(fw - rv) : fw - rv) : 0, rates: on ? { fw, rv, logRatio: rr.logRatio, n: rr.n } : null, idle: on ? null : 'Run the cell to watch the surfaces.' };
  }
  if (k === 'celldipnails') {
    const aged = Math.round(src.dials.aged?.value ?? 0) === 1;
    const parts = src.props.partners.map(p => p.metal);
    if (!aged) return { idle: 'Leave the nails a week to watch their surfaces.', left: blankFace('fe', 0), right: blankFace(parts[0], 0), flow: 0, nails: true };
    // one nail at a time, a few seconds each, in the bench's own order
    const which = parts[Math.floor(((stateClock(f) || 0) / 7)) % parts.length];
    const prot = protectsIron(which);
    const R = 1.1;
    const iron = { title: `Iron nail: ${prot ? 'O₂ takes electrons' : 'atoms leave'}`, metal: 'fe', events: prot ? [{ kind: 'o2', rate: R }] : [{ kind: 'leave', rate: R, ion: 'fe' }, { kind: 'o2', rate: R * 0.5 }], loose: [{ id: 'o2', n: 3 }], liquid: '#24332e' };
    const partner = { title: `${Nm(which)}${prot ? ': atoms leave' : ''}`, metal: which, events: prot ? [{ kind: 'leave', rate: R, ion: which }] : [{ kind: 'o2', rate: R * 0.5 }], loose: [{ id: 'o2', n: 3 }], liquid: '#24332e' };
    return { left: iron, right: partner, flow: prot ? -R : R * 0.5, nails: true, which };
  }
  if (k === 'cellsupply') {
    const r = supplyRead(state, src.id);
    const sc = src.props.scene;
    if (sc === 'melt') {
      if (!r.now || !r.now.goes) return { idle: 'Run the supply to watch the electrodes.', left: blankFace('pt', 0, 'melt'), right: blankFace('pt', 0, 'melt'), flow: 0, supply: true };
      const cat = r.now.into === 'left' ? 0 : 1;
      const R = 1.2;
      const catF = { title: 'Electrons pushed in here', metal: 'pt', events: [{ kind: 'na', rate: R }], loose: [{ id: 'na', n: 3 }, { id: 'cl', n: 3 }], liquid: '#3a3228' };
      const anF = { title: 'Electrons pulled out here', metal: 'pt', events: [{ kind: 'cl2', rate: R / 2 }], loose: [{ id: 'na', n: 3 }, { id: 'cl', n: 3 }], liquid: '#3a3228' };
      return { left: cat ? anF : catF, right: cat ? catF : anF, flow: cat ? R : -R, supply: true };
    }
    if (sc === 'compare') {
      if (!r.now) return { idle: 'Run the supply to watch the two anodes.', left: blankFace('pt', 0), right: blankFace('pt', 0), flow: 0, anodes: true };
      const R = 1.2;
      const water = { title: 'Anode in water', metal: 'pt', events: [{ kind: 'o2gas', rate: R / 4 }], loose: [{ id: 'h2o', n: 4 }] };
      const brine = { title: 'Anode in brine', metal: 'pt', events: [{ kind: 'cl2', rate: R / 2 }], loose: [{ id: 'cl', n: 4 }, { id: 'na', n: 3 }] };
      return { left: water, right: brine, flow: 0, anodes: true };
    }
  }
  return null;
}

let CLOCK = 0;
const stateClock = () => CLOCK;
const fmtC = c => (c >= 1 ? `${c.toFixed(1)} M` : c >= 0.01 ? `${c.toFixed(3)} M` : `${c.toFixed(4)} M`);
const blankFace = (m, c, liquid) => ({ title: m === 'pt' ? 'Electrode' : `${Nm(m)}`, metal: m, events: [], loose: m === 'pt' ? (liquid === 'melt' ? [{ id: 'na', n: 3 }, { id: 'cl', n: 3 }] : []) : [{ id: m, n: 4 }], liquid: liquid === 'melt' ? '#3a3228' : undefined });

/* ------------------------------------------------------------------ drawing a face */

const LOOSE = {
  o2: { ink: O_INK, label: 'O₂', r: 0.95 },
  na: { ink: ION.na, label: 'Na⁺', r: 0.95 },
  cl: { ink: ION.cl, label: 'Cl⁻', r: 1.1 },
  h2o: { ink: '#4d7486', label: 'H₂O', r: 0.95 }
};

/** Shorter forms of a surface's title for a narrow close-up: "Cell A: " to "A: ", then the metal's name to its symbol. */
function shortTitles(face) {
  const sym = face.metal && METALS[face.metal] ? METALS[face.metal].symbol : null;
  const a = face.title.replace(' strip,', ',');
  const b2 = a.replace(/^Cell (\w): /, '$1: ');
  const c = sym ? b2.replace(/[A-Z][a-z]+ (strip|nail)(?=[:,]|$)/, sym).replace(/^[A-Z][a-z]+(?=[:,])/, sym) : b2;
  return [a, b2, c].filter((t, i, all) => t !== face.title && all.indexOf(t) === i);
}

function paintFace(ctx, F, b, box, face, clock, seed) {
  windowBox(ctx, F, box.x, box.y, box.w, box.h, face.liquid);
  const tsz = F.size(1.9, 6);
  line(ctx, F, face.title, box.x + 0.6, box.y - 1.8, tsz, { color: TEXT, weight: 700, maxW: box.w - 0.8, alt: shortTitles(face) });
  // particle labels keep clear of the title (at a small scale the title's letters reach down into the window)
  F.labels?.push({ x0: F.x(box.x), x1: F.x(box.x + box.w), y0: F.y(box.y - 1.8) - tsz * 0.7, y1: F.y(box.y - 1.8) + tsz * 0.7 });
  const m = face.metal;
  const mInk = METAL[m] || '#9a9690';
  const step = R_ATOM * 2.15;
  const cols = Math.max(4, Math.floor((box.w - 1.4) / step));
  const x0 = box.x + (box.w - cols * step) / 2 + step / 2;
  const faceY = box.y + box.h - 0.8 - R_ATOM * 3.2;
  const top = faceY - step * 0.95;
  const water = { x: box.x + 0.6, y: box.y + 0.6, w: box.w - 1.2, h: Math.max(2, top - box.y - 2.2) };
  const live = [];
  face.events.forEach((ev, k) => events(clock, ev.rate, seed + 13 * k, ev.kind === 'o2gas' ? LIFE * 2 : LIFE).forEach(e => live.push({ ...e, ev, col: Math.floor(e.h(1) * cols) })));
  for (let c = 0; c < cols; c++) dot(ctx, F, b, x0 + c * step, faceY + step * 0.95, R_ATOM, mInk);
  for (let c = 0; c < cols; c++) {
    if (live.some(e => e.ev.kind === 'leave' && e.col === c && e.g > 0.25)) continue;
    dot(ctx, F, b, x0 + c * step, faceY, R_ATOM, mInk);
  }
  let k = 0;
  for (const q of face.loose || []) {
    const s = LOOSE[q.id] || { ink: ION[q.id] || '#9aa3b8', label: ionLab(q.id), r: R_ION };
    for (let i = 0; i < q.n; i++, k++) { const p = wander(k, seed, clock, water, 1.3, R_ION * 1.15); dot(ctx, F, b, p.x, p.y, s.r, s.ink, s.label); }
  }
  let out = 0; let inn = 0;
  for (const e of live) {
    const cx = x0 + e.col * step;
    const from = { x: clamp(cx + (e.h(3) - 0.5) * 8, water.x + R_ION, water.x + water.w - R_ION), y: water.y + 1.2 + e.h(4) * water.h * 0.5 };
    const g = e.g; const ev = e.ev;
    const eDown = (k, n, sign) => { // electrons between the surface and the metal below: sign +1 going in (down), −1 coming up
      for (let j = 0; j < n; j++) {
        const kk = ease(clamp(k * 1.4 - j * 0.2));
        const y = sign > 0 ? faceY + (faceY + step * 1.6 - faceY) * kk : faceY + step * 1.6 + (top - faceY - step * 1.6) * kk;
        dot(ctx, F, b, cx + (j - (n - 1) / 2) * 0.9, y, 0.42, E_INK);
      }
    };
    if (ev.kind === 'leave') {
      const n = METALS[ev.ion].n;
      if (g < 0.25) dot(ctx, F, b, cx, faceY, R_ATOM, mInk);
      if (g > 0.15 && g < 0.5) eDown((g - 0.15) / 0.35, n, 1);
      if (g >= 0.25) { const k = ease(clamp((g - 0.25) / 0.75)); dot(ctx, F, b, cx + (from.x - cx) * k, faceY + (from.y - faceY) * k, R_ION, ION[ev.ion], ionLab(ev.ion)); }
      if (ev.back) ringAt(ctx, F, cx + (from.x - cx) * ease(clamp((g - 0.25) / 0.75)), faceY + (from.y - faceY) * ease(clamp((g - 0.25) / 0.75)), R_ION * 1.6, DIM, 0.18);
      out++;
    } else if (ev.kind === 'land') {
      const n = METALS[ev.ion].n;
      const k = ease(clamp(g / 0.4));
      if (g < 0.62) dot(ctx, F, b, from.x + (cx - from.x) * k, from.y + (top - from.y) * k, R_ION, ION[ev.ion], ionLab(ev.ion));
      if (g > 0.35 && g < 0.62) eDown((g - 0.35) / 0.27, n, -1);
      if (g >= 0.62) dot(ctx, F, b, cx, top, R_ATOM, METAL[ev.ion], METALS[ev.ion].symbol);
      if (ev.back && g < 0.62) ringAt(ctx, F, from.x + (cx - from.x) * k, from.y + (top - from.y) * k, R_ION * 1.6, DIM, 0.18);
      inn++;
    } else if (ev.kind === 'o2') {
      const k = ease(clamp(g / 0.4));
      if (g < 0.6) { dot(ctx, F, b, from.x + (cx - 0.5 - from.x) * k, from.y + (top - from.y) * k, 0.8, O_INK, 'O₂'); dot(ctx, F, b, from.x + (cx + 0.5 - from.x) * k, from.y + (top - from.y) * k, 0.8, O_INK); }
      if (g > 0.35 && g < 0.62) eDown((g - 0.35) / 0.27, 4, -1);
      if (g >= 0.6) [0, 1].forEach(j => { const kk = ease(clamp((g - 0.6) / 0.4)); dot(ctx, F, b, cx + (j ? 1 : -1) * (0.8 + kk * 4), top - kk * (top - water.y - 2), 0.9, ION.oh, j ? '' : 'OH⁻'); });
      inn++;
    } else if (ev.kind === 'cl2' || ev.kind === 'h2' || ev.kind === 'na') {
      const pair = ev.kind !== 'na';
      const ink = ev.kind === 'cl2' ? ION.cl : ev.kind === 'h2' ? ION.h : ION.na;
      const lab = ev.kind === 'cl2' ? 'Cl⁻' : ev.kind === 'h2' ? 'H⁺' : 'Na⁺';
      const gives = ev.kind === 'cl2';
      const k = ease(clamp(g / 0.4));
      const spots = pair ? [cx - 1.3, cx + 1.3] : [cx];
      spots.forEach((sx, j) => {
        const fx = from.x + (j ? 2 : -2);
        if (g < 0.6) dot(ctx, F, b, fx + (sx - fx) * k, from.y + (top - from.y) * k, R_ION, ink, lab);
      });
      if (g > 0.38 && g < 0.62) eDown((g - 0.38) / 0.24, spots.length, gives ? 1 : -1);
      if (g >= 0.6) {
        const kk = ease(clamp((g - 0.6) / 0.4));
        if (pair) spots.forEach((sx, j) => dot(ctx, F, b, sx + (cx + (j ? 0.6 : -0.6) - sx) * Math.min(1, kk * 3), top - kk * (top - water.y - 2), 0.85, ev.kind === 'cl2' ? '#a8c47a' : '#e8e2d6', j ? '' : (ev.kind === 'cl2' ? 'Cl₂' : 'H₂')));
        else dot(ctx, F, b, cx, top, R_ATOM, METAL.na, 'Na');
      }
      if (gives) out++; else inn++;
    } else if (ev.kind === 'o2gas') {
      // two waters come to the surface; four electrons go into the electrode one at a time; an O₂ forms and rises
      const k = ease(clamp(g / 0.2));
      const spots = [cx - 1.2, cx + 1.2];
      spots.forEach((sx, j) => { const fx = from.x + (j ? 2 : -2); if (g < 0.75) dot(ctx, F, b, fx + (sx - fx) * k, from.y + (top - from.y) * k, 0.95, '#4d7486', 'H₂O'); });
      for (let j = 0; j < 4; j++) {
        const t0 = 0.22 + j * 0.13;
        if (g > t0 && g < t0 + 0.13) { const kk = ease((g - t0) / 0.13); dot(ctx, F, b, cx, top + (faceY + step * 1.6 - top) * kk, 0.42, E_INK); }
      }
      if (g > 0.75) { const kk = ease(clamp((g - 0.75) / 0.25)); [0, 1].forEach(j => dot(ctx, F, b, cx + (j ? 0.6 : -0.6), top - kk * (top - water.y - 2), 0.8, O_INK, j ? '' : 'O₂')); }
      out++;
    }
  }
  return { faceY, x0, step, cols, top };
}

/* ------------------------------------------------------------------ the fixture */

function paintPair(ctx, f, state, b) {
  const F = closeFrame(b);
  const clock = b.clock || 0;
  CLOCK = clock;
  const r = pairRead(state, f);
  if (!r) return;
  const sz = F.size(2.0, 6);
  const gap = r.anodes ? 4 : 10;
  const top = 9;
  const foot = (r.rates ? 11 : r.counts ? 7.6 : 5.4) + 3.2;
  const fw = (f.size.w - 4 - gap) / 2; const fh = f.size.h - top - foot;
  const A = { x: 2, y: top, w: fw, h: fh }; const B = { x: 2 + fw + gap, y: top, w: fw, h: fh };
  paintFace(ctx, F, b, A, r.left, clock, 31);
  paintFace(ctx, F, b, B, r.right, clock, 77);
  // the wire, from under each surface, over the top
  if (!r.anodes) {
    const ya = A.y + A.h - 0.6; const yTop = 3.2;
    const pts = [[A.x + 0.6, ya], [0.9, ya], [0.9, yTop], [f.size.w - 0.9, yTop], [f.size.w - 0.9, ya], [B.x + B.w - 0.6, ya]];
    ctx.strokeStyle = '#6b625a'; ctx.lineWidth = Math.max(1.4, F.len(0.45)); ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(F.x(x), F.y(y)) : ctx.moveTo(F.x(x), F.y(y)))); ctx.stroke(); ctx.lineWidth = 1;
    if (r.supply) {
      // the supply in the wire: a long and a short plate
      const mx = f.size.w / 2;
      ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(mx - 3), F.y(yTop - 1.6), F.len(6), F.len(3.2));
      ctx.strokeStyle = TEXT; ctx.lineWidth = Math.max(1.2, F.len(0.35));
      ctx.beginPath(); ctx.moveTo(F.x(mx - 0.7), F.y(yTop - 1.5)); ctx.lineTo(F.x(mx - 0.7), F.y(yTop + 1.5)); ctx.moveTo(F.x(mx + 0.7), F.y(yTop - 0.8)); ctx.lineTo(F.x(mx + 0.7), F.y(yTop + 0.8)); ctx.stroke(); ctx.lineWidth = 1;
      line(ctx, F, 'Supply', mx + 3.6, yTop, F.size(1.8, 6), { color: DUST });
    }
    // electrons along the wire at the net rate, in its direction
    const lens = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
    const total = lens.reduce((s, v) => s + v, 0);
    const at = d => { let i = 0; while (i < lens.length - 1 && d > lens[i]) { d -= lens[i]; i++; } const u = lens[i] ? d / lens[i] : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u]; };
    const net = r.flow;
    if (Math.abs(net) > 0.02) {
      const nDots = Math.max(2, Math.min(10, Math.round(Math.abs(net) * 5)));
      for (let j = 0; j < nDots; j++) {
        let u = ((clock * Math.abs(net) * 0.12) + j / nDots) % 1;
        if (net < 0) u = 1 - u;
        const [x, y] = at(u * total);
        dot(ctx, F, b, x, y, 0.5, E_INK);
      }
    } else if (r.rates) line(ctx, F, 'no net flow', f.size.w / 2, 1.6, F.size(1.8, 6), { color: DIM, align: 'center' });
  }
  let y = top + fh + 2.6;
  // the key: every kind of particle drawn, by its own ink (at 3D On the particles carry no labels)
  {
    const entries = [];
    const add = (ink, name) => { if (ink && !entries.some(e => e.name === name)) entries.push({ ink, name }); };
    for (const face of [r.left, r.right]) {
      add(METAL[face.metal] || '#9a9690', face.metal === 'pt' ? 'electrode' : `${METALS[face.metal].symbol} atom`);
      for (const q of face.loose || []) { const l = LOOSE[q.id]; add(l ? l.ink : ION[q.id], l ? l.label : ionLab(q.id)); }
      for (const ev of face.events) {
        if (ev.ion) add(ION[ev.ion], ionLab(ev.ion));
        if (ev.kind === 'o2') { add(O_INK, 'O₂'); add(ION.oh, 'OH⁻'); }
        if (ev.kind === 'cl2') add('#a8c47a', 'Cl₂');
        if (ev.kind === 'o2gas') add(O_INK, 'O₂');
        if (ev.kind === 'na') add(METAL.na, 'Na metal');
      }
    }
    add(E_INK, 'electron');
    let x = 2;
    for (const e of entries) {
      if (x + 4 + e.name.length * (sz * 0.6) / F.len(1) > f.size.w - 2) break;
      x += key(ctx, F, x, y, e.ink, e.name, sz);
    }
    y += 3.2;
  }
  if (r.idle) { line(ctx, F, r.idle, 2, y, sz, { color: DUST, maxW: f.size.w - 4, alt: [r.idle.replace(/ with the salt tube| a week/, ''), r.idle.replace(/ (with the salt tube|a week) to watch .*$| to watch .*$/, '.')] }); return; }
  if (r.rates) {
    const { fw: a, rv: c } = r.rates;
    const lw = 15; const bx = 2 + lw; const bw = f.size.w - lw - 6;
    [['forward', a, E_INK], ['reverse', c, '#d4ccc0']].forEach(([name, v, ink], i) => {
      const yy = y + i * 3.2;
      line(ctx, F, name, 2, yy, sz, { color: ink, weight: 700, maxW: lw - 1 });
      ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(bx), F.y(yy - 0.8), F.len(bw), Math.max(2, F.len(1.6)));
      const len = (v / DRAWN_MAX) * bw;
      if (len > 0.05) { ctx.fillStyle = ink; ctx.fillRect(F.x(bx), F.y(yy - 0.8), Math.max(1.5, F.len(len)), Math.max(2, F.len(1.6))); }
      else if (i === 1 && r.rates.logRatio > 2.6) line(ctx, F, `1 for every 10^${Math.round(r.rates.logRatio)} forward: too rare to draw`, bx + 0.6, yy, F.size(1.8, 6), { color: DIM, maxW: bw - 1, alt: [`1 per 10^${Math.round(r.rates.logRatio)} forward: too rare to draw`, `1 per 10^${Math.round(r.rates.logRatio)}: too rare to draw`] });
    });
    line(ctx, F, 'Equal rates: no net flow, 0 V.', 2, y + 6.4, F.size(1.8, 6), { color: DIM, maxW: f.size.w - 4 });
    return;
  }
  if (r.counts) {
    const n = Math.floor(clock * DRAWN_MAX * 0.999);
    const { an, ca } = r.counts;
    const txt = r.mass
      ? `One ${METALS[ca].symbol} atom (${fmt(METALS[ca].M, 1)} u) lands per ${METALS[an].symbol} atom (${fmt(METALS[an].M, 1)} u) lost.`
      : `Each ${METALS[an].symbol} atom that leaves sends ${METALS[an].n} electrons over.`;
    void n;
    const short = r.mass
      ? `1 ${METALS[ca].symbol} (${fmt(METALS[ca].M, 1)} u) lands per ${METALS[an].symbol} (${fmt(METALS[an].M, 1)} u) lost.`
      : `Each ${METALS[an].symbol} that leaves sends ${METALS[an].n} e⁻ over.`;
    line(ctx, F, txt, 2, y, F.size(1.9, 6), { color: TEXT, weight: 700, maxW: f.size.w - 4, alt: [short] });
    line(ctx, F, 'Slowed down and enlarged.', 2, y + 3.2, F.size(1.8, 6), { color: DIM, maxW: f.size.w - 4 });
    return;
  }
  line(ctx, F, 'Slowed down and enlarged.', 2, y, F.size(1.8, 6), { color: DIM, maxW: f.size.w - 4 });
}

registerFixture('cellpair', { paint: paintPair, live: () => true, flat3d: true });

/** Two surfaces and a wire for the fixture `of`. `count` adds the atoms-for-electrons line; `mass` gives each atom's mass. */
export function pairFixture(id, at, { of, w = 84, h = 44, count = false, mass = false, title = 'Close-up: both surfaces' } = {}) {
  return { id, kind: 'cellpair', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: {}, props: { of, count, mass } };
}

addTourText({ 'cell:cellpair': { title: 'Close-up', dials: false, text: 'Both electrode surfaces, enlarged and slowed down.' } }, {});
void STEEL; void hash; void chargeText;
