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
import { makeRng, hashStr, fbm, ridged } from '../materials/pbr-kit.js';
import { NO_FOOT } from './grime.js';
import {
  LEVEL, FACE, WALLS, WALL_T, DIKE_W, KERB_T, PAN, EDGE, STAIR, RAMP_L, TERRACE_Z, SHELF, FLOOR4, DOOR, ROOF_T,
  bandAt, dikeStart, shaftOf, shaftPier, land
} from './terrace-plan.js';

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
  for (let v = outerHi, st = mid; v <= hi; st *= 1.12, v += st) s.add(Math.round(v));
  for (let v = outerLo, st = mid; v >= lo; st *= 1.12, v -= st) s.add(Math.round(v));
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

/** The salt scar in the gully above the spring: 0 to 1. */
function scar(x, z) {
  const d = x - SHELF.maxX;
  if (d < 4) return 0;
  return Math.exp(-((z - 10) * (z - 10)) / (60 + d * 0.8)) * smooth(4, 20, d) * (1 - smooth(160, 300, d)) * 0.75;
}

const COLOURS = [
  [0.80, 0.77, 0.70],   // dike: packed clay, dusted with dried salt
  [0.97, 0.96, 0.92],   // pan floor: white crust (under the brine)
  [0.66, 0.64, 0.60],   // the stair: worn stone setts
  [0.62, 0.58, 0.52],   // the hill: bare rock with salt bloom
  [0.70, 0.66, 0.56],   // the valley floor
  [0.60, 0.57, 0.50]    // the spurs
];

/**
 * The ground mesh. Every cell inside a roofed volume (a room, a passage) is left out: the room builds its own floor, and
 * its roof is the pans' floor above it.
 */
