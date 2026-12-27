/**
 * lodestone/terrain.js — The canyon's ground, its carved rock and its loose stone, from the one plan (`canyon-plan.js`).
 *
 * ONE HEIGHT FIELD. `field.height(x, z)` is the plan's: the walk's floor inside the walk (the hollow, the runs graded between level landings, the alcoves,
 * the pothole) and the rock outside it. The pad's plate is let into the hollow's floor. The walk, the landing solver and every Node check stand on it.
 *
 * WHAT IS DRAWN
 *   the ground     one grid to the horizon: the floor of the wash, then under the rock, then the tableland and the ranges beyond, which break into mesas
 *   the rock       the walls, the arch, the alcoves and the rim, carved by `tools/scans/gen_lodestone_rock.py` (`rock-mesh.js`)
 *   the scree      scanned stones at the foot of the walls and over the tableland's edge
 * All of it is GROUND (`phys: 'ground'`): what is built stands in it.
 */

import * as THREE from 'three';
import { kit } from '../lib/lite.js';
import { fbm, HOLLOW, POTHOLE, PAD } from './canyon-plan.js';
import { rockGeometries } from './rock-mesh.js';
import { rockFile } from './pictures.js';
import { Works } from './build.js';
import { rng } from '../mirrowen/kit.js';

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

export function makeLodestoneField(plan, pad) {
  const PAD_TOP = 0.12;
  const PAD_R = 9.4;
  const height = (x, z) => {
    const y = plan.height(x, z);
    if (pad) {
      const d = Math.hypot(x - pad[0], z - pad[1]);
      if (d < PAD_R + 0.6) return y + PAD_TOP * (1 - smooth(PAD_R - 0.05, PAD_R + 0.6, d));
    }
    return y;
  };
  return { height, PAD_TOP, PAD_R };
}

/* ------------------------------------------------------------------ the ground */

/**
 * THE DRAWN HEIGHT: the height field, with the far tableland (from 8 m past the walk's square) broken into breakaways, short scarps where the beds give way,
 * and the ranges beyond into mesas with cliffs. In the drawn mesh only; the far country stands on it.
 */
export function makeDrawnHeight(field, plan) {
  const b = plan.bounds, S = 2.6;
  return (x, z) => {
    const y = field.height(x, z), dx = Math.max(b.minX - x, x - b.maxX, 0), dz = Math.max(b.minZ - z, z - b.maxZ, 0), k = smooth(8, 30, Math.hypot(dx, dz));
    if (k <= 0) return y;
    const w = (fbm(x * 0.011, z * 0.011, 131, 2) - 0.5) * 1.8, yy = y + w, base = Math.floor(yy / S) * S, f = (yy - base) / S;
    let out = y + (base + smooth(0.62, 0.92, f) * S - w - y) * k;
    const r = Math.hypot(x, z), m = smooth(230, 420, r);
    if (m > 0) {
      const H = 15, h = out + (fbm(x * 0.0052, z * 0.0052, 77, 3) - 0.42) * 62 * m, g = h / H + (fbm(x * 0.02, z * 0.02, 88, 2) - 0.5) * 0.5, c = Math.floor(g), t = g - c;
      out += ((c + 0.30 * smooth(0, 0.7, t) + 0.70 * smooth(0.74, 0.90, t)) * H - out) * m;
    }
    return out;
  };
}

/**
 * The ground's cells: squares of 1 m on the walk and twelve metres round it, doubling outward to 32 m at the horizon, no cell more than twice its neighbour.
 * A cell beside smaller ones is a fan through their corners, so there is no crack. @returns {{pts: number[][], index: Uint32Array}}
 */
