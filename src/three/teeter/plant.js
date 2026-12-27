/**
 * teeter/plant.js — What works on the terraces besides the rooms: the beam pumps, the spring house and its lade, the
 * stair's lamps, the brine falling from pan to pan, the brine main. The big works have files of their own.
 *
 * Each builder in `PLANT_BUILDERS` takes the world and returns a Group in the WORLD frame (or null), with
 * `userData.colliders` in the world frame where a player could touch it (discs `{ x, z, r }`, boxes `{ minX, maxX,
 * minZ, maxZ }`). What moves (a pump's beam and rod, a fall of brine) is `noMerge` and handed back as a mover
 * (`userData.movers`: `{ update(t) }`). The far country is `phys: 'ambient'`: it is the horizon, not a place.
 *
 * ONLY LAMPS ARE LIT: a lamp is a `lampMark` (kettle/kit.js) the world pools; nothing here owns a light.
 */

import * as THREE from 'three';
import { part, between, rockGeometry, rng } from '../ember/kit.js';
import { kitFor } from '../kettle/kit.js';
import {
  LEVEL, FACE, PAN, STAIR, RAMP_L, SHELF, ROOMS, PUMP_PIERS, shaftOf, land
} from './terrace-plan.js';
import { relief } from './terrain.js';
import { Assembly, gableRoof, saltDrape } from './assembly.js';
import { buildAqueduct } from './aqueduct.js';
import { buildThornWorks } from './thornworks.js';
import { buildIncline, dressedArch } from './incline.js';
import { buildMills } from './mills.js';
import { buildCascade } from './cascade.js';
import { buildDressing, buildDoorLamps, FALLS } from './dressing.js';
import { buildValley } from './valley.js';

export { buildLampPost, buildLandingPad } from '../ember/plant.js';

// Through the shared kit, so a pump's pier and frame are built shapes laid in metres like everything else (the realism pass).
const cyl = (ctx, g, rt, rb, h, mat, x, y, z, seg = 18, cast = true) => { kitFor(ctx).cyl(g, [rt, rb, h, seg], mat, [x, y, z], null, cast); return g; };
const box = (ctx, g, w, h, d, mat, x, y, z, cast = true) => { kitFor(ctx).box(g, [w, h, d], mat, [x, y, z], null, cast); return g; };

/** The beam pump's reach: the pivot's height over its sole, the half-length of its beam, how far it tips, one stroke. */
export const PUMP = { pivotY: 3.4, half: 3.5, tip: 0.13, period: 7.0 };

/**
 * A beam pump. The origin is where it stands; a walking beam rocks on a pivot between two A-frames, a counterweight on
 * one end and a pump rod hung from the other. `pier` stands it on its own concrete pier with a standpipe under the rod
 * (a pump in a pan); without it, it stands on a pier already built and its rod (`rod` m long) goes down a shaft.
 */
