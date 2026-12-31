/**
 * verdigris/terrain.js — The drowned fort as drawn: the swamp's bed, the water, the boardwalks and the masonry.
 *
 * Everything here stands on `fort-plan.js`. The ground mesh is the LAND (the swamp's bed, the moat, the mud banks, the
 * wooded rises far off) on a grid running to the horizon; it is cut away inside every roofed volume of the walk (a room,
 * a door, a stair, the gate passage), whose floor is built, and the boardwalks' decks are built over it. The water is one
 * sheet at `WATER` with a hole over every hollow structure (a cistern head, the gatehouse), where the water inside is drawn
 * on its own.
 *
 *   makeVerdigrisField   the height the game walks on (the plan's, with the pad's plate on the landing stage)
 *   buildGroundGeometry  the land's mesh, holed under every roofed volume
 *   buildWaterGeometry   the swamp's water, the moat's, the ward's: one sheet
 *   buildDecks           every boardwalk: planks, fascia, joists, piles, rails (`phys: 'ground'`)
 *   buildMasonry         the curtain, the towers, the keep and its plinth, the gatehouse, the cistern heads and every
 *                        room's floor, walls and roof (`phys: 'ground'`)
 *
 * Built in the world frame, as lists of geometries by material key; the world merges each list over squares.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ROOMS, DECK, WATER, WW, EDGE, DOOR, FORT, CURTAIN_T, CURTAIN_TOP, VAULT_T, CLOISTER_SPRING, JACK, fbm, reediness, fortDistance } from './fort-plan.js';
import { chamferBoxGeometry, turnedGeometry } from '../kettle/kit.js';
import { makeRng, hashStr } from '../materials/pbr-kit.js';
import { PIECES } from './pictures.js';

const UP = new THREE.Vector3(0, 1, 0), XX = new THREE.Vector3(1, 0, 0), ZZ = new THREE.Vector3(0, 0, 1);
const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

/* ================================================================== the field */

/** The height the game walks on: the plan's, with the pad's plate standing on the landing stage. */
export function makeVerdigrisField(plan, pad) {
  const PAD_TOP = 0.12, PAD_R = 9.4;
  function height(x, z) {
    const y = plan.height(x, z);
    if (pad) {
      const d = Math.hypot(x - pad[0], z - pad[1]);
      if (d < PAD_R + 0.6) return y + PAD_TOP * (1 - smooth(PAD_R - 0.05, PAD_R + 0.6, d));
    }
    return y;
  }
  return { height, PAD_TOP, PAD_R };
}

/* ================================================================== geometry helpers */

/*
 * BUILT STONE AND TIMBER (the realism pass, `docs/plans/realism-verdigris.md`). Every block is a box with its arrises
 * chamfered (kettle/kit.js `chamferBoxGeometry`): a few centimetres on a wall, a centimetre on a rail. When a block is
 * put in its list (`finish`), its uvs are laid from its FINAL world position in metres on each face's own plane, so
 * every wall, floor and deck shows one texel density and the courses run on from block to block (`verdigris/skin.js`
 * lays the pictures by those metres). Each vertex also carries `vdOut`: 1 on a face that looks
 * out over the water, 0 on a face that looks into a room, a door, a stair or the gate passage. The water's marks
 * (`skin.js`, `marsh`) are drawn only where `vdOut` is 1.
 */

/** How hard a block's arrises are broken: 3 cm on a wall, a centimetre or so on thin stuff. */
const chamferOf = (sx, sy, sz) => { const m = Math.min(sx, sy, sz); return m < 0.03 ? 0 : Math.min(0.035, m * 0.12); };

/** A box geometry at (cx, cy, cz) of size (sx, sy, sz), its arrises chamfered by `c` (default by its size). */
export function block(sx, sy, sz, cx, cy, cz, c = null) {
  const g = chamferBoxGeometry(sx, sy, sz, typeof c === 'number' && c < 0.2 ? c : chamferOf(sx, sy, sz));
  g.translate(cx, cy, cz);
  return g;
}
/** A box from (x0, y0, z0) to (x1, y1, z1). (A seventh argument was a texture tile; it is ignored, the uvs are metric.) */
export const span = (x0, x1, y0, y1, z0, z1) => block(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);

/** The same with its arrises left sharp: what meets another wall or a floor in a room's corner, where a chamfer would be a slot to the light outside. */
const sheer = (x0, x1, y0, y1, z0, z1) => block(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0);

/**
 * A footing whose faces lean in as they rise (a batter): a chamfered box from (x0, y0, z0) to (x1, y1, z1) with its
 * top drawn in by `inset` on every side. Stays inside the box it replaces.
 */
function battered(x0, x1, y0, y1, z0, z1, inset) {
  const g = chamferBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 0.03);
  const p = g.attributes.position, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2;
  const kx = Math.max(0.1, (hx - inset) / hx), kz = Math.max(0.1, (hz - inset) / hz);
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * kx, p.getY(i), p.getZ(i) * kz);
  g.computeVertexNormals();
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}

/**
 * A course of stone round a building: `d` proud of its four faces and `deep` into them (what is inside is a room's), from y0 to y1, its face
 * leaning in by `lean` as it rises. `gaps` are `[side, lo, hi]` stretches left open (a doorway, a passage), `side` as the plan names it.
 */
function band(put, key, [x0, x1, z0, z1], d, y0, y1, { deep = 0.25, lean = 0, gaps = [] } = {}) {
  for (const [side, along, a, b, face, out] of [['minZ', 'x', x0 - d, x1 + d, z0, -1], ['maxZ', 'x', x0 - d, x1 + d, z1, 1], ['minX', 'z', z0 + deep, z1 - deep, x0, -1], ['maxX', 'z', z0 + deep, z1 - deep, x1, 1]]) {
    for (const [u0, u1] of pieces(a, b, gaps.filter(g => g[0] === side).map(g => [g[1], g[2]]))) {
      const p = [face + out * d, face - out * deep].sort((m, n) => m - n), g = along === 'x' ? span(u0, u1, y0, y1, p[0], p[1]) : span(p[0], p[1], y0, y1, u0, u1);
      if (lean) {
        // The top of the outer face drawn in, and at the building's corners the ends with it.
        const q = g.attributes.position;
        for (let i = 0; i < q.count; i++) {
          if (q.getY(i) < (y0 + y1) / 2) continue;
          const v = along === 'x' ? q.getZ(i) : q.getX(i), w = along === 'x' ? q.getX(i) : q.getZ(i);
          const v2 = (v - face) * out > 0 ? v - out * lean : v, w2 = along === 'x' && w < x0 ? w + lean : along === 'x' && w > x1 ? w - lean : w;
          if (along === 'x') q.setXYZ(i, w2, q.getY(i), v2); else q.setXYZ(i, v2, q.getY(i), w2);
        }
        g.computeVertexNormals();
      }
      put(key, g);
    }
  }
}

/** The rectangles whose faces look INTO the fort's rooms (no water marks), set by `buildMasonry` for `finish`. */
let INSIDE = [];
const inside = (x, z) => INSIDE.some(r => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ);

/**
 * Lay a finished geometry's uvs in world metres on each face's plane, and give it `vdOut`. `keepUp` keeps the uvs a
 * builder laid on the upward faces (a deck's boards run across the walk, whichever way it runs).
 */
export function finish(g, { keepUp = false, keepUV = false, out = null } = {}) {
  const p = g.attributes.position, n = g.attributes.normal;
  const old = g.attributes.uv;
  if (keepUV) {
    g.setAttribute('vdOut', new THREE.BufferAttribute(new Float32Array(p.count).fill(out ?? 1), 1));
    return g;
  }
  const uv = new Float32Array(p.count * 2);
  const vo = new Float32Array(p.count);
  // Which way a whole FACE looks is judged at its middle: a wall runs on past the corners of the room it closes.
  const faces = new Map(), nameOf = i => `${Math.round(n.getX(i) * 50)},${Math.round(n.getY(i) * 50)},${Math.round(n.getZ(i) * 50)}`;
  if (out === null) {
    for (let i = 0; i < p.count; i++) {
      const k = nameOf(i), f = faces.get(k) || { x: 0, z: 0, n: 0 };
      f.x += p.getX(i); f.z += p.getZ(i); f.n++; faces.set(k, f);
    }
    for (const [k, f] of faces) { const [nx, , nz] = k.split(',').map(v => v / 50); f.out = inside(f.x / f.n + nx * 0.15, f.z / f.n + nz * 0.15) ? 0 : 1; }
  }
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (keepUp && old && n.getY(i) > 0.5) { uv[i * 2] = old.getX(i); uv[i * 2 + 1] = old.getY(i); }
    else if (ay >= ax && ay >= az) { uv[i * 2] = x; uv[i * 2 + 1] = z; }
    else if (ax >= az) { uv[i * 2] = z; uv[i * 2 + 1] = y; }
    else { uv[i * 2] = x; uv[i * 2 + 1] = y; }
    vo[i] = out ?? faces.get(nameOf(i)).out;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('vdOut', new THREE.BufferAttribute(vo, 1));
  return g;
}

/**
 * A run of separate stones along `axis` from a to b (a coping, a string course): each 0.8 to 1.6 m long, a few
 * millimetres apart and a few off their neighbours in height and line. `box(u0, u1, dy, dp)` builds one stone.
 */
function stoneRun(put, key, a, b, box, { seed = 1, min = 0.8, max = 1.6, jitter = 0.012 } = {}) {
  const rnd = makeRng(hashStr(`vd-run:${seed}:${a.toFixed(2)}:${b.toFixed(2)}`));
  const cuts = [a];
  let u = a;
  while (b - u > max) { u += min + rnd() * (max - min); if (b - u < min * 0.6) break; cuts.push(u); }
  cuts.push(b);
  for (let i = 0; i < cuts.length - 1; i++) {
    const u0 = cuts[i] + (i ? 0.005 : 0), u1 = cuts[i + 1] - (i < cuts.length - 2 ? 0.005 : 0);
    put(key, box(u0, u1, (rnd() - 0.5) * jitter, (rnd() - 0.5) * jitter * 0.6));
  }
}

/** A grey every vertex of a timber carries: no two boards weathered alike. */
function tint(g, k) {
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(k), 3));
  return g;
}

/**
 * Lay a long timber's uvs along `axis` (unit, world) in metres: its length on v, where the oak photograph's grain runs, its girth on u; `off`
 * moves it to another part of the tree. `tone` is how pale it has weathered.
 */
export function grainAlong(g, axis, off = 0, tone = 1) {
  const p = g.attributes.position, n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  const P = new THREE.Vector3(), N = new THREE.Vector3(), C = new THREE.Vector3();
  g.computeBoundingBox();
  const centre = g.boundingBox.getCenter(new THREE.Vector3());
  for (let i = 0; i < p.count; i++) {
    P.fromBufferAttribute(p, i).sub(centre);
    N.fromBufferAttribute(n, i);
    C.crossVectors(axis, N);
    if (C.lengthSq() < 0.04) C.set(axis.y, axis.z, axis.x).cross(axis);
    C.normalize();
    uv[i * 2] = P.dot(C) + off * 3.7 + Math.round(N.x * 2 + N.z * 5 + N.y * 9) * 0.31;
    uv[i * 2 + 1] = P.dot(axis) + off;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return tint(g, tone);
}

/** The sheet of boards (`boards`): sixteen of them side by side, each its own 1/16 of the width; one sheet is `BOARD_LEN` metres long as laid. */
const SHEET = 16, BOARD_LEN = 3;

/**
 * One deck board: `w` across (x), `len` long (z), its top at y = 0, its long arrises worn round, wearing board `k` of the sheet from `off` on.
 * `cup`: how far its middle stands over its edges.
 */
function board(w, len, th, k, off, tone, cup = 0.002) {
  const hw = w / 2, hl = len / 2, c = 0.012, pos = [], nor = [], uv = [], idx = [];
  // Its section from one underside edge over the top to the other: x, y, and how the face from here to the next one looks.
  const S = [[-hw, -th], [-hw, -c], [-hw + c, -cup], [0, 0], [hw - c, -cup], [hw, -c], [hw, -th]];
  const U = x => (k + 0.5 + (x / w) * 0.9) / SHEET;
  for (let i = 0; i < S.length - 1; i++) {
    const [x0, y0] = S[i], [x1, y1] = S[i + 1], l = Math.hypot(x1 - x0, y1 - y0), n = [-(y1 - y0) / l, (x1 - x0) / l], b = pos.length / 3;
    const u0 = i === 0 ? U(-hw + 0.03) : i === 5 ? U(hw) : U(x0), u1 = i === 0 ? U(-hw) : i === 5 ? U(hw - 0.03) : U(x1);
    for (const z of [-hl, hl]) { pos.push(x0, y0, z, x1, y1, z); nor.push(n[0], n[1], 0, n[0], n[1], 0); uv.push(u0, (z + hl) / BOARD_LEN + off, u1, (z + hl) / BOARD_LEN + off); }
    idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
  }
  for (const s of [-1, 1]) {
    const b = pos.length / 3;
    for (const [x, y] of [[-hw, -th], [hw, -th], [-hw, -c], [hw, -c]]) { pos.push(x, y, s * hl); nor.push(0, 0, s); uv.push(U(x), off + (y * 0.2) / BOARD_LEN); }
    if (s > 0) idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); else idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return tint(g, tone);
}

/**
 * Weather a block: each of its eight corners moved up to `by` metres, everything between them carried along, so no two copings are ruled alike.
 * `turn` tips it a little where it lies.
 */
function worn(g, by, rnd, turn = 0) {
  g.computeBoundingBox();
  const b = g.boundingBox, c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
  const off = Array.from({ length: 8 }, () => [(rnd() - 0.5) * 2 * by, (rnd() - 0.7) * 1.6 * by, (rnd() - 0.5) * 2 * by]);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = [(p.getX(i) - b.min.x) / s.x, (p.getY(i) - b.min.y) / s.y, (p.getZ(i) - b.min.z) / s.z], d = [0, 0, 0];
    for (let k = 0; k < 8; k++) { const w = (k & 1 ? t[0] : 1 - t[0]) * (k & 2 ? t[1] : 1 - t[1]) * (k & 4 ? t[2] : 1 - t[2]); for (let q = 0; q < 3; q++) d[q] += off[k][q] * w; }
    p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]);
  }
  if (turn) { g.translate(-c.x, -c.y, -c.z); g.rotateY((rnd() - 0.5) * turn); g.rotateX((rnd() - 0.5) * turn * 0.4); g.rotateZ((rnd() - 0.5) * turn * 0.4); g.translate(c.x, c.y, c.z); }
  g.computeVertexNormals();
  return g;
}