export function buildGroundGeometry(field, plan) {
  const br = plan.breaks();
  // Extra rows where the dikes meet the walls' feet, so the ground can darken over the last metre (`footShade`).
  const footXs = [];
  for (const F of [...[1, 2, 3, 4].map(k => FACE[k]), SHELF.maxX]) for (const d of [0.12, 0.45, 1.1, 2.2]) footXs.push(Math.round((F - d) * 100) / 100);
  const xs = ladder(-900, 900, -70, 100, -160, 150, 2, 3.5, [...br.xs, ...footXs]);
  const zs = ladder(-900, 900, -40, 48, -150, 150, 2, 3.5, br.zs);
  const nx = xs.length, nz = zs.length;
  // A vertex on or in a roofed volume takes the land's height (its cells are holes; its edges meet the land round it).
  const roofedAt = (x, z) => plan.roofed.find(v => x >= v.rect.minX - 1e-6 && x <= v.rect.maxX + 1e-6 && z >= v.rect.minZ - 1e-6 && z <= v.rect.maxZ + 1e-6);
  // The far land is drawn eroded (`relief`); the height the game walks on is the plan's, and no one walks out there.
  const V = (x, z) => (roofedAt(x, z) ? plan.land(x, z) : field.height(x, z)) + relief(x, z);
  const pos = new Float32Array(nx * nz * 3), nor = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = xs[i], z = zs[j], k = j * nx + i;
    const y = V(x, z);
    pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
    // Where the land is only looked at, a normal is taken over the mesh's own spacing, not at a point.
    const e = x > SHELF.maxX + 3 || Math.abs(z) > TERRACE_Z + 3 || x < -146 ? 2.2 : 0.01;
    const gx = (V(x + e, z) - V(x - e, z)) / (2 * e), gz = (V(x, z + e) - V(x, z - e)) / (2 * e);
    let n = [-gx, 1, -gz];
    // A step: the vertex belongs to the flat it stands on.
    if (Math.hypot(gx, gz) > 2.5) n = [0, 1, 0];
    const l = Math.hypot(...n);
    nor[k * 3] = n[0] / l; nor[k * 3 + 1] = n[1] / l; nor[k * 3 + 2] = n[2] / l;
    const s = surfaceAt(plan, x, z);
    let c = COLOURS[s];
    // A slow mottle, so a dike is not one flat colour.
    let m = 0.94 + 0.06 * Math.sin(x * 0.37 + Math.sin(z * 0.21) * 2) * Math.sin(z * 0.29 + x * 0.05);
    // THE TRODDEN WAY: down the middle of the stair and along each dike's line, the clay is worn darker and the salt dust gone.
    m *= 1 - 0.13 * trodden(plan, x, z);
    // WHERE THE GROUND MEETS A WALL it is damp and darker: brine creeps out at the foot and dust never dries there.
    if (s === 0) m *= footShade(x);
    // The hill pales into a white salt scar down the gully above the spring, where the brine seeps out of the rock.
    if (s === 3) c = c.map((v, q) => v + (0.95 - v) * scar(x, z));
    // Down a gully the rock is darker (shadowed, damp, its salt washed out); along a ridge it is paler.
    if (s === 3 || s === 5) { m *= reliefAt(x, z).shade; c = beds(c, x, y, z); const k = travertine(x, z); if (k > 0) { m = m + (1.75 - m) * k; c = c.map((v, q) => v + ([1.0, 0.95, 0.86][q] - v) * k); } }
    if (s === 1) c = crust(plan, x, z);
    for (let q = 0; q < 3; q++) col[k * 3 + q] = c[q] * m;
    // Uvs in metres: the material's repeat is 1 / its tile (`teeter.js`).
    // On the hill and the spurs the height is folded in too, along each slope's own fall, so the rock is not dragged out
    // into streaks where the land stands steep.
    const far = Math.max(smooth(0, 6, x - (SHELF.maxX + 1)), smooth(0, 6, Math.abs(z) - TERRACE_Z));
    const rel = (y - LEVEL[0]) * far;
    uv[k * 2] = x + rel * smooth(0, 6, x - SHELF.maxX); uv[k * 2 + 1] = z + Math.sign(z) * rel * smooth(0, 6, Math.abs(z) - TERRACE_Z);
  }
  // THE STAIR'S RAMPS are their own mesh (`userData.stair`, the same vertices): they are laid in setts, not clay.
  const idx = [], stairIdx = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2;
    if (plan.inRoofed(cx, cz)) continue;
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    (plan.volumeAt(cx, cz)?.kind === 'ramp' ? stairIdx : idx).push(a, c, b, b, c, d);
  }
  const make = (index) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(index);
    return g;
  };
  const g = make(idx);
  g.computeBoundingSphere();
  // The stair keeps only the vertices it uses.
  const stair = make(stairIdx).toNonIndexed();
  stair.computeBoundingSphere();
  g.userData.stair = stair;
  return g;
}

/**
 * THE BEDS. The hill is salt-bearing marl laid down in layers: bands of cream, rose, ochre and grey-green a few metres thick,
 * tilted a little and folded, showing on every slope as stripes that follow the height.
 */
const BEDS = [[1.06, 1.02, 0.94], [1.02, 0.80, 0.68], [1.04, 0.92, 0.70], [0.86, 0.90, 0.80], [1.14, 1.12, 1.06], [0.92, 0.72, 0.62], [1.0, 0.94, 0.84]];
function beds(c, x, y, z) {
  const h = (y + x * 0.05 - z * 0.035 + (fbm(x * 0.008 + 3.3, z * 0.008 + 9.1, { octaves: 3, period: 4096, seed: 21 }) - 0.5) * 26) / 5.2;
  const i = Math.floor(h), f = h - i, at = n => BEDS[((Math.imul(n, 5) % 7) + 7) % 7];
  const a = at(i), b = at(i + 1), t = smooth(0.72, 1, f);
  return c.map((v, q) => v * (1 + (a[q] + (b[q] - a[q]) * t - 1) * 0.85));
}

