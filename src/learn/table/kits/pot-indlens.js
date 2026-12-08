/**
 * kits/pot-indlens.js — a lens on the flask's particles while an indicator is in it (Kettle, `q7-titrate` 2).
 *
 * The lens shows the indicator's molecules among the flask's ions, read from the titrator beside it (`titratorRead`). In acid each
 * indicator molecule still carries its hydrogen (HIn, colourless). A drop of base lets OH⁻ ions in: while H₃O⁺ is left, each OH⁻ meets one
 * and the two become water, and the indicator is untouched. Once no H₃O⁺ is left, OH⁻ is left over, and it takes the hydrogen off the
 * indicator, leaving In⁻, the pink form. The lens's form follows the planner's colour word, so it switches exactly when the flask does.
 *
 * The counts are drawn to the flask's own amounts: H₃O⁺ as a share of what the acid held at the start (eight at the start), OH⁻ left over on
 * the same scale. Indicator molecules are drawn bigger and more of them than the trace a real flask holds, and the bench says so.
 *
 * Positions are pure functions of the clock (`lensScene`), drawn flat and stood up as balls by `dressLens`.
 */

import * as THREE from 'three';
import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './pot-registry.js';
import { frameOf, say } from './pot-draw.js';
import { titratorRead, COLOUR_INK } from './pot-titrate.js';
import { acidMoles } from '../../engine/reactdata-titrate.js';
import { addTourText } from '../tour.js';

const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
export const H3O_INK = '#c0652b';
export const OH_INK = '#6f8fb0';
export const HIN_INK = '#d8d2c4';
export const H_INK = '#f2eee6';
const ease = k => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };
const h01 = (i, k) => { let a = Math.imul((i + 1) * 7919 + (k + 1) * 104729, 0x45d9f3b); a = Math.imul(a ^ (a >>> 16), 0x45d9f3b); return ((a ^ (a >>> 16)) >>> 0) / 4294967296; };
const tri = u => { const m = ((u % 2) + 2) % 2; return m < 1 ? m : 2 - m; };

export const IND_N = 5;
/** A count on the lens's scale: any amount left at all shows at least one. */
const count = v => (v > 1e-9 ? Math.max(1, Math.min(SCALE, Math.round(v))) : 0);
const SCALE = 8;

/** What the lens shows: how many H₃O⁺ and spare OH⁻ (on the scale of eight for the acid at the start), and the indicator's form. */
export function lensRead(state, f) {
  const r = titratorRead(state, f.props.of);
  const p = r.f.props;
  const unit = acidMoles(p.sys) / SCALE;
  return {
    indicator: r.indicator, pink: r.colour !== 'colourless' && Boolean(r.indicator), colour: r.colour, vMl: r.vMl,
    h3o: count(r.flask.acidLeft / unit), oh: count(r.flask.baseLeft / unit), added: r.vMl > 0
  };
}

/** The lens's window, in fixture units. */
export const lensBox = f => ({ x0: 3, y0: 10.4, x1: f.size.w - 3, y1: f.size.h - 6 });

/**
 * Every particle at clock `t`: `[x, y, kind, alpha]` with kinds 'h3o', 'oh', 'ind', 'h' (the indicator's hydrogen) and 'w' (a water
 * molecule just made). A four-second cycle drops one OH⁻ in from the top, once base has been added: it meets an H₃O⁺ while there is one,
 * and otherwise takes the hydrogen of an indicator molecule that still has one.
 */