/** A stone fallen in the water: one of three scanned ones, about `r` m across its half, turned as it fell. */
function fallenStone(x, y, z, r, rnd) {
  const name = ['rocka', 'rockb', 'rockc'][Math.floor(rnd() * 3)], s = PIECES.size(name), g = PIECES.geometry(name);
  const k = (2.2 * r) / Math.max(...s);
  g.translate(0, -s[1] / 2, 0);
  g.scale(k * (0.85 + rnd() * 0.3), k * (0.9 + rnd() * 0.3), k);
  g.rotateX((rnd() - 0.5) * 0.9); g.rotateY(rnd() * 6.28);
  g.translate(x, y, z);
  return g;
}

/** Earth and turf heaped over a rectangle: its foot at `y0`, rising `h` within a metre and a half of the edge, uneven on top. */
function mound(x0, x1, z0, z1, y0, h) {
  const nx = Math.max(4, Math.round((x1 - x0) / 0.8)), nz = Math.max(4, Math.round((z1 - z0) / 0.8)), g = new THREE.PlaneGeometry(1, 1, nx, nz);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = x0 + (p.getX(i) + 0.5) * (x1 - x0), z = z0 + (p.getZ(i) + 0.5) * (z1 - z0), e = Math.min(x - x0, x1 - x, z - z0, z1 - z);
    const t = smooth(0, 1.6, e);
    p.setXYZ(i, x, y0 + t * (h + (fbm(x * 0.6 + 40, z * 0.6 - 17, 3) - 0.5) * 0.5), z);
  }
  g.computeVertexNormals();
  return g;
}

/** Split [a, b] into pieces no longer than `len`, skipping the gaps. */
function pieces(a, b, gaps = [], len = 24) {
  const spans = [];
  let cur = a;
  for (const [g0, g1] of [...gaps].sort((p, q) => p[0] - q[0])) {
    if (g1 <= a || g0 >= b) continue;
    if (g0 > cur + 0.01) spans.push([cur, g0]);
    cur = Math.max(cur, g1);
  }
  if (b > cur + 0.01) spans.push([cur, b]);
  const out = [];
  for (const [s0, s1] of spans) {
    const n = Math.max(1, Math.ceil((s1 - s0) / len));
    for (let i = 0; i < n; i++) out.push([s0 + (s1 - s0) * i / n, s0 + (s1 - s0) * (i + 1) / n]);
  }
  return out;
}

/**
 * A wall standing on one side of a rectangle: along x (at z from `p0` to `p1`, thickness running from `p0`) or along z.
 * `gaps` are `[lo, hi, y0, y1]`: a hole from y0 to y1 over lo..hi, with a stone lintel over it.
 */
function wall(put, key, axis, a, b, p0, p1, y0, y1, gaps = [], lintel = 'coping') {
  const box = (u0, u1, v0, v1) => (axis === 'x' ? sheer(u0, u1, v0, v1, p0, p1) : sheer(p0, p1, v0, v1, u0, u1));
  for (const [u0, u1] of pieces(a, b, gaps.map(g => [g[0], g[1]]))) put(key, box(u0, u1, y0, y1));
  for (const [g0, g1, gy0, gy1] of gaps) {
    const lo = Math.max(a, g0), hi = Math.min(b, g1);
    if (hi <= lo) continue;
    if (gy0 > y0 + 0.01) put(key, box(lo, hi, y0, gy0));
    if (gy1 < y1 - 0.01) {
      const top = Math.min(y1, gy1 + 0.35);
      put(lintel, box(Math.max(a, lo - 0.3), Math.min(b, hi + 0.3), gy1, top));
      if (top < y1 - 0.01) put(key, box(lo, hi, top, y1));
    }
  }
}

/** Merge a list of geometries into one (or null for none). */
export function mergeList(list) {
  if (!list.length) return null;
  const nonIndexed = list.map(g => (g.index ? g.toNonIndexed() : g));
  for (const g of nonIndexed) for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'vdOut', 'color'].includes(k)) g.deleteAttribute(k);
  // Every part of one list carries the same attributes (a part built without `finish` faces out).
  if (nonIndexed.some(g => g.attributes.vdOut)) for (const g of nonIndexed) if (!g.attributes.vdOut) g.setAttribute('vdOut', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1));
  if (nonIndexed.some(g => g.attributes.color)) for (const g of nonIndexed) if (!g.attributes.color) tint(g, 1);
  const m = mergeGeometries(nonIndexed);
  for (const g of list) g.dispose();
  for (const g of nonIndexed) if (!list.includes(g)) g.dispose();
  return m;
}

/* ================================================================== the ground */

/** A ladder of coordinates: `fine` m apart over the walk, `mid` m out to `outer`, then widening to `far`. */
function ladder(lo, hi, walkLo, walkHi, outerLo, outerHi, fine, mid, breaks) {
  const s = new Set(breaks.map(v => Math.round(v * 100) / 100));
  for (let v = walkLo; v <= walkHi; v += fine) s.add(Math.round(v * 100) / 100);
  for (let v = walkHi; v <= outerHi; v += mid) s.add(Math.round(v * 100) / 100);
  for (let v = walkLo; v >= outerLo; v -= mid) s.add(Math.round(v * 100) / 100);
  for (let v = outerHi, st = mid; v <= hi; st *= 1.12, v += st) s.add(Math.round(v));
  for (let v = outerLo, st = mid; v >= lo; st *= 1.12, v -= st) s.add(Math.round(v));
  s.add(lo); s.add(hi);
  return [...s].filter(v => v >= lo && v <= hi).sort((a, b) => a - b);
}

/** The rectangles cut out of the ground mesh: every roofed volume of the walk, and the twin cell beside room 3. */
function groundHoles(plan) {
  const holes = plan.roofed.map(v => v.rect);
  const twin = plan.structures().find(s => s.twin);
  if (twin) holes.push({ minX: twin.twin[0], maxX: twin.twin[1], minZ: twin.twin[2], maxZ: twin.twin[3] });
  return holes;
}

/**
 * The land's mesh. The bed shows dark peat and silt under the water; the reed beds' mud is greener; the moat's sides are
 * silt; the wooded rises far off are dark. A cell inside a roofed volume is a hole: its floor is built.
 */
export function buildGroundGeometry(plan) {
  const br = plan.breaks();
  const xs = ladder(-900, 900, -66, 92, -160, 170, 3.5, 6, br.xs);
  const zs = ladder(-900, 900, -74, 76, -170, 170, 3.5, 6, br.zs);
  const nx = xs.length, nz = zs.length;
  const holes = groundHoles(plan);
  const inHole = (x, z) => holes.some(r => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ);
  const pos = new Float32Array(nx * nz * 3), nor = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2);
  const e = 0.05;
  // The drawn land is the plan's plus the far rises' relief (no one walks there; the game reads the plan).
  const L = (x, z) => plan.land(x, z) + relief(x, z);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = xs[i], z = zs[j], k = j * nx + i;
    const y = L(x, z);
    pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
    const gx = (L(x + e, z) - L(x - e, z)) / (2 * e), gz = (L(x, z + e) - L(x, z - e)) / (2 * e);
    const n = [-gx, 1, -gz], l = Math.hypot(...n);
    nor[k * 3] = n[0] / l; nor[k * 3 + 1] = n[1] / l; nor[k * 3 + 2] = n[2] / l;
    // Silt under open water; peat where the reeds root; the drowned flags of the ward; dark rises far off.
    const reed = reediness(x, z), d = fortDistance(x, z), far = smooth(320, 520, Math.hypot(x, z));
    // A tint over the photographed mud and turf. Under the water it is seen through a brown tea, so it goes dark within a hand's depth.
    let c = [1, 1, 1];
    c = c.map((v, q) => v + ([0.92, 0.98, 0.82][q] - v) * reed);
    if (d <= 0) c = c.map((v, q) => v + ([1.12, 1.14, 1.06][q] - v) * 0.55);
    // The rises are wooded: the ground under the trees is leaf mould.
    c = c.map((v, q) => v + ([0.52, 0.50, 0.40][q] - v) * far);
    const rl = relief(x, z), fade = reliefFade(x, z);
    if (fade > 0) { const t = Math.max(-1, Math.min(1, rl / 7)); c = c.map(v => v * (1 + 0.22 * t * fade)); }
    c = c.map(v => v * (1 - 0.72 * (1 - smooth(WATER - 0.7, WATER - 0.05, y))));
    const m = 0.9 + 0.2 * fbm(x * 0.21 + 11, z * 0.21 - 5, 3);
    for (let q = 0; q < 3; q++) col[k * 3 + q] = c[q] * m;
    uv[k * 2] = x / 6; uv[k * 2 + 1] = z / 6;
  }
  const idx = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2;
    if (inHole(cx, cz)) continue;
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

/** How much of the far rises' relief a point gets: none within 330 m of the fort's centre, all of it from 470 m. */
function reliefFade(x, z) { return smooth(330, 470, Math.hypot(x, z)); }

/**
 * THE FAR RISES' RELIEF, drawn only (the realism pass). Spurs and gullies running down the rises' fall line (toward
 * the swamp), broad swells, and a fine lumpiness where the woods stand. Ridged noise: the spurs are sharp, the
 * gullies rounded. Metres, up to about ±9.
 */
export function relief(x, z) {
  const f = reliefFade(x, z);
  if (f <= 0) return 0;
  const r = Math.hypot(x, z), a = Math.atan2(z, x);
  // Gullies run radially: noise sampled round a circle (no seam) and only slowly along the radius, so its ridges run
  // down the slope, about 17 m apart at 500 m out.
  const v = r * 0.004;
  const ridge = 1 - Math.abs(fbm(Math.cos(a) * 30 + v, Math.sin(a) * 30 - v * 0.7, 4) * 2 - 1);
  const swell = fbm(x * 0.004 + 3, z * 0.004 - 8, 3) - 0.5;
  const lump = fbm(x * 0.05, z * 0.05, 2) - 0.5;
  return f * (ridge * ridge * 9 - 3.5 + swell * 10 + lump * 1.6);
}

/* ================================================================== the water */

/** The structures the water is cut away over: those hollow below the water (the cistern heads, the gatehouse). */
export function dryRects(plan) {
  return plan.structures().filter(s => s.kind === 'cistern' || s.kind === 'gatehouse').flatMap(s => (s.parts || [s.rect]));
}

/** The twin cell beside room 3: sunk 2 m deeper than the room, still full to a hand over the room's floor. */
export const TWIN = { floor: -2.0, water: 0.25, parapet: 1.1 };

