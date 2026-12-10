/**
 * kits/cell-face.js — the strip's surface, close up (`cellface`). Brinewire's why-pass (`docs/teaching-pass/brinewire-why-audit.md`, F1, F5, F6).
 *
 *   SWAP  (`mode: 'swap'`) a strip's surface in a solution, linked to a dip rack, a redox beaker or a fixed pair. The strip is two rows of its
 *         atoms; the solution's ions move in the water above. An ion that reaches the surface either TAKES electrons (amber dots hop from a
 *         surface atom, through the metal, to the ion; the ion turns into an atom and stays as coat; the atom that gave them turns into an
 *         ion and drifts off) or BOUNCES (it touches and leaves with nothing passed). In acid, two H⁺ each take one electron and pair up as
 *         H₂, which rises. Spectator ions move about and touch nothing. Which of these happens is the planner's (`dipResult`).
 *   PLATE (`mode: 'plate'`) the cathode of the supply bench during a plating run: electrons come in along the wire at a rate set by the
 *         current; each landing ion waits for as many electrons as its charge before it becomes an atom. Counters give electrons and atoms.
 *   FOUR  (`mode: 'four'`) the four sealed reactions of `q1-halves` 8, one event each, every particle carrying its charge; no electrons drawn.
 *
 * Every picture is a pure function of the table state and the clock (`cell-close-draw.js` `events`).
 */

import { registerFixture } from './cell-registry.js';
import { METALS, displaces, givesHydrogen } from '../../engine/celldata.js';
import { dipResult } from '../../engine/celldata-q2-activity.js';
import { WINDOWS } from '../../engine/celldata-q1.js';
import { dipRead } from './cell-dip.js';
import { supplyRead, resultOf } from './cell-supply.js';
import { addTourText } from '../tour.js';
import {
  METAL, ION, E_INK, DUST, DIM, TEXT, hash, ease, clamp, windowBox, dot, ringAt, key, line, events, wander, chargeText
, closeFrame } from './cell-close-draw.js';

const R_ATOM = 1.6;
const R_ION = 1.5;
const symToId = s => Object.keys(METALS).find(k => METALS[k].symbol === s) || null;
const ionLabel = (id, sealed = false) => (id === 'h' ? 'H⁺' : sealed ? `X${chargeText(METALS[id].n)}` : METALS[id].ion);
const nOf = id => (id === 'h' ? 1 : METALS[id].n);
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const SPECTATOR = { so4: { label: 'SO₄²⁻', ink: ION.so4 }, no3: { label: 'NO₃⁻', ink: ION.no3 }, cl: { label: 'Cl⁻', ink: ION.cl } };

/* ------------------------------------------------------------------ what one panel shows */

/**
 * A panel's case: `{ metal, ions: [{ id, takes }], gas, spectator, sealed, title }` or `{ empty }`. `takes` is whether that ion takes
 * electrons from the strip (the planner's displacement); `gas` whether H⁺ takes them (acid).
 */
