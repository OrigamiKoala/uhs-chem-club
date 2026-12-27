/**
 * bellows/frames.js — the bigger things the works is put together from, over the sections and fittings of `parts.js`: lattice towers, box
 * trusses, pipe bridges, railed platforms, ring walks, stairs that climb and stairs that wind, tall columns, exchangers, pumps and valves.
 * The yards (`lungs.js`, `yard-west.js`, `yard-east.js`, `air-lines.js`) and the deck gear (`outfit.js`) draw from here.
 *
 * Every builder takes a bucketer `B` first and works in the world's own metres. `placed` turns a thing built about the origin and stands it
 * somewhere. `stand` makes the finished group: one mesh a material, its bolts and small fittings in a child (`fine`) that is only drawn from
 * near by (`bellows.js` `cullFar`), its pieces' boxes kept for the overlap check.
 */

import * as THREE from 'three';
import { bucketer, flush, turned, vesselProfile } from './parts.js';
import { SEA } from './works-plan.js';
import { kit } from '../lib/lite.js';

export const TAU = Math.PI * 2;
/** Where a leg ends: well down in the cloud, where nothing can be made out. */
export const FOOT = SEA - 8;
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Build `make(T)` about the origin and stand it at (x, y, z), turned `ry`. */
export function placed(B, x, y, z, ry, make) {
  const T = bucketer(), m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
  make(T);
  for (const [key, geos] of T.buckets) for (const g of geos) {
    g.applyMatrix4(m);
    if (g.userData.legs) for (const b of g.userData.legs) b.applyMatrix4(m);
    B.geo(key, g);
  }
}

/**
 * A skin laid from the world would slide over a thing that moves through it. What moves wears the same picture laid on its own uvs, in metres, each
 * face square to the way it looks.
 */
const TWIN = { crane: 'crane2', oxide: 'oxideRound', cream: 'creamRound', navyFlat: 'navy', machineFlat: 'machine', paintRed: 'paintRound', darkSteel: 'darkRound', roofPlate: 'darkRound', grating: 'darkRound', floor: 'darkRound', steel: 'pipePaint', cladding: 'plates', concrete: 'concreteRound' };
function boxUv(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, uv = new Float32Array(p.count * 2), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c);
    const n = [Math.abs(b.x), Math.abs(b.y), Math.abs(b.z)], k = n.indexOf(Math.max(...n));
    for (let j = i; j < i + 3; j++) { uv[j * 2] = k === 0 ? p.getZ(j) : p.getX(j); uv[j * 2 + 1] = k === 1 ? p.getZ(j) : p.getY(j); }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (geo.userData.legs) g.userData.legs = geo.userData.legs;
  return g;
}
const toTwins = (B, keys) => {
  for (const key of keys) {
    const geos = B.buckets.get(key);
    if (!geos) continue;
    B.buckets.delete(key);
    for (const q of geos) B.geo(TWIN[key], boxUv(q));
  }
};
/** The paints: what stands still wears the twin too, so that a yard's round and flat work in one paint is one mesh. */
const PAINTS = ['crane', 'oxide', 'cream', 'navyFlat', 'machineFlat', 'paintRed'];
/** What is only ever small, and goes with the bolts to be drawn from near by. */
const SMALL = ['bolt', 'dial', 'brass', 'case'];

/**
 * The finished thing as a group. `fine` is a second bucketer for what is only worth drawing from near by; bolts always go there.
 * @returns {THREE.Group} with `userData.fine = [{ mesh group, at, r }]` for the world's `cullFar`
 */