/** Water drawn inside a dry structure: `[x0, x1, z0, z1, y]`. */
export function innerWater(plan) {
  const out = [];
  const gh = plan.structures().find(s => s.kind === 'gatehouse');
  if (gh) out.push([9, 15, gh.rect[2], gh.rect[3], WATER]);
  const twin = plan.structures().find(s => s.twin);
  if (twin) { const lv = ROOMS.find(r => r.id === twin.room).level; out.push([twin.twin[0], twin.twin[1], twin.twin[2], twin.twin[3], lv + TWIN.water]); }
  return out;
}

/**
 * The swamp's water: one sheet at `WATER`, on a grid of the dry rectangles' edges, with every cell inside one left out.
 * `inner`: instead, only the water held at a level of its own (the twin cell's), which the swamp's mirror cannot show.
 */
export function buildWaterGeometry(plan, { inner = false } = {}) {
  const dry = dryRects(plan);
  const xs = new Set([-700, 700]), zs = new Set([-700, 700]);
  for (const r of dry) { xs.add(r[0]); xs.add(r[1]); zs.add(r[2]); zs.add(r[3]); }
  for (let v = -200; v <= 200; v += 40) { xs.add(v); zs.add(v); }
  const X = [...xs].sort((a, b) => a - b), Z = [...zs].sort((a, b) => a - b);
  const pos = [], uv = [], idx = [];
  if (!inner) for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < X.length - 1; i++) {
    const cx = (X[i] + X[i + 1]) / 2, cz = (Z[j] + Z[j + 1]) / 2;
    if (dry.some(r => cx > r[0] && cx < r[1] && cz > r[2] && cz < r[3])) continue;
    const base = pos.length / 3;
    for (const [x, z] of [[X[i], Z[j]], [X[i + 1], Z[j]], [X[i], Z[j + 1]], [X[i + 1], Z[j + 1]]]) { pos.push(x, WATER, z); uv.push(x / 9, z / 9); }
    idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
  }
  // The water held inside: the gate channel under the passage's deck, and the twin cell beside room 3 to its old line.
  for (const [x0, x1, z0, z1, y] of innerWater(plan)) {
    if ((y === WATER) === inner) continue;
    const base = pos.length / 3;
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { pos.push(x, y, z); uv.push(x / 9, z / 9); }
    idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

/* ================================================================== the boardwalks */

/** The plank deck's thickness, the fascia's depth under it, how far apart the piles stand. */
export const PLANK = 0.12;
const FASCIA = 0.42;
const PILE_STEP = 2.4;
const RAIL = { h: 1.02, mid: 0.55, post: 0.12 };

/**
 * Every boardwalk: the plank top (sloped on a ramp), its fascia along the closed sides, a pair of piles every few metres
 * down each closed side into the bed, and a handrail on posts. Material keys: plank, timber, pile, rail.
 * The deck's planks run across the line of travel.
 */
export function buildDecks(plan) {
  const G = { plank: [], timber: [], pile: [], rail: [] };
  // Every part faces out over the water (the gate passage's deck too: its piles stand in the channel's water).
  const put = (k, g, o = {}) => G[k].push(finish(g, { out: 1, ...o }));
  const rnd = makeRng(hashStr('vd-decks'));
  const decks = [...plan.openVols, plan.byId.get('gate')];
  for (const v of decks) {
    const r = v.rect, f = v.floor;
    const graded = f.y1 !== undefined && f.y1 !== f.y0;
    const sx = r.maxX - r.minX, sz = r.maxZ - r.minZ;
    const alongX = f.axis ? f.axis === 'x' : sx >= sz;
    // THE BOARDS, one by one across the line of travel: each cut from one of the sheet's sixteen, a few millimetres off its neighbours in height
    // and line, one here and there newer and paler. A deck wider than a board is laid in runs that break joint.
    const [a, b, c0, c1] = alongX ? [r.minX, r.maxX, r.minZ, r.maxZ] : [r.minZ, r.maxZ, r.minX, r.maxX];
    const rise = graded ? f.y1 - f.y0 : 0, ang = Math.atan2(rise, b - a), slope = Math.hypot(b - a, rise);
    const n = Math.max(1, Math.round(slope / 0.198)), pitch = slope / n;
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) / n, at = a + (b - a) * s, y = f.y0 + rise * s;
      const cuts = [c0];
      if (c1 - c0 > 4.2) { let u = c0 + (0.35 + 0.65 * rnd()) * 3.4; while (u < c1 - 0.6) { cuts.push(u); u += 2.6 + rnd() * 1.2; } }
      cuts.push(c1);
      for (let q = 0; q < cuts.length - 1; q++) {
        const len = cuts[q + 1] - cuts[q] - (q < cuts.length - 2 ? 0.006 : 0), mid = cuts[q] + len / 2;
        const fresh = rnd() < 0.045, tone = fresh ? 1.45 : 0.82 + rnd() * 0.36;
        const g = board(pitch - 0.005 - rnd() * 0.007, len, PLANK * 0.5, Math.floor(rnd() * SHEET), rnd(), tone, 0.001 + rnd() * 0.003);
        if (rnd() < 0.5) g.rotateY(Math.PI);
        g.rotateZ((rnd() - 0.5) * 0.02); g.rotateX((rnd() - 0.5) * 0.0016);
        g.translate(0, -rnd() * 0.004 - (graded ? 0 : 0.001), 0);
        // The board's own x runs along the walk; tilt it with the ramp, then turn the walk to lie along x or z.
        if (graded) g.rotateZ(ang);
        g.rotateY((rnd() - 0.5) * 0.006);
        if (alongX) g.translate(at, y, mid); else { g.rotateY(-Math.PI / 2); g.translate(mid, y, at); }
        put('plank', g, { keepUV: true });
      }
    }
    // The bearers the boards are nailed to, one a hand in from each side and one up the middle of a wide walk.
    const wide = c1 - c0, rows = Math.max(2, Math.round(wide / 1.7) + 1);
    for (let q = 0; q < rows; q++) {
      const u = c0 + 0.16 + (wide - 0.32) * q / (rows - 1);
      for (const [s0, s1] of pieces(a, b, [], 6)) {
        const len = Math.hypot(s1 - s0, rise * (s1 - s0) / (b - a)), y = f.y0 + rise * ((s0 + s1) / 2 - a) / (b - a) - PLANK * 0.5 - 0.105;
        const g = chamferBoxGeometry(alongX ? len : 0.1, 0.19, alongX ? 0.1 : len, 0.008);
        if (alongX) g.rotateZ(ang); else g.rotateX(-ang);
        g.translate(alongX ? (s0 + s1) / 2 : u, y, alongX ? u : (s0 + s1) / 2);
        put('timber', grainAlong(g, alongX ? new THREE.Vector3(Math.cos(ang), Math.sin(ang), 0) : new THREE.Vector3(0, Math.sin(ang), Math.cos(ang)), rnd() * 4, 0.6), { keepUV: true });
      }
    }
  }
  // The closed sides: fascia, piles, rail. Each wall segment of a deck volume is a closed side.
  const yAt = (v, x, z) => plan.work.floorOf(v, x, z);
  for (const w of plan.work.walls) {
    const v = plan.byId.get(w.volume);
    if (v.kind !== 'deck' && v.kind !== 'gate') continue;
    const alongX = w.side === 'minZ' || w.side === 'maxZ';
    const out = -(w.dirX + w.dirZ);       // which way is outward along the side's normal axis
    const L = w.to - w.from;
    const n = v.floor.y1 !== undefined && v.floor.y1 !== v.floor.y0 ? 0 : Math.max(1, Math.round(L / 2));
    const at = s => (alongX ? [s, w.plane] : [w.plane, s]);
    for (let i = 0; i < n; i++) {
      const s0 = w.from + L * i / n, s1 = w.from + L * (i + 1) / n;
      const [x0, z0] = at(s0), [x1, z1] = at(s1);
      const y0 = yAt(v, Math.min(Math.max(x0, v.rect.minX), v.rect.maxX - 1e-6), Math.min(Math.max(z0, v.rect.minZ), v.rect.maxZ - 1e-6));
      const y1 = yAt(v, Math.min(Math.max(x1, v.rect.minX), v.rect.maxX - 1e-6), Math.min(Math.max(z1, v.rect.minZ), v.rect.maxZ - 1e-6));
      const y = Math.max(y0, y1);
      // The fascia: a deep edge board hiding the step from the deck to the water.
      const p0 = w.plane + (out > 0 ? 0 : -0.08), p1 = w.plane + (out > 0 ? 0.08 : 0);
      // In two boards, one over the other, so its joint is seen.
      const bot = Math.min(y0, y1) - PLANK - FASCIA, mid = bot + (y + 0.02 - bot) * (0.44 + rnd() * 0.1);
      for (const [ya, yb] of [[bot, mid - 0.006], [mid + 0.006, y + 0.02 - rnd() * 0.012]]) {
        const g = alongX ? span(s0 + 0.004, s1 - 0.004, ya, yb, p0, p1) : span(p0, p1, ya, yb, s0 + 0.004, s1 - 0.004);
        put('timber', grainAlong(g, alongX ? XX : ZZ, rnd() * 4, 0.75 + rnd() * 0.4), { keepUV: true });
      }
    }
    if (!n) {
      // Up a ramp: long boards laid to its slope, two deep.
      const inn = q => Math.min(Math.max(q, (alongX ? v.rect.minX : v.rect.minZ) + 1e-6), (alongX ? v.rect.maxX : v.rect.maxZ) - 1e-6), mid = alongX ? (v.rect.minZ + v.rect.maxZ) / 2 : (v.rect.minX + v.rect.maxX) / 2;
      const hgt = q => (alongX ? yAt(v, inn(q), mid) : yAt(v, mid, inn(q))), m = Math.max(1, Math.round(L / 3.4));
      for (let i = 0; i < m; i++) {
        const s0 = w.from + L * i / m, s1 = w.from + L * (i + 1) / m, y0 = hgt(s0), y1 = hgt(s1), ang = Math.atan2(y1 - y0, s1 - s0), len = Math.hypot(s1 - s0, y1 - y0);
        for (const [lo, hi] of [[-PLANK - FASCIA, -0.27], [-0.258, 0.02 - rnd() * 0.012]]) {
          const g = chamferBoxGeometry(alongX ? len - 0.008 : 0.08, hi - lo, alongX ? 0.08 : len - 0.008, 0.01);
          g.translate(0, (lo + hi) / 2, 0);
          if (alongX) g.rotateZ(ang); else g.rotateX(-ang);
          const p = w.plane + out * 0.04;
          g.translate(alongX ? (s0 + s1) / 2 : p, (y0 + y1) / 2, alongX ? p : (s0 + s1) / 2);
          put('timber', grainAlong(g, alongX ? new THREE.Vector3(Math.cos(ang), Math.sin(ang), 0) : new THREE.Vector3(0, Math.sin(ang), Math.cos(ang)), rnd() * 4, 0.75 + rnd() * 0.4), { keepUV: true });
        }
      }
    }
    // Posts and rails: a post every ~2 m, its arrises eased, each standing a hair off true;
    // a flat handrail board on top and a narrower mid rail.
    const np = Math.max(1, Math.round(L / 2.2));
    const pp = w.plane + out * 0.06;
    for (let i = 0; i <= np; i++) {
      const s = w.from + L * i / np;
      const [x, z] = at(s);
      const y = yAt(v, Math.min(Math.max(x, v.rect.minX), v.rect.maxX - 1e-6), Math.min(Math.max(z, v.rect.minZ), v.rect.maxZ - 1e-6));
      const ph = RAIL.h + 0.06;
      const geo = chamferBoxGeometry(RAIL.post, ph, RAIL.post, 0.018);
      geo.translate(0, ph / 2, 0);
      geo.rotateX((rnd() - 0.5) * 0.02);
      geo.rotateZ((rnd() - 0.5) * 0.02);
      geo.translate(alongX ? s : pp, y, alongX ? pp : s);
      put('rail', grainAlong(geo, UP, rnd() * 4, 0.75 + rnd() * 0.45), { keepUV: true });
    }
    for (const [h, rh, rw] of [[RAIL.mid, 0.06, 0.05], [RAIL.h + 0.01, 0.05, 0.13]]) {
      const [xa, za] = at(w.from), [xb, zb] = at(w.to);
      const ya = yAt(v, Math.min(Math.max(xa, v.rect.minX), v.rect.maxX - 1e-6), Math.min(Math.max(za, v.rect.minZ), v.rect.maxZ - 1e-6));
      const yb = yAt(v, Math.min(Math.max(xb, v.rect.minX), v.rect.maxX - 1e-6), Math.min(Math.max(zb, v.rect.minZ), v.rect.maxZ - 1e-6));
      const len = Math.hypot(L, yb - ya), ang = Math.atan2(yb - ya, L);
      const geo = alongX ? chamferBoxGeometry(len, rh, rw, 0.01) : chamferBoxGeometry(rw, rh, len, 0.01);
      if (alongX) geo.rotateZ(ang); else geo.rotateX(-ang);
      geo.translate(alongX ? (w.from + w.to) / 2 : pp, (ya + yb) / 2 + h, alongX ? pp : (w.from + w.to) / 2);
      const dir = alongX ? new THREE.Vector3(Math.cos(ang), Math.sin(ang), 0) : new THREE.Vector3(0, Math.sin(ang), Math.cos(ang));
      put('rail', grainAlong(geo, dir, rnd() * 4, 0.8 + rnd() * 0.4), { keepUV: true });
    }
    // Piles: down from under the fascia into the bed, every PILE_STEP; driven by hand, so each leans a little and no
    // two are the same girth.
    const nk = Math.max(1, Math.round(L / PILE_STEP));
    for (let i = 0; i <= nk; i++) {
      const s = w.from + L * i / nk;
      const [x, z] = at(s);
      const px = alongX ? x : w.plane - out * 0.18, pz = alongX ? w.plane - out * 0.18 : z;
      const y = yAt(v, Math.min(Math.max(px, v.rect.minX), v.rect.maxX - 1e-6), Math.min(Math.max(pz, v.rect.minZ), v.rect.maxZ - 1e-6));
      const bed = plan.land(px, pz) - 0.4;
      const h = y - PLANK - 0.05 - bed;
      if (h < 0.3) continue;
      put('pile', pile(px, pz, bed, h, rnd), { keepUV: true });
    }
  }
  // The piles under the middle of a broad deck (the stage, the pump stage, the junctions), in a grid.
  for (const v of decks) {
    const r = v.rect;
    if (v.floor.y1 !== undefined) {
      // A ramp stands on trestles: a cross beam and two legs every 2.4 m along it.
      const alongX = v.floor.axis === 'x';
      const L = alongX ? r.maxX - r.minX : r.maxZ - r.minZ;
      const n = Math.max(1, Math.round(L / 2.4));
      for (let i = 1; i < n; i++) {
        const s = (alongX ? r.minX : r.minZ) + L * i / n;
        const x = alongX ? s : (r.minX + r.maxX) / 2, z = alongX ? (r.minZ + r.maxZ) / 2 : s;
        const y = plan.work.floorOf(v, x, z) - PLANK;
        if (y - plan.land(x, z) < 0.8) continue;
        const g = alongX ? span(s - 0.11, s + 0.11, y - 0.42, y - 0.18, r.minZ + 0.2, r.maxZ - 0.2) : span(r.minX + 0.2, r.maxX - 0.2, y - 0.42, y - 0.18, s - 0.11, s + 0.11);
        put('timber', grainAlong(g, alongX ? ZZ : XX, rnd() * 4, 0.7), { keepUV: true });
      }
      continue;
    }
    const sx = r.maxX - r.minX, sz = r.maxZ - r.minZ;
    if (sx < 5 && sz < 5) continue;
    for (let x = r.minX + 2.4; x < r.maxX - 1.2; x += 3.2) for (let z = r.minZ + 2.4; z < r.maxZ - 1.2; z += 3.2) {
      const bed = plan.land(x, z) - 0.4, h = v.floor.y0 - PLANK - 0.05 - bed;
      if (h < 0.3) continue;
      put('pile', pile(x, z, bed, h, rnd, 0.16), { keepUV: true });
    }
  }
  return G;
}