/** Where the spring's brine has run down the gully (`cascade.js`), the hill itself is glazed white, ragged at the edges. */
function travertine(x, z) {
  if (x < SHELF.maxX || x > 170) return 0;
  const w = 22 + 8 * (fbm(x * 0.06, z * 0.03, { octaves: 3, period: 4096, seed: 33 }) - 0.5) * 2 - (x - 96) * 0.09;
  return smooth(0, 7, w - Math.abs(z - 9)) * (1 - smooth(130, 160, x)) * 0.92;
}

/** A pan's floor by how ripe it is (`ripeness`): stained clay under weak brine, clean white where the salt is dropping. */
function crust(plan, x, z) {
  const p = plan.pans().find(q => x >= q.minX - 0.4 && x <= q.maxX + 0.4 && z >= q.minZ - 0.4 && z <= q.maxZ + 0.4);
  const r = p ? ripeness(p) : 0.5;
  const lo = [0.62, 0.60, 0.50], hi = [1.0, 0.99, 0.96];
  return lo.map((v, q) => v + (hi[q] - v) * Math.min(1, r * 1.15));
}

/**
 * HOW RIPE A PAN IS, 0 to 1: brine is let in weak at the spring end and moved on as it strengthens. Pans near each other are
 * near in strength, with a jump where one has just been drawn off. From HARVEST up the salt is out and the pan is raked.
 */
