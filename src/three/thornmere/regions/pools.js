/**
 * thornmere/regions/pools.js — The Still Pools, built. Tar so flat that it holds a second picture of the shore, and the works of the people
 * who cast panes on it. The plan (pools, rooms, boardwalks, trees) is `pools-plan.js`; this file is what stands on it.
 *
 *   1 split trunk     one trunk split down its length, its halves stood apart as two walls, each the other's mirror image
 *   2 cruck store     a steep hall on five pairs of crucks, each pair the two halves of one bent trunk; panes stored on edge down both sides
 *   3 swing house     eight battered sides, lapped boards; its cap turns on a ring and swings a crane out over the shore
 *   4 hull house      an old tar barge, clinker built, turned over on a boarded wall: the keel is the ridge, the ribs show inside
 *   5 bottle kiln     brick, banded with iron, drawn in to a chimney: where the panes are cooled as slowly as the maker likes
 *   6 pile house      on piles in the west pool, open to the tar all round, its floor the only thing between it and its own picture
 *
 * `buildPools` is a generator: it yields after every few parts, so the world can lay the region while the player drives up to it. The trees
 * belong to the forest (`country.js` stands them from the plan); here there is only what stops a body at their feet.
 */

import * as THREE from 'three';
import { ROOM, TAR_LEVEL, hostToWorld } from '../site-plan.js';
import { landHeight, groundHeight, trackAt, regionOf, REGION_HOSTS, TRACK_CLEAR } from '../map-plan.js';
import { STATIONS, BRIDGES, HOUSE, TREES, onBridge, poolAway, rimAt } from './pools-plan.js';
import { kitFor, start, finish, ring, jag } from '../stations.js';
import { shapes, buildLampPost } from '../plant.js';
import { barrel } from '../trackside.js';
import { plankGeometry } from '../grain.js';
import { stumpWall } from '../trunk.js';
import { rng } from '../../ember/kit.js';
import { mergeStatic } from '../../materials/pbr-kit.js';
import { mesh, log, wall, fanRoof, segD, bentBoard, bentBeam, mirrored, ropeGeometry } from './parts.js';

const { cyl, box, tree, limb } = shapes;
const R0 = regionOf('s4-stereo');
const CZ = ROOM.cz;
const land = (u, v) => landHeight(R0.x + u, R0.z + v);
const feet = (u, v) => groundHeight(R0.x + u, R0.z + v);
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

/** A sawn board, worn and a little bent, as each real one is. */
const board = (k, g, size, mat, at, seed, rot = null, warp = 0.6) => k.add(g, plankGeometry(size, { seed, warp, seg: warp > 0.4 ? 2 : 1 }), mat, at, rot);
/** Upright boards from (x0, z0) to (x1, z1), from `foot` up to `top(t)`; `skip(t, x, z)` leaves one out. */
function* boards(k, g, [x0, z0], [x1, z1], top, { foot = () => -0.35, wide = 0.42, skip = null, seed = 1 } = {}) {
  const { M } = g.userData, L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / wide)), yaw = Math.atan2(-(z1 - z0), x1 - x0);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t); if (skip?.(t, x, z)) continue;
    const y0 = foot(t, x, z), y1 = top(t, x, z) - jag(i + seed * 7, 3) * 0.08; if (y1 - y0 < 0.2) continue;
    const m = board(k, g, [L / n - 0.015 - jag(i, 6) * 0.03, y1 - y0, 0.07], jag(i + seed, 2) < 0.5 ? M.timber : M.timberDark, [x, (y0 + y1) / 2, z], seed * 31 + i, null, 0.35);
    m.rotation.set(0, yaw, (jag(i + seed, 9) - 0.5) * 0.012);
    if (i % 16 === 15) yield;
  }
}

/* ------------------------------------------------------------------ the panes */

/** A rack of panes on edge, `n` of them along x, leaning back against a rail. Origin on the ground at its middle. */
function paneRack(k, g, M, [x, y, z], yaw, n = 9, seed = 1) {
  const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = yaw; g.add(q);
  const W = n * 0.2 + 0.3;
  for (const s of [-1, 1]) {
    k.box(q, [0.12, 0.14, 1.5], M.timberDark, [s * W / 2, 0.16, 0]);
    k.box(q, [0.1, 1.5, 0.1], M.timberDark, [s * W / 2, 0.85, -0.62]);
    k.strut(q, [s * W / 2, 0.2, 0.55], [s * W / 2, 1.4, -0.6], 0.035, M.timber, 8);
  }
  for (const [yy, zz] of [[0.26, 0.5], [0.26, -0.4], [1.42, -0.62]]) k.box(q, [W, 0.09, 0.1], M.timber, [0, yy, zz]);
  for (let i = 0; i < n; i++) {
    if (jag(i + seed, 5) < 0.12) continue;
    const m = k.box(q, [0.035, 1.25 - jag(i + seed, 3) * 0.2, 1.05], M.pane, [(i - (n - 1) / 2) * 0.2, 0.92 - jag(i + seed, 3) * 0.1, -0.06]);
    m.rotation.set(0, (jag(i + seed) - 0.5) * 0.03, 0.05 + (jag(i + seed, 2) - 0.5) * 0.05);
  }
  return q;
}

/** A pane in its frame, hung or stood: `w` by `h`, in the plane of its own x and y, origin at its middle. */
function paneFrame(k, g, M, w, h) {
  const q = new THREE.Group(); g.add(q);
  for (const s of [-1, 1]) { k.box(q, [0.12, h + 0.24, 0.12], M.timberDark, [s * (w / 2 + 0.05), 0, 0]); k.box(q, [w, 0.12, 0.12], M.timberDark, [0, s * (h / 2 + 0.05), 0]); }
  k.box(q, [w - 0.02, h - 0.02, 0.03], M.pane, [0, 0, 0]);
  return q;
}

/* ------------------------------------------------------------------ the rooms */

const begin = (w, site) => { const h = start(w, site.id, site.structure); h.g.userData.M = h.M; return h; };

/** The barge's shape: how wide and how high it stands `t` of the way from its bow, and its section by the length along it. */
const HULL = (() => {
  const L = 18.2, B = 8.5, H = 4.7;
  const fine = Array.from({ length: 401 }, (_, i) => { const a = i / 400 * Math.PI / 2; return [Math.cos(a) ** 0.58, Math.sin(a) ** 0.72]; });
  let run = 0; const at = fine.map((p, i) => (run += i ? Math.hypot((p[0] - fine[i - 1][0]) * B, (p[1] - fine[i - 1][1]) * H) : 0));
  const section = s => { const d = s * run; let i = at.findIndex(q => q >= d); if (i < 1) i = 1; const f = (d - at[i - 1]) / (at[i] - at[i - 1] || 1); return [lerp(fine[i - 1][0], fine[i][0], f), lerp(fine[i - 1][1], fine[i][1], f)]; };
  const beam = t => B * (t < 0.46 ? 0.035 + 0.965 * (1 - (1 - t / 0.46) ** 2.3) : 1 - 0.07 * ((t - 0.46) / 0.54) ** 2);
  const sheer = t => 3.15 - 0.8 * Math.max(0, 1 - t / 0.42) ** 2, high = t => H * (0.86 + 0.14 * smooth(0, 0.35, t)) + (3.15 - sheer(t));
  const z = t => CZ - 9.6 + t * L;
  /** The skin at `t` along and `s` up from the gunwale (0) to the keel (1), `out` metres outside it, on the +x side. */
  const at3 = (t, s, out = 0) => { const [x, y] = section(s), [x1, y1] = section(Math.min(1, s + 0.01)), [x0, y0] = section(Math.max(0, s - 0.01)); const tx = (x1 - x0) * beam(t), ty = (y1 - y0) * high(t), q = Math.hypot(tx, ty) || 1; return [Math.max(0, x * beam(t) + ty / q * out), sheer(t) + y * high(t) - tx / q * out, z(t)]; };
  /** How high the skin is over (x) at `t`. */
  const over = (t, x) => { const f = Math.min(1, Math.abs(x) / beam(t)); let i = fine.findIndex(p => p[0] <= f); if (i < 0) i = 400; return sheer(t) + fine[i][1] * high(t); };
  return { L, beam, sheer, z, at3, over };
})();

