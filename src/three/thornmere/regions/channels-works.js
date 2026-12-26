/**
 * thornmere/regions/channels-works.js — What the people of the Channels built round the six rooms to work tar that moves. Tar runs downhill by
 * itself, so there are no pumps, pipes or fires here: one wheel lifts it, and from there it only falls.
 *
 *   scoop wheel     seven metres across, standing in the pond on piles; its boxes dip, rise and spill into the head of the flume
 *   flume           a plank trough on two-tier timber trestles, along the strip beside stream B and over the track by a truss
 *   settling house  an open timber frame over three stepped vats; the clean tar runs over each lip into the next, and grit stays behind
 *   gate yard       sheer legs with a sluice gate hanging for repair, gates stacked flat, sawn timber
 *   drying racks    skimmed pitch cut in cakes, on slatted racks under small roofs
 *   booms           chained logs across the streams that hold the crust back for the skimmers
 *
 * COORDINATES are the region's own, [u, v] metres from its middle, as in `channels-plan.js`; heights are the world's. Each piece is a group
 * at its own place, so the overlap check can measure between them. Where a piece stands is in `FOOTPRINTS`, which `layBanks` keeps clear.
 * The tar in the flume and the vats is drawn with the streams' own (`worksTar`), so it costs no draw of its own.
 */

import * as THREE from 'three';
import { mergeStatic } from '../../materials/pbr-kit.js';
import { regionOf, landHeight } from '../map-plan.js';
import { shapes } from '../plant.js';
import { plankGeometry } from '../grain.js';
import { worksKit, jit, TAU } from '../works/kit.js';
import { POND, STREAMS, levelAt } from './channels-plan.js';

const { limb } = shapes;
const R0 = regionOf('s2-nucleophiles');
const land = (u, v) => landHeight(R0.x + u, R0.z + v);
const lerp = (a, b, t) => a + (b - a) * t;

/* ------------------------------------------------------------------ where things stand */

/** The scoop wheel: its hub, its radius, and half its width. It turns in the plane that runs north and south. */
export const WHEEL = Object.freeze({ u: -29.12, v: 33.8, y: POND.level + 2.95, r: 3.5, half: 0.6 });
/** The flume's middle line, [u, v, floor height]. It falls all the way. The trough is 1.0 m wide inside. */
export const FLUME = Object.freeze([[-27.8, 34.9, 10.5], [-28, 20, 10.28], [-28.5, 8, 10.1], [-28.7, -10.4, 9.8], [-30.2, -21, 9.62], [-30.2, -34, 9.42], [-29.6, -40, 9.32], [-15.2, -46.4, 9.05]]);
/** Its trestles, by distance along it: none stands on the walk to room 4 (v -8.3 to -4.5) or on the track. The first stands on the two dams' cribs. */
const ON_CRIBS = Object.freeze({ s: 8.5, feet: [6.5, 6.9] });
const TRESTLES = Object.freeze([ON_CRIBS.s, 12.3, 16.4, 20.2, 24, 28.6, 33.2, 37.2, 44.9, 50, 55.4, 60, 64.6, 69.2, 74.8, 87.2]);
export const HOUSE = Object.freeze({ u: -8.6, v: -46.4, w: 12.6, d: 7.4 });
export const YARD = Object.freeze({ u: 22.5, v: 44.5 });
export const RACKS = Object.freeze({ u: -49.5, v: 20.5 });
/** Each stream's boom: the stream, and how far along it. */
const BOOMS = Object.freeze([['A', 42], ['B', 26], ['C', 64]]);

/** The flume as a line that can be walked by distance. */
const RUN = (() => { let s = 0; return FLUME.map((p, i) => { if (i) s += Math.hypot(p[0] - FLUME[i - 1][0], p[1] - FLUME[i - 1][1]); return { p, s }; }); })();
export const FLUME_LENGTH = RUN[RUN.length - 1].s;
/** The point `s` metres along the flume, and the way it runs there. */
export function flumeAt(s) {
  let i = 0; while (i < RUN.length - 2 && s > RUN[i + 1].s) i++;
  const a = RUN[i], b = RUN[i + 1], t = (s - a.s) / (b.s - a.s), L = b.s - a.s;
  return { u: lerp(a.p[0], b.p[0], t), v: lerp(a.p[1], b.p[1], t), y: lerp(a.p[2], b.p[2], t), dir: [(b.p[0] - a.p[0]) / L, (b.p[1] - a.p[1]) / L] };
}

/** What the works covers, as discs `layBanks` plants nothing in: [{ u, v, r }]. */
export const FOOTPRINTS = Object.freeze([
  ...TRESTLES.map(s => { const q = flumeAt(s); return { u: q.u, v: q.v, r: 2.2 }; }),
  { u: HOUSE.u - 3.4, v: HOUSE.v, r: 5.4 }, { u: HOUSE.u + 3.4, v: HOUSE.v, r: 5.4 },
  { u: YARD.u, v: YARD.v, r: 7.2 }, { u: RACKS.u, v: RACKS.v - 3.6, r: 4.8 }, { u: RACKS.u, v: RACKS.v + 3.6, r: 4.8 }
].map(Object.freeze));

/** The three vats, highest first, in the house's frame: middle x, the lip's height over the floor, and how long. */
const VATS = Object.freeze([{ x: -4.1, top: 4.7 }, { x: -0.1, top: 3.35 }, { x: 3.9, top: 2.0 }]);
const VAT = Object.freeze({ w: 3.5, d: 4.6, h: 1.15 });
const houseFloor = () => Math.max(...[-1, 1].flatMap(a => [-1, 1].map(b => land(HOUSE.u + a * HOUSE.w / 2, HOUSE.v + b * HOUSE.d / 2)))) + 0.04;

/* ------------------------------------------------------------------ the tar in it */

