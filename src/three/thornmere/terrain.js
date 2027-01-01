/**
 * thornmere/terrain.js — Thornmere's ground as one mesh, sampled from the one height field in `site-plan.js`, so the walk, the landing
 * solver and every Node check stand on exactly the ground that is drawn.
 *
 * WHAT THE GROUND IS. Hardened pitch: black and glassy where the tar still wets it at the shore, weathered grey-brown and cracked on the
 * mound tops, and pale where the root ridges carry the walk from mound to mound. The colour is painted per vertex from the height and
 * from which piece of the plan the point belongs to, with two scales of noise so no patch repeats; the steep flanks, which show the
 * mound in section, are banded by height (flow layers of pitch).
 *
 * ONLY WHAT STANDS ABOVE THE TAR IS DRAWN. The tar is opaque, so the lake's bed under it is left out: a square of the grid is kept only if
 * one of its corners reaches the tar. The map is cut into pieces that share their edges exactly (`PIECES`): the swamp, the tracks beyond
 * it, and each region, near (1 m squares) and far (4 m). `groundSteps` builds a piece a few rows at a time, so a region can be laid
 * without a stall. Every vertex carries `rut`, its distance from the middle of the nearest track, plain and signed (`ruts.js` draws the wheel ruts from
 * it), and `wear`: how trodden it is, and whether a roof keeps it dry (`ground-look.js`).
 */

import * as THREE from 'three';
import { fbm2, buildRibbon, buildDisc } from '../ember/terrain.js';
import { MOUNDS, RIDGES, TAR_LEVEL, LAKE_BED, EDGE_IN, RIDGE_HALF, PAD, PAD_R, PAD_RISE, HOST_PLAN, ROOM, YARDS, HALLS, routeTo } from './site-plan.js';
import { noise3 } from '../ember/kit.js';
import { groundHeight, landHeight, trackAt, TRACK_HALF, regionAt, REGIONS, REGION_HOSTS, TRACK_CLEAR, MAP_BOUND } from './map-plan.js';

export { buildRibbon, buildDisc };

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export function makeThornmereField() {
  return { height: groundHeight, land: landHeight, PAD_TOP: MOUNDS.M0.top + PAD_RISE, PAD_R };
}

const TINT = {
  bed: [0.05, 0.05, 0.05],
  wet: [0.07, 0.065, 0.06],
  flank: [0.2, 0.17, 0.14],
  band: [0.11, 0.1, 0.09],
  top: [0.3, 0.27, 0.22],
  moss: [0.24, 0.27, 0.17],
  root: [0.42, 0.36, 0.27],
  worn: [0.36, 0.33, 0.28],
  track: [0.33, 0.29, 0.23]
};

/** How near a point is to the line of a ridge crest (1 on the line, 0 beyond its half-width). */
function onRidge(x, z) {
  let k = 0;
  if (!swampside(x, z)) return 0;
  for (const [a, b] of RIDGES) {
    const A = MOUNDS[a]; const B = MOUNDS[b];
    const dx = B.x - A.x; const dz = B.z - A.z; const L2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - A.x) * dx + (z - A.z) * dz) / L2));
    const d = Math.hypot(x - (A.x + dx * t), z - (A.z + dz * t));
    k = Math.max(k, 1 - smooth(RIDGE_HALF * 0.5, RIDGE_HALF + 1.2, d));
  }
  return k;
}
const swampside = (x, z) => Math.abs(x) < 80 && Math.abs(z) < 104;
function onTop(x, z) {
  let k = 0;
  if (!swampside(x, z)) return 0;
  for (const m of Object.values(MOUNDS)) k = Math.max(k, 1 - smooth(m.r - EDGE_IN - 1.5, m.r - EDGE_IN + 1, Math.hypot(x - m.x, z - m.z)));
  return k;
}

/**
 * CONTACT SHADE (the realism pass), baked into the ground's colour: where a room's wall stands on the crust, the ground at its foot
 * gets less sky, dark in a band outside the wall and inside it, and a room's floor is shaded as a whole. Measured from the plan's
 * room centres, so it lies where the walls are; the doorway (toward `face`) is left open.
 */