export const HARVEST = 0.88;
export function ripeness(p) {
  const x = (p.minX + p.maxX) / 2, z = (p.minZ + p.maxZ) / 2;
  const s = Math.sin(p.minZ * 12.9898 + p.minX * 78.233) * 43758.5453, own = s - Math.floor(s);
  const slow = 0.5 + 0.5 * Math.sin(z * 0.052 + p.terrace * 1.9 + Math.sin(x * 0.11) * 0.8);
  return Math.max(0, Math.min(1, slow * 0.72 + own * 0.34 - 0.03));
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

/**
 * THE FAR LAND, ERODED. The plan's hill and spurs are smooth (they are the walk's frame and the height the checks
 * read); drawn, they are cut by gullies down the fall line and broken by ridges, as bare salt-bloomed rock is. Zero on
 * the terraces and everywhere near them; faded out round the far works (the flowstone cascade, the reservoir, the
 * brine main) and off the valley floor, so nothing built out there floats or sinks.
 */
export function relief(x, z) {
  return reliefAt(x, z).h + gully(x, z);
}

/**
 * THE GULLY behind the shelf, where the spring comes out: brine has eaten a bay into the hill, its floor climbing at a third
 * of the hill's slope to a headwall. The flowstone pools (`cascade.js`) lie on that floor, deep enough to be pools.
 */
function gully(x, z) {
  if (x < SHELF.maxX + 1 || x > 172) return 0;
  const d = x - SHELF.maxX - 1, wide = 23 - d * 0.08 + 2.5 * Math.sin(x * 0.13);
  const m = (1 - smooth(wide, wide + 13, Math.abs(z - 9))) * (1 - smooth(50, 72, d));
  return m > 0 ? Math.min(0, LEVEL[0] + 0.5 + d * 0.34 - land(x, z)) * m : 0;
}

/** The relief at (x, z): `h` its height, `shade` how open it is (below 1 down a gully, over 1 along a ridge). */
function reliefAt(x, z) {
  const NONE = { h: 0, shade: 1 };
  const dE = x - (SHELF.maxX + 8), dN = Math.abs(z) - (TERRACE_Z + 8);
  let w = Math.max(smooth(0, 45, dE), smooth(0, 45, dN));
  if (w <= 0) return NONE;
  w *= smooth(-175, -135, x);
  // The far works stand on the plan's ground: the relief fades to nothing round them.
  // The flowstone cascade climbs the gully behind the shelf, and the reservoir stands at the aqueduct's head.
  w *= smooth(24, 44, Math.hypot(x - Math.max(96, Math.min(158, x)), z - 9));
  w *= smooth(18, 34, Math.hypot(x - Math.max(96, Math.min(124, x)), z + 50));
  if (x > -280 && x < 120) w *= smooth(6, 24, Math.abs(z - (150 + Math.sin(((110 - x) / 380) * 3) * 14)));
  if (w <= 1e-3) return NONE;
  // Gullies run down the fall line: across x on the hill, across z on the spurs. They wander and join (the field is bent by a
  // slow one), and nothing in them is finer than the mesh that draws them: finer ridges came out as combed streaks.
  const bx = (fbm(x * 0.013 + 2.7, z * 0.013 + 8.8, { octaves: 2, period: 4096, seed: 27 }) - 0.5) * 60, bz = (fbm(x * 0.013 + 51.2, z * 0.013 + 3.1, { octaves: 2, period: 4096, seed: 28 }) - 0.5) * 60;
  const spur = smooth(-12, 12, dN - dE);
  const gH = ridged(x * 0.012 + 31.7, (z + bz) * 0.024 + 7.3, { octaves: 2, period: 4096, seed: 7 });
  const gS = ridged((x + bx) * 0.024 + 3.1, z * 0.012 + 17.9, { octaves: 2, period: 4096, seed: 9 });
  const g = gH + (gS - gH) * spur;
  const broad = fbm(x * 0.0045 + 5.5, z * 0.0045 + 1.25, { octaves: 3, period: 4096, seed: 13 }) - 0.5;
  const amp = 13 * (0.55 + 0.45 * smooth(40, 320, Math.max(dE, dN)));
  // A gully is cut, not waved: the low side of the ridged field is sharpened.
  const cut = g < 0.62 ? -Math.pow((0.62 - g) / 0.62, 0.7) * 0.62 : g - 0.62;
  return { h: w * (amp * cut + broad * 16), shade: 1 + w * (cut < 0 ? cut * 0.5 : cut * 0.12) };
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
  const g = chamferBoxGeometry(sx, sy, sz, opt.c || 0);
  if (rotX) g.rotateX(rotX);
  g.translate(cx, cy, cz);
  if (opt.foot !== undefined) g.userData.foot = opt.foot;
  if (opt.footAt) g.userData.footAt = opt.footAt;
  return g;
}
/** A box from (x0, y0, z0) to (x1, y1, z1). */
const span = (x0, x1, y0, y1, z0, z1, o) => block(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, o);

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

  /* ---- the pans' bunds: a clay wall round every pan, a hand over its brine. */
  for (const p of plan.pans()) {
    const y0 = p.level + PAN.floor - 0.02, y1 = p.level - 0.12, t = 0.3;
    // A clay bank is rounded by the rake and the rain: its arrises are taken right off.
    const o = { c: p.minZ > NEAR_Z || p.maxZ < -NEAR_Z ? 0 : 0.07, foot: p.level + PAN.floor };
    put('bund', span(p.minX - t, p.maxX + t, y0, y1, p.minZ - t, p.minZ, o));
    put('bund', span(p.minX - t, p.maxX + t, y0, y1, p.maxZ, p.maxZ + t, o));
    put('bund', span(p.minX - t + 0.002, p.minX - 0.002, y0, y1 - 0.004, p.minZ + 0.002, p.maxZ - 0.002, o));
    put('bund', span(p.maxX + 0.002, p.maxX + t - 0.002, y0, y1 - 0.004, p.minZ + 0.002, p.maxZ - 0.002, o));
  }

  /* ---- what the brine leaves: a crust grown in from every bank, and on a ripe pan the salt raked into cones to drain. */
  for (const p of plan.pans()) for (const g of saltOfPan(p)) put('salt', g);

  /* ---- the rooms. */
  for (const r of rooms) buildRoomShell(r, put);

  return G;
}

