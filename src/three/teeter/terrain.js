/**
 * teeter/terrain.js — The hillside of salt terraces as drawn: the ground, the masonry, the pans and the rooms' shells.
 *
 * Everything here stands on `terrace-plan.js`. The ground mesh is sampled from the plan's ONE height field on a grid with
 * a row of vertices on every line where the ground steps (the face of a wall, a kerb, the side of the stair), so a step
 * is a sharp edge hidden inside the wall or kerb that stands on it; the grid runs to the horizon. A roofed room is a hole
 * in that mesh: its floor, its walls and its roof are built here, and the pans' floor over it is the top of its roof.
 *
 *   makeTeeterField     the height the game walks on (the plan's, with the pad's plate on the shelf)
 *   buildGroundGeometry the ground mesh: terraces, dikes, the stair's ramps, the hill, the spurs, the valley
 *   buildMasonry        terrace walls and parapets, kerbs, the stair's side walls, the shelf's bank, the fences
 *                       across the dikes' ends, the pans' bunds; every room's floor, walls and roof (`phys: 'ground'`)
 *   buildBrineGeometry  every pan's brine, one sheet (ambient: nothing stands on it)
 *
 * Masonry is built in the world frame, as merged geometries per material: a terrace wall 250 m long is a dozen boxes.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { chamferBoxGeometry } from '../kettle/kit.js';
import { makeRng, hashStr } from '../materials/pbr-kit.js';
import { NO_FOOT } from './grime.js';
import { relief } from './land-grid.js';
import { country } from './pictures.js';
import { NEAR_END } from './far.js';
import { ripeness } from './brine.js';
import { kit, landLines } from '../lib/lite.js';
import { panBowl, panBrine, heapsOf } from './pans.js';
import { heapGeometry } from './salt.js';
import { sheet, worldUV } from './assembly.js';
import {
  LEVEL, FACE, WALLS, WALL_T, DIKE_W, KERB_T, PAN, EDGE, STAIR, RAMP_L, TERRACE_Z, SHELF, FLOOR4, DOOR, ROOF_T,
  bandAt, dikeStart, shaftOf, shaftPier, ribsOf, ribArch, RIB_SPRING
} from './terrace-plan.js';

export { relief };
export { ripeness, brineColour, HARVEST } from './brine.js';

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

/* ================================================================== the field */