const WALLED = { 'tapped-stump': [ROOM.r + 0.55, 0.36, 0.22], 'tar-still': [ROOM.r + 0.5, 0.34, 0.22], 'wood-acid-pit': [ROOM.r + 0.45, 0.28, 0.25], 'mirror-vault': [ROOM.r + 0.9, 0.3, 0.86] };
const SHADED = [...Object.values(HOST_PLAN), ...Object.values(REGION_HOSTS)];
function contactShade(x, z) {
  let k = 1;
  for (const plan of SHADED) {
    const w = WALLED[plan.structure] || (plan.region ? [ROOM.r + 0.6, 0.3, 0.3] : null);
    if (!w) continue;
    const [R, depth, door] = w;
    const dx = x - plan.centre[0], dz = z - plan.centre[1];
    const d = Math.hypot(dx, dz);
    if (d > R + 4) continue;
    const toDoor = d > 0.01 ? (dx * plan.face[0] + dz * plan.face[1]) / d : 0;
    const open = smooth(Math.cos(door + 0.15), Math.cos(Math.max(0.01, door - 0.15)), toDoor);
    const band = Math.exp(-(((d - (R + 0.7)) / 1.1) ** 2)) + 0.8 * Math.exp(-(((d - (R - 0.8)) / 0.9) ** 2));
    const floor = 1 - smooth(R - 1.5, R - 0.2, d);
    k *= 1 - (Math.min(1, band) * depth * (1 - open) + floor * 0.16);
  }
  return k;
}

/**
 * WEAR, 0 (nobody goes there) to 1 (trodden or driven bare): how near a point is to the ways the plan sends people, to a track, the pad, a
 * room's floor or door, a working yard. The ground's look (`ground-look.js`) and what grows on it (`undergrowth.js`) both read it.
 */
const WAYS = Object.keys(HOST_PLAN).map(routeTo);
/** A point in a yard's own frame: x along its front, z out from it. */
const inYard = (q, x, z) => { const dx = x - q.x, dz = z - q.z; return [-dx * q.out[1] + dz * q.out[0], -dx * q.out[0] - dz * q.out[1]]; };
const toSegment = (x, z, [ax, az], [bx, bz]) => {
  const ex = bx - ax, ez = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)));
  return Math.hypot(x - ax - ex * u, z - az - ez * u);
};
export function wearAt(x, z, t = trackAt(x, z)) {
  let k = 0;
  const near = (d, a, b) => { k = Math.max(k, 1 - smooth(a, b, d)); };
  if (t) near(t.d, 1.5, 4.2);
  near(Math.hypot(x - PAD[0], z - PAD[1]), PAD_R + 0.5, PAD_R + 4);
  for (const p of SHADED) {
    const dx = x - p.centre[0], dz = z - p.centre[1], d = Math.hypot(dx, dz);
    if (d > ROOM.r + 9) continue;
    near(d, ROOM.r + 0.2, ROOM.r + 0.9);
    const f = Math.max(0, Math.min(ROOM.r + 5, dx * p.face[0] + dz * p.face[1]));
    near(Math.hypot(dx - p.face[0] * f, dz - p.face[1] * f), 1.6, 3.6);
  }
  if (swampside(x, z)) {
    for (const w of WAYS) for (let i = 0; i < w.length - 1; i++) near(toSegment(x, z, w[i], w[i + 1]), 0.7, 2.3);
    for (const q of YARDS) { const [lx, lz] = inYard(q, x, z); k = Math.max(k, 0.72 * (1 - smooth(-0.6, 1.2, Math.max(Math.abs(lx) - q.hw, Math.abs(lz) - q.hd)))); }
  }
  return k;
}
/** What lies on the mud at (x, z): how much moss and how much litter, each 0 to 1, by drifts some metres across. Moss keeps off the ways and the tar. */
export function groundCover(x, z, y, wear = wearAt(x, z)) {
  const above = y - TAR_LEVEL, a = noise3(x * 0.055, 0.5, z * 0.055, 71), b = noise3(x * 0.21, 0.5, z * 0.21, 73), c = noise3(x * 0.6, 0.5, z * 0.6, 79);
  const reg = regionAt(x, z, 8), green = reg?.plan?.greenAt?.(y) ?? 1, lush = reg?.plan?.lushAt?.(x - reg.x, z - reg.z) ?? 0;
  const moss = green * smooth(0.4, 0.6, a * 0.55 + b * 0.3 + c * 0.15 + lush) * (1 - smooth(0.1, 0.5, wear + (c - 0.5) * 0.3)) * smooth(0.3, 1.0, above + b * 0.4);
  const litter = smooth(0.42, 0.62, b * 0.55 + c * 0.45) * (1 - wear * 0.75) * smooth(0.25, 0.8, above) * (1 - 2 * lush);
  return [moss, litter];
}
/** Rooms with corners: their roofs reach further out than a round room's. */
const CORNERED = new Set(['tally-house', 'pane-house', 'saw-shed', 'iron-vault']);
/** 1 where a roof keeps the rain off the floor (a room, a hall): no puddles there. */
export function roofedAt(x, z) {
  for (const p of SHADED) if (Math.hypot(x - p.centre[0], z - p.centre[1]) < ROOM.r + (CORNERED.has(p.structure) ? 2.9 : 0.8)) return 1;
  for (const q of YARDS) { const h = HALLS[q.id]; if (!h) continue; const [lx, lz] = inYard(q, x, z); if (lx > h[0] && lx < h[1] && lz > h[2] && lz < h[3]) return 1; }
  return 0;
}

