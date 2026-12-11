/**
 * kits/nuke-why.js — Cinder Halo's particle close-ups (`docs/teaching-pass/cinderhalo-why-audit.md`). Each follows another instrument on
 * the bench and shows, particle by particle, why that instrument reads what it reads. Nothing here is graded.
 *
 *   nheat   (N2) under a counter with temperature keys: atoms of the sample in the counter's slot, each an electron cloud round its
 *           nucleus, flying and bumping at speeds in step with √T; each nucleus decays at moments that do not depend on T at all.
 *   nstop   (N3) under a counter with a shield slot: the shield's atoms in columns, and one particle at a time from the seated source,
 *           ionizing atoms and losing a step of energy at each. Whether it gets through follows the counter's planner (`tracksOf`).
 *   njoin   (N7) under the balance: the left pan's protons and neutrons; two of each are pulled together, a gamma ray leaves, then a gamma
 *           ray of the same energy comes back and they come apart. No energy is printed.
 *   nnbr    (N8) beside the binding-energy curve: the nucleus of the point tapped, packed in 3D, one nucleon lit with its touching links;
 *           the average number of touching neighbours, read from the packing, and how many other protons push each proton.
 *
 * Every view is a scene (`lantern-scene.js`): a pure layout of shapes at time `t`, drawn flat at 3D Off and stood up as solids at 3D On,
 * where the plate keeps only the words. Scene units are the fixture's own, from its box's top left.
 */

import { SOURCES, scatter, tracksOf, ELEMENTS, nameOf } from '../../engine/nucdata.js';
import { registerFixture } from './nuke-registry.js';
import { C, frameOf, say, title, foot, box, clamp, lerp, ease, commas } from './nuke-draw.js';
import { paintScene, sceneDress, memOf, since, rng } from './lantern-scene.js';
import { countRead } from './nuke-count.js';
import { scaleRead, curvePick } from './nuke-scale.js';
import { nucleusOf, turned } from './nuke-pack.js';

const TAU = Math.PI * 2;
const hash01 = key => scatter(key) * 0.5 + 0.5;
const windowOf = f => ({ x0: 2, y0: 6, x1: f.size.w - 2, y1: f.size.h - 6.5 });
/** The recessed window a close-up plays in (a flat panel: it stays on the plate at both settings). */
function well(ctx, F, W) { box(ctx, F, W.x0, W.y0, W.x1 - W.x0, W.y1 - W.y0, C.win, '#2e2a26'); }
const sortBalls = list => { const balls = list.filter(s => s.t === 'ball').sort((a, b) => (a.z || 0) - (b.z || 0)); return [...list.filter(s => s.t !== 'ball'), ...balls]; };

/* ================================================================== N2: atoms bumping, nuclei decaying */

export const HEAT_ATOMS = 6;
/** Mean seconds between decays of one drawn nucleus (sped up for the eye, the same at every temperature). */
export const HEAT_DECAY_MEAN = 7;
const HEAT_SLOT = 0.25;

export function nheatFixture(id, at, { of, w = 84, h = 24, title: ttl = 'Ore atoms, close up' } = {}) {
  return { id, kind: 'nheat', label: ttl, at: { ...at }, size: { w, h }, dials: {}, noRun: true, props: { of } };
}
/** What the close-up follows: the source in the counter's slot and the temperature set on it. */
export function heatRead(state, f) {
  const r = countRead(state, f.props.of);
  const src = r.card?.props?.src || null;
  return { src, temp: r.temp, active: Boolean(src && Object.keys(SOURCES[src]?.lines || {}).length) };
}
/** The drawn speed of an atom at `temp` °C, in fixture units a second: in step with the square root of the absolute temperature. */
export const heatSpeed = temp => 9 * Math.sqrt((temp + 273.15) / 293.15);
const heatGeom = f => { const W = windowOf(f); return { W, R: Math.min(3.0, (W.y1 - W.y0) * 0.22) }; };

/** Whether drawn atom `k` decays in time slot `m`: a fixed chance per slot, the temperature never enters. */
export const heatDecays = (k, m) => hash01(`nheat:${k}:${m}`) < HEAT_SLOT / HEAT_DECAY_MEAN;