function caseOf(state, src) {
  if (src.fixed) {
    const { metal, ion } = src.fixed;
    return { metal, ions: [{ id: ion, takes: ion === 'h' ? givesHydrogen(metal) : displaces(metal, ion) }], gas: ion === 'h' && givesHydrogen(metal), spectator: ion === 'ag' ? 'no3' : ion === 'h' ? 'cl' : 'so4', title: `${METALS[metal].name[0].toUpperCase()}${METALS[metal].name.slice(1)} in ${ionLabel(ion)}` };
  }
  const f = state.fixtures?.[src.of];
  if (!f) return { empty: 'No strip.' };
  if (f.kind === 'cellredox') {
    const w = WINDOWS[f.props.reaction];
    return caseOf(state, { fixed: { metal: symToId(w.strip), ion: symToId(w.coat) } });
  }
  if (f.kind === 'celldip') {
    const rows = dipRead(state, f.id);
    // the strip in a beaker now, else the last strip dipped
    let row = rows.find(r => r.now);
    let m; let sealed;
    if (row) { m = row.now.id; sealed = Boolean(row.now.piece.props.sealed); }
    else {
      row = [...rows].reverse().find(r => r.tried.length);
      if (!row) return { empty: 'Dip a strip to look at its surface.' };
      m = row.tried[row.tried.length - 1].id;
      sealed = Boolean(state.pieces?.[`s-${m}`]?.props?.sealed || Object.values(state.pieces || {}).find(pc => pc.props?.metal === m)?.props?.sealed);
    }
    const bk = row.bk.ion;
    const res = dipResult(m, bk);
    const name = sealed ? 'Strip X' : `${METALS[m].name[0].toUpperCase()}${METALS[m].name.slice(1)}`;
    if (bk === 'acid') return { metal: m, sealed, ions: [{ id: 'h', takes: res.gas }], gas: res.gas, spectator: 'cl', title: `${name} in acid` };
    if (bk === 'mix') return { metal: m, sealed, ions: ['cu', 'fe'].map(id => ({ id, takes: res.coats.includes(id) })), gas: false, spectator: 'so4', title: `${name} in Cu²⁺ and Fe²⁺` };
    return { metal: m, sealed, ions: [{ id: bk, takes: res.coats.includes(bk) }], gas: false, spectator: bk === 'ag' ? 'no3' : 'so4', title: `${name} in ${METALS[bk].ion}` };
  }
  return { empty: 'No strip.' };
}

/** Electrons passed so far by a stream of hand-offs (`rate` a second, `per` electrons each), counted from the table's clock. */
function handed(clock, rate, seed, life, per) {
  if (!clock || !(rate > 0)) return 0;
  const slot = 0.25; const lam = rate * slot;
  const s1 = Math.floor((clock - life) / slot);
  let n = 0;
  for (let sl = Math.max(0, s1 - 4000); sl <= s1; sl++) n += Math.floor(lam + hash(sl, seed + 11));
  return n * per;
}

const RATE_TAKE = 0.55;
const RATE_BOUNCE = 0.7;
const LIFE_TAKE = 3.2;
const LIFE_BOUNCE = 2.0;