/** A strip of tar along `line` ([u, y, v, dir]), `half` wide each way; v of its uvs runs with the flow. */
function strip(line, half) {
  const pos = [], uv = [], idx = [], nor = []; let s = 0;
  line.forEach(({ u, y, v, dir, half: here = half }, i) => {
    if (i) s += Math.hypot(u - line[i - 1].u, y - line[i - 1].y, v - line[i - 1].v);
    for (const e of [-1, 1]) { pos.push(u - dir[1] * here * e, y, v + dir[0] * here * e); uv.push((e * here) / 3, -s / 5); nor.push(0, 1, 0); }
    if (i) { const k = i * 2; idx.push(k - 2, k - 1, k + 1, k - 2, k + 1, k); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  // Whichever way the strip was wound, its face is the one the light falls on.
  if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); g.computeVertexNormals(); }
  return g;
}

/** The works' moving tar and still tar, for `buildTarways` to draw with the streams: { flow: [geometry], still: [geometry] }. */
export function worksTar() {
  const flow = [], still = [];
  const pts = []; for (let s = 0.4; s <= FLUME_LENGTH + 0.01; s += 1.2) { const q = flumeAt(Math.min(s, FLUME_LENGTH)); pts.push({ ...q, y: q.y + 0.24 }); }
  flow.push(strip(pts, 0.47));
  const floor = houseFloor(), fall = (x, y0, y1, half) => {
    // A fall: over the lip, then down, drawing in a little as it goes.
    const line = [[0, y0], [0.12, y0 - 0.02], [0.24, y0 - 0.12], [0.31, lerp(y0, y1, 0.45)], [0.35, y1]].map(([o, y]) => ({ u: HOUSE.u + x + o, y, v: HOUSE.v, dir: [1, 0] }));
    return strip(line, half);
  };
  for (const [i, q] of VATS.entries()) {
    const g = new THREE.PlaneGeometry(VAT.w - 0.16, VAT.d - 0.16); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv, p = g.attributes.position;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, p.getX(k) / 9 + i * 0.37, p.getZ(k) / 9);
    g.translate(HOUSE.u + q.x, floor + q.top - 0.13, HOUSE.v); still.push(g);
    if (VATS[i + 1]) flow.push(fall(q.x + VAT.w / 2 - 0.06, floor + q.top - 0.09, floor + VATS[i + 1].top - 0.12, 0.55));
  }
  const end = flumeAt(FLUME_LENGTH);
  // What the wheel's boxes let go at the top, over the trough's near side and in.
  const e0 = WHEEL.u + WHEEL.half - 0.02, e1 = FLUME[0][0] - 0.02;
  flow.push(strip([[0, 1.5, 0.3], [0.15, 1.45, 0.25], [0.4, 1.2, 0.17], [0.75, 0.75, 0.12], [1, 0.22, 0.16]].map(([t, h, half]) => ({ half, u: lerp(e0, e1, t), y: flumeAt(1).y + h, v: WHEEL.v - 0.1, dir: [1, 0] })), 0.2));
  flow.push(fall(end.u - HOUSE.u, end.y + 0.24, floor + VATS[0].top - 0.12, 0.42));
  return { flow, still };
}

/* ------------------------------------------------------------------ the parts */

/** The kit, and two timbers of its own: one that costs few faces for what is seen from afar, and a post let into the ground. */
function kitOf(shop) {
  const k = worksKit(shop), { M } = shop, UP = new THREE.Vector3(0, 1, 0);
  /** A squared timber from `a` to `b`, straight: 28 faces. */
  const beam = (g, a, b, [sx, sz], mat = M.timberDark, cast = true) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), L = va.distanceTo(vb);
    const m = k.add(g, plankGeometry([sx, L, sz], { seed: Math.floor(jit(a[0] * 1.7 + a[1] * 3.1 + a[2] * 5.3) * 9973), warp: 0.3, edge: Math.min(0.02, Math.min(sx, sz) * 0.14), seg: L > 5 ? 2 : 1 }), mat, [0, 0, 0], null, cast);
    m.position.copy(va).add(vb).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, vb.sub(va).normalize());
    return m;
  };
  const trunk = (g, a, b, r0, r1, mat, seed, cols = 10, rows = 4) => { const m = limb(shop.ctx, a, b, r0, r1, mat, { seed, cols, rows, depth: 0.05 }); g.add(m); return m; };
  /** Pitch that has set: a flat lump with an uneven rim and a wrinkled, dusty top. `rag` is how far the rim wanders. */
  const lump = (g, [x, y, z], R, H, seed, { rag = 0.1, n = 11, tone = 0.17 } = {}) => {
    const rings = [[0.97, 0], [1, 0.45], [0.9, 0.92], [0.5, 1]], pos = [], uv = [], col = [], idx = [];
    const put = (px, py, pz, c) => { pos.push(px, py, pz); uv.push((px + seed) / 2.2, (pz + seed * 0.7) / 2.2); col.push(c, c * 0.9, c * 0.79); };
    rings.forEach(([f, h], j) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU, w = 1 - rag + 2 * rag * jit(i + seed * 3.1, 1.7), up = 1 + 0.35 * (jit(i * 1.9 + j, seed) - 0.5); put(Math.sin(a) * R * f * w, h * H * (j ? up : 1), Math.cos(a) * R * f * w, tone * (0.72 + 0.4 * h + 0.25 * jit(i + j * 5, seed + 2))); } });
    put(0, H * (0.86 + 0.2 * jit(seed, 4)), 0, tone * 1.1);
    for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
    for (let i = 0; i < n; i++) idx.push((rings.length - 1) * n + i, (rings.length - 1) * n + (i + 1) % n, rings.length * n);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    return k.add(g, geo, M.bank, [x, y, z]);
  };
  return { ...k, M, beam, trunk, lump };
}
const piece = (name, u, v, y = 0, yaw = 0) => { const g = new THREE.Group(); g.name = name; g.position.set(u, y, v); g.rotation.y = yaw; return g; };