/** Steps the bumping atoms on to `t` (kept in `mem`), with the speed set by `temp`; returns the simulation. */
export function heatSim(f, temp, t, mem) {
  const { W, R } = heatGeom(f);
  let s = mem.heat;
  if (!s || t < s.t - 1e-6 || t - s.t > 3) {
    const rand = rng(17);
    const atoms = [];
    const span = W.x1 - W.x0 - 2 * R;
    for (let k = 0; k < HEAT_ATOMS; k++) {
      const a = rand() * TAU;
      const v = heatSpeed(temp);
      atoms.push({ x: W.x0 + R + (span * (k + 0.5)) / HEAT_ATOMS, y: W.y0 + R + rand() * (W.y1 - W.y0 - 2 * R), vx: Math.cos(a) * v, vy: Math.sin(a) * v });
    }
    s = mem.heat = { t, atoms, temp, bumps: [] };
  }
  if (s.temp !== temp) {
    const k = heatSpeed(temp) / heatSpeed(s.temp);
    for (const a of s.atoms) { a.vx *= k; a.vy *= k; }
    s.temp = temp;
  }
  const dt = 1 / 60;
  while (s.t + dt <= t) {
    for (const a of s.atoms) {
      a.x += a.vx * dt; a.y += a.vy * dt;
      if (a.x < W.x0 + R) { a.x = W.x0 + R; a.vx = Math.abs(a.vx); }
      if (a.x > W.x1 - R) { a.x = W.x1 - R; a.vx = -Math.abs(a.vx); }
      if (a.y < W.y0 + R) { a.y = W.y0 + R; a.vy = Math.abs(a.vy); }
      if (a.y > W.y1 - R) { a.y = W.y1 - R; a.vy = -Math.abs(a.vy); }
    }
    for (let i = 0; i < s.atoms.length; i++) for (let j = i + 1; j < s.atoms.length; j++) {
      const a = s.atoms[i]; const b = s.atoms[j];
      const dx = b.x - a.x; const dy = b.y - a.y; const d = Math.hypot(dx, dy);
      if (d >= 2 * R || d < 1e-6) continue;
      const nx = dx / d; const ny = dy / d;
      const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel >= 0) continue;
      // Equal masses, elastic: the clouds push the two atoms apart along the line between them.
      a.vx += rel * nx; a.vy += rel * ny; b.vx -= rel * nx; b.vy -= rel * ny;
      s.bumps.push({ t: s.t, x: a.x + nx * R, y: a.y + ny * R, nx, ny });
    }
    s.t += dt;
  }
  while (s.bumps.length && s.bumps[0].t < t - 10) s.bumps.shift();
  return s;
}

/** Bumps and decays in the 10 s before `t`. */
export function heatTally(sim, t, active) {
  let decays = 0;
  if (active) for (let m = Math.ceil((t - 10) / HEAT_SLOT); m <= Math.floor(t / HEAT_SLOT); m++) for (let k = 0; k < HEAT_ATOMS; k++) if (heatDecays(k, m)) decays++;
  return { bumps: sim.bumps.filter(b => b.t > t - 10).length, decays };
}

export function heatScene(f, state, t, mem) {
  const s = heatRead(state, f);
  if (!s.src) return [];
  const { W, R } = heatGeom(f);
  const sim = heatSim(f, s.temp, t, mem);
  const out = [];
  sim.atoms.forEach(a => {
    out.push({ t: 'glass', x: a.x, y: a.y, r: R, c: '#cbbfa6', a: 0.16, z: 0.2 });
    out.push({ t: 'ball', x: a.x, y: a.y, r: 0.42, c: C.proton, z: R - 0.42 + 0.2 });
  });
  for (const b of sim.bumps) {
    const age = t - b.t;
    if (age < 0 || age > 0.3) continue;
    const px = -b.ny * 1.4; const py = b.nx * 1.4;
    out.push({ t: 'seg', x0: b.x - px, y0: b.y - py, x1: b.x + px, y1: b.y + py, c: C.amber, w: 0.3, z: R });
  }
  if (s.active) {
    const lines = tracksOf(s.src);
    const total = lines.reduce((q, l) => q + l.rate, 0);
    for (let m = Math.floor((t - 0.8) / HEAT_SLOT); m <= Math.floor(t / HEAT_SLOT); m++) {
      for (let k = 0; k < HEAT_ATOMS; k++) {
        if (!heatDecays(k, m)) continue;
        const age = t - m * HEAT_SLOT;
        if (age < 0 || age > 0.8) continue;
        const a = sim.atoms[k];
        let pick = hash01(`nheat:kind:${k}:${m}`) * total; let kind = lines[0].kind;
        for (const l of lines) { if (pick < l.rate) { kind = l.kind; break; } pick -= l.rate; }
        const ang = hash01(`nheat:ang:${k}:${m}`) * TAU;
        const len = Math.min(age * 30, (W.x1 - W.x0) * 0.5);
        const ex = clamp(a.x + Math.cos(ang) * len, W.x0, W.x1); const ey = clamp(a.y + Math.sin(ang) * len, W.y0, W.y1);
        if (age < 0.3) out.push({ t: 'ball', x: a.x, y: a.y, r: 0.85, c: C.amber, z: R - 0.85 + 0.2 });
        if (kind === 'gamma') out.push({ t: 'wave', x: (a.x + ex) / 2, y: (a.y + ey) / 2, ang, len: Math.hypot(ex - a.x, ey - a.y), lam: 1.1, amp: 0.4, c: C.gamma, w: 0.18, z: R });
        else out.push({ t: 'seg', x0: a.x, y0: a.y, x1: ex, y1: ey, c: kind === 'alpha' ? C.alpha : C.beta, w: kind === 'alpha' ? 0.4 : 0.2, z: R });
      }
    }
  }
  return sortBalls(out);
}