function paintSwapPanel(ctx, F, b, box, cs, clock, seed) {
  windowBox(ctx, F, box.x, box.y, box.w, box.h);
  const sz = F.size(2.0, 6);
  line(ctx, F, cs.title || '', box.x + 0.8, box.y - 1.8, sz, { color: TEXT, weight: 700, maxW: box.w - 1 });
  if (cs.empty) { line(ctx, F, cs.empty, box.x + box.w / 2, box.y + box.h / 2, sz, { align: 'center', maxW: box.w - 3, alt: ['Dip a strip to see it up close.', 'Dip a strip.'] }); return { passed: 0 }; }
  const m = cs.metal; const sealed = cs.sealed;
  const mInk = sealed ? '#8a8780' : METAL[m];
  const step = R_ATOM * 2.15;
  const cols = Math.max(4, Math.floor((box.w - 1.6) / step));
  const x0 = box.x + (box.w - cols * step) / 2 + step / 2;
  const faceY = box.y + box.h - 0.8 - R_ATOM * 3.3; // centre of the top row of atoms
  const water = { x: box.x + 0.6, y: box.y + 0.6, w: box.w - 1.2, h: faceY - box.y - R_ATOM * 2.6 };
  const takers = cs.ions.filter(i => i.takes);
  const bouncers = cs.ions.filter(i => !i.takes);
  const coatShare = takers.length ? clamp(clock / 45) * 0.7 : 0;
  const coatInk = takers.length && takers[0].id !== 'h' ? METAL[takers[0].id] : null;
  // events: hand-offs (with gas in acid) and bounces; each picks a spot on the surface
  const live = [];
  takers.forEach((ion, k) => events(clock, RATE_TAKE / takers.length, seed + 10 * k, LIFE_TAKE).forEach(e => live.push({ ...e, ion, kind: cs.gas ? 'gas' : 'take', col: 1 + Math.floor(e.h(1) * (cols - 3)) })));
  bouncers.forEach((ion, k) => events(clock, RATE_BOUNCE / Math.max(1, bouncers.length), seed + 50 + 10 * k, LIFE_BOUNCE).forEach(e => live.push({ ...e, ion, kind: 'bounce', col: Math.floor(e.h(1) * cols) })));
  const busy = new Set();
  // the strip: a back row, and the surface row whose atoms can leave
  for (let c = 0; c < cols; c++) dot(ctx, F, b, x0 + c * step, faceY + step * 0.95, R_ATOM, mInk);
  for (let c = 0; c < cols; c++) {
    const leaving = live.find(e => (e.kind === 'take' || e.kind === 'gas') && c === e.col && e.g > 0.42);
    if (leaving) continue;
    const coated = coatInk && hash(c, seed + 99) < coatShare;
    dot(ctx, F, b, x0 + c * step, faceY, R_ATOM, coated ? coatInk : mInk);
    if (coated) dot(ctx, F, b, x0 + c * step, faceY - step * 0.92, R_ATOM, coatInk);
  }
  // loose ions in the water: the solution's own, the strip's ions it has given, and spectators
  const loose = [];
  cs.ions.forEach((ion, k) => { for (let i = 0; i < 3; i++) loose.push({ ink: ION[ion.id], label: ionLabel(ion.id), r: R_ION, i: i + k * 7, s: seed + 200 + k }); });
  const given = takers.length && !cs.gas ? Math.round(1 + coatShare * 4) : cs.gas ? Math.round(1 + clamp(clock / 45) * 3) : 0;
  for (let i = 0; i < given; i++) loose.push({ ink: ION[m] || '#9aa3b8', label: ionLabel(m, sealed), r: R_ION, i: i + 40, s: seed + 300 });
  const sp = SPECTATOR[cs.spectator];
  for (let i = 0; i < 3; i++) loose.push({ ink: sp.ink, label: sp.label, r: R_ION * 1.15, i: i + 60, s: seed + 400 });
  loose.forEach((q, k) => { const p = wander(k, seed, clock, water, 1.4, R_ION * 1.15); dot(ctx, F, b, p.x, p.y, q.r, q.ink, q.label); });
  // the events
  let lastIon = null;
  for (const e of live) {
    const cx = x0 + e.col * step;
    const from = { x: clamp(cx + (e.h(3) - 0.5) * 8, water.x + R_ION, water.x + water.w - R_ION), y: water.y + 1.5 + e.h(4) * Math.max(1, water.h * 0.4) };
    const top = faceY - step * 0.95; // an ion sitting on the surface
    const ink = ION[e.ion.id]; const lab = ionLabel(e.ion.id);
    if (e.kind === 'bounce') {
      const g = e.g; const k = g < 0.5 ? ease(g / 0.5) : 1 - ease((g - 0.5) / 0.5);
      const x = from.x + (cx - from.x) * k; const y = from.y + (top - from.y) * k;
      dot(ctx, F, b, x, y, R_ION, ink, lab);
      if (Math.abs(g - 0.5) < 0.12) ringAt(ctx, F, x, y, R_ION * 1.7, DIM, 0.2);
      continue;
    }
    const nI = nOf(e.ion.id); const nM = METALS[m].n; const gg = gcd(nI, nM);
    const ionsPer = Math.min(3, nM / gg); // ions that land per atom that leaves
    const atomsPer = Math.min(2, nI / gg);
    const spots = Array.from({ length: ionsPer }, (_, k) => cx + (k - (ionsPer - 1) / 2) * step * 1.6);
    const g = e.g;
    // 0–0.32 the ions come down; 0.32–0.52 electrons hop from the atom(s) to the ions; 0.52–1 the atom leaves as an ion, the ions are atoms now
    spots.forEach((sx, k) => {
      const k1 = ease(clamp(g / 0.32));
      const fx = from.x + (k - (ionsPer - 1) / 2) * 3;
      const x = fx + (sx - fx) * k1; const y = from.y + (top - from.y) * k1;
      if (g < 0.52) { dot(ctx, F, b, x, y, R_ION, ink, lab); lastIon = { x, y }; }
      else if (e.kind === 'take') dot(ctx, F, b, sx, top, R_ATOM, METAL[e.ion.id], METALS[e.ion.id].symbol);
      else {
        // two hydrogen atoms pair up and rise as H₂
        const k2 = ease(clamp((g - 0.52) / 0.18));
        const mid = cx; const hx = sx + (mid + (k ? 0.55 : -0.55) - sx) * k2;
        const rise = ease(clamp((g - 0.7) / 0.3)) * (top - water.y - 2);
        dot(ctx, F, b, hx, top - rise, 0.7, '#e8e2d6', k === 0 && g > 0.7 ? 'H₂' : '');
      }
    });
    // the electrons: nI per ion, from the giving atom(s) on the surface to the ions, through the metal
    if (g > 0.3 && g < 0.54) {
      const k = clamp((g - 0.3) / 0.22);
      const per = e.kind === 'gas' ? 1 : nI;
      let idx = 0;
      spots.forEach(sx => {
        for (let j = 0; j < per; j++, idx++) {
          const ax = cx + (idx % atomsPer) * step * 0.2; const ay = faceY;
          const kk = ease(clamp(k * 1.3 - j * 0.25));
          dot(ctx, F, b, ax + (sx - ax) * kk + j * 0.5, ay + (top - ay) * kk, 0.45, E_INK);
        }
      });
    }
    // the atom that gave its electrons, now an ion, drifting off
    if (g > 0.42) {
      for (let a = 0; a < atomsPer; a++) {
        const k = ease(clamp((g - 0.5) / 0.5));
        const x = cx + a * step * 0.2 + (e.h(6) - 0.5) * 10 * k; const y = faceY + (water.y + 2 - faceY) * k;
        dot(ctx, F, b, x, y, R_ION, ION[m] || '#9aa3b8', ionLabel(m, sealed));
      }
    }
  }
  void lastIon;
  const per = cs.gas ? 2 : (() => { const nI = nOf(takers[0]?.id || m); const nM = METALS[m].n; const gg = gcd(nI, nM); return Math.min(3, nM / gg) * nI; })();
  return { passed: takers.length ? handed(clock, RATE_TAKE, seed, LIFE_TAKE, per) : 0, takers, bouncers };
}