const ROOMS = {
  *'split-trunk'(w, site) {
    const h = begin(w, site); const { k, M, g } = h;
    const R = ROOM.r + 0.75, apart = 0.38, a0 = 0.262, a1 = Math.PI - 0.1, n = 8;
    // Highest at the sides, where the bark ran on up; torn down low where the trunk parted.
    const top = a => { const s = Math.abs(Math.sin(a)); return 6.1 + 6.4 * s ** 3 + 1.1 * Math.sin(a * 5 + 1) * s + 0.55 * Math.sin(a * 19) * s; };
    for (let i = 0; i < n; i++) {
      const geo = stumpWall({ r: R, thick: 1.05, a0: lerp(a0, a1, i / n), a1: lerp(a0, a1, (i + 1) / n), top, seed: 0x81, fine: 0.15, capStart: i === 0, capEnd: i === n - 1, flare: a => 0.1 + 0.62 * smooth(a0 + 0.3, a0 + 0.9, a) });
      // The other half is the same wood, seen in a mirror.
      k.add(g, mirrored(geo), M.barkV, [-apart, 0, CZ]).name = 'stump-wall'; k.add(g, geo, M.barkV, [apart, 0, CZ]).name = 'stump-wall';
      yield;
    }
    h.colliders.push(...ring(28, R + 0.1, 2, () => {}));
    // Across the front, over the door: two rails and a yoke. At the back the gap is glazed.
    for (const [y, r] of [[4.75, 0.3], [5.5, 0.24]]) log(k, g, [-2.9, y, CZ + R - 0.1], [2.9, y, CZ + R - 0.1], r, M.barkDarkV, 0x601 + y, 12, 6);
    for (const s of [-1, 1]) k.box(g, [0.34, 4.7, 0.5], M.timberDark, [s * 2.18, 2.2, CZ + R - 0.25]);
    for (let i = 0; i < 3; i++) paneFrame(k, g, M, 1.5, 1.55).position.set(0, 1.0 + i * 1.86, CZ - R + 0.62);
    h.colliders.push({ lx: 0, lz: CZ - R + 0.4, r: 0.9 });
    yield;
    // The roof lies between the halves: a ridge log and split boards down to a rail along each wall.
    log(k, g, [0, 7.55, CZ - R + 0.5], [0, 7.55, CZ + R - 0.2], 0.32, M.barkDarkV, 0x610, 12, 6);
    for (let i = 0; i < 19; i++) {
      const z = CZ - 7.7 + i * 0.855, half = Math.sqrt(Math.max(4, (R - 0.42) ** 2 - (z - CZ) ** 2)) + apart * 0.6, drop = half * 0.235;
      for (const s of [-1, 1]) { const m = board(k, g, [Math.hypot(half, drop), 0.16, 0.9], (i + (s > 0)) % 3 ? M.timberDark : M.timber, [s * half / 2, 7.9 - drop / 2 + (i % 2) * 0.05, z], 700 + i, null, 0.3); m.rotation.z = -s * Math.atan2(drop, half); }
      if (i % 6 === 5) yield;
    }
    // On each side the same bench with the same tools, left for right.
    for (const s of [-1, 1]) {
      const x = s * 6.15, z = CZ - 0.6;
      for (const q of [-1.3, 1.3]) k.box(g, [0.7, 0.84, 0.12], M.timberDark, [x, 0.42, z + q]);
      k.box(g, [0.95, 0.09, 3.3], M.timber, [x, 0.88, z]);
      const f = paneFrame(k, g, M, 1.1, 0.7); f.position.set(x, 1.02, z + 0.5); f.rotation.x = -Math.PI / 2;
      for (let i = 0; i < 3; i++) k.cyl(g, [0.07, 0.09, 0.24 + i * 0.07, 14], [M.brass, M.copper, M.steel][i], [x + s * 0.2, 1.04 + i * 0.035, z - 0.5 - i * 0.3]);
      h.colliders.push({ lx: x, lz: z, hw: 0.55, hd: 1.7 });
      const spare = paneFrame(k, g, M, 1.2, 1.5); spare.position.set(s * 5.2, 0.98, CZ - 5.1); spare.rotation.set(-0.12, s * -0.72, 0, 'YXZ');
      h.colliders.push({ lx: s * 5.2, lz: CZ - 5.1, r: 0.7 });
    }
    // Bark drinks the light: these burn higher than the other rooms' do.
    k.lamp(g, -2.8, 4.7, 1.6, { intensity: 16 }); k.lamp(g, 2.8, 4.7, 1.6, { intensity: 16 }); k.lamp(g, 0, 4.9, 6.2, { intensity: 10, distance: 13 });
    yield;
    return finish(h);
  },

  *'cruck-store'(w, site) {
    const h = begin(w, site); const { k, M, g } = h;
    const LZ = 7.9, X = 8.7;
    // One half of a roof's outline from the foot to the ridge, bent as the trunk grew.
    const line = [[X, -0.3], [X - 0.12, 0.9], [X - 0.5, 2.2], [X - 1.25, 3.55], [X - 2.6, 5.1], [X - 4.4, 6.75], [X - 6.6, 8.35], [0.0, 9.75]];
    const over = x => { x = Math.abs(x); for (let i = 1; i < line.length; i++) if (x >= line[i][0]) return lerp(line[i][1], line[i - 1][1], (x - line[i][0]) / (line[i - 1][0] - line[i][0])); return 9.75; };
    const curve = new THREE.CatmullRomCurve3(line.map(([x, y]) => new THREE.Vector3(x, y, 0))).getPoints(18).map(p => [p.x, p.y, 0]);
    for (let i = 0; i < 5; i++) {
      const z = CZ - LZ + 0.35 + i * ((2 * LZ - 0.7) / 4), geo = bentBeam(curve.map(([x, y]) => [x - 0.24, y - 0.24, 0]), 0.36, 0.52, [0, 0, 1], 11 + i);
      k.add(g, mirrored(geo), M.timberDark, [0, 0, z]); k.add(g, geo, M.timberDark, [0, 0, z]);
      // A collar, and a yoke under the ridge.
      k.box(g, [9.6, 0.34, 0.24], M.timberDark, [0, 5.35, z]); k.box(g, [3.6, 0.28, 0.24], M.timber, [0, 7.75, z]);
      for (const s of [-1, 1]) k.strut(g, [s * 6.35, 3.9, z], [s * 4.2, 5.25, z], 0.11, M.timber, 10);
      yield;
    }
    k.box(g, [0.3, 0.36, 2 * LZ + 1.2], M.timberDark, [0, 9.62, CZ]);
    // Roof: boards the way of the slope, in three courses, each lapped over the one below.
    const courses = [[0, 3, 0.1], [3, 5, 0.17], [5, 7, 0.24]];
    for (const [a, b, up] of courses) {
      const [xa, ya] = line[a], [xb, yb] = line[b], mid = curve.filter(([x]) => x <= xa + 0.01 && x >= xb - 0.01);
      const pts = [[xa + 0.12, ya - 0.15], ...mid.slice(1, -1).filter((_, i) => i % 2 === 0).map(([x, y]) => [x, y]), [xb - (b < 7 ? 0.1 : 0), yb + (b < 7 ? 0.16 : 0)]];
      const n = 34, step = (2 * LZ + 1.3) / n;
      for (let i = 0; i < n; i++) {
        const z = CZ - LZ - 0.65 + (i + 0.5) * step, w2 = step / 2 - 0.008, lift = up + (i % 2) * 0.035, out = pts.map(([x, y]) => [x + lift * 0.6, y + lift]);
        const geo = bentBoard(out.map(([x, y]) => [x, y, z + w2]), out.map(([x, y]) => [x, y, z - w2]), 0.05, 40 + i + a * 50);
        const mat = jag(i + a, 4) < 0.35 ? M.timber : M.timberDark;
        k.add(g, mirrored(geo), mat, [0, 0, 0]); k.add(g, geo, mat, [0, 0, 0]);
        if (i % 7 === 6) yield;
      }
    }
    // Ridge boards, and the two gables: upright boards to the slope, the front one with the way in.
    for (const s of [-1, 1]) { const m = k.box(g, [0.62, 0.07, 2 * LZ + 1.5], M.timber, [s * 0.24, 9.98, CZ]); m.rotation.z = -s * 0.72; }
    for (const [z, door, seed] of [[CZ - LZ + 0.1, false, 3], [CZ + LZ - 0.1, true, 5]]) yield* boards(k, g, [-8.4, z], [8.4, z], (t, x) => over(x) - 0.22, { seed, foot: (t, x) => (door && Math.abs(x) < 1.95 ? 4.35 : -0.35) });
    for (const s of [-1, 1]) k.box(g, [0.3, 4.6, 0.3], M.timberDark, [s * 2.05, 2.1, CZ + LZ - 0.05]);
    k.box(g, [4.7, 0.34, 0.34], M.timberDark, [0, 4.42, CZ + LZ - 0.05]);
    yield;
    // The store: panes on edge down both sides, thirty to a side.
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { paneRack(k, g, M, [s * 6.55, 0, CZ - 4.3 + i * 3.3], s * -Math.PI / 2, 12, i + 9); yield; }
    for (const s of [-1, 1]) h.colliders.push({ lx: s * 6.6, lz: CZ - 1, hw: 0.75, hd: 4.7 });
    wall(h, [-8.4, CZ - LZ], [8.4, CZ - LZ]); for (const s of [-1, 1]) { wall(h, [s * 8.35, CZ - LZ], [s * 8.35, CZ + LZ]); wall(h, [s * 2.35, CZ + LZ], [s * 8.35, CZ + LZ]); }
    k.lamp(g, -2.8, 4.7, 1.6); k.lamp(g, 2.8, 4.7, 5.4, { intensity: 6, distance: 12 });
    return finish(h);
  },

  *'swing-house'(w, site) {
    const h = begin(w, site); const { k, M, g } = h;
    const N = 8, tan = Math.tan(Math.PI / N), at = y => lerp(9.0, 6.7, y / 8.2), door = [1.95, 4.4];
    // Battered sides: boards lapped from the bottom up, each course shorter and further in than the last.
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), lean = Math.atan2(9.0 - 6.7, 8.2);
      for (let c = 0; c < 19; c++) {
        const y = 0.02 + c * 0.44, r = at(y), half = r * tan - 0.03;
        const spans = i === 0 && y < door[1] ? [[-half, -door[0]], [door[0], half]] : [[-half, half]];
        for (const [x0, x1] of spans) {
          const mid = (x0 + x1) / 2, m = board(k, g, [x1 - x0, 0.5, 0.055], jag(i * 19 + c, 2) < (c < 3 ? 0.1 : 0.45) ? M.timber : M.timberDark, [sa * r + ca * mid, y + 0.2, CZ + ca * r - sa * mid], i * 23 + c, null, 0.25);
          m.rotation.order = 'YXZ'; m.rotation.set(0.09 - lean, a, 0);
        }
      }
      const b = a + Math.PI / N, c0 = at(0) / Math.cos(Math.PI / N) - 0.12, c1 = at(8.3) / Math.cos(Math.PI / N) - 0.12;
      const p0 = [Math.sin(b) * c0, -0.4, CZ + Math.cos(b) * c0], p1 = [Math.sin(b) * c1, 8.3, CZ + Math.cos(b) * c1];
      k.add(g, bentBeam([p0, p1], 0.34, 0.34, [Math.cos(b), 0, -Math.sin(b)], 60 + i), M.timberDark, [0, 0, 0]);
      yield;
    }
    for (const s of [-1, 1]) k.box(g, [0.34, 4.8, 0.4], M.timberDark, [s * (door[0] + 0.1), 2.2, CZ + at(2.2) + 0.02], [-0.27, 0, 0]);
    k.box(g, [4.8, 0.4, 0.44], M.timberDark, [0, 4.6, CZ + at(4.6) + 0.04]);
    const seg = 2 * 9 * tan;
    for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, P = o => [Math.sin(a) * 8.9 + Math.cos(a) * o, CZ + Math.cos(a) * 8.9 - Math.sin(a) * o]; if (i) wall(h, P(-seg / 2), P(seg / 2)); else { wall(h, P(-seg / 2), P(-2.4)); wall(h, P(2.4), P(seg / 2)); } }
    // The curb the cap runs on, and eight rollers.
    k.add(g, new THREE.TorusGeometry(6.55, 0.16, 8, 48), M.rusted, [0, 8.42, CZ], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; k.cyl(g, [0.2, 0.2, 0.3, 16], M.darkSteel, [Math.sin(a) * 6.2, 8.42, CZ + Math.cos(a) * 6.2], [Math.PI / 2, 0, -a]); }
    // Floor beams overhead, open between them, so the great wheel above can be seen going round.
    for (const x of [-3.6, 3.6]) k.box(g, [0.36, 0.4, 14.6], M.timberDark, [x, 5.5, CZ]);
    yield;
    // The winch at the side, its rope up through the beams; frames stood ready against the wall.
    for (const q of [-0.75, 0.75]) k.box(g, [1.1, 1.3, 0.16], M.timberDark, [-6.0, 0.65, CZ + 0.4 + q]);
    k.cyl(g, [0.34, 0.34, 1.3, 18], M.timber, [-6.0, 1.15, CZ + 0.4], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 7; i++) k.add(g, new THREE.TorusGeometry(0.37, 0.035, 5, 16), M.sack, [-6.0, 1.15, CZ - 0.02 + i * 0.075], null, false);
    k.add(g, new THREE.TorusGeometry(0.6, 0.045, 6, 22), M.rusted, [-6.0, 1.15, CZ + 1.38]);
    for (let i = 0; i < 3; i++) k.box(g, [1.2, 0.06, 0.06], M.rusted, [-6.0, 1.15, CZ + 1.38], [0, 0, i * Math.PI / 3], false);
    k.strut(g, [-5.68, 1.3, CZ + 0.4], [-4.4, 8.1, CZ + 0.4], 0.028, M.sack, 6);
    h.colliders.push({ lx: -6.0, lz: CZ + 0.45, hw: 0.6, hd: 1.05 });
    for (let i = 0; i < 3; i++) { const f = paneFrame(k, g, M, 1.15, 1.6); f.position.set(6.4 - i * 0.16, 1.02, CZ + 0.6 + i * 0.12); f.rotation.set(-0.16, -Math.PI / 2, 0, 'YXZ'); }
    h.colliders.push({ lx: 6.4, lz: CZ + 0.7, hw: 0.5, hd: 0.9 });
    k.lamp(g, -2.8, 4.7, 1.6); k.lamp(g, 2.8, 4.7, 5.4, { intensity: 6, distance: 12 });
    const cap = yield* buildCap(k, M); cap.position.set(0, 0, CZ); g.add(cap); h.spin = cap.userData.spin;
    yield;
    return { ...finish(h), spin: h.spin };
  },

  *'hull-house'(w, site) {
    const h = begin(w, site); const { k, M, g } = h;
    const ts = Array.from({ length: 25 }, (_, i) => (i / 24) ** 1.35), n = 21;
    // The skin: strakes from the gunwale to the keel, the foot of each standing out over the one below, as a clinker hull is built.
    for (let i = 0; i < n; i++) {
      const A = ts.map(t => HULL.at3(t, i / n, 0.055)), B = ts.map(t => HULL.at3(t, Math.min(1, (i + 1.12) / n), 0.005));
      const geo = bentBoard(A, B, 0.06, 90 + i), mat = jag(i, 3) < (i < 6 ? 0.55 : 0.3) ? M.timber : M.timberDark;
      k.add(g, mirrored(geo), mat, [0, 0, 0]); k.add(g, geo, mat, [0, 0, 0]);
      if (i % 3 === 2) yield;
    }
    k.add(g, bentBeam(ts.map(t => [0, HULL.over(t, 0) + 0.16, HULL.z(t)]), 0.36, 0.42, [1, 0, 0], 7), M.timberDark, [0, 0, 0]);
    k.box(g, [0.86, 8.0, 0.36], M.timberDark, [0, 3.4, HULL.z(0) - 0.1]);
    yield;
    // Ribs, a pair at a time, and the beams that hold the sides in.
    for (let i = 0; i < 7; i++) {
      const t = 0.17 + i * 0.128, geo = bentBeam(Array.from({ length: 13 }, (_, j) => HULL.at3(t, j / 12, -0.2)), 0.2, 0.24, [0, 0, 1], 120 + i);
      k.add(g, mirrored(geo), M.timberDark, [0, 0, 0]); k.add(g, geo, M.timberDark, [0, 0, 0]);
      if (i > 1) k.box(g, [2 * HULL.at3(t, 0.36, -0.2)[0], 0.26, 0.22], M.timber, [0, HULL.at3(t, 0.36)[1] - 0.05, HULL.z(t) + 0.2]);
      yield;
    }
    // The wall it rests on, following the gunwale round, and the stern boarded up over the door.
    const foot = [], cut = [1, 0.8, 0.6, 0.42, 0.28, 0.16, 0.07, 0.01];
    for (const t of cut) foot.push([HULL.beam(t) - 0.12, HULL.z(t), HULL.sheer(t)]);
    for (let i = 0; i + 1 < foot.length; i++) for (const s of [-1, 1]) {
      const [a, b] = [foot[i], foot[i + 1]];
      yield* boards(k, g, [s * a[0], a[1]], [s * b[0], b[1]], t => lerp(a[2], b[2], t) + 0.22, { seed: i * 2 + s + 4, foot: () => -0.75 });
      k.add(g, bentBeam([[s * (a[0] - 0.16), a[2] - 0.1, a[1]], [s * (b[0] - 0.16), b[2] - 0.1, b[1]]], 0.24, 0.3, [(b[1] - a[1]), 0, -s * (b[0] - a[0])], i + 20), M.timberDark, [0, 0, 0]);
      wall(h, [s * a[0], a[1]], [s * b[0], b[1]]);
    }
    const zf = HULL.z(1) - 0.12, wide = HULL.beam(1) - 0.2;
    yield* boards(k, g, [-wide, zf], [wide, zf], (t, x) => HULL.over(1, x) - 0.1, { seed: 13, foot: (t, x) => (Math.abs(x) < 1.95 ? 4.35 : -0.75) });
    for (const s of [-1, 1]) { k.box(g, [0.32, 4.9, 0.34], M.timberDark, [s * 2.08, 1.95, zf]); wall(h, [s * 2.4, zf], [s * wide, zf]); }
    k.box(g, [4.8, 0.36, 0.36], M.timberDark, [0, 4.42, zf]);
    // Two punts drawn up inside, one down each wall, their poles over them.
    for (const s of [-1, 1]) {
      const p = punt(k, g, M, 4.9, 3 + s); p.position.set(s * 6.05, 0.44, CZ + 0.6); p.rotation.y = s * 0.05;
      for (const z of [-1.3, 1.4]) k.box(g, [1.5, 0.3, 0.2], M.timberDark, [s * 6.05, 0.15, CZ + 0.6 + z]);
      h.colliders.push({ lx: s * 6.05, lz: CZ + 0.6, hw: 0.7, hd: 2.55 });
      for (const y of [2.35, 2.6]) k.strut(g, [s * 7.55, y, CZ - 1.9], [s * 7.5, y, CZ + 3.6], 0.032, M.timber, 8);
    }
    k.lamp(g, -2.8, 4.7, 1.6); k.lamp(g, 2.8, 4.7, 5.0, { intensity: 6, distance: 12 });
    yield;
    return finish(h);
  },

  *'bottle-kiln'(w, site) {
    const h = begin(w, site); const { k, M, g } = h;
    const outer = new THREE.CatmullRomCurve3([[9.35, -0.5], [9.3, 1.5], [9.15, 3.4], [8.75, 5.2], [7.8, 7.2], [6.2, 9.2], [4.4, 11.4], [3.2, 13.8], [2.7, 16.2], [2.62, 17.6], [2.85, 18.1]].map(([x, y]) => new THREE.Vector3(x, y, 0))).getPoints(34);
    const inner = [[8.45, -0.5], [8.42, 2.4], [8.3, 4.3], [7.7, 6.1], [6.6, 7.9], [5.0, 9.6], [3.5, 11.3], [2.5, 12.9]];
    const gap = 1.98 / 9.2, archY = a => (Math.abs(a) >= gap - 1e-6 ? -9 : 3.1 + 1.25 * Math.sqrt(Math.max(0, 1 - (a / gap) ** 2)));
    // The shell, in upright strips (each its own piece, so that its box is its own): the front one is cut through by the way in.
    const strip = (prof, out, a0, a1, n) => {
      const pos = [], nor = [], uv = [], idx = [], P = prof.map(p => (p.isVector3 ? [p.x, p.y] : p)), q = out ? 1 : -1; let run = 0;
      P.forEach(([r, y], j) => {
        if (j) run += Math.hypot(r - P[j - 1][0], y - P[j - 1][1]);
        const [r0, y0] = P[Math.max(0, j - 1)], [r1, y1] = P[Math.min(P.length - 1, j + 1)], L = Math.hypot(r1 - r0, y1 - y0) || 1;
        for (let i = 0; i <= n; i++) {
          const a = lerp(a0, a1, i / n), yy = Math.max(y, archY(a)), dent = out ? 0.035 * Math.sin(a * 9 + y * 1.7 + 1) + 0.025 * Math.sin(a * 23 + y * 4) : 0;
          pos.push(Math.sin(a) * (r + dent), yy, Math.cos(a) * (r + dent)); nor.push(Math.sin(a) * (y1 - y0) / L * q, -(r1 - r0) / L * q, Math.cos(a) * (y1 - y0) / L * q); uv.push(a * 9, run + yy - y);
        }
      });
      const W = n + 1;
      for (let j = 0; j + 1 < P.length; j++) for (let i = 0; i < n; i++) {
        const v = j * W + i, ys = [v, v + 1, v + W, v + W + 1].map(e => pos[e * 3 + 1]);
        if (Math.max(...ys) - Math.min(...ys) > 1e-4) idx.push(...(out ? [v, v + 1, v + W, v + 1, v + W + 1, v + W] : [v, v + W, v + 1, v + 1, v + W, v + W + 1]));
      }
      const geo = mesh(pos, uv, idx); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return geo;
    };
    for (let i = 0; i < 13; i++) {
      const wide = (2 * Math.PI - 2 * gap) / 12, a0 = i ? gap + (i - 1) * wide : -gap, a1 = i ? a0 + wide : gap;
      k.add(g, strip(outer, true, a0, a1, i ? 6 : 10), M.brickwork, [0, 0, CZ]); k.add(g, strip(inner, false, a0, a1, i ? 5 : 10), M.brickwork, [0, 0, CZ]);
      if (i % 4 === 3) yield;
    }
    h.colliders.push(...ring(26, 8.85, 2, () => {}, 0.2));
    // The door's lining: brick on edge, wedge by wedge, round the arch and down the jambs.
    for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI, m = k.box(g, [0.44, 0.36, 1.35], M.brickwork, [-Math.cos(a) * 2.02, 3.1 + Math.sin(a) * 1.4, CZ + 8.86]); m.rotation.z = Math.atan2(Math.sin(a) * 1.4, -Math.cos(a) * 2.02); }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) k.box(g, [0.44, 0.6, 1.3 + (i % 2) * 0.12], M.brickwork, [s * 2.08, -0.05 + i * 0.6, CZ + 8.86]);
    yield;
    // Iron bands round it, bolted at the back; the lowest stop either side of the door.
    const R = y => { let i = outer.findIndex(p => p.y >= y); return lerp(outer[i - 1].x, outer[i].x, (y - outer[i - 1].y) / (outer[i].y - outer[i - 1].y)); };
    for (const y of [1.0, 2.5, 5.2, 7.2, 9.2, 11.4, 14.2]) {
      const low = y < 4.6, arc = low ? Math.PI * 2 - 2 * (gap + 0.09) : Math.PI * 2, geo = new THREE.TorusGeometry(R(y) + 0.045, 0.055, 6, 64, arc);
      geo.scale(1, 1, 2.2); geo.rotateX(-Math.PI / 2); geo.rotateY(low ? -(Math.PI / 2 - (gap + 0.09)) : 0);
      k.add(g, geo, M.rusted, [0, y, CZ]);
    }
    // Over each fire mouth, inside, the flue that carries its heat up the wall.
    for (let i = 0; i < 4; i++) { const a = Math.PI * (0.42 + i * 0.387), P = d => [Math.sin(a) * d, CZ + Math.cos(a) * d]; for (const [w1, y, tall, d] of [[1.15, 1.35, 3.3, 8.12], [1.35, 3.1, 0.22, 8.08], [0.8, 3.55, 0.7, 8.16], [0.62, 0.55, 0.8, 8.09]]) { const [x, z] = P(d); k.box(g, [w1, tall, 0.62], tall === 0.22 ? M.rusted : tall === 0.8 ? M.char : M.brickwork, [x, y, z], [0, a, 0]); } }
    // Fire mouths round the foot, two of them lit, and the ash in front of them.
    for (let i = 0; i < 4; i++) {
      const a = Math.PI * (0.42 + i * 0.387), q = new THREE.Group(); q.position.set(Math.sin(a) * 9.75, 0, CZ + Math.cos(a) * 9.75); q.rotation.y = a; g.add(q);
      for (const s of [-1, 1]) k.box(q, [0.42, 1.5, 1.1], M.brickwork, [s * 0.62, 0.55, 0]); k.box(q, [1.7, 0.4, 1.1], M.brickwork, [0, 1.5, 0]); k.box(q, [0.86, 0.9, 0.2], i % 3 ? M.ember : M.pitch, [0, 0.4, -0.25], null, false);
      for (let b = 0; b < 4; b++) k.box(q, [0.05, 0.95, 0.05], M.rusted, [-0.3 + b * 0.2, 0.62, 0.3], null, false);
      h.colliders.push({ lx: Math.sin(a) * 9.9, lz: CZ + Math.cos(a) * 9.9, r: 0.95 });
    }
    yield;
    // Inside: the damper under the chimney; on the left the slow side, panes laid down under sand; on the right the quick side, a hearth.
    k.cyl(g, [2.75, 2.75, 0.12, 28], M.darkSteel, [0, 12.6, CZ]); k.strut(g, [0, 5.2, CZ - 1.5], [0, 12.5, CZ - 1.5], 0.03, M.darkSteel, 6);
    for (let i = 0; i < 4; i++) { k.box(g, [1.7, 0.1, 4.2], M.concrete, [-6.62, 0.35 + i * 0.52, CZ + 0.2]); if (i < 3) for (const z of [-1.9, 0, 1.9]) k.box(g, [1.3, 0.42, 0.22], M.brickwork, [-6.62, 0.61 + i * 0.52, CZ + 0.2 + z]); for (const z of [-1, 1]) k.box(g, [1.3, 0.035, 1.6], M.pane, [-6.62, 0.43 + i * 0.52, CZ + 0.2 + z]); }
    for (const z of [-1.7, 0, 1.7]) k.box(g, [1.3, 0.3, 0.3], M.brickwork, [-6.62, 0.13, CZ + 0.2 + z]);
    k.box(g, [1.8, 1.0, 3.4], M.brickwork, [6.62, 0.45, CZ + 0.2]); k.box(g, [1.35, 0.16, 2.8], M.ember, [6.62, 0.98, CZ + 0.2], null, false);
    for (const s of [-1, 1]) k.box(g, [1.8, 0.5, 0.3], M.brickwork, [6.62, 1.2, CZ + 0.2 + s * 1.55]); for (let i = 0; i < 9; i++) k.box(g, [1.7, 0.05, 0.05], M.rusted, [6.62, 1.38, CZ - 1.1 + i * 0.32], null, false);
    h.colliders.push({ lx: -6.5, lz: CZ + 0.2, hw: 0.95, hd: 2.2 }, { lx: 6.55, lz: CZ + 0.2, hw: 0.95, hd: 1.8 });
    k.lamp(g, -2.8, 4.7, 1.6); k.lamp(g, 2.8, 4.7, 5.4, { intensity: 6, distance: 12 });
    yield;
    return finish(h);
  },

  *'pile-house'(w, site) {
    const h = begin(w, site); const { k, M, g } = h;
    const R = 8.95, N = 12, D = HOUSE.r, half = R * Math.tan(Math.PI / N);
    // The floor: boards laid across the way in, cut to the round.
    const n = 47, step = 2 * D / n;
    for (let i = 0; i < n; i++) {
      const z = -D + (i + 0.5) * step, L = 2 * Math.sqrt(D * D - Math.max(0, Math.abs(z) - step / 2) ** 2) - 0.06;
      const m = board(k, g, [Math.max(1, L), 0.1, step - 0.02], jag(i, 3) < 0.55 ? M.timber : M.timberDark, [(jag(i, 5) - 0.5) * 0.05, -0.05, CZ + z], 300 + i, null, 0);
      m.userData.phys = 'ground';
      if (i % 12 === 11) yield;
    }
    for (const x of [-7.4, -4.5, -1.5, 1.5, 4.5, 7.4]) { const m = k.box(g, [0.26, 0.34, 2 * Math.sqrt(D * D - x * x) - 0.5], M.timberDark, [x, -0.29, CZ]); m.userData.phys = 'ground'; }
    // Piles, bark on, down through the tar, and braces between them.
    for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * Math.PI * 2, x = Math.sin(a) * 9.15, z = CZ + Math.cos(a) * 9.15; log(k, g, [x * 1.02, -2.9, z + (z - CZ) * 0.02], [x, -0.12, z], 0.27, i % 2 ? M.barkV : M.barkDarkV, 0x620 + i, 11, 5); if (i % 6 === 5) yield; }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; log(k, g, [Math.sin(a) * 4.6, -2.9, CZ + Math.cos(a) * 4.6], [Math.sin(a) * 4.6, -0.46, CZ + Math.cos(a) * 4.6], 0.26, M.barkDarkV, 0x640 + i, 11, 4); }
    yield;
    // Walls: boards to the waist, a band open to the pools all round, boards again under the eaves. Behind the bench they are whole.
    h.colliders.push(...ring(N, R, 1, () => {}));
    for (let i = 0; i < N; i++) {
      const a = Math.PI + i / N * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), door = i === N / 2, whole = i === 0 || i === 1 || i === N - 1;
      const P = o => [sa * R + ca * o, CZ + ca * R - sa * o], b = a + Math.PI / N, c = R / Math.cos(Math.PI / N);
      k.box(g, [0.3, 5.5, 0.3], M.timberDark, [Math.sin(b) * c, 2.7, CZ + Math.cos(b) * c], [0, b, 0]);
      if (door) { for (const s of [-1, 1]) k.box(g, [0.2, 4.6, 0.3], M.timberDark, [sa * R + ca * s * 1.95, 2.3, CZ + ca * R - sa * s * 1.95], [0, a, 0]); yield* boards(k, g, P(-half + 0.12), P(half - 0.12), () => 5.35, { seed: 40, foot: (t, x) => 4.35 }); continue; }
      if (whole) yield* boards(k, g, P(-half + 0.12), P(half - 0.12), () => 5.35, { seed: 41 + i, foot: () => 0 });
      else {
        yield* boards(k, g, P(-half + 0.12), P(half - 0.12), () => 1.12, { seed: 41 + i, foot: () => 0 });
        yield* boards(k, g, P(-half + 0.12), P(half - 0.12), () => 5.35, { seed: 61 + i, foot: () => 3.35 });
        for (const y of [1.14, 3.3]) k.box(g, [2 * half - 0.1, 0.12, 0.26], M.timber, [sa * R, y, CZ + ca * R], [0, a, 0]);
        // Slats: thin uprights through the open band.
        for (const o of [-1, 0, 1]) k.box(g, [0.07, 2.1, 0.07], M.timberDark, [sa * R + ca * o * half * 0.5, 2.22, CZ + ca * R - sa * o * half * 0.5], [0, a, 0]);
      }
    }
    for (let i = 0; i < N; i++) { const a = Math.PI + i / N * Math.PI * 2; k.box(g, [2 * half + 0.24, 0.32, 0.34], M.timberDark, [Math.sin(a) * R, 5.5, CZ + Math.cos(a) * R], [0, a, 0]); }
    // Two slopes of bark over it, and a small lantern on top.
    fanRoof(k, g, { n: 34, r0: 4.9, r1: R + 1.7, y0: 7.2, y1: 5.35, mats: [M.barkDark, M.bark, M.barkDark], turn: 0.05 }); yield;
    fanRoof(k, g, { n: 24, r0: 1.35, r1: 5.5, y0: 9.6, y1: 7.35, mats: [M.bark, M.barkDark, M.barkDark] }); yield;
    k.cyl(g, [1.3, 1.3, 1.1, 12], M.timberDark, [0, 10.0, CZ]); fanRoof(k, g, { n: 12, r0: 0.08, r1: 1.95, y0: 11.7, y1: 10.5, mats: [M.barkDark, M.bark] });
    // Beside the bench: long-handled levels for the frames, racked, and two frames leaning in the light of the open band.
    for (const s of [-1, 1]) {
      const f = paneFrame(k, g, M, 1.5, 0.95); f.position.set(s * 7.05, 0.62, CZ - 1.2); f.rotation.set(-0.16, s * -Math.PI / 2, 0, 'YXZ');
      k.box(g, [0.8, 0.5, 1.7], M.timberDark, [s * 6.9, 0.25, CZ + 2.6]); barrel(w.ctx, g, s * 6.9, 0.54, CZ + 4.3, { r: 0.4 });
      h.colliders.push({ lx: s * 7.0, lz: CZ - 1.2, hw: 0.4, hd: 0.9 }, { lx: s * 6.9, lz: CZ + 3.2, hw: 0.5, hd: 1.5 });
      h.colliders.push({ lx: s * 2.75, lz: CZ + R + 0.72, r: 0.5 });
      k.box(g, [0.12, 1.05, 0.12], M.timberDark, [s * 2.3, 0.5, CZ + R + 0.62]);
    }
    k.lamp(g, -2.8, 4.7, 1.6); k.lamp(g, 2.8, 4.7, 5.4, { intensity: 6, distance: 12 });
    yield;
    return finish(h);
  }
};