export function buildBeamPump(ctx, { seed = 1, pier = true, rod: rodLen = 1.9 } = {}) {
  const { M } = ctx;
  const g = new THREE.Group();
  const { pivotY: PY, half: H } = PUMP;
  const y0 = pier ? 0.9 : 0;
  if (pier) {
    box(ctx, g, 3.6, 0.9, 2.4, M.concrete, 0, 0.45, 0);
    box(ctx, g, 1.3, 0.3, 1.3, M.concrete, H, 0.15, 0);
    cyl(ctx, g, 0.24, 0.28, 1.3, M.clad, H, 0.95, 0, 16);
    cyl(ctx, g, 0.32, 0.32, 0.12, M.darkSteel, H, 1.62, 0, 16);
  }
  const PYa = y0 + PY - 0.9;
  // The frame: a cast sole, two A-frames of squared timber with iron shoes, their cross-braces, a rung ladder, the bearings.
  const A = new Assembly(ctx, `pump-frame-${seed}`, { cell: 1e6 });
  A.span('castIron', -1.6, 1.6, y0, y0 + 0.14, -1.0, 1.0, { c: 0.02 });
  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) {
      A.beam('timber', [sx * 1.35, y0 + 0.14, sz * 0.82], [sx * 0.12, PYa - 0.2, sz * 0.46], 0.2, { c: 0.015 });
      A.box('castIron', [0.36, 0.3, 0.32], [sx * 1.32, y0 + 0.26, sz * 0.81], { c: 0.02 });
    }
    A.beam('timberDark', [-0.98, y0 + 0.95, sz * 0.74], [0.98, y0 + 0.95, sz * 0.74], 0.12);
    A.beam('timberDark', [-0.5, y0 + 1.72, sz * 0.63], [0.5, y0 + 1.72, sz * 0.63], 0.11);
    A.box('castIron', [0.56, 0.44, 0.24], [0, PYa - 0.02, sz * 0.46], { c: 0.04 });
    A.cyl('castIron', 0.13, 0.13, 0.3, 14, [0, PYa, sz * 0.52], { rot: [Math.PI / 2, 0, 0] });
  }
  for (const sx of [-1, 1]) { A.beam('darkSteel', [sx * 1.3, y0 + 0.4, -0.78], [sx * 0.72, y0 + 1.5, 0.66], 0.045); A.beam('darkSteel', [sx * 1.3, y0 + 0.4, 0.78], [sx * 0.72, y0 + 1.5, -0.66], 0.045); }
  for (let i = 0; i < 5; i++) A.rod('darkSteel', [-1.18 + i * 0.19, y0 + 0.5 + i * 0.36, 0.86 - i * 0.055], [-1.18 + i * 0.19, y0 + 0.5 + i * 0.36, 1.1 - i * 0.055], 0.018, 5);
  if (pier) for (let i = 0; i < 6; i++) saltDrape(A, [-1.7 + i * 0.6, y0, 1.21], [-1.1 + i * 0.6, y0, 1.21], [0, 0, 1], 0.6, seed * 10 + i, { step: 0.12, out: 0.07 });
  g.add(A.done());

  // The beam: two cast plates, deep at the pivot and drawn in to the ends, bolted together; an arched head each end,
  // the chain hanging from its rim; on the other end a caged weight of stone.
  const B = new Assembly(ctx, `pump-beam-${seed}`, { cell: 1e6, whole: true });
  const deep = t => 0.17 + 0.3 * Math.sqrt(Math.max(0, 1 - t * t)), web = [];
  for (let i = 0; i <= 16; i++) { const t = -1 + i / 8; web.push([t * (H - 0.3), -deep(t)]); }
  for (let i = 16; i >= 0; i--) { const t = -1 + i / 8; web.push([t * (H - 0.3), deep(t) * 0.8]); }
  const eye = (cx, w, h) => Array.from({ length: 14 }, (_, i) => [cx + Math.cos(i / 14 * 6.2832) * w, Math.sin(i / 14 * 6.2832) * h]);
  for (const sz of [-1, 1]) {
    B.slab('castIron', web, 0.05, [0, 0, sz * 0.17], { holes: [eye(-1.05, 0.55, 0.2), eye(1.05, 0.55, 0.2), eye(-2.25, 0.36, 0.13), eye(2.25, 0.36, 0.13)] });
    for (const t of [-2.75, -1.68, -0.42, 0.42, 1.68, 2.75]) B.cyl('castIron', 0.035, 0.035, 0.42, 6, [t, 0, 0], { rot: [Math.PI / 2, 0, 0] });
  }
  B.cyl('castIron', 0.1, 0.1, 1.34, 14, [0, 0, 0], { rot: [Math.PI / 2, 0, 0] });
  B.cyl('castIron', 0.3, 0.3, 0.46, 18, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], bevel: 0.03 });
  for (const e of [-1, 1]) {
    const head = Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * 0.44; return [e * Math.cos(a) * H, Math.sin(a) * H]; });
    B.slab('timberDark', [...head, [e * (H - 0.55), 0.24], [e * (H - 0.55), -0.24]], 0.26, [0, 0, 0]);
  }
  for (let r = 0; r < 4; r++) B.box('masonry', [0.86 - r * 0.05, 0.2, 0.56], [-H + 0.35, -0.98 + r * 0.21, 0], { c: 0.03 });
  for (const sx of [-0.46, 0.46]) for (const sz of [-0.31, 0.31]) B.beam('castIron', [-H + 0.35 + sx, -1.12, sz], [-H + 0.35 + sx * 0.7, 0.2, sz * 0.6], [0.06, 0.03]);
  B.box('castIron', [1.0, 0.05, 0.68], [-H + 0.35, -1.12, 0]);
  const beam = B.mover();
  beam.position.set(0, PYa, 0);
  g.add(beam);
  const rod = new THREE.Group();
  rod.userData.noMerge = true;
  rod.add(part(ctx, new THREE.CylinderGeometry(0.045, 0.045, rodLen, 8), M.steel, 0, -rodLen / 2, 0));
  rod.add(part(ctx, new THREE.CylinderGeometry(0.08, 0.08, 0.22, 10), M.darkSteel, 0, -0.1, 0));
  g.add(rod);
  const phase = seed * 1.7;
  const set = (a) => {
    beam.rotation.z = a;
    rod.position.set(H * Math.cos(a), PYa + H * Math.sin(a) - 0.5, 0);
  };
  set(0);
  g.userData.movers = [{ update: t => set(PUMP.tip * Math.sin((t / PUMP.period) * Math.PI * 2 + phase)) }];
  g.userData.pump = { set, PYa, rodLen };
  return g;
}