export function stand(ctx, name, B, { fine = null, seen = 70, shadow = true } = {}) {
  const g = new THREE.Group();
  g.name = name;
  g.userData.noWeather = true;
  const F = fine || bucketer();
  for (const key of SMALL) { const list = B.buckets.get(key); if (list) { B.buckets.delete(key); for (const b of list) F.geo(key, b); } }
  toTwins(B, PAINTS); toTwins(F, PAINTS);
  flush(ctx, B.buckets, g, name, { phys: null, cell: Infinity, shadow });
  // Already one mesh a material: marked as baked (`pbr-kit.js` `consolidateStatic` may join it to its neighbours), its pieces' boxes on the group.
  g.userData.partBoxes = g.children.flatMap(m => m.userData.partBoxes);
  still(g);
  for (const m of g.children) { delete m.userData.partBoxes; m.geometry.setAttribute('uv1', m.geometry.attributes.uv); m.userData.ownGeometry = m.geometry; }
  if (ctx.t4 && !kit.lite && F.buckets.size) {
    const f = new THREE.Group();
    f.name = `${name}-fine`;
    f.userData.noMerge = true;
    // In cells, so that of a long yard only the near end's fittings are drawn.
    flush(ctx, F.buckets, f, f.name, { phys: null, cell: 24, shadow: false });
    f.userData.fineSeen = seen;
    g.add(f);
  }
  return g;
}

/** What is too small, too dark or too thin for its shadow to be made out does not cast one. */
const SHADOWLESS = new Set(['dial', 'glassDark', 'paint2', 'brass', 'lantern', 'cable', 'bright', 'copper', 'caseDark', 'glassShade', 'rubber'].map(k => `bw-${k}`));
const still = g => { for (const m of g.children) if (SHADOWLESS.has(m.material.name)) m.castShadow = false; };

/** A part that moves, held out of every bake: `run(t, dt)` is called each frame while it is near enough to matter. */
export function moving(ctx, name, B, run, { shadow = true } = {}) {
  const g = new THREE.Group();
  g.name = name;
  toTwins(B, Object.keys(TWIN));
  flush(ctx, B.buckets, g, name, { phys: null, cell: Infinity, shadow });
  still(g);
  g.userData.noMerge = true;
  g.userData.mover = { kind: 'run', run: run ? (t, dt) => run(g, t, dt) : () => {} };
  return g;
}

/* ---------------------------------------------------------------- lattice */

/**
 * A four-legged lattice tower from y0 up to y1, `w0` across at the foot and `w1` at the head. Legs of tube, a belt and crossed braces every bay.
 */
export function tower(B, x, z, y0, y1, w0, w1 = w0, { bay = null, r = 0.13, brace = 0.05, key = 'darkSteel', seg = 8, belts = true, x2 = true } = {}) {
  const at = y => { const t = (y - y0) / (y1 - y0); return (w0 + (w1 - w0) * t) / 2; }, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [a, b] of C) B.rod(key, [x + a * at(y0), y0, z + b * at(y0)], [x + a * at(y1), y1, z + b * at(y1)], r, seg);
  // No bay is braced that lies wholly in the cloud.
  for (let y = y1; y > Math.max(y0 + 0.5, SEA);) {
    const w = at(y) * 2, step = Math.max(1.6, bay || w * 1.25), lo = Math.max(y0, y - step), h = at(y), l = at(lo);
    for (let k = 0; k < 4; k++) {
      const [ax, az] = C[k], [bx, bz] = C[(k + 1) % 4], P = (cx, cz, q, yy) => [x + cx * q, yy, z + cz * q];
      if (belts) B.beam(key, P(ax, az, h, y), P(bx, bz, h, y), brace * 2.2, brace * 2.2);
      B.beam(key, P(ax, az, h, y), P(bx, bz, l, lo), brace * 1.5, brace * 1.5);
      if (x2 && !kit.lite) B.beam(key, P(bx, bz, h, y), P(ax, az, l, lo), brace * 1.5, brace * 1.5);
    }
    y = lo;
  }
}

/** The leg a yard stands on: a lattice tower down into the cloud, coarser as it goes. */
export function trestle(B, x, z, top, w = 1.8) {
  const mid = top - 24;
  tower(B, x, z, mid, top, w, w, { bay: w * 1.7, r: 0.12, brace: 0.045, key: 'leg' });
  tower(B, x, z, FOOT, mid, w, w, { bay: w * 2.6, r: 0.12, brace: 0.045, key: 'leg', seg: 6, x2: false });
  B.span('darkSteel', x - w / 2 - 0.25, x + w / 2 + 0.25, top - 0.05, top, z - w / 2 - 0.25, z + w / 2 + 0.25);
}