function groundCells(plan, cx, cz) {
  const R = 1024, leaves = new Map(), id = (x, z, s) => `${x},${z},${s}`, x0 = cx - R, z0 = cz - R;
  const want = (x, z, s) => { const d = Math.max(0, -plan.sample(x + s / 2, z + s / 2).depth - s * 0.71) * (kit.lite ? 1.35 : 1); return d < 12 ? 1 : d < 26 ? 2 : Math.max(4, Math.min(32, d / 13)); };
  const split = (x, z, s) => { if (s > 1 && s > want(x, z, s)) { const h = s / 2; split(x, z, h); split(x + h, z, h); split(x, z + h, h); split(x + h, z + h, h); } else leaves.set(id(x, z, s), [x, z, s]); };
  split(x0, z0, R * 2);
  const has = (x, z, s) => leaves.has(id(x0 + Math.floor((x - x0) / s) * s, z0 + Math.floor((z - z0) / s) * s, s));
  // No neighbour more than twice as big: such a one is split, and looked at again.
  let look = [...leaves.values()];
  while (look.length) {
    const next = []; for (const [x, z, s] of look) { if (!leaves.has(id(x, z, s))) continue; for (const [px, pz] of [[x - 0.5, z], [x + s + 0.5, z], [x, z - 0.5], [x, z + s + 0.5]]) for (let b = s * 4; b <= 64; b *= 2) { const bx = x0 + Math.floor((px - x0) / b) * b, bz = z0 + Math.floor((pz - z0) / b) * b, k = id(bx, bz, b); if (!leaves.has(k)) continue; leaves.delete(k); const h = b / 2; for (const c of [[bx, bz, h], [bx + h, bz, h], [bx, bz + h, h], [bx + h, bz + h, h]]) { leaves.set(id(...c), c); next.push(c); } next.push([x, z, s]); } }
    look = next;
  }
  const pts = [], at = new Map(), index = [], P = (x, z) => { const k = `${x},${z}`; let i = at.get(k); if (i === undefined) { at.set(k, i = pts.length); pts.push([x, z]); } return i; };
  for (const [x, z, s] of leaves.values()) {
    const h = s / 2, e = s + 0.25, w = [P(x, z)]; if (s > 1 && has(x - 0.25, z, h)) w.push(P(x, z + h)); w.push(P(x, z + s)); if (s > 1 && has(x, z + e, h)) w.push(P(x + h, z + s)); w.push(P(x + s, z + s)); if (s > 1 && has(x + e, z, h)) w.push(P(x + s, z + h)); w.push(P(x + s, z)); if (s > 1 && has(x, z - 0.25, h)) w.push(P(x + h, z));
    if (w.length === 4) index.push(w[0], w[1], w[3], w[3], w[1], w[2]); else { const c = P(x + h, z + h); w.forEach((v, i) => index.push(c, v, w[(i + 1) % w.length])); }
  }
  return { pts, index: new Uint32Array(index) };
}

/** The ground to the horizon, with what the shader needs to know of each point (`skin.js` groundMaterial). */
export function buildGroundGeometry(field, plan, { carved = true } = {}) {
  const drawn = makeDrawnHeight(field, plan), b = plan.bounds, { pts, index } = groundCells(plan, Math.round((b.minX + b.maxX) / 2), Math.round((b.minZ + b.maxZ) / 2));
  const n = pts.length, P = new Float32Array(n * 3), T = new Float32Array(n * 2), lay = new Uint8Array(n * 4), legs = trodden(plan);
  for (let k = 0; k < n; k++) {
    const [x, z] = pts[k], s = plan.sample(x, z), d = s.depth; let y = drawn(x, z);
    if (carved && d < 0 && d > -10) {
      // Under the carved rock: the floor carried in, then up inside it to just beneath the tableland, and out from under it at its cut edge.
      const T0 = plan.tableland(x, z); y = s.floor + (T0 - 0.8 - s.floor) * smooth(4.4, 8.0, -d); y += (T0 - y) * smooth(8.2, 9.2, -d);
    }
    // The floor is not a table: a hand's height of relief, none where a thing has been stood level.
    if (d > 0.2 && /^(run|pothole)/.test(s.shape) && !(s.run && plan.onLanding(s.s))) y += (fbm(x * 0.55, z * 0.55, 201, 2) - 0.55) * 0.10 * smooth(0.2, 1.5, d);
    P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z; T[k * 2] = x / 2.4; T[k * 2 + 1] = z / 2.4;
    let way = 0; if (d > -1) for (const [a, c, hw] of legs) { const q = segDist(x, z, a, c); if (q < hw + 1.2) way = Math.max(way, 1 - smooth(hw * 0.4, hw + 1.2, q)); }
    way *= 0.5 + 0.6 * fbm(x * 0.35, z * 0.35, 101, 2);
    const foot = d < 0 ? (d > -9 ? 1 : 0) : smooth(1.9, 0.1, d);
    // Water stands where the seep runs out, and in the shade against the walls low in the canyon.
    let wet = 0; if (d > -1.5) { const q = Math.hypot(x - 46.5, z - 40); wet = Math.max(wet, smooth(8.5, 2, q) * 0.62); if (s.floor < -8.6 && s.shape !== 'pothole' && !/^(chim|drum|mag)/.test(s.shape)) wet = Math.max(wet, smooth(0.60, 0.74, fbm(x * 0.10 + 3, z * 0.10, 211, 2)) * smooth(3.6, 1.2, d) * 0.95); if (s.shape === 'pothole') wet = Math.max(wet, smooth(7, 2.5, Math.hypot(x - 14, z + 82.5))); }
    lay[k * 4] = Math.min(1, way) * 255; lay[k * 4 + 1] = foot * 255; lay[k * 4 + 2] = wet * 255; lay[k * 4 + 3] = smooth(38, 10, -d) * 255;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); g.setAttribute('uv1', g.attributes.uv); g.setAttribute('lay', new THREE.BufferAttribute(lay, 4, true)); g.setIndex(new THREE.BufferAttribute(index, 1));
  g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}