/** The pumps in the pans, and the one over room 6's shaft whose rod works the barrel in the room below. */
function buildPumps(w) {
  const g = new THREE.Group();
  g.name = 'beam-pumps';
  g.userData.movers = [];
  PUMP_PIERS.forEach((p, i) => {
    const pump = buildBeamPump(w.ctx, { seed: i + 1 });
    pump.position.set(p.x, LEVEL[p.terrace] + PAN.floor, p.z);
    pump.name = p.id;
    g.add(pump);
    g.userData.movers.push(...pump.userData.movers);
  });
  const r6 = ROOMS.find(r => r.shaft);
  const s = shaftOf(r6);
  const pierTop = LEVEL[r6.wall - 1] + 0.3;
  // The rod reaches from the beam's head down the shaft to a hand over the barrel's gland in the room (stations.js).
  const glandY = LEVEL[r6.wall] + PUMP_GLAND;
  const PYa = PUMP.pivotY - 0.9;
  const rodLen = pierTop + PYa - 0.5 - PUMP.half * Math.sin(PUMP.tip) - (glandY + 0.06);
  const pump = buildBeamPump(w.ctx, { seed: 5, pier: false, rod: rodLen });
  pump.position.set(s.cx - PUMP.half, pierTop, s.cz);
  pump.name = 'pump-shaft';
  g.add(pump);
  g.userData.movers.push(...pump.userData.movers);
  g.userData.colliders = [];
  g.userData.phys = undefined;
  return g;
}
/** How high over room 6's floor the pump barrel's gland stands (stations.js builds the barrel to it). */
export const PUMP_GLAND = 2.3;