/** A box truss from a to b: four chords, `w` wide and `h` deep, its top chords on the line a-b. */
export function truss(B, a, b, { w = 2, h = 2, bay = 2.4, r = 0.07, brace = 0.05, key = 'darkSteel', seg = 6 } = {}) {
  const L = len(a, b), n = Math.max(2, Math.round(L / bay)), d = [b[0] - a[0], b[2] - a[2]], q = Math.hypot(...d) || 1, s = [-d[1] / q * w / 2, d[0] / q * w / 2];
  const P = (t, side, dy) => { const p = lerp(a, b, t); return [p[0] + s[0] * side, p[1] + dy, p[2] + s[1] * side]; };
  for (const side of [-1, 1]) for (const dy of [0, -h]) B.rod(key, P(0, side, dy), P(1, side, dy), r, seg);
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = (i + 1) / n;
    for (const side of [-1, 1]) {
      B.beam(key, P(t, side, 0), P(t, side, -h), brace, brace);
      if (i < n) B.beam(key, i % 2 ? P(t, side, -h) : P(t, side, 0), i % 2 ? P(u, side, 0) : P(u, side, -h), brace, brace);
    }
    for (const dy of [0, -h]) B.beam(key, P(t, -1, dy), P(t, 1, dy), brace * 1.4, brace * 1.4);
    if (i < n) B.beam(key, P(t, i % 2 ? 1 : -1, -h), P(u, i % 2 ? -1 : 1, -h), brace * 0.8, brace * 0.8);
  }
}

/**
 * A pipe bridge from a to b: a box truss with lines laid along it on saddles, a tray of cable, a grated walk with its rail when `walk`.
 * `lines`: [[material, radius, offset across]].
 */
export function pipeBridge(B, F, a, b, { w = 2.6, h = 1.8, lines = [['lag', 0.3, -0.7], ['pipePaint', 0.2, 0.05], ['copper', 0.06, 0.45]], walk = false, bay = 2.4 } = {}) {
  truss(B, a, b, { w, h, bay });
  const L = len(a, b), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L], q = Math.hypot(d[0], d[2]) || 1, s = [-d[2] / q, d[0] / q];
  const P = (t, o, dy) => { const p = lerp(a, b, t); return [p[0] + s[0] * o, p[1] + dy, p[2] + s[1] * o]; };
  for (const [key, r, o] of lines) {
    B.pipe(key, [P(0, o, r + 0.16), P(1, o, r + 0.16)], r, { caps: true });
    for (let m = 3; m < L - 1; m += 7.2) F.flange('darkSteel', P(m / L, o, r + 0.16), d, r, { t: 0.03 });
    for (let m = 1.2; m < L; m += bay) F.box('darkSteel', Math.max(0.12, r * 0.9), 0.14, Math.max(0.12, r * 0.9), ...P(m / L, o, 0.09), 0, Math.atan2(d[0], d[2]), 0);
  }
  if (walk) {
    const o = w / 2 - 0.42;
    B.beam('grating', P(0, o, 0.04), P(1, o, 0.04), 0.8, 0.04);
    B.handrail(P(0, w / 2, 0.06), P(1, w / 2, 0.06), { toe: false, feet: false });
  }
}

/* ---------------------------------------------------------------- floors */

/**
 * A steel floor over the drop: plate, an edge of rolled section, joists under it, a rail round it. `rail` lists the sides that have one, each with the
 * gaps left in it: `{ minX: [[lo, hi], ...] }`; `legs` the trestles under it.
 */
