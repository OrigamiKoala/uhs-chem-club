/**
 * ligar/works.js — The quarry's big plant, built from parts (`mirrowen/forge.js`, `quicklight/parts.js`) in Ligar's own materials:
 *
 *   goliath     the travelling gantry that straddles the pit, a sawn block hanging in its grab
 *   headframe   over hill B's shaft, with its winding house: the two sheaves turn
 *   ropeway     ore buckets from the crusher over hill A and away to the smelter; they move
 *   railyard    three silos, the loadout over the track, a shunter and its hoppers, the gallery that feeds them
 *   camp        where the crews live: stacked cabins, a mess hut, fuel, water, a generator
 *   stockpiles  graded stone under a radial stacker
 *   masts       floodlight towers
 *
 * A builder draws in the world's own frame, over the real ground, and returns what a player bumps into as `colliders`: boxes and circles. Nothing here is a
 * landmark of the layout: the overlap check, the walk and the flood fill in `verify:ligar` measure what is built.
 */

import * as THREE from 'three';
import { Forge, lerp3 } from '../mirrowen/forge.js';
import { shell, vessel, hvessel, band, pipe, flange, valve, cagedLadder, deck, ringPlatform, bulkhead, stair, hsec, frame, motor, pumpSet, tray, out } from '../quicklight/parts.js';
import { movingCopy } from './wardrobe.js';
import { noise2, rng } from '../erebus/noise.js';

const TAU = Math.PI * 2, PI = Math.PI;
const box = (minX, maxX, minZ, maxZ) => ({ minX, maxX, minZ, maxZ });

/** The builder's context: the world's materials under every name the toolkits ask for. */
export function forgeContext(w) {
  if (w.forgeCtx) return w.forgeCtx;
  const M = w.M;
  M.lantern = w.own(new THREE.MeshStandardMaterial({ color: 0x5c4a34, emissive: 0xffc070, emissiveIntensity: 1.25, roughness: 0.6 }));
  w.lamps.push({ material: M.lantern });
  M.grating.side = THREE.DoubleSide;
  Object.assign(M, { motorGreen: M.green, pumpBlue: M.blue, pipeGrey: M.pipe, paintRed: M.red, paint: M.white, jacketDull: M.galv, corrugated: M.sheet, timberDark: M.timber, granite: M.sawn, lead: M.roof });
  return w.forgeCtx = { own: (...o) => w.own(...o), M, lamps: w.lampMarks, t4: w.t4, keepParts: w.drawn };
}

/**
 * One structure, merged a mesh a material. `phys` as the overlap check reads it (null: a body of its own); `lod` as `parts.js` has it.
 * Its meshes take the weather and the world's own merging like any other prop's.
 */
export function structure(w, name, build, { phys = null, shadow = true, lod = 0, seed = 1, far = false } = {}) {
  const ctx = forgeContext(w), g = new THREE.Group(), F = new Forge(ctx, seed); g.name = name;
  if (phys) g.userData.phys = phys;
  F.lod = lod; F.far = far;
  build(F, g);
  F.finish(g, name, { phys, shadow });
  for (const m of g.children) if (m.isMesh) m.userData.noWeather = false;
  w.scene.add(g);
  return g;
}
/** Something that turns or travels: its own object, its skins laid by its own uvs. `keys` are read from `movingCopy` when they wear a skin. */
export function mover(w, name, build, { seed = 1, lod = 0, shadow = true } = {}) {
  const base = forgeContext(w); w.movingMats = w.movingMats || {};
  const M = new Proxy(base.M, { get: (t, k) => { if (!t[k]?.userData?.skin) return t[k]; return w.movingMats[k] || (w.movingMats[k] = w.own(movingCopy(ALIAS[k] || k))); } });
  const g = new THREE.Group(), F = new Forge({ ...base, M }, seed); g.name = name; g.userData.noMerge = true; g.userData.phys = 'ambient';
  F.lod = lod; build(F, g); F.finish(g, name, { phys: 'ambient', shadow });
  for (const m of g.children) m.userData.moving = true;
  // It is drawn into the sun's map whenever it moves, so only its three largest pieces cast.
  if (shadow) for (const m of [...g.children].sort((a, b) => b.geometry.attributes.position.count - a.geometry.attributes.position.count).slice(3)) m.castShadow = false;
  return g;
}
const ALIAS = { motorGreen: 'green', pumpBlue: 'blue', pipeGrey: 'pipe', paintRed: 'red', paint: 'white', corrugated: 'sheet', frame: 'darkSteel', cap: 'concrete', timberDark: 'timber', granite: 'sawn', jacketDull: 'galv', lead: 'roof' };

/* ------------------------------------------------ pieces more than one of them has */

/** A bent plate box: an outline [[z, y], ...] in the plane a machine's arm moves in, `wide` across. */
export const armPlate = (F, key, pts, wide, x = 0) => F.prism(key, pts, wide, g => { g.rotateY(-PI / 2); g.translate(x + wide / 2, 0, 0); });
/** A hydraulic ram from a to b: the painted barrel, the bright rod, an eye at each end. */
export function ram(F, a, b, r = 0.07, k = 0.58, key = 'yellow') {
  const m = lerp3(a, b, k); F.tube(key, a, m, r, 12); F.tube('stainless', m, b, r * 0.58, 10); F.tube('darkSteel', lerp3(a, b, k - 0.02), lerp3(a, b, k + 0.02), r * 1.18, 12);
  for (const p of [a, b]) F.tube('darkSteel', [p[0] - r * 1.5, p[1], p[2]], [p[0] + r * 1.5, p[1], p[2]], r * 1.05, 10);
}
/** A flanged rail wheel, its axle along x. */
export function railWheel(F, x, y, z, r, s = 1) { F.turned(x, y, z, 0, 0, PI / 2, () => shell(F, 'darkSteel', [[0, -0.07], [r * 0.3, -0.07], [r * 0.42, -0.03], [r * 0.8, -0.03], [r * 0.86, -0.065], [r, -0.065], [r, 0.03], [r * 1.12, 0.045], [r * 1.12, 0.07], [r * 0.8, 0.07], [r * 0.4, 0.02], [r * 0.3, 0.06], [0, 0.06]].map(([a, b]) => [a, b * s]), 0, 0, 0, 24)); }
/** Track from (x, z0) to (x, z1): ballast, sleepers, rails that follow the ground. */
export function track(F, x, z0, z1, heightAt, { gauge = 1.2, ballast = true } = {}) {
  const Y = z => heightAt(x, z) + 0.12, step = 0.7, n = Math.round(Math.abs(z1 - z0) / step), s = Math.sign(z1 - z0);
  if (ballast) { const R = []; for (let z = z0; s * (z1 - z) > -0.01; z += s * 2) { const y = Y(z); R.push([[-1.55, -0.32], [-1.05, 0.02], [0, 0.05], [1.05, 0.02], [1.55, -0.32]].map(([a, b]) => [x + a + noise2(a * 3, z) * 0.12, y + b, z])); } F.loft('gravel', R, { toward: [0, 1, 0] }); }
  for (let i = 0; i < n; i++) { const z = z0 + s * (i + 0.5) * step; F.box('timber', gauge + 0.75, 0.13, 0.23, x + (F.r() - 0.5) * 0.06, Y(z) + 0.07, z, 0, (F.r() - 0.5) * 0.04, 0, F.lod ? 0 : 0.015); }
  for (let i = 0; i < Math.ceil(n / 4); i++) { const a = z0 + s * i * step * 4, b = s > 0 ? Math.min(z1, a + step * 4) : Math.max(z1, a - step * 4); for (const k of [-1, 1]) { const X = x + k * gauge / 2; F.beam('darkSteel', [X, Y(a) + 0.15, a], [X, Y(b) + 0.15, b], 0.12, 0.02); F.beam('darkSteel', [X, Y(a) + 0.2, a], [X, Y(b) + 0.2, b], 0.022, 0.1); F.beam('bare', [X, Y(a) + 0.262, a], [X, Y(b) + 0.262, b], 0.062, 0.03); } }
  return z => Y(z) + 0.277;
}
/** A sawn block of basalt with the drill's half-holes down its edges. */
export function dressedBlock(F, sx, sy, sz, x, y, z, turn = 0) {
  F.at(x, y, z, turn, () => { F.chunk('sawn', sx, sy, sz, 0, sy / 2, 0); if (F.lod) return; for (let a = -sx / 2 + 0.2; a < sx / 2 - 0.1; a += 0.28) F.box('basalt', 0.035, sy * 0.55, 0.012, a, sy * 0.68, sz / 2 + 0.002, 0, 0, 0, 0); });
}

/* ================================================================== the goliath */

