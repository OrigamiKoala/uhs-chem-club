/**
 * mirrowen/terrain.js — Mirrowen's ground, its water and everything built of stone, steel and timber
 * that the walk stands on or inside: quay walls, the dry dock, the gates, the piers, the hulls, the
 * rooms and the passages down into the ships.
 *
 * ONE HEIGHT FUNCTION (`harbour-plan.js` `plan.height(x, z)`), ONE TERRAIN MESH to the horizon (±900 m).
 * Grid lines are snapped onto every volume edge and onto the band where a floor gives way to the land,
 * so each step falls inside the wall drawn on its plane. Decks, rooms, passages and hulls are cut out of
 * the terrain mesh and built here (`phys: 'ground'`, merged per material). The water is its own mesh,
 * drawn only over the sea bed and never inside a hull or the dock.
 */

import * as THREE from 'three';
import {
  fbm2, smooth, WATER, ICE, DOCK, SEABED, QUAY, TERRACE, EDGE, WALL_HALF, DOCK_PIT, PUMP_HOUSE, CANAL, DECK_KINDS, GAS_RISE
} from './harbour-plan.js';
import { floorOf } from '../lib/workings.js';
import { buildRibbon, buildDisc } from '../ember/terrain.js';
import { Forge } from './forge.js';
import { rng } from './kit.js';
import { lifeboat } from './ships.js';
import { pumpHouse, dockAltars } from './works.js';
import { kit, landLines } from '../lib/lite.js';

export { buildRibbon, buildDisc, fbm2 };

/* ======================================================================
   GRID AXES
   ====================================================================== */

function mergeLines(all, eps = 0.04) {
  const v = [...all].sort((a, b) => a - b);
  const out = [];
  for (const x of v) if (!out.length || x - out[out.length - 1] > eps) out.push(x);
  return out;
}

function axisLines(core, step, reach, snaps, grow = 1.075) {
  const pos = [];
  for (let v = 0; v <= core; v += step) pos.push(v);
  let v = core, s = step;
  while (v < reach) { s *= grow; v = Math.min(reach, v + s); pos.push(v); }
  return mergeLines([...pos.slice(1).reverse().map(p => -p), ...pos, ...snaps]);
}

/** Every plane a step can lie on, with the band either side where a floor gives way to the land. */
function snapLines(plan) {
  const xs = [], zs = [];
  const add = (arr, p) => arr.push(p, p - EDGE, p + EDGE, p - EDGE - 0.06, p + EDGE + 0.06);
  for (const v of plan.volumes) { add(xs, v.rect.minX); add(xs, v.rect.maxX); add(zs, v.rect.minZ); add(zs, v.rect.maxZ); }
  for (const h of plan.hulls) { add(xs, h.rect.minX); add(xs, h.rect.maxX); add(zs, h.rect.minZ); add(zs, h.rect.maxZ); }
  for (const r of [DOCK_PIT, PUMP_HOUSE]) { add(xs, r.minX); add(xs, r.maxX); add(zs, r.minZ); add(zs, r.maxZ); }
  add(xs, CANAL.maxX); add(zs, CANAL.minZ); add(zs, CANAL.maxZ);
  return { xs, zs };
}

/* ======================================================================
   THE TERRAIN MESH
   ====================================================================== */

export function buildMirrowenTerrainGeometry(plan) {
  const holes = plan.holes();
  const snap = snapLines(plan);
  const xs = axisLines(100, 5, 900, snap.xs);
  const zs = axisLines(100, 5, 900, snap.zs);
  const nx = xs.length, nz = zs.length;
  const own = kit.lite ? new Set([...axisLines(100, 5, 900, [])].map(v => v.toFixed(3))) : null, at = own ? landLines(xs, zs, { minX: -100, maxX: 100, minZ: -100, maxZ: 92 }, v => own.has(v.toFixed(3))) : null;

  const inHole = (x, z) => holes.some(h => x > h.minX && x < h.maxX && z > h.minZ && z < h.maxZ);
  const pos = new Float32Array(nx * nz * 3);
  const uv = new Float32Array(nx * nz * 2);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const x = xs[i], z = zs[j], k = j * nx + i;
      pos[k * 3] = x; pos[k * 3 + 1] = plan.surfaceHeight(x, z); pos[k * 3 + 2] = z;
      uv[k * 2] = x * 0.12; uv[k * 2 + 1] = z * 0.12;
    }
  }
  // Three surfaces, one mesh, one index group each (the materials `mirrowen.js` hands the mesh, in this order):
  // 0 snow (the hills and the sea ice), 1 granite setts (the quays and the terrace), 2 the dry dock's concrete floor.
  const idx = [[], [], []];
  for (let j = 0; j < nz - 1; j++) {
    const zc = (zs[j] + zs[j + 1]) / 2;
    for (let i = 0; i < nx - 1; i++) {
      const xc = (xs[i] + xs[i + 1]) / 2;
      if (inHole(xc, zc)) continue;
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1, list = idx[groundSurface(xc, zc, plan)];
      if (!at) { list.push(a, c, b, b, c, d); continue; }
      const [p, q, r, s] = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)];
      for (const [e, f, h] of [[p, r, q], [q, r, s]]) if (e !== f && f !== h && e !== h) list.push(e, f, h);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx.flat());
  let start = 0;
  idx.forEach((list, m) => { geo.addGroup(start, list.length, m); start += list.length; });
  geo.computeVertexNormals();
  // Which of the open land is ice (`water.js` landMaterial): the canal and the frozen sea.
  const ice = new Float32Array(nx * nz);
  for (let k = 0; k < nx * nz; k++) { const x = pos[k * 3], z = pos[k * 3 + 2]; ice[k] = !plan.volumeAt(x, z) && ((x > -71 && plan.seaIce(x, z)) || (x < CANAL.maxX && z > CANAL.minZ && z < CANAL.maxZ)) ? 1 : 0; }
  geo.setAttribute('ice', new THREE.BufferAttribute(ice, 1));
  return geo;
}

/** Which surface a cell of ground is : 0 snow, 1 setts, 2 dock concrete. */
function groundSurface(x, z, plan) {
  const v = plan.volumeAt(x, z);
  if (v && v.kind === 'dock') return 2;
  // Only what is built is paved (the quays, the terrace, the stair); the open land round them lies under snow.
  return v ? 1 : 0;
}

/**
 * CONTACT SHADE, painted into the site's picture (`water.js` siteMap): the sky cannot reach the foot of a wall, so the ground is a
 * little darker there. On the ice and the sea bed: along the foot of every quay and dock wall, round every hull and
 * round the boathouses' piles. On the quays: along every hull lying alongside and round the pump house.
 * Returns the factor (0.6..1) for a ground point.
 */
export function contactShader(plan) {
  const dRect = (x, z, r) => Math.hypot(Math.max(r.minX - x, 0, x - r.maxX), Math.max(r.minZ - z, 0, z - r.maxZ));
  const quays = plan.groundVols.filter(v => v.kind !== 'dock').map(v => v.rect);
  const hulls = plan.hulls.map(h => h.rect);
  const piles = plan.roofedVols.filter(v => v.room && (v.room.shell === 'thawShed' || v.room.shell === 'saltStore')).map(v => v.room.rect);
  const fall = (d, R) => 1 - smooth(0, R, d);
  return (x, z, y) => {
    let s = 0;
    if (y < QUAY - 0.5) {
      // Low ground: the ice, the sea bed, the dock floor.
      let dq = Infinity;
      for (const r of quays) dq = Math.min(dq, dRect(x, z, r));
      s = Math.max(s, fall(dq, 3.5) * 0.35);
      for (const r of hulls) s = Math.max(s, fall(dRect(x, z, r), 4) * 0.4);
      for (const r of piles) s = Math.max(s, fall(dRect(x, z, r), 3) * 0.3);
      if (y < DOCK + 0.5) {
        const wall = Math.min(x - DOCK_PIT.minX, DOCK_PIT.maxX - x, z - DOCK_PIT.minZ, DOCK_PIT.maxZ - z);
        if (wall > -0.01) s = Math.max(s, fall(wall, 2.5) * 0.35);
      }
    } else if (y < TERRACE - 0.5) {
      // The quays: a hull alongside shades the edge; the pump house its foot.
      for (const r of hulls) s = Math.max(s, fall(dRect(x, z, r), 2.5) * 0.25);
      s = Math.max(s, fall(dRect(x, z, PUMP_HOUSE), 2.0) * 0.3);
    }
    return 1 - s;
  };
}