export function lensScene(L, B, t) {
  const W = B.x1 - B.x0; const H = B.y1 - B.y0;
  const out = [];
  const wander = (i, sp = 0.5) => { const u = tri(h01(i, 1) * 2 + t * sp * (0.05 + 0.06 * h01(i, 2))); const v = tri(h01(i, 3) * 2 + t * sp * (0.04 + 0.05 * h01(i, 4))); return [B.x0 + 1.2 + u * (W - 2.4), B.y0 + 1.2 + v * (H - 2.4)]; };
  const u = ((t % 4) + 4) % 4 / 4;
  const drop = L.added && L.vMl > 0;
  // The indicator molecules, on a fixed row so a viewer can follow one.
  const ind = [];
  if (L.indicator) for (let i = 0; i < IND_N; i++) {
    const x = B.x0 + (i + 0.5) * W / IND_N + Math.sin(t * 0.7 + i) * 0.8; const y = B.y0 + H * 0.68 + Math.cos(t * 0.6 + i * 1.7) * 0.8;
    ind.push([x, y]);
  }
  let target = null;
  if (drop && L.h3o > 0) target = { kind: 'h3o', i: 0 };
  else if (drop && L.indicator && !L.pink) target = { kind: 'ind', i: 2 };
  // H3O+ ions; the first is the one the falling OH- meets.
  for (let i = 0; i < L.h3o; i++) {
    const [x, y] = wander(i + 10);
    const gone = target?.kind === 'h3o' && i === 0 ? ease((u - 0.55) / 0.15) : 0;
    out.push([x, y, 'h3o', 1 - gone]);
    if (gone > 0) out.push([x, y, 'w', gone * (1 - ease((u - 0.8) / 0.2))]);
  }
  for (let i = 0; i < L.oh; i++) { const [x, y] = wander(i + 40, 0.8); out.push([x, y, 'oh', 1]); }
  ind.forEach(([x, y], i) => {
    out.push([x, y, 'ind', 1]);
    const taken = target?.kind === 'ind' && i === target.i ? ease((u - 0.55) / 0.15) : 0;
    if (!L.pink) out.push([x + 1.3, y - 1.1 - taken * 4, 'h', 1 - taken]);
  });
  // The falling OH-: from the top edge to its target.
  if (target) {
    const goal = target.kind === 'h3o' ? out.find(q => q[2] === 'h3o') : [ind[target.i][0] + 1.3, ind[target.i][1] - 1.1];
    const k = ease(u / 0.55);
    const sx = B.x0 + W * 0.5; const sy = B.y0 + 0.8;
    if (u < 0.7) out.push([sx + (goal[0] - sx) * k, sy + (goal[1] - sy) * k, 'oh', 1 - ease((u - 0.55) / 0.15)]);
  }
  return { parts: out, ind };
}

const dot = (ctx, F, x, y, r, color, a = 1) => { ctx.globalAlpha = a; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(F.x(x), F.y(y), Math.max(1.1, F.len(r)), 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; };
export const RADII = Object.freeze({ h3o: 0.9, oh: 0.85, ind: 1.6, h: 0.5, w: 0.8 });
const inkOf = (kind, L) => (kind === 'h3o' ? H3O_INK : kind === 'oh' ? OH_INK : kind === 'h' ? H_INK : kind === 'w' ? DUST : L.pink ? (COLOUR_INK[L.colour] || COLOUR_INK.pink) : HIN_INK);

function paintLens(ctx, f, state, b) {
  const F = frameOf(b);
  const L = lensRead(state, f);
  const B = lensBox(f);
  if (!b.bodies) {
    ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(B.x0), F.y(B.y0), F.len(B.x1 - B.x0), F.len(B.y1 - B.y0));
    ctx.strokeStyle = STEEL; ctx.lineWidth = 1; ctx.strokeRect(Math.round(F.x(B.x0)) + 0.5, Math.round(F.y(B.y0)) + 0.5, Math.round(F.len(B.x1 - B.x0)), Math.round(F.len(B.y1 - B.y0)));
    const S = lensScene(L, B, b.clock > 0 ? b.clock : 0);
    for (const [x, y, kind, a] of S.parts) if (a > 0.02) dot(ctx, F, x, y, RADII[kind], inkOf(kind, L), a);
  }
  const top = (x, text, color) => say(ctx, text, F.x(x), F.y(8.2), F.size(1.5, 5.2), { color, weight: 700 });
  top(3, 'H₃O⁺', H3O_INK); top(11, 'OH⁻', OH_INK);
  top(19, L.pink ? 'In⁻ (H taken off: pink)' : 'HIn (indicator with its H)', L.pink ? COLOUR_INK.pink : HIN_INK);
  const line = !L.indicator ? 'No indicator in the flask yet.' : 'Indicator drawn large and many; a real flask holds a trace.';
  say(ctx, line, F.x(3), F.y(f.size.h - 3.2), F.size(1.35, 5), { color: DIM, maxW: F.len(f.size.w - 6) });
}