/** A round timber pile from the bed up `h`: tapering, of its own girth, leaning by up to a degree and a half. */
function pile(x, z, bed, h, rnd, r = 0.14) {
  const rr = r * (0.85 + rnd() * 0.3);
  const geo = turnedGeometry(rr * 0.92, rr, h, 8, { open: true });
  geo.translate(0, h / 2, 0);
  geo.rotateX((rnd() - 0.5) * 0.05);
  geo.rotateZ((rnd() - 0.5) * 0.05);
  geo.rotateY(rnd() * Math.PI);
  // Round timber: the grain runs up the pile (it is laid before the pile is moved into place, so it follows its lean).
  grainAlong(geo, UP, rnd() * 4, 0.7 + rnd() * 0.4);
  geo.translate(x, bed, z);
  return geo;
}

/* ================================================================== the masonry */

const MERLON = { w: 1.2, gap: 0.9, h: 0.9 };

/**
 * Crenellations along the top of a wall: merlons on a parapet `t` thick, from `a` to `b` along `axis` at `p0..p1`.
 * Each merlon is its own block, a few centimetres off its neighbours in height and width, and one in six has lost a
 * corner course to the weather.
 */
function battlements(put, axis, a, b, p0, p1, y) {
  const step = MERLON.w + MERLON.gap;
  const n = Math.floor((b - a) / step);
  const off = a + (b - a - n * step + MERLON.gap) / 2;
  const rnd = makeRng(hashStr(`vd-merlon:${axis}:${a.toFixed(2)}:${p0.toFixed(2)}:${y.toFixed(2)}`));
  const put1 = (u0, u1, y0, y1, q0 = p0, q1 = p1) => put('cap', worn(axis === 'x' ? span(u0, u1, y0, y1, q0, q1) : span(q0, q1, y0, y1, u0, u1), 0.028, rnd));
  for (let i = 0; i < n; i++) {
    const shrink = rnd() * 0.05, top = y + MERLON.h + (rnd() - 0.5) * 0.08;
    const u0 = off + i * step + shrink, u1 = off + i * step + MERLON.w - shrink * (0.5 + rnd());
    if (rnd() < 0.17) {
      // Weathered: the top course gone from one end.
      const cut = 0.35 + rnd() * 0.3, keepLeft = rnd() < 0.5;
      put1(u0, u1, y, top - 0.32);
      put1(keepLeft ? u0 : u0 + cut, keepLeft ? u1 - cut : u1, top - 0.32, top - 0.02);
    } else {
      // Two courses and a coping stone a little wider than they are.
      const m = y + 0.42 + rnd() * 0.1;
      if (rnd() < 0.5) put1(u0, u1, y, m); else { const j = u0 + (u1 - u0) * (0.35 + rnd() * 0.3); put1(u0, j - 0.006, y, m); put1(j + 0.006, u1, y, m); }
      put1(u0 + rnd() * 0.02, u1 - rnd() * 0.02, m + 0.006, top - 0.17);
      put1(u0 - 0.035, u1 + 0.035, top - 0.165, top, p0 - 0.035, p1 + 0.035);
    }
  }
}

/** A roof's uvs in metres: across the sheets on u, down the fall on v (rain and verdigris run that way). */
function layRoof(g, f) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const [u, v] = f(p.getX(i), p.getZ(i)); uv[i * 2] = u; uv[i * 2 + 1] = v; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
/** Standing seams on a pitch laid flat (x across the sheets, z down the fall): one every half metre and a bit, from `span(x)`'s first z to its last. */
function seams(a, b, run, out) {
  const n = Math.round((b - a) / 0.56);
  for (let i = 0; i <= n; i++) {
    const x = a + (b - a) * i / n, [z0, z1] = run(x);
    if (z1 - z0 < 0.15) continue;
    const g = chamferBoxGeometry(0.028, 0.055, z1 - z0, 0.006);
    g.translate(x, 0.024, (z0 + z1) / 2);
    out(layRoof(g, (u, v) => [u, v]));
  }
}

/** A segmental barrel vault over a span, built of voussoir courses: `alongX` runs its axis along x. */
function barrel(put, key, alongX, a0, a1, c0, c1, spring, crown, th = 0.34, n = 20) {
  const half = (c1 - c0) / 2, mid = (c0 + c1) / 2, rise = crown - spring;
  const R = (half * half + rise * rise) / (2 * rise), cy = crown - R;
  const t0 = Math.asin(Math.min(1, half / R));
  put(key, arcShell(alongX, a0, a1, Array.from({ length: n + 1 }, (_, i) => {
    const t = -t0 + 2 * t0 * i / n;
    return [mid + Math.sin(t) * R, cy + Math.cos(t) * R, Math.sin(t), Math.cos(t)];
  }), th));
}

/**
 * A vault's shell from its curve: `line` is `[across, y, nx, ny]` points of the soffit with the way out of the curve at each, `th` the shell's
 * thickness, from a0 to a1 along the room. The soffit is one smooth surface; the ends and the springings are closed.
 */