/** The height the game walks on: the plan's, with the pad's plate standing on the shelf. */
export function makeTeeterField(plan, pad) {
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

/* ================================================================== the ground */

/** A ladder of coordinates: `fine` m apart in the walk, `mid` m out to `outer`, then widening to `far`. */
function ladder(lo, hi, walkLo, walkHi, outerLo, outerHi, fine, mid, breaks) {
  const s = new Set(breaks.map(v => Math.round(v * 100) / 100));
  for (let v = walkLo; v <= walkHi; v += fine) s.add(Math.round(v * 100) / 100);
  for (let v = walkHi; v <= outerHi; v += mid) s.add(Math.round(v * 100) / 100);
  for (let v = walkLo; v >= outerLo; v -= mid) s.add(Math.round(v * 100) / 100);
  for (let v = outerHi, st = mid; v <= hi; st = Math.min(9, st * 1.05), v += st) s.add(Math.round(v));
  for (let v = outerLo, st = mid; v >= lo; st = Math.min(9, st * 1.05), v -= st) s.add(Math.round(v));
  s.add(lo); s.add(hi);
  return [...s].filter(v => v >= lo && v <= hi).sort((a, b) => a - b);
}

/** What the ground is at (x, z), for its colour: 0 dike clay, 1 pan crust, 2 stair stone, 3 hill rock, 4 valley, 5 spur. */
function surfaceAt(plan, x, z) {
  const v = plan.volumeAt(x, z);
  if (v) return v.kind === 'ramp' ? 2 : 0;
  if (Math.abs(z) > TERRACE_Z + 4) return 5;
  if (x > SHELF.maxX + EDGE + 0.5) return 3;
  const k = bandAt(x);
  if (k >= LEVEL.length - 1) return 4;
  return x >= dikeStart(k) ? 0 : 1;
}

/** How worn the ground is at (x, z): 1 on the line people walk (a dike's middle, the stair's, the floor's way to its rooms). */
function trodden(plan, x, z) {
  const v = plan.volumeAt(x, z);
  if (!v) return 0;
  const bell = d => Math.exp(-(d * d) / 1.4);
  if (v.kind === 'ramp') return bell(z - (STAIR.z0 + STAIR.z1) / 2);
  if (v.id === 'shelf') {
    // From the pad to the stair's head.
    const t = Math.max(0, Math.min(1, ((x - 80) * (64 - 80) + (z - 10) * (36.2 - 10)) / ((64 - 80) ** 2 + (36.2 - 10) ** 2)));
    return bell(Math.hypot(x - (80 + (64 - 80) * t), z - (10 + (36.2 - 10) * t)) / 1.4) * 0.8;
  }
  if (v.kind === 'dike') return bell(x - plan.lineOf(plan.terraceOf(x, z))) * (v.id === 'floor' && z < -16 ? 0.4 : 1);
  return 0;
}

/**
 * The ground mesh. Every cell inside a roofed volume (a room, a passage) is left out: the room builds its own floor, and
 * its roof is the pans' floor above it.
 */
export function buildGroundGeometry(field, plan) {
  const br = plan.breaks();
  // Extra rows where the dikes meet the walls' feet, so the ground can darken over the last metre (`footShade`).
  const footXs = [];
  for (const F of [...[1, 2, 3, 4].map(k => FACE[k]), SHELF.maxX]) for (const d of [0.12, 0.45, 1.1, 2.2]) footXs.push(Math.round((F - d) * 100) / 100);
  // Out to where the surveyed country begins; without it (the Node checks) the plan's own land runs on to the horizon.
  const end = country.height ? NEAR_END + 8 : 900;
  const xs = ladder(-end, end, -70, 100, -160, 150, 2, 3.5, [...br.xs, ...footXs]);
  const zs = ladder(-end, end, -40, 48, -150, 150, 2, 3.5, br.zs);
  const nx = xs.length, nz = zs.length;
  // A vertex on or in a roofed volume takes the land's height (its cells are holes; its edges meet the land round it).
  const roofedAt = (x, z) => plan.roofed.find(v => x >= v.rect.minX - 1e-6 && x <= v.rect.maxX + 1e-6 && z >= v.rect.minZ - 1e-6 && z <= v.rect.maxZ + 1e-6);
  // The hill is drawn as water has shaped it (`land-grid.js`); the height the game walks on is the plan's, and no one walks out there. Under a pan the
  // ground lies low: the pan's own bowl (`pans.js`) is its floor.
  const V = (x, z) => (roofedAt(x, z) ? plan.land(x, z) : field.height(x, z)) + relief(x, z);
  const pos = new Float32Array(nx * nz * 3), nor = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), G = new Float32Array(nx * nz * 4), S = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = xs[i], z = zs[j], k = j * nx + i;
    const y = V(x, z);
    pos[k * 3] = x; pos[k * 3 + 1] = y - (surfaceAt(plan, x, z) === 1 && y < LEVEL[bandAt(x)] - 0.2 ? 0.25 : 0); pos[k * 3 + 2] = z;
    // Where the land is only looked at, a normal is taken over the mesh's own spacing, not at a point.
    const e = x > SHELF.maxX + 3 || Math.abs(z) > TERRACE_Z + 3 || x < -146 ? 2.2 : 0.01;
    const gx = (V(x + e, z) - V(x - e, z)) / (2 * e), gz = (V(x, z + e) - V(x, z - e)) / (2 * e);
    let n = [-gx, 1, -gz];
    // A step: the vertex belongs to the flat it stands on.
    if (Math.hypot(gx, gz) > 2.5) n = [0, 1, 0];
    const l = Math.hypot(...n);
    nor[k * 3] = n[0] / l; nor[k * 3 + 1] = n[1] / l; nor[k * 3 + 2] = n[2] / l;
    const s = surfaceAt(plan, x, z);
    // THE TRODDEN WAY, down the middle of the stair and along each dike's line; and where the ground meets a wall it is damp and dark: brine creeps out at
    // the foot, and dries white a little way off.
    const way = trodden(plan, x, z), shade = s === 0 || s === 2 ? footShade(x) : 1;
    for (let q = 0; q < 3; q++) col[k * 3 + q] = shade * (s === 2 ? 1 - 0.13 * way : 1);
    const band = bandAt(x), kerbX = band >= 1 && band <= 3 ? x - (FACE[band] - DIKE_W) : 9, foot = band >= 1 && band <= 4 ? FACE[band] - x : 9;
    G.set([s === 1 ? 1 : 0, 0.4, way, 1], k * 4);
    S[k] = s === 1 ? 0.3 : s === 0 ? 0.17 + (band ? 0.08 : 0) + 0.24 * Math.exp(-Math.max(0, kerbX) / 0.7) + 0.20 * Math.exp(-Math.abs(foot - 0.9) / 0.5) : 0.1;
    uv[k * 2] = x; uv[k * 2 + 1] = z;
  }
  // THE STAIR'S RAMPS are their own mesh (`userData.stair`, the same vertices): they are laid in setts, not clay. So is the hill (`userData.hill`).
  // The works' own lines run on out over the hill, where nothing needs them: away from the terraces only lines a stride or two apart are drawn.
  const spaced = (list, d) => { const kept = new Set(); let last = -Infinity; for (const v of list) if (v - last >= d) { kept.add(v); last = v; } return kept; };
  const stride = kit.lite ? 5.5 : 2.9, keepX = spaced(xs, stride), keepZ = spaced(zs, stride), all = new Set([...keepX, ...keepZ]);
  const point = landLines(xs, zs, { minX: -152, maxX: SHELF.maxX + 6, minZ: -TERRACE_Z - 6, maxZ: TERRACE_Z + 6 }, v => all.has(v));
  const idx = [], stairIdx = [], hillIdx = [], off = (i, j) => country.height && Math.hypot(xs[i], zs[j]) > NEAR_END;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2;
    if (plan.inRoofed(cx, cz) || off(i, j) || off(i + 1, j) || off(i, j + 1) || off(i + 1, j + 1)) continue;
    const a = point(i, j), b = point(i + 1, j), c = point(i, j + 1), d = point(i + 1, j + 1), to = plan.volumeAt(cx, cz)?.kind === 'ramp' ? stairIdx : surfaceAt(plan, cx, cz) > 2 ? hillIdx : idx;
    if (a !== c && c !== b && a !== b) to.push(a, c, b);
    if (b !== c && c !== d && b !== d) to.push(b, c, d);
  }
  const make = (index) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('aG', new THREE.BufferAttribute(G, 4));
    g.setAttribute('aSalt', new THREE.BufferAttribute(S, 1));
    g.setIndex(index);
    return g;
  };
  const g = make(idx);
  g.computeBoundingSphere();
  // The stair keeps only the vertices it uses.
  const stair = make(stairIdx).toNonIndexed();
  stair.computeBoundingSphere();
  for (const k of ['aG', 'aSalt']) stair.deleteAttribute(k);
  g.userData.stair = stair;
  const hill = make(hillIdx); for (const k of ['aG', 'aSalt', 'color']) hill.deleteAttribute(k);
  hill.computeBoundingSphere();
  g.userData.hill = hill;
  return g;
}