export function platform(B, { x0, x1, z0, z1, y, legs = [], legW = 1.8, plate = 'floor', rail = { minX: [], maxX: [], minZ: [], maxZ: [] }, joists = 3 }) {
  B.span(plate, x0, x1, y - 0.12, y, z0, z1);
  for (const z of [z0 + 0.1, z1 - 0.1]) B.ibeam('darkSteel', [x0, y - 0.42, z], [x1, y - 0.42, z], 0.6, 0.22);
  for (const x of [x0 + 0.1, x1 - 0.1]) B.ibeam('darkSteel', [x, y - 0.42, z0], [x, y - 0.42, z1], 0.6, 0.22);
  const alongX = x1 - x0 < z1 - z0;
  if (alongX) for (let z = z0 + joists; z < z1 - 1; z += joists) B.ibeam('darkSteel', [x0 + 0.2, y - 0.36, z], [x1 - 0.2, y - 0.36, z], 0.48, 0.2);
  else for (let x = x0 + joists; x < x1 - 1; x += joists) B.ibeam('darkSteel', [x, y - 0.36, z0 + 0.2], [x, y - 0.36, z1 - 0.2], 0.48, 0.2);
  for (const [x, z] of legs) trestle(B, x, z, y - 0.72, legW);
  for (const [side, gaps] of Object.entries(rail)) {
    const X = side.endsWith('X'), at = { minX: x0 + 0.08, maxX: x1 - 0.08, minZ: z0 + 0.08, maxZ: z1 - 0.08 }[side], [lo, hi] = X ? [z0, z1] : [x0, x1];
    let from = lo;
    for (const [a, b] of [...gaps, [hi, hi]]) { if (a - from > 0.3) B.handrail(X ? [at, y, from] : [from, y, at], X ? [at, y, a] : [a, y, at], { feet: false }); from = b; }
  }
}

/** A grated walk round a round thing: ring of grating, its rail, knees under it. */
export function ringWalk(B, x, y, z, rIn, rOut, { from = 0, arc = TAU, seg = 48, knees = 16, posts = 24 } = {}) {
  const whole = arc > TAU - 1e-3, on = (r, a, h) => [x + Math.sin(a) * r, h, z + Math.cos(a) * r];
  B.geo('grating', turned([[rIn, -0.05], [rOut, -0.05], [rOut, 0], [rIn, 0], [rIn, -0.05]], seg, { from, arc }).translate(x, y, z));
  const n = Math.max(6, Math.round(posts * arc / TAU)), m = Math.max(2, Math.round(knees * arc / TAU)), rr = rOut - 0.04;
  for (let i = 0; i < n; i++) {
    const a = from + arc * i / n, b = from + arc * (i + 1) / n;
    B.beam('rail', on(rr, a, y), on(rr, a, y + 1.1), 0.04, 0.04);
    for (const h of [1.1, 0.58]) B.beam('rail', on(rr, a, y + h), on(rr, b, y + h), 0.04, 0.04);
    if (i === n - 1 && !whole) B.beam('rail', on(rr, b, y), on(rr, b, y + 1.1), 0.04, 0.04);
  }
  for (let i = 0; i < m; i++) { const a = from + arc * (i + 0.5) / m; B.beam('darkSteel', on(rOut - 0.08, a, y - 0.09), on(rIn + 0.02, a, y - Math.min(1.1, (rOut - rIn) * 0.95)), 0.06, 0.09); }
}

/** A straight flight from a (foot) to b (head), `w` wide: two stringers, open treads, a rail each side. */
export function flight(B, a, b, w = 0.9, { rails = [-1, 1], tread = 'grating' } = {}) {
  const run = Math.hypot(b[0] - a[0], b[2] - a[2]), rise = b[1] - a[1], n = Math.max(2, Math.round(Math.abs(rise) / 0.2)), d = [(b[0] - a[0]) / run, (b[2] - a[2]) / run], s = [-d[1], d[0]], ry = Math.atan2(d[0], d[1]);
  const P = (t, o, h) => [a[0] + (b[0] - a[0]) * t + s[0] * o, a[1] + rise * t + h, a[2] + (b[2] - a[2]) * t + s[1] * o];
  for (const o of [-w / 2, w / 2]) B.beam('darkSteel', P(0, o, 0), P(1, o, 0), 0.05, 0.24);
  for (let i = 0; i < n; i++) B.box(tread, w - 0.06, 0.035, 0.26, ...P((i + 0.5) / n, 0, 0.02), 0, ry, 0);
  for (const q of rails) {
    const o = q * w / 2, m = Math.max(2, Math.round(run / 1.5));
    for (const h of [1.0, 0.54]) B.rod('rail', P(0, o, h), P(1, o, h), 0.022, 6);
    for (let i = 0; i <= m; i++) B.rod('rail', P(i / m, o, 0), P(i / m, o, 1.0), 0.02, 6);
  }
}