function arcShell(alongX, a0, a1, line, th) {
  const pos = [], nor = [], idx = [];
  const V = (a, c, y, na, nc, ny) => { pos.push(...(alongX ? [a, y, c] : [c, y, a])); nor.push(...(alongX ? [na, ny, nc] : [nc, ny, na])); return pos.length / 3 - 1; };
  const P = new THREE.Vector3(), Q = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3();
  const at = (v, i) => v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  const quad = (p, q, r, s) => {
    // Wound to agree with the normals it was given.
    at(P, p); at(Q, q).sub(P); at(S, r).sub(P); Q.cross(S); N.set(nor[p * 3], nor[p * 3 + 1], nor[p * 3 + 2]);
    if (Q.dot(N) > 0) idx.push(p, q, r, p, r, s); else idx.push(p, r, q, p, s, r);
  };
  for (const [d, k] of [[0, -1], [th, 1]]) {
    const rows = line.map(([c, y, nc, ny]) => [a0, a1].map(a => V(a, c + nc * d, y + ny * d, 0, nc * k, ny * k)));
    for (let i = 0; i < rows.length - 1; i++) quad(rows[i][0], rows[i][1], rows[i + 1][1], rows[i + 1][0]);
  }
  for (const [a, k] of [[a0, -1], [a1, 1]]) for (let i = 0; i < line.length - 1; i++) {
    const [p, q] = [line[i], line[i + 1]];
    quad(V(a, p[0], p[1], k, 0, 0), V(a, q[0], q[1], k, 0, 0), V(a, q[0] + q[2] * th, q[1] + q[3] * th, k, 0, 0), V(a, p[0] + p[2] * th, p[1] + p[3] * th, k, 0, 0));
  }
  for (const [p, k] of [[line[0], -1], [line[line.length - 1], 1]]) {
    const nc = k * p[3], ny = -k * p[2];
    quad(V(a0, p[0], p[1], 0, nc, ny), V(a1, p[0], p[1], 0, nc, ny), V(a1, p[0] + p[2] * th, p[1] + p[3] * th, 0, nc, ny), V(a0, p[0] + p[2] * th, p[1] + p[3] * th, 0, nc, ny));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  g.setIndex(idx);
  return g;
}

/** How far the KERB of a pointed vault stands over its springing at `q` m from the axis (`h` the half span). */
export function pointedArc(q, h, rise, k = 1.5) {
  const yc = (rise * rise - h * h - 2 * h * k) / (2 * rise);
  const R = Math.hypot(h + k, yc);
  return yc + Math.sqrt(Math.max(0, R * R - (Math.abs(q) + k) ** 2));
}

/** The floor of the walk at a room's door side: what level the wall's opening starts at, and how high it reaches. */
function openingOf(plan, r) {
  const o = r.opening;
  const door = plan.byId.get(o.to);
  const lo = r.level;
  const hi = r.level + (door.kind === 'stair' ? 3.0 : DOOR.top);
  return { side: o.side, lo: o.lo, hi: o.hi, y0: lo, y1: hi };
}

/**
 * Every built body of the fort, as lists of geometries by material key. Keys: stone (fort masonry), coping (dressed
 * courses, lintels, merlons), brick (vaults), flags (floors), earth (the grass over a cistern), timber, roof (copper
 * sheet, gone green), slit (the dark of an arrow slit or a window).
 */
export function buildMasonry(plan) {
  const G = { stone: [], coping: [], cap: [], salted: [], brick: [], flags: [], earth: [], timber: [], roof: [], slit: [], rubble: [], iron: [] };
  INSIDE = [...plan.roofed.map(v => v.rect)];
  // A roof's timbers: the grain along each one's length (its longest side; a rafter hands its own).
  let logs = 0;
  const put = (k, g, o = {}) => {
    if (k === 'timber') {
      g.computeBoundingBox();
      const s = g.boundingBox.getSize(new THREE.Vector3());
      logs++;
      return G[k].push(finish(grainAlong(g, o.axis || (s.x >= s.y && s.x >= s.z ? XX : s.z >= s.y ? ZZ : UP), (logs * 0.618) % 4, 0.8 + ((logs * 0.37) % 1) * 0.35), { keepUV: true }));
    }
    return G[k].push(finish(g, o));
  };
  const S = plan.structures();
  for (const s of S) if (s.twin) INSIDE.push({ minX: s.twin[0], maxX: s.twin[1], minZ: s.twin[2], maxZ: s.twin[3] });
  const room = id => plan.roomById.get(id);
  const BASE = -2.8, wear = makeRng(hashStr('vd-wear'));
  // Nothing fallen may lie where a boardwalk or a room is.
  const clearOfWalk = (x, z, r) => !plan.volumes.some(v => x > v.rect.minX - r - 0.6 && x < v.rect.maxX + r + 0.6 && z > v.rect.minZ - r - 0.6 && z < v.rect.maxZ + r + 0.6);

  /* ---- the curtain: four walls with battlements, each broken down to the water in one length. */
  for (const s of S.filter(x => x.kind === 'curtain')) {
    const [x0, x1, z0, z1] = s.rect;
    const alongX = x1 - x0 > z1 - z0;
    const [a, b] = alongX ? [x0, x1] : [z0, z1];
    // Where the gatehouse and the towers stand in this wall, the wall is theirs.
    const own = S.filter(o => o.kind !== 'curtain' && o.kind !== 'cistern' && o.kind !== 'plinth' && o.kind !== 'keep')
      .filter(o => (alongX ? o.rect[2] <= z0 && o.rect[3] >= z1 && o.rect[0] < x1 && o.rect[1] > x0 : o.rect[0] <= x0 && o.rect[1] >= x1 && o.rect[2] < z1 && o.rect[3] > z0))
      .map(o => (alongX ? [o.rect[0], o.rect[1]] : [o.rect[2], o.rect[3]]));
    const gaps = [...own, ...s.breach];
    // A box across the wall's thickness (`d` out from both faces), and one across part of it.
    const box = (u0, u1, y0, y1, d = 0) => (alongX ? span(u0, u1, y0, y1, z0 - d, z1 + d) : span(x0 - d, x1 + d, y0, y1, u0, u1));
    const [p0, p1] = alongX ? [z0, z1] : [x0, x1];
    const box2 = (u0, u1, y0, y1, v0, v1) => (alongX ? span(u0, u1, y0, y1, v0, v1) : span(v0, v1, y0, y1, u0, u1));
    for (const [u0, u1] of pieces(a, b, gaps)) {
      put('stone', box(u0, u1, BASE, CURTAIN_TOP - 0.22));
      // The coping: separate dressed stones, each oversailing both faces by a few centimetres (a drip).
      stoneRun(put, 'cap', u0, u1, (s0, s1, dy, dp) => worn(box(s0, s1, CURTAIN_TOP - 0.24, CURTAIN_TOP + dy, 0.07 + dp), 0.022, wear), { seed: 11, min: 0.7, max: 1.5, jitter: 0.03 });
      // The plinth at the water: a footing course stepping out from both faces, its top a hand over the water.
      put('coping', box(u0 + 0.02, u1 - 0.02, BASE, WATER - 0.15, 0.32));
      put('coping', box(u0 + 0.02, u1 - 0.02, WATER - 0.15, WATER + 0.38, 0.16));
      // The battlements stand on the outer half of the wall's top.
      const outerP = alongX ? (z0 < FORT.minZ + 1 ? [z0, z0 + 0.7] : [z1 - 0.7, z1]) : (x0 < FORT.minX + 1 ? [x0, x0 + 0.7] : [x1 - 0.7, x1]);
      battlements(put, alongX ? 'x' : 'z', u0, u1, outerP[0], outerP[1], CURTAIN_TOP);
    }
    // A breach: the wall's stump a little out of the water, its broken ends stepped down in ragged courses, the fallen
    // stone lying in the water either side of it.
    for (const [b0, b1] of s.breach) {
      const rnd = makeRng(hashStr(`vd-breach:${b0.toFixed(1)}:${p0.toFixed(1)}`));
      put('stone', box(b0, b1, BASE, WATER + 0.2));
      for (let u = b0 + 2.6; u < b1 - 2.6; u += 0.6 + rnd() * 0.35) for (let v = 0; v < p1 - p0 - 0.2; v += 0.65 + rnd() * 0.45) {
        if (rnd() < 0.3) continue;
        put('cap', worn(box2(u, u + 0.45 + rnd() * 0.3, WATER + 0.12, WATER + 0.3 + rnd() * 0.3, p0 + v, p0 + v + 0.45 + rnd() * 0.25), 0.06, rnd, 0.5));
      }
      for (let k = 0; k < 4; k++) {
        const ya = WATER + 0.35 + (CURTAIN_TOP - WATER - 0.35) * k / 5 - (k ? 0 : 0.2);
        const y = WATER + 0.35 + (CURTAIN_TOP - WATER - 0.35) * (k + 1) / 5 + (rnd() - 0.5) * 0.12;
        const wa = 0.9 * (4 - k) + (rnd() - 0.5) * 0.5, wb = 0.9 * (4 - k) + (rnd() - 0.5) * 0.5;
        put('stone', box(b0, b0 + Math.max(0.4, wa), ya, y));
        put('stone', box(b1 - Math.max(0.4, wb), b1, ya, y));
        // The broken courses' own stones, lying where the wall let go: along each step's top and down its end, each a little out of true.
        for (const [e0, w, dir] of [[b0, Math.max(0.4, wa), 1], [b1, Math.max(0.4, wb), -1]]) {
          const next = 0.9 * (3 - k), T = p1 - p0;
          for (let u = Math.max(0, next - 0.2); u < w + 0.1; u += 0.55 + rnd() * 0.3) for (let v = 0; v < T - 0.3; v += 0.62 + rnd() * 0.5) {
            if (rnd() < 0.24) continue;
            const l = 0.42 + rnd() * 0.34, d = Math.min(0.5 + rnd() * 0.35, T - v + 0.1), h = 0.2 + rnd() * 0.2, c = e0 + dir * u;
            put('cap', worn(box2(c - l / 2, c + l / 2, y - 0.06, y - 0.06 + h, p0 + v - 0.05, p0 + v + d - 0.05), 0.05, rnd, 0.35));
          }
        }
      }
      for (let i = 0; i < 26; i++) {
        const u = b0 + 0.4 + rnd() * (b1 - b0 - 0.8), side = rnd() < 0.5 ? -1 : 1;
        const d = 0.5 + rnd() * 2.6, r = 0.2 + rnd() * rnd() * 0.75;
        const pq = side < 0 ? p0 - d : p1 + d;
        const [x, z] = alongX ? [u, pq] : [pq, u];
        const bed = plan.land(x, z);
        if (!clearOfWalk(x, z, r) || bed < WATER - 0.9) continue;
        put('rubble', fallenStone(x, Math.max(bed + r * 0.4, WATER - r * 0.35), z, r, rnd), { keepUV: true });
      }
    }
  }

  /* ---- the rooms, each in its own structure. */
  for (const s of S) {
    if (s.kind === 'tower') buildTower(plan, put, s, room(s.room), BASE);
    else if (s.kind === 'keep') buildKeep(plan, put, s, room(s.room));
    else if (s.kind === 'plinth') buildPlinth(plan, put, s, BASE);
    else if (s.kind === 'cistern') buildCistern(plan, put, s, room(s.room));
    else if (s.kind === 'gatehouse') buildGatehouse(plan, put, s, room('room-1'), BASE);
  }
  return G;
}

/** The four walls round a room rectangle, `t` thick, from `y0` to `y1`, with its door (or stair) opening. */
function roomWalls(plan, put, r, t, y0, y1, key = 'stone', { arcade = null } = {}) {
  const v = r.vol.rect, op = openingOf(plan, r);
  const gap = side => (op.side === side ? [[op.lo, op.hi, op.y0, op.y1]] : []);
  wall(put, key, 'x', v.minX - t, v.maxX + t, v.minZ - t, v.minZ, y0, y1, gap('minZ'));
  wall(put, key, 'x', v.minX - t, v.maxX + t, v.maxZ, v.maxZ + t, y0, y1, gap('maxZ'));
  if (arcade !== 'minX') wall(put, key, 'z', v.minZ, v.maxZ, v.minX - t, v.minX, y0, y1, gap('minX'));
  wall(put, key, 'z', v.minZ, v.maxZ, v.maxX, v.maxX + t, y0, y1, gap('maxX'));
}

/** Arrow loops up a tower's faces, one per face per storey: a dark slot in a frame of four dressed stones that stand a hand's breadth proud. */
function slits(put, x0, x1, z0, z1, ys) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rnd = makeRng(hashStr(`vd-slit:${x0}:${z0}`));
  for (const y of ys) for (const [ax, plane, dir, c] of [['x', z0, -1, cx], ['x', z1, 1, cx], ['z', x0, -1, cz], ['z', x1, 1, cz]]) {
    const at = (u0, u1, v0, v1, d0, d1) => { const a = plane + dir * d0, b = plane + dir * d1, lo = Math.min(a, b), hi = Math.max(a, b); return ax === 'x' ? span(u0, u1, v0, v1, lo, hi) : span(lo, hi, v0, v1, u0, u1); };
    put('slit', at(c - 0.09, c + 0.09, y, y + 1.3, -0.04, 0.012));
    // A cross slot for the bow.
    put('slit', at(c - 0.24, c + 0.24, y + 0.72, y + 0.86, -0.04, 0.012));
    for (const s of [-1, 1]) for (const [v0, v1, w] of [[y - 0.02, y + 0.715, 0.09], [y + 0.72, y + 0.86, 0.24], [y + 0.865, y + 1.32, 0.09]]) {
      const u0 = c + s * w, u1 = c + s * (0.36 + rnd() * 0.1);
      put('coping', worn(at(Math.min(u0, u1), Math.max(u0, u1), v0 + 0.004, v1 - 0.004, -0.05, 0.075), 0.008, rnd));
    }
    put('coping', worn(at(c - 0.5, c + 0.5, y + 1.325, y + 1.6, -0.05, 0.09), 0.012, rnd));
    put('coping', worn(at(c - 0.46, c + 0.46, y - 0.24, y - 0.025, -0.05, 0.12), 0.012, rnd));
  }
}

/** A tower: walls from the bed to its parapet, solid under the room's floor, the room's roof, storeys over it, a copper roof. */
function buildTower(plan, put, s, r, BASE) {
  const v = r.vol.rect, t = r.wall, L = r.level;
  const [x0, x1, z0, z1] = s.rect;
  roomWalls(plan, put, r, t, BASE, s.top);
  // Solid under the floor; the floor's flags.
  put('stone', span(v.minX, v.maxX, BASE, L - 0.2, v.minZ, v.maxZ));
  put('flags', sheer(v.minX, v.maxX, L - 0.2, L, v.minZ, v.maxZ));
  // A batter at the foot where the tower meets the water, and a string course at the room's ceiling.
  put('coping', battered(x0 - 0.45, x1 + 0.45, BASE, WATER + 0.7, z0 - 0.45, z1 + 0.45, 0.38));
  put('coping', span(x0 - 0.12, x1 + 0.12, L + r.top + 0.9, L + r.top + 1.2, z0 - 0.12, z1 + 0.12, 1.2));
  roomRoof(put, r);
  // The storeys above: a floor slab over the room's roof, and the top's coping.
  const ceil = L + r.top + 0.9;
  put('stone', span(v.minX, v.maxX, ceil, ceil + 0.4, v.minZ, v.maxZ));
  put('coping', span(x0 - 0.3, x1 + 0.3, s.top - 0.3, s.top, z0 - 0.3, z1 + 0.3, 1.2));
  // Its crown (the gallery, the turrets, the roof) is `works/crowns.js`'s: every tower wears its own.
  slits(put, x0, x1, z0, z1, [ceil + 1.0, ceil + 4.2].filter(y => y + 1.4 < s.top - 0.4));
  quoins(put, x0, x1, z0, z1, WATER + 0.7, s.top - 0.3);
}

/** Dressed cornerstones up the four corners of a block, long and short by turns, a finger proud of the rubble. */
function quoins(put, x0, x1, z0, z1, y0, y1) {
  const rnd = makeRng(hashStr(`vd-quoin:${x0}:${z0}`));
  for (const [x, sx] of [[x0, 1], [x1, -1]]) for (const [z, sz] of [[z0, 1], [z1, -1]]) {
    let y = y0, k = 0;
    while (y < y1 - 0.15) {
      const h = Math.min(0.3 + rnd() * 0.14, y1 - y), a = (k % 2 ? 0.78 : 0.42) + rnd() * 0.12, b = (k % 2 ? 0.42 : 0.78) + rnd() * 0.12, d = 0.028 + rnd() * 0.014;
      const X = [x - sx * d, x + sx * a].sort((p, q) => p - q), Z = [z - sz * d, z + sz * b].sort((p, q) => p - q);
      put('coping', worn(span(X[0], X[1], y + 0.004, y + h - 0.004, Z[0], Z[1]), 0.007, rnd));
      y += h; k++;
    }
  }
}