function paintSwap(ctx, f, state, b) {
  const F = closeFrame(b);
  const p = f.props;
  const clock = b.clock || 0;
  const srcs = p.of ? (Array.isArray(p.of) ? p.of.map(of => ({ of })) : [{ of: p.of }]) : (p.fixed || []).map(fx => ({ fixed: fx }));
  const n = srcs.length;
  const gap = 3;
  const pw = (f.size.w - 4 - gap * (n - 1)) / n;
  const top = 4.6;
  const sz = F.size(2.0, 6);
  const cases = srcs.map(src => caseOf(state, src));
  // the key: every kind of particle in the panels, by its own ink; then how many electrons have passed
  const entries = [];
  const add = (ink, name) => { if (!entries.some(e => e.name === name)) entries.push({ ink, name }); };
  for (const cs of cases) {
    if (cs.empty) continue;
    add(cs.sealed ? '#8a8780' : METAL[cs.metal], `${cs.sealed ? 'X' : METALS[cs.metal].symbol} atom`);
    for (const ion of cs.ions) {
      add(ION[ion.id], ionLabel(ion.id));
      if (ion.takes && ion.id !== 'h') add(METAL[ion.id], `${METALS[ion.id].symbol} atom`);
    }
    if (cs.ions.some(i => i.takes)) add(ION[cs.metal] || '#9aa3b8', ionLabel(cs.metal, cs.sealed));
    if (cs.gas) add('#e8e2d6', 'H₂');
    add(SPECTATOR[cs.spectator].ink, SPECTATOR[cs.spectator].label);
  }
  add(E_INK, 'electron');
  // lay the key out first, so the panels leave room for as many rows as it wraps to at this scale
  let keyRows = 1; let rx = 2;
  for (const e of entries) {
    const need = 4 + e.name.length * (sz * 0.6) / F.len(1);
    if (rx + need > f.size.w - 2) { rx = 2; keyRows++; }
    rx += need;
  }
  const ph = Math.max(8, Math.min(f.size.h - top - swapFoot(n), f.size.h - top - (2.6 + 3.2 * keyRows + 1.6)));
  let total = 0;
  cases.forEach((cs, i) => { total += paintSwapPanel(ctx, F, b, { x: 2 + i * (pw + gap), y: top, w: pw, h: ph }, cs, clock, 17 + i * 101).passed; });
  const ky = top + ph + 2.6;
  let x = 2; let yy = ky;
  for (const e of entries) {
    const need = 4 + e.name.length * (sz * 0.6) / F.len(1);
    if (x + need > f.size.w - 2) { x = 2; yy += 3.2; }
    x += key(ctx, F, x, yy, e.ink, e.name, sz);
  }
  const anyTake = cases.some(c => c.ions?.some(i => i.takes));
  const any = cases.some(c => !c.empty);
  line(ctx, F, 'Slowed down and enlarged.', 2, yy + 3.2, F.size(1.8, 6), { color: DIM, maxW: f.size.w * 0.5, alt: ['Slowed, enlarged.', 'Enlarged.'] });
  if (any) line(ctx, F, `Electrons passed: ${anyTake ? total : 0}`, f.size.w - 2, yy + 3.2, sz, { align: 'right', color: TEXT, weight: 700 });
}