/** The wheel on its piles. Returns { node, spin }. */
function* buildScoopWheel(k, solids) {
  const { M } = k, { u, v, y, r, half } = WHEEL, g = piece('scoop-wheel', u, v), bed = POND.level - 1.6;
  // Two frames of piles, one at each side, leaning together under the bearing.
  for (const s of [-1, 1]) {
    const x = s * (half + 0.42);
    for (const z of [-1, 1]) k.trunk(g, [x + s * 0.1, bed, z * 1.9], [x, y - 0.12, z * 0.2], 0.2, 0.16, M.barkDarkV, 210 + s + z * 3, 10, 5);
    for (const t of [0.42, 0.74]) { const z = lerp(1.9, 0.2, t), yy = lerp(bed, y - 0.12, t); k.beam(g, [x + s * 0.24, yy, -z - 0.3], [x + s * 0.24, yy, z + 0.3], [0.11, 0.2], M.timber); }
    k.box(g, [0.34, 0.3, 0.62], M.darkSteel, [x, y - 0.02, 0]);
    k.box(g, [0.36, 0.07, 0.8], M.rusted, [x, y + 0.17, 0]);
  }
  // The flume's head rests here: a post on the near frame, a pile beyond the trough, and a cap across them.
  const hu = FLUME[0][0] - u, cap = flumeAt(FLUME[0][1] - v).y - 0.34;
  k.beam(g, [half + 0.44, y + 0.2, 0], [half + 0.44, cap - 0.22, 0], [0.18, 0.18]);
  k.trunk(g, [hu + 0.95, bed, 0], [hu + 0.72, cap - 0.22, 0], 0.18, 0.14, M.barkV, 219, 10, 5);
  k.beam(g, [half + 0.26, cap - 0.11, 0], [hu + 1.0, cap - 0.11, 0], [0.22, 0.22]);
  k.beam(g, [half + 0.6, y + 0.5, 0.12], [hu + 0.72, cap - 0.4, 0.12], [0.07, 0.15], M.timber);
  yield;
  const spin = new THREE.Group(); spin.name = 'scoop-wheel-turning'; spin.userData.mover = true; spin.userData.noMerge = true; spin.position.set(0, y, 0); g.add(spin);
  const N = 16, at = (a, q) => [Math.sin(a) * q, Math.cos(a) * q];
  for (const s of [-1, 1]) {
    const x = s * (half - 0.05);
    // Rims of short timbers scarfed end to end, spokes in pairs from a cast hub, and a second ring that ties them.
    for (let i = 0; i < N; i++) { const [y0, z0] = at((i / N) * TAU, r - 0.22), [y1, z1] = at(((i + 1.06) / N) * TAU, r - 0.22); k.beam(spin, [x, y0, z0], [x, y1, z1], [0.1, 0.26], M.timberDark); }
    for (let i = 0; i < 8; i++) { const [y1, z1] = at((i / 8) * TAU + 0.196, r - 0.3); k.beam(spin, [x * 0.8, y1 * 0.09, z1 * 0.09], [x, y1, z1], [0.1, 0.15], M.timberDark); }
    for (let i = 0; i < 8; i++) { const [y0, z0] = at((i / 8) * TAU + 0.196, r * 0.52), [y1, z1] = at(((i + 1) / 8) * TAU + 0.196, r * 0.52); k.beam(spin, [x, y0, z0], [x, y1, z1], [0.07, 0.13], M.timberDark); }
    yield;
  }
  // The boxes: open toward the way they climb, a backboard, a floor and two cheeks.
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * TAU, b = new THREE.Group(); b.rotation.x = -a; spin.add(b);
    k.board(b, [half * 2 - 0.2, 0.045, 0.62], M.timberDark, [0, r - 0.6, 0.02]); k.board(b, [half * 2 - 0.2, 0.62, 0.045], M.timberDark, [0, r - 0.3, -0.36], [0.22, 0, 0]);
    for (const s of [-1, 1]) k.board(b, [0.04, 0.6, 0.62], M.timberDark, [s * (half - 0.13), r - 0.3, 0]);
  }
  const hub = k.disc(spin, [0.36, 0.36, half * 2 + 0.1, 18], M.timberDark, [0, 0, 0], [0, 0, Math.PI / 2], true); hub.name = 'hub';
  k.disc(spin, [0.1, 0.1, half * 2 + 1.0, 12], M.timberDark, [0, 0, 0], [0, 0, Math.PI / 2]);
  yield;
  // A moving part is one thing in one material: one draw.
  spin.traverse(o => { if (o.isMesh) o.material = M.timberDark; });
  spin.userData.noMerge = false; mergeStatic(spin, { keep: ['color'] }); spin.userData.noMerge = true;
  void solids;
  return { node: g, spin };
}

