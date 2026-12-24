/**
 * kettle/plant.js — What the works has besides its building and its hosts: the blast furnace and its stoves behind the
 * cast house, the yard, and the far country.
 *
 * Each builder takes the world and returns a Group with its origin on the ground and `userData.colliders =
 * [{ x, z, r }]` (discs, in the group's own frame, where a body can actually touch it). The lamp post and the landing
 * pad are Ember Reach's own generic builders: they ask only for the materials `lantern`, `concrete`, `rusted` and
 * `darkSteel`.
 */

import * as THREE from 'three';
import { MeshBasicNodeMaterial } from 'three/webgpu';
import { uv, vec2, vec3, float, smoothstep, length, attribute, mix, dot, normalize, sqrt, max } from 'three/tsl';
import { weatherFbm } from '../gpu/tsl-lib.js';
import { KETTLE_SUN, ktSkyUniforms } from './atmosphere.js';
import { kitFor } from './kit.js';
import { gearFor } from './gear.js';

export { buildLampPost, buildLandingPad } from '../ember/plant.js';

/** The colour of iron running from the tap hole: the one fire in the works. Hotter and redder than a lamp. */
export const FURNACE_FIRE = 0xff7a2c;

/** A work lamp in Kettle: a carbon filament run a little under its volts, warm white and not orange. */
export const KETTLE_LAMP = 0xffdfbe;

/**
 * THE BLAST FURNACE, behind the cast house's end wall, with its two stoves and the stack. Its breast (the firebrick
 * front the tap hole is in) fills the hole the plan leaves in that wall, so from the cast house floor the furnace is
 * the end of the room. The iron runs from the tap hole in a sand-lined runner across the floor to the lip of the
 * tapping pit: that iron is the ONE FIRE in the works, one source in the lamp pool, and it does not bloom.
 */