/** A stair tower: flights that turn back on one another inside a braced frame, from y0 up to y1, `lx` along x and `lz` across. */
export function stairTower(B, x, z, y0, y1, { lx = 4.6, lz = 2.4, storey = 3.2 } = {}) {
  const n = Math.max(1, Math.round((y1 - y0) / storey)), h = (y1 - y0) / n, hx = lx / 2, hz = lz / 2, L = 1.0;
  for (const a of [-1, 1]) for (const b of [-1, 1]) B.ibeam('darkSteel', [x + a * hx, y0, z + b * hz], [x + a * hx, y1 + 1.1, z + b * hz], 0.18, 0.18);
  for (let i = 0; i < n; i++) {
    const y = y0 + i * h, up = i % 2 ? -1 : 1, zf = z + (i % 2 ? 1 : -1) * lz / 4;
    flight(B, [x - up * (hx - L), y, zf], [x + up * (hx - L), y + h, zf], lz / 2 - 0.12, { rails: [i % 2 ? 1 : -1] });
    // The landing at its head, railed on its three open sides.
    const lx0 = up > 0 ? x + hx - L : x - hx, e = up > 0 ? x + hx : x - hx;
    B.span('grating', lx0, lx0 + L, y + h - 0.05, y + h, z - hz, z + hz);
    for (const k of [1.05, 0.55]) { B.rod('rail', [e, y + h + k, z - hz], [e, y + h + k, z + hz], 0.022, 6); for (const q of [-1, 1]) B.rod('rail', [lx0, y + h + k, z + q * hz], [lx0 + L, y + h + k, z + q * hz], 0.022, 6); }
    for (const q of [-1, 1]) { B.beam('darkSteel', [x - hx, y + h - 0.1, z + q * hz], [x + hx, y + h - 0.1, z + q * hz], 0.1, 0.16); B.beam('darkSteel', [x - q * hx, y, z + q * hz], [x + q * hx, y + h - 0.2, z + q * hz], 0.05, 0.05); }
    for (const q of [-1, 1]) B.beam('darkSteel', [x + q * hx, y + h - 0.1, z - hz], [x + q * hx, y + h - 0.1, z + hz], 0.1, 0.16);
  }
}

/** A stair that winds round a round thing from y0 to y1: treads off its wall between radii r and r + w, turning `sweep` from angle a0. */
export function winder(B, x, z, r, y0, y1, a0, sweep, { w = 0.85 } = {}) {
  const n = Math.round((y1 - y0) / 0.21), on = (q, a, h) => [x + Math.sin(a) * q, h, z + Math.cos(a) * q];
  let was = null;
  for (let i = 0; i <= n; i++) {
    const a = a0 + sweep * i / n, y = y0 + (y1 - y0) * i / n;
    B.box('grating', w, 0.035, 0.29, ...on(r + w / 2, a, y), 0, a - Math.PI / 2, 0);
    if (i % 4 && i !== n) continue;
    const now = [a, y];
    if (was) {
      for (const q of [r + 0.02, r + w]) B.beam('darkSteel', on(q, was[0], was[1] - 0.08), on(q, a, y - 0.08), 0.03, 0.2);
      for (const h of [1.05, 0.55]) B.beam('rail', on(r + w, was[0], was[1] + h), on(r + w, a, y + h), 0.04, 0.04);
    }
    B.beam('rail', on(r + w, a, y), on(r + w, a, y + 1.05), 0.035, 0.035);
    B.beam('darkSteel', on(r + w - 0.05, a, y - 0.12), on(r - 0.02, a, y - 0.7), 0.05, 0.05);
    was = now;
  }
}