/** The flume on its trestles, in pieces of a few trestles, so each is its own body and the far ones can be left out of sight. */
function* buildFlume(k, solids) {
  const { M } = k, g = piece('flume', 0, 0);
  const W = 0.56, right = d => [-d[1], d[0]];
  // The trough, in lengths of about 4.4 m that meet over a rib.
  for (let i = 0; i < RUN.length - 1; i++) {
    const [a, b] = [RUN[i], RUN[i + 1]], n = Math.max(1, Math.round((b.s - a.s) / 4.6));
    for (let j = 0; j < n; j++) {
      const p = flumeAt(lerp(a.s, b.s, j / n) + 0.001), q = flumeAt(lerp(a.s, b.s, (j + 1) / n) - 0.001), r = right(p.dir), over = 0.03;
      const P = (e, o, y) => [e.u + r[0] * o + (e === q ? 1 : -1) * p.dir[0] * over, e.y + y, e.v + r[1] * o + (e === q ? 1 : -1) * p.dir[1] * over];
      const plank = (o, y, wide, tall, mat) => { const yaw = Math.atan2(p.dir[0], p.dir[1]), L = Math.hypot(q.u - p.u, q.v - p.v) + over * 2, m = k.add(g, plankGeometry([wide, tall, L], { seed: i * 31 + j * 7 + Math.round(o * 10) + Math.round(y * 20), warp: 0.35, seg: 2 }), mat, [(p.u + q.u) / 2 + r[0] * o, (p.y + q.y) / 2 + y, (p.v + q.v) / 2 + r[1] * o]); m.rotation.set(Math.atan2(p.y - q.y, L), yaw, 0, 'YXZ'); };
      for (const o of [-0.29, 0.29]) plank(o, -0.03, 0.57, 0.06, M.timberDark);
      for (const s of [-1, 1]) { plank(s * (W + 0.03), 0.14, 0.06, 0.32, (i + j) % 2 ? M.timber : M.timberDark); plank(s * (W + 0.034), 0.45, 0.055, 0.29, (i + j) % 2 ? M.timberDark : M.timber); }
      for (const s of [-1, 1]) k.beam(g, P(p, s * 0.42, -0.2), P(q, s * 0.42, -0.2), [0.15, 0.26], M.timberDark);
      // Ribs hold the boards in, and a tie across the top keeps them from spreading.
      for (let c = 0; c < 3; c++) { const e = flumeAt(lerp(a.s, b.s, (j + (c + 0.5) / 3) / n)); for (const s of [-1, 1]) k.beam(g, [e.u + r[0] * s * (W + 0.12), e.y - 0.1, e.v + r[1] * s * (W + 0.12)], [e.u + r[0] * s * (W + 0.12), e.y + 0.68, e.v + r[1] * s * (W + 0.12)], [0.09, 0.1], M.timber); if (c === 1) k.beam(g, [e.u - r[0] * (W + 0.2), e.y + 0.72, e.v - r[1] * (W + 0.2)], [e.u + r[0] * (W + 0.2), e.y + 0.72, e.v + r[1] * (W + 0.2)], [0.1, 0.08], M.timber); }
    }
    yield;
  }
  // The trestles: two legs that spread, a cap, a girt between the tiers, and braces crossed in each.
  for (const [i, s] of TRESTLES.entries()) {
    const q = flumeAt(s), r = right(q.dir), top = q.y - 0.36, spread = 1.35, foot = o => land(q.u + r[0] * o, q.v + r[1] * o) - 0.35;
    const low = s === ON_CRIBS.s, f = low ? ON_CRIBS.feet : [foot(-spread), foot(spread)], P = (o, y) => [q.u + r[0] * o, y, q.v + r[1] * o], half = y => { const t = (y - Math.max(...f)) / (top - Math.max(...f)); return lerp(spread, 0.52, Math.max(0, Math.min(1, t))); };
    const mid = lerp(Math.max(...f) + 0.35, top, 0.5);
    [-1, 1].forEach((e, n) => { k.trunk(g, P(e * spread, f[n]), P(e * 0.52, top), 0.17, 0.14, (i + n) % 2 ? M.barkV : M.barkDarkV, 240 + i * 2 + n, 9, 4); if (!low) solids.push({ x: q.u + r[0] * e * (spread - 0.06), z: q.v + r[1] * e * (spread - 0.06), radius: 0.32 }); });
    k.beam(g, P(-0.95, top + 0.08), P(0.95, top + 0.08), [0.24, 0.24], M.timberDark);
    const side = 0.2, D = (o, y, e) => [q.u + r[0] * o + q.dir[0] * side * e, y, q.v + r[1] * o + q.dir[1] * side * e];
    if (low) { const lo = 7.3; for (const e of [-1, 1]) k.beam(g, D(-e * half(lo), lo, e), D(e * 0.5, top - 0.12, e), [0.07, 0.15], M.timber); yield; continue; }
    for (const e of [-1, 1]) k.beam(g, D(-half(mid) - 0.22, mid, e), D(half(mid) + 0.22, mid, e), [0.09, 0.2], M.timber);
    const lo = Math.max(...f) + 0.8;
    k.beam(g, D(-half(lo), lo, 1), D(half(mid) - 0.05, mid - 0.16, 1), [0.07, 0.17], M.timber); k.beam(g, D(half(lo), lo, -1), D(-half(mid) + 0.05, mid - 0.16, -1), [0.07, 0.17], M.timber);
    k.beam(g, D(-half(mid), mid + 0.16, 1), D(0.5, top - 0.12, 1), [0.07, 0.15], M.timber); k.beam(g, D(half(mid), mid + 0.16, -1), D(-0.5, top - 0.12, -1), [0.07, 0.15], M.timber);
    yield;
  }
  // Over the track there is nothing to stand on: a truss at each side carries the trough from bank to bank.
  {
    const s0 = TRESTLES[TRESTLES.length - 2], s1 = TRESTLES[TRESTLES.length - 1], n = 6;
    for (const e of [-1, 1]) {
      const T = (t, y) => { const q = flumeAt(lerp(s0, s1, t)), r = right(q.dir); return [q.u + r[0] * e * 0.86, q.y + y, q.v + r[1] * e * 0.86]; };
      k.beam(g, T(0, -0.3), T(0.5, -0.3), [0.18, 0.24]); k.beam(g, T(0.5, -0.3), T(1, -0.3), [0.18, 0.24]);
      k.beam(g, T(1 / n, 1.45), T(0.5, 1.45), [0.17, 0.2]); k.beam(g, T(0.5, 1.45), T(1 - 1 / n, 1.45), [0.17, 0.2]);
      k.beam(g, T(0, -0.2), T(1 / n, 1.42), [0.16, 0.18]); k.beam(g, T(1, -0.2), T(1 - 1 / n, 1.42), [0.16, 0.18]);
      for (let i = 1; i < n; i++) k.bar(g, T(i / n, -0.34), T(i / n, 1.52), 0.022, M.rusted, { seg: 6 });
      for (let i = 1; i < n - 1; i++) k.beam(g, T(i / n, i < n / 2 ? 1.36 : -0.18), T((i + 1) / n, i < n / 2 ? -0.18 : 1.36), [0.1, 0.13], M.timber);
      yield;
    }
    for (const t of [0.17, 0.5, 0.83]) { const q = flumeAt(lerp(s0, s1, t)), r = right(q.dir); k.beam(g, [q.u - r[0] * 1.0, q.y - 0.44, q.v - r[1] * 1.0], [q.u + r[0] * 1.0, q.y - 0.44, q.v + r[1] * 1.0], [0.16, 0.2]); }
  }
  // Where it leaks, tar has run down the legs and set.
  for (const [i, s] of [16.4, 33.2, 60, 74.8].entries()) { const q = flumeAt(s), r = right(q.dir); for (let n = 0; n < 3; n++) { const o = -0.5 + 0.42 * n, L = 0.35 + jit(i * 5 + n) * 0.9; k.turned(g, [[0, -L], [0.022, -L + 0.05], [0.014, -L * 0.6], [0.03, -0.05], [0.05, 0]], M.pitch, [q.u + r[0] * o + q.dir[0] * 0.5, q.y - 0.05, q.v + r[1] * o + q.dir[1] * 0.5], 7, false); } }
  return g;
}