/** The open water: one level sheet over the sea bed, never inside a hull or the dock. */
export function buildWaterGeometry(plan) {
  const snap = snapLines(plan);
  const xs = axisLines(100, 12, 900, snap.xs, 1.4);
  const zs = axisLines(100, 12, 900, snap.zs, 1.4);
  const pos = [], uv = [], idx = [], vmap = new Map();
  const vert = (i, j) => {
    const key = i * 100000 + j;
    if (vmap.has(key)) return vmap.get(key);
    const x = xs[i], z = zs[j];
    pos.push(x, 0, z); uv.push(x * 0.05, z * 0.05);
    vmap.set(key, pos.length / 3 - 1);
    return pos.length / 3 - 1;
  };
  for (let j = 0; j < zs.length - 1; j++) {
    const zc = (zs[j] + zs[j + 1]) / 2;
    for (let i = 0; i < xs.length - 1; i++) {
      const xc = (xs[i] + xs[i + 1]) / 2;
      if (!plan.isOpenWater(xc, zc)) continue;
      const a = vert(i, j), b = vert(i + 1, j), c = vert(i, j + 1), d = vert(i + 1, j + 1);
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** Pancake ice: rafts of round floes with raised rims, thickest along the walls. */
export function buildFloes(ctx, plan) {
  const group = new THREE.Group(); group.name = 'mirrowen-floes'; group.userData.phys = 'ambient'; group.userData.noMerge = true;
  const F = new Forge(ctx, 5), r = rng(0xf10e), put = [];
  // Where something stands in the water: the three hulls with their bows, the windjammer, the slip.
  const stands = [[-33, 38, -3, 19], [55, 75, -63, 20], [28, 39.6, -62, -8], [-20, -2, -37, -29], [-34.6, -19.4, -40.6, -5.4]];
  for (let t = 0; t < 5200 && put.length < 460; t++) {
    const x = -40 + r() * 132, z = -62 + r() * 84, R = 0.35 + Math.pow(r(), 2.2) * 1.9;
    if (!plan.isOpenWater(x, z) || !plan.isOpenWater(x + R, z) || !plan.isOpenWater(x - R, z) || !plan.isOpenWater(x, z + R) || !plan.isOpenWater(x, z - R)) continue;
    if (stands.some(([a, b, c, d]) => x > a - R && x < b + R && z > c - R && z < d + R)) continue;
    const n = fbm2(x * 0.055, z * 0.055, 71, 2); if (n < 0.50 + r() * 0.06) continue;
    if (put.some(p => Math.hypot(p[0] - x, p[1] - z) < p[2] + R + 0.05)) continue;
    put.push([x, z, R]);
    const seg = R > 1 ? 13 : 9, k = Array.from({ length: seg }, () => 0.88 + r() * 0.13), ring = (f, y) => k.map((q, i) => { const a = i / seg * Math.PI * 2; return [x + Math.cos(a) * R * q * f, WATER + y, z + Math.sin(a) * R * q * f]; });
    const h = 0.05 + R * 0.03; F.loft('floe', kit.lite ? [ring(1, -0.04), ring(0.94, h + 0.05), ring(0.02, h + 0.02)] : [ring(1, -0.04), ring(0.97, h + 0.05), ring(0.86, h + 0.06), ring(0.74, h), ring(0.02, h + 0.02)], { close: true, flip: true });
  }
  return F.finish(group, 'floes', { phys: 'ambient', shadow: false });
}

/** A side's segment `{ ax, az, bx, bz, side }` as a box spanning ±`half` about its plane between heights y0 and y1. */
function wallBox(B, key, seg, y0, y1, half = WALL_HALF, ext = half) {
  if (y1 - y0 < 0.01) return;
  if (seg.side === 'minX' || seg.side === 'maxX') {
    const lo = Math.min(seg.az, seg.bz) - ext, hi = Math.max(seg.az, seg.bz) + ext;
    B.span(key, seg.ax - half, seg.ax + half, y0, y1, lo, hi);
  } else {
    const lo = Math.min(seg.ax, seg.bx) - ext, hi = Math.max(seg.ax, seg.bx) + ext;
    B.span(key, lo, hi, y0, y1, seg.az - half, seg.az + half);
  }
}

/**
 * A course of dressed stones along a side's segment, between heights y0 and y1, ±`half` about its plane: the coping
 * on a quay wall, a kerb, the cap of a parapet. Cut into stones about `stone` m long, each a chunk (its arrises
 * rounded, its corners chipped), so the joints between them read as joints. Every stone lies inside the box the
 * course would have filled.
 */
function stoneCourse(B, key, seg, y0, y1, half, ext, { stone = 1.1, wear = 0.008, chip = 0.03 } = {}) {
  if (y1 - y0 < 0.01) return;
  const alongZ = seg.side === 'minX' || seg.side === 'maxX';
  const lo = (alongZ ? Math.min(seg.az, seg.bz) : Math.min(seg.ax, seg.bx)) - ext;
  const hi = (alongZ ? Math.max(seg.az, seg.bz) : Math.max(seg.ax, seg.bx)) + ext;
  const n = Math.max(1, Math.round((hi - lo) / stone));
  const L = (hi - lo) / n;
  const plane = alongZ ? seg.ax : seg.az;
  for (let i = 0; i < n; i++) {
    const c = lo + L * (i + 0.5);
    const [sx, sz, x, z] = alongZ ? [half * 2, L, plane, c] : [L, half * 2, c, plane];
    B.chunk(key, sx, y1 - y0, sz, x, (y0 + y1) / 2, z, 0, { round: 0.18, wear, chip, cell: 0.75 });
  }
}

/** A point `d` metres outside a segment's middle (the side's outward normal). */
function outside(seg, d) {
  const mx = (seg.ax + seg.bx) / 2, mz = (seg.az + seg.bz) / 2;
  return [mx - seg.dirX * d, mz - seg.dirZ * d];
}

/* ======================================================================
   THE SHELLS
   ====================================================================== */

export function buildHarbourShells(ctx, plan) {
  const group = new THREE.Group();
  group.name = 'mirrowen-shells';
  group.userData.phys = 'ground';
  group.userData.noWeather = true;
  const B = new Forge(ctx, 3);

  edges(B, plan);
  decks(B, plan);
  for (const v of plan.roofedVols) {
    if (v.kind === 'room') room(B, plan, v);
    else passage(B, plan, v);
  }
  for (const h of plan.hulls) hull(B, plan, h);
  dockAltars(B);
  pumpHouse(B);
  quayFurniture(B, plan);
  return B.finish(group, 'shell', { phys: 'ground' });
}

/* ---------------------------------------------- the edges of the walk */

/** The ground under the far side of a wall: another volume's floor, or the land. */
function beyond(plan, seg, d = 0.65) {
  const [x, z] = outside(seg, d);
  const v = plan.volumeAt(x, z);
  return { v, y: v ? floorOf(v, x, z) : plan.landHeight(x, z) };
}

function edges(B, plan) {
  for (const v of [...plan.groundVols, ...plan.deckVols]) {
    const segs = [...plan.wallSegments(v).map(s => ({ ...s, kind: 'wall' })), ...plan.barriers.filter(b => b.volume === v.id).map(b => ({ ...b, kind: b.opening.kind }))];
    const isDeck = DECK_KINDS.includes(v.kind);
    for (const s of segs) {
      const len = Math.hypot(s.bx - s.ax, s.bz - s.az);
      const n = Math.max(1, Math.ceil(len / 2));
      const inHull = Boolean(plan.hullAt(...outside(s, 0.1)) || plan.hullAt(...outside(s, -0.1)));
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n;
        const p = { ...s, ax: s.ax + (s.bx - s.ax) * t0, az: s.az + (s.bz - s.az) * t0, bx: s.ax + (s.bx - s.ax) * t1, bz: s.az + (s.bz - s.az) * t1 };
        const ya = floorOf(v, p.ax, p.az), yb = floorOf(v, p.bx, p.bz);
        const lo = Math.min(ya, yb), hi = Math.max(ya, yb);
        const far = beyond(plan, p);
        if (far.v && (far.v.kind === 'room' || far.v.kind === 'passage')) continue;   // the room draws its own wall
        const ext = i === 0 || i === n - 1 ? WALL_HALF : 0.02;
        if (isDeck || inHull) {
          // A closed edge on a deck: a steel screen where the deck meets the closed part of the hull.
          if (s.kind === 'wall') wallBox(B, 'hullPlate', inboard(plan, p), lo, lo + 0.9, 0.08, 0.02);
          continue;
        }
        const key = v.kind === 'dock' || v.kind === 'ramp' && v.id === 'dock-stair' ? 'concrete' : 'granite';
        // Granite walls end in a dressed coping course; concrete ones in a cast capping, worn less.
        const cope = key === 'granite' ? { stone: 1.1 } : { stone: 2.0, wear: 0.004, chip: 0.012 };
        if (far.y < lo - 0.5) {
          // A drop: the quay wall, the dock wall or the stair's side, from the bed of the water or the floor below.
          const bottom = far.v ? far.y - 0.3 : far.y < WATER - 1 ? SEABED - 0.3 : far.y - 1.0;
          if (s.kind === 'kerb') {
            wallBox(B, key, p, bottom, hi, WALL_HALF, ext);
            stoneCourse(B, 'granite', p, hi, hi + 0.32, 0.36, ext + 0.06);
          } else if (s.kind === 'wall') {
            wallBox(B, key, p, bottom, hi + 0.95, WALL_HALF, ext);
            stoneCourse(B, key, p, hi + 0.95, hi + 1.1, WALL_HALF + 0.05, ext + 0.04, cope);
          } else {
            // An open edge (a railing on it): the wall to just under the walk, and its coping flush with the walk.
            wallBox(B, key, p, bottom, hi - 0.28, WALL_HALF, ext);
            stoneCourse(B, key, p, hi - 0.28, hi + 0.02, WALL_HALF + 0.06, ext + 0.02, cope);
          }
        } else if (far.y > hi + 0.5) {
          // Retaining: up to the walk beyond (it has its own rail), or up to the land and a parapet on it.
          const top = far.v ? far.y : far.y + 1.05;
          if (far.v) wallBox(B, key, p, lo - 0.3, top, WALL_HALF, ext);
          else {
            wallBox(B, key, p, lo - 0.3, top - 0.15, WALL_HALF, ext);
            stoneCourse(B, key, p, top - 0.15, top, WALL_HALF + 0.05, ext + 0.04, cope);
          }
        } else if (s.kind === 'wall') {
          // A closed side on level ground: a yard wall 2.4 m high, the backs of the warehouses beyond it.
          const top = Math.max(hi, far.y) + 2.4;
          wallBox(B, key, p, lo - 0.2, top - 0.16, WALL_HALF, ext);
          stoneCourse(B, key, p, top - 0.16, top, WALL_HALF + 0.05, ext + 0.04, cope);
        }
      }
      if (s.kind === 'bulwark') { if (!onShell(plan, s)) bulwark(B, within(plan, s), floorOf(v, s.ax, s.az), floorOf(v, s.bx, s.bz)); }
      else if (s.kind === 'rail' || s.kind === 'bay' || (isDeck && s.kind === 'kerb')) rail(B, s, floorOf(v, s.ax, s.az), floorOf(v, s.bx, s.bz));
    }
  }
}

/** A bulwark across a deck stops short of the plating at the ship's sides. */
const within = (plan, s) => {
  const h = plan.hulls.find(q => s.ax >= q.rect.minX - 0.01 && s.bx <= q.rect.maxX + 0.01 && s.az >= q.rect.minZ - 0.01 && s.bz <= q.rect.maxZ + 0.01); if (!h) return s;
  const x = v => Math.min(h.rect.maxX - 0.16, Math.max(h.rect.minX + 0.16, v)), z = v => Math.min(h.rect.maxZ - 0.16, Math.max(h.rect.minZ + 0.16, v));
  return { ...s, ax: x(s.ax), bx: x(s.bx), az: z(s.az), bz: z(s.bz) };
};
/** Does a deck's edge lie on its ship's side? The lofted hull carries its own bulwark there. */
const onShell = (plan, s) => plan.hulls.some(h => (h.bow === 'west' ? s.side.endsWith('Z') && Math.abs(s.az - h.rect[s.side]) < 0.01 && s.ax >= h.rect.minX - 1 && s.bx <= h.rect.maxX + 1 : s.side.endsWith('X') && Math.abs(s.ax - h.rect[s.side]) < 0.01 && s.az >= h.rect.minZ - 1 && s.bz <= h.rect.maxZ + 1));

/** A piece of deck edge kept inside its ship's plating: its ends stop short of the hull's sides. */
const inboard = (plan, p, d = 0.16) => {
  const h = plan.hulls.find(q => { const r = q.rect; return (p.ax + p.bx) / 2 > r.minX - 0.01 && (p.ax + p.bx) / 2 < r.maxX + 0.01 && (p.az + p.bz) / 2 > r.minZ - 0.01 && (p.az + p.bz) / 2 < r.maxZ + 0.01; });
  if (!h) return p;
  const x = v => Math.min(h.rect.maxX - d, Math.max(h.rect.minX + d, v)), z = v => Math.min(h.rect.maxZ - d, Math.max(h.rect.minZ + d, v));
  return { ...p, ax: x(p.ax), bx: x(p.bx), az: z(p.az), bz: z(p.bz) };
};

/** An open steel railing: a toe board, two rails and posts at 2.4 m. Below the eye, so a drop is seen over it. */
function rail(B, s, ya, yb) {
  const H = 1.05;
  const dx = s.bx - s.ax, dz = s.bz - s.az;
  const len = Math.hypot(dx, dz);
  B.beam('darkSteel', [s.ax, ya + 0.08, s.az], [s.bx, yb + 0.08, s.bz], 0.06, 0.16);
  // Tube rails on round stanchions, each stanchion on a small base plate.
  B.tube('paintYellow', [s.ax, ya + H, s.az], [s.bx, yb + H, s.bz], 0.03);
  B.tube('paintYellow', [s.ax, ya + H * 0.52, s.az], [s.bx, yb + H * 0.52, s.bz], 0.022);
  const n = Math.max(1, Math.round(len / 2.4));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = s.ax + dx * t, y = ya + (yb - ya) * t, z = s.az + dz * t;
    B.cyl('darkSteel', 0.032, 0.032, H, 8, x, y + H / 2, z);
    B.cyl('darkSteel', 0.07, 0.07, 0.02, 8, x, y + 0.01, z);
  }
}

/** A ship's bulwark: a steel plate 1.1 m high, stiffened by stays, a rail along its top. */
function bulwark(B, s, ya, yb) {
  const H = 1.1;
  const dx = s.bx - s.ax, dz = s.bz - s.az;
  const len = Math.hypot(dx, dz);
  const [px, pz] = [s.dirX * 0.18, s.dirZ * 0.18];
  B.beam('hullPlate', [s.ax - px, ya + H / 2, s.az - pz], [s.bx - px, yb + H / 2, s.bz - pz], 0.1, H);
  B.beam('darkSteel', [s.ax - px, ya + H + 0.02, s.az - pz], [s.bx - px, yb + H + 0.02, s.bz - pz], 0.2, 0.04);
  B.tube('darkSteel', [s.ax - px, ya + H + 0.07, s.az - pz], [s.bx - px, yb + H + 0.07, s.bz - pz], 0.05);
  const n = Math.max(1, Math.round(len / 1.8));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    B.box('darkSteel', 0.08, H * 0.9, 0.08, s.ax + dx * t - px * 0.2 + s.dirX * 0.06, ya + (yb - ya) * t + H * 0.45, s.az + dz * t - pz * 0.2 + s.dirZ * 0.06);
  }
}