/* ---------------------------------------------------------------- plant */

/**
 * A tall process column on its skirt: a shell between dished heads, weld rings, ring walks with a caged ladder between them, manways, nozzles,
 * and the davit on its head. `walks` are heights over y0.
 */
export function column(B, F, x, z, r, y0, h, { key = 'lagUv', walks = [], turn = 0, cone = null, seg = 32 } = {}) {
  const s = r * 0.9 + 0.6, on = (q, a, y) => [x + Math.sin(a) * q, y, z + Math.cos(a) * q];
  B.turn('darkSteel', [[r * 1.22, 0], [r * 1.22, 0.06], [r * 1.02, 0.08], [r * 0.99, s]], x, y0, z, { seg });
  F.bolts(Array.from({ length: 16 }, (_, i) => on(r * 1.13, i / 16 * TAU, y0 + 0.12)), [0, 1, 0], 0.045, 0.16);
  const body = cone
    ? [...vesselProfile(r, s - r * 0.2, cone[0], 6).slice(0, 8), [cone[1], cone[0] + r * 1.6], ...vesselProfile(cone[1], h - cone[1] * 2, cone[1] * 2, 6).slice(8)]
    : vesselProfile(r, s - r * 0.2, h - s, 6);
  B.turn(key, body, x, y0, z, { seg, tile: 2 });
  const R = y => (cone && y > cone[0] + r * 0.8 ? cone[1] : r);
  for (let y = s + 1.5; y < h - r; y += 2.6) B.turn('darkSteel', [[R(y), y - 0.03], [R(y) + 0.018, y - 0.03], [R(y) + 0.018, y + 0.03], [R(y), y + 0.03]], x, y0, z, { seg });
  // Walks alternate their open side; the ladder goes up from each through the next.
  let from = 0;
  walks.forEach((w, i) => {
    const q = R(w), a = turn + (i % 2) * 2.2;
    ringWalk(B, x, y0 + w, z, q + 0.03, q + 1.25, { from: a, arc: i === walks.length - 1 ? TAU : TAU * 0.72, seg: 28, knees: 10, posts: 16 });
    const la = turn + 0.5 + (i % 2) * 2.2, lx = x + Math.sin(la) * (q + 1.36), lz = z + Math.cos(la) * (q + 1.36);
    placed(B, lx, y0 + from, lz, la, T => T.ladder([0, 0, 0], w - from + 1, 'x', 1, { half: 0.22 }));
    from = w;
    // A manway over each walk, its cover on a davit arm.
    const ma = a + 1.5, d = [Math.sin(ma), 0, Math.cos(ma)], p = on(q, ma, y0 + w + 1.0);
    B.rod('pipePaint', on(q - 0.1, ma, y0 + w + 1.0), on(q + 0.24, ma, y0 + w + 1.0), 0.32, 18);
    F.flange('steel', on(q + 0.28, ma, y0 + w + 1.0), d, 0.32, { bolts: 14, out: 1.3 });
    void p;
  });
  return { top: y0 + h, at: on };
}