/** The salt in one pan: a ragged white margin round its brine, wider the riper it is; a harvested pan's rows of cones. */
function saltOfPan(p) {
  const out = [], r = ripeness(p), rnd = makeRng(hashStr(`tt-pan:${p.minX}:${p.minZ}`));
  const near = Math.abs((p.minZ + p.maxZ) / 2) < 62;
  const y = p.level + (r >= HARVEST ? PAN.floor + 0.05 : PAN.water + 0.012);
  const sides = [[p.minX, p.minZ, p.maxX, p.minZ, 0, 1], [p.maxX, p.minZ, p.maxX, p.maxZ, -1, 0], [p.maxX, p.maxZ, p.minX, p.maxZ, 0, -1], [p.minX, p.maxZ, p.minX, p.minZ, 1, 0]];
  const pos = [], idx = [];
  if (r > 0.18) for (const [ax, az, bx, bz, nx, nz] of sides) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(3, Math.round(L / (near ? 1.1 : 2.4)));
    let w = 0.3;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      w = Math.max(0.05, Math.min(1, w + (rnd() - 0.5) * 0.6));
      const d = (0.12 + w * 0.75) * (0.35 + r), b = pos.length / 3, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      pos.push(x, y + 0.05, z, x + nx * d * 0.55, y + 0.035 + rnd() * 0.02, z + nz * d * 0.55, x + nx * d, y - 0.02, z + nz * d);
      if (i) idx.push(b - 3, b, b - 2, b - 2, b, b + 1, b - 2, b + 1, b - 1, b - 1, b + 1, b + 2);
    }
  }
  // Rafts of crystal floating on a strong pan.
  if (near && r > 0.6 && r < HARVEST) for (let c = 0; c < 2; c++) {
    // (a drift of small flakes, the biggest in its middle, strung out down the wind)
    const x0 = p.minX + 2 + rnd() * Math.max(0.1, p.maxX - p.minX - 4), z0 = p.minZ + 1.6 + rnd() * Math.max(0.1, p.maxZ - p.minZ - 3.2);
    for (let q = 0; q < 7; q++) {
      const far = Math.sqrt(rnd()), dir = rnd() * 6.28318, R = 0.05 + (1 - far) * 0.17 * (0.5 + rnd()), b = pos.length / 3;
      const x = x0 + Math.cos(dir) * far * 1.3, z = z0 + Math.sin(dir) * far * 0.6;
      pos.push(x, y + 0.012, z);
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28318 + dir, k = R * (0.75 + rnd() * 0.5); pos.push(x + Math.cos(a) * k, y - 0.004, z + Math.sin(a) * k); idx.push(b, b + 1 + (i + 1) % 6, b + 1 + i); }
    }
  }
  if (r >= HARVEST) {
    // Rows of cones on the drained floor, each a barrow-load.
    const sx = near ? 1.75 : 2.15, cx = Math.floor((p.maxX - p.minX - 1.6) / sx), cz = Math.floor((p.maxZ - p.minZ - 1.4) / sx), seg = near ? 7 : 5;
    for (let i = 0; i <= cx; i++) for (let j = 0; j <= cz; j++) {
      if (rnd() < (near ? 0.12 : 0.3)) continue;
      const x = p.minX + 0.9 + i * sx + (rnd() - 0.5) * 0.25, z = p.minZ + 0.8 + j * sx + (rnd() - 0.5) * 0.25, R = (near ? 0.5 : 0.62) + rnd() * 0.17, H = R * (0.95 + rnd() * 0.25), b = pos.length / 3, y0 = p.level + PAN.floor + 0.01;
      for (let q = 0; q < seg; q++) { const a = q / seg * 6.28318, k = 0.93 + rnd() * 0.14; pos.push(x + Math.cos(a) * R * k, y0, z + Math.sin(a) * R * k, x + Math.cos(a) * R * 0.42 * k, y0 + H * 0.66, z + Math.sin(a) * R * 0.42 * k); }
      pos.push(x, y0 + H, z);
      for (let q = 0; q < seg; q++) { const a = b + q * 2, c = b + ((q + 1) % seg) * 2; idx.push(a, a + 1, c, c, a + 1, c + 1, a + 1, b + seg * 2, c + 1); }
    }
  }
  if (!idx.length) return out;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // A crust lies level, whichever way its strip was wound.
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  out.push(g);
  return out;
}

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
  // The pan over a buried room has the same white floor as its neighbours.
  if (!house && !r.shaft) put('salt', span(v.minX - 0.02, v.maxX + 0.02, pansFloor - 0.02, pansFloor + 0.004, v.minZ - 0.02, v.maxZ + 0.02));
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
      // The gable ends above the walls, stepped in courses.
      for (const gx of [v.minX - WALL_T, v.maxX]) {
        const steps = 5;
        for (let i = 0; i < steps; i++) {
          const y0 = eave + (ridge - eave) * i / steps, y1 = eave + (ridge - eave) * (i + 1) / steps;
          const hw = halfW * (1 - (i + 1) / steps) + 0.05;
          put('vault', span(gx, gx + (gx < v.minX ? WALL_T : T), y0, y1, midZ - hw, midZ + hw, 2.4));
        }
      }
      put('timber', span(x0, x1, ridge - 0.2, ridge, midZ - 0.12, midZ + 0.12, { c: 0.012 }));
    } else {
      // A monopitch rising to the back (east).
      const run = x1 - x0, rise = ridge - eave, ang = Math.atan2(rise, run), len = Math.hypot(run, rise);
      const geo = block(len + 0.1, 0.12, z1 - z0, 0, 0, 0, 1.8);
      geo.rotateZ(ang);
      geo.translate((x0 + x1) / 2, (eave + ridge) / 2 + 0.06, midZ);
      put('roof', geo);
      // The side walls rise with the roof, in courses; the back wall stands to the ridge.
      const steps = 6;
      for (let i = 0; i < steps; i++) {
        const xa = v.minX + (v.maxX - v.minX) * i / steps, xb = v.minX + (v.maxX - v.minX) * (i + 1) / steps;
        const yb = eave + rise * ((xb - x0) / run);
        for (const [za, zb] of [[v.minZ - T, v.minZ], [v.maxZ, v.maxZ + T]]) put('vault', span(xa, xb, eave, yb, za, zb, 2.4));
      }
      put('vault', span(v.maxX, v.maxX + T, eave, ridge, v.minZ - T, v.maxZ + T, 2.4));
    }
  }
}