/** The settling house: posts on stones, trusses, a boarded roof with a few boards gone, and the vats inside on cribs of logs. */
function* buildSettlingHouse(k, solids) {
  const { M } = k, { w: W, d: D } = HOUSE, floor = houseFloor(), g = piece('settling-house', HOUSE.u, HOUSE.v, floor);
  const gy = (x, z) => land(HOUSE.u + x, HOUSE.v + z) - floor, eave = 6.7, rise = 2.1, xs = [-W / 2 + 0.2, -2.1, 2.1, W / 2 - 0.2];
  for (const x of xs) {
    for (const s of [-1, 1]) {
      const z = s * (D / 2 - 0.2), y0 = gy(x, z) - 0.3;
      k.trunk(g, [x, y0, z], [x, eave, z], 0.2, 0.17, s > 0 ? M.barkV : M.barkDarkV, 300 + Math.round(x * 3) + s, 11, 6);
      solids.push({ x: HOUSE.u + x, z: HOUSE.v + z, radius: 0.42 });
    }
    // The trusses run across the house, along z here.
    const T = (z, y) => [x, y, z], H = D / 2 - 0.2;
    k.beam(g, T(-H - 0.3, eave + 0.1), T(H + 0.3, eave + 0.1), [0.22, 0.24]);
    for (const s of [-1, 1]) { k.beam(g, T(s * (H + 0.2), eave + 0.24), T(0, eave + rise + 0.02), [0.18, 0.22]); k.beam(g, T(0, eave + 0.3), T(s * H * 0.5, eave + rise * 0.52), [0.12, 0.14], M.timber); }
    k.beam(g, T(0, eave + 0.2), T(0, eave + rise - 0.06), [0.18, 0.18]);
    yield;
  }
  for (const s of [-1, 1]) {
    const z = s * (D / 2 - 0.2);
    for (let i = 0; i < 3; i++) { k.beam(g, [xs[i], eave - 0.12, z], [xs[i + 1], eave - 0.12, z], [0.2, 0.24]); for (const [x, t] of [[xs[i], 1], [xs[i + 1], -1]]) k.beam(g, [x, eave - 1.25, z], [x + t * 1.05, eave - 0.22, z], [0.13, 0.15], M.timber); }
  }
  // The roof: purlins along the house, and split boards laid down the slope with their joints covered.
  const a = Math.atan2(rise, D / 2), L = Math.hypot(rise, D / 2) + 0.55, n = Math.round((W + 1.1) / 0.46);
  for (const s of [-1, 1]) {
    for (const t of [0.18, 0.55, 0.92]) k.beam(g, [-W / 2 - 0.5, eave + rise - Math.sin(a) * L * t + 0.17, s * Math.cos(a) * L * t], [W / 2 + 0.5, eave + rise - Math.sin(a) * L * t + 0.17, s * Math.cos(a) * L * t], [0.13, 0.13], M.timber);
    for (let i = 0; i < n; i++) {
      if (jit(i, 3 + s) < 0.05) continue;
      const len = L - 0.2 * jit(i, 5 + s), m = len / 2 - 0.02, up = 0.29 + 0.022 * (i % 2);
      k.add(g, plankGeometry([0.47, 0.045, len], { seed: i * 13 + s * 5 + 40, warp: 0.8, seg: 2 }), i % 3 ? M.timberDark : M.timber, [-W / 2 - 0.5 + 0.23 + i * 0.46, eave + rise - Math.sin(a) * m + Math.cos(a) * up, s * (Math.cos(a) * m + Math.sin(a) * up)], [s * a, 0, (jit(i, 9 + s) - 0.5) * 0.02]);
    }
    yield;
  }
  for (let x = -W / 2 - 0.5; x < W / 2 + 0.3; x += 2.3) for (const s of [-1, 1]) k.add(g, plankGeometry([Math.min(2.34, W / 2 + 0.5 - x), 0.035, 0.3], { seed: Math.round(x * 7) + s, warp: 0.4, seg: 1 }), M.timberDark, [x + Math.min(2.3, W / 2 + 0.5 - x) / 2, eave + rise + 0.31, s * 0.13], [s * a, 0, 0]);
  // The vats: staved boxes clamped by timbers and iron rods, each on a crib that steps down.
  for (const [i, { x, top }] of VATS.entries()) {
    const base = top - VAT.h, hx = VAT.w / 2, hz = VAT.d / 2;
    for (let y = 0.12, c = 0; y < base - 0.14; y += 0.27, c++) {
      if (c % 2) for (const z of [-hz + 0.35, 0, hz - 0.35]) k.trunk(g, [x - hx + 0.05, y, z], [x + hx - 0.05, y, z], 0.145, 0.135, M.barkDarkV, 330 + c + i * 9, 8, 2);
      else for (const e of [-1, 1]) k.trunk(g, [x + e * (hx - 0.32), y, -hz + 0.05], [x + e * (hx - 0.32), y, hz - 0.05], 0.145, 0.135, M.barkV, 350 + c + i * 9, 8, 2);
    }
    for (let q = 0; q < 4; q++) k.board(g, [VAT.w, 0.07, VAT.d / 4 - 0.01], M.timberDark, [x, base - 0.02, -hz + (VAT.d / 4) * (q + 0.5)]);
    for (let q = 0; q < 3; q++) { const y = base + 0.2 + q * 0.37, tall = 0.36; for (const s of [-1, 1]) { k.board(g, [VAT.w, tall, 0.07], (q + i) % 2 ? M.timber : M.timberDark, [x, y, s * (hz - 0.02)]); if (q < 2 || s < 0 || i === 2) k.board(g, [0.07, tall, VAT.d - 0.1], (q + i) % 2 ? M.timberDark : M.timber, [x + s * (hx - 0.02), y, 0]); else for (const e of [-1, 1]) k.board(g, [0.07, tall, VAT.d / 2 - 0.66], M.timber, [x + hx - 0.02, y, e * (VAT.d / 4 + 0.28)]); } }
    for (const e of [-1, 0, 1]) for (const s of [-1, 1]) k.beam(g, [x + e * (hx - 0.35), base - 0.12, s * (hz + 0.09)], [x + e * (hx - 0.35), top + 0.1, s * (hz + 0.09)], [0.13, 0.13], M.timberDark);
    for (const e of [-1, 0, 1]) { k.bar(g, [x + e * (hx - 0.35), top + 0.02, -hz - 0.2], [x + e * (hx - 0.35), top + 0.02, hz + 0.2], 0.016, M.rusted, { seg: 6 }); for (const s of [-1, 1]) k.box(g, [0.09, 0.09, 0.03], M.rusted, [x + e * (hx - 0.35), top + 0.02, s * (hz + 0.18)], null, false); }
    yield;
  }
  for (const s of [-1, 1]) for (let x = -W / 2 + 0.8; x < W / 2 - 0.4; x += 0.9) solids.push({ x: HOUSE.u + x, z: HOUSE.v + s * (VAT.d / 2 - 0.35), radius: 0.6 });
  // At the last lip: a spout with its paddle, and the casks it fills.
  const last = VATS[2], sx = last.x + VAT.w / 2;
  k.board(g, [0.62, 0.05, 0.3], M.timberDark, [sx + 0.24, last.top - 0.42, 0.9], [0, 0, -0.16]); for (const s of [-1, 1]) k.board(g, [0.62, 0.16, 0.04], M.timber, [sx + 0.24, last.top - 0.35, 0.9 + s * 0.15], [0, 0, -0.16]);
  k.board(g, [0.05, 0.6, 0.26], M.timber, [sx + 0.09, last.top - 0.05, 0.9]);
  k.cask(g, [sx + 0.52, gy(sx + 0.52, 0.9) + 0.52, 0.9], { r: 0.36, h: 0.98 }); solids.push({ x: HOUSE.u + sx + 0.52, z: HOUSE.v + 0.9, radius: 0.5 });
  // Skimming rakes and a ladder against the first vat; lanterns under the ties.
  for (const [x, z, lean] of [[-1.7, D / 2 - 0.62, 0.12], [-1.45, D / 2 - 0.62, 0.16], [2.6, D / 2 - 0.62, 0.1]]) { const y0 = gy(x, z); k.bar(g, [x, y0, z], [x + lean, y0 + 3.0, z - 0.62], 0.02, M.timber, { seg: 7 }); k.board(g, [0.7, 0.1, 0.035], M.timberDark, [x + lean, y0 + 3.0, z - 0.62]); for (let i = -3; i <= 3; i++) k.bar(g, [x + lean + i * 0.095, y0 + 2.97, z - 0.62], [x + lean + i * 0.095, y0 + 3.18, z - 0.6], 0.008, M.rusted, { seg: 4 }); }
  k.ladder(g, [-4.1, gy(-4.1, VAT.d / 2 + 0.42), VAT.d / 2 + 0.36], VATS[0].top + 0.7, 0, M.timber);
  for (const x of [xs[1], xs[2]]) k.lantern(g, [x + 0.3, eave - 0.85, D / 2 - 0.75], 0.62);
  yield;
  return g;
}