/** How much darker the dike is at `x` for the wall foot in front of it (1 open ground; the plinth's face is 0.1 m out). */
function footShade(x) {
  const k = bandAt(x);
  const F = k >= 1 && k <= 4 ? FACE[k] - 0.1 : k === 0 ? SHELF.maxX : null;
  if (F === null) return 1;
  const d = Math.max(0, F - x);
  if (d > 5) return 1;
  return 1 - 0.3 * Math.exp(-d / 0.32) - 0.12 * Math.exp(-d / 1.4);
}

/* ================================================================== masonry */

/*
 * BUILT STONE (the realism pass). Every block of masonry is a box with its arrises chamfered by `c` (kettle/kit.js
 * `chamferBoxGeometry`; 0 is a plain box), and when it is put in its list (`finish`) its uvs are laid from its FINAL
 * world position in metres, on the face's own plane: one texel density on every wall, kerb and floor, and the
 * courses run on from one block to the next. Each block also carries `ttFoot`, the height of the ground in front of
 * it, which the masonry's grime reads (`grime.js`); a block with nothing in front of it carries `NO_FOOT`.
 * The material's repeat is 1 / its tile in metres (`teeter.js`).
 */

/** A box geometry at (cx, cy, cz) of size (sx, sy, sz). `o`: `{ c, foot }` (a bare number, an old tile, is ignored). */
function block(sx, sy, sz, cx, cy, cz, o = null, rotX = 0) {
  const opt = o && typeof o === 'object' ? o : {};
  const c = kit.lite ? 0 : opt.c || 0, g = chamferBoxGeometry(sx, sy, sz, c);
  if (rotX) g.rotateX(rotX);
  g.translate(cx, cy, cz);
  if (opt.foot !== undefined) g.userData.foot = opt.foot;
  if (opt.footAt) g.userData.footAt = opt.footAt;
  if (c && !rotX) g.userData.plain = () => finish(block(sx, sy, sz, cx, cy, cz, { ...opt, c: 0 }));
  return g;
}
/** A box from (x0, y0, z0) to (x1, y1, z1). */
const span = (x0, x1, y0, y1, z0, z1, o) => block(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, o);

/** A flat outline given a thickness: [[z, y], ...] between x `a` and `b` about `mid`, or with `alongX` [[x, y], ...] between z `a` and `b`. */
function wedge(outline, a, b, mid, alongX = false) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(p => new THREE.Vector2(...p))), { depth: b - a, bevelEnabled: false });
  if (alongX) g.translate(0, 0, a); else { g.rotateY(-Math.PI / 2); g.scale(1, 1, 1); g.translate(b, 0, mid); }
  const n = g.attributes.position.count, ix = new Uint32Array(n); for (let i = 0; i < n; i++) ix[i] = i; g.setIndex(new THREE.BufferAttribute(ix, 1)); g.clearGroups();
  return g;
}

/** Lay a finished block's uvs in world metres on each face's plane, and give it its `ttFoot`. */
function finish(g) {
  const p = g.attributes.position, n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  const foot = new Float32Array(p.count).fill(g.userData.foot ?? NO_FOOT);
  const footAt = g.userData.footAt;
  for (let i = 0; i < p.count; i++) {
    if (footAt) foot[i] = footAt(p.getX(i), p.getZ(i));
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (ay >= ax && ay >= az) { uv[i * 2] = x; uv[i * 2 + 1] = z; } else if (ax >= az) { uv[i * 2] = z; uv[i * 2 + 1] = y; } else { uv[i * 2] = x; uv[i * 2 + 1] = y; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('ttFoot', new THREE.BufferAttribute(foot, 1));
  return g;
}

/**
 * A run of stones along z from z0 to z1 (a coping, a kerb): each 0.8 to 1.5 m long, a hair apart, each a few
 * millimetres off its neighbours in height and line, its arrises chamfered. Seeded, so the same every build.
 */
function stoneRun(put, key, x0, x1, y0, y1, z0, z1, { seed = 1, min = 0.8, max = 1.5, c = 0.025, foot = NO_FOOT, jitter = 0.008 } = {}) {
  const rnd = makeRng(hashStr(`tt-run:${seed}:${x0.toFixed(2)}:${z0.toFixed(2)}`));
  const len = z1 - z0;
  const cuts = [z0];
  let z = z0;
  while (z1 - z > max) { z += min + rnd() * (max - min); if (z1 - z < min * 0.6) break; cuts.push(z); }
  cuts.push(z1);
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i] + (i ? 0.004 : 0), b = cuts[i + 1] - (i < cuts.length - 2 ? 0.004 : 0);
    const dy = (rnd() - 0.5) * jitter, dx = (rnd() - 0.5) * jitter;
    put(key, span(x0 + dx, x1 + dx, y0, y1 + dy, a, b, { c: a > NEAR_Z || b < -NEAR_Z ? 0 : c, foot }));
  }
  void len;
}

/** Past this (m north or south) nobody walks: a stone's chamfer is under a pixel there, and costs four times the block. */
const NEAR_Z = 47;