/** The rows the swap key needs for a fixture: one for each source, one more for the line under them. */
export const swapFoot = n => 8.2 + 3.2 * Math.max(0, n - 1) + 3.2;

/* ------------------------------------------------------------------ plate: electrons counted against atoms */

const PLAYS = new Map();
const PLAY_MAX = 8;

/** The run to play, as drawn: electron dots in all, dots a second, how long, and when it started (table clock). */
export function plateRun(state, f, clock) {
  const src = state.fixtures?.[f.props.of];
  if (!src) return null;
  const r = supplyRead(state, src.id);
  const sp = src.props;
  const metal = sp.metal || 'cu';
  const sealed = sp.scene === 'weigh';
  const n = METALS[metal].n;
  if (sealed) {
    // The sealed plate shows how many electrons each atom takes, never the charge (that is the answer): a steady loop.
    return { metal, n, sealed, rate: 2.4, dots: Infinity, start: 0, unitC: null };
  }
  if (!r.now) return { metal, n, sealed, rate: 0, dots: 0, start: 0, unitC: null, idle: true };
  const runs = (sp.combos || []).map((_, i) => resultOf(src, i)).filter(Boolean);
  const qMax = Math.max(...runs.map(x => x.q));
  const tMax = Math.max(...runs.map(x => x.t));
  const unitC = qMax / (24 * n); // the largest run draws 24 atoms
  const k = PLAY_MAX / tMax;
  const dots = Math.round(r.now.q / unitC);
  const rate = r.now.I / (unitC * k);
  const sig = `${r.now.c}|${Math.round(src.dials.seen?.value ?? 0)}|${Math.round(src.dials.runs?.value ?? 0)}`;
  const key0 = f.id;
  let g = PLAYS.get(key0);
  if (!g || g.sig !== sig) { g = { sig, start: clock }; PLAYS.set(key0, g); }
  return { metal, n, sealed, rate, dots, start: g.start, unitC, I: r.now.I, t: r.now.t, q: r.now.q };
}