/** The spring house at the shelf's north-east corner, and the stone lade that carries its brine west to the top pans. */
function buildSpring(w) {
  const k = kitFor(w), M = w.M;
  const g = new THREE.Group();
  g.name = 'spring-house';
  const y = LEVEL[0];
  const x0 = 86.5, x1 = 94.5, z0 = -33, z1 = -26.2;
  // Coursed walls on a plinth, long-and-short quoins, a dressed door to the shelf, a barred window each side of it, tiles.
  const A = new Assembly(w, 'spring-walls');
  const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, e = y + 3.7;
  A.span('masonry', x0, x1, y - 0.4, e, z0, z1, { c: 0.03 });
  A.span('coping', x0 - 0.14, x1 + 0.14, y - 0.3, y + 0.4, z0 - 0.14, z1 + 0.14, { c: 0.05 });
  A.span('coping', x0 - 0.18, x1 + 0.18, e - 0.28, e, z0 - 0.18, z1 + 0.18, { c: 0.05 });
  for (const x of [x0, x1]) for (const z of [z0, z1]) for (let i = 0; i < 7; i++) { const l = i % 2; A.box('coping', [l ? 0.86 : 0.54, 0.41, l ? 0.54 : 0.86], [x + (x === x0 ? 1 : -1) * (l ? 0.37 : 0.21), y + 0.62 + i * 0.43, z + (z === z0 ? 1 : -1) * (l ? 0.21 : 0.37)], { c: 0.03 }); }
  A.at(mx, y + 0.4, z1, 0, () => { dressedArch(A, 1.3, 1.9, 0, { sill: false, dark: 'paintBlue', bars: false }); A.box('darkSteel', [1.1, 0.09, 0.05], [0, 0.45, 0.06]); A.box('darkSteel', [1.1, 0.09, 0.05], [0, 1.7, 0.06]); });
  for (const s of [-1, 1]) A.at(mx + s * 2.5, y + 1.4, z1, 0, () => dressedArch(A, 0.9, 1.0, 0));
  gableRoof(A, x0, x1, z0, z1, e, 2.1, { axis: 'x', over: 0.55 });
  for (const x of [x0 + 0.15, x1 - 0.15]) A.slab('masonry', [[-(z1 - z0) / 2, 0], [(z1 - z0) / 2, 0], [0, 1.98]], 0.3, [x, e, mz], { ry: Math.PI / 2 });
  // The louvred cupola on the ridge, and the salt that has wept from the walls.
  A.span('timber', mx - 0.6, mx + 0.6, e + 1.5, e + 2.9, mz - 0.6, mz + 0.6, { c: 0.02 });
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { A.box('timberDark', [0.9, 0.14, 0.03], [mx, e + 2.15 + i * 0.18, mz + s * 0.62], { rot: [s * 0.5, 0, 0] }); A.box('timberDark', [0.03, 0.14, 0.9], [mx + s * 0.62, e + 2.15 + i * 0.18, mz], { rot: [0, 0, -s * 0.5] }); }
  gableRoof(A, mx - 0.6, mx + 0.6, mz - 0.6, mz + 0.6, e + 2.9, 0.5, { axis: 'x', over: 0.2, tails: false });
  saltDrape(A, [x0 - 0.15, y + 0.42, z0 + 1], [x0 - 0.15, y + 0.42, z1 - 0.5], [-1, 0, 0], 0.5, 3);
  g.add(A.done());
  // The outflow through the west end, and the lade: a stone trough on the ground with brine in it, to the pans.
  const lz = -25.2;
  k.box(g, [1.2, 0.8, 1.0], M.masonry, [x0 - 0.6, y + 0.4, lz]);
  const lx0 = SHELF.minX - 0.7, lx1 = x0 - 1.2;
  k.slab(g, [lx1 - lx0, 0.45, 0.9], M.masonry, [(lx0 + lx1) / 2, y + 0.225, lz], { tile: 1.6 });
  const water = new THREE.Mesh(w.own(new THREE.PlaneGeometry(lx1 - lx0, 0.6)), M.brine);
  water.rotation.x = -Math.PI / 2;
  water.position.set((lx0 + lx1) / 2, y + 0.4, lz);
  water.userData.phys = 'ambient';
  g.add(water);
  g.userData.colliders = [];
  return g;
}

/** The stair's lamps: a bracket lamp on each ramp's north wall, and a parapet standard on the south coping near the top. */
function buildStairLamps(w) {
  const k = kitFor(w), M = w.M;
  const g = new THREE.Group();
  g.name = 'stair-lamps';
  for (const kk of [1, 2, 3, 4]) {
    const F = FACE[kk];
    const at = x => LEVEL[kk] + (LEVEL[kk - 1] - LEVEL[kk]) * Math.min(1, Math.max(0, (x - F) / RAMP_L));
    // Lower half: the north wall stands well above the ramp, so the bracket bolts straight to the masonry.
    k.bracketLamp(g, F + 6, at(F + 6) + 3.0, STAIR.z0, [0, 0.5], { intensity: 7, distance: 12 });
    // Upper half: the south wall is only a low parapet over the upper terrace, so a steel standard carries the bracket.
    const x = F + 17, z = STAIR.z1 + 0.3, wallTop = LEVEL[kk - 1] + 0.7, lampY = at(x) + 3.0, postTop = lampY + 0.32;
    k.box(g, [0.24, 0.08, 0.24], M.darkSteel, [x, wallTop + 0.04, z], null, false);
    k.box(g, [0.08, postTop - (wallTop + 0.08), 0.08], M.darkSteel, [x, (wallTop + 0.08 + postTop) / 2, z]);
    k.bracketLamp(g, x, lampY, z, [0, -0.8], { intensity: 7, distance: 12 });
  }
  g.userData.colliders = [];
  return g;
}

/**
 * BRINE RUNS PAN TO PAN. Where a run of pans ends, the brine spills over the wall to the next terrace: a stone lip on the
 * coping, the sheet running down the face, a trough at its foot. Only away from the walk.
 */