function paintHeat(ctx, f, state, b) {
  const F = frameOf(b);
  const W = windowOf(f);
  title(ctx, f, F, b);
  say(ctx, 'nuclei ~2,000× too big; sped up', F.x(f.size.w - 2.2), F.y(3.2), F.size(1.5, 6), { align: 'right', color: C.dim, maxW: F.len(f.size.w * 0.42) });
  well(ctx, F, W);
  const s = heatRead(state, f);
  if (!s.src) { foot(ctx, f, F, 'Lay the ore in the counter\'s Sample slot', C.dust); return; }
  const mem = memOf(f, b);
  const t = b.clock || 0;
  const list = heatScene(f, state, t, mem);
  paintScene(ctx, F, b, list);
  const tally = heatTally(mem.heat, t, s.active);
  foot(ctx, f, F, `Last 10 s: ${tally.bumps} bump${tally.bumps === 1 ? '' : 's'} between atoms · ${tally.decays} nucleus decay${tally.decays === 1 ? '' : 's'}`, C.text);
}
registerFixture('nheat', { paint: paintHeat, live: () => true, dress3d: (f, state, c) => sceneDress(f, state, c, heatScene, { caps: { glass: HEAT_ATOMS + 2 } }) });

/* ================================================================== N3: inside the shield */

/** The shield as the close-up draws it (not to scale): columns of atoms, larger and with more electrons in lead. */
export const SLAB = Object.freeze({
  paper: { cols: 5, r: 0.5, c: '#d8cfb8' },
  aluminium: { cols: 9, r: 0.65, c: '#9aa3ab' },
  lead: { cols: 13, r: 0.85, c: '#6d727b' }
});
/** Ions each radiation makes per column of the slab, by shield. Gamma makes none on its way through; it is taken whole or not at all. */
export const IONS_PER_COLUMN = Object.freeze({
  alpha: { paper: 1, aluminium: 1, lead: 1.4 },
  beta: { paper: 0.34, aluminium: 1, lead: 1.5 },
  gamma: { paper: 0, aluminium: 0, lead: 0 }
});
/** Ions a particle can make before its energy is spent (as drawn). */
export const BUDGET = Object.freeze({ alpha: 3, beta: 8, gamma: 1 });
const STOP_PERIOD = 4;
const SPEED = Object.freeze({ alpha: 0.8, beta: 1.3, gamma: 1.8 });

export function nstopFixture(id, at, { of, w = 42, h = 38, title: ttl = 'Inside the shield' } = {}) {
  return { id, kind: 'nstop', label: ttl, at: { ...at }, size: { w, h }, dials: {}, noRun: true, props: { of } };
}
export function stopRead(state, f) {
  const r = countRead(state, f.props.of);
  return { src: r.card?.props?.src || null, shield: r.shield, key: `${r.card?.props?.src || ''}|${r.shield}` };
}
const stopWindow = f => ({ x0: 2, y0: 6, x1: f.size.w - 2, y1: f.size.h - 9.5 });
function stopGeom(f, shield) {
  const W = stopWindow(f);
  const S = SLAB[shield];
  const ww = W.x1 - W.x0; const wh = W.y1 - W.y0;
  const xa = W.x0 + ww * 0.2; const xb = W.x1 - ww * 0.12;
  const sp = (xb - xa) / S.cols;
  const rows = Math.max(3, Math.floor(wh / sp));
  const sy = wh / rows;
  return { W, S, xa, xb, sp, rows, sy, r: Math.min(S.r, sp * 0.36, sy * 0.36) };
}
const atomXY = (G, col, row) => ({ x: G.xa + (col + 0.5) * G.sp, y: G.W.y0 + (row + 0.5) * G.sy });