/** A punt `L` metres long: flat floor, sides leaning out, both ends cut square and raked up. Origin on its floor at its middle, bow to +z. */
function punt(k, g, M, L, seed = 1) {
  const q = new THREE.Group(); g.add(q);
  const zs = Array.from({ length: 11 }, (_, i) => (i / 10 - 0.5) * L), rise = z => 0.34 * Math.max(0, (Math.abs(z) / (L / 2) - 0.45) / 0.55) ** 2;
  const nar = z => 1 - 0.22 * (Math.abs(z) / (L / 2)) ** 3;
  for (let j = 0; j < 4; j++) { const x0 = (-0.5 + j * 0.25) * 1.0, x1 = x0 + 0.245; k.add(q, bentBoard(zs.map(z => [x0 * nar(z), rise(z) + 0.04, z]), zs.map(z => [x1 * nar(z), rise(z) + 0.04, z]).map(p => p), -0.04, seed * 5 + j), j % 2 ? M.timber : M.timberDark, [0, 0, 0]); }
  const side = bentBoard(zs.map(z => [0.5 * nar(z) - 0.01, rise(z), z]), zs.map(z => [0.64 * nar(z), 0.46 + rise(z) * 0.55, z]), 0.045, seed + 3);
  k.add(q, mirrored(side), M.timberDark, [0, 0, 0]); k.add(q, side, M.timberDark, [0, 0, 0]);
  for (const s of [-1, 1]) { const z = s * L / 2; k.box(q, [1.02, 0.34, 0.05], M.timber, [0, 0.5, z * 0.985]); k.box(q, [0.98, 0.05, 0.55], M.timber, [0, 0.62, z * 0.9]); }
  for (const z of [-0.9, 0.8]) k.box(q, [1.14, 0.05, 0.24], M.timber, [0, 0.36, z]);
  return q;
}