export function buildFurnace(w) {
  const { M } = w;
  const k = kitFor(w), G = gearFor(w, k);
  const F = w.data.works.furnace;
  const g = new THREE.Group();
  g.name = 'furnace';
  g.position.set(F.x, 0, F.z);
  const wallZ = w.plan.byId.get('cast').rect.minZ - F.z;            // the cast house's end wall, in the furnace's frame
  const SEG = 44;
  k.cyl(g, [F.r + 0.5, F.r + 0.7, 1.0, SEG], M.concrete, [0, 0.5, 0]);
  G.lathe(g, [[F.r, 1.0], [F.r, 6.2]], M.firebrickWall, 0, 0, 0, SEG);                    // the hearth, in its hoops
  for (const y of [1.6, 2.7, 3.8, 4.9, 6.0]) k.cyl(g, [F.r + 0.06, F.r + 0.06, 0.2, SEG], M.darkSteel, [0, y, 0], null, false);
  G.lathe(g, [[F.r, 6.2], [5.4, 10.4]], M.shell, 0, 0, 0, SEG);     // the bosh
  G.lathe(g, [[5.4, 10.4], [3.6, 22.4]], M.shell, 0, 0, 0, SEG);    // the shaft
  for (let y = 10.6; y < 22.4; y += 1.68) { const r = 5.45 - (y - 10.4) * 0.15; k.cyl(g, [r, r, 0.15, SEG], M.darkSteel, [0, y, 0], null, false); }
  for (let i = 0; i < 12; i++) {                                    // the columns that carry the shaft's weight past the hearth
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    k.strut(g, [Math.sin(a) * (F.r + 0.45), 0.9, Math.cos(a) * (F.r + 0.45)], [Math.sin(a) * 5.75, 10.6, Math.cos(a) * 5.75], 0.2, M.oldIron, 12);
  }
  k.cyl(g, [6.0, 6.0, 0.3, SEG], M.darkSteel, [0, 10.6, 0]);
  G.lathe(g, [[3.6, 22.4], [1.75, 26.0], [1.7, 26.1]], M.shell, 0, 0, 0, 32);              // the throat
  G.lathe(g, [[1.3, 26.0], [1.3, 28.0], [0.9, 28.6], [0.9, 29.2], [1.75, 30.3], [1.8, 31.6], [1.7, 31.62], [1.6, 30.4], [0.2, 30.0]], M.rusted, 0, 0, 0, 24);   // the bells' hoppers
  for (const [y, r0, r1] of [[10.76, 5.4, 7.0], [16.4, 4.55, 5.9], [22.5, 3.5, 5.4], [26.3, 1.7, 3.6]]) G.gallery(g, 0, y, 0, r0, r1, 32);
  for (const [a, y0, y1, r] of [[2.2, 10.8, 17.5, 5.75], [2.75, 16.4, 23.6, 4.95], [2.2, 22.5, 27.4, 3.75]]) G.ladder(g, Math.sin(a) * r, Math.cos(a) * r, y0, y1, a, { cage: true });
  // The bustle pipe round the bosh, and the tuyere stocks down from it.
  const bustle = G.mesh(g, new THREE.TorusGeometry(F.r + 1.3, 0.55, 16, 60), M.rusted, 0, 7.4, 0);
  bustle.rotation.x = Math.PI / 2;
  for (let i = 0; i < 14; i++) {
    const a = ((i + 0.5) / 14) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), R = F.r + 1.3;
    if (c > 0.86) continue;                                         // not through the cast house's wall
    G.run(g, [[s * R, 6.95, c * R], [s * (R - 0.15), 5.7, c * (R - 0.15)], [s * (F.r - 0.1), 5.2, c * (F.r - 0.1)]], 0.19, M.rusted);
    if (i % 2) k.strut(g, [s * R, 7.9, c * R], [s * 5.9, 10.5, c * 5.9], 0.03, M.darkSteel, 6);
  }
  // The stoves: tall domed shells, the hot blast main from each to the bustle, the gas downcomer from the throat.
  for (const sx of [-1, 1]) {
    const x = sx * 14.5, z = -3.5;
    const dome = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI / 2; return [2.7 * Math.cos(a) + 0.001, 22.6 + 2.7 * Math.sin(a)]; });
    G.lathe(g, [[2.7, 0.6], [2.7, 22.6], ...dome.slice(1)], M.shell, x, 0, z, 36);
    k.cyl(g, [3.0, 3.1, 0.6, 32], M.concrete, [x, 0.3, z]);
    for (let y = 2.4; y < 23; y += 2.02) k.cyl(g, [2.76, 2.76, 0.13, 36], M.darkSteel, [x, y, z], null, false);
    G.gallery(g, x, 22.7, z, 2.68, 3.7, 24);
    G.ladder(g, x + sx * 0.4, z + 2.9, 0.6, 23.8, 0, { cage: true });
    G.run(g, [[x - sx * 2.6, 8.4, z], [sx * (F.r + 3.6), 8.4, z], [sx * (F.r + 1.4), 7.5, -0.6]], 0.6, M.rusted);
    k.cyl(g, [0.95, 0.95, 0.5, 22], M.darkSteel, [x - sx * 3.6, 8.4, z], [0, 0, Math.PI / 2]);   // the hot blast valve
    G.wheel(g, x - sx * 3.6, 8.4, z + 1.2, 0.5, 'z', M.darkSteel);
    G.run(g, [[sx * 1.2, 25.4, 0], [sx * 1.9, 28.6, 0], [x - sx * 1.2, 26.2, z + 0.2], [x - sx * 1.2, 24.6, z]], 0.5, M.rusted);
  }
  // The stack, off to the east behind the stoves: brick, hooped, blackened at the mouth.
  k.cyl(g, [2.6, 2.9, 1.0, 28], M.concrete, [24, 0.5, -9]);
  G.lathe(g, [[2.0, 1.0], [1.26, 39.4], [1.42, 39.7], [1.42, 40.6], [1.2, 40.62], [1.1, 40.0]], M.brick, 24, 0, -9, 28);
  for (let y = 5; y < 40; y += 3.1) { const r = 2.04 - ((y - 1) / 38.4) * 0.74; k.cyl(g, [r, r, 0.12, 28], M.darkSteel, [24, y, -9], null, false); }
  G.ladder(g, 24, -9 + 1.98, 1.0, 14, 0, { cage: true });
  k.strut(g, [17, 4, -4], [22.4, 4, -8.6], 0.7, M.shell, 18);       // the flue from the stoves to the stack

  // THE BREAST: firebrick between iron buckstays, standing through the wall into the cast house, the tap hole low in its middle.
  const bz = wallZ + 0.16;                                           // its face, a hand's breadth into the room
  k.slab(g, [8.6, 5.4, bz + F.r - 1.5], M.firebrickWall, [0, 2.7, (bz - F.r + 1.5) / 2 + 0.0], { tile: 2 });
  k.beam(g, [-4.45, 5.3, bz - 0.12], [4.45, 5.3, bz - 0.12], { d: 0.46, f: 0.34, mat: M.oldIron });
  for (const x of [-4.1, -2.5, 2.5, 4.1]) k.stanchion(g, x, bz - 0.02, 0, 5.1, { d: 0.3, b: 0.26, mat: M.oldIron });
  for (const y of [3.0, 4.3]) { k.cyl(g, [0.035, 0.035, 8.4, 8], M.darkSteel, [0, y, bz + 0.2], [0, 0, Math.PI / 2]); for (const x of [-4.1, -2.5, 2.5, 4.1]) k.box(g, [0.14, 0.14, 0.05], M.darkSteel, [x, y, bz + 0.17], null, false); }
  // The tap hole: an iron face, the clay round the hole burnt and rammed up again a thousand times, and the iron coming out of it.
  k.box(g, [2.1, 1.9, 0.1], M.oldIron, [0, 1.15, bz + 0.03]);
  for (const [dx, dy] of [[-0.92, 0.35], [0.92, 0.35], [-0.92, 1.9], [0.92, 1.9]]) k.cyl(g, [0.05, 0.05, 0.05, 6], M.darkSteel, [dx, dy, bz + 0.1], [Math.PI / 2, 0, 0], false);
  G.lathe(g, [[0.19, 0], [0.22, 0.1], [0.42, 0.13], [0.62, 0.05], [0.68, 0]], M.burntSand, 0, 0.92, bz + 0.07, 22).rotation.x = Math.PI / 2;
  k.cyl(g, [0.2, 0.2, 0.08, 18], M.iron, [0, 0.92, bz + 0.1], [Math.PI / 2, 0, 0], false);
  // The runner: out of the tap hole, down to the floor, south, then across to the lip of the tapping pit. One channel, swept along its own way:
  // banks of rammed sand, never straight, and the iron between them.
  const lip = [w.plan.byId.get('pit').rect.minX - 0.5 - F.x, -57.0 - F.z];
  const way = new THREE.CurvePath(), V = (x, z) => new THREE.Vector3(x, 0, z);
  const z0 = bz + 0.08, zb = bz + 1.75, dl = new THREE.Vector2(lip[0], lip[1] - zb).normalize().multiplyScalar(1.1);
  way.add(new THREE.LineCurve3(V(0, z0), V(0, zb - 0.7)));
  way.add(new THREE.QuadraticBezierCurve3(V(0, zb - 0.7), V(0, zb), V(dl.x, zb + dl.y)));
  way.add(new THREE.LineCurve3(V(dl.x, zb + dl.y), V(...lip)));
  const L = way.getLength(), N = Math.round(L / 0.16), frames = [];
  for (let i = 0; i <= N; i++) { const p = way.getPointAt(i / N), t = way.getTangentAt(i / N); frames.push([p.x, p.z, -t.z, t.x, (L * i) / N]); }
  /** The channel's bed over the floor: it leaves the hole at knee height and is on the floor a stride later. */
  const bed = s => 0.62 * Math.pow(Math.max(0, 1 - s / 1.25), 1.6);
  const wob = (s, q) => (Math.sin(s * 2.3 + q * 4.1) + Math.sin(s * 5.9 + q * 9.7) + 0.6 * Math.sin(s * 13.1 + q * 3.3)) * 0.02;
  const sweep = (P, mat) => {
    const pos = [], uvs = [], idx = [], W = P.length;
    frames.forEach(([x, z, nx, nz, s]) => P.forEach(([o, h], j) => {
      const foot = Math.abs(o) > 0.55, q = o * (foot ? 1 + bed(s) * 0.5 : 1) + (Math.abs(o) > 0.2 ? wob(s, j) : wob(s, j) * 0.5);
      pos.push(x + nx * q, foot ? -0.01 : bed(s) + h + wob(s + 3, j) * (h > 0.11 ? 0.6 : 0.1), z + nz * q); uvs.push(o, s);
    }));
    for (let i = 0; i < N; i++) for (let j = 0; j < W - 1; j++) { const p = i * W + j; idx.push(p, p + 1, p + W, p + 1, p + W + 1, p + W); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    if (geo.attributes.normal.getY((N - 8) * W + (W >> 1)) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; geo.setIndex(idx); geo.computeVertexNormals(); }
    G.mesh(g, geo, mat);
  };
  sweep([[-0.6, 0], [-0.45, 0.07], [-0.33, 0.135], [-0.24, 0.145], [-0.16, 0.05], [0.16, 0.05], [0.24, 0.145], [0.33, 0.135], [0.45, 0.07], [0.6, 0]], M.burntSand);
  sweep([[-0.19, 0.088], [0, 0.095], [0.19, 0.088]], M.iron);
  frames.forEach(([x, z, nx, nz, s], i) => { if (i % 5 === 2 && s > 1.3) { const o = i % 2 ? 0.5 : -0.5; G.strew(g, i % 3 ? M.slagRock : M.burntSand, x + nx * o, z + nz * o, 0.24, 5, { s: 0.42, at: () => 0.02, seed: i }); } });
  // The fire's light: one source for the pool, at the tap hole.
  k.lamp(g, 0, 1.9, bz + 2.1, { intensity: 34, distance: 24, color: FURNACE_FIRE, bulb: false });

  g.userData.colliders = [
    { x: 0, z: 0, r: F.r + 0.8 }, { x: -14.5, z: -3.5, r: 3.2 }, { x: 14.5, z: -3.5, r: 3.2 }, { x: 24, z: -9, r: 3.0 },
    { x: -9.5, z: -2, r: 1.2 }, { x: 9.5, z: -2, r: 1.2 }, { x: 19.6, z: -6.2, r: 1.2 },
    // the spout under the tap hole, where the runner is still off the floor
    { x: 0, z: wallZ + 0.75, r: 0.75 }
  ];
  return g;
}