/**
 * The plan of particle `i`: its radiation, its path's row, the ions it makes (column, row, time) and where it stops, if it does. A
 * particle stops exactly when the counter's planner stops it (`tracksOf(src, shield).pass`); the drawn ionizing sets where.
 */
export function stopPlan(f, src, shield, i) {
  const G = stopGeom(f, shield);
  const lines = tracksOf(src, shield);
  const total = lines.reduce((q, l) => q + l.rate, 0);
  let pick = hash01(`nstop:k:${i}`) * total; let L = lines[0];
  for (const l of lines) { if (pick < l.rate) { L = l; break; } pick -= l.rate; }
  const kind = L.kind;
  const passes = hash01(`nstop:p:${i}`) < L.pass;
  const row = clamp(Math.floor(G.rows / 2) - 1 + Math.floor(hash01(`nstop:r:${i}`) * 2), 0, G.rows - 2);
  const hpc = IONS_PER_COLUMN[kind][shield];
  const ions = [];
  let stopCol = null;
  if (kind === 'gamma') {
    // A gamma ray taken by the shield hands all its energy to one electron, at a column of its own.
    if (!passes) stopCol = Math.floor(hash01(`nstop:g:${i}`) * G.S.cols);
  } else if (!passes) {
    const reach = BUDGET[kind] / Math.max(hpc, 1e-6);
    stopCol = reach < G.S.cols ? Math.max(0, Math.ceil(reach) - 1) : Math.floor(hash01(`nstop:s:${i}`) * G.S.cols);
  }
  const lastCol = stopCol == null ? G.S.cols - 1 : stopCol;
  let acc = hash01(`nstop:a:${i}`) * 0.5;
  for (let c = 0; c <= lastCol; c++) {
    acc += hpc;
    while (acc >= 1) { acc -= 1; ions.push({ col: c, row: row + (ions.length % 2) }); }
  }
  if (stopCol != null && (!ions.length || ions[ions.length - 1].col !== stopCol)) ions.push({ col: stopCol, row: row + (ions.length % 2) });
  // Energy: each ion costs one step; a stopping particle's last ion spends it, a passing one keeps some.
  const cost = stopCol != null ? 1 / ions.length : Math.min(1 / BUDGET[kind], 0.8 / Math.max(1, ions.length));
  // Times: the particle runs at a speed that falls with the square root of the energy it has left.
  const v0 = ((G.W.x1 - G.W.x0) / STOP_PERIOD) * SPEED[kind];
  let x = G.W.x0; let tt = 0; let E = 1;
  const pathY = G.W.y0 + (row + 1) * G.sy;
  for (const ion of ions) {
    const ax = atomXY(G, ion.col, ion.row).x;
    tt += Math.max(0, ax - x) / (v0 * Math.sqrt(Math.max(E, 0.12)));
    x = ax; E = Math.max(0, E - cost);
    ion.t = tt; ion.E = E;
  }
  const endX = stopCol != null ? x : G.W.x1;
  const endT = tt + Math.max(0, endX - x) / (v0 * Math.sqrt(Math.max(E, 0.12)));
  return { kind, passes, row, pathY, ions, stopCol, endX, endT, E, v0, G };
}

/** Where particle `plan` is at `u` seconds into its run, and the energy it has left. */
function stopAt(plan, u) {
  let x = plan.G.W.x0; let tt = 0; let E = 1;
  for (const ion of plan.ions) {
    if (u < ion.t) return { x: x + (u - tt) * plan.v0 * Math.sqrt(Math.max(E, 0.12)), E, done: false };
    x = atomXY(plan.G, ion.col, ion.row).x; tt = ion.t; E = ion.E;
  }
  if (plan.stopCol != null) return { x, E: 0, done: true };
  const xe = Math.min(plan.G.W.x1, x + (u - tt) * plan.v0 * Math.sqrt(Math.max(E, 0.12)));
  return { x: xe, E, done: xe >= plan.G.W.x1 };
}