/** Split [a, b] into pieces no longer than `len`, skipping the gaps. */
function pieces(a, b, gaps, len = 24) {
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
 * Every built body of the terraces, as lists of geometries by material key. The world merges each list into meshes
 * (`phys: 'ground'`); `parts` keeps the boxes the checks measure.
 * Material keys: wall (dressed stone), coping, kerb (clay bank), bund (the pans' clay walls), flags (stone floors),
 * vault (the rooms' masonry inside), timber, steel, brick, roof (a house's roof sheets), rail (fences).
 */
export function buildMasonry(plan) {
  const G = { wall: [], coping: [], kerb: [], bund: [], flags: [], vault: [], timber: [], steel: [], brick: [], roof: [], rail: [], salt: [] };
  const put = (key, geo) => G[key].push(finish(geo));
  const rooms = plan.rooms;
  const doorsOn = w => rooms.filter(r => r.wall === w).map(r => ({ r, d: r.door.rect }));

  /* ---- the terrace walls: from the terrace below to the pans' bank above, or a parapet over the drying floor's edge.
   * The walls the walk runs along (1 to 5) stand on a plinth course that steps out 0.1 m at the foot, and carry a
   * coping of separate stones; the decor walls below the floor (6 to 8) keep a plain coping. */
  for (const w of WALLS) {
    const F = FACE[w], base = LEVEL[w], above = LEVEL[w - 1];
    const top = w === 5 ? above + 0.9 : above + 0.1;
    const near = w <= 5;
    const gaps = [];
    if (w <= 4) gaps.push([STAIR.z0, STAIR.z1]);
    for (const { d } of doorsOn(w)) gaps.push([d.minZ, d.maxZ]);
    for (const [z0, z1] of pieces(-TERRACE_Z, TERRACE_Z, gaps)) {
      put('wall', span(F, F + WALL_T, base - 0.4, top - 0.12, z0, z1, { c: 0.03, foot: base }));
      if (near) {
        put('wall', span(F - 0.1, F + 0.2, base - 0.4, base + 0.42, z0 + 0.004, z1 - 0.004, { c: 0.018, foot: base }));
        stoneRun(put, 'coping', F - 0.06, F + WALL_T + 0.06, top - 0.12, top, z0, z1, { seed: w, c: 0.02 });
      } else {
        put('coping', span(F - 0.06, F + WALL_T + 0.06, top - 0.12, top, z0, z1, { c: 0.02 }));
      }
    }
    // Over each door: the wall from the lintel up; a stone lintel; the reveals are the wall's own ends.
    for (const { r, d } of doorsOn(w)) {
      const house = r.shell === 'gable' || r.shell === 'mono';
      put('coping', span(F - 0.04, F + WALL_T, base + DOOR.top, base + DOOR.top + 0.35, d.minZ - 0.3, d.maxZ + 0.3, { c: 0.025 }));
      put('wall', span(F, F + WALL_T, base + DOOR.top + 0.35, house ? base + r.top : top - 0.12, d.minZ, d.maxZ, { c: 0.02, foot: base }));
      if (!house) stoneRun(put, 'coping', F - 0.06, F + WALL_T + 0.06, top - 0.12, top, d.minZ, d.maxZ, { seed: w + 50, c: 0.02 });
    }
  }

  /* ---- the kerbs between the dike strips and the pans, cut for the stair: dressed kerb stones, set a hair apart. */
  for (let k = 0; k < LEVEL.length - 1; k++) {
    if (k === 4) continue;
    const x0 = k === 0 ? SHELF.minX - KERB_T : FACE[k] - DIKE_W - KERB_T;
    const gaps = k <= 3 ? [[STAIR.z0, STAIR.z1]] : [];
    for (const [z0, z1] of pieces(-TERRACE_Z, TERRACE_Z, gaps)) {
      if (k <= 3) stoneRun(put, 'kerb', x0, x0 + KERB_T, LEVEL[k] + PAN.floor - 0.1, LEVEL[k] + 0.25, z0, z1, { seed: 100 + k, min: 0.9, max: 1.6, c: 0.035, foot: LEVEL[k], jitter: 0.012 });
      else put('kerb', span(x0, x0 + KERB_T, LEVEL[k] + PAN.floor - 0.1, LEVEL[k] + 0.25, z0, z1, { c: 0.03 }));
    }
  }

  /* ---- the stair: each ramp's two side walls, from the terrace below to a low wall over the terrace above. */
  for (const k of [1, 2, 3, 4]) {
    const F = FACE[k];
    for (const [z0, z1] of [[STAIR.z0 - 0.6, STAIR.z0], [STAIR.z1, STAIR.z1 + 0.6]]) {
      // Stepped down the ramp in four lengths, so the wall follows the floor at a parapet's height.
      const n = 4;
      for (let i = 0; i < n; i++) {
        const xa = F + WALL_T + (RAMP_L - WALL_T) * i / n, xb = F + WALL_T + (RAMP_L - WALL_T) * (i + 1) / n;
        const top = LEVEL[k - 1] + 0.7;
        // No foot grime: a band drawn up a sloping floor reads as a wash across the stones, not as damp.
        put('wall', span(xa, xb, LEVEL[k] - 0.4, top - 0.12, z0, z1, { c: 0.025 }));
        put('coping', span(xa, xb, top - 0.12, top, z0 - 0.04, z1 + 0.04, { c: 0.02 }));
      }
    }
  }

  /* ---- the shelf's bank against the hill, and fences across the closed ends of the walk where the ground runs on level. */
  put('wall', span(SHELF.maxX, SHELF.maxX + 0.6, LEVEL[0] - 0.4, LEVEL[0] + 1.1, SHELF.minZ - 0.6, SHELF.maxZ + 0.6, { c: 0.03, foot: LEVEL[0] }));
  stoneRun(put, 'coping', SHELF.maxX - 0.04, SHELF.maxX + 0.64, LEVEL[0] + 1.1, LEVEL[0] + 1.22, SHELF.minZ - 0.6, SHELF.maxZ + 0.6, { seed: 77, c: 0.02 });
  const fence = (x0, x1, z, y) => {
    const n = Math.max(2, Math.round((x1 - x0) / 2.4) + 1);
    for (let i = 0; i < n; i++) put('rail', span(x0 + (x1 - x0) * i / (n - 1) - 0.06, x0 + (x1 - x0) * i / (n - 1) + 0.06, y, y + 1.05, z - 0.06, z + 0.06, { c: 0.014 }));
    for (const h of [0.55, 0.98]) put('rail', span(x0, x1, y + h, y + h + 0.07, z - 0.04, z + 0.04, { c: 0.01 }));
  };
  const fenceX = (z0, z1, x, y) => {
    const n = Math.max(2, Math.round((z1 - z0) / 2.4) + 1);
    for (let i = 0; i < n; i++) put('rail', span(x - 0.06, x + 0.06, y, y + 1.05, z0 + (z1 - z0) * i / (n - 1) - 0.06, z0 + (z1 - z0) * i / (n - 1) + 0.06, 1));
    for (const h of [0.55, 0.98]) put('rail', span(x - 0.04, x + 0.04, y + h, y + h + 0.07, z0, z1, 1));
  };
  fence(SHELF.minX + 0.1, SHELF.maxX - 0.1, SHELF.minZ - 0.15, LEVEL[0]);
  fence(SHELF.minX + 0.1, SHELF.maxX - 0.1, SHELF.maxZ + 0.15, LEVEL[0]);
  for (const k of [1, 2, 3]) {
    const d = plan.byId.get(`dike-${k}`).rect;
    fence(d.minX + 0.1, d.maxX - 0.1, d.minZ - 0.15, LEVEL[k]);
    fence(d.minX + 0.1, d.maxX - 0.1, d.maxZ + 0.15, LEVEL[k]);
  }
  fence(FLOOR4.minX + 0.1, FLOOR4.maxX - 0.1, FLOOR4.minZ - 0.15, LEVEL[4]);
  fence(FLOOR4.minX + 0.1, FLOOR4.maxX - 0.1, FLOOR4.maxZ + 0.15, LEVEL[4]);
  void fenceX;

  /* ---- the pans: each one's bank and floor (`pans.js`), and a drained one's salt raked into heaps. */
  for (const p of plan.pans()) {
    const bowl = panBowl(p); bowl.userData.plain = () => panBowl(p, { lite: true }); G.bund.push(bowl);
    for (const h of heapsOf(p)) { const g = heapGeometry(h.r, { seed: h.seed, seg: h.near ? 18 : 9, rings: h.near ? 7 : 4, h: h.r * 0.78 }); g.translate(h.x, h.y, h.z); g.userData.plain = () => finish(heapGeometry(h.r, { seed: h.seed, seg: 7, rings: 3, h: h.r * 0.78 }).translate(h.x, h.y, h.z)); put('salt', g); }
  }

  /* ---- the rooms. */
  for (const r of rooms) buildRoomShell(r, put);

  return G;
}

/** A small number that is always the same for the same two. */
const hashOf = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };

/** Every room's floor, walls and roof, by its `shell`. Walls stand outside the room's rectangle; the front is the terrace wall. */
function buildRoomShell(r, put) {
  const v = r.vol.rect, d = r.door.rect, L = r.level, T = 0.6;
  const pansFloor = LEVEL[r.wall - 1] + PAN.floor;
  const house = r.shell === 'gable' || r.shell === 'mono';
  const midZ = (v.minZ + v.maxZ) / 2, midX = (v.minX + v.maxX) / 2;
  // The floor: stone flags, in the room and through the passage.
  put('flags', span(v.minX, v.maxX, L - 0.2, L, v.minZ, v.maxZ, 1.8));
  put('flags', span(d.minX, d.maxX, L - 0.2, L, d.minZ, d.maxZ, 1.8));
  // Side walls and the back wall, up to the roof's top (under the pans) or to a house's eaves.
  const wallTop = house ? L + r.top : pansFloor - 0.02;
  put('vault', span(v.minX, v.maxX + T, L - 0.4, wallTop, v.minZ - T, v.minZ, { c: 0.02, foot: L }));
  put('vault', span(v.minX, v.maxX + T, L - 0.4, wallTop, v.maxZ, v.maxZ + T, { c: 0.02, foot: L }));
  // (the back wall runs a hand into the side walls: butted, their chamfers left a slit of sky up each corner)
  put('vault', span(v.maxX, v.maxX + T, L - 0.4, wallTop, v.minZ - 0.12, v.maxZ + 0.12, { c: 0.02, foot: L }));
  // The roof slab under the pans: its top is the pans' floor, its underside where the shell's roof begins.
  const slab = (y0) => {
    if (r.shaft) {
      const s = shaftOf(r), h = s.size / 2;
      put('vault', span(v.minX - 0.01, s.cx - h, y0, pansFloor - 0.02, v.minZ - 0.01, v.maxZ + 0.01, 2.4));
      put('vault', span(s.cx + h, v.maxX + 0.01, y0, pansFloor - 0.02, v.minZ - 0.01, v.maxZ + 0.01, 2.4));
      put('vault', span(s.cx - h, s.cx + h, y0, pansFloor - 0.02, v.minZ - 0.01, s.cz - h, 2.4));
      put('vault', span(s.cx - h, s.cx + h, y0, pansFloor - 0.02, s.cz + h, v.maxZ + 0.01, 2.4));
      return;
    }
    put('vault', span(v.minX - 0.01, v.maxX + 0.01, y0, pansFloor - 0.02, v.minZ - 0.01, v.maxZ + 0.01, 2.4));
  };
  const top = L + r.top;
  if (r.shell === 'vaultX' || r.shell === 'vaultZ') {
    // A segmental barrel vault: springing 3.6 m over the floor, the crown at `top`, built of voussoir courses.
    const alongX = r.shell === 'vaultX';
    const half = alongX ? (v.maxZ - v.minZ) / 2 : (v.maxX - v.minX) / 2;
    const rise = r.top - 3.6;
    const R = (half * half + rise * rise) / (2 * rise);
    const cy = top - R;
    const n = 14, th = 0.34;
    const a0 = Math.asin(half / R);
    for (let i = 0; i < n; i++) {
      const a = -a0 + (2 * a0) * (i + 0.5) / n;
      const chord = 2 * R * Math.sin(a0 / n) + 0.02;
      const off = Math.sin(a) * (R + th / 2), y = cy + Math.cos(a) * (R + th / 2);
      const geo = alongX ? block(v.maxX - v.minX, th, chord, 0, 0, 0, 1.2) : block(chord, th, v.maxZ - v.minZ, 0, 0, 0, 1.2);
      if (alongX) geo.rotateX(a); else geo.rotateZ(-a);
      geo.translate(alongX ? midX : midX + off, y, alongX ? midZ + off : midZ);
      put('brick', geo);
    }
    slab(top + 0.05);
    return;
  }
  if (r.shell === 'groin') {
    // Two segmental barrels crossed at one height, so each wall ends in an arch; dressed ribs along the two creases, a boss where they meet.
    const hx = (v.maxX - v.minX) / 2, hz = (v.maxZ - v.minZ) / 2, spring = 3.5, rise = r.top - spring;
    const arc = t => { const h = 0.62, R = (1 + h * h) / (2 * h); return (Math.sqrt(R * R - t * t) - (R - h)) / h; };
    const at = (u, w) => [midX + u * hx, L + spring + rise * arc(Math.min(Math.abs(u), Math.abs(w))), midZ + w * hz];
    for (let q = 0; q < 4; q++) {
      const rows = [];
      for (let j = 0; j <= 14; j++) rows.push(Array.from({ length: 25 }, (_, i) => { const s = Math.max(0.0005, j / 14), t = s * (i / 12 - 1); return q === 0 ? at(s, t) : q === 1 ? at(-s, t) : q === 2 ? at(t, s) : at(t, -s); }));
      put('brick', worldUV(sheet(rows, { flip: q === 0 || q === 3 })));
    }
    for (const s of [-1, 1]) for (let i = 0; i < 26; i++) {
      const [x0, y0, z0] = at(i / 13 - 1, s * (i / 13 - 1)), [x1, y1, z1] = at((i + 1) / 13 - 1, s * ((i + 1) / 13 - 1)), len = Math.hypot(x1 - x0, y1 - y0, z1 - z0);
      const g = block(0.26, 0.24, len + 0.012, 0, 0, 0, { c: 0.02 }); g.rotateX(-Math.atan2(y1 - y0, Math.hypot(x1 - x0, z1 - z0))); g.rotateY(Math.atan2(x1 - x0, z1 - z0)); g.translate((x0 + x1) / 2, (y0 + y1) / 2 + 0.03, (z0 + z1) / 2); put('coping', g);
    }
    put('coping', span(midX - 0.3, midX + 0.3, top - 0.16, top + 0.06, midZ - 0.3, midZ + 0.3, { c: 0.05 }));
    for (const x of [v.minX + 0.2, v.maxX - 0.2]) for (const z of [v.minZ + 0.2, v.maxZ - 0.2]) put('coping', span(x - 0.22, x + 0.22, L + spring - 0.3, L + spring + 0.02, z - 0.22, z + 0.22, { c: 0.04 }));
    slab(top + 0.05);
    return;
  }
  if (r.shell === 'sail') {
    // One shallow dome of brick over the room, cut square by its walls, so each wall ends in an arch: dressed stones along the four wall arches, a stone ring at the crown.
    const hx = (v.maxX - v.minX) / 2, hz = (v.maxZ - v.minZ) / 2, spring = 3.5, rise = r.top - spring;
    const at = (u, w) => [midX + u * hx, L + spring + rise * (1 - (u * u + w * w) / 2), midZ + w * hz];
    put('brick', worldUV(sheet(Array.from({ length: 25 }, (_, j) => Array.from({ length: 25 }, (_, i) => at(j / 12 - 1, i / 12 - 1))), { flip: true })));
    const stone = (p, q, w, t) => { const len = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); const g = block(w, t, len + 0.006, 0, 0, 0, { c: 0.02 }); g.rotateX(-Math.atan2(q[1] - p[1], Math.hypot(q[0] - p[0], q[2] - p[2]))); g.rotateY(Math.atan2(q[0] - p[0], q[2] - p[2])); g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 0.05, (p[2] + q[2]) / 2); put('coping', g); };
    for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { const a = i / 7.5 - 1, b = (i + 1) / 7.5 - 1, e = s * 0.975; stone(at(e, a), at(e, b), 0.3, 0.3); stone(at(a, e), at(b, e), 0.3, 0.3); }
    for (let i = 0; i < 16; i++) { const p = k => { const a = k / 16 * Math.PI * 2; return at(Math.cos(a) * 0.72 / hx, Math.sin(a) * 0.72 / hz); }; stone(p(i), p(i + 1), 0.34, 0.2); }
    for (const x of [v.minX + 0.22, v.maxX - 0.22]) for (const z of [v.minZ + 0.22, v.maxZ - 0.22]) { put('coping', span(x - 0.24, x + 0.24, L + spring - 0.26, L + spring + 0.06, z - 0.24, z + 0.24, { c: 0.04 })); put('coping', span(x - 0.16, x + 0.16, L + spring - 0.5, L + spring - 0.26, z - 0.16, z + 0.16, { c: 0.04 })); }
    slab(top + 0.05);
    return;
  }
  if (r.shell === 'ribs') {
    // Four cross arches of cut stone, each a ring of wedges with its wall built up level over it, and long flags laid flat from one to the next.
    slab(top + 0.16);
    for (const x of ribsOf(r)) {
      const { R, cy, a0 } = ribArch(r), n = 19, th = 0.3;
      for (let i = 0; i < n; i++) { const a = -a0 + 2 * a0 * (i + 0.5) / n, g = block(0.44, th, 2 * (R + th) * Math.sin(a0 / n) - 0.004, 0, 0, 0, { c: 0.018 }); g.rotateX(a); g.translate(x, L + cy + Math.cos(a) * (R + th / 2), midZ + Math.sin(a) * (R + th / 2)); put('coping', g); }
      for (const s of [-1, 1]) {
        const row = up => Array.from({ length: 21 }, (_, i) => { const a = -a0 + a0 * i / 10; return [x + s * 0.19, up ? top + 0.02 : L + cy + Math.cos(a) * (R + 0.2), midZ + Math.sin(a) * (R + 0.2)]; });
        put('vault', worldUV(sheet([row(false), row(true)], { flip: s < 0 })));
      }
      for (const z of [v.minZ, v.maxZ]) { const q = z === v.minZ ? 1 : -1; put('coping', span(x - 0.3, x + 0.3, L + RIB_SPRING - 0.24, L + RIB_SPRING + 0.04, Math.min(z, z + q * 0.36), Math.max(z, z + q * 0.36), { c: 0.04 })); put('coping', span(x - 0.22, x + 0.22, L + RIB_SPRING - 0.52, L + RIB_SPRING - 0.24, Math.min(z, z + q * 0.22), Math.max(z, z + q * 0.22), { c: 0.04 })); }
    }
    const xs = [v.minX, ...ribsOf(r), v.maxX], m = 11;
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < m; j++) { const w = (v.maxZ - v.minZ) / m; put('kerb', span(xs[i] + 0.004, xs[i + 1] - 0.004, top + (hashOf(i, j) * 0.014), top + 0.17, v.minZ + j * w + 0.006, v.minZ + (j + 1) * w - 0.006, { c: 0.012 })); }
    return;
  }
  if (r.shell === 'steel' || r.shell === 'shaft') {
    // Rolled steel beams across the room every 2 m (an I-section: two flanges and a web), the slab on them.
    slab(top + 0.36);
    const n = Math.round((v.maxX - v.minX) / 2);
    for (let i = 1; i < n; i++) {
      const x = v.minX + (v.maxX - v.minX) * i / n;
      if (r.shaft) { const s = shaftOf(r); if (Math.abs(x - s.cx) < s.size / 2 + 0.2) continue; }
      put('steel', span(x - 0.14, x + 0.14, top, top + 0.03, v.minZ, v.maxZ, 1));
      put('steel', span(x - 0.14, x + 0.14, top + 0.33, top + 0.36, v.minZ, v.maxZ, 1));
      put('steel', span(x - 0.012, x + 0.012, top + 0.03, top + 0.33, v.minZ, v.maxZ, 1));
    }
    if (r.shaft) {
      // The shaft's lining up through the slab and the pans' floor to the pier's top.
      const s = shaftOf(r), h = s.size / 2, pier = shaftPier(r), pierTop = LEVEL[r.wall - 1] + 0.3;
      for (const [x0, x1, z0, z1] of [[s.cx - h - 0.3, s.cx - h, s.cz - h - 0.3, s.cz + h + 0.3], [s.cx + h, s.cx + h + 0.3, s.cz - h - 0.3, s.cz + h + 0.3], [s.cx - h, s.cx + h, s.cz - h - 0.3, s.cz - h], [s.cx - h, s.cx + h, s.cz + h, s.cz + h + 0.3]]) {
        put('vault', span(x0, x1, top + 0.36, pierTop, z0, z1, 2.4));
      }
      // The pier: a stone platform round the shaft's mouth among the pans.
      for (const [x0, x1, z0, z1] of [[pier.minX, s.cx - h - 0.3, pier.minZ, pier.maxZ], [s.cx + h + 0.3, pier.maxX, pier.minZ, pier.maxZ], [s.cx - h - 0.3, s.cx + h + 0.3, pier.minZ, s.cz - h - 0.3], [s.cx - h - 0.3, s.cx + h + 0.3, s.cz + h + 0.3, pier.maxZ]]) {
        put('wall', span(x0, x1, pansFloor, pierTop, z0, z1, { c: 0.03, foot: pansFloor }));
      }
    }
    return;
  }
  if (r.shell === 'joists') {
    // Two timber girders along the room, joists across them every 0.6 m, boards over the joists, the slab over all.
    slab(top + 0.28);
    for (const gz of [midZ - 3.5, midZ + 3.5]) put('timber', span(v.minX, v.maxX, top - 0.42, top, gz - 0.18, gz + 0.18, { c: 0.012 }));
    const n = Math.round((v.maxX - v.minX) / 0.6);
    for (let i = 0; i <= n; i++) {
      const x = v.minX + 0.1 + (v.maxX - v.minX - 0.2) * i / n;
      put('timber', span(x - 0.06, x + 0.06, top, top + 0.24, v.minZ, v.maxZ, { c: 0.012 }));
    }
    put('timber', span(v.minX, v.maxX, top + 0.24, top + 0.28, v.minZ, v.maxZ, { c: 0.008 }));
    return;
  }
  if (r.shell === 'jack') {
    // Steel beams across the room every 1.8 m, a shallow brick arch sprung between each pair, the slab over all.
    slab(top + 0.42);
    const n = Math.round((v.maxX - v.minX) / 1.8);
    const xs = [];
    for (let i = 0; i <= n; i++) xs.push(v.minX + (v.maxX - v.minX) * i / n);
    for (const x of xs.slice(1, -1)) {
      put('steel', span(x - 0.1, x + 0.1, top, top + 0.025, v.minZ, v.maxZ, 1));
      put('steel', span(x - 0.01, x + 0.01, top + 0.025, top + 0.3, v.minZ, v.maxZ, 1));
    }
    for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i], b = xs[i + 1], m = (a + b) / 2, w = (b - a) / 3;
      // Three courses: two haunches and a crown, 0.12 m of rise.
      put('brick', span(a, a + w, top + 0.06, top + 0.42, v.minZ, v.maxZ, 0.9));
      put('brick', span(m - w / 2, m + w / 2, top + 0.18, top + 0.42, v.minZ, v.maxZ, 0.9));
      put('brick', span(b - w, b, top + 0.06, top + 0.42, v.minZ, v.maxZ, 0.9));
    }
    return;
  }
  if (house) {
    // A weir house: its walls stand up through the pans to the eaves; a timber roof on purlins, sheeted.
    const eave = L + r.top, ridge = L + r.ridge;
    // The front wall above the terrace wall's coping, in the plane of the terrace wall.
    put('vault', span(v.minX - WALL_T, v.minX, LEVEL[r.wall - 1] + 0.1, eave, v.minZ - T, v.maxZ + T, { c: 0.03, foot: LEVEL[r.wall - 1] }));
    // Tie beams across the room at the eaves (high, clear of the bay), every 2.6 m.
    const n = Math.round((v.maxX - v.minX) / 2.6);
    for (let i = 1; i < n; i++) {
      const x = v.minX + (v.maxX - v.minX) * i / n;
      put('timber', span(x - 0.12, x + 0.12, eave - 0.3, eave, v.minZ, v.maxZ, { c: 0.012 }));
    }
    const x0 = v.minX - WALL_T - 0.4, x1 = v.maxX + T + 0.4, z0 = v.minZ - T - 0.4, z1 = v.maxZ + T + 0.4;
    if (r.shell === 'gable') {
      // Ridge along x; two pitches falling north and south.
      const halfW = (z1 - z0) / 2, rise = ridge - eave, ang = Math.atan2(rise, halfW), len = Math.hypot(halfW, rise);
      for (const s of [-1, 1]) {
        const geo = block(x1 - x0, 0.12, len + 0.1, 0, 0, 0, 1.8);
        geo.rotateX(s * ang);
        geo.translate((x0 + x1) / 2, (eave + ridge) / 2 + 0.06, midZ + s * halfW / 2);
        put('roof', geo);
      }
      // The gable ends run up under the boards.
      for (const [ga, gb] of [[v.minX - WALL_T, v.minX], [v.maxX, v.maxX + T]]) { const hw = (v.maxZ - v.minZ) / 2 + T, at = q => eave + rise * (1 - q / halfW) - 0.02; put('vault', wedge([[-hw, eave - 0.02], [hw, eave - 0.02], [hw, at(hw)], [0, at(0)], [-hw, at(hw)]], ga, gb, midZ)); }
      put('timber', span(x0, x1, ridge - 0.2, ridge, midZ - 0.12, midZ + 0.12, { c: 0.012 }));
    } else {
      // A monopitch rising to the back (east).
      const run = x1 - x0, rise = ridge - eave, ang = Math.atan2(rise, run), len = Math.hypot(run, rise);
      const geo = block(len + 0.1, 0.12, z1 - z0, 0, 0, 0, 1.8);
      geo.rotateZ(ang);
      geo.translate((x0 + x1) / 2, (eave + ridge) / 2 + 0.06, midZ);
      put('roof', geo);
      // The side walls rise with the roof; the back wall stands to the ridge.
      const at = x => eave + rise * ((x - x0) / run) - 0.02, xa = v.minX - WALL_T, xb = v.maxX + T;
      for (const [za, zb] of [[v.minZ - T, v.minZ], [v.maxZ, v.maxZ + T]]) { const g = wedge([[xa, eave - 0.02], [xb, eave - 0.02], [xb, at(xb)], [xa, at(xa)]], za, zb, 0, true); put('vault', g); }
      put('vault', span(v.maxX, v.maxX + T, eave, at(v.maxX), v.minZ, v.maxZ, 2.4));
    }
  }
}

/* ================================================================== brine */

/** Every pan's brine, each a sheet at its level (ambient: nothing stands on it); `of(p)` picks the ones wanted. */
export function buildBrineGeometry(plan, of = () => true, lite = false) {
  const parts = plan.pans().filter(of).map(p => panBrine(p, { lite })).filter(Boolean);
  if (!parts.length) return null;
  const g = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return g;
}

/** Merge a list of geometries into one (or null for none). */
export function mergeList(list) {
  if (!list.length) return null;
  if (list.every(g => g.index)) { const m = mergeGeometries(list); for (const g of list) g.dispose(); return m; }
  const nonIndexed = list.map(g => (g.index ? g.toNonIndexed() : g));
  const m = mergeGeometries(nonIndexed);
  for (const g of list) g.dispose();
  for (const g of nonIndexed) if (!list.includes(g)) g.dispose();
  return m;
}

export { ROOF_T };