/** The lens on titrator `of`'s flask. */
export function lensFixture(id, at, { of, w = 62, h = 32, title = 'Inside the flask' } = {}) {
  return { id, kind: 'indlens', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: {}, props: { of } };
}

/** The particles as balls on the lens's floor, in a glass box. */
function dressLens(f, state, c) {
  const { scale: s, toPlate, box, own, mats: m } = c;
  const B = lensBox(f);
  let L = lensRead(state, f);
  const g = new THREE.Group();
  const W = (B.x1 - B.x0) * s; const D = (B.y1 - B.y0) * s; const Hh = Math.min(0.06, D * 0.5);
  const q = toPlate({ x: box.x0 + (B.x0 + B.x1) / 2, y: box.y0 + (B.y0 + B.y1) / 2 });
  const cage = new THREE.Group(); cage.position.set(q.x, c.ground + 0.002, q.z); g.add(cage);
  cage.add(new THREE.Mesh(new THREE.BoxGeometry(W, 0.004, D), m.labCast));
  for (const z of [-D / 2, D / 2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(W, Hh, 0.003), m.labPane); p.position.set(0, Hh / 2, z); cage.add(p); }
  for (const x of [-W / 2, W / 2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.003, Hh, D), m.labPane); p.position.set(x, Hh / 2, 0); cage.add(p); }
  const ball = new THREE.SphereGeometry(1, 12, 9);
  const kinds = ['h3o', 'oh', 'ind', 'h', 'w'];
  const mats = Object.fromEntries(kinds.map(k => [k, own(new THREE.MeshStandardMaterial({ color: inkOf(k, L), roughness: 0.4 }))]));
  const sets = Object.fromEntries(kinds.map(k => { const inst = new THREE.InstancedMesh(ball, mats[k], 24); cage.add(inst); return [k, inst]; }));
  const tmp = new THREE.Object3D();
  let clock = 0;
  const place = () => {
    mats.ind.color.set(inkOf('ind', L));
    const S = lensScene(L, B, clock);
    const n = Object.fromEntries(kinds.map(k => [k, 0]));
    for (const [x, y, kind, a] of S.parts) {
      const r = RADII[kind] * s * 0.8;
      // A particle fading out on the flat bench shrinks away in 3D.
      tmp.position.set((x - (B.x0 + B.x1) / 2) * s, 0.004 + r + (kind === 'h' ? r : 0) + (kind === 'ind' ? 0 : Math.sin(clock * 2 + x) * 0.004), (y - (B.y0 + B.y1) / 2) * s);
      tmp.scale.setScalar(r * Math.max(0, a)); tmp.updateMatrix();
      if (n[kind] < 24) sets[kind].setMatrixAt(n[kind]++, tmp.matrix);
    }
    for (const k of kinds) { sets[k].count = n[k]; sets[k].instanceMatrix.needsUpdate = true; }
  };
  place();
  g.userData.sync = (fx, st) => { L = lensRead(st, fx); place(); };
  g.userData.tick = (dt, still) => { if (still || !(dt > 0)) return; clock += Math.min(dt, 0.1); place(); };
  return g;
}

registerFixture('indlens', { paint: paintLens, dress3d: dressLens });
addTourText({ 'pot:indlens': { title: 'Inside the flask', dials: false, text: 'Watch each OH⁻ that drips in: what it meets, and the indicator molecules.' } }, {});