/** The particle shown at `t` and what it has done so far. */
export function stopState(f, state, t, mem) {
  const s = stopRead(state, f);
  if (!s.src || s.shield === 'open') return null;
  const u0 = Math.max(0, since(mem, 'nstop', s.key, t));
  const i = Math.floor(u0 / STOP_PERIOD);
  const u = u0 - i * STOP_PERIOD;
  const cache = (mem.plans ||= new Map());
  const k = `${s.key}|${i}`;
  if (!cache.has(k)) { cache.set(k, stopPlan(f, s.src, s.shield, i)); if (cache.size > 8) cache.delete(cache.keys().next().value); }
  const plan = cache.get(k);
  return { plan, u, at: stopAt(plan, u), made: plan.ions.filter(o => o.t <= u).length, shield: s.shield };
}

export function stopScene(f, state, t, mem) {
  const s = stopRead(state, f);
  if (!s.src || s.shield === 'open') return [];
  const st = stopState(f, state, t, mem);
  const { plan, u, at } = st;
  const G = plan.G;
  const out = [];
  const hit = new Map(plan.ions.filter(o => o.t <= u).map(o => [`${o.col}:${o.row}`, o]));
  for (let c = 0; c < G.S.cols; c++) for (let r = 0; r < G.rows; r++) {
    const p = atomXY(G, c, r);
    out.push({ t: 'ball', x: p.x, y: p.y, r: G.r, c: G.S.c });
    const o = hit.get(`${c}:${r}`);
    if (o) {
      // An ion: ringed, and the electron pulled off it flies away.
      out.push({ t: 'ring', x: p.x, y: p.y, r: G.r * 1.5, c: C.amber, w: 0.12 });
      const age = u - o.t;
      if (age < 1.2) {
        const dir = r <= plan.row ? -1 : 1;
        out.push({ t: 'ball', x: p.x + age * 2.5, y: clamp(p.y + dir * age * 8, G.W.y0 + 0.4, G.W.y1 - 0.4), r: 0.28, c: C.e, z: 0.6 });
      }
    }
  }
  const y = plan.pathY;
  const show = !(at.done && plan.stopCol != null && u - (plan.ions[plan.ions.length - 1]?.t || 0) > 0.6) && !(at.done && plan.stopCol == null);
  if (show) {
    if (plan.kind === 'alpha') {
      // Two protons and two neutrons.
      const q = Math.max(0.32, G.r * 0.55);
      [[-1, -1, C.proton], [1, 1, C.proton], [1, -1, C.neutron], [-1, 1, C.neutron]].forEach(([dx, dy, c]) => out.push({ t: 'ball', x: at.x + dx * q, y: y + dy * q, r: q, c, z: 0.5 }));
    } else if (plan.kind === 'beta') out.push({ t: 'ball', x: at.x, y, r: 0.3, c: C.beta, z: 0.5 });
    else if (!(plan.stopCol != null && at.done)) out.push({ t: 'wave', x: at.x - 1.5, y, ang: 0, len: 3, lam: 0.9, amp: 0.4, c: C.gamma, w: 0.16, z: 0.5 });
  }
  return sortBalls(out);
}