function buildFalls(w) {
  const g = new THREE.Group();
  g.name = 'brine-falls';
  g.userData.movers = [];
  const A = new Assembly(w, 'brine-falls-stone', { cell: 1000 });
  for (const [wall, z] of FALLS) {
    const F = FACE[wall], top = LEVEL[wall - 1] + 0.1, foot = LEVEL[wall], drop = top - foot - 0.42;
    // The lip: a dished stone run out over the wall, crusted; the trough it falls to, with brine standing in it.
    A.span('masonry', F - 0.46, F + 0.05, top - 0.08, top + 0.03, z - 0.45, z + 0.45, { c: 0.02 });
    for (const e of [-1, 1]) A.span('masonry', F - 0.46, F + 0.05, top + 0.03, top + 0.13, z + e * 0.40 - 0.06, z + e * 0.40 + 0.06, { c: 0.02 });
    saltDrape(A, [F - 0.45, top - 0.02, z - 0.44], [F - 0.45, top - 0.02, z + 0.44], [-1, 0, 0], 0.7, wall * 10 + 3, { out: 0.07 });
    const T = [F - 1.05, F - 0.05, z - 0.8, z + 0.8];
    A.span('masonry', T[0], T[1], foot, foot + 0.12, T[2], T[3]);
    A.span('masonry', T[0], T[0] + 0.14, foot, foot + 0.5, T[2], T[3], { c: 0.025 }); for (const zz of [T[2], T[3] - 0.14]) A.span('masonry', T[0], T[1], foot, foot + 0.5, zz, zz + 0.14, { c: 0.025 });
    saltDrape(A, [T[0], foot + 0.5, T[2] + 0.1], [T[0], foot + 0.5, T[3] - 0.1], [-1, 0, 0], 0.4, wall * 10 + 4, { out: 0.05 });
    A.span('brine', T[0] + 0.12, T[1], foot + 0.36, foot + 0.38, T[2] + 0.12, T[3] - 0.12, { solid: false });
    // The water: over the lip in a curve, then straight down and a little out.
    const pos = [], uvs = [], idx = [], N = 14, W = 7;
    for (let j = 0; j <= N; j++) { const t = j / N, over = Math.min(1, t * 5), x = F - 0.30 - 0.20 * Math.sqrt(over) - 0.10 * t, y = top + 0.055 - 0.035 * over * over - Math.max(0, t - 0.08) / 0.92 * (drop + 0.02), half = 0.32 - 0.07 * t; for (let i = 0; i <= W; i++) { const u = i / W * 2 - 1; pos.push(x - 0.02 * Math.cos(u * 4 + wall), y, z + u * half); uvs.push((u * half + 0.35), t * drop); if (i && j) { const k = j * (W + 1) + i, p = k - W - 1; idx.push(p - 1, p, k - 1, p, k, k - 1); } } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const sheet = new THREE.Mesh(w.own(geo), w.M.fall); sheet.name = 'brine-fall'; Object.assign(sheet.userData, { phys: 'ambient', noMerge: true, noWeather: true }); sheet.renderOrder = 3; g.add(sheet);
  }
  const stone = A.done({ walkThrough: true }); g.add(stone); g.userData.partBoxes = stone.userData.partBoxes;
  g.userData.colliders = [];
  return g;
}

/* ================================================================== the far country */

/** The ground height at a far point AS DRAWN: the plan's land and the relief `terrain.js` lays on it. */
const ground = (x, z) => land(x, z) + relief(x, z);

/** South: the brine main, a pipe on A-trestles coming down the south spur to the valley. */
function brineMain(w, g) {
  const M = w.M;
  const pts = [];
  for (let t = 0; t <= 1.0001; t += 1 / 26) pts.push([110 - t * 380, 150 + Math.sin(t * 3) * 14]);
  let prev = null;
  for (const [x, z] of pts) {
    const y = ground(x, z) + 3.2;
    g.add(between(w.ctx, [x - 1.4, y - 3.4, z], [x, y, z], 0.1, M.timber, 6));
    g.add(between(w.ctx, [x + 1.4, y - 3.4, z], [x, y, z], 0.1, M.timber, 6));
    if (prev) g.add(between(w.ctx, prev, [x, y + 0.3, z], 0.32, M.steel, 10));
    prev = [x, y + 0.3, z];
  }
}

function buildFarCountry(w) {
  const g = new THREE.Group();
  g.name = 'far-country';
  g.userData.phys = 'ambient';
  brineMain(w, g);
  g.userData.colliders = [];
  return g;
}

export const PLANT_BUILDERS = [
  buildPumps, buildSpring, buildStairLamps, buildFalls, buildDressing, buildDoorLamps, buildMills,
  buildAqueduct, buildThornWorks, buildIncline, buildCascade, buildValley, buildFarCountry
];

void rng;