/* ---------------------------------------------- built floors: gangways, piers, gates, decks */

function decks(B, plan) {
  for (const v of plan.deckVols) {
    const r = v.rect;
    const f = v.floor;
    const graded = f.y1 !== undefined && f.y1 !== f.y0;
    const key = v.kind === 'pier' ? 'timber' : v.kind === 'gate' ? 'timber' : 'deckPlate';
    if (graded) {
      const along = f.axis;
      const [a, b] = along === 'x' ? [[r.minX, (r.minZ + r.maxZ) / 2], [r.maxX, (r.minZ + r.maxZ) / 2]] : [[(r.minX + r.maxX) / 2, r.minZ], [(r.minX + r.maxX) / 2, r.maxZ]];
      const ya = floorOf(v, a[0], a[1]), yb = floorOf(v, b[0], b[1]);
      const w = along === 'x' ? r.maxZ - r.minZ : r.maxX - r.minX;
      B.beam(key, [a[0], ya - 0.12, a[1]], [b[0], yb - 0.12, b[1]], w, 0.24);
      // Treads across a gangway, so it reads as one.
      if (v.kind === 'gangway') {
        const n = Math.round((along === 'x' ? r.maxX - r.minX : r.maxZ - r.minZ) / 0.45);
        for (let i = 1; i < n; i++) {
          const t = i / n;
          const x = along === 'x' ? r.minX + (r.maxX - r.minX) * t : (r.minX + r.maxX) / 2;
          const z = along === 'x' ? (r.minZ + r.maxZ) / 2 : r.minZ + (r.maxZ - r.minZ) * t;
          const y = floorOf(v, x, z);
          if (along === 'x') B.box('darkSteel', 0.05, 0.05, w - 0.3, x, y + 0.02, z);
          else B.box('darkSteel', w - 0.3, 0.05, 0.05, x, y + 0.02, z);
        }
      }
    } else {
      const R = plan.hullAt((r.minX + r.maxX) / 2, (r.minZ + r.maxZ) / 2)?.rect, on = (v, a, b) => (R ? Math.min(b - 0.1, Math.max(a + 0.1, v)) : v);
      B.span(key, on(r.minX, R?.minX, R?.maxX), on(r.maxX, R?.minX, R?.maxX), f.y0 - 0.3, f.y0, on(r.minZ, R?.minZ, R?.maxZ), on(r.maxZ, R?.minZ, R?.maxZ));
    }

    // What holds it up.
    if (v.kind === 'pier') {
      for (let x = r.minX + 0.4; x <= r.maxX; x += 2) {
        for (const z of [r.minZ + 0.4, r.maxZ - 0.4]) {
          const top = floorOf(v, x, z) - 0.3;
          B.cyl('timberDark', 0.17, 0.2, top - SEABED, 8, x, (top + SEABED) / 2, z);
        }
        B.box('timberDark', 0.22, 0.26, r.maxZ - r.minZ, x, floorOf(v, x, r.minZ) - 0.43, (r.minZ + r.maxZ) / 2);
      }
    } else if (v.kind === 'gate') {
      // The gate leaves under the walk: two mitred leaves of greenheart and steel, meeting at the middle.
      const alongX = r.maxX - r.minX > r.maxZ - r.minZ;
      const base = v.id === 'gate' ? DOCK - 0.2 : SEABED;
      const top = f.y0 - 0.3;
      if (alongX) {
        const mid = (r.minX + r.maxX) / 2, cz = (r.minZ + r.maxZ) / 2;
        B.box('timberDark', mid - r.minX, top - base, 1.1, (r.minX + mid) / 2, (top + base) / 2, cz - 0.35, 0, 0.06, 0);
        B.box('timberDark', r.maxX - mid, top - base, 1.1, (mid + r.maxX) / 2, (top + base) / 2, cz - 0.35, 0, -0.06, 0);
        for (let y = base + 1.4; y < top; y += 1.6) B.span('darkSteel', r.minX, r.maxX, y, y + 0.22, cz - 0.95, cz - 0.85);
      } else {
        const mid = (r.minZ + r.maxZ) / 2, cx = (r.minX + r.maxX) / 2;
        B.box('timberDark', 1.1, top - base, mid - r.minZ, cx, (top + base) / 2, (r.minZ + mid) / 2, 0, 0.06, 0);
        B.box('timberDark', 1.1, top - base, r.maxZ - mid, cx, (top + base) / 2, (mid + r.maxZ) / 2, 0, -0.06, 0);
        for (let y = base + 1.4; y < top; y += 1.6) B.span('darkSteel', cx + 0.6, cx + 0.7, y, y + 0.22, r.minZ, r.maxZ);
        // The balance beams and the capstans on the lock's walls.
        for (const z of [r.minZ - 1.6, r.maxZ + 1.6]) B.cyl('darkSteel', 0.4, 0.5, 0.8, 12, cx, f.y0 + 0.4, z);
      }
    } else if (v.kind === 'gangway') {
      // Two stringers under the treads and a roller at the foot.
      const along = f.axis;
      for (const off of [-1, 1]) {
        if (along === 'z') {
          const x = (r.minX + r.maxX) / 2 + off * ((r.maxX - r.minX) / 2 - 0.15);
          B.beam('darkSteel', [x, floorOf(v, x, r.minZ) - 0.35, r.minZ], [x, floorOf(v, x, r.maxZ) - 0.35, r.maxZ], 0.12, 0.3);
        } else {
          const z = (r.minZ + r.maxZ) / 2 + off * ((r.maxZ - r.minZ) / 2 - 0.15);
          B.beam('darkSteel', [r.minX, floorOf(v, r.minX, z) - 0.35, z], [r.maxX, floorOf(v, r.maxX, z) - 0.35, z], 0.12, 0.3);
        }
      }
    }
  }
}