const KIND_NAME = { alpha: 'Alpha particle', beta: 'Beta particle', gamma: 'Gamma ray' };
function paintStop(ctx, f, state, b) {
  const F = frameOf(b);
  const W = stopWindow(f);
  title(ctx, f, F, b);
  say(ctx, 'not to scale', F.x(W.x1), F.y(W.y1 + 1.6), F.size(1.5, 6), { align: 'right', color: C.dim });
  well(ctx, F, W);
  const s = stopRead(state, f);
  if (!s.src) { foot(ctx, f, F, 'Lay a source in the Sample slot', C.dust); return; }
  if (s.shield === 'open') { foot(ctx, f, F, 'Lay a shield in the Shield slot', C.dust); return; }
  const mem = memOf(f, b);
  const t = b.clock || 0;
  paintScene(ctx, F, b, stopScene(f, state, t, mem));
  const st = stopState(f, state, t, mem);
  // The particle's energy, as a bar on the plate (a gauge: it stays flat at both settings).
  const bx = W.x0 + 0.2; const by = W.y1 + 0.9; const bw = Math.min(18, (W.x1 - W.x0) * 0.4);
  const E = st.at.E;
  say(ctx, 'Energy', F.x(bx), F.y(by + 0.9), F.size(1.5, 6), { color: C.dust });
  box(ctx, F, bx + 7, by + 0.2, bw, 1.4, '#221e1a', C.steel);
  box(ctx, F, bx + 7, by + 0.2, bw * E, 1.4, st.plan.kind === 'alpha' ? C.alpha : st.plan.kind === 'beta' ? C.beta : C.gamma);
  const fate = st.plan.stopCol != null ? (st.at.done ? `stopped in the ${s.shield === 'aluminium' ? 'aluminum' : s.shield}` : '') : (st.at.done ? 'got through' : '');
  foot(ctx, f, F, `${KIND_NAME[st.plan.kind]}: ${st.made} ion${st.made === 1 ? '' : 's'}${fate ? `, ${fate}` : ''}`, C.text);
}
registerFixture('nstop', { paint: paintStop, live: () => true, dress3d: (f, state, c) => sceneDress(f, state, c, stopScene, { caps: { ball: 200, ring: 40 } }) });

/* ================================================================== N7: joining and pulling apart */

const JOIN_CYCLE = 8;
export function njoinFixture(id, at, { of, w = 60, h = 30, title: ttl = 'Left pan, close up' } = {}) {
  return { id, kind: 'njoin', label: ttl, at: { ...at }, size: { w, h }, dials: {}, noRun: true, props: { of } };
}
/** The protons and neutrons on the balance's left pan. */
export function joinRead(state, f) {
  const load = scaleRead(state, f.props.of).leftLoad || {};
  const p = load.p || 0; const n = load.n || 0;
  return { p, n, whole: p === 2 && n === 2 };
}
/** Where the four parts sit: apart (spread across the window) and joined (packed, touching). */
const joinWindow = f => ({ x0: 2, y0: 6, x1: f.size.w - 2, y1: f.size.h - 9.5 });
function joinGeom(f, count) {
  const W = joinWindow(f);
  const cx = (W.x0 + W.x1) / 2 - (W.x1 - W.x0) * 0.12; const cy = (W.y0 + W.y1) / 2;
  const d = Math.min(4, (W.y1 - W.y0) * 0.25);
  const packed = [[0.5, 0.5, 0.5], [-0.5, -0.5, 0.5], [-0.5, 0.5, -0.5], [0.5, -0.5, -0.5]].map(([x, y, z]) => ({ x: cx + x * d * Math.SQRT1_2, y: cy + y * d * Math.SQRT1_2, z: (z + 0.5) * d * Math.SQRT1_2 }));
  const spread = Math.min((W.x1 - W.x0) * 0.32, 22);
  const apart = Array.from({ length: count }, (_, k) => ({ x: cx + (k - (count - 1) / 2) * (spread / Math.max(1, count - 1)) * 2, y: cy + (k % 2 ? 1 : -1) * (W.y1 - W.y0) * 0.22, z: 0 }));
  return { W, cx, cy, d, packed, apart, r: d * 0.5 };
}