/**
 * THE YARD'S TRACK: the works' own line comes in at the charge door. Rails and sleepers laid flush from a buffer stop
 * in the yard through the door and thirty metres up the nave. Nothing stands on it.
 */
export function buildTrack(w) {
  const { M } = w;
  const k = kitFor(w);
  const g = new THREE.Group();
  g.name = 'works-track';
  const X = 2.4, Z0 = 16, Z1 = 66;
  // Rail as it is rolled: foot, web, and a head worn bright.
  for (const dx of [-0.72, 0.72]) {
    const L = Z1 - Z0, zc = (Z0 + Z1) / 2;
    k.box(g, [0.13, 0.016, L], M.rusted, [X + dx, 0.042, zc], null, false);
    k.box(g, [0.02, 0.07, L], M.rusted, [X + dx, 0.08, zc], null, false);
    k.box(g, [0.068, 0.034, L], M.ingot, [X + dx, 0.125, zc], null, false);
  }
  for (let z = Z0 + 0.4, i = 0; z < Z1; z += 0.75, i++) {
    k.box(g, [2.3 + Math.sin(i * 7.3) * 0.09, 0.05, 0.23], M.timber, [X + Math.sin(i * 3.1) * 0.05, 0.012, z + Math.sin(i * 5.7) * 0.04], [0, Math.sin(i * 11.3) * 0.03, 0], false);
    for (const dx of [-0.72, 0.72]) k.box(g, [0.2, 0.012, 0.15], M.rusted, [X + dx, 0.04, z], null, false);
  }
  for (const z of [Z0 - 0.3, Z1 + 0.3]) {                              // a buffer stop at each end
    if (!w.builtKit) {
      k.box(g, [2.0, 0.9, 0.3], M.timber, [X, 0.75, z]);
      for (const dx of [-0.72, 0.72]) k.bar(g, [X + dx, 0.05, z + (z < 30 ? 1.2 : -1.2)], [X + dx, 1.1, z], 0.12, M.rusted);
      continue;
    }
    // Built: a stop made of rail. Two posts on the line, raked struts behind them, a timber headstock across at buffer
    // height, and the two sprung buffers the wagons meet, facing down the line.
    const toward = z < 30 ? 1 : -1;
    for (const dx of [-0.72, 0.72]) {
      k.box(g, [0.14, 1.05, 0.12], M.rusted, [X + dx, 0.525, z]);
      k.bar(g, [X + dx, 0.05, z - toward * 1.2], [X + dx, 0.98, z - toward * 0.05], 0.1, M.rusted);
      k.box(g, [0.3, 0.05, 0.3], M.darkSteel, [X + dx, 0.025, z - toward * 1.2], null, false);
    }
    k.box(g, [2.0, 0.34, 0.24], M.timber, [X, 0.86, z + toward * 0.18]);
    for (const dx of [-0.85, 0.85]) {
      k.cyl(g, [0.1, 0.12, 0.3, 12], M.darkSteel, [X + dx, 0.86, z + toward * 0.45], [Math.PI / 2, 0, 0]);
      k.cyl(g, [0.19, 0.19, 0.05, 16], M.darkSteel, [X + dx, 0.86, z + toward * 0.62], [Math.PI / 2, 0, 0]);
    }
  }
  g.userData.colliders = [{ x: X, z: Z0 - 0.3, r: 1.1 }, { x: X, z: Z1 + 0.3, r: 1.1 }];
  return g;
}