function paintPlate(ctx, f, state, b) {
  const F = closeFrame(b);
  const clock = b.clock || 0;
  const run = plateRun(state, f, clock);
  const sz = F.size(2.0, 6);
  const box = { x: 2, y: 4.6, w: f.size.w - 4, h: f.size.h - 13.4 };
  windowBox(ctx, F, box.x, box.y, box.w, box.h);
  if (!run) return;
  const m = run.metal; const n = run.n;
  const mInk = run.sealed ? '#8a8780' : METAL[m];
  const ionInk = run.sealed ? '#9aa3b8' : ION[m];
  const ionLab = run.sealed ? `?${chargeText(n)}` : METALS[m].ion;
  line(ctx, F, run.sealed ? 'Plate X, the cathode' : `The cathode, plating ${METALS[m].name}`, box.x + 0.8, box.y - 1.8, sz, { color: TEXT, weight: 700, maxW: box.w - 1 });
  const step = R_ATOM * 2.15;
  const cols = Math.max(5, Math.floor((box.w - 9) / step));
  const x0 = box.x + 7 + step / 2;
  const faceY = box.y + box.h - 0.8 - R_ATOM * 3.3;
  const top = faceY - step * 0.95;
  const water = { x: box.x + 7, y: box.y + 0.6, w: box.w - 7.6, h: top - box.y - 2.4 };
  // the wire comes in at the left and runs into the strip
  ctx.strokeStyle = '#6b625a'; ctx.lineWidth = Math.max(1.4, F.len(0.5));
  ctx.beginPath(); ctx.moveTo(F.x(box.x + 1), F.y(box.y + 1)); ctx.lineTo(F.x(box.x + 1), F.y(faceY + step)); ctx.lineTo(F.x(x0 - step * 0.6), F.y(faceY + step)); ctx.stroke(); ctx.lineWidth = 1;
  const t = run.idle ? 0 : clock - run.start;
  const total = run.dots;
  const sent = run.idle ? 0 : Math.min(total, Math.floor(t * run.rate));
  const done = Math.floor(sent / n);
  // atoms already made, filling the surface's spots left to right, a second layer after the first
  for (let c = 0; c < cols; c++) dot(ctx, F, b, x0 + c * step, faceY + step * 0.95, R_ATOM, METAL.pt);
  for (let c = 0; c < cols; c++) dot(ctx, F, b, x0 + c * step, faceY, R_ATOM, METAL.pt);
  const shown = run.sealed ? Math.floor(t * run.rate / n) % (cols * 2) : done;
  for (let a = 0; a < Math.min(shown, cols * 2); a++) {
    const c = a % cols; const layer = Math.floor(a / cols);
    dot(ctx, F, b, x0 + c * step, top - layer * step * 0.95, R_ATOM, mInk);
  }
  // loose ions waiting in the water
  for (let i = 0; i < 6; i++) { const p = wander(i, 911, clock, water, 1.4, R_ION); dot(ctx, F, b, p.x, p.y, R_ION, ionInk, ionLab); }
  // the ion now being filled: it sits over the next spot and holds the electrons it has been given so far
  const busy = !run.idle && (run.sealed || sent < total);
  if (busy) {
    const a = (run.sealed ? Math.floor(t * run.rate / n) % (cols * 2) : done);
    const c = a % cols; const layer = Math.floor(a / cols);
    const sx = x0 + c * step; const sy = top - layer * step * 0.95;
    const have = Math.floor(t * run.rate) % n;
    dot(ctx, F, b, sx, sy - 0.2, R_ION, ionInk, ionLab);
    for (let j = 0; j < have; j++) dot(ctx, F, b, sx - 0.7 + j * 1.4, sy - R_ION - 0.6, 0.42, E_INK);
    // the electron on its way: along the wire, then along the surface to the ion
    const k = (t * run.rate) % 1;
    const path = [[box.x + 1, box.y + 1], [box.x + 1, faceY + step], [sx, faceY + step], [sx, sy]];
    const lens = path.slice(1).map((q, i) => Math.hypot(q[0] - path[i][0], q[1] - path[i][1]));
    let d = k * lens.reduce((s, v) => s + v, 0); let i = 0;
    while (i < lens.length - 1 && d > lens[i]) { d -= lens[i]; i++; }
    const u = lens[i] ? d / lens[i] : 0;
    dot(ctx, F, b, path[i][0] + (path[i + 1][0] - path[i][0]) * u, path[i][1] + (path[i + 1][1] - path[i][1]) * u, 0.5, E_INK);
  }
  const ky = box.y + box.h + 2.6;
  if (run.sealed) {
    line(ctx, F, `Each ${ionLab} takes ${n} electrons to become one atom.`, 2, ky, sz, { color: TEXT, weight: 700, maxW: f.size.w - 4 });
    line(ctx, F, 'Slowed down and enlarged.', 2, ky + 3.4, F.size(1.8, 6), { color: DIM, maxW: f.size.w - 4 });
    return;
  }
  if (run.idle) { line(ctx, F, 'Run the supply to watch the plate.', 2, ky, sz, { color: DUST, maxW: f.size.w - 4 }); return; }
  line(ctx, F, `Electrons in: ${sent}`, 2, ky, sz, { color: E_INK, weight: 700 });
  line(ctx, F, `${METALS[m].symbol} atoms made: ${done}`, f.size.w / 2, ky, sz, { color: TEXT, weight: 700 });
  const each = run.unitC * 6.241509e18;
  line(ctx, F, `Sped up. One dot stands for ${run.unitC < 10 ? run.unitC.toFixed(1) : Math.round(run.unitC)} C (${each.toExponential(1).replace('e+', ' × 10^')} electrons).`, 2, ky + 3.4, F.size(1.8, 6), { color: DIM, maxW: f.size.w - 4 });
}