/* ---------------------------------------------- the rooms */

const ROOM_MAT = {
  deckhouse: { wall: 'shipWhite', roof: 'deckPlate', floor: 'deckPlate' },
  pumpRoom: { wall: 'tankSteel', roof: 'darkSteel', floor: 'grating' },
  pumpWell: { wall: 'concrete', roof: 'concrete', floor: 'concrete' },
  hold: { wall: 'holdSteel', roof: 'hatch', floor: 'timberDark' },
  thawShed: { wall: 'timber', roof: 'roofSheet', floor: 'timber' },
  saltStore: { wall: 'boards', roof: 'roofSheet', floor: 'timber' },
  waterLab: { wall: 'brick', roof: 'slate', floor: 'timber' },
  evaporator: { wall: 'shipWhite', roof: 'darkSteel', floor: 'grating' },
  gasHouse: { wall: 'brickYellow', roof: 'slate', floor: 'concrete' },
  stillHouse: { wall: 'brickYellow', roof: 'slate', floor: 'concrete' },
  coldStore: { wall: 'ashlar', roof: 'roofSheet', floor: 'concrete' }
};

/** How high a room's walls stand: to its roof, or up to the ground round it when it is sunk below that. */
function wallTop(plan, v) {
  const rm = v.room;
  let top = rm.floor + rm.top + 0.45;
  if (rm.shell === 'pumpWell') top = Math.max(top, QUAY);
  return top;
}

/**
 * A hipped roof as one closed solid: four sloping faces from the eaves rectangle (at `y`) up to a ridge `rise`
 * above, inset `inset` from the short ends, and a flat soffit under the eaves.
 */