export function buildGoliath(w) {
  const X = -12, ZS = -5.6, ZN = -41, H = w.surfaceHeight.bind(w), top = Math.max(H(X, ZS), H(X, ZN)) + 13.4, half = 3.1, colliders = [];
  structure(w, 'goliath', F => {
    // The runway: a rail either side of the pit on a cast beam, buffers at its ends.
    for (const [Z, x0, x1] of [[ZS, -21.4, -8.2], [ZN, -27, -5]]) {
      const y = Math.max(...[0, 0.25, 0.5, 0.75, 1].map(t => H(x0 + (x1 - x0) * t, Z))) + 0.16;
      F.span('concrete', x0, x1, y - 0.75, y, Z - 0.42, Z + 0.42, 0.03);
      colliders.push({ ...box(x0, x1, Z - 0.5, Z + 0.5), step: true });   // stepped over: nothing is strewn on it
      F.box('darkSteel', x1 - x0 - 0.3, 0.03, 0.3, (x0 + x1) / 2, y + 0.015, Z); F.box('darkSteel', x1 - x0 - 0.3, 0.12, 0.04, (x0 + x1) / 2, y + 0.08, Z); F.box('bare', x1 - x0 - 0.3, 0.05, 0.09, (x0 + x1) / 2, y + 0.16, Z);
      for (let x = x0 + 0.4; x < x1; x += 0.8) for (const s of [-1, 1]) F.box('darkSteel', 0.1, 0.04, 0.09, x, y + 0.045, Z + s * 0.12, 0, 0, 0, 0);
      for (const [x, s] of [[x0 + 0.35, 1], [x1 - 0.35, -1]]) { F.box('yellow', 0.3, 0.9, 0.5, x, y + 0.45, Z); F.box('rubber', 0.16, 0.3, 0.3, x + s * 0.23, y + 0.7, Z); }
      const yw = y + 0.19 + 0.3;
      for (const s of [-1, 1]) {
        // A bogie: two wheels in a plate frame, its motor, a rail sweep, a hazard-red skirt.
        const bx = X + s * half;
        for (const k of [-0.62, 0.62]) F.turned(bx + k, yw, Z, 0, PI / 2, 0, () => railWheel(F, 0, 0, 0, 0.3));
        for (const k of [-1, 1]) F.prism('yellow', [[-1.05, -0.12], [1.05, -0.12], [1.05, 0.22], [0.45, 0.62], [-0.45, 0.62], [-1.05, 0.22]], 0.05, g => g.translate(bx, yw, Z + k * 0.24 - 0.025));
        F.box('yellow', 0.9, 0.3, 0.6, bx, yw + 0.66, Z); F.box('red', 0.06, 0.34, 0.5, bx + s * 1.12, yw - 0.02, Z);
        F.at(bx - s * 0.2, yw + 0.12, Z + 0.62, 0, () => motor(F, 0, 0, 0, 0.17, 0.6, 'motorGreen')); F.box('steel', 0.4, 0.42, 0.24, bx + s * 0.34, yw + 0.12, Z + 0.46);
        colliders.push(box(bx - 1.3, bx + 1.3, Z - 0.7, Z + 0.95));
        // The leg: a tapering box up to the girders, leaning in a little, with its ring frames.
        const a = [bx, yw + 0.8, Z], b = [X + s * 1.75, top - 0.2, Z];
        for (let i = 0; i < 4; i++) { const p = lerp3(a, b, i / 4), q = lerp3(a, b, (i + 1) / 4), t = 0.62 + i * 0.09; F.beam('yellow', p, q, t, t * 0.86); F.beam('yellow', lerp3(p, q, 0.965), lerp3(p, q, 1), t + 0.14, t * 0.86 + 0.14); }
      }
      // The tie between the two legs, and the bracing.
      F.beam('yellow', [X - half * 0.86, yw + 3.1, Z], [X + half * 0.86, yw + 3.1, Z], 0.34, 0.4); F.beam('yellow', [X - half * 0.8, yw + 3.3, Z], [X + 1.9, top - 2.2, Z], 0.16, 0.16); F.beam('yellow', [X + half * 0.8, yw + 3.3, Z], [X - 1.9, top - 2.2, Z], 0.16, 0.16);
      F.railing('rail', [[X - half + 0.9, yw + 3.32, Z - 0.3], [X + half - 0.9, yw + 3.32, Z - 0.3]], { h: 0.9 });
      if (Z === ZS) cagedLadder(F, X + half + 0.02, Z, 0.1, 0, yw + 0.4, top + 1.6, { key: 'rail', off: 0.62 });
    }
    // Two deep girders of plate with stiffeners, end carriages, a walk along the outside of one.
    const z0 = ZN - 3.2, z1 = ZS + 2.4, L = z1 - z0, mid = (z0 + z1) / 2;
    for (const s of [-1, 1]) {
      const x = X + s * 1.75;
      F.box('yellow', 0.05, 1.7, L, x - 0.24, top + 0.85, mid, 0, 0, 0, 0); F.box('yellow', 0.05, 1.7, L, x + 0.24, top + 0.85, mid, 0, 0, 0, 0);
      F.box('yellow', 0.72, 0.06, L, x, top + 1.72, mid, 0, 0, 0, 0); F.box('yellow', 0.72, 0.06, L, x, top - 0.02, mid, 0, 0, 0, 0); F.box('bare', 0.07, 0.07, L - 1, x, top + 1.79, mid, 0, 0, 0, 0);
      for (let z = z0 + 1; z < z1; z += 1.6) F.box('yellow', 0.07, 1.62, 0.05, x + s * 0.29, top + 0.85, z, 0, 0, 0, 0);
      const wx = x + s * 0.86; deck(F, 'grating', wx - 0.42, wx + 0.42, z0 + 0.4, z1 - 0.4, top + 1.1); for (let z = z0 + 1; z < z1; z += 3.2) F.beam('steel', [x + s * 0.27, top + 0.5, z], [wx + s * 0.4, top + 1.04, z], 0.05, 0.07);
      F.railing('rail', [[wx + s * 0.4, top + 1.1, z0 + 0.4], [wx + s * 0.4, top + 1.1, z1 - 0.4]], { h: 1.05, step: 1.8, toe: true });
    }
    for (const z of [z0 + 0.3, z1 - 0.3]) F.box('yellow', 4.2, 1.1, 0.5, X, top + 0.9, z);
    // The driver's cab under the south end, glazed all round.
    F.at(X + 3.1, top - 2.7, ZS - 4.6, 0, () => {
      F.box('white', 1.9, 0.12, 2.3, 0, 0.06, 0); F.box('white', 1.9, 0.14, 2.3, 0, 2.3, 0); F.box('white', 1.86, 0.75, 2.26, 0, 0.5, 0); for (const a of [-0.9, 0.9]) for (const b of [-1.1, 1.1]) F.box('white', 0.09, 1.5, 0.09, a, 1.55, b);
      F.box('pane', 1.78, 1.32, 2.18, 0, 1.55, 0); for (const b of [-0.35, 0.4]) for (const a of [-0.92, 0.92]) F.box('white', 0.05, 1.4, 0.05, a, 1.55, b); F.box('steel', 0.1, 0.5, 0.1, -0.7, 2.6, -0.8); F.box('steel', 0.1, 0.5, 0.1, -0.7, 2.6, 0.8); F.box('steel', 0.6, 0.35, 0.5, 0.4, 2.55, 0.4);
    });
    for (let z = z0 + 5; z < z1 - 3; z += 7) { F.box('darkSteel', 0.5, 0.16, 0.36, X + 2.4, top - 0.2, z); F.box('lantern', 0.42, 0.04, 0.28, X + 2.4, top - 0.3, z, 0, 0, 0, 0); }
    // The festoon: the trolley's cable looped along its wire.
    for (let z = -24; z < z1 - 2; z += 1.8) F.rope('rubber', [X - 2.45, top - 0.12, z], [X - 2.45, top - 0.12, z + 1.8], 0.75, 0.025, 4, 7);
  }, { seed: 71 });
  // The trolley, its ropes and the block: it creeps along the girders and back, and what hangs from it swings a hand's breadth.
  const zA = -19.2, zB = -14.8, crab = mover(w, 'goliath-crab', F => {
    F.box('yellow', 4.3, 0.24, 2.6, 0, 0.42, 0); for (const s of [-1, 1]) for (const z of [-0.95, 0.95]) F.turned(s * 1.75, 0.2, z, 0, 0, 0, () => railWheel(F, 0, 0, 0, 0.2, 0.8));
    F.turned(0, 0.98, -0.2, 0, 0, PI / 2, () => shell(F, 'darkSteel', [[0, -1], [0.55, -1], [0.55, -0.92], [0.38, -0.9], [0.38, 0.9], [0.55, 0.92], [0.55, 1], [0, 1]], 0, 0, 0, 24)); for (let i = 0; i < 20; i++) F.ring('rope', 0.4, 0.018, -0.82 + i * 0.085, 0.98, -0.2, 0, PI / 2, 22, 4);
    for (const s of [-1, 1]) F.prism('yellow', [[-0.6, 0], [0.6, 0], [0.25, 0.75], [-0.25, 0.75]], 0.08, g => { g.rotateY(PI / 2); g.translate(s * 1.1 - 0.04, 0.52, -0.2); });
    motor(F, 1.55, 0.95, -0.2, 0.26, 0.85, 'motorGreen'); F.box('steel', 0.5, 0.7, 0.6, -1.5, 0.9, -0.2); F.box('steel', 0.7, 0.9, 0.45, 1.3, 0.98, 0.85); F.railing('rail', [[-2.1, 0.54, 1.25], [2.1, 0.54, 1.25]], { h: 0.95 }); F.railing('rail', [[-2.1, 0.54, -1.25], [2.1, 0.54, -1.25]], { h: 0.95 });
  }, { seed: 72 });
  crab.position.set(X, top + 1.82, zA);
  const drop = top - 1.9, load = mover(w, 'goliath-load', F => {
    for (const [a, b] of [[-0.42, -0.14], [0.42, -0.14], [-0.42, 0.14], [0.42, 0.14]]) F.tube('rope', [a, 0.4, b], [a * 0.8, -drop + 1.7, b], 0.016, 5);
    F.at(0, -drop + 1.35, 0, 0, () => {
      for (const s of [-1, 1]) F.prism('yellow', [[-0.5, 0.42], [0.5, 0.42], [0.56, 0.1], [0.2, -0.3], [-0.2, -0.3], [-0.56, 0.1]], 0.05, g => g.translate(0, 0, s * 0.2 - 0.025)); for (const a of [-0.32, 0.32]) F.tube('darkSteel', [a, 0.2, -0.17], [a, 0.2, 0.17], 0.24, 18);
      F.tube('darkSteel', [0, -0.3, 0], [0, -0.55, 0], 0.09, 10); F.box('yellow', 2.6, 0.2, 0.3, 0, -0.68, 0);
      // The grab: two arms that bite harder the more the block weighs.
      for (const s of [-1, 1]) { F.beam('yellow', [s * 0.35, -0.7, 0], [s * 1.22, -1.55, 0], 0.16, 0.2); F.beam('yellow', [s * 1.22, -1.5, 0], [s * 1.16, -2.3, 0], 0.16, 0.2); F.box('darkSteel', 0.1, 0.5, 0.8, s * 1.1, -2.35, 0); F.tube('darkSteel', [s * 1.22, -1.52, -0.14], [s * 1.22, -1.52, 0.14], 0.12, 12); }
      dressedBlock(F, 2.08, 1.25, 1.6, 0, -2.95, 0);
    });
  }, { seed: 73 });
  crab.add(load); w.scene.add(crab);
  (w.moving = w.moving || []).push(t => { const s = 0.5 - 0.5 * Math.cos(t * 0.05); crab.position.z = zA + (zB - zA) * s; load.rotation.set(Math.sin(t * 0.9) * 0.008, 0.18 + Math.sin(t * 0.21) * 0.05, Math.sin(t * 0.77 + 1) * 0.006); });
  return colliders;
}