/** `slope` is how steep the ground is (rise over run), `t` the nearest track (or null). */
function groundTint(x, z, y, slope, t) {
  if (y <= LAKE_BED + 0.05) return TINT.bed;
  const above = y - TAR_LEVEL;
  // Level ground away from the mounds (a region's banks, a causeway) is top as well; its cut faces are flank.
  const reg = regionAt(x, z, 8);
  const top = Math.max(onTop(x, z), reg || t ? (1 - smooth(0.22, 0.6, slope)) * smooth(0.35, 0.9, above) : 0);
  let c = mix3(TINT.wet, TINT.flank, smooth(0.05, 0.9, above));
  // Flow layers show on the flanks.
  const band = 0.5 + 0.5 * Math.sin(y * 9 + fbm2(x * 0.07, z * 0.07, 31, 2) * 6);
  c = mix3(c, TINT.band, band * 0.5 * (1 - top) * smooth(0.2, 0.8, above));
  let tt = mix3(TINT.top, TINT.moss, Math.max(0, fbm2(x * 0.06, z * 0.06, 53, 3) - 0.5) * 1.6);
  tt = mix3(tt, TINT.worn, Math.max(0, fbm2(x * 0.22, z * 0.22, 71, 2) - 0.55) * 1.5);
  c = mix3(c, tt, top);
  const ridge = onRidge(x, z) * smooth(0.2, 0.6, above);
  if (ridge > 0) c = mix3(c, mix3(TINT.root, TINT.worn, fbm2(x * 0.3, z * 0.3, 17, 2)), ridge * 0.85);
  // The track: rolled paler, its edge lost in the crust over a metre or so.
  if (t) c = mix3(c, TINT.track, (1 - smooth(1.8, 3.6, t.d + (fbm2(x * 0.5, z * 0.5, 23, 2) - 0.5) * 1.4)) * top * 0.75);
  const shade = contactShade(x, z);
  return [c[0] * shade, c[1] * shade, c[2] * shade];
}

/** The ground's colour seen from above, for the flat map (sRGB 0..255): the drawn ground's own, with the tracks' ruts and the tar round it. */
export function mapGround(x, z) {
  const y = landHeight(x, z), srgb = v => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
  if (y < TAR_LEVEL) return [24, 23, 25];
  const slope = Math.hypot(landHeight(x + 0.5, z) - landHeight(x - 0.5, z), landHeight(x, z + 0.5) - landHeight(x, z - 0.5));
  const t = trackAt(x, z);
  if (t && t.d < TRACK_HALF && Math.abs(y - t.y) < 0.12) return (Math.abs(t.d - 0.8) < 0.3 ? [0.1, 0.078, 0.058] : [0.24, 0.19, 0.135]).map(srgb);
  // The tint gives light and dark; the colour is that of what lies there (ground-look.js): brown mud, fallen leaves, moss.
  const tint = groundTint(x, z, y, slope, t && t.d < 8 ? t : null), k = (tint[0] * 0.3 + tint[1] * 0.6 + tint[2] * 0.1) / 0.27, [moss, litter] = groundCover(x, z, y);
  const c = mix3(mix3([0.135, 0.102, 0.074], [0.15, 0.086, 0.045], litter * 0.7), [0.088, 0.118, 0.04], moss * 0.85);
  return c.map(v => srgb(v * (0.35 + 0.65 * k)));
}