/* ================================================================== brine */

/** Brine's colour by its strength: sea-green, then olive as the algae take it, amber, rose and red as the salt-lovers bloom, pale as it drops. */
const STRENGTH = [[0.20, 0.42, 0.42], [0.24, 0.50, 0.44], [0.40, 0.52, 0.32], [0.66, 0.50, 0.24], [0.57, 0.34, 0.24], [0.54, 0.33, 0.30], [0.78, 0.69, 0.63]];
export function brineColour(t) {
  const q = Math.max(0, Math.min(0.9999, t)) * (STRENGTH.length - 1), i = Math.floor(q), f = q - i;
  return STRENGTH[i].map((v, k) => v + (STRENGTH[i + 1][k] - v) * f);
}

/** Every pan's brine, one sheet at its level (ambient: nothing stands on it). */
export function buildBrineGeometry(plan) {
  const parts = plan.pans().map(p => {
    const g = new THREE.PlaneGeometry(p.maxX - p.minX, p.maxZ - p.minZ);
    g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.minX + uv.getX(i) * (p.maxX - p.minX)) / 9, (p.minZ + uv.getY(i) * (p.maxZ - p.minZ)) / 9);
    const r = ripeness(p), drained = r >= HARVEST;
    g.translate((p.minX + p.maxX) / 2, p.level + (drained ? PAN.floor + 0.015 : PAN.water), (p.minZ + p.maxZ) / 2);
    const c = brineColour(drained ? 1 : r / HARVEST), col = new Float32Array(uv.count * 3);
    for (let i = 0; i < uv.count; i++) col.set(c, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  });
  const g = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return g;
}

/** Merge a list of geometries into one (or null for none). */
export function mergeList(list) {
  if (!list.length) return null;
  const nonIndexed = list.map(g => (g.index ? g.toNonIndexed() : g));
  const m = mergeGeometries(nonIndexed);
  for (const g of list) g.dispose();
  for (const g of nonIndexed) if (!list.includes(g)) g.dispose();
  return m;
}

export { ROOF_T };