/* ================================================================== the headframe */

export function buildHeadframe(w) {
  const X = -76.8, Z = 45, y = w.surfaceHeight(X, Z), HZ = 27, hy = w.surfaceHeight(X, HZ), T = 20;
  const sheaveY = y + T - 1.2, drumY = hy + 2.1;
  structure(w, 'headframe', F => {
    // Four raking legs of riveted box, the front pair upright; the back stays lean to the winding house against the rope's pull.
    const legs = [[-2.4, 2.2], [2.4, 2.2], [-2.4, -2.2], [2.4, -2.2]].map(([a, b]) => [[X + a * 1.35, y - 0.6, Z + b * 1.2], [X + a * 0.72, y + T - 2.6, Z + b * 0.8]]);
    for (const [a, b] of legs) { hsec(F, 'red', a, b, 0.42, 0.36); F.box('concrete', 1.3, 1.5, 1.3, a[0], y - 0.2, a[2]); }
    const lv = [0.24, 0.48, 0.72, 0.94], P = (i, t) => lerp3(legs[i][0], legs[i][1], t);
    lv.forEach((t, k) => { for (const [i, j] of [[0, 1], [2, 3], [0, 2], [1, 3]]) { F.beam('red', P(i, t), P(j, t), 0.2, 0.24); const u = k ? lv[k - 1] : 0.04; F.beam('red', P(i, u), P(j, t), 0.1, 0.1); F.beam('red', P(j, u), P(i, t), 0.1, 0.1); } });
    for (const s of [-1, 1]) { const a = [X + s * 3.0, w.surfaceHeight(X + s * 3, Z - 11) - 0.4, Z - 11], b = [X + s * 1.75, y + T - 2.7, Z - 1.8]; for (let i = 0; i < 5; i++) hsec(F, 'red', lerp3(a, b, i / 5), lerp3(a, b, (i + 1) / 5), 0.46, 0.38); F.box('concrete', 1.5, 1.4, 1.8, a[0], a[1] + 0.3, a[2]); }
    for (const t of [0.3, 0.6, 0.85]) { const p = s => lerp3([X + s * 3.0, y, Z - 11], [X + s * 1.75, y + T - 2.7, Z - 1.8], t); F.beam('red', p(-1), p(1), 0.18, 0.2); }
    // The sheave deck, railed, under its little roof; the shaft collar below with its gates and the cage guides.
    const dy = y + T - 2.6; frame(F, X - 2.3, X + 2.3, Z - 2.6, Z + 2.4, dy, [0.3], { nx: 1, nz: 1, brace: false, base: false, lamps: false, key: 'red' });
    for (const s of [-1, 1]) for (const k of [-0.42, 0.42]) { F.prism('red', [[-0.75, 0], [0.75, 0], [0.28, 1.12], [-0.28, 1.12]], 0.1, g => { g.rotateY(PI / 2); g.translate(X + s * 0.95 + k - 0.05, dy + 0.35, Z); }); F.box('darkSteel', 0.22, 0.24, 0.4, X + s * 0.95 + k, sheaveY + 0.04, Z); }
    for (const a of [-2.2, 2.2]) for (const b of [-2.5, 2.3]) F.beam('red', [X + a, dy + 0.3, Z + b], [X + a, dy + 3.4, Z + b], 0.12, 0.12);
    F.at(X, dy + 3.4, Z - 0.1, PI / 2, () => F.roof('sheet', 5.2, 4.8, 0, 0.8, { over: 0.3, thick: 0.05, snow: 0, barge: 'red', gutter: false, ice: 0 }));
    cagedLadder(F, X + 2.75, Z + 2.2, 0.05, 0, y, dy + 0.4, { off: 0.7 });
    F.box('concrete', 6.4, 0.7, 5.2, X, y + 0.05, Z); for (const s of [-1, 1]) { F.box('darkSteel', 1.6, 2.4, 0.08, X + s * 0.95, y + 1.6, Z + 1.7); for (let i = 0; i < 6; i++) F.box('yellow', 0.05, 2.2, 0.05, X + s * 0.95 - 0.62 + i * 0.25, y + 1.6, Z + 1.76, 0, 0, 0, 0); for (const k of [-0.5, 0.5]) F.beam('steel', [X + s * 0.95 + k, y + 0.4, Z], [X + s * 0.95 + k, sheaveY - 1.4, Z], 0.1, 0.1); }
    for (const b of [-1.6, 1.6]) bulkhead(F, X + b, y + 4.8, Z + 2.2, 0);
    // The ropes: up from the drum, over the sheaves, down the shaft.
    for (const s of [-1, 1]) { const x = X + s * 0.95; F.tube('rope', [x, sheaveY + 0.9, Z - 0.5], [x * 0.35 + X * 0.65, drumY + 1.1, HZ + 0.4], 0.035, 5); F.tube('rope', [x, sheaveY, Z + 1.05], [x, y + 0.2, Z + 1.05], 0.035, 5); }
  }, { seed: 81 });
  // The winding house: brick-red sheeting over a cast plinth, tall windows lit, the drum seen through its open rope slot.
  structure(w, 'winding-house', F => F.at(X, hy, HZ - 1.6, 0, () => {
    const W = 9.6, D = 7.4, Hh = 5.2;
    F.box('concrete', W + 0.5, 1.6, D + 0.5, 0, 0, 0); for (const s of [-1, 1]) { F.box('claddingRed', 0.14, Hh - 0.7, D, s * W / 2, 0.75 + (Hh - 0.7) / 2, 0, 0, 0, 0, 0); }
    F.box('claddingRed', W, Hh - 0.7, 0.14, 0, 0.75 + (Hh - 0.7) / 2, -D / 2, 0, 0, 0, 0); for (const s of [-1, 1]) F.box('claddingRed', W / 2 - 1.8, Hh - 0.7, 0.14, s * (W / 4 + 0.9), 0.75 + (Hh - 0.7) / 2, D / 2, 0, 0, 0, 0); F.box('claddingRed', 3.6, 1.1, 0.14, 0, Hh - 0.5, D / 2, 0, 0, 0, 0);
    F.gable('claddingRed', D, 1.9, Hh, -W / 2, 0.14); F.gable('claddingRed', D, 1.9, Hh, W / 2, 0.14);
    F.roof('roof', W, D, Hh, 1.9, { over: 0.4, thick: 0.08, snow: 0, barge: 'white', gutter: true, ice: 0 }); F.at(0, Hh + 1.9, 0, 0, () => { F.box('sheet', 2.6, 0.7, 1.0, 0, 0.1, 0); F.box('roof', 3.0, 0.08, 1.4, 0, 0.5, 0); });
    for (const s of [-1, 1]) F.at(s * (W / 2 + 0.07), 0, 0, s * PI / 2, () => { for (const x of [-2.1, 0, 2.1]) F.window(x, 2.9, 1.1, 2.3, { bars: [3, 5], lit: true, sill: 'concrete', snow: false }); });
    for (const s of [-1, 1]) F.at(s * 3.3, 0, D / 2 + 0.07, 0, () => F.window(0, 2.9, 1.1, 2.3, { bars: [3, 5], lit: true, sill: 'concrete', snow: false }));
    F.box('void', 3.5, 3.3, 0.1, 0, 2.4, 0.4, 0, 0, 0, 0); for (const s of [-1, 1]) F.prism('steel', [[-1.2, 0], [1.2, 0], [0.3, 1.5], [-0.3, 1.5]], 0.16, g => { g.rotateY(PI / 2); g.translate(s * 1.5 - 0.08, 0.8, D / 2 - 1.2); });
    vessel(F, 'steel', -W / 2 - 1.3, 0, -1.4, 0.55, 2.2, { seg: 18 }); pipe(F, 'pipe', [[-W / 2 - 1.3, 2.6, -1.4], [-W / 2 - 1.3, 3.1, -1.4], [-W / 2, 3.1, -1.4]], 0.07);
  }), { seed: 82 });
  // The sheaves and the drum turn together; the ropes only seem to run.
  const wheel = r => F => { F.turned(0, 0, 0, 0, 0, PI / 2, () => shell(F, 'darkSteel', [[r - 0.12, -0.1], [r, -0.1], [r, -0.06], [r - 0.08, 0], [r, 0.06], [r, 0.1], [r - 0.12, 0.1], [r - 0.12, -0.1]], 0, 0, 0, 36)); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; F.beam('darkSteel', [0, Math.cos(a) * 0.16, Math.sin(a) * 0.16], [0, Math.cos(a) * (r - 0.1), Math.sin(a) * (r - 0.1)], 0.07, 0.05); } F.tube('darkSteel', [-0.3, 0, 0], [0.3, 0, 0], 0.17, 14); F.tube('bare', [-0.55, 0, 0], [0.55, 0, 0], 0.08, 12); };
  const turners = [];
  for (const s of [-1, 1]) { const g = mover(w, `sheave${s}`, wheel(1.05), { seed: 83 + s }); g.position.set(X + s * 0.95, sheaveY, Z); w.scene.add(g); turners.push(g); }
  const drum = mover(w, 'winding-drum', F => F.turned(0, 0, 0, 0, 0, PI / 2, () => { shell(F, 'darkSteel', [[0, -1.3], [1.25, -1.3], [1.25, -1.2], [1.0, -1.2], [1.0, 1.2], [1.25, 1.2], [1.25, 1.3], [0, 1.3]], 0, 0, 0, 32); for (let i = 0; i < 26; i++) F.ring('rope', 1.03, 0.04, 0, -1.1 + i * 0.088, 0, PI / 2, 0, 32, 4); }), { seed: 86 });
  drum.position.set(X, drumY, HZ + 0.9); w.scene.add(drum); turners.push(drum);
  (w.moving = w.moving || []).push(t => { const a = Math.sin(t * 0.11) * 14; for (const g of turners) g.rotation.x = a; });
  return [];
}