/** A pointed window in a wall's face: dark within, a moulded frame round it, a sill under it. `c` its middle along the wall, `y` its sill. */
function lancet(put, ax, plane, dir, c, y, w, h) {
  const outline = (hw, top, foot) => { const s = new THREE.Shape(); s.moveTo(-hw, foot); s.lineTo(hw, foot); s.lineTo(hw, top); s.quadraticCurveTo(hw, top + hw * 1.0, 0, top + hw * 1.75); s.quadraticCurveTo(-hw, top + hw * 1.0, -hw, top); s.closePath(); return s; };
  const stand = (g, d) => { g.translate(0, y, d); g.rotateY(ax === 'x' ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI / 2 : -Math.PI / 2)); g.translate(ax === 'x' ? c : plane, 0, ax === 'x' ? plane : c); return g; };
  put('slit', stand(new THREE.ShapeGeometry(outline(w / 2, h, 0), 6), 0.012));
  const frame = outline(w / 2 + 0.17, h, -0.02);
  frame.holes.push(outline(w / 2, h, 0));
  put('coping', stand(new THREE.ExtrudeGeometry(frame, { depth: 0.13, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.025, bevelSegments: 1, curveSegments: 6 }), -0.04));
  put('coping', stand(block(w + 0.62, 0.17, 0.3, 0, -0.1, 0.06), 0));
  // One mullion, with a bar across.
  put('coping', stand(block(0.075, h + w * 0.8, 0.07, 0, (h + w * 0.8) / 2, 0.035), 0));
  for (const q of [0.34, 0.68]) put('iron', stand(block(w, 0.025, 0.02, 0, h * q, 0.03, 0), 0));
}

/** The keep's plinth: a battered masonry platform out of the water, its top at the hall's floor, a parapet round it. */
function buildPlinth(plan, put, s, BASE) {
  const [x0, x1, z0, z1] = s.rect, top = s.top;
  // In three courses, each stepped in, so the faces batter.
  const steps = [[BASE, WATER + 0.8, 0.9], [WATER + 0.8, top - 1.8, 0.45], [top - 1.8, top, 0]];
  steps[2][1] -= 0.014;   // under the hall's flags, not in their face
  for (const [y0, y1, d] of steps) put('stone', d > 0.5 ? battered(x0 - d, x1 + d, y0, y1, z0 - d, z1 + d, 0.35) : span(x0 - d, x1 + d, y0, y1, z0 - d, z1 + d));
  put('flags', span(x0, x1, top - 0.03, top - 0.012, z0, z1, 1.8));
}

/** The keep: the hall's walls on the plinth, its timber roof on trusses (the hall's own roof), copper over it. */
function buildKeep(plan, put, s, r) {
  const v = r.vol.rect, t = r.wall, L = r.level;
  const eave = L + r.top + 0.5;
  roomWalls(plan, put, r, t, L - 0.3, eave);
  put('flags', sheer(v.minX, v.maxX, L - 0.2, L, v.minZ, v.maxZ));
  const [x0, x1, z0, z1] = s.rect;
  const door = openingOf(plan, r);
  band(put, 'coping', s.rect, 0.15, eave - 0.3, eave);
  band(put, 'coping', s.rect, 0.1, L - 0.3, L + 0.5, { gaps: [[door.side, door.lo - 0.05, door.hi + 0.05]] });
  roomRoof(put, r);
  // The roof: two copper pitches along x, gables in the walls' plane.
  const ridge = eave + 4.2, mz = (z0 + z1) / 2, halfW = (z1 - z0) / 2 + 0.5, rise = ridge - eave;
  const ang = Math.atan2(rise, halfW), len = Math.hypot(halfW, rise);
  for (const sgn of [-1, 1]) {
    const wide = x1 - x0 + 1.0, cx = (x0 + x1) / 2;
    const geo = block(wide, 0.12, len, 0, 0, 0, 1.8);
    layRoof(geo, (x, z) => [x, z]);
    const lay = g => { g.rotateX(sgn * ang); g.translate(cx, (eave + ridge) / 2 + 0.06, mz + sgn * halfW / 2); put('roof', g, { keepUV: true }); };
    lay(geo);
    // Boarded underneath, on rafters.
    const under = (g, y) => { const m = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(1, 0, 0), sgn * ang); g.translate(0, y, 0); g.rotateX(sgn * ang); g.translate(cx, (eave + ridge) / 2 + 0.06, mz + sgn * halfW / 2); return m; };
    { const g = block(x1 - x0 - 2 * t, 0.04, len - 0.9, 0, 0, 0, 0); const m = under(g, -0.09); put('timber', g, { axis: m }); }
    for (let x = -(x1 - x0) / 2 + t + 0.3; x < (x1 - x0) / 2 - t; x += 0.62) { const g = block(0.09, 0.14, len - 0.9, x, 0, 0); const m = under(g, -0.18); put('timber', g, { axis: m }); }
    seams(-wide / 2 + 0.3, wide / 2 - 0.3, () => [-len / 2, len / 2], g => { g.translate(0, 0.06, 0); lay(g); });
  }
  for (const gx of [x0, x1 - t]) {
    const steps = 6;
    for (let i = 0; i < steps; i++) {
      const y0 = eave + rise * i / steps, y1 = eave + rise * (i + 1) / steps, hw = (halfW - 0.5) * (1 - (i + 1) / steps) + 0.1;
      put('stone', span(gx, gx + t, y0, y1, mz - hw, mz + hw));
    }
  }
  put('coping', span(x0 - 0.5, x1 + 0.5, ridge - 0.15, ridge + 0.1, mz - 0.15, mz + 0.15, 1));
  quoins(put, x0, x1, z0, z1, L + 0.5, eave - 0.3);
  // The hall's windows between flat buttresses, on the three sides the ramp does not climb.
  for (const [plane, dir] of [[z0, -1], [z1, 1]]) {
    for (const f of [0.2, 0.5, 0.8]) lancet(put, 'x', plane, dir, x0 + (x1 - x0) * f, L + 2.4, 0.95, 2.1);
    for (const f of [0.35, 0.65]) { const c = x0 + (x1 - x0) * f; put('coping', span(c - 0.45, c + 0.45, L + 0.5, eave - 1.1, Math.min(plane, plane + dir * 0.34), Math.max(plane, plane + dir * 0.34))); }
  }
  for (const f of [0.3, 0.7]) lancet(put, 'z', x1, 1, z0 + (z1 - z0) * f, L + 2.4, 0.95, 2.1);
  lancet(put, 'z', x1, 1, (z0 + z1) / 2, eave + 0.7, 0.7, 1.1);
}

/** A cistern head: walls round the room (and the twin cell, and the stair), the room's roof, the earth bank over all. */
function buildCistern(plan, put, s, r) {
  const v = r.vol.rect, t = r.wall, L = r.level, top = s.top;
  // Two of the cisterns held salt water: it crusted their walls to the old line.
  const salted = r.shell === 'pillars' || r.shell === 'coffered';
  roomWalls(plan, put, r, t, L - 0.5, top, salted ? 'salted' : 'stone', { arcade: s.twin ? 'minX' : null });
  put('flags', sheer(v.minX, v.maxX, L - 0.2, L, v.minZ, v.maxZ));
  put('stone', span(v.minX - (s.twin ? 0 : t), v.maxX + t, L - 0.6, L - 0.2, v.minZ - t, v.maxZ + t));
  roomRoof(put, r);
  // The vault's back filled to the bank: a slab over the room under the earth.
  const crown = L + r.top + ({ pillars: 0.35, coffered: 0.35, arches: 0.5, cloister: 0.3, jack: 0.35 }[r.shell] ?? 0.1);
  put('stone', span(v.minX - 0.01, v.maxX + 0.01, crown + VAULT_T * 0.5, top - 0.5, v.minZ - 0.01, v.maxZ + 0.01));
  // The stair: its two side walls and the far wall, the vaulted roof stepping down with it, its floor in steps.
  const st = plan.byId.get(s.stair), q = st.rect, f = st.floor;
  const alongX = f.axis === 'x';
  const head = st.openings.find(o => o.to !== r.id).side;
  const yAt = u => plan.work.floorOf(st, alongX ? u : (q.minX + q.maxX) / 2, alongX ? (q.minZ + q.maxZ) / 2 : u);
  const [a, b] = alongX ? [q.minX, q.maxX] : [q.minZ, q.maxZ];
  const n = Math.max(4, Math.round((b - a) / 0.5));
  for (let i = 0; i < n; i++) {
    const u0 = a + (b - a) * i / n, u1 = a + (b - a) * (i + 1) / n;
    const y = Math.max(yAt(u0 + 0.01), yAt(u1 - 0.01));
    // A step: its tread at the higher of its two ends, so the walk's graded floor never stands above it.
    if (alongX) put('flags', span(u0, u1, L - 0.6, y, q.minZ, q.maxZ, 1.2));
    else put('flags', span(q.minX, q.maxX, L - 0.6, y, u0, u1, 1.2));
    const roofY = Math.min(y, Math.max(yAt(u0), yAt(u1))) + 3.0;
    if (alongX) { put('brick', span(u0, u1, roofY, roofY + 0.35, q.minZ - 0.8, q.maxZ + 0.8)); put('stone', span(u0, u1, roofY + 0.35, top, q.minZ - 0.8, q.maxZ + 0.8)); }
    else { put('brick', span(q.minX - 0.8, q.maxX + 0.8, roofY, roofY + 0.35, u0, u1)); put('stone', span(q.minX - 0.8, q.maxX + 0.8, roofY + 0.35, top, u0, u1)); }
  }
  const sideA = alongX ? ['z', a, b, q.minZ - 0.8, q.minZ] : ['x', a, b, q.minX - 0.8, q.minX];
  const sideB = alongX ? ['z', a, b, q.maxZ, q.maxZ + 0.8] : ['x', a, b, q.maxX, q.maxX + 0.8];
  for (const [ax, u0, u1, p0, p1] of [sideA, sideB]) {
    if (ax === 'z') put('stone', span(u0, u1, L - 0.6, top, p0, p1));
    else put('stone', span(p0, p1, L - 0.6, top, u0, u1));
  }
  // The stair's head: a stone frame round the opening onto the deck.
  const hy = DECK + 3.0;
  if (head === 'minZ' || head === 'maxZ') {
    const z = head === 'minZ' ? q.minZ : q.maxZ, d = head === 'minZ' ? -0.3 : 0.3;
    put('coping', span(q.minX - 0.8, q.maxX + 0.8, hy, top + 0.2, Math.min(z, z + d), Math.max(z, z + d), 1.2));
    for (const x of [q.minX - 0.8, q.maxX]) put('coping', span(x, x + 0.8, DECK - 0.6, hy, Math.min(z, z + d), Math.max(z, z + d), 1.2));
  } else {
    const x = head === 'minX' ? q.minX : q.maxX, d = head === 'minX' ? -0.3 : 0.3;
    put('coping', span(Math.min(x, x + d), Math.max(x, x + d), hy, top + 0.2, q.minZ - 0.8, q.maxZ + 0.8, 1.2));
    for (const z of [q.minZ - 0.8, q.maxZ]) put('coping', span(Math.min(x, x + d), Math.max(x, x + d), DECK - 0.6, hy, z, z + 0.8, 1.2));
  }
  // The twin cell beside room 3: its walls, its own vault, its floor 2 m under the room's; its water is the world's. The wall
  // it shares with the room is an ARCADE: a parapet holding the water, piers, arches over the openings, wall up to the vaults.
  if (s.twin) {
    const [tx0, tx1, tz0, tz1] = s.twin;
    const fl = L + TWIN.floor;
    wall(put, 'stone', 'x', tx0 - t, tx1, tz0 - t, tz0, fl - 0.4, top);
    wall(put, 'stone', 'x', tx0 - t, tx1, tz1, tz1 + t, fl - 0.4, top);
    wall(put, 'stone', 'z', tz0, tz1, tx0 - t, tx0, fl - 0.4, top);
    put('flags', span(tx0, tx1, fl - 0.4, fl, tz0, tz1, 1.8));
    barrel(put, 'brick', false, tz0, tz1, tx0, tx1, L + 3.0, L + r.top);
    put('stone', span(tx0 - 0.01, tx1 + 0.01, L + r.top + 0.1 + VAULT_T * 0.5, top - 0.5, tz0, tz1));
    // The arcade in the plane between them (x from tx1 to the room's minX).
    const ax0 = tx1, ax1 = v.minX;
    put('stone', span(ax0, ax1, fl - 0.4, L + TWIN.parapet, v.minZ, v.maxZ));
    put('coping', span(ax0 - 0.05, ax1 + 0.05, L + TWIN.parapet, L + TWIN.parapet + 0.12, v.minZ, v.maxZ, 1.2));
    const bays = 4, bw = (v.maxZ - v.minZ) / bays, pw = 0.9;
    for (let i = 0; i <= bays; i++) {
      const z = v.minZ + bw * i;
      const z0 = Math.max(v.minZ, z - pw / 2), z1 = Math.min(v.maxZ, z + pw / 2);
      put('coping', span(ax0, ax1, L + TWIN.parapet + 0.12, L + 3.0, z0, z1, 1.2));
    }
    for (let i = 0; i < bays; i++) {
      // A segmental arch over the bay, in five voussoirs, and the wall over it up to the vaults.
      const za = v.minZ + bw * i + pw / 2, zb = v.minZ + bw * (i + 1) - pw / 2, half = (zb - za) / 2, mid = (za + zb) / 2;
      const spring = L + 3.0, rise = 0.6, R = (half * half + rise * rise) / (2 * rise), cy = spring + rise - R, t0 = Math.asin(half / R);
      for (let q = 0; q < 5; q++) {
        const th = -t0 + 2 * t0 * (q + 0.5) / 5, chord = 2 * R * Math.sin(t0 / 5) + 0.03;
        const geo = block(ax1 - ax0, 0.35, chord, 0, 0, 0, 1.2);
        geo.rotateX(th);
        geo.translate((ax0 + ax1) / 2, cy + Math.cos(th) * (R + 0.17), mid + Math.sin(th) * (R + 0.17));
        put('coping', geo);
      }
      put('stone', span(ax0, ax1, spring + rise + 0.35, L + r.top, za, zb));
    }
  }
  // The earth bank over the whole head: a turf cap with sloping sides, and the coping round its foot.
  for (const p of s.parts) {
    const [px0, px1, pz0, pz1] = p;
    put('earth', mound(px0 + 0.12, px1 - 0.12, pz0 + 0.12, pz1 - 0.12, top - 0.32, 0.62));
  }
  const rim = makeRng(hashStr(`vd-rim:${s.id}`));
  for (const p of s.parts) {
    const [px0, px1, pz0, pz1] = p;
    for (const [a0, a1, b0, b1] of [[px0, px1, pz0, pz0 + 0.25], [px0, px1, pz1 - 0.25, pz1], [px0, px0 + 0.25, pz0, pz1], [px1 - 0.25, px1, pz0, pz1]]) stoneRun(put, 'cap', a1 - a0 > b1 - b0 ? a0 : b0, a1 - a0 > b1 - b0 ? a1 : b1, (s0, s1, dy, dp) => worn(a1 - a0 > b1 - b0 ? span(s0, s1, top - 0.55, top - 0.2 + dy, b0 + dp, b1 + dp) : span(a0 + dp, a1 + dp, top - 0.55, top - 0.2 + dy, s0, s1), 0.025, rim), { seed: 23, min: 0.6, max: 1.2, jitter: 0.05 });
  }
}