/**
 * ON THE HEAPS (closed ground, never walked): the tipping trestle along the slag tip's crest with a slag pot standing on
 * it, and the ore bridge standing over the ore stock. Each is this works' own, and each is where its heap came from.
 */
export function buildHeapPlant(w) {
  const { M } = w;
  const k = kitFor(w), G = gearFor(w, k);
  const g = new THREE.Group();
  g.name = 'heap-plant';
  const ground = (x, z) => w.getTerrainHeight(x, z);
  const tip = w.plan.hills.find(h => h.id === 'slag-tip');
  if (tip) {
    // The trestle runs along the crest from the works' side to the tip's far end, level, on timber bents.
    const x = tip.rect.maxX - 26, z0 = tip.rect.minZ + 22, z1 = tip.rect.maxZ - 24, deck = tip.H + 2.6;
    for (let z = z0; z <= z1 + 0.1; z += 5) {
      const y = ground(x, z);
      for (const dx of [-1.1, 1.1]) k.bar(g, [x + dx * 1.5, y - 0.2, z], [x + dx, deck, z], 0.26, M.timber);
      k.box(g, [2.8, 0.26, 0.26], M.timber, [x, deck - 0.13, z]);
      k.bar(g, [x - 1.5, y + 0.4, z], [x + 1.1, deck - 0.5, z], 0.14, M.timber);
    }
    for (const dx of [-0.72, 0.72]) k.box(g, [0.08, 0.12, z1 - z0 + 2], M.steel, [x + dx, deck + 0.06, (z0 + z1) / 2], null, false);
    for (const dx of [-1.0, 1.0]) k.box(g, [0.24, 0.24, z1 - z0 + 2], M.timber, [x + dx, deck - 0.12, (z0 + z1) / 2]);
    const pz = z0 + 12;                                               // the slag pot on its car, tipped toward the slope
    k.box(g, [2.0, 0.3, 2.6], M.darkSteel, [x, deck + 0.33, pz]);
    const pot = G.lathe(g, [[0.001, -0.95], [0.5, -0.9], [0.78, -0.6], [1.2, 0.8], [1.3, 0.82], [1.3, 0.94], [1.14, 0.94], [1.05, 0.5], [0.001, 0.3]], M.oldIron, x - 0.3, deck + 1.5, pz, 24);
    pot.rotation.z = 0.5;
    for (const dz of [-0.8, 0.8]) for (const dx of [-0.72, 0.72]) k.cyl(g, [0.26, 0.26, 0.1, 12], M.oldIron, [x + dx, deck + 0.3, pz + dz], [0, 0, Math.PI / 2]);
  }
  const ore = w.plan.hills.find(h => h.id === 'ore-stock');
  if (ore) {
    // The ore bridge: two braced legs across the stock, a truss between them, the grab hanging over the heap.
    const zc = (ore.rect.minZ + ore.rect.maxZ) / 2, xa = ore.rect.minX + 5, xb = ore.rect.maxX - 6, top = 19;
    for (const x of [xa, xb]) {
      for (const dz of [-4, 4]) {
        k.bar(g, [x, ground(x, zc + dz) - 0.2, zc + dz], [x, top, zc + dz * 0.25], 0.5, M.steel);
        k.box(g, [1.4, 0.5, 1.4], M.concrete, [x, ground(x, zc + dz) + 0.1, zc + dz]);
      }
      k.bar(g, [x, 7, zc - 2.9], [x, 7, zc + 2.9], 0.3, M.rusted);
      k.bar(g, [x, 13, zc - 1.9], [x, 13, zc + 1.9], 0.3, M.rusted);
    }
    for (const dz of [-1, 1]) {
      k.bar(g, [xa - 6, top, zc + dz], [xb + 5, top, zc + dz], 0.4, M.steel);
      k.bar(g, [xa - 6, top + 2.6, zc + dz], [xb + 5, top + 2.6, zc + dz], 0.3, M.steel);
      const n = 12;
      for (let i = 0; i <= n; i++) {
        const x = xa - 6 + (xb + 11 - xa) * (i / n);
        k.bar(g, [x, top, zc + dz], [x, top + 2.6, zc + dz], 0.16, M.rusted);
        if (i < n) k.bar(g, [x, top + (i % 2 ? 2.6 : 0), zc + dz], [xa - 6 + (xb + 11 - xa) * ((i + 1) / n), top + (i % 2 ? 0 : 2.6), zc + dz], 0.14, M.rusted);
      }
    }
    const gx = xa + 14;
    k.box(g, [3.2, 2.2, 2.6], M.clad, [gx, top + 1.3, zc]);            // the trolley and its cab
    k.strut(g, [gx, top, zc], [gx, 13.5, zc], 0.05, M.darkSteel, 5);
    for (const s of [-1, 1]) k.box(g, [1.3, 1.5, 1.8], M.rusted, [gx + s * 0.75, 12.6, zc], [0, 0, s * 0.45]);   // the grab's two jaws
  }
  return g;
}