function hipRoof(x0, x1, z0, z1, y, rise, inset) {
  const cz = (z0 + z1) / 2;
  const ra = [x0 + inset, y + rise, cz], rb = [x1 - inset, y + rise, cz];
  const A = [x0, y, z0], Bq = [x1, y, z0], C = [x1, y, z1], D = [x0, y, z1];
  const tris = [
    A, rb, Bq, A, ra, rb,      // the north slope
    C, ra, D, C, rb, ra,       // the south slope
    Bq, rb, C,                 // the east hip
    D, ra, A,                  // the west hip
    A, Bq, C, A, C, D          // the soffit
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
  g.computeVertexNormals();
  return g;
}

/** Corner boards up the four outside corners of a boarded room, from `y0` to `y1`. */
function cornerBoards(B, r, y0, y1) {
  const o = WALL_HALF + 0.05;
  for (const x of [r.minX - o, r.maxX + o]) for (const z of [r.minZ - o, r.maxZ + o]) B.span('timberDark', x - 0.1, x + 0.1, y0, y1, z - 0.1, z + 0.1);
}

function room(B, plan, v) {
  const rm = v.room;
  const r = rm.rect;
  const y0 = rm.floor;
  const M = ROOM_MAT[rm.shell];
  const top = wallTop(plan, v);
  const roofY = y0 + rm.top;
  const W = r.maxX - r.minX, D = r.maxZ - r.minZ;
  const cx = (r.minX + r.maxX) / 2, cz = (r.minZ + r.maxZ) / 2;

  // Floor.
  B.span(M.floor, r.minX - 0.3, r.maxX + 0.3, y0 - 0.4, y0, r.minZ - 0.3, r.maxZ + 0.3);
  if (rm.shell === 'thawShed' || rm.shell === 'saltStore') {
    // On piles over the basin.
    for (let x = r.minX + 0.5; x < r.maxX; x += 3.25) {
      for (let z = r.minZ + 0.5; z < r.maxZ; z += 3.25) B.cyl('timberDark', 0.2, 0.24, y0 - 0.4 - SEABED, 8, x, (y0 - 0.4 + SEABED) / 2, z);
    }
    B.span('timberDark', r.minX - 0.3, r.maxX + 0.3, y0 - 0.75, y0 - 0.4, r.minZ - 0.3, r.minZ + 0.1);
    B.span('timberDark', r.minX - 0.3, r.maxX + 0.3, y0 - 0.75, y0 - 0.4, r.maxZ - 0.1, r.maxZ + 0.3);
  }

  // Walls, the door and window gaps left out.
  for (const s of plan.wallSegments(v)) wallBox(B, M.wall, s, y0 - 0.4, top);
  // Over every gap: a header from the door head up to the wall's top; under a window, its sill.
  for (const op of v.openings) {
    const plane = op.side === 'minX' ? r.minX : op.side === 'maxX' ? r.maxX : op.side === 'minZ' ? r.minZ : r.maxZ;
    const seg = op.side === 'minX' || op.side === 'maxX'
      ? { side: op.side, ax: plane, az: op.lo, bx: plane, bz: op.hi }
      : { side: op.side, ax: op.lo, az: plane, bx: op.hi, bz: plane };
    if (op.kind === 'window') {
      wallBox(B, M.wall, seg, y0 - 0.4, y0 + 1.15, WALL_HALF, 0);
      wallBox(B, M.wall, seg, y0 + 3.1, top, WALL_HALF, 0);
      wallBox(B, 'glass', seg, y0 + 1.15, y0 + 3.1, 0.03, 0);
      const along = op.side === 'minZ' || op.side === 'maxZ';
      for (let t = op.lo; t <= op.hi + 0.01; t += (op.hi - op.lo) / 6) {
        if (along) B.span('darkSteel', t - 0.07, t + 0.07, y0 + 1.15, y0 + 3.1, plane - 0.12, plane + 0.12);
        else B.span('darkSteel', plane - 0.12, plane + 0.12, y0 + 1.15, y0 + 3.1, t - 0.07, t + 0.07);
      }
      continue;
    }
    if (op.kind === 'bay') {
      // The open end over the slip: a rail across it, a beam overhead.
      rail(B, { ...seg, dirX: 0, dirZ: 0 }, y0, y0);
      wallBox(B, M.wall, seg, y0 + 4.8, top, WALL_HALF, 0);
      continue;
    }
    wallBox(B, M.wall, seg, y0 + 4.7, top, WALL_HALF, 0);
  }

  if (rm.shell === 'gasHouse') {
    // The mole carried out under it: battered masonry from the sea bed, a dressed course at the floor.
    for (const s of ['minZ', 'maxZ', 'maxX']) {
      const seg = s === 'maxX' ? { side: s, ax: r.maxX, az: r.minZ, bx: r.maxX, bz: r.maxZ } : { side: s, ax: r.minX, az: r[s], bx: r.maxX, bz: r[s] };
      wallBox(B, 'granite', seg, SEABED - 0.3, y0 - 0.42, WALL_HALF + 0.22);
      stoneCourse(B, 'granite', seg, y0 - 0.42, y0 + 0.34, WALL_HALF + 0.12, WALL_HALF + 0.12, { stone: 1.0 });
    }
  }

  // The roof and what makes each room its own.
  const roofSlab = key => B.span(key, r.minX - 0.4, r.maxX + 0.4, roofY, roofY + 0.45, r.minZ - 0.4, r.maxZ + 0.4);
  /** A doorway lower than the other rooms': the wall brought down to a lintel, the two leaves folded back outside. For a door in the `maxX` wall. */
  const lowDoor = (lintel, leaf) => {
    const dr = rm.door, seg = { side: dr.side, ax: r[dr.side], az: dr.lo, bx: r[dr.side], bz: dr.hi };
    wallBox(B, M.wall, seg, y0 + 3.45, y0 + 4.7, WALL_HALF, 0);
    B.span(lintel, r.maxX - 0.34, r.maxX + 0.34, y0 + 3.1, y0 + 3.45, dr.lo - 0.3, dr.hi + 0.3);
    for (const [a, b] of [[dr.lo - 2.04, dr.lo - 0.04], [dr.hi + 0.04, dr.hi + 2.04]]) {
      B.span(leaf, r.maxX + 0.37, r.maxX + 0.43, y0 + 0.05, y0 + 3.05, a, b);
      for (const y of [0.4, 1.5, 2.7]) B.span('timberDark', r.maxX + 0.43, r.maxX + 0.46, y0 + y, y0 + y + 0.16, a + 0.05, b - 0.05);
    }
    return { seg };
  };
  switch (rm.shell) {
    case 'deckhouse': {
      roofSlab(M.roof);
      // Deck beams under the roof, the wheelhouse front's eyebrow over the windows, and the radar mast's foot.
      for (let x = r.minX + 1.4; x < r.maxX; x += 2.2) B.span('darkSteel', x - 0.1, x + 0.1, roofY - 0.32, roofY, r.minZ, r.maxZ);
      B.span(M.roof, r.minX - 0.4, r.maxX + 0.4, roofY - 0.1, roofY + 0.05, r.minZ - 1.4, r.minZ - 0.3);
      break;
    }
    case 'pumpRoom': {
      roofSlab(M.roof);
      // Web frames down the bulkheads and the deck longitudinals overhead.
      for (let x = r.minX + 1.75; x < r.maxX; x += 3.5) {
        B.span('darkSteel', x - 0.06, x + 0.06, y0, roofY, r.maxZ - 0.6, r.maxZ - 0.3);
        B.span('darkSteel', x - 0.06, x + 0.06, roofY - 0.5, roofY, r.minZ, r.maxZ);
      }
      for (let z = r.minZ + 1.75; z < r.maxZ; z += 3.5) {
        B.span('darkSteel', r.minX + 0.3, r.minX + 0.6, y0, roofY, z - 0.06, z + 0.06);
        B.span('darkSteel', r.maxX - 0.6, r.maxX - 0.3, y0, roofY, z - 0.06, z + 0.06);
      }
      break;
    }
    case 'pumpWell': {
      roofSlab(M.roof);
      // Two concrete downstand beams carry the pump house floor; the sump grating along the back wall.
      for (const z of [r.minZ + 4.6, r.maxZ - 4.6]) B.span('concrete', r.minX, r.maxX, roofY - 0.7, roofY, z - 0.3, z + 0.3);
      break;
    }
    case 'hold': {
      // The hatch covers on the coaming, frames down the hull's sides and the stringer at half depth.
      B.span(M.roof, r.minX - 0.4, r.maxX + 0.4, roofY, roofY + 0.45, r.minZ - 0.4, r.maxZ + 0.4);
      for (let x = r.minX + 2; x < r.maxX - 1; x += 2.8) B.span('hatch', x - 0.08, x + 0.08, roofY + 0.45, roofY + 0.62, r.minZ - 0.4, r.maxZ + 0.4);
      for (let x = r.minX + 0.8; x < r.maxX; x += 1.4) {
        for (const z of [r.minZ + 0.42, r.maxZ - 0.42]) B.span('holdSteel', x - 0.05, x + 0.05, y0, roofY, z - 0.12, z + 0.12);
      }
      for (const z of [r.minZ + 0.55, r.maxZ - 0.55]) B.span('darkSteel', r.minX + 0.3, r.maxX - 0.3, y0 + 2.6, y0 + 2.75, z - 0.25, z + 0.25);
      break;
    }
    case 'thawShed': {
      // A pitched roof on timber trusses, the ridge running east to the slip.
      const ridge = roofY + 2.6;
      B.at(cx + 0.3, 0, cz, 0, () => B.roof(M.roof, W + 0.6, D, roofY, ridge - roofY, { over: 0.6, thick: 0.1, snow: 0.24, ice: 0.7 }));
      cornerBoards(B, r, y0 - 0.75, roofY);
      for (let x = r.minX + 0.3; x <= r.maxX + 0.1; x += 2.8) {
        B.span('timberDark', x - 0.1, x + 0.1, roofY - 0.25, roofY, r.minZ, r.maxZ);
        B.beam('timberDark', [x, roofY, r.minZ], [x, ridge - 0.1, cz], 0.16, 0.2);
        B.beam('timberDark', [x, roofY, r.maxZ], [x, ridge - 0.1, cz], 0.16, 0.2);
        B.span('timberDark', x - 0.07, x + 0.07, roofY, ridge - 0.1, cz - 0.07, cz + 0.07);
      }
      // Gable infill over the west wall; the east gable open over the slip.
      B.at(0, 0, cz, 0, () => B.gable(M.wall, D, ridge - roofY - 0.15, roofY, r.minX, 0.5));
      // The slip: rails running down from the open end into the water.
      for (const z of [cz - 2.2, cz + 2.2]) B.beam('darkSteel', [r.maxX, y0 - 0.2, z], [r.maxX + 16, WATER - 1.8, z], 0.2, 0.3);
      // The launch frozen on its cradle half way down the slip, ice crusted along its waterline.
      {
        const lx = r.maxX + 6.5, ly = y0 - 0.2 + (WATER - 1.8 - y0 + 0.2) * (6.5 / 16);
        const tilt = Math.atan2(WATER - 1.8 - y0, 16);
        B.turned(lx, ly, cz, 0, 0, tilt, () => { for (const x of [-2.2, 0, 2.2]) { B.box('timberDark', 0.3, 0.4, 5.0, x, 0.25, 0); for (const z of [-0.9, 0.9]) B.beam('timberDark', [x, 0.45, z * 1.6], [x, 1.25, z * 1.15], 0.18, 0.22); } for (const z of [-2.2, 2.2]) B.box('timberDark', 5.4, 0.26, 0.3, 0, 0.2, z); B.at(0, 1.62, 0, 0, () => lifeboat(B, 7.6, 2.7)); });
      }
      for (let x = r.maxX + 1; x < r.maxX + 16; x += 3) {
        const y = y0 - 0.2 + (WATER - 1.8 - y0 + 0.2) * ((x - r.maxX) / 16);
        B.cyl('timberDark', 0.18, 0.2, y - SEABED, 8, x, (y + SEABED) / 2, cz - 2.2);
        B.cyl('timberDark', 0.18, 0.2, y - SEABED, 8, x, (y + SEABED) / 2, cz + 2.2);
      }
      break;
    }
    case 'saltStore': {
      // A hipped roof over a boarded store; a loading hatch in the north gable.
      const rise = 2.2;
      // A true hip: four sheeted slopes to a short ridge, a fascia round the eaves, boards up the corners.
      B.span('timberDark', r.minX - 0.5, r.maxX + 0.5, roofY + 0.45, roofY + 0.6, r.minZ - 0.5, r.maxZ + 0.5);
      B.geo(M.roof, hipRoof(r.minX - 0.5, r.maxX + 0.5, r.minZ - 0.5, r.maxZ + 0.5, roofY + 0.6, rise, (D + 1) / 2 * 0.85));
      B.geo('drift', hipRoof(r.minX - 0.3, r.maxX + 0.3, r.minZ - 0.3, r.maxZ + 0.3, roofY + 0.72, rise + 0.06, (D + 1) / 2 * 0.85));
      for (const [a, b] of [[[r.minX, r.minZ], [r.maxX, r.minZ]], [[r.minX, r.maxZ], [r.maxX, r.maxZ]], [[r.minX, r.minZ], [r.minX, r.maxZ]], [[r.maxX, r.minZ], [r.maxX, r.maxZ]]]) { const o = p => [p[0] + (p[0] < cx ? -0.5 : 0.5), roofY + 0.44, p[1] + (p[1] < cz ? -0.5 : 0.5)]; B.icicles(o(a), o(b), 0.6, 2.4); }
      cornerBoards(B, r, y0 - 0.75, roofY + 0.45);
      roofSlab('timber');
      for (let z = r.minZ + 1.5; z < r.maxZ; z += 2.75) B.span('timberDark', r.minX, r.maxX, roofY - 0.3, roofY, z - 0.1, z + 0.1);
      // Posts of the frame showing on the inside of the boards.
      for (let x = r.minX + 0.6; x < r.maxX; x += 2.6) {
        for (const z of [r.minZ + 0.36, r.maxZ - 0.36]) B.span('timberDark', x - 0.09, x + 0.09, y0, roofY, z - 0.06, z + 0.06);
      }
      break;
    }
    case 'waterLab': {
      // A brick laboratory on a granite plinth, dressed stone at its corners, a slate roof with its gables to the quay and to the land.
      const eaves = roofY + 0.45, rise = 3.4, din = WALL_HALF + 0.03;
      roofSlab('timber');
      for (let z = r.minZ + 1.5; z < r.maxZ; z += 2.75) B.span('timberDark', r.minX, r.maxX, roofY - 0.26, roofY, z - 0.09, z + 0.09);
      B.at(cx, 0, cz, 0, () => B.roof(M.roof, W + 0.6, D, eaves, rise, { over: 0.5, thick: 0.1, snow: 0.26, ice: 0.7 }));
      for (const [x, d] of [[r.minX, 1], [r.maxX, -1]]) B.at(0, 0, cz, 0, () => B.gable(M.wall, D, rise - 0.15, eaves, x + d * 0.02, 0.5));
      for (const s of plan.wallSegments(v)) wallBox(B, 'granite', s, y0 - 0.4, y0 + 0.62, WALL_HALF + 0.05, 0);
      for (const x of [r.minX, r.maxX]) for (const z of [r.minZ, r.maxZ]) for (let i = 0, y = y0 - 0.4; y < eaves - 0.05; i++, y += 0.46) {
        const long = 0.34 + (i % 2) * 0.24, wide = 0.34 + ((i + 1) % 2) * 0.24, dx = x < cx ? 1 : -1, dz = z < cz ? 1 : -1;
        // An L of stone in the thickness of the two walls, so nothing of it stands in the room.
        const span = (a, b, c, d) => B.span('ashlar', Math.min(a, b), Math.max(a, b), y, Math.min(eaves, y + 0.45), Math.min(c, d), Math.max(c, d)), T = WALL_HALF - 0.02;
        span(x - dx * 0.35, x + dx * (T + long), z - dz * 0.35, z + dz * T); span(x - dx * 0.35, x + dx * T, z + dz * T, z + dz * (T + wide));
      }
      const { seg } = lowDoor('ashlar', 'doorGreen');
      // Plastered inside, over a boarded dado.
      const lined = (s, a, b, key) => wallBox(B, key, { ...s, ax: s.ax + s.dirX * din, bx: s.bx + s.dirX * din, az: s.az + s.dirZ * din, bz: s.bz + s.dirZ * din }, a, b, 0.03, 0);
      for (const s of plan.wallSegments(v)) { lined(s, y0, y0 + 1.1, 'siding'); lined(s, y0 + 1.1, roofY, 'plasterWhite'); }
      const win = v.openings.find(q => q.kind === 'window');
      if (win) { const s = { side: win.side, ax: r[win.side], az: win.lo, bx: r[win.side], bz: win.hi, dirX: win.side === 'minX' ? 1 : -1, dirZ: 0 }; lined(s, y0, y0 + 1.12, 'siding'); lined(s, y0 + 3.13, roofY, 'plasterWhite'); }
      lined({ ...seg, dirX: -1, dirZ: 0 }, y0 + 3.45, roofY, 'plasterWhite');
      // The stack over the drying oven, a pot on it.
      { const x = r.minX + 2.6, z = r.minZ + 1.0; B.span('brick', x - 0.45, x + 0.45, eaves, eaves + 4.4, z - 0.45, z + 0.45); B.span('ashlar', x - 0.55, x + 0.55, eaves + 4.4, eaves + 4.62, z - 0.55, z + 0.55); B.cyl('pot', 0.17, 0.21, 0.7, 14, x, eaves + 4.97, z); }
      break;
    }
    case 'stillHouse': {
      // Yellow brick on a granite plinth; inside, rolled joists carry shallow brick vaults. Slates over it, and a louvred ventilator along the ridge.
      const eaves = roofY + 0.45, rise = 3.2, T = 0.34;
      for (let x = r.minX + 1.0; x < r.maxX - 0.5; x += 1.5) { B.span('darkSteel', x - 0.1, x + 0.1, roofY - 0.02, roofY, r.minZ, r.maxZ); B.span('darkSteel', x - 0.012, x + 0.012, roofY, roofY + 0.2, r.minZ, r.maxZ); }
      for (let x = r.minX - 0.5; x < r.maxX; x += 1.5) for (let i = 0; i < 6; i++) {
        const a = Math.max(r.minX, x + i * 0.25), b = Math.min(r.maxX, x + (i + 1) * 0.25); if (b - a < 0.02) continue;
        const up = t => roofY + 0.02 + 0.2 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - x) / 1.5))); B.beam('brickYellow', [(a + b) / 2, (up(a) + up(b)) / 2 + 0.06, r.minZ], [(a + b) / 2, (up(a) + up(b)) / 2 + 0.06, r.maxZ], 0.27, 0.12);
      }
      B.span('concrete', r.minX - 0.3, r.maxX + 0.3, roofY + 0.3, roofY + 0.45, r.minZ - 0.3, r.maxZ + 0.3);
      B.at(cx, 0, cz, 0, () => B.roof(M.roof, W + 0.6, D, eaves, rise, { over: 0.5, thick: 0.1, snow: 0.26, ice: 0.7 }));
      for (const [x, d] of [[r.minX, 1], [r.maxX, -1]]) B.at(0, 0, cz, 0, () => B.gable(M.wall, D, rise - 0.15, eaves, x + d * 0.02, 0.5));
      for (const s of plan.wallSegments(v)) wallBox(B, 'granite', s, y0 - 0.4, y0 + 0.62, WALL_HALF + 0.05, 0);
      for (const z of [r.minZ, r.maxZ]) for (let i = 0; i < 5; i++) { const x = r.minX + 0.3 + (W - 0.6) * i / 4, o = z < cz ? -1 : 1; B.span('brickYellow', x - 0.3, x + 0.3, y0 + 0.6, eaves - 0.3, Math.min(z + o * T, z + o * (T + 0.16)), Math.max(z + o * T, z + o * (T + 0.16))); }
      {
        const y = eaves + rise - 0.55, h = 1.5; B.span('timberDark', cx - 3.6, cx + 3.6, y, y + 0.35, cz - 0.95, cz + 0.95); for (const x of [-3.55, -1.2, 1.2, 3.55]) for (const z of [-0.88, 0.88]) B.span('timberDark', cx + x - 0.07, cx + x + 0.07, y + 0.35, y + h, cz + z - 0.07, cz + z + 0.07);
        for (const s of [-1, 1]) for (let i = 0; i < 7; i++) B.turned(cx, y + 0.45 + i * 0.15, cz + s * 0.86, s * 0.7, 0, 0, () => B.box('timber', 7.1, 0.025, 0.17, 0, 0, 0)); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) B.turned(cx + s * 3.55, y + 0.45 + i * 0.15, cz, 0, 0, -s * 0.7, () => B.box('timber', 0.17, 0.025, 1.7, 0, 0, 0));
        B.at(cx, 0, cz, 0, () => B.roof(M.roof, 7.4, 2.1, y + h, 0.7, { over: 0.25, thick: 0.08, snow: 0.2, ice: 0.4 }));
      }
      lowDoor('granite', 'doorGreen');
      break;
    }
    case 'coldStore': {
      // Dressed stone, thick and windowless, limewashed inside over cork; sheet iron on the roof, two small ventilators, insulated doors.
      const eaves = roofY + 0.45, rise = 2.5, din = WALL_HALF + 0.03;
      roofSlab('boards');
      for (let z = r.minZ + 1.5; z < r.maxZ; z += 2.75) B.span('timberDark', r.minX, r.maxX, roofY - 0.28, roofY, z - 0.1, z + 0.1);
      B.at(cx, 0, cz, 0, () => B.roof(M.roof, W + 0.6, D, eaves, rise, { over: 0.6, thick: 0.1, snow: 0.28, ice: 0.8 }));
      for (const [x, d] of [[r.minX, 1], [r.maxX, -1]]) B.at(0, 0, cz, 0, () => B.gable(M.wall, D, rise - 0.15, eaves, x + d * 0.02, 0.5));
      for (const s of plan.wallSegments(v)) wallBox(B, 'granite', s, y0 - 0.4, y0 + 0.5, WALL_HALF + 0.07, 0);
      for (const x of [cx - 3.4, cx + 3.4]) { const y = eaves + rise - 0.15; B.cyl('ironGreen', 0.26, 0.3, 0.7, 18, x, y + 0.3, cz); B.cyl('ironGreen', 0.12, 0.46, 0.22, 18, x, y + 0.86, cz); for (let i = 0; i < 4; i++) B.cyl('ironGreen', 0.02, 0.02, 0.16, 6, x + 0.2 * Math.cos(i * 1.571), y + 0.7, cz + 0.2 * Math.sin(i * 1.571)); }
      const { seg } = lowDoor('granite', 'shipWhite');
      const lined = (s, a, b, key) => wallBox(B, key, { ...s, ax: s.ax + s.dirX * din, bx: s.bx + s.dirX * din, az: s.az + s.dirZ * din, bz: s.bz + s.dirZ * din }, a, b, 0.03, 0);
      for (const s of plan.wallSegments(v)) { lined(s, y0, y0 + 0.24, 'granite'); lined(s, y0 + 0.24, roofY, 'plasterWhite'); }
      lined({ ...seg, dirX: -1, dirZ: 0 }, y0 + 3.45, roofY, 'plasterWhite');
      break;
    }
    case 'gasHouse': {
      // Long-and-short granite quoins, a corbelled eaves course, and a slate roof carried on wrought-iron trusses that show from inside.
      const o = WALL_HALF + 0.06;
      for (const x of [r.minX - o + 0.2, r.maxX + o - 0.2]) for (const z of [r.minZ - o + 0.2, r.maxZ + o - 0.2]) for (let y = y0 + 0.34, i = 0; y < top - 0.3; y += 0.42, i++) B.chunk('granite', i % 2 ? 0.62 : 0.4, 0.4, i % 2 ? 0.4 : 0.62, x + (i % 2 ? (x < cx ? 0.11 : -0.11) : 0), y + 0.2, z + (i % 2 ? 0 : z < cz ? 0.11 : -0.11), 0, { round: 0.1, wear: 0.006, chip: 0.02 });
      for (const z of [r.minZ, r.maxZ]) B.span('brickDark', r.minX - 0.42, r.maxX + 0.42, top - 0.22, top, z - 0.42, z + 0.42);
      const rise = GAS_RISE;
      B.at(cx, 0, cz, 0, () => B.roof(M.roof, W + 0.6, D + 0.6, top, rise, { over: 0.45, thick: 0.12, snow: 0.22, ice: 0.6 }));
      for (const x of [r.minX, r.maxX]) B.at(0, 0, cz, 0, () => B.gable(M.wall, D + 0.6, rise - 0.12, top, x, 0.5));
      // The trusses: two rafters of tee iron, a tie with its turnbuckle, struts and rods, and the match-boarding the slates are nailed to.
      for (let x = r.minX + 1.75; x < r.maxX; x += 3.5) {
        const foot = top - 0.05, head = top + rise - 0.24, half = D / 2 - 0.3;
        for (const s of [-1, 1]) {
          B.beam('ironGreen', [x, foot, cz + s * half], [x, head, cz], 0.12, 0.14);
          B.tube('ironGreen', [x, foot, cz + s * half], [x, foot + 0.35, cz], 0.022, 8);
          B.beam('ironGreen', [x, foot + 0.18, cz + s * half * 0.5], [x, (foot + head) / 2 - 0.04, cz + s * half * 0.5], 0.06, 0.06);
          B.tube('ironGreen', [x, foot + 0.18, cz + s * half * 0.5], [x, head - 0.1, cz], 0.016, 8);
          B.box('ironGreen', 0.3, 0.34, 0.3, x, foot - 0.16, cz + s * (half - 0.02));
        }
        B.tube('ironGreen', [x, foot + 0.35, cz], [x, head, cz], 0.02, 8); B.cyl('ironGreen', 0.05, 0.05, 0.2, 12, x, foot + 0.35, cz);
      }
      // The wall rafters: a deep board against each gable, close under the boarding.
      for (const x of [r.minX + 0.31, r.maxX - 0.31]) for (const s of [-1, 1]) {
        const out = D / 2 - 0.32, low = rise * (1 - out / (D / 2 + 0.3));
        B.beam('timberDark', [x, top + low - 0.4, cz + s * out], [x, top + rise - 0.4, cz], 0.1, 0.42);
      }
      for (const s of [-1, 1]) for (const t of [0.22, 0.5, 0.78]) B.beam('timberDark', [r.minX, top + rise * (1 - t) - 0.2, cz + s * D / 2 * t], [r.maxX, top + rise * (1 - t) - 0.2, cz + s * D / 2 * t], 0.09, 0.16);
      for (const s of [-1, 1]) { const run = Math.hypot(D / 2, rise), a = Math.atan2(rise, D / 2); B.turned(cx, top + rise - 0.17, cz, s * a, 0, 0, () => B.box('boards', W - 0.6, 0.03, run - 0.25, 0, 0, s * run / 2)); }
      // The door: a granite lintel over the opening and two ledged leaves folded back flat on the wall inside.
      B.chunk('granite', 0.74, 0.42, rm.door.hi - rm.door.lo + 0.9, r.minX, y0 + 4.9, (rm.door.lo + rm.door.hi) / 2, 0, { round: 0.1 });
      for (const [a, b] of [[rm.door.lo - 2.9, rm.door.lo - 0.06], [rm.door.hi + 0.06, rm.door.hi + 2.9]]) {
        const x = r.minX + 0.36;
        for (let z = a; z < b - 0.02; z += 0.237) B.span('doorGreen', x - 0.03, x + 0.03, y0 + 0.06, y0 + 4.3, z + 0.004, z + 0.233);
        for (const y of [0.5, 2.2, 3.9]) { B.span('doorGreen', x + 0.03, x + 0.065, y0 + y, y0 + y + 0.2, a, b); B.span('darkSteel', x + 0.065, x + 0.078, y0 + y + 0.07, y0 + y + 0.13, a + 0.05, b - 0.05); }
      }
      break;
    }
    case 'evaporator': {
      roofSlab(M.roof);
      for (let z = r.minZ + 1.4; z < r.maxZ; z += 2.2) B.span('darkSteel', r.minX, r.maxX, roofY - 0.3, roofY, z - 0.08, z + 0.08);
      break;
    }
    default: roofSlab(M.roof);
  }
}