/** Half the swamp's own square; squares of the grid beyond it belong to the tracks' piece or to a region. */
export const SWAMP_HALF = 104;
/** A finished region's ground is its own out to this far from its middle; an unfinished one is only ever seen from outside its gate. */
const regionReach = r => (r.plan ? 72 : 62);
const ownerAt = (x, z) => {
  for (const r of REGIONS) if (Math.hypot(x - r.x, z - r.z) < regionReach(r)) return r.key;
  return Math.abs(x) < SWAMP_HALF && Math.abs(z) < SWAMP_HALF ? 'swamp' : 'tracks';
};
/** The box a piece lies in, on whole metres. */
function boxOf(piece) {
  if (piece === 'swamp') return [-SWAMP_HALF, SWAMP_HALF, -SWAMP_HALF, SWAMP_HALF];
  const r = REGIONS.find(q => q.key === piece);
  return r ? [r.x - 72, r.x + 72, r.z - 72, r.z + 72] : [-MAP_BOUND, MAP_BOUND, -MAP_BOUND, MAP_BOUND];
}

/**
 * Build one piece of the ground, `rows` rows of squares at a time: yields between slices and returns the geometry. `step` is the
 * square's side (1 near, 4 for a region seen from afar).
 */
export function* groundSteps(piece, { step = 1, rows = 5 } = {}) {
  const [x0, x1, z0, z1] = boxOf(piece);
  const ni = Math.round((x1 - x0) / step), nj = Math.round((z1 - z0) / step);
  const W = ni + 3;
  // Heights on the grid and one line beyond it on every side, for the slopes at the edge.
  const H = new Float32Array(W * (nj + 3));
  for (let j = -1; j <= nj + 1; j++) {
    for (let i = -1; i <= ni + 1; i++) H[(j + 1) * W + i + 1] = landHeight(x0 + i * step, z0 + j * step);
    if ((j + 1) % rows === rows - 1) yield;
  }
  const at = (i, j) => H[(j + 1) * W + i + 1];
  const ids = new Int32Array((ni + 1) * (nj + 1)).fill(-1);
  const pos = [], nor = [], uvs = [], col = [], rut = [], wear = [], idx = [];
  const TILE = 7;
  const vertex = (i, j) => {
    const k = j * (ni + 1) + i;
    if (ids[k] >= 0) return ids[k];
    const x = x0 + i * step, z = z0 + j * step, y = at(i, j);
    const sx = (at(i + 1, j) - at(i - 1, j)) / (2 * step), sz = (at(i, j + 1) - at(i, j - 1)) / (2 * step);
    const L = Math.hypot(sx, 1, sz);
    const t = trackAt(x, z);
    pos.push(x, y, z);
    nor.push(-sx / L, 1 / L, -sz / L);
    uvs.push(x / TILE, z / TILE);
    // What the ground is made of is the material's business (ground-look.js); the mesh only says how shaded it is by the walls on it.
    const shade = contactShade(x, z);
    col.push(shade, shade, shade);
    const trod = wearAt(x, z, t);
    wear.push(trod, roofedAt(x, z), ...groundCover(x, z, y, trod));
    // No ruts where a stream has been cut through the track's bed (a bridge carries it there), nor on the shoulder.
    const on = t && t.d < TRACK_CLEAR && Math.abs(y - t.y) < 0.12;
    rut.push(on ? t.d : 12, on ? t.d * t.left : 12);
    return (ids[k] = pos.length / 3 - 1);
  };
  for (let j = 0; j < nj; j++) {
    for (let i = 0; i < ni; i++) {
      if (Math.max(at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)) < TAR_LEVEL) continue;
      if (ownerAt(x0 + (i + 0.5) * step, z0 + (j + 0.5) * step) !== piece) continue;
      const a = vertex(i, j), b = vertex(i + 1, j), c = vertex(i, j + 1), d = vertex(i + 1, j + 1);
      idx.push(a, c, b, b, c, d);
    }
    if (j % rows === rows - 1) yield;
  }
  const geo = new THREE.BufferGeometry();
  const f32 = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
  geo.setAttribute('position', f32(pos, 3));
  geo.setAttribute('normal', f32(nor, 3));
  geo.setAttribute('uv', f32(uvs, 2));
  geo.setAttribute('uv1', f32(uvs, 2));
  geo.setAttribute('color', f32(col, 3));
  geo.setAttribute('rut', f32(rut, 2));
  geo.setAttribute('wear', f32(wear, 4));
  geo.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/** Run a stepped build to its end at once. */
export function finishNow(steps) { let r; do r = steps.next(); while (!r.done); return r.value; }
export const buildGround = (piece, opts) => finishNow(groundSteps(piece, opts));