/* ================================================================== the ropeway */

export function buildRopeway(w) {
  const H = (x, z) => w.surfaceHeight(x, z), colliders = [];
  // Where the ropes run: from the loading tower in the yard, up over hill A, away down the plain to the smelter. [x, z, height of the saddle over the ground]
  const stops = [[43.6, -8.7, 8.4], [66.5, -8.7, 5.2], [88, -8.7, 5.6], [122, 6, 14], [162, 32, 17], [204, 60, 16]].map(([x, z, h]) => [x, H(x, z) + h, z]);
  const sideAt = i => { const a = stops[Math.max(0, i - 1)], b = stops[Math.min(stops.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]); return [-(b[2] - a[2]) / l, (b[0] - a[0]) / l]; };
  const line = (s, lift) => stops.map((p, i) => { const [a, b] = sideAt(i); return [p[0] + a * s * 1.5, p[1] + lift, p[2] + b * s * 1.5]; });
  stops.forEach(([x, y, z], i) => {
    const far = i > 2, g = H(x, z), [a, b] = sideAt(i), turn = Math.atan2(-b, a);
    structure(w, `ropeway-tower-${i}`, F => {
      const h = y - g;
      F.at(x, g, z, turn, () => {
        const W = 0.9 + h * 0.09; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { F.beam('galv', [p * W, -0.4, q * W], [p * 0.42, h - 0.5, q * 0.42], 0.14, 0.14); F.box('concrete', 0.7, 0.9, 0.7, p * W, -0.1, q * W); }
        const n = Math.max(2, Math.round(h / 2.2)), C = (t, p, q) => { const k = W + (0.42 - W) * t; return [p * k, -0.4 + (h - 0.1) * t, q * k]; };
        for (let j = 0; j < n; j++) for (const [p, q, r, s] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { const t0 = (j + 0.25) / (n + 0.25), t1 = (j + 1.25) / (n + 0.25); F.tube('galv', C(t0, p, q), C(t1, r, s), 0.032, 5); F.tube('galv', C(t0, r, s), C(t1, p, q), 0.032, 5); F.tube('galv', C(t1, p, q), C(t1, r, s), 0.035, 5); }
        F.box('galv', 4.0, 0.28, 0.3, 0, h - 0.35, 0); F.box('galv', 4.0, 0.2, 0.24, 0, h - 1.05, 0); for (const s of [-1, 1]) { F.beam('galv', [s * 0.4, h - 1.6, 0], [s * 1.8, h - 0.45, 0], 0.09, 0.12); F.prism('darkSteel', [[-0.7, 0], [0.7, 0], [0.5, 0.26], [-0.5, 0.26]], 0.14, q => { q.rotateY(PI / 2); q.translate(s * 1.5 - 0.07, h - 0.22, 0); }); }
        cagedLadder(F, 0, 0, W * 0.6, PI, 0.3, h - 0.4, { cage: false, off: 0.35 });
      });
      if (i === 0) {
        // The loading station: a bin on legs beside the tower, its chute over the buckets, and the return wheel in its housing.
        frame(F, x - 6.4, x - 2.7, z - 1.9, z + 1.9, g, [3.4, 6.6], { nx: 1, nz: 1, floors: [0], lamps: true });
        F.loft('plate', [[[-1.7, 9.4, -1.7], [1.7, 9.4, -1.7], [1.7, 9.4, 1.7], [-1.7, 9.4, 1.7]], [[-1.7, 7.4, -1.7], [1.7, 7.4, -1.7], [1.7, 7.4, 1.7], [-1.7, 7.4, 1.7]], [[-0.35, 5.6, -0.35], [0.35, 5.6, -0.35], [0.35, 5.6, 0.35], [-0.35, 5.6, 0.35]]].map(r => r.map(([a1, b1, c1]) => [x - 4.55 + a1, g + b1, z + c1])), { close: true });
        F.heap('talus', 1.62, 1.62, 0.8, x - 4.55, g + 9.2, z); for (const k of [-1.72, 1.72]) for (const e of [-1, 0, 1]) { F.box('plate', 0.08, 1.9, 0.1, x - 4.55 + e * 1.1, g + 8.4, z + k); F.box('plate', 0.1, 1.9, 0.08, x - 4.55 + k, g + 8.4, z + e * 1.1); }
        F.beam('plate', [x - 4.2, g + 5.7, z], [x - 1.6, g + 4.4, z - 1.2], 0.6, 0.35); stair(F, [x - 6.9, g, z + 5.2], [x - 7.0, g + 3.4, z + 1.0], 0.85);
        F.box('grating', 0.9, 0.05, 1.3, x - 7.0, g + 3.42, z + 0.5);
        colliders.push(box(x - 7.6, x - 2.3, z - 2.4, z + 5.6), box(x - 1.9, x + 1.9, z - 1.9, z + 1.9));
      }
      if (i === 2) { F.at(x - 5, g, z + 6.4, 0, () => { F.box('concrete', 5.4, 0.5, 4.4, 0, 0.05, 0); F.box('cladding', 5, 2.7, 4, 0, 1.6, 0, 0, 0, 0, 0); F.gable('cladding', 4, 1, 2.95, -2.44, 0.12); F.gable('cladding', 4, 1, 2.95, 2.44, 0.12); F.roof('roof', 5, 4, 2.95, 1, { over: 0.3, thick: 0.07, snow: 0, barge: 'white', ice: 0 }); F.at(0, 0, 2.02, 0, () => { F.window(-1.3, 1.8, 1.3, 1.1, { lit: true, sill: null }); F.box('darkSteel', 0.95, 2.05, 0.06, 1.2, 1.3, 0.02); }); }); }
    }, { seed: 91 + i, lod: far ? 2 : i ? 1 : 0, phys: far ? 'ambient' : null });
  });
  // The ropes: a track rope and a haul rope each way, hung between the saddles.
  structure(w, 'ropeway-ropes', F => {
    for (const s of [-1, 1]) for (const [lift, r, sag] of [[0.12, 0.032, 0.022], [-0.8, 0.018, 0.026]]) { const p = line(s, lift); for (let i = 0; i < p.length - 1; i++) { const L = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][2] - p[i][2]); F.rope('rope', p[i], p[i + 1], L * sag, r, 4, 12); } }
  }, { phys: 'ambient', shadow: false, seed: 99 });
  // The buckets.
  const bucket = mover(w, 'ropeway-bucket', F => {
    F.box('darkSteel', 0.1, 0.16, 0.7, 0, 0.06, 0); for (const z of [-0.25, 0.25]) F.tube('darkSteel', [-0.05, 0.11, z], [0.05, 0.11, z], 0.13, 12); F.beam('darkSteel', [0, 0, 0], [0.0, -1.0, 0], 0.07, 0.1);
    for (const s of [-1, 1]) { F.beam('darkSteel', [0, -1.0, 0], [s * 0.62, -1.25, 0], 0.06, 0.08); F.beam('darkSteel', [s * 0.62, -1.22, 0], [s * 0.62, -2.0, 0], 0.05, 0.1); }
    F.loft('yellow', [[0.35, -2.75, 0.45], [0.5, -2.6, 0.62], [0.58, -1.8, 0.78], [0.62, -1.78, 0.82]].map(([a, h, b]) => [[-a, h, -b], [a, h, -b], [a, h, b], [-a, h, b]]), { close: true, capA: true }); F.heap('talus', 0.56, 0.74, 0.3, 0, -1.9, 0);
  }, { seed: 100, lod: 1 });
  const legs = [], P = line(1, 0.12), Q = line(-1, 0.12); let total = 0;
  for (const p of [P, Q]) for (let i = 0; i < p.length - 1; i++) { const L = Math.hypot(...p[i + 1].map((v, k) => v - p[i][k])); legs.push({ a: p === P ? p[i] : p[p.length - 1 - i], b: p === P ? p[i + 1] : p[p.length - 2 - i], L: p === P ? L : Math.hypot(...p[p.length - 2 - i].map((v, k) => v - p[p.length - 1 - i][k])) }); total += legs[legs.length - 1].L; }
  const N = 22, inst = bucket.children.map(m => { const q = new THREE.InstancedMesh(m.geometry, m.material, N); q.name = `buckets:${m.name}`; q.castShadow = false; q.receiveShadow = w.t4; q.frustumCulled = false; q.userData.phys = 'ambient'; q.userData.noMerge = true; q.userData.noWeather = true; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); w.scene.add(q); w.own(q); return q; });
  const m4 = new THREE.Matrix4(), qn = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const place = t => {
    for (let i = 0; i < N; i++) {
      let d = (i / N * total + t * 1.6) % total, k = 0; while (d > legs[k].L && k < legs.length - 1) d -= legs[k++].L;
      const { a, b, L } = legs[k], u = Math.min(1, d / L), flat = Math.hypot(b[0] - a[0], b[2] - a[2]);
      v.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - flat * 0.022 * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u); e.set(0, Math.atan2(b[0] - a[0], b[2] - a[2]), Math.sin(t * 1.1 + i * 2.3) * 0.02); m4.compose(v, qn.setFromEuler(e), one); for (const q of inst) q.setMatrixAt(i, m4);
    }
    for (const q of inst) q.instanceMatrix.needsUpdate = true;
  };
  place(0);
  for (const q of inst) { if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); q.userData.partBoxes = Array.from({ length: N }, (_, i) => { q.getMatrixAt(i, m4); return q.geometry.boundingBox.clone().applyMatrix4(m4); }); }
  (w.moving = w.moving || []).push(place);
  return colliders;
}