/** A shell-and-tube exchanger lying along x: a jacketed shell, bonnets on bolted flanges, saddles, its four nozzles. */
export function exchanger(B, F, x, y, z, { L = 5, r = 0.45, key = 'lagUv', ry = 0 } = {}) {
  const put = (Q, fn) => placed(Q, x, y, z, ry, fn), e = L / 2;
  put(B, T => {
    T.turn(key, [[r, -e + 0.6], [r, e - 0.6]], 0, 0, 0, { axis: 'x', seg: 24 });
    for (const s of [-1, 1]) {
      T.turn('machine', [[r, 0], [r, 0.42], [r * 0.8, 0.56], [r * 0.4, 0.64], [0.001, 0.66]], 0, 0, 0, { axis: 'x', seg: 24 }).applyMatrix4(new THREE.Matrix4().makeRotationY(s > 0 ? 0 : Math.PI).setPosition(s * (e - 0.6), 0, 0));
      T.hexa('darkSteel', [[s * L * 0.28 - 0.1, -r - 0.42, -r * 0.8], [s * L * 0.28 - 0.1, -r - 0.42, r * 0.8], [s * L * 0.28 + 0.1, -r - 0.42, r * 0.8], [s * L * 0.28 + 0.1, -r - 0.42, -r * 0.8]], [[s * L * 0.28 - 0.1, -r * 0.5, -r * 0.8], [s * L * 0.28 - 0.1, -r * 0.5, r * 0.8], [s * L * 0.28 + 0.1, -r * 0.5, r * 0.8], [s * L * 0.28 + 0.1, -r * 0.5, -r * 0.8]]);
      T.pipe('pipePaint', [[s * (e - 0.4), r * 0.8, 0], [s * (e - 0.4), r + 0.35, 0]], r * 0.3);
    }
  });
  put(F, T => { for (const s of [-1, 1]) { T.flange('steel', [s * (e - 0.6), 0, 0], [1, 0, 0], r, { bolts: 18, out: 1.22 }); T.flange('steel', [s * (e - 0.4), r + 0.37, 0], [0, 1, 0], r * 0.3, { bolts: 8, t: 0.03 }); } });
}

/** A pump and its motor on a skid, the coupling between them guarded; suction from behind, delivery up. */
export function pump(B, F, x, y, z, ry = 0, { s = 1, key = 'navy' } = {}) {
  placed(B, x, y, z, ry, T => {
    T.box('concrete', 2.3 * s, 0.2, 0.95 * s, 0, 0.1, 0);
    T.box('darkSteel', 2.1 * s, 0.12, 0.7 * s, 0, 0.26, 0);
    // Motor: a finned barrel, its fan cowl, a terminal box.
    T.turn(key, [[0.001, -0.95], [0.2, -0.95], [0.27, -0.88], [0.27, -0.2], [0.2, -0.14], [0.001, -0.14]].map(p => p.map(v => v * s)), 0, 0.66 * s, 0, { axis: 'x', seg: 18 });
    for (let i = 0; i < 9; i++) T.turn(key, [[0.27, -0.01], [0.3, -0.01], [0.3, 0.01], [0.27, 0.01]].map(([a, b]) => [a * s, (b - 0.28 - i * 0.065) * s]), 0, 0.66 * s, 0, { axis: 'x', seg: 18 });
    T.box(key === 'navy' ? 'navyFlat' : 'steel', 0.24 * s, 0.16 * s, 0.2 * s, -0.5 * s, 0.98 * s, 0);
    for (const q of [-0.75, -0.3]) T.box('darkSteel', 0.1 * s, 0.14 * s, 0.5 * s, q * s, 0.38 * s, 0);
    T.turn('crane2', [[0.13, -0.12], [0.13, 0.18]].map(p => p.map(v => v * s)), 0, 0.66 * s, 0, { axis: 'x', seg: 14 });
    // Pump: a volute, its suction eye, its delivery.
    T.turn('machine', [[0.001, 0.2], [0.18, 0.2], [0.22, 0.3], [0.4, 0.36], [0.44, 0.44], [0.4, 0.6], [0.2, 0.66], [0.17, 0.78], [0.001, 0.78]].map(p => p.map(v => v * s)), 0, 0.66 * s, 0, { axis: 'x', seg: 24 });
    T.box('darkSteel', 0.3 * s, 0.16 * s, 0.5 * s, 0.48 * s, 0.36 * s, 0);
    T.pipe('pipePaint', [[0.47 * s, 0.66 * s, 0.28 * s], [0.47 * s, 1.5 * s, 0.28 * s]], 0.1 * s);
    T.pipe('pipePaint', [[0.78 * s, 0.66 * s, 0], [1.15 * s, 0.66 * s, 0]], 0.13 * s);
  });
  placed(F, x, y, z, ry, T => {
    T.flange('steel', [0.47 * s, 1.3 * s, 0.28 * s], [0, 1, 0], 0.1 * s, { bolts: 8, t: 0.03 }); T.flange('steel', [0.84 * s, 0.66 * s, 0], [1, 0, 0], 0.13 * s, { bolts: 8, t: 0.03 });
    T.bolts([[-0.95, 0.38], [0.95, 0.38], [-0.95, -0.38], [0.95, -0.38]].map(([a, b]) => [a * s, 0.23, b * s]), [0, 1, 0], 0.025, 0.06);
  });
}