/* ------------------------------------------------------------------ the swing house's cap */

/** The cap: a dome of shingles on a ring, a boom out over the shore with a pane hung from it, and the great wheel below that it turns with. */
function* buildCap(k, M) {
  const cap = new THREE.Group(); cap.name = 'swing-cap'; cap.userData.mover = true;
  const g = new THREE.Group(); cap.add(g);
  fanRoof(k, g, { n: 28, r0: 3.4, r1: 7.4, y0: 10.9, y1: 8.75, mats: [M.barkDark], cz: 0 }); yield;
  fanRoof(k, g, { n: 18, r0: 0.1, r1: 3.8, y0: 11.9, y1: 10.95, mats: [M.barkDark], cz: 0 }); yield;
  k.add(g, new THREE.TorusGeometry(6.6, 0.15, 8, 40), M.timberDark, [0, 8.72, 0], [Math.PI / 2, 0, 0]);
  // The boom: two poles to one point, a tail with a crate of pitch to balance it, stays of iron.
  const tip = [0, 12.6, 13.2];
  for (const s of [-1, 1]) k.strut(g, [s * 1.5, 10.7, -7.4], [s * 0.16, 12.6, 13.2], 0.19, M.timberDark, 14);
  for (const [z, half] of [[-6.2, 1.5], [3.6, 0.84], [8.2, 0.52]]) k.box(g, [2 * half + 0.4, 0.2, 0.22], M.timberDark, [0, lerp(10.7, 12.6, (z + 7.4) / 20.6), z]);
  k.box(g, [2.2, 1.3, 1.5], M.timberDark, [0, 9.7, -8.1]); k.box(g, [1.9, 0.3, 1.2], M.timber, [0, 10.4, -8.1]);
  for (const s of [-1, 1]) k.strut(g, [s * 1.0, 10.3, -8.1], [s * 1.35, 10.75, -7.1], 0.04, M.darkSteel, 6);
  k.box(g, [0.36, 3.2, 0.36], M.timberDark, [0, 13.1, -0.4]);
  k.strut(g, [0, 14.6, -0.4], [0, 12.8, 12.6], 0.03, M.darkSteel, 6); k.strut(g, [0, 14.6, -0.4], [0, 10.9, -7.2], 0.03, M.darkSteel, 6);
  yield;
  // The pane, on its ropes.
  k.cyl(g, [0.24, 0.24, 0.16, 18], M.darkSteel, [0, 12.25, tip[2]], [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) k.strut(g, [0, 12.1, tip[2]], [s * 1.0, 9.5, tip[2]], 0.022, M.darkSteel, 6);
  k.box(g, [2.3, 0.12, 0.12], M.timber, [0, 9.45, tip[2]]);
  for (const s of [-1, 1]) k.strut(g, [s * 0.8, 9.4, tip[2]], [s * 0.8, 8.45, tip[2]], 0.02, M.darkSteel, 6);
  paneFrame(k, g, M, 1.7, 2.3).position.set(0, 7.2, tip[2]);
  // The great wheel, seen from the floor: a ring on eight arms, pegged on its underside.
  k.add(g, new THREE.TorusGeometry(3.0, 0.16, 6, 36), M.timberDark, [0, 6.7, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 4; i++) k.box(g, [5.9, 0.16, 0.2], M.timber, [0, 6.7, 0], [0, i * Math.PI / 4, 0]);
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; k.cyl(g, [0.05, 0.05, 0.34, 10], M.timber, [Math.sin(a) * 3.0, 6.42, Math.cos(a) * 3.0], null, false); }
  k.cyl(g, [0.2, 0.2, 4.6, 14], M.timberDark, [0, 8.9, 0]);
  yield;
  mergeStatic(g);
  cap.userData.spin = g;
  return cap;
}

/* ------------------------------------------------------------------ the boardwalks */

function* buildBoardwalk(k, M, b) {
  const g = new THREE.Group(); g.name = `boardwalk-${b.id}`; g.userData.phys = 'ground';
  // +x along the deck.
  g.position.set(b.at[0], 0, b.at[1]); g.rotation.y = Math.atan2(-b.dir[1], b.dir[0]);
  const topAt = a => lerp(b.y[0], b.y[1], (a + b.hl) / (2 * b.hl)), low = a => land(b.at[0] + b.dir[0] * a, b.at[1] + b.dir[1] * a) < TAR_LEVEL + 0.2;
  const step = 0.31; let i = 0;
  for (let a = -b.hl + step / 2; a < b.hl; a += step, i++) {
    board(k, g, [step - 0.022, 0.075, 2 * b.hw - 0.06 + (jag(i, 3) - 0.5) * 0.14], jag(i) < 0.55 ? M.timber : M.timberDark, [a, topAt(a) - 0.0375 + 0.004, (jag(i, 5) - 0.5) * 0.05], 500 + i, null, 0.5);
    if (i % 14 === 13) yield;
  }
  for (const z of [-0.95, 0.95]) k.add(g, bentBeam([[-b.hl + 0.1, topAt(-b.hl) - 0.2, z], [b.hl - 0.1, topAt(b.hl) - 0.2, z]], 0.16, 0.24, [0, 0, 1], 70 + z), M.timberDark, [0, 0, 0]);
  // Pairs of piles down through the tar, their heads left standing for the rope.
  const n = Math.max(2, Math.round(2 * b.hl / 3.1)), posts = [];
  for (let j = 0; j <= n; j++) {
    const a = -b.hl + 0.35 + (2 * b.hl - 0.7) * j / n, foot = low(a) ? -2.4 : land(b.at[0] + b.dir[0] * a, b.at[1] + b.dir[1] * a) - 0.3, tall = 0.98 + jag(j, 7) * 0.07;
    for (const s of [-1, 1]) { g.add(limb({ M, own: k.own, t4: true }, [a, foot, s * (b.hw + 0.02)], [a + (jag(j + s, 2) - 0.5) * 0.05, topAt(a) + tall, s * (b.hw + 0.02)], 0.105, 0.09, j % 2 ? M.barkV : M.barkDarkV, { seed: 0x700 + j * 2 + s, cols: 9, rows: 5, depth: 0.02 })); posts.push([a, s, topAt(a) + tall]); }
    k.box(g, [0.14, 0.18, 2 * b.hw + 0.1], M.timberDark, [a + 0.12, topAt(a) - 0.38, 0]);
    if (j % 4 === 3) yield;
  }
  for (const s of [-1, 1]) { const line = posts.filter(p => p[1] === s); for (let j = 0; j + 1 < line.length; j++) for (const [dy, sag] of [[-0.09, 0.1], [-0.5, 0.13]]) k.add(g, ropeGeometry([line[j][0], line[j][2] + dy, s * (b.hw - 0.09)], [line[j + 1][0], line[j + 1][2] + dy, s * (b.hw - 0.09)], 0.022, sag + jag(j * 3 + dy, 4) * 0.05), M.sack, [0, 0, 0]); yield; }
  return g;
}

/* ------------------------------------------------------------------ on the tar */

/** Frames cast on the great pool, one for one on either side of the boardwalk: [out from it, along it, turned]. */
const FRAMES = [[4.4, -19, 0.06], [4.2, -14.6, -0.05], [7.2, -17.2, 0.12], [4.6, 1.8, 0.04], [7.4, 4.2, -0.1], [4.3, 6.2, 0.07], [10.6, 2.2, 0.16], [10.2, -14.4, -0.14]];
/** Punts at their posts: [u, v, yaw]. */
const PUNTS = [[-4.95, -9.6, 0.03], [13.2, -14.8, 2.2], [-32.8, -14.6, 0.4], [42.6, 7.6, -0.9]];

function* buildAfloat(k, M) {
  const nodes = [];
  let i = 0;
  for (const [o, v, yaw] of FRAMES) for (const s of [-1, 1]) {
    const q = new THREE.Group(); q.position.set(-3 + s * o, TAR_LEVEL + 0.035, v); q.rotation.y = s * yaw; q.name = `frame-${i}`; nodes.push(q);
    for (const e of [-1, 1]) { k.box(q, [0.15, 0.17, 1.9], M.timberDark, [e * 1.2, 0, 0]); k.box(q, [2.7, 0.15, 0.14], M.timber, [0, 0.01, e * 0.88]); }
    if (i % 7 !== 5) k.box(q, [2.24, 0.03, 1.6], M.pane, [0, 0.0, 0], null, false);
    i++; if (i % 4 === 0) yield;
  }
  for (const [j, [u, v, yaw]] of PUNTS.entries()) {
    const p = punt(k, new THREE.Group(), M, 4.6, 20 + j); p.position.set(u, TAR_LEVEL - 0.13, v); p.rotation.y = yaw; p.name = `punt-${j}`; nodes.push(p);
    k.strut(p, [0.15, 0.42, -2.0], [-0.12, 0.5, 2.6], 0.03, M.timber, 8);
    yield;
  }
  return nodes;
}

/* ------------------------------------------------------------------ what stands on the shore */

/** How much clear ground lies round (u, v): the least distance to a track, a walk, a room, a pool, a boardwalk, the outer shore, a tree or anything placed. */
function roomAt(u, v, taken) {
  let c = Math.min(rimAt(u, v) - Math.hypot(u, v) - 5, poolAway(u, v) - 4);
  const t = trackAt(R0.x + u, R0.z + v); if (t) c = Math.min(c, t.d - TRACK_CLEAR - 0.6);
  for (const s of STATIONS) { c = Math.min(c, Math.hypot(u - s.at[0], v - s.at[1]) - (s.structure === 'hull-house' || s.structure === 'bottle-kiln' ? 14 : 12.6)); const q = [...s.walk, [s.at[0] + s.face[0] * 11, s.at[1] + s.face[1] * 11]]; for (let i = 0; i < q.length - 1; i++) c = Math.min(c, segD(u, v, q[i], q[i + 1]) - 1.9); }
  for (const b of BRIDGES) { const [a, k] = onBridge(b, u, v); c = Math.min(c, Math.hypot(Math.max(0, Math.abs(a) - b.hl), Math.max(0, Math.abs(k) - b.hw)) - 1.2); }
  for (const p of TREES) c = Math.min(c, Math.hypot(u - p.u, v - p.v) - p.r - 1);
  for (const p of taken) c = Math.min(c, Math.hypot(u - p.u, v - p.v) - p.r - 1);
  return c;
}
/** Where everything on the shore stands, the same every time: [{ kind, u, v, r, turn, seed }]. */
export const shoreProps = () => { const it = layShore(); let r; do r = it.next(); while (!r.done); return r.value; };
function* layShore() {
  const r = rng(0x4c21), out = [];
  for (const [kind, size, n] of [['stump', 2.9, 5], ['logs', 2.8, 3], ['rack', 1.9, 6], ['barrels', 1.4, 4], ['frames', 1.5, 5]]) {
    let got = 0;
    for (let tries = 0; tries < 900 && got < n; tries++) {
      if (tries % 60 === 59) yield;
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 52, u = Math.cos(a) * d, v = Math.sin(a) * d;
      if (roomAt(u, v, out) < size || out.some(p => p.kind === kind && Math.hypot(p.u - u, p.v - v) < 14)) continue;
      out.push({ kind, u, v, r: size, turn: r() * Math.PI * 2, seed: Math.floor(r() * 9999) }); got++;
    }
  }
  return out;
}
/** Lamp posts: one by each door, and along the tracks. [u, v, yaw] */
export function lampSpots() {
  const out = [];
  for (const s of STATIONS) {
    if (s.structure === 'pile-house') continue;
    const [x, z] = hostToWorld(REGION_HOSTS[s.id], -3.4, s.structure === 'bottle-kiln' ? 14.2 : 12.4); out.push([x - R0.x, z - R0.z, Math.atan2(s.face[0], s.face[1])]);
  }
  for (const [u, v, side] of [[24, 41, 1], [-16, 44, -1], [-2, 27, 1], [12, 21, -1], [27, 0, -1], [40, -17, 1]]) {
    const t = trackAt(R0.x + u, R0.z + v), off = 4.6 * side, p = t.track.line.reduce((b, q) => (Math.abs(q.s - t.s) < Math.abs(b.s - t.s) ? q : b));
    const x = p.x - p.tz * off, z = p.z + p.tx * off;
    out.push([x - R0.x, z - R0.z, Math.atan2(-(p.z - z), p.x - x)]);
  }
  // Where the boardwalks leave the shore.
  for (const [u, v, yaw] of [[-5.2, 16.3, 0], [-0.8, -30.6, Math.PI], [-26.9, -11.2, 1.8]]) out.push([u, v, yaw]);
  return out;
}

function* buildShore(shop, k) {
  const ctx = shop.ctx, { M } = ctx, solids = [], nodes = [];
  for (const p of yield* layShore()) {
    const g = new THREE.Group(); g.name = `shore-${p.kind}-${nodes.length}`;
    g.position.set(p.u, land(p.u, p.v), p.v); g.rotation.y = p.turn;
    const r = rng(p.seed);
    if (p.kind === 'stump') {
      const h = 1.1 + r() * 1.3, rb = 1.3 + r() * 0.4;
      tree(ctx, g, rb * 0.95, rb, h + 0.5, M.barkV, 0, h / 2 - 0.25, 0, { seed: p.seed, flare: 0.34, cols: 28, rows: 8, depth: 0.15, broken: r() < 0.6 ? 0.5 : 0 });
      solids.push({ x: p.u, z: p.v, radius: rb * 1.15 });
    } else if (p.kind === 'logs') {
      // Trunks split down the middle, laid open side by side: the next pair of walls.
      for (const s of [-1, 1]) { const m = limb(ctx, [s * 0.62, 0.42, -2.3], [s * 0.62, 0.42, 2.3], 0.5, 0.46, M.barkV, { seed: p.seed, cols: 16, rows: 9, depth: 0.06 }); g.add(m); }
      g.add(limb(ctx, [0.02, 1.18, -2.1], [-0.02, 1.18, 2.2], 0.44, 0.4, M.barkDarkV, { seed: p.seed + 1, cols: 14, rows: 9, depth: 0.06 }));
      for (const z of [-1.5, 1.5]) for (const s of [-1, 1]) cyl(ctx, g, 0.07, 0.09, 1.9, M.timberDark, s * 1.24, 0.7, z, 10);
      for (const z of [-1.6, -0.5, 0.5, 1.6]) solids.push({ x: p.u + Math.sin(p.turn) * z, z: p.v + Math.cos(p.turn) * z, radius: 1.15 });
    } else if (p.kind === 'barrels') {
      for (const [x, z] of [[0, 0.5], [0.48, -0.36], [-0.5, -0.34]]) barrel(ctx, g, x, 0.52, z);
      solids.push({ x: p.u, z: p.v, radius: 0.98 });
    } else if (p.kind === 'rack') {
      paneRack(k, g, M, [0, 0, 0], 0, 10, p.seed);
      for (const x of [-0.6, 0.6]) solids.push({ x: p.u + Math.cos(p.turn) * x, z: p.v - Math.sin(p.turn) * x, radius: 0.85 });
    } else {
      // Frames waiting, stacked flat, the top one not yet square.
      for (let i = 0; i < 5; i++) { const q = new THREE.Group(); q.position.y = 0.09 + i * 0.17; q.rotation.y = (jag(p.seed + i) - 0.5) * (i === 4 ? 0.5 : 0.08); g.add(q); for (const e of [-1, 1]) { box(ctx, q, 0.14, 0.16, 1.7, M.timberDark, e * 0.95, 0, 0); box(ctx, q, 1.75, 0.13, 0.13, M.timber, 0, 0, e * 0.76); } }
      solids.push({ x: p.u, z: p.v, radius: 1.15 });
    }
    nodes.push(g);
    yield;
  }
  lampSpots().forEach(([u, v, yaw], i) => {
    const g = buildLampPost(shop.stock, 0);
    g.position.set(u, land(u, v) - 0.05, v); g.rotation.y = yaw; g.name = `region-lamp-${i}`;
    nodes.push(g); solids.push({ x: u, z: v, radius: 0.3 });
  });
  yield;
  return { nodes, solids };
}

/* ------------------------------------------------------------------ all of it */

/**
 * Build the region in its own frame (origin at its middle, y the world's). Yields `{ node }` for each finished thing, to be merged and stood
 * up by `country.js`, and bare yields in between. Returns { hosts, solids, animate }.
 */
export function* buildPools(shop) {
  const M = shop.M, k = kitFor(shop), solids = [], hosts = [];
  const local = at => (lx, lz) => { const [x, z] = hostToWorld(at, lx, lz); return [x - R0.x, z - R0.z]; };
  let spin = null;
  for (const site of STATIONS) {
    const host = yield* ROOMS[site.structure](shop, site);
    const plan = REGION_HOSTS[site.id], u = plan.pos[0] - R0.x, v = plan.pos[1] - R0.z;
    host.group.position.set(u, feet(u, v), v);
    host.group.rotation.y = Math.atan2(plan.face[0], plan.face[1]);
    const at = local(plan);
    for (const c of host.colliders) {
      if (c.r !== undefined) { const [x, z] = at(c.lx, c.lz); solids.push({ x, z, radius: c.r }); continue; }
      const long = Math.max(c.hw, c.hd), short = Math.min(c.hw, c.hd), n = Math.max(1, Math.ceil(long * 2 / (short * 1.3))), step = n > 1 ? (long * 2 - short * 2) / (n - 1) : 0;
      for (let i = 0; i < n; i++) { const o = n > 1 ? -long + short + i * step : 0; const [x, z] = c.hw >= c.hd ? at(c.lx + o, c.lz) : at(c.lx, c.lz + o); solids.push({ x, z, radius: short }); }
    }
    hosts.push({ site: plan, host }); spin ||= host.spin;
    yield { node: host.group, host };
  }
  for (const b of BRIDGES) yield { node: yield* buildBoardwalk(k, M, b) };
  yield { nodes: yield* buildAfloat(k, M) };
  const shore = yield* buildShore(shop, k);
  solids.push(...shore.solids);
  yield { nodes: shore.nodes };
  // A leaning trunk is low over the ground on the side it leans to: nobody walks in under that.
  for (const t of TREES) { solids.push({ x: t.u, z: t.v, radius: t.r }); if (t.tilt) for (const d of [1.3, 2.2]) solids.push({ x: t.u + t.tilt[0] / Math.hypot(...t.tilt) * d, z: t.v + t.tilt[1] / Math.hypot(...t.tilt) * d, radius: t.r * 0.8 }); }
  return { hosts, solids, animate(dt) { spin.rotation.y += dt * 0.05; } };
}