/** What rolled furthest: blocks of slag or lumps of ore lying at the foot of a heap, where the walk goes past them. A group to a heap: they are never in view together. */
function buildSpill(w, hill) {
  const { M } = w;
  const G = gearFor(w, kitFor(w));
  const g = new THREE.Group();
  g.name = `spill-${hill.id}`;
  const ground = (x, z) => w.getTerrainHeight(x, z);
  const r = hill.rect, rnd = G.rand(hill.kind === 'ore' ? 11 : 7), mat = hill.kind === 'ore' ? M.ore : M.slagRock;
  const near = hill.kind === 'ore' ? [[r.minX, 0, 1], [0, r.maxZ, 0]] : [[r.maxX, 0, 1], [0, r.minZ, 0]];
  for (const [ex, ez, alongZ] of near) {
    const n = 26;
    for (let i = 0; i < n; i++) {
      const u = (i + rnd()) / n, inn = 0.5 + rnd() * 5;
      const x = alongZ ? ex + (ex === r.minX ? inn : -inn) : r.minX + (r.maxX - r.minX) * u, z = alongZ ? r.minZ + (r.maxZ - r.minZ) * u : ez + (ez === r.minZ ? inn : -inn);
      if (hill.kind === 'ore' && alongZ && Math.abs(z - (r.minZ + r.maxZ) / 2) < 7.5) continue;   // the ore bridge's leg stands there
      G.strew(g, mat, x, z, 1.9, 12, { s: 2.2, at: (a, b) => ground(x + a, z + b), seed: i });
      if (i % 3 === 0) G.piece(g, 'rocka', x, ground(x, z) - 0.1, z, { ry: rnd() * 6, scale: 0.22 + rnd() * 0.42, mat });
    }
  }
  return g;
}