export function joinScene(f, state, t) {
  const s = joinRead(state, f);
  const parts = [...Array(s.p).fill('p'), ...Array(s.n).fill('n')];
  if (!parts.length) return [];
  const G = joinGeom(f, parts.length);
  const out = [];
  const jig = (k, a) => ({ x: Math.sin(t * 2.3 + k * 1.7) * a, y: Math.cos(t * 1.9 + k * 2.9) * a });
  if (!s.whole) {
    parts.forEach((kind, k) => { const j = jig(k, 0.6); out.push({ t: 'ball', x: G.apart[k].x + j.x, y: G.apart[k].y + j.y, r: G.r, c: kind === 'p' ? C.proton : C.neutron }); });
    return out;
  }
  // Order: proton, neutron, proton, neutron, so each joined place mixes the two.
  const order = ['p', 'n', 'p', 'n'];
  const u = t % JOIN_CYCLE;
  let mix; // 0 apart, 1 joined
  if (u < 1.4) mix = 0;
  else if (u < 2.4) mix = Math.pow((u - 1.4) / 1.0, 2);
  else if (u < 6.3) mix = 1;
  else if (u < 7.3) mix = 1 - ease((u - 6.3) / 1.0);
  else mix = 0;
  const pos = order.map((kind, k) => {
    const j = jig(k, mix >= 1 ? 0.08 : 0.6 * (1 - mix));
    const a = G.apart[k]; const b = G.packed[k];
    return { kind, x: lerp(a.x, b.x, mix) + j.x, y: lerp(a.y, b.y, mix) + j.y, z: lerp(0, b.z, mix) };
  });
  if (mix >= 1) for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) out.push({ t: 'seg', x0: pos[a].x, y0: pos[a].y, x1: pos[b].x, y1: pos[b].y, c: C.amber, w: 0.22, z: (pos[a].z + pos[b].z) / 2 + G.r });
  pos.forEach(p => out.push({ t: 'ball', x: p.x, y: p.y, r: G.r, c: p.kind === 'p' ? C.proton : C.neutron, z: p.z }));
  // The gamma ray: out as they join, back in before they part.
  const far = G.W.x1 - 2;
  if (u >= 2.4 && u < 4.0) { const k = (u - 2.4) / 1.6; const x = lerp(G.cx + G.d, far, k); out.push({ t: 'wave', x, y: G.cy, ang: 0, len: 6, lam: 1.0, amp: 0.6, c: C.gamma, w: 0.2, z: G.d }); }
  if (u >= 5.0 && u < 6.3) { const k = (u - 5.0) / 1.3; const x = lerp(far, G.cx + G.d, k); out.push({ t: 'wave', x, y: G.cy, ang: Math.PI, len: 6, lam: 1.0, amp: 0.6, c: C.gamma, w: 0.2, z: G.d }); }
  return sortBalls(out);
}

function paintJoin(ctx, f, state, b) {
  const F = frameOf(b);
  const W = joinWindow(f);
  title(ctx, f, F, b);
  well(ctx, F, W);
  const s = joinRead(state, f);
  paintScene(ctx, F, b, joinScene(f, state, b.clock || 0));
  if (!s.p && !s.n) foot(ctx, f, F, 'The left pan is empty', C.dust);
  else if (!s.whole) foot(ctx, f, F, 'Helium-4 is 2 protons and 2 neutrons', C.dust);
  else {
    say(ctx, 'Joining: a gamma ray leaves', F.x(2.2), F.y(f.size.h - 6.4), F.size(2.0, 7), { color: C.text, weight: 600, maxW: F.len(f.size.w - 4.4) });
    foot(ctx, f, F, 'Parting: one must come back in', C.text);
  }
}
registerFixture('njoin', { paint: paintJoin, live: () => true, dress3d: (f, state, c) => sceneDress(f, state, c, (fx, st, t) => joinScene(fx, st, t)) });

/* ================================================================== shared: a packed nucleus, see-through */

/**
 * A packed nucleus drawn shrunk (each nucleon at 0.28 of the spacing) so its inside shows: `lit` the index lit amber, with a thick link to
 * each nucleon touching it; `push` also draws a thin line from a lit proton to every other proton. Turns slowly about the vertical.
 */
export function nucleusShapes(nuc, { cx, cy, fit, t, lit = null, push = false }) {
  const sc = fit / nuc.R;
  const a = t * 0.3;
  const P = nuc.pts.map(p => { const q = turned(p, a); return { x: cx + q.x * sc, y: cy + q.y * sc, z: (q.z + nuc.R) * sc }; });
  const r = Math.max(0.2, 0.28 * sc);
  const out = [];
  if (lit != null) {
    const L = P[lit];
    if (push && nuc.isP[lit]) nuc.isP.forEach((isP, j) => { if (isP && j !== lit) out.push({ t: 'seg', x0: L.x, y0: L.y, x1: P[j].x, y1: P[j].y, c: '#c0603a', w: Math.max(0.08, 0.09 * sc), z: (L.z + P[j].z) / 2 }); });
    for (const j of nuc.touch[lit]) out.push({ t: 'seg', x0: L.x, y0: L.y, x1: P[j].x, y1: P[j].y, c: C.amber, w: Math.max(0.12, 0.16 * sc), z: (L.z + P[j].z) / 2 });
  }
  P.forEach((p, j) => out.push({ t: 'ball', x: p.x, y: p.y, r: j === lit ? r * 1.35 : r, c: j === lit ? C.amber : nuc.isP[j] ? C.proton : C.neutron, z: p.z }));
  return sortBalls(out);
}
/** The nucleons to light in turn: alternately one with the fewest touching and one with the most (protons only for `protons`). */
export function litOrder(nuc, protons = false) {
  const idx = nuc.pts.map((_, i) => i).filter(i => !protons || nuc.isP[i]).sort((a, b) => nuc.touch[a].length - nuc.touch[b].length || a - b);
  const out = [];
  for (let k = 0; k < Math.min(4, Math.ceil(idx.length / 2)); k++) { out.push(idx[k * 3 % idx.length]); out.push(idx[idx.length - 1 - k * 3 % idx.length]); }
  return [...new Set(out)];
}
export const LIT_STEP = 2.4;