/** A gate valve on a line at p along `axis`, its yoke and red hand wheel toward `out` ([x, y, z]). */
export function gate(B, p, r, axis = [1, 0, 0], out = [0, 1, 0], { wheel = 'paintRed' } = {}) {
  const at = (t, d = axis) => p.map((v, i) => v + d[i] * t), H = r * 4.4 + 0.12, R = r * 1.9 + 0.05;
  B.rod('darkRound', at(-r * 1.5), at(r * 1.5), r * 1.3, 14);
  for (const s of [-1, 1]) B.rod('steel', at(s * r * 1.5 - 0.02), at(s * r * 1.5 + 0.02), r * 1.75, 16);
  B.rod('darkRound', p, at(r * 2.3, out), r * 0.85, 12);
  B.rod('steel', at(r * 2.2, out), at(r * 2.2 + 0.04, out), r * 1.35, 14);
  for (const s of [-1, 1]) B.beam('darkRound', at(r * 2.2, out).map((v, i) => v + axis[i] * s * r * 0.8), at(H - 0.05, out).map((v, i) => v + axis[i] * s * r * 0.35), 0.03, 0.03);
  B.rod('bright', at(r * 2, out), at(H + 0.12, out), 0.014 + r * 0.05, 8);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...out)), c = at(H, out);
  const put = g => B.geo(wheel, g.applyQuaternion(q).translate(...c));
  put(new THREE.TorusGeometry(R, Math.max(0.012, R * 0.08), 6, 20).rotateX(Math.PI / 2));
  for (let i = 0; i < 3; i++) put(new THREE.BoxGeometry(R * 2, 0.02, R * 0.12).rotateY(i / 3 * Math.PI));
}

/** A head of floodlights on a frame at p looking along `yaw`, `n` across and `m` high. Their glass is dark by day. */
export function floods(B, p, yaw, n = 3, m = 2, s = 0.55) {
  placed(B, ...p, yaw, T => {
    T.box('darkSteel', n * s + 0.2, 0.08, 0.08, 0, -m * s / 2 - 0.05, -0.12); T.box('darkSteel', n * s + 0.2, 0.08, 0.08, 0, m * s / 2 + 0.05, -0.12);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const x = (i - (n - 1) / 2) * s, y = (j - (m - 1) / 2) * s;
      T.turn('steel', [[0.08, -0.26], [0.16, -0.2], [0.22, 0.02], [0.235, 0.04], [0.2, 0.05]].map(q => q.map(v => v * s / 0.55)), 0, 0, 0, { seg: 14, axis: 'z' }).rotateX(0.35).translate(x, y, 0);
      T.geo('glassDark', new THREE.CircleGeometry(0.2 * s / 0.55, 14).translate(0, 0, 0.03).rotateX(0.35).translate(x, y, 0));
    }
  });
}

/** A line that hangs between a and b with `sag` metres in it, in `n` straight pieces. */
export function catenary(B, key, a, b, sag, r, n = 12, seg = 5) {
  const P = t => { const p = lerp(a, b, t); p[1] -= sag * 4 * t * (1 - t); return p; };
  for (let i = 0; i < n; i++) B.rod(key, P(i / n), P((i + 1) / n), r, seg);
}