/* ------------------------------------------------------------------ four: the four sealed reactions, particle by particle */

const FOUR = [
  { key: 'A', title: 'Zn + CuSO₄' },
  { key: 'B', title: 'AgNO₃ + NaCl' },
  { key: 'C', title: 'Mg + 2 HCl' },
  { key: 'D', title: 'NaOH + HCl' }
];
const PERIOD4 = 5.5;

function paintFourPanel(ctx, F, b, box, which, clock) {
  windowBox(ctx, F, box.x, box.y, box.w, box.h);
  const sz = F.size(1.9, 6);
  line(ctx, F, `${which.key}  ${which.title}`, box.x + 0.6, box.y - 1.8, sz, { color: TEXT, weight: 700, maxW: box.w - 0.8 });
  const u = (clock % PERIOD4) / PERIOD4;
  const k1 = ease(clamp(u / 0.35));          // the meeting
  const k2 = ease(clamp((u - 0.45) / 0.4));  // what comes after
  const ra = 1.75; const ri = 1.6; const rs = 1.15;
  const floor = box.y + box.h - ra - 0.6;
  const lerp = (a, c, k) => ({ x: a.x + (c.x - a.x) * k, y: a.y + (c.y - a.y) * k });
  const P = (fx, fy) => ({ x: box.x + fx * box.w, y: box.y + fy * box.h });
  if (which.key === 'A' || which.key === 'C') {
    const metalInk = which.key === 'A' ? METAL.zn : METAL.mg;
    const ionInk = which.key === 'A' ? ION.zn : ION.mg;
    const mSym = which.key === 'A' ? 'Zn' : 'Mg';
    const n = Math.max(3, Math.floor((box.w - 1) / (ra * 2.1)));
    const sx = i => box.x + 0.5 + ra + i * ra * 2.1;
    const hit = Math.floor(n / 2);
    for (let i = 0; i < n; i++) if (i !== hit) dot(ctx, F, b, sx(i), floor, ra, metalInk, mSym);
    const atom = { x: sx(hit), y: floor };
    if (u <= 0.45) dot(ctx, F, b, atom.x, atom.y, ra, metalInk, mSym);
    else { const q = lerp(atom, P(0.3, 0.22), k2); dot(ctx, F, b, q.x, q.y, ri, ionInk, `${mSym}²⁺`); }
    const seat = { x: atom.x, y: floor - ra * 1.9 };
    if (which.key === 'A') {
      const q = lerp(P(0.8, 0.2), seat, k1);
      if (u < 0.45) dot(ctx, F, b, q.x, q.y, ri, ION.cu, 'Cu²⁺');
      else dot(ctx, F, b, seat.x, seat.y, ra, METAL.cu, 'Cu');
    } else {
      [0, 1].forEach(j => {
        const st = { x: seat.x + (j ? 1.1 : -1.1), y: seat.y };
        const q = lerp(P(j ? 0.85 : 0.15, 0.22), st, k1);
        if (u < 0.45) dot(ctx, F, b, q.x, q.y, rs, ION.h, 'H⁺');
        else { const up = lerp(st, { x: seat.x + (j ? 0.7 : -0.7), y: box.y + 2.4 }, k2); dot(ctx, F, b, up.x, up.y, rs, '#e8e2d6', 'H'); }
      });
    }
    return;
  }
  if (which.key === 'B') {
    // a small solid of Ag⁺ and Cl⁻ on the floor; one more pair meets and joins it, both keeping their charges
    const sx = i => box.x + 1.6 + i * 2.5;
    for (let i = 0; i < 3; i++) dot(ctx, F, b, sx(i), floor, i % 2 ? ri * 1.1 : ri * 0.9, i % 2 ? ION.cl : ION.ag, i % 2 ? 'Cl⁻' : 'Ag⁺');
    const ag = lerp(P(0.25, 0.2), { x: sx(3), y: floor }, k1);
    const cl = lerp(P(0.8, 0.3), { x: sx(4), y: floor }, k1);
    dot(ctx, F, b, ag.x, ag.y, ri * 0.9, ION.ag, 'Ag⁺');
    dot(ctx, F, b, cl.x, cl.y, ri * 1.1, ION.cl, 'Cl⁻');
    const na = P(0.22 + Math.sin(clock * 0.7) * 0.06, 0.5); const no3 = P(0.75 + Math.cos(clock * 0.6) * 0.06, 0.62);
    dot(ctx, F, b, na.x, na.y, ri * 0.9, ION.na, 'Na⁺');
    dot(ctx, F, b, no3.x, no3.y, ri * 1.1, ION.no3, 'NO₃⁻');
    return;
  }
  // D: H⁺ joins OH⁻; the two stay together as one water molecule, neither changing its charge's share
  const oh = P(0.6, 0.45);
  const h = lerp(P(0.18, 0.2), { x: oh.x - ri * 1.25, y: oh.y - 0.9 }, k1);
  dot(ctx, F, b, oh.x, oh.y, ri * 1.1, ION.oh, u < 0.4 ? 'OH⁻' : 'OH');
  dot(ctx, F, b, h.x, h.y, rs, ION.h, u < 0.4 ? 'H⁺' : 'H');
  if (u >= 0.4) line(ctx, F, 'H₂O', oh.x, oh.y + ri * 2.3, F.size(1.9, 6), { color: DUST, weight: 700, align: 'center' });
  const na = P(0.2 + Math.sin(clock * 0.8) * 0.05, 0.75); const cl = P(0.82, 0.22 + Math.cos(clock * 0.7) * 0.05);
  dot(ctx, F, b, na.x, na.y, ri * 0.9, ION.na, 'Na⁺');
  dot(ctx, F, b, cl.x, cl.y, ri * 1.1, ION.cl, 'Cl⁻');
}