/** The gatehouse: two towers flanking the vaulted passage over the gate channel; the winch chamber in the east one. */
function buildGatehouse(plan, put, s, r, BASE) {
  const [x0, x1, z0, z1] = s.rect, top = s.top;
  const gate = plan.byId.get('gate').rect;
  const P = { minX: 9, maxX: 15 };         // the passage between the towers, channel and deck
  const v = r.vol.rect;
  // The west tower: solid masonry from the bed up.
  put('stone', span(x0, P.minX, BASE, top - 0.3, z0, z1));
  // The east tower round the winch chamber.
  const op = openingOf(plan, r);
  wall(put, 'stone', 'x', P.maxX, x1, z0, v.minZ, BASE, top - 0.3);
  wall(put, 'stone', 'x', P.maxX, x1, v.maxZ, z1, BASE, top - 0.3);
  wall(put, 'stone', 'z', v.minZ, v.maxZ, P.maxX, v.minX, BASE, top - 0.3, [[op.lo, op.hi, op.y0, op.y1]]);
  wall(put, 'stone', 'z', v.minZ, v.maxZ, v.maxX, x1, BASE, top - 0.3);
  put('stone', span(v.minX, v.maxX, BASE, r.level - 0.2, v.minZ, v.maxZ));
  put('flags', sheer(v.minX, v.maxX, r.level - 0.2, r.level, v.minZ, v.maxZ));
  roomRoof(put, r);
  put('stone', span(v.minX, v.maxX, r.level + r.top + 0.5, top - 0.3, v.minZ, v.maxZ));
  // The channel's bed under the passage (the ground is cut away there), flagged.
  put('flags', span(P.minX, P.maxX, BASE + 0.9, -1.6, z0, z1, 1.8));
  // The door's sill across the east channel, from the deck to the chamber.
  const d1 = plan.byId.get('door-1').rect;
  put('flags', span(d1.minX, P.maxX, WATER - 0.4, DECK, d1.minZ, d1.maxZ, 1.2));
  // The passage: its barrel vault, the masonry over it, an arch ring at each mouth; the channel walls under the deck.
  barrel(put, 'brick', false, z0, z1, P.minX, P.maxX, 3.6, plan.byId.get('gate').roof);
  put('stone', span(P.minX, P.maxX, plan.byId.get('gate').roof + 0.35, top - 0.3, z0, z1));
  // At each mouth the haunches are walled up over a ring of cut voussoirs, a finger proud, its keystone longer.
  {
    const half = (P.maxX - P.minX) / 2, mid = (P.minX + P.maxX) / 2, spring = 3.6, crown = plan.byId.get('gate').roof, rise = crown - spring;
    const R = (half * half + rise * rise) / (2 * rise), cy = crown - R, t0 = Math.asin(Math.min(1, half / R)), ring = 0.52, n = 17, rnd = makeRng(hashStr('vd-gate-ring'));
    for (const [z, out] of [[z0, -1], [z1, 1]]) {
      const s = new THREE.Shape(); s.moveTo(-half, spring); s.absarc(0, cy, R, Math.PI / 2 + t0, Math.PI / 2 - t0, true); s.lineTo(half, crown + 0.36); s.lineTo(-half, crown + 0.36); s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.45, bevelEnabled: false, curveSegments: 20 }); g.translate(mid, 0, out > 0 ? z - 0.45 : z); put('stone', g);
      for (let i = 0; i < n; i++) {
        const a0 = -t0 + 2 * t0 * i / n + 0.004, a1 = -t0 + 2 * t0 * (i + 1) / n - 0.004, key = i === (n - 1) / 2, r0 = R - 0.02 - (key ? 0.05 : 0), r1 = R + ring + (key ? 0.16 : (i % 2 ? 0.07 : 0)) + rnd() * 0.02, d = 0.07 + rnd() * 0.02 + (key ? 0.05 : 0);
        const v = new THREE.Shape([[a0, r0], [a1, r0], [a1, r1], [a0, r1]].map(([a, r]) => new THREE.Vector2(Math.sin(a) * r, cy + Math.cos(a) * r)));
        const e = new THREE.ExtrudeGeometry(v, { depth: 0.3 + d, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, bevelOffset: -0.012 });
        e.translate(mid, 0, out > 0 ? z - 0.3 : z - d); put('coping', e);
      }
    }
  }
  for (const z of [z0, z1 - 0.5]) {
    put('coping', span(P.minX - 0.4, P.minX, BASE, 3.6, z, z + 0.5, 1.2));
    put('coping', span(P.maxX, P.maxX + 0.4, BASE, 3.6, z, z + 0.5, 1.2));
  }
  // The portcullis slot over the outer mouth, and the parapet with battlements.
  {
    // Drawn up and rusted there: oak uprights strapped to flat iron, their shod points hanging under the vault.
    const zc = z1 - 1.5, hi = plan.byId.get('gate').roof + 0.1, n = 14, mid = (P.minX + P.maxX) / 2, half = (P.maxX - P.minX) / 2;
    for (let i = 0; i < n; i++) {
      const x = P.minX + 0.22 + (P.maxX - P.minX - 0.44) * i / (n - 1), top2 = Math.min(hi, 3.6 + (hi - 3.6) * Math.sqrt(Math.max(0, 1 - ((x - mid) / half) ** 2)) + 0.12);
      put('timber', span(x - 0.055, x + 0.055, 3.36, top2, zc - 0.05, zc + 0.05));
      const tip = new THREE.ConeGeometry(0.075, 0.26, 4); tip.rotateX(Math.PI); tip.rotateY(Math.PI / 4); tip.translate(x, 3.25, zc);
      put('iron', tip);
    }
    for (const y of [3.52, 3.98, 4.44]) if (y < hi - 0.1) {
      const w = y < 3.6 ? half : half * Math.sqrt(Math.max(0, 1 - ((y - 3.6) / (hi - 3.6)) ** 2));
      for (const d of [-0.066, 0.066]) put('iron', span(mid - w, mid + w, y - 0.045, y + 0.045, zc + d - 0.012, zc + d + 0.012));
    }
  }
  put('coping', span(x0 - 0.3, x1 + 0.3, top - 0.3, top, z0 - 0.3, z1 + 0.3, 1.2));
  battlements(put, 'x', x0 - 0.3, x1 + 0.3, z1 - 0.4, z1 + 0.3, top);
  battlements(put, 'x', x0 - 0.3, x1 + 0.3, z0 - 0.3, z0 + 0.4, top);
  battlements(put, 'z', z0 + 0.4, z1 - 0.4, x0 - 0.3, x0 + 0.4, top);
  battlements(put, 'z', z0 + 0.4, z1 - 0.4, x1 - 0.4, x1 + 0.3, top);
  band(put, 'coping', [x0, x1, z0, z1], 0.5, BASE, WATER + 0.7, { lean: 0.42, gaps: [['minZ', P.minX, P.maxX], ['maxZ', P.minX, P.maxX]] });
  slits(put, x0, P.minX, z0, z1, [5.0, 8.0]);
  slits(put, v.minX, x1, z0, z1, [6.2, 8.6]);
  quoins(put, x0, x1, z0, z1, WATER + 0.7, top - 0.3);
  // Over the gate's mouths, a pair of windows to the chamber the portcullis was worked from.
  for (const [plane, dir] of [[z0, -1], [z1, 1]]) for (const c of [10.7, 13.3]) lancet(put, 'x', plane, dir, c, 6.9, 0.7, 1.3);
  void gate;
}

/**
 * A room's roof, by its `shell` (see `fort-plan.js`): the voussoirs, beams, corbels or arches that make its ceiling.
 * Walls are drawn by the room's structure; this is what spans between them.
 */
/** How high a cloister vault stands over its springing at `t` of the way out from its middle to its walls: an ellipse's quarter. */
export const cloisterArc = (t, rise) => rise * Math.sqrt(Math.max(0, 1 - Math.min(1, t) ** 2));