/* ================================================================== the rail yard */

export const RAIL_X = 72;
export function buildRailyard(w) {
  const H = (x, z) => w.surfaceHeight(x, z), X = RAIL_X, colliders = [], SX = 82, SZ = [33, 41, 49], r = 3.5, SH = 17;
  structure(w, 'rail-track', F => { track(F, X, 21, 128, H); for (const s of [-1, 1]) F.beam('red', [X + s * 0.6, H(X, 21) + 0.3, 21.6], [X + s * 0.6, H(X, 21) + 1.3, 20.4], 0.16, 0.16); F.box('timber', 2.2, 0.4, 0.3, X, H(X, 21) + 1.25, 20.7); }, { phys: 'ground', lod: 1, seed: 111 });
  const g0 = Math.min(...SZ.map(z => H(SX, z))) - 0.3;
  // Silos, loadout and gallery are one body: stone passes from each into the next.
  const parts = [];
  parts.push(F => {
    for (const z of SZ) {
      // Slip-formed: a cast barrel with its lift rings, a skirt with a doorway, a conical outlet inside, a railed cap.
      shell(F, 'forms', [[r, -1], [r, SH]], SX, g0, z, 40); for (let h = 1.2; h < SH; h += 1.2) band(F, 'concrete', SX, g0 + h, z, r - 0.005, 0.05, 0.02, 40);
      band(F, 'concrete', SX, g0 + SH - 0.4, z, r, 0.55, 0.22, 40); shell(F, 'concrete', [[r + 0.2, 0.15], [r - 0.3, 0.32], [0, 0.42]], SX, g0 + SH, z, 40);
      F.railing('rail', Array.from({ length: 19 }, (_, i) => { const a = i / 18 * TAU; return [SX + Math.sin(a) * (r + 0.08), g0 + SH + 0.16, z + Math.cos(a) * (r + 0.08)]; }), { h: 1.05, step: 1.4 });
      F.at(SX, g0, z, -PI / 2, () => { F.box('steel', 1.7, 2.5, 0.14, 0, 1.5, r + 0.02); F.box('darkSteel', 1.4, 2.2, 0.1, 0, 1.45, r + 0.08); bulkhead(F, 0, 3.1, r - 0.02); }); cagedLadder(F, SX, z, r, PI / 2 + 0.7, g0 + 0.4, g0 + SH + 1.2);
      colliders.push({ x: SX, z, radius: r + 0.25 });
      F.cyl('steel', 0.42, 0.42, 1.3, 14, SX + 1.7, g0 + SH + 0.95, z + 1.4); F.box('sheet', 0.9, 1.1, 0.9, SX - 1.8, g0 + SH + 0.8, z - 1.6);
    }
    // The house along their heads that the conveyor runs in.
    const y = g0 + SH + 0.45, L = SZ[2] - SZ[0] + 5; F.at(SX, y, (SZ[0] + SZ[2]) / 2, PI / 2, () => {
      F.box('darkSteel', L, 0.24, 3.2, 0, 0.12, 0); F.box('cladding', L, 2.6, 0.1, 0, 1.54, -1.5, 0, 0, 0, 0); F.box('cladding', L, 2.6, 0.1, 0, 1.54, 1.5, 0, 0, 0, 0); for (const s of [-1, 1]) { F.box('cladding', 0.1, 2.6, 3, s * L / 2, 1.54, 0, 0, 0, 0, 0); F.gable('cladding', 3, 0.7, 2.84, s * L / 2, 0.1); F.at(0, 0, s * 1.56, s > 0 ? 0 : PI, () => { for (let i = -3; i <= 3; i++) F.window(i * 2.6, 1.8, 1.1, 0.9, { lit: i % 3 === 0, sill: null, bars: [2, 1] }); }); }
      F.roof('roof', L, 3, 2.84, 0.7, { over: 0.25, thick: 0.07, snow: 0, barge: 'white', ice: 0 });
    });
  });
  // The loadout: two bins over the track in a braced frame, clamshell gates, a control cabin on the side.
  const gz = 41, gt = H(X, gz), a0 = X - 3.1, a1 = X + 3.1, b0 = gz - 4.6, b1 = gz + 4.6;
  parts.push(F => {
    frame(F, a0, a1, b0, b1, gt, [5.2, 11.2], { nx: 1, nz: 2, floors: [0], d: 0.36, key: 'darkSteel' });
    for (const s of [-1, 1]) {
      const z = gz + s * 2.3, R = (a, h, b) => [[-a, h, -b], [a, h, -b], [a, h, b], [-a, h, b]].map(([p, q, t]) => [X + p, gt + q, z + t]);
      F.loft('plate', [R(2.5, 11.8, 2.0), R(2.5, 8.6, 2.0), R(0.55, 5.9, 0.6), R(0.55, 5.0, 0.6)], { close: true }); for (const e of [-1.7, -0.6, 0.6, 1.7]) { F.box('plate', 0.1, 3.1, 0.12, X + e, gt + 10.2, z + s * 2.05); F.beam('plate', [X + e, gt + 8.65, z + s * 2.05], [X + e * 0.24, gt + 5.95, z + s * 0.64], 0.1, 0.1); } for (const k of [-1, 1]) for (const e of [-1.2, 0, 1.2]) F.box('plate', 0.12, 3.1, 0.1, X + k * 2.55, gt + 10.2, z + e);
      F.box('darkSteel', 1.5, 0.3, 1.5, X, gt + 4.95, z); ram(F, [X - 1.5, gt + 5.6, z], [X - 0.5, gt + 4.75, z], 0.07); F.heap('gravel', 2.4, 1.9, 0.7, X, gt + 11.4, z);
    }
    F.at(a0 - 1.35, gt + 5.2, gz, -PI / 2, () => { F.box('steel', 3.4, 0.16, 2.5, 0, 0.02, 0); F.box('white', 3.2, 2.35, 2.2, 0, 1.28, 0); F.box('roof', 3.5, 0.1, 2.5, 0, 2.5, 0); F.at(0, 0, 1.1, 0, () => { F.window(-0.6, 1.5, 1.6, 1.1, { lit: true, sill: null, bars: [3, 1] }); F.window(1.0, 1.5, 0.7, 1.1, { lit: true, sill: null, bars: [1, 1] }); }); for (const x of [-1.5, 1.5]) F.beam('steel', [x, -0.1, 1.0], [x, -1.9, -1.1], 0.12, 0.12); });
    stair(F, [a0 - 0.9, gt, b1 + 3.4], [a0 - 0.9, gt + 5.2, b1 - 2.6], 0.9);
    // From the silos' heads down into the bins.
    const from = [SX - 1.3, g0 + SH + 0.9, gz], to = [X + 1.2, gt + 13.4, gz]; F.beam('cladding', from, to, 2.1, 2.0); F.beam('roof', [from[0], from[1] + 1.06, from[2]], [to[0], to[1] + 1.06, to[2]], 2.4, 0.08); F.box('cladding', 3.4, 2.6, 6.4, X, gt + 13.6, gz); F.box('roof', 3.8, 0.1, 6.8, X, gt + 14.95, gz); for (const s of [-1, 1]) for (const e of [-1, 1]) F.beam('darkSteel', [X + s * 1.6, gt + 11.2, gz + e * 3], [X + s * 1.6, gt + 12.4, gz + e * 3], 0.2, 0.2);
  });
  for (const x of [a0, a1]) for (const z of [b0, gz, b1]) colliders.push({ x, z, radius: 0.55 });
  colliders.push(box(a0 - 1.5, a0 - 0.3, b1 - 2.8, b1 + 3.6));
  // The long gallery up from the stockpiles, on trestles.
  const A = [45, H(45, 80) + 2.6, 80], B = [SX - 0.4, g0 + SH + 2.2, SZ[2] + 2.8];
  parts.push(F => {
    F.lattice('darkSteel', A, B, 2.7, 2.7, 17, { chord: 0.09, brace: 0.045, h0: 2.5, h1: 2.5 }); const n = 14; for (let i = 0; i < n; i++) { const p = lerp3(A, B, i / n), q = lerp3(A, B, (i + 0.985) / n); F.beam(i % 5 === 2 ? 'sheet' : 'cladding', [p[0], p[1] - 0.1, p[2]], [q[0], q[1] - 0.1, q[2]], 2.45, 2.2); F.beam('roof', [p[0], p[1] + 1.05, p[2]], [q[0], q[1] + 1.05, q[2]], 2.75, 0.07); }
    for (const t of [0.22, 0.43, 0.61, 0.9]) {
      const [x, y, z] = lerp3(A, B, t), g = H(x, z), yaw = Math.atan2(B[0] - A[0], B[2] - A[2]), hh = y - 1.35 - g;
      F.at(x, g, z, yaw, () => { for (const s of [-1, 1]) { const W = 1.3 + hh * 0.07; hsec(F, 'darkSteel', [s * W, -0.2, 0], [s * 1.2, hh, 0], 0.32, 0.28); F.box('concrete', 0.9, 1.3, 0.9, s * W, -0.35, 0); colliders.push({ x: x + Math.cos(yaw) * s * W, z: z - Math.sin(yaw) * s * W, radius: 0.55 }); } const m = Math.max(1, Math.round(hh / 3.4)); for (let i = 0; i < m; i++) { const u = i / m, v = (i + 1) / m, W = k => (1.3 + hh * 0.07) * (1 - k) + 1.2 * k; F.beam('darkSteel', [-W(u), hh * u, 0], [W(v), hh * v, 0], 0.1, 0.1); F.beam('darkSteel', [W(u), hh * u, 0], [-W(v), hh * v, 0], 0.1, 0.1); F.beam('darkSteel', [-W(v), hh * v, 0], [W(v), hh * v, 0], 0.14, 0.16); } });
    }
    F.at(A[0], H(A[0], A[2]), A[2], Math.atan2(B[0] - A[0], B[2] - A[2]), () => { F.box('concrete', 4.4, 1.4, 4.2, 0, 0.2, -1.4); F.loft('plate', [[[-2.2, 3.2, -3.6], [2.2, 3.2, -3.6], [2.2, 3.2, 0.2], [-2.2, 3.2, 0.2]], [[-0.9, 1.0, -2.2], [0.9, 1.0, -2.2], [0.9, 1.0, -0.8], [-0.9, 1.0, -0.8]]], { close: true }); F.heap('gravel', 1.9, 1.6, 0.6, 0, 2.7, -1.7); });
    colliders.push({ x: A[0] - 0.8, z: A[2] + 0.8, radius: 3.2 });
  });
  structure(w, 'railyard', F => { for (const p of parts) p(F); }, { seed: 112 });
  return colliders;
}