/* ---------------------------------------------- the passages down into the hulls */

function passage(B, plan, v) {
  const r = v.rect;
  const f = v.floor;
  const H = v.roof ?? 3.4;
  const hullDeck = plan.hulls.find(h => h.rect.minX <= r.minX && h.rect.maxX >= r.maxX && h.rect.minZ <= r.minZ && h.rect.maxZ >= r.maxZ)?.deck ?? QUAY;
  const along = f.axis;
  const lo = Math.min(f.y0, f.y1), hi = Math.max(f.y0, f.y1);
  // The floor: one sloped slab with treads.
  const a = along === 'x' ? [f.from, (r.minZ + r.maxZ) / 2] : [(r.minX + r.maxX) / 2, f.from];
  const b = along === 'x' ? [f.to, (r.minZ + r.maxZ) / 2] : [(r.minX + r.maxX) / 2, f.to];
  const w = along === 'x' ? r.maxZ - r.minZ : r.maxX - r.minX;
  const span0 = along === 'x' ? [r.minX, r.maxX] : [r.minZ, r.maxZ];
  // Floor in short level pieces following the grade (a slab per 0.5 m, top at the floor).
  for (let s = span0[0]; s < span0[1] - 0.01; s += 0.5) {
    const s1 = Math.min(span0[1], s + 0.5);
    const yy = Math.max(floorOf(v, along === 'x' ? s : a[0], along === 'x' ? a[1] : s), floorOf(v, along === 'x' ? s1 : a[0], along === 'x' ? a[1] : s1));
    if (along === 'x') B.span('grating', s, s1, yy - 0.3, yy, r.minZ, r.maxZ);
    else B.span('grating', r.minX, r.maxX, yy - 0.3, yy, s, s1);
  }
  // Handrails along both sides.
  for (const off of [0.42, w - 0.42]) {
    const pa = along === 'x' ? [a[0], r.minZ + off] : [r.minX + off, a[1]];
    const pb = along === 'x' ? [b[0], r.minZ + off] : [r.minX + off, b[1]];
    B.beam('brass', [pa[0], floorOf(v, pa[0], pa[1]) + 0.95, pa[1]], [pb[0], floorOf(v, pb[0], pb[1]) + 0.95, pb[1]], 0.05, 0.05);
  }
  // Walls.
  // The roof: sloped above the floor until it meets the deck, then flat under the deck.
  const pts = [];
  const n = 24;
  for (let i = 0; i <= n; i++) {
    const t = span0[0] + (span0[1] - span0[0]) * (i / n);
    const fy = floorOf(v, along === 'x' ? t : a[0], along === 'x' ? a[1] : t);
    pts.push([t, Math.max(fy + H, hullDeck - 0.45)]);
  }
  // Walls: the ends square, the sides cut to the roof's slope, so what stands over a deck is a low hatch hood and not a box.
  const roofAt = t => { for (let i = 0; i < n; i++) if (t <= pts[i + 1][0] + 1e-6) { const k = (t - pts[i][0]) / (pts[i + 1][0] - pts[i][0]); return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k; } return pts[n][1]; };
  for (const s of plan.wallSegments(v)) {
    const side = along === 'x' ? s.side.endsWith('Z') : s.side.endsWith('X');
    if (!side) { wallBox(B, 'shipWhite', s, lo - 0.4, roofAt(along === 'x' ? s.ax : s.az) + 0.3); continue; }
    const t0 = along === 'x' ? Math.min(s.ax, s.bx) : Math.min(s.az, s.bz), t1 = along === 'x' ? Math.max(s.ax, s.bx) : Math.max(s.az, s.bz), at = along === 'x' ? s.az : s.ax;
    const cuts = [t0, ...pts.map(p => p[0]).filter(t => t > t0 + 0.05 && t < t1 - 0.05), t1], sign = along === 'x' ? 1 : -1;
    const poly = [[t0, lo - 0.4], [t1, lo - 0.4], ...cuts.reverse().map(t => [t, roofAt(t) + 0.3])].map(([t, y]) => [t * sign, y]);
    B.prism('shipWhite', sign > 0 ? poly : poly.reverse(), WALL_HALF * 2, g => { g.translate(0, 0, -WALL_HALF); if (along === 'x') g.translate(0, 0, at); else g.rotateY(Math.PI / 2).translate(at, 0, 0); });
  }
  for (let i = 0; i < n; i++) {
    const [t0, y0] = pts[i], [t1, y1] = pts[i + 1];
    if (along === 'x') B.beam('darkSteel', [t0, y0 + 0.2, (r.minZ + r.maxZ) / 2], [t1, y1 + 0.2, (r.minZ + r.maxZ) / 2], w + 0.6, 0.4);
    else B.beam('darkSteel', [(r.minX + r.maxX) / 2, y0 + 0.2, t0], [(r.minX + r.maxX) / 2, y1 + 0.2, t1], w + 0.6, 0.4);
  }
  // Headers over each end where the roof stands above the door head.
  for (const op of v.openings) {
    const plane = op.side === 'minX' ? r.minX : op.side === 'maxX' ? r.maxX : op.side === 'minZ' ? r.minZ : r.maxZ;
    const seg = op.side === 'minX' || op.side === 'maxX' ? { side: op.side, ax: plane, az: op.lo, bx: plane, bz: op.hi } : { side: op.side, ax: op.lo, az: plane, bx: op.hi, bz: plane };
    const fy = floorOf(v, seg.ax, seg.az);
    const next = plan.byId?.get?.(op.to) ?? plan.volumes.find(q => q.id === op.to);
    // Into a room, up behind the room's own door head, so nothing outside is seen over the hood.
    wallBox(B, 'shipWhite', seg, fy + H - 0.02, Math.max(fy + H + 0.35, roofAt(along === 'x' ? seg.ax : seg.az) + 0.3, next?.room ? fy + Math.min(next.room.top, 5) : 0), WALL_HALF * 0.9, 0);
  }
}