/** One face of a cloister vault: from the wall on the (ux, uz) side to the crown, `n` courses, its width narrowing to nothing. */
function cloisterFace(mx, mz, w, d, ux, uz, y, n) {
  const pos = [], idx = [], m = 10;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    // The courses are set closer near the wall, where the curve is steepest.
    const t = Math.cos(i / n * Math.PI / 2), s = (j / m * 2 - 1) * t;
    pos.push(mx + (ux ? ux * t : s) * w, y(t), mz + (uz ? uz * t : s) * d);
  }
  const at = (i, j) => i * (m + 1) + j, flip = ux - uz > 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const [a, b, c, e] = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)];
    if (flip) idx.push(a, b, c, a, c, e); else idx.push(a, c, b, a, e, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function roomRoof(put, r) {
  const v = r.vol.rect, L = r.level, top = L + r.top;
  const mx = (v.minX + v.maxX) / 2, mz = (v.minZ + v.maxZ) / 2;
  // Along the room's depth (the line from the door to the back wall) or across it.
  const depthX = r.face.endsWith('x');
  if (r.shell === 'groin') {
    // A groin vault: two barrels crossing, sprung from engaged piers in the corners.
    barrel(put, 'brick', true, v.minX, v.maxX, v.minZ, v.maxZ, L + 3.6, top);
    barrel(put, 'brick', false, v.minZ, v.maxZ, v.minX, v.maxX, L + 3.6, top);
    for (const [px, pz] of [[v.minX, v.minZ], [v.maxX - 0.45, v.minZ], [v.minX, v.maxZ - 0.45], [v.maxX - 0.45, v.maxZ - 0.45]]) put('coping', span(px, px + 0.45, L, L + 3.6, pz, pz + 0.45, 1.2));
    put('stone', span(v.minX, v.maxX, top + 0.35, top + 0.5, v.minZ, v.maxZ));
    return;
  }
  if (r.shell === 'joists') {
    // Two oak girders along the depth, joists across them every 0.6 m, boards over.
    const [a0, a1, c0, c1] = depthX ? [v.minX, v.maxX, v.minZ, v.maxZ] : [v.minZ, v.maxZ, v.minX, v.maxX];
    const cm = (c0 + c1) / 2;
    for (const c of [cm - 3.4, cm + 3.4]) put('timber', depthX ? span(a0, a1, top - 0.45, top, c - 0.2, c + 0.2, 1) : span(c - 0.2, c + 0.2, top - 0.45, top, a0, a1, 1));
    const n = Math.round((a1 - a0) / 0.6);
    for (let i = 0; i <= n; i++) {
      const a = a0 + 0.1 + (a1 - a0 - 0.2) * i / n;
      put('timber', depthX ? span(a - 0.07, a + 0.07, top, top + 0.24, c0, c1, 1) : span(c0, c1, top, top + 0.24, a - 0.07, a + 0.07, 1));
    }
    put('timber', span(v.minX, v.maxX, top + 0.24, top + 0.3, v.minZ, v.maxZ, 1.2));
    return;
  }
  if (r.shell === 'vault') {
    // One barrel along the depth; the arcade on the twin's side is the host's.
    barrel(put, 'brick', depthX, depthX ? v.minX : v.minZ, depthX ? v.maxX : v.maxZ, depthX ? v.minZ : v.minX, depthX ? v.maxZ : v.maxX, L + 3.0, top);
    return;
  }
  if (r.shell === 'corbel') {
    // Six courses, each stepping 0.45 m in from all four walls, then the slab.
    const n = 6, step = 0.45, h = (r.top - 3.6) / n;
    for (let i = 0; i < n; i++) {
      const y0 = L + 3.6 + h * i, y1 = y0 + h + 0.02, d = step * (i + 1);
      put('coping', span(v.minX, v.maxX, y0, y1, v.minZ, v.minZ + d, 1.2));
      put('coping', span(v.minX, v.maxX, y0, y1, v.maxZ - d, v.maxZ, 1.2));
      put('coping', span(v.minX, v.minX + d, y0, y1, v.minZ + d, v.maxZ - d, 1.2));
      put('coping', span(v.maxX - d, v.maxX, y0, y1, v.minZ + d, v.maxZ - d, 1.2));
    }
    put('stone', span(v.minX, v.maxX, top, top + 0.4, v.minZ, v.maxZ));
    return;
  }
  if (r.shell === 'pillars') {
    // A flat roof of stone slabs on the pillars (the host's), with a beam over each row of them.
    put('stone', span(v.minX, v.maxX, top + 0.05, top + 0.35, v.minZ, v.maxZ));
    for (const c of [mx - 4.4, mx + 4.4]) put('coping', span(c - 0.3, c + 0.3, top - 0.3, top + 0.05, v.minZ, v.maxZ, 1.2));
    return;
  }
  if (r.shell === 'coffered') {
    // A coffered stone ceiling over the titration cistern: transverse and longitudinal beams framing recessed bays.
    put('stone', span(v.minX, v.maxX, top + 0.05, top + 0.35, v.minZ, v.maxZ));
    for (const c of [mz - 4.2, mz + 4.2]) put('coping', span(v.minX, v.maxX, top - 0.28, top + 0.05, c - 0.26, c + 0.26, 1.2));
    for (let i = 1; i <= 3; i++) {
      const bx = v.minX + (v.maxX - v.minX) * (i / 4);
      put('coping', span(bx - 0.22, bx + 0.22, top - 0.24, top + 0.05, v.minZ, v.maxZ, 1.2));
    }
    return;
  }
  if (r.shell === 'hall') {
    // King-post trusses across the hall every 2.6 m: a tie beam, two principal rafters, a king post; purlins along.
    const [a0, a1] = [v.minX, v.maxX];
    const n = Math.round((a1 - a0) / 2.6);
    const eave = top + 0.5, ridge = eave + 4.2, halfW = (v.maxZ - v.minZ) / 2;
    for (let i = 1; i < n; i++) {
      const x = a0 + (a1 - a0) * i / n;
      put('timber', span(x - 0.15, x + 0.15, top, top + 0.32, v.minZ, v.maxZ, 1));
      put('timber', span(x - 0.12, x + 0.12, top + 0.32, ridge - 0.3, mz - 0.12, mz + 0.12, 1));
      for (const sgn of [-1, 1]) {
        const len = Math.hypot(halfW, ridge - 0.3 - top - 0.2), ang = Math.atan2(ridge - 0.3 - top - 0.2, halfW);
        const geo = block(0.24, 0.26, len, 0, 0, 0, 1);
        geo.rotateX(sgn * ang);
        geo.translate(x, (top + 0.2 + ridge - 0.3) / 2, mz + sgn * halfW / 2);
        put('timber', geo, { axis: new THREE.Vector3(0, -sgn * Math.sin(ang), Math.cos(ang)) });
      }
    }
    for (const f of [0.25, 0.6]) for (const sgn of [-1, 1]) {
      const z = mz + sgn * halfW * (1 - f), y = top + 0.2 + (ridge - 0.5 - top - 0.2) * f;
      put('timber', span(a0, a1, y, y + 0.2, z - 0.1, z + 0.1, 1));
    }
    void eave;
    return;
  }
  if (r.shell === 'pointed') {
    // A depressed pointed tunnel vault along the depth: each half an arc whose centre lies below the springing and
    // across the axis from it, so the two halves meet at a point (`pointedArc`).
    const [a0, a1, c0, c1] = depthX ? [v.minX, v.maxX, v.minZ, v.maxZ] : [v.minZ, v.maxZ, v.minX, v.maxX];
    const h = (c1 - c0) / 2, cm = (c0 + c1) / 2, spring = L + 3.0, rise = top - spring;
    const n = 12, th = 0.34;
    for (const sgn of [-1, 1]) {
      const pts = Array.from({ length: n + 1 }, (_, i) => { const q = h * (1 - i / n); return [cm + sgn * q, spring + pointedArc(q, h, rise)]; });
      put('brick', arcShell(depthX, a0, a1, pts.map(([c, y], i) => {
        const [p, q] = [pts[Math.max(0, i - 1)], pts[Math.min(n, i + 1)]], dc = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dc, dy);
        return [c, y, -dy / l * Math.sign(dc), Math.abs(dc) / l];
      }), th));
    }
    put('stone', span(v.minX, v.maxX, top + 0.4, top + 0.8, v.minZ, v.maxZ));
    return;
  }
  if (r.shell === 'cloister') {
    // A cloister vault: each wall's face of brick curves up and in to the crown; stone ribs lie on the four hips where two faces meet.
    const w = (v.maxX - v.minX) / 2, d = (v.maxZ - v.minZ) / 2, rise = r.top - CLOISTER_SPRING, n = 12;
    const y = t => L + CLOISTER_SPRING + cloisterArc(t, rise);
    for (const [ux, uz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put('brick', cloisterFace(mx, mz, w, d, ux, uz, y, n));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < n; i++) {
      // A rib stone from one ring of the vault to the next, along the hip.
      const t0 = 1 - i / n, t1 = 1 - (i + 1) / n, a = [sx * w * t0, y(t0), sz * d * t0], b = [sx * w * t1, y(t1), sz * d * t1];
      const run = Math.hypot(b[0] - a[0], b[2] - a[2]), len = Math.hypot(run, b[1] - a[1]);
      const geo = block(0.26, 0.24, len + 0.03, 0, 0, 0, 1.2);
      geo.rotateX(-Math.atan2(b[1] - a[1], run));
      geo.rotateY(Math.atan2(b[0] - a[0], b[2] - a[2]));
      geo.translate(mx + (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.02, mz + (a[2] + b[2]) / 2);
      put('coping', geo);
    }
    // The boss at the crown, and the string course the vault springs from.
    put('coping', new THREE.CylinderGeometry(0.42, 0.3, 0.3, 24).translate(mx, top + 0.04, mz));
    put('coping', new THREE.CylinderGeometry(0.2, 0.09, 0.14, 24).translate(mx, top - 0.17, mz));
    const sy = L + CLOISTER_SPRING;
    for (const [x0, x1, z0, z1] of [[v.minX, v.maxX, v.minZ, v.minZ + 0.12], [v.minX, v.maxX, v.maxZ - 0.12, v.maxZ], [v.minX, v.minX + 0.12, v.minZ + 0.12, v.maxZ - 0.12], [v.maxX - 0.12, v.maxX, v.minZ + 0.12, v.maxZ - 0.12]]) put('coping', span(x0, x1, sy - 0.16, sy, z0, z1, 1.2));
    return;
  }
  if (r.shell === 'jack') {
    // Jack arches: iron joists across the room, a flat brick arch sprung between each pair from their lower flanges, two girders under all.
    const [a0, a1, c0, c1] = depthX ? [v.minX, v.maxX, v.minZ, v.maxZ] : [v.minZ, v.maxZ, v.minX, v.maxX], n = Math.round((a1 - a0) / JACK.pitch), step = (a1 - a0) / n, cm = (c0 + c1) / 2;
    const bar = (p0, p1, y0, y1, q0, q1) => put('iron', depthX ? span(p0, p1, y0, y1, q0, q1, 1) : span(q0, q1, y0, y1, p0, p1, 1));   // (along the room, up, across it)
    const y = top - JACK.rise, y1 = y - 0.03, y0 = y1 - JACK.deep;
    for (let i = 0; i < n; i++) barrel(put, 'brick', !depthX, c0, c1, a0 + step * i, a0 + step * (i + 1), y, top, 0.23, 10);
    for (let i = 1; i < n; i++) { const a = a0 + step * i; bar(a - 0.09, a + 0.09, y - 0.03, y + 0.005, c0, c1); bar(a - 0.012, a + 0.012, y, y + 0.24, c0, c1); }
    for (const s of [-1, 1]) {
      const c = cm + s * JACK.girder;
      bar(a0, a1, y1 - 0.035, y1, c - 0.11, c + 0.11); bar(a0, a1, y0, y0 + 0.035, c - 0.11, c + 0.11); bar(a0, a1, y0, y1, c - 0.015, c + 0.015);
      for (let i = 0; i <= n * 2; i++) { const a = Math.min(a1 - 0.02, Math.max(a0 + 0.02, a0 + step * i / 2)); bar(a - 0.012, a + 0.012, y0 + 0.03, y1 - 0.03, c - 0.1, c + 0.1); }
    }
    return;
  }
  if (r.shell === 'arches') {
    // Transverse arches across the room every 3 m, a flat slab roof on them.
    const [a0, a1, c0, c1] = depthX ? [v.minX, v.maxX, v.minZ, v.maxZ] : [v.minZ, v.maxZ, v.minX, v.maxX];
    const n = Math.round((a1 - a0) / 3);
    for (let i = 0; i <= n; i++) {
      const a = a0 + 0.35 + (a1 - a0 - 0.7) * i / n;
      const half = (c1 - c0) / 2, cm = (c0 + c1) / 2, spring = L + 3.0, rise = r.top - 3.0;
      const R = (half * half + rise * rise) / (2 * rise), cy = top - R;
      const m = 10, t0 = Math.asin(Math.min(1, half / R));
      for (let k = 0; k < m; k++) {
        const t = -t0 + 2 * t0 * (k + 0.5) / m;
        const chord = 2 * R * Math.sin(t0 / m) + 0.03;
        const off = Math.sin(t) * (R + 0.25), y = cy + Math.cos(t) * (R + 0.25);
        const geo = depthX ? block(0.6, 0.5, chord, 0, 0, 0, 1.2) : block(chord, 0.5, 0.6, 0, 0, 0, 1.2);
        if (depthX) geo.rotateX(t); else geo.rotateZ(-t);
        geo.translate(depthX ? a : cm + off, y, depthX ? cm + off : a);
        put('coping', geo);
      }
      void spring;
    }
    put('stone', span(v.minX, v.maxX, top + 0.4, top + 0.8, v.minZ, v.maxZ));
  }
}