/** A sluice gate lying or hanging: planks on edge, bound with two straps, an eye at each. In its own x-y plane, foot at 0. */
function gateLeaf(k, g, w, h, seed = 1) {
  const { M } = k, n = Math.round(h / 0.42);
  for (let i = 0; i < n; i++) k.board(g, [w, h / n - 0.012, 0.13], (i + seed) % 3 ? M.timberDark : M.timber, [0, (h / n) * (i + 0.5), 0]);
  for (const s of [-1, 1]) { k.box(g, [0.16, h + 0.16, 0.025], M.rusted, [s * w * 0.31, h / 2 + 0.05, 0.08]); k.rivets(g, Array.from({ length: n }, (_, i) => [s * w * 0.31, (h / n) * (i + 0.5), 0.092]), () => [0, 0, 1], 0.026, M.rusted); k.add(g, new THREE.TorusGeometry(0.075, 0.018, 7, 14), M.rusted, [s * w * 0.31, h + 0.19, 0.07], null, false); }
}

/** The gate yard: where a sluice gate is hung up, turned and mended. */
function* buildGateYard(k, solids) {
  const { M } = k, g = piece('gate-yard', YARD.u, YARD.v, land(YARD.u, YARD.v), -0.5), c = Math.cos(-0.5), s = Math.sin(-0.5);
  const out = (x, z) => [YARD.u + x * c + z * s, YARD.v - x * s + z * c], gy = (x, z) => land(...out(x, z)) - land(YARD.u, YARD.v), stop = (x, z, radius) => { const [u, v] = out(x, z); solids.push({ x: u, z: v, radius }); };
  // Sheer legs: three trunks lashed at the head, a block under them, and a gate on the hook.
  const head = [0, 7.1, -0.2], feet = [[-2.7, 1.9], [2.7, 1.9], [0, -3.6]];
  feet.forEach(([x, z], i) => { k.trunk(g, [x, gy(x, z) - 0.4, z], [head[0] + (i - 1) * 0.16, head[1] + 0.55, head[2] + (i === 2 ? 0.16 : -0.05)], 0.2, 0.13, i % 2 ? M.barkV : M.barkDarkV, 380 + i, 11, 8); stop(x, z, 0.42); });
  for (let i = 0; i < 4; i++) k.add(g, new THREE.TorusGeometry(0.29 + 0.01 * (i % 2), 0.028, 6, 18), M.sack || M.rusted, [0, head[1] + 0.02 + i * 0.055, -0.2], [Math.PI / 2 + 0.05 * (i - 1.5), 0, 0], false);
  yield;
  k.disc(g, [0.17, 0.17, 0.16, 16], M.darkSteel, [0, 6.35, -0.2], [0, 0, Math.PI / 2]); k.bar(g, [0, 6.45, -0.2], [0, 7.0, -0.2], 0.02, M.rusted, { seg: 6 });
  const hang = new THREE.Group(); hang.position.set(0, 1.55, -0.2); hang.rotation.y = 0.16; g.add(hang); gateLeaf(k, hang, 3.1, 2.5, 2);
  for (const e of [-1, 1]) k.bar(g, [e * 0.95, 4.25, -0.2 - e * 0.15], [0, 6.2, -0.2], 0.018, M.darkSteel, { seg: 6 });
  k.bar(g, [0.12, 6.35, -0.2], [2.35, 1.35, 1.6], 0.016, M.darkSteel, { seg: 5 });
  // The hand winch the rope comes down to, on the leg.
  k.disc(g, [0.13, 0.13, 0.42, 14], M.timberDark, [2.42, 1.2, 1.62], [0, 0, Math.PI / 2]); for (const e of [-1, 1]) k.disc(g, [0.22, 0.22, 0.03, 18], M.rusted, [2.42 + e * 0.22, 1.2, 1.62], [0, 0, Math.PI / 2]); k.bar(g, [2.66, 1.2, 1.62], [2.7, 1.52, 1.62], 0.014, M.steel, { seg: 6 });
  yield;
  // Gates stacked flat on bearers.
  const fx = -4.9, fz = -1.5, fy = Math.max(gy(fx - 1.4, fz), gy(fx + 1.4, fz));
  for (const e of [-1, 1]) k.beam(g, [fx + e * 0.9, fy + 0.06, fz - 1.4], [fx + e * 0.9, fy + 0.06, fz + 1.4], [0.18, 0.18]);
  for (let i = 0; i < 3; i++) { const b = new THREE.Group(); b.position.set(fx + (jit(i, 3) - 0.5) * 0.24, fy + 0.24 + i * 0.2, fz + 1.2); b.rotation.set(-Math.PI / 2, 0, (jit(i, 5) - 0.5) * 0.1); g.add(b); gateLeaf(k, b, 2.7, 2.3, i); }
  for (const e of [-1, 1]) stop(fx + e * 0.75, fz - 0.6, 0.85), stop(fx + e * 0.75, fz + 0.55, 0.85);
  yield;
  // Sawn planks stacked with laths between, so that they dry.
  const px = 4.6, pz = -0.6, py = Math.max(gy(px, pz - 1.6), gy(px, pz + 1.6));
  for (const z of [-1.5, 0, 1.5]) k.beam(g, [px - 0.95, py + 0.07, pz + z], [px + 0.95, py + 0.07, pz + z], [0.16, 0.16]);
  for (let j = 0; j < 5; j++) { const y = py + 0.18 + j * 0.115; for (let i = 0; i < 5; i++) if (j < 4 || i < 3) k.add(g, plankGeometry([0.32, 0.07, 3.7 + (jit(i + j * 9, 2) - 0.5) * 0.3], { seed: i + j * 11, warp: 0.7, seg: 2 }), (i + j) % 3 ? M.timber : M.timberDark, [px - 0.7 + i * 0.35, y, pz + (jit(i + j * 7, 4) - 0.5) * 0.16]); if (j < 4) for (const z of [-1.5, 0, 1.5]) k.board(g, [1.8, 0.035, 0.05], M.timber, [px, y + 0.055, pz + z], null, false); }
  for (const z of [-1.3, 0, 1.3]) stop(px, pz + z, 1.05);
  // Trestle horses with a plank across, a broad axe left in a block, a coil of rope.
  for (const z of [3.1, 4.7]) { const y0 = gy(0.4, z); k.beam(g, [-0.35, y0 + 0.78, z], [1.15, y0 + 0.78, z], [0.12, 0.14], M.timber); for (const x of [-0.2, 1.0]) for (const e of [-1, 1]) k.beam(g, [x, y0 + 0.74, z + e * 0.04], [x + (x < 0.4 ? -0.1 : 0.1), y0 - 0.03, z + e * 0.3], [0.07, 0.07], M.timber); stop(0.4, z, 0.7); }
  k.add(g, plankGeometry([0.42, 0.075, 2.7], { seed: 77, warp: 0.4, seg: 2 }), M.timber, [0.4, gy(0.4, 3.9) + 0.89, 3.9], [Math.atan2(gy(0.4, 3.1) - gy(0.4, 4.7), 1.6), 0.04, 0]); stop(0.4, 3.9, 0.5);
  const bx = -2.6, bz = 4.1, by = gy(bx, bz); k.trunk(g, [bx, by - 0.12, bz], [bx, by + 0.52, bz], 0.3, 0.28, M.barkV, 391, 14, 3); k.disc(g, [0.27, 0.27, 0.03, 18], M.timber, [bx, by + 0.525, bz]); stop(bx, bz, 0.42);
  k.board(g, [0.026, 0.2, 0.24], M.steel, [bx + 0.03, by + 0.58, bz], [0, 0, 0.35]); k.bar(g, [bx, by + 0.66, bz + 0.02], [bx - 0.3, by + 0.78, bz + 0.72], 0.018, M.timber, { seg: 7 });
  k.coil(g, [-1.2, gy(-1.2, 3.0), 3.0], 0.3);
  yield;
  return g;
}