/* ================================================================== N8: neighbours and pushes */

export function nnbrFixture(id, at, { of, w = 50, h = 58, title: ttl = 'Inside the nucleus' } = {}) {
  return { id, kind: 'nnbr', label: ttl, at: { ...at }, size: { w, h }, dials: {}, noRun: true, props: { of } };
}
const zOfSym = sym => ELEMENTS.find(e => e.sym === sym)?.Z ?? null;
/** The nucleus of the point tapped on the curve, packed. */
export function nbrRead(state, f) {
  const pick = curvePick(state, f.props.of);
  if (!pick) return null;
  const Z = zOfSym(pick.name.split('-')[0]);
  if (Z == null) return null;
  const nuc = nucleusOf(Z, pick.A - Z, 'nbr');
  const mean = nuc.touch.reduce((q, l) => q + l.length, 0) / nuc.A;
  return { name: pick.name, Z, A: pick.A, nuc, mean };
}
const nbrGeom = f => { const W = { x0: 2, y0: 6, x1: f.size.w - 2, y1: f.size.h - 16 }; return { W, cx: (W.x0 + W.x1) / 2, cy: (W.y0 + W.y1) / 2, fit: Math.min(W.x1 - W.x0, W.y1 - W.y0) / 2 - 1.2 }; };
function nbrLit(r, t) { const order = litOrder(r.nuc); return order[Math.floor(t / LIT_STEP) % order.length]; }

export function nbrScene(f, state, t) {
  const r = nbrRead(state, f);
  if (!r) return [];
  const G = nbrGeom(f);
  return nucleusShapes(r.nuc, { cx: G.cx, cy: G.cy, fit: G.fit, t, lit: nbrLit(r, t) });
}
function paintNbr(ctx, f, state, b) {
  const F = frameOf(b);
  const G = nbrGeom(f);
  title(ctx, f, F, b);
  box(ctx, F, G.W.x0, G.W.y0, G.W.x1 - G.W.x0, G.W.y1 - G.W.y0, C.win, '#2e2a26');
  const r = nbrRead(state, f);
  if (!r) { say(ctx, 'Tap a point on the curve', F.x(f.size.w / 2), F.y(G.cy), F.size(1.9, 7), { align: 'center', color: C.dim, maxW: F.len(f.size.w - 6) }); return; }
  const t = b.clock || 0;
  paintScene(ctx, F, b, nbrScene(f, state, t));
  const lit = nbrLit(r, t);
  const y0 = G.W.y1 + 2.4;
  say(ctx, `${nameOf(r.Z)[0].toUpperCase()}${nameOf(r.Z).slice(1)}-${r.A}, drawn shrunk`, F.x(2.2), F.y(y0), F.size(1.7, 6.2), { color: C.dust, maxW: F.len(f.size.w - 4) });
  say(ctx, `Lit one touches ${r.nuc.touch[lit].length} of at most 12`, F.x(2.2), F.y(y0 + 2.8), F.size(1.8, 6.5), { color: C.amber, weight: 600, maxW: F.len(f.size.w - 4) });
  say(ctx, `Touching, on average: ${r.mean.toFixed(1)}`, F.x(2.2), F.y(y0 + 5.6), F.size(1.8, 6.5), { color: C.text, weight: 600, maxW: F.len(f.size.w - 4) });
  foot(ctx, f, F, r.Z > 1 ? `Each proton is pushed by ${r.Z - 1} other${r.Z - 1 === 1 ? '' : 's'}` : 'One proton: nothing pushes it', C.text);
}
registerFixture('nnbr', { paint: paintNbr, live: () => true, dress3d: (f, state, c) => sceneDress(f, state, c, (fx, st, t) => nbrScene(fx, st, t), { caps: { ball: 250 } }) });

export { commas };