/* ================================================================== the camp */

export function buildCamp(w) {
  const X = -80, Z = -6.8, H = (x, z) => w.surfaceHeight(x, z), g = Math.max(H(X - 9, Z - 4), H(X + 9, Z - 4), H(X, Z + 2)) + 0.05, colliders = [];
  const cabin = (F, x, y, z, turn, key, L = 9, lit = [1, 0, 1]) => F.at(x, y, z, turn, () => {
    // One steel cabin: corner posts, top and bottom rails, ribbed walls between them, a door, windows with a shutter box, an air unit.
    const W = 3, h = 2.8; for (const a of [-1, 1]) for (const b of [-1, 1]) F.box(key, 0.18, h, 0.18, a * (L / 2 - 0.09), h / 2, b * (W / 2 - 0.09)); for (const b of [-1, 1]) for (const [q, t] of [[0.1, 0.2], [h - 0.08, 0.16]]) F.box(key, L - 0.36, t, 0.14, 0, q, b * (W / 2 - 0.09)); for (const a of [-1, 1]) for (const [q, t] of [[0.1, 0.2], [h - 0.08, 0.16]]) F.box(key, 0.14, t, W - 0.36, a * (L / 2 - 0.09), q, 0);
    F.box('cladding', L - 0.34, h - 0.36, W - 0.3, 0, h / 2, 0, 0, 0, 0, 0); F.box('roof', L - 0.1, 0.06, W - 0.1, 0, h + 0.02, 0, 0, 0, 0, 0);
    F.at(0, 0, W / 2 - 0.15, 0, () => { [-L * 0.3, 0, L * 0.3].forEach((a, i) => { if (i === 1) { F.box('steel', 1.06, 2.12, 0.08, a, 1.27, 0.02); F.box('white', 0.94, 2.0, 0.07, a, 1.25, 0.05); F.box('lantern', 0.36, 0.5, 0.02, a, 1.75, 0.09, 0, 0, 0, 0); F.tube('stainless', [a + 0.36, 1.1, 0.09], [a + 0.36, 1.35, 0.09], 0.014, 6); bulkhead(F, a, 2.5, 0.0); } else { F.window(a, 1.6, 1.5, 1.0, { lit: lit[i], sill: null, bars: [2, 1], deep: 0.07 }); F.box('white', 1.66, 0.2, 0.16, a, 2.22, 0.06); } }); });
    F.at(0, 0, -(W / 2 - 0.15), PI, () => { F.window(-L * 0.25, 1.75, 1.0, 0.7, { lit: false, sill: null, bars: [2, 1], deep: 0.06 }); F.box('white', 0.9, 0.62, 0.36, L * 0.25, 1.9, 0.2); F.box('darkSteel', 0.7, 0.44, 0.02, L * 0.25, 1.9, 0.39, 0, 0, 0, 0); });
  });
  structure(w, 'camp-cabins', F => {
    for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) { const x = X - 4.8 + i * 9.6; if (k === 0) for (const a of [-3.6, 0, 3.6]) for (const b of [-1.1, 1.1]) F.box('concrete', 0.5, 0.9, 0.5, x + a, g - 0.12, Z - 5 + b); cabin(F, x, g + 0.35 + k * 2.92, Z - 5, 0, ['green', 'steel', 'blue', 'green'][i * 2 + k], 9, [(i + k) % 2, 0, 1]); }
    // The gallery along the upper floor, its stair, and steps at each lower door.
    const y = g + 0.35 + 2.92; deck(F, 'grating', X - 9.3, X + 9.3, Z - 3.45, Z - 2.1, y); for (let x = X - 9.2; x <= X + 9.21; x += 4.6) { F.tube('steel', [x, g - 0.3, Z - 2.2], [x, y, Z - 2.2], 0.06, 8); F.tube('steel', [x, y, Z - 2.2], [x, y + 2.75, Z - 2.2], 0.04, 6); F.beam('steel', [x, y - 0.08, Z - 3.4], [x, y - 0.08, Z - 2.1], 0.08, 0.14); }
    F.beam('steel', [X - 9.3, y - 0.08, Z - 2.15], [X + 9.3, y - 0.08, Z - 2.15], 0.08, 0.18); F.railing('rail', [[X - 8.2, y, Z - 2.15], [X + 9.25, y, Z - 2.15], [X + 9.25, y, Z - 3.4]], { h: 1.05, step: 1.5, toe: true }); F.turned(X, y + 2.85, Z - 2.7, 0.08, 0, 0, () => F.box('sheet', 18.9, 0.03, 1.7, 0, 0, 0, 0, 0, 0, 0)); stair(F, [X - 14.0, H(X - 14, Z - 2.7), Z - 2.75], [X - 9.3, y, Z - 2.75], 1.0);
    for (const i of [0, 1]) for (let s = 0; s < 2; s++) F.box('grating', 1.3, 0.05, 0.3, X - 4.8 + i * 9.6, g + 0.22 - s * 0.18, Z - 3.2 + s * 0.3);
    colliders.push(box(X - 9.6, X + 9.6, Z - 6.8, Z - 3.1), box(X - 14.3, X - 9.3, Z - 3.4, Z - 2.1)); for (let x = X - 9.2; x <= X + 9.21; x += 4.6) colliders.push({ x, z: Z - 2.2, radius: 0.18 });
  }, { seed: 121 });
  structure(w, 'camp-mess', F => {
    // The mess: board walls on stone, a porch, a stove pipe, benches where they eat outside.
    const mx = X + 13.4, mz = Z + 2.4, y = Math.max(H(mx - 3, mz - 3), H(mx + 3, mz + 3), H(mx + 3, mz - 3)); F.at(mx, y, mz, -PI / 2, () => {
      const L = 8.4, D = 5.2, h = 2.7; F.box('basalt', L + 0.3, 1.3, D + 0.3, 0, -0.25, 0); for (const s of [-1, 1]) F.box('timber', L, h - 0.3, 0.16, 0, 0.4 + (h - 0.3) / 2, s * D / 2); for (const s of [-1, 1]) F.box('timber', 0.16, h - 0.3, D, s * L / 2, 0.4 + (h - 0.3) / 2, 0); for (let x = -L / 2; x <= L / 2 + 0.01; x += 0.42) for (const s of [-1, 1]) F.box('timber', 0.06, h - 0.35, 0.05, x, 0.4 + (h - 0.3) / 2, s * (D / 2 + 0.1), 0, 0, 0, 0);
      F.gable('timber', D, 1.5, h + 0.08, -L / 2, 0.16); F.gable('timber', D, 1.5, h + 0.08, L / 2, 0.16); F.roof('rustSheet', L, D, h + 0.08, 1.5, { over: 0.5, thick: 0.06, snow: 0, barge: 'timber', ice: 0 });
      F.at(0, 0, D / 2 + 0.12, 0, () => { for (const x of [-2.8, 2.6]) F.window(x, 1.75, 1.5, 1.1, { lit: true, sill: 'timber', snow: false, bars: [3, 2] }); F.box('green', 1.0, 2.05, 0.08, 0, 1.45, 0.04); F.box('timber', 3.4, 0.1, 1.7, 0, 0.42, 0.85); for (const s of [-1, 1]) F.box('timber', 0.14, 2.3, 0.14, s * 1.55, 1.55, 1.6); F.turned(0, 2.78, 0.85, 0.16, 0, 0, () => F.box('rustSheet', 3.7, 0.04, 2.0, 0, 0, 0, 0, 0, 0, 0)); for (let s = 0; s < 2; s++) F.box('timber', 1.6, 0.08, 0.34, 0, 0.26 - s * 0.18, 1.95 + s * 0.34); bulkhead(F, 0, 2.6, 0.06); });
      F.cyl('darkSteel', 0.11, 0.11, 2.4, 12, 2.7, h + 1.7, -1.1); shell(F, 'darkSteel', [[0.2, 0], [0.02, 0.18]], 2.7, h + 3.0, -1.1, 14);
    });
    colliders.push(box(mx - 4.7, mx + 2.95, mz - 4.5, mz + 4.5));
    for (const [tx, tz, t] of [[X + 3.2, Z + 3.4, 0.2], [X - 2.4, Z + 4.6, -0.3]]) F.at(tx, H(tx, tz), tz, t, () => { for (const k of [-1, 0, 1]) F.box('timber', 2.0, 0.05, 0.24, 0, 0.75, k * 0.26); for (const s of [-1, 1]) { F.box('timber', 2.0, 0.05, 0.26, 0, 0.45, s * 0.75); for (const e of [-0.75, 0.75]) { F.beam('timber', [e, 0, s * 0.62], [e, 0.73, s * 0.18], 0.08, 0.1); } } for (const e of [-0.75, 0.75]) F.box('timber', 0.08, 0.1, 1.6, e, 0.38, 0); });
    colliders.push({ x: X + 3.2, z: Z + 3.4, radius: 1.1 }, { x: X - 2.4, z: Z + 4.6, radius: 1.1 });
  }, { seed: 122 });
  structure(w, 'camp-services', F => {
    // Fuel in its bund, the generator in its box, the water tank on its stand, the mast that talks to the ship.
    const fx = X - 12.4, fz = Z + 6.2, y = H(fx, fz); F.at(fx, y, fz, 0.1, () => { F.box('concrete', 5.6, 1.5, 3.2, 0, -0.6, 0); for (const s of [-1, 1]) { F.box('concrete', 5.6, 0.6, 0.2, 0, 0.4, s * 1.5); F.box('concrete', 0.2, 0.6, 2.8, s * 2.7, 0.4, 0); } hvessel(F, 'white', 0, 1.55, 0, 0.9, 3.6, { seg: 28, head: 0.3 }); for (const s of [-1.2, 1.2]) F.box('steel', 0.24, 0.8, 1.3, s, 0.5, 0); F.box('red', 0.02, 0.5, 1.0, 0, 1.6, 0.0); F.cyl('steel', 0.24, 0.24, 0.2, 14, 0.6, 2.5, 0); pipe(F, 'pipe', [[-1.9, 1.2, 0.7], [-1.9, 1.2, 1.2], [-1.9, 0.75, 1.2]], 0.04); valve(F, [-1.9, 1.0, 1.2], [0, 1, 0], 0.05, { up: [0, 0, 1] }); });
    colliders.push(box(fx - 3.1, fx + 3.1, fz - 1.95, fz + 1.95));
    const ex = X - 15.8, ez = Z - 6.4, ey = H(ex, ez); F.at(ex, ey, ez, 0, () => { F.box('concrete', 4.6, 1.5, 2.4, 0, -0.52, 0); F.box('yellow', 4.0, 1.9, 1.7, 0, 1.2, 0, 0, 0, 0, 0.06); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) F.box('darkSteel', 0.9, 0.05, 0.05, 0.9, 0.7 + i * 0.12, s * 0.87, 0.6, 0, 0, 0); for (const x of [-1.2, -0.2]) F.box('darkSteel', 0.85, 1.4, 0.03, x, 1.2, 0.86); F.box('darkSteel', 0.05, 1.5, 1.4, 2.01, 1.2, 0); F.tube('darkSteel', [1.4, 2.15, 0.4], [1.4, 2.9, 0.4], 0.07, 10); F.tube('darkSteel', [1.4, 2.9, 0.4], [1.6, 3.05, 0.4], 0.07, 10); });
    colliders.push(box(ex - 2.4, ex + 2.4, ez - 1.3, ez + 1.3));
    const tx = X + 13.2, tz = Z - 7.6, ty = H(tx, tz); frame(F, tx - 1.5, tx + 1.5, tz - 1.5, tz + 1.5, ty, [4.2], { rails: false, lamps: false, d: 0.2 }); shell(F, 'galv', [[1.7, 0], [1.7, 2.3]], tx, ty + 4.25, tz, 30); for (const h of [0.1, 0.8, 1.5, 2.2]) band(F, 'galv', tx, ty + 4.2 + h, tz, 1.7, 0.07, 0.03, 30); shell(F, 'galv', [[1.85, 0], [0.12, 0.55], [0.12, 0.7], [0, 0.7]], tx, ty + 6.55, tz, 30); pipe(F, 'pipe', [[tx, ty + 4.2, tz], [tx, ty + 0.4, tz], [tx - 2.6, ty + 0.4, tz]], 0.05); cagedLadder(F, tx, tz, 1.75, PI / 2, ty + 0.4, ty + 6.7, { cage: false }); colliders.push(box(tx - 2, tx + 2.2, tz - 2, tz + 2));
    const ax = X + 2, az = Z - 9.9, ay = H(ax, az); F.lattice('red', [ax, ay - 0.2, az], [ax, ay + 17, az], 0.9, 0.35, 13, { chord: 0.035, brace: 0.016, up: [0, 0, 1] }); for (const [h, t] of [[14.6, 0.4], [12.4, 2.4]]) F.at(ax, ay + h, az, t, () => F.turned(0, 0, 0.55, PI / 2 - 0.2, 0, 0, () => shell(F, 'white', [[0, 0], [0.35, 0.05], [0.6, 0.18], [0.7, 0.28]], 0, 0, 0, 22))); for (let i = 0; i < 3; i++) F.tube('galv', [ax, ay + 17, az], [ax + (i - 1) * 0.25, ay + 19.5, az], 0.014, 4); for (let i = 0; i < 3; i++) { const [p, q] = out(i / 3 * TAU + 0.5, 2.9); F.tube('rope', [ax, ay + 12, az], [ax + p, H(ax + p, az + q) - 0.1, az + q], 0.012, 4); } colliders.push({ x: ax, z: az, radius: 0.7 });
  }, { seed: 123 });
  return colliders;
}