/** The drying racks: slats on posts, cakes of pitch on the slats, a small roof over each. */
function* buildRacks(k, solids) {
  const { M } = k, nodes = [];
  for (let n = 0; n < 4; n++) {
    const u = RACKS.u + (n % 2 ? 2.6 : -2.4), v = RACKS.v - 5.6 + n * 3.7, yaw = 0.12 * (jit(n, 3) - 0.5) + 0.06, y = land(u, v), g = piece(`drying-rack-${n}`, u, v, y, yaw);
    const c = Math.cos(yaw), s = Math.sin(yaw), gy = (x, z) => land(u + x * c + z * s, v - x * s + z * c) - y, W = 4.0, D = 1.25;
    for (const x of [-W / 2, 0, W / 2]) {
      for (const z of [-D / 2, D / 2]) { k.beam(g, [x, gy(x, z) - 0.3, z], [x, z < 0 ? 2.5 : 2.15, z], [0.12, 0.12]); }
      k.beam(g, [x, 2.56, -D / 2 - 0.3], [x, 2.08, D / 2 + 0.4], [0.09, 0.12], M.timber);
      for (const h of [0.55, 1.05, 1.55]) k.beam(g, [x, h, -D / 2 - 0.1], [x, h, D / 2 + 0.1], [0.07, 0.09], M.timber);
    }
    for (const x of [-1.5, -0.5, 0.5, 1.5]) solids.push({ x: u + x * c, z: v - x * s, radius: 0.78 });
    // The roof: overlapping boards along the rack.
    for (let i = 0; i < 5; i++) { const t = (i + 0.5) / 5; k.add(g, plankGeometry([W + 0.7, 0.035, 0.44], { seed: n * 9 + i, warp: 0.8, seg: 3 }), i % 2 ? M.timber : M.timberDark, [0, lerp(2.68, 2.17, t) + 0.02 * (i % 2 ? 0 : 1), lerp(-D / 2 - 0.3, D / 2 + 0.4, t)], [0.275, 0, 0]); }
    for (const [j, h] of [0.55, 1.05, 1.55].entries()) {
      for (let i = 0; i < 5; i++) k.add(g, plankGeometry([W + 0.1, 0.03, 0.1], { seed: n * 31 + j * 7 + i, warp: 0.5, seg: 2 }), M.timber, [0, h + 0.06, -D / 2 + 0.08 + i * ((D - 0.16) / 4)], null, false);
      // Cakes as they were cut: no two of a size, some slumped, a few taken.
      for (let i = 0; i < 9; i++) for (const z of [-0.3, 0.3]) { const q = jit(i + j * 11 + n * 37 + (z > 0 ? 5 : 0), 2.3); if (q < 0.2) continue; const r = 0.17 + q * 0.035; k.lump(g, [-W / 2 + 0.28 + i * 0.43 + (q - 0.5) * 0.05, h + 0.072, z + (q - 0.6) * 0.1], r * 0.98, 0.1 + q * 0.035, i + j * 11 + n * 37 + (z > 0 ? 5 : 0), { rag: 0.05, n: 9, tone: 0.13 + q * 0.06 }); }
    }
    nodes.push(g);
    yield;
  }
  return nodes;
}