/**
 * THE FAR COUNTRY, beyond the walk: not places, the horizon's own (`phys: 'ambient'`). North, a second works standing
 * cold; east, a gasholder in its guide frame; south, the pylons that carry the works' power out across the flat; west,
 * a battery of ovens with its quench tower.
 */
export function buildFarCountry(w) {
  const { M } = w;
  const k = kitFor(w);
  const g = new THREE.Group();
  g.name = 'far-country';
  g.userData.phys = 'ambient';
  const y0 = (x, z) => w.getTerrainHeight(x, z) - 0.5;
  // NORTH: the cold works. A long shed, a furnace with no top gear, three stacks of unequal height.
  {
    const [x, z] = [-60, -250], y = y0(x, z);
    k.slab(g, [110, 16, 30], M.farSheet, [x, y + 8, z], { tile: 6 });
    k.slab(g, [112, 0.6, 32], M.roofSheet, [x, y + 16.3, z], { tile: 6 });
    k.slab(g, [70, 4, 8], M.farSheet, [x - 10, y + 18.6, z], { tile: 6 });
    k.cyl(g, [5, 7.5, 34, 28], M.shell, [x + 74, y + 17, z + 6]);
    k.cyl(g, [3.0, 3.0, 26, 16], M.clad, [x + 90, y + 13, z + 2]);
    for (let i = 0; i < 17; i++) if (i % 5 !== 3) k.box(g, [3.6, 6.4, 0.3], M.window, [x - 50 + i * 6.2, y + 8.6, z + 15.1]);
    for (let i = 0; i < 18; i++) k.box(g, [0.6, 16.4, 0.5], M.darkSteel, [x - 53 + i * 6.2, y + 8.2, z + 15.2]);
    for (const h2 of [6, 14, 22, 30]) k.cyl(g, [6.4 - (h2 - 17) * 0.074 + 0.7, 6.4 - (h2 - 17) * 0.074 + 0.7, 0.4, 28], M.darkSteel, [x + 74, y + h2, z + 6], null, false);
    for (const [dx, h] of [[-66, 52], [-78, 44], [100, 60]]) k.cyl(g, [1.6, 2.6, h, 14], M.farBrick, [x + dx, y + h / 2, z - 14]);
  }
  // EAST: the gasholder: a bell inside a ring of guide columns, tied at three heights.
  {
    const [x, z] = [215, 70], y = y0(x, z), R = 20;
    k.cyl(g, [R, R, 22, 48], M.shell, [x, y + 11, z]);
    k.cyl(g, [R * 0.2, R, 2.4, 32], M.roofSheet, [x, y + 23.2, z]);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, b = (i + 1) / 12 * Math.PI * 2;
      const p = t => [x + Math.sin(t) * (R + 1.6), z + Math.cos(t) * (R + 1.6)];
      k.bar(g, [p(a)[0], y, p(a)[1]], [p(a)[0], y + 34, p(a)[1]], 0.6, M.rusted);
      for (const h of [12, 23, 34]) k.bar(g, [p(a)[0], y + h, p(a)[1]], [p(b)[0], y + h, p(b)[1]], 0.36, M.rusted);
    }
  }
  // SOUTH: six pylons going out across the flat from the yard's corner, the conductors between them.
  {
    let prev = null;
    for (let i = 0; i < 6; i++) {
      const x = 26 + i * 26, z = 128 + i * 44, y = y0(x, z), H = 30;
      for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) k.bar(g, [x + dx * 3.2, y, z + dz * 3.2], [x + dx * 0.5, y + H, z + dz * 0.5], 0.3, M.steel);
      for (const h of [8, 16, 23]) { const s = 3.2 - (2.7 * h) / H; k.bar(g, [x - s, y + h, z - s], [x + s, y + h, z + s], 0.18, M.steel); k.bar(g, [x + s, y + h, z - s], [x - s, y + h, z + s], 0.18, M.steel); }
      for (const h of [22, 27]) k.bar(g, [x - 6, y + h, z + 3.5], [x + 6, y + h, z - 3.5], 0.3, M.steel);
      const tips = [[-6, 22, 3.5], [6, 22, -3.5], [-6, 27, 3.5], [6, 27, -3.5]].map(([dx, h, dz]) => [x + dx, y + h - 0.6, z + dz]);
      if (prev) tips.forEach((t, n) => k.bar(g, prev[n], t, 0.07, M.darkSteel));
      prev = tips;
    }
  }
  // WEST: the oven battery: a long low block of ovens under a charging deck, the quench tower at its end.
  {
    const [x, z] = [-225, -30], y = y0(x, z);
    k.slab(g, [14, 9, 120], M.farBrick, [x, y + 4.5, z], { tile: 4 });
    for (let i = 0; i < 20; i++) k.box(g, [14.6, 9.4, 0.5], M.darkSteel, [x, y + 4.7, z - 57 + i * 6]);
    for (let i = 0; i < 20; i++) { k.box(g, [0.5, 5.6, 2.6], i % 7 === 2 ? M.rusted : M.oldIron, [x + 7.0, y + 4.4, z - 60 + i * 6 + 6]); k.box(g, [0.9, 0.5, 5.4], M.darkSteel, [x + 7.2, y + 7.8, z - 57 + i * 6 - 3]); }
    for (let i = 0; i < 20; i++) k.cyl(g, [0.45, 0.6, 3.2, 8], M.rusted, [x - 4, y + 11, z - 54 + i * 5.7]);
    k.slab(g, [10, 0.5, 122], M.concrete, [x, y + 9.4, z], { tile: 6 });
    k.box(g, [5, 5, 6], M.rusted, [x, y + 12.2, z + 20]);              // the charging car on the deck
    k.cyl(g, [5.2, 7.5, 30, 4], M.timber, [x + 2, y + 15, z - 78], [0, Math.PI / 4, 0]);   // the quench tower
    for (const dz of [-40, 0, 40]) k.cyl(g, [0.9, 1.4, 26, 10], M.farBrick, [x - 12, y + 13, z + dz]);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return g;
}