/* ================================================================== the stockpiles */

export function buildStockpiles(w) {
  const H = (x, z) => w.surfaceHeight(x, z), colliders = [], P = [[28, 80, 6.2, 5.0, 'gravel'], [34, 92, 7.4, 5.8, 'talus'], [58, 88, 6.6, 5.2, 'gravel']];
  // A heap's foot follows the slope it was tipped on; its crown stands level.
  const drape = (g, x, z, h) => { const p = g.attributes.position, y0 = H(x, z); for (let i = 0; i < p.count; i++) { const X = p.getX(i), Z = p.getZ(i), up = Math.max(0, Math.min(1, (p.getY(i) - y0 + 0.25) / h)); p.setY(i, p.getY(i) + (H(X, Z) - y0) * (1 - up)); } g.computeVertexNormals(); };
  structure(w, 'stockpiles', F => { for (const [x, z, r, h, key] of P) { F.heap(key, r, r * 0.95, h, x, H(x, z) - 0.25, z, { rings: 14, seg: 44, lump: 0.06, steep: 0.6 }); drape(F.buckets.get(key).at(-1), x, z, h); colliders.push({ x, z, radius: r * 0.82 }); } }, { phys: 'ground', seed: 131 });
  // The radial stacker: a belt on a lattice boom that swings on an arc of track to build its heaps.
  const [px, pz] = [44, 98], [hx, , hz, hh] = [58, 0, 88, 5.2], y = H(px, pz), tip = [hx - 0.6, H(hx, hz) + hh + 2.6, hz + 0.4], foot = [px, y + 1.5, pz];
  structure(w, 'stacker', F => {
    F.lattice('yellow', foot, tip, 1.5, 1.1, 12, { chord: 0.06, brace: 0.03, h0: 1.3, h1: 0.9 }); const up = p => [p[0], p[1] + 0.78, p[2]]; F.beam('belt', up(foot), up(tip), 1.0, 0.05); for (let i = 0; i < 15; i++) { const p = lerp3(foot, tip, (i + 0.5) / 15); F.at(p[0], p[1] + 0.66, p[2], Math.atan2(tip[0] - foot[0], tip[2] - foot[2]), () => { F.tube('darkSteel', [-0.5, 0, 0], [0.5, 0, 0], 0.06, 8); F.box('gravel', 0.55 + F.r() * 0.2, 0.2, 1.1, 0, 0.18, 0); }); }
    const yaw = Math.atan2(tip[0] - foot[0], tip[2] - foot[2]), s = lerp3(foot, tip, 0.52), g = H(s[0], s[2]); F.at(s[0], g, s[2], yaw, () => { for (const k of [-1, 1]) { F.beam('yellow', [k * 1.7, 0.75, 0], [k * 0.75, s[1] - g - 0.6, 0], 0.22, 0.26); F.turned(k * 1.7, 0.55, 0, 0, PI / 2, 0, () => tyre(F, 0, 0, 0, 0.55, 0.36)); } F.beam('yellow', [-1.6, 1.0, 0], [1.6, 1.0, 0], 0.2, 0.24); F.beam('yellow', [-1.5, 1.2, 0], [0.75, s[1] - g - 0.7, 0], 0.09, 0.09); F.beam('yellow', [1.5, 1.2, 0], [-0.75, s[1] - g - 0.7, 0], 0.09, 0.09); });
    F.at(px, y, pz, yaw, () => { F.box('concrete', 2.6, 0.5, 2.6, 0, 0.05, 0); F.cyl('yellow', 0.5, 0.7, 1.0, 18, 0, 0.8, 0); motor(F, 1.2, 1.5, 0.3, 0.24, 0.8, 'motorGreen'); F.loft('yellow', [[[-1.1, 3.0, -1.1], [1.1, 3.0, -1.1], [1.1, 3.0, 0.7], [-1.1, 3.0, 0.7]], [[-0.45, 2.2, -0.5], [0.45, 2.2, -0.5], [0.45, 2.2, 0.4], [-0.45, 2.2, 0.4]]], { close: true }); });
    colliders.push({ x: px, z: pz, radius: 1.6 }, { x: s[0], z: s[2], radius: 2.2 });
  }, { seed: 132 });
  return colliders;
}
/** A tyre with its lugs and rim, axle along z, its middle at (x, y, z). `deep` is how far the lugs stand. */
export function tyre(F, x, y, z, r, wide, { rim = 'yellow', lugs = 22 } = {}) {
  F.turned(x, y, z, PI / 2, 0, 0, () => {
    const h = wide / 2; shell(F, 'rubber', [[r * 0.56, -h * 0.82], [r * 0.7, -h], [r * 0.9, -h * 0.98], [r * 0.965, -h * 0.8], [r * 0.965, h * 0.8], [r * 0.9, h * 0.98], [r * 0.7, h], [r * 0.56, h * 0.82]], 0, 0, 0, 32);
    for (const s of [-1, 1]) shell(F, rim, s > 0 ? [[r * 0.57, h * 0.84], [r * 0.52, h * 0.86], [r * 0.48, h * 0.42], [r * 0.24, h * 0.34], [r * 0.22, h * 0.72], [0, h * 0.76]] : [[0, -h * 0.76], [r * 0.22, -h * 0.72], [r * 0.24, -h * 0.34], [r * 0.48, -h * 0.42], [r * 0.52, -h * 0.86], [r * 0.57, -h * 0.84]], 0, 0, 0, 24);
    if (F.lod > 1) return; for (let i = 0; i < lugs; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? 0.5 : 0)) / lugs * TAU; F.at(0, s * h * 0.5, 0, a, () => F.box('rubber', r * TAU / lugs * 0.52, h * 0.92, r * 0.05, 0, 0, r * 0.985, 0, 0, s * 0.35, 0)); }
    if (!F.lod) for (let i = 0; i < 10; i++) { const [p, q] = out(i / 10 * TAU, r * 0.36); for (const s of [-1, 1]) F.cyl('darkSteel', r * 0.03, r * 0.03, 0.05, 6, p, s * h * 0.4, q); }
  });
}