/** The booms: logs end to end across a stream, joined by chain, sagging a little downstream, made fast to a post on each bank. */
function* buildBooms(k, solids) {
  const { M } = k, nodes = [];
  for (const [id, s] of BOOMS) {
    const st = STREAMS.find(q => q.id === id), i = st.line.findIndex(p => p.s >= s), a = st.line[i], b = st.line[i + 1], L = Math.hypot(b.u - a.u, b.v - a.v), dir = [(b.u - a.u) / L, (b.v - a.v) / L], y = levelAt(st, s);
    const g = piece(`boom-${id}`, a.u, a.v, y, Math.atan2(dir[0], dir[1])), W = st.half - 0.15, sag = x => 1.1 * (1 - (x / W) ** 2);
    const cuts = [-1, -0.36, 0.3, 1].map(t => t * W);
    for (let q = 0; q < 3; q++) { const [x0, x1] = [cuts[q] + 0.12, cuts[q + 1] - 0.12]; k.trunk(g, [x0, 0.03, sag(x0)], [x1, 0.03, sag(x1)], 0.17, 0.15, q % 2 ? M.barkV : M.barkDarkV, 400 + q + st.id.charCodeAt(0), 10, 5); if (q) for (let c = 0; c < 3; c++) k.add(g, new THREE.TorusGeometry(0.05, 0.013, 6, 12), M.rusted, [cuts[q] + (c - 1) * 0.075, 0.15, sag(cuts[q])], [c % 2 ? Math.PI / 2 : 0, 0, 0], false); }
    // The posts stand on the banks, clear of the walk; the chain runs down to the first log.
    for (const e of [-1, 1]) {
      const x = e * (st.half + 1.75), wu = a.u + x * dir[1], wv = a.v - x * dir[0], yy = land(wu, wv) - y;
      k.trunk(g, [x, yy - 0.5, 0], [x, yy + 0.95, 0], 0.15, 0.14, M.barkDarkV, 420 + e, 10, 3); solids.push({ x: wu, z: wv, radius: 0.3 });
      k.bar(g, [x - e * 0.14, yy + 0.5, 0], [e * (W - 0.1), 0.14, 0.08], 0.018, M.rusted, { seg: 6 });
    }
    // The crust that has gathered above it, in plates.
    for (let c = 0; c < 9; c++) { const x = (jit(c, 3.1) - 0.5) * 1.7 * W, z = sag(x) - 0.42 - jit(c, 5.7) * 1.7, r = 0.22 + jit(c, 2.2) * 0.34; k.lump(g, [x, 0.008, z], r, 0.035, c + st.half * 7, { rag: 0.24, n: 10, tone: 0.2 }); }
    nodes.push(g);
    yield;
  }
  return nodes;
}

/** All of it: yields { node } as `buildChannels` does. Returns { solids, spin }. */
export function* buildChannelsWorks(shop) {
  const k = kitOf(shop), solids = [];
  const wheel = yield* buildScoopWheel(k, solids); yield { node: wheel.node };
  yield { node: yield* buildFlume(k, solids) };
  yield { node: yield* buildSettlingHouse(k, solids) };
  yield { node: yield* buildGateYard(k, solids) };
  yield { nodes: yield* buildRacks(k, solids) };
  yield { nodes: yield* buildBooms(k, solids) };
  return { solids, spin: wheel.spin };
}