function paintFour(ctx, f, state, b) {
  const F = closeFrame(b);
  const clock = b.clock || 0;
  const gap = 2;
  const pw = (f.size.w - 4 - gap * 3) / 4;
  const top = 4.6; const ph = f.size.h - top - 5;
  FOUR.forEach((w, i) => paintFourPanel(ctx, F, b, { x: 2 + i * (pw + gap), y: top, w: pw, h: ph }, w, clock));
  line(ctx, F, 'Slowed down and enlarged. Each particle shows its charge.', 2, top + ph + 2.4, F.size(1.8, 6), { color: DIM, maxW: f.size.w - 4 });
}

/* ------------------------------------------------------------------ the fixture */

function paintFace(ctx, f, state, b) {
  if (f.props.mode === 'plate') return paintPlate(ctx, f, state, b);
  if (f.props.mode === 'four') return paintFour(ctx, f, state, b);
  return paintSwap(ctx, f, state, b);
}

registerFixture('cellface', { paint: paintFace, live: () => true, flat3d: true });

/**
 * The strip's surface, close up. `mode`: 'swap' (with `of`, a dip rack / redox beaker id or a list of them, or `fixed`: [{ metal, ion }]),
 * 'plate' (with `of`, a supply bench), or 'four'.
 */
export function faceFixture(id, at, { mode = 'swap', of = null, fixed = null, w = 70, h = 38, title = 'Close-up: the surface' } = {}) {
  return { id, kind: 'cellface', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: {}, props: { mode, of, fixed } };
}

addTourText({ 'cell:cellface': { title: 'Close-up', dials: false, text: 'The surface of the metal, enlarged and slowed down.' } }, {});