/* ================================================================== floodlight masts */

export function buildMasts(w) {
  const colliders = [], H = (x, z) => w.surfaceHeight(x, z);
  structure(w, 'masts', F => {
    for (const [x, z, turn] of [[37, -45, -0.6], [-31, -52, 0.5], [57, 46, -2.2], [-55, 47, 1.9], [-57, -17, 1.4], [18, 77, -2.8]]) {
      const y = H(x, z), h = 15.5; F.box('concrete', 1.5, 1.2, 1.5, x, y - 0.05, z); F.lattice('galv', [x, y + 0.5, z], [x, y + h, z], 0.95, 0.55, 12, { chord: 0.04, brace: 0.018, up: [0, 0, 1] });
      F.at(x, y + h, z, turn, () => { deck(F, 'grating', -1.3, 1.3, -0.6, 0.6, 0); F.railing('rail', [[-1.3, 0, 0.6], [-1.3, 0, -0.6], [1.3, 0, -0.6], [1.3, 0, 0.6]], { h: 0.95, step: 1.3 }); for (const b of [0.75, 1.35]) { F.beam('galv', [-1.4, b, 0.65], [1.4, b, 0.65], 0.07, 0.07); for (const a of [-1.05, -0.35, 0.35, 1.05]) F.turned(a, b, 0.8, 0.45, 0, 0, () => { F.box('darkSteel', 0.5, 0.4, 0.22, 0, 0, 0); F.box('lantern', 0.42, 0.32, 0.02, 0, 0, 0.12, 0, 0, 0, 0); }); } for (const a of [-1.3, 1.3]) F.tube('galv', [a, 0, 0.6], [a, 1.5, 0.65], 0.03, 6); });
      cagedLadder(F, x, z, 0.42, turn + PI, y + 0.7, y + h, { off: 0.18 }); colliders.push({ x, z, radius: 0.95 });
    }
  }, { seed: 141 });
  return colliders;
}