/* ---------------------------------------------- the hulls */

/** Where each hull's sides run straight, along its length (`ships.js` fwd and aft, in the world's frame). */
const STRAIGHT = { icebreaker: [-22, 32], tanker: [-48.6, 11], freighter: [-94.6, -56] };

/** The deck over the closed parts of a hull's straight body. Its shell, its ends and what stands on it are `ships.js`. */
function hull(B, plan, h) {
  const r = { ...h.rect }, deck = h.deck;
  // The deck over the closed parts of the hull: split the body by every volume edge inside it, plate what no volume holds.
  const inside = plan.volumes.filter(v => v.rect.minX >= r.minX - 1e-6 && v.rect.maxX <= r.maxX + 1e-6 && v.rect.minZ >= r.minZ - 1e-6 && v.rect.maxZ <= r.maxZ + 1e-6);
  // The body narrows toward the stem and the stern before its rect ends: from there the deck is lofted with the hull.
  const [fwd, aft] = STRAIGHT[h.id];
  if (h.bow === 'west') { r.minX = fwd; r.maxX = aft; } else { r.minZ = fwd; r.maxZ = aft; }
  const xs = [...new Set([r.minX, r.maxX, ...inside.flatMap(v => [v.rect.minX, v.rect.maxX])])].filter(q => q >= r.minX && q <= r.maxX).sort((a, b) => a - b);
  const zs = [...new Set([r.minZ, r.maxZ, ...inside.flatMap(v => [v.rect.minZ, v.rect.maxZ])])].filter(q => q >= r.minZ && q <= r.maxZ).sort((a, b) => a - b);
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < zs.length - 1; j++) {
      const mx = (xs[i] + xs[i + 1]) / 2, mz = (zs[j] + zs[j + 1]) / 2;
      if (inside.some(v => mx > v.rect.minX && mx < v.rect.maxX && mz > v.rect.minZ && mz < v.rect.maxZ)) continue;
      const in0 = (v, a, b) => Math.min(b - 0.1, Math.max(a + 0.1, v)), R = h.rect;   // short of the plating, which stands on the rect's own line
      B.span('deckPlate', in0(xs[i], R.minX, R.maxX), in0(xs[i + 1], R.minX, R.maxX), deck - 0.3, deck, in0(zs[j], R.minZ, R.maxZ), in0(zs[j + 1], R.minZ, R.maxZ));
    }
  }
}