const segDist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
/** Where people walk: from the pad and the spawn to the cleft, down the middle of the canyon, in at every alcove's mouth. */
function trodden(plan) {
  const legs = [], line = plan.runs.map(r => [r.A.x, r.A.z]).concat([[plan.runs.at(-1).B.x, plan.runs.at(-1).B.z]]);
  for (let i = 0; i < line.length - 1; i++) legs.push([line[i], line[i + 1], 1.5]);
  legs.push([[66, 74], [44, 80], 2.0], [[44, 86], [36, 74], 1.6], [[44, 80], [30, 74], 1.8], [[82, 58], [66, 66], 2.2], [[84, 88], [70, 82], 2.0]);
  for (const al of plan.alcoves) { const m = plan.mouthOf(al), back = plan.distFromBack(al, ...m.mid) - 5.5; legs.push([plan.pointAt(plan.sAt(...m.out)), [m.mid[0] - al.face[0] * back, m.mid[1] - al.face[1] * back], 1.2]); }
  return legs;
}

/* ------------------------------------------------------------------ the rock and the scree */

/** The carved rock as meshes, or null where the file is missing (the caller then draws the ground as the height field has it). */
export function buildRock(ctx) {
  const geos = rockGeometries(rockFile()); if (!geos.length) return null;
  const g = new THREE.Group(); g.name = 'canyon-rock'; g.userData.phys = 'ground';
  geos.forEach((geo, i) => {
    const m = new THREE.Mesh(ctx.own(geo), ctx.M.rock); m.name = `canyon-rock:${i}`; m.castShadow = m.receiveShadow = ctx.t4;
    Object.assign(m.userData, { phys: 'ground', probed: true, noWeather: true, ownGeometry: geo }); g.add(m);
  });
  return g;
}