/**
 * THE STACK'S SMOKE: the one thing over the works that moves. Forty-eight soft puffs in one instanced mesh, turned to the eye, rolling up from
 * the stack's mouth and leaning downwind as they grow and thin into a plume. Smoke is lit as anything is: pale on the side the sun is, brown under it.
 */
export function buildSmoke(w) {
  const F = w.data.works.furnace;
  const mouth = new THREE.Vector3(F.x + 24, 40.4, F.z - 9);
  const N = 48;
  const geo = w.own(new THREE.PlaneGeometry(2, 2));
  const kind = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);   // seed, how thick, the sun in the puff's own frame (x, y)
  kind.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aPuff', kind);
  const mat = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: true });
  const P = attribute('aPuff', 'vec4'), q = uv().sub(0.5).mul(2.0), r = length(q);
  const n = weatherFbm(q.mul(1.3).add(vec2(P.x.mul(13.7), P.x.mul(7.1).sub(ktSkyUniforms.uKtTime.mul(0.05)))));
  const body = smoothstep(1.0, 0.25, r.add(n.sub(0.5).mul(1.1)));
  mat.opacityNode = body.mul(P.y);
  const up = sqrt(max(float(1.0).sub(r.mul(r)), 0.0));
  const lit = dot(normalize(vec3(q.add(n.sub(0.5).mul(0.9)), up.add(0.3))), normalize(vec3(P.zw, 0.35))).mul(0.5).add(0.5);
  mat.colorNode = mix(vec3(0.13, 0.12, 0.115), vec3(0.62, 0.56, 0.49), lit.mul(lit)).mul(n.mul(0.35).add(0.82));
  w.own(mat);
  const mesh = new THREE.InstancedMesh(geo, mat, N);
  mesh.name = 'stack-smoke';
  Object.assign(mesh.userData, { noMerge: true, mover: true, phys: 'ambient' });
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  const m = new THREE.Matrix4(), look = new THREE.Matrix4(), rot = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const eye = new THREE.Vector3(0, 2, 60), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const set = (time, cameraPos = null) => {
    if (cameraPos) eye.copy(cameraPos);
    // The oldest first: they are furthest down the wind, and the thick young ones stand in front of them.
    for (let j = 0; j < N; j++) {
      const first = Math.floor(((time * 0.022) % 1 + 1) % 1 * N), i = (N * 2 - 1 - j - first) % N, t = ((time * 0.022 + i / N) % 1 + 1) % 1;
      const lean = t * (0.35 + t * 0.65), seed = i * 2.399;
      p.set(mouth.x + lean * 95 + Math.sin(seed * 3 + time * 0.13) * t * 5, mouth.y + 26 * Math.pow(t, 0.72) + Math.sin(seed * 5) * t * 4, mouth.z - lean * 42 + Math.cos(seed * 2) * t * 6);
      const size = 1.5 + t * 15;
      Z.subVectors(eye, p).normalize(); X.crossVectors(UP, Z).normalize(); Y.crossVectors(Z, X);
      rot.setFromRotationMatrix(look.makeBasis(X, Y, Z));
      s.set(size, size, size);
      mesh.setMatrixAt(j, m.compose(p, rot, s));
      kind.setXYZW(j, (i * 0.618) % 1, Math.min(1, t * 30) * Math.pow(1 - t, 1.5) * 0.62, KETTLE_SUN.dot(X), KETTLE_SUN.dot(Y));
    }
    mesh.instanceMatrix.needsUpdate = true;
    kind.needsUpdate = true;
  };
  set(0);
  mesh.userData.advance = set;
  return mesh;
}

/** What `kettle.js` builds, in order: each is `(world) => Object3D`, with `userData.colliders` where a body can be touched. */
export const PLANT_BUILDERS = [buildFurnace, buildTrack, buildHeapPlant, buildFarCountry, buildSmoke, w => buildSpill(w, w.plan.hills[0]), w => buildSpill(w, w.plan.hills[1])];