/* ---------------------------------------------- what hangs on the quay walls */

/** Iron ladders let into the walls, mooring rings, tyres on ropes, a shelf of ice where the tide left it. */
function quayFurniture(B, plan) {
  const r = rng(0x9a7);
  for (const b of plan.barriers) {
    if (b.opening.kind !== 'kerb') continue;
    const len = Math.hypot(b.bx - b.ax, b.bz - b.az), ux = (b.bx - b.ax) / len, uz = (b.bz - b.az) / len, [ox, oz] = outside(b, 1), mx = (b.ax + b.bx) / 2, mz = (b.az + b.bz) / 2, nx = ox - mx, nz = oz - mz;
    const at = (t, d) => [b.ax + ux * t + nx * d, b.az + uz * t + nz * d], wet = (t, d = 0.7) => { const [x, z] = at(t, d); return !plan.volumeAt(x, z) && plan.landHeight(x, z) < WATER - 1 && !plan.hulls.some(h => x > h.rect.minX - 1.2 && x < h.rect.maxX + 1.2 && z > h.rect.minZ - 1.2 && z < h.rect.maxZ + 1.2); };
    for (let t = 4 + r() * 3; t < len - 2; t += 13 + r() * 6) {
      if (!wet(t)) continue;
      const [x, z] = at(t, 0.42); B.ladder('rusted', [x, WATER - 0.7, z], [x, 0.22, z], 0.46, 0.024, [ux, 0, uz]); for (const s of [-1, 1]) B.tube('rusted', [x + ux * 0.23 * s, 0.22, z + uz * 0.23 * s], [x + ux * 0.23 * s - nx * 0.3, 0.42, z + uz * 0.23 * s - nz * 0.3], 0.024, 6);
    }
    for (let t = 2 + r() * 2; t < len - 1; t += 5.5 + r() * 2) { if (!wet(t)) continue; const [x, z] = at(t, 0.36); B.ring('rusted', 0.17, 0.03, x, -0.95, z, 0, Math.atan2(nx, nz), 14, 6); B.box('rusted', 0.16, 0.16, 0.08, x, -0.76, z, 0, Math.atan2(nx, nz)); }
    // The tide's ice: a broken shelf along the foot of the wall, hung with icicles.
    for (let t = 0.5; t < len - 0.5; t += 0.9 + r() * 0.7) { if (!wet(t)) continue; const w = 0.8 + r() * 0.8, d = 0.28 + r() * 0.35, [x, z] = at(t, 0.28 + d / 2), a = Math.atan2(nx, nz); B.chunk('ice', w, 0.22 + r() * 0.3, d, x, WATER + 0.28 + r() * 0.22, z, a, { round: 0.3, chip: 0.12, wear: 0.04, cell: 0.3 }); }
    for (let t = 0; t < len; t += 6) if (wet(Math.min(len - 0.6, t + 3), 0.6)) { const p = at(t, 0.38), q = at(Math.min(len, t + 6), 0.38); B.icicles([p[0], -0.02, p[1]], [q[0], -0.02, q[1]], 0.6, 2.6); }
  }
}