const STONES = ['ra', 'rb', 'rc', 'rd', 'rg'];
/** Scanned stones: at the foot of the walls, over the hollow's edges, about the pothole, and lying on the tableland's rim. */
export function buildScree(ctx, field, plan, keepOff) {
  const r = rng(71), cells = new Map();
  const into = (x, z) => { const k = `${Math.floor((x + 200) / 40)},${Math.floor((z + 200) / 40)}`; if (!cells.has(k)) cells.set(k, new Works(ctx, 5)); return cells.get(k); };
  const stone = (x, z, size, y = null) => {
    const n = size < 0.16 ? (r() < 0.6 ? 're' : 'rf') : STONES[Math.floor(r() * STONES.length)], base = { ra: 2.5, rb: 3, rc: 2.5, rd: 1.2, rg: 1.36, re: 0.32, rf: 0.144 }[n], s = size / base;
    into(x, z).put(n, x, (y ?? field.height(x, z)) - size * 0.09, z, r() * 6.3, { scale: [s * (0.85 + r() * 0.3), s * (0.8 + r() * 0.5), s * (0.85 + r() * 0.3)], cell: base * (size < 0.16 ? 0.26 : size < 0.4 ? 0.17 : size < 0.8 ? 0.09 : 0.05) });
  };
  const clear = (x, z, m) => !keepOff.some(k => Math.hypot(x - k[0], z - k[1]) < k[2] + m);
  // Along every wall: a bank of small stuff, thicker in places, with a block in it now and then.
  for (const loop of plan.edgeLoops()) for (let i = 0; i < loop.length; i++) {
    const a = loop[i], b = loop[(i + 1) % loop.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L * 2.1);
    for (let j = 0; j < n; j++) {
      const t = r(), x0 = a[0] + (b[0] - a[0]) * t, z0 = a[1] + (b[1] - a[1]) * t, much = fbm(x0 * 0.13, z0 * 0.13, 303, 2); if (r() > much * 1.5 - 0.15) continue;
      const size = r() < 0.05 ? 0.42 + r() * 0.35 : 0.07 + r() * r() * 0.32, off = r() * r() * (0.35 + much * 0.9), q = r() * 6.3, x = x0 + Math.cos(q) * off, z = z0 + Math.sin(q) * off, d = plan.sample(x, z);
      if (d.depth < -0.25 || d.depth > (size > 0.3 ? 0.45 : 1.3) || !/^(run|hollow|pothole)/.test(d.shape) || !clear(x, z, size)) continue; stone(x, z, size);
    }
  }
  // Loose stones over the floors, small.
  for (let i = 0; i < 1500; i++) { const hollow = r() < 0.45, x = hollow ? HOLLOW.rect.minX + r() * 58 : -40 + r() * 80, z = hollow ? HOLLOW.rect.minZ + r() * 42 : -86 + r() * 165, d = plan.sample(x, z); if (d.depth < 0.6 || !/^(run|hollow|pothole)/.test(d.shape) || Math.hypot(x - PAD[0], z - PAD[1]) < 10.2) continue; if (fbm(x * 0.2, z * 0.2, 311, 2) < 0.5) continue; stone(x, z, 0.04 + r() * r() * 0.12); }
  // The tableland's edge: bigger ones, weathered out.
  for (let i = 0; i < 620; i++) { const x = -90 + r() * 215, z = -125 + r() * 260, d = plan.sample(x, z).depth; if (d > -9.4 || d < -34 || fbm(x * 0.07, z * 0.07, 321, 2) < 0.5 || !clear(x, z, 2)) continue; stone(x, z, 0.25 + r() * r() * 2.2, plan.tableland(x, z)); }
  const g = new THREE.Group(); g.name = 'scree'; g.userData.phys = 'ground';
  for (const [k, F] of cells) F.finish(g, `scree@${k}`, { phys: 'ground' });
  void POTHOLE;
  return g;
}

/* ------------------------------------------------------------------ the pad */

/** The landing pad: an eight-sided slab of cast concrete in a steel kerb, blast-scoured, its tie-downs and its flush lamps. */
export function buildPad(ctx, field) {
  const g = new THREE.Group(), F = new Works(ctx, 9), R = field.PAD_R, top = field.PAD_TOP + 0.06, oct = r => Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) / 8 * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; });
  F.prism('pad', oct(R - 0.32), 0.3, q => { q.rotateX(Math.PI / 2); q.translate(0, top, 0); });
  const o = oct(R), q = oct(R - 0.02); for (let i = 0; i < 8; i++) { const a = q[i], b = q[(i + 1) % 8], c = o[i]; F.beam('girder', [a[0] * 0.985, top - 0.06, a[1] * 0.985], [b[0] * 0.985, top - 0.06, b[1] * 0.985], 0.24, 0.17); F.box('darkSteel', 0.34, 0.2, 0.34, c[0] * 0.985, top - 0.075, c[1] * 0.985, 0, -(i + 0.5) / 8 * Math.PI * 2, 0); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, x = Math.cos(a) * (R - 1.7), z = Math.sin(a) * (R - 1.7); F.cyl('darkSteel', 0.16, 0.16, 0.02, 12, x, top + 0.008, z); F.ring('rusted', 0.07, 0.016, x, top + 0.03, z, Math.PI / 2 - 0.2, a, 12, 5); }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4, x = Math.cos(a) * (R - 0.8), z = Math.sin(a) * (R - 0.8); F.cyl('darkSteel', 0.2, 0.22, 0.05, 14, x, top + 0.025, z); F.lamp(g, x, top + 0.075, z, { intensity: 3, distance: 9, w: 0.2, h: 0.06 }); const m = g.children.at(-1); m.position.y += 0.35; }
  F.finish(g, 'landing-pad', { phys: 'ground' }); g.userData.phys = 'ground'; g.userData.noMerge = true; g.userData.colliders = [];
  return g;
}
