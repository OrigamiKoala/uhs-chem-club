/**
 * verdigris/plant.js — What stands in the drowned fort besides its masonry and its hosts.
 *
 *   boardwalk lamps   a lamp post bolted to the outside of a deck's fascia every ten metres or so, its lamp hung over the
 *                     planks on a bracket; the stage and the pump stage lit round their edges
 *   passage lamps     a bracket lamp in the gate passage and on the wall of every cistern stair
 *   gate sluices      a sluice gate in each of the gate passage's two channels, with its rack, spindle and handwheel
 *   pump discharge    the Fifth's discharge main from the pump stage over the north breach, pouring into the moat (moves)
 *   clutter           the Fifth's stores on the landing stage and the pump stage: barrels, crates, a coil of rope, a moored punt
 *   drift             fallen trunks, stumps and stones in the shallows by the walk (ambient)
 *   far country       a ruined outwork tower to the north, a drowned chapel with a green copper dome to the east, the pump
 *                     line's trestles to the south, a broken aqueduct to the west
 *                     (ambient). What grows is `growth.js`.
 *
 * NO SIGN STANDS IN THE FORT. Nothing here carries lettering. ONLY LAMPS ARE LIT: a lamp is a `lampMark` the world pools.
 * Every builder takes the world and returns a group (or null); `userData.colliders` and `userData.movers` are read.
 */

import { onWorks } from './works/works-plan.js';
import * as THREE from 'three';
import { turnedGeometry } from '../kettle/kit.js';
import { WATER, DECK, fortDistance } from './fort-plan.js';
import { PLANK, block, span, finish, grainAlong } from './terrain.js';
import { vdKit, piece } from './props.js';
import { rng } from './growth.js';

export { buildLandingPad } from '../ember/plant.js';

/** A boardwalk lamp: a post bolted to the fascia at (x, z), its foot `y0`, the deck at `y`, the lamp hung `arm` in over the planks. */
function boardLamp(k, g, M, x, z, y0, y, arm) {
  const top = y + 3.3;
  k.box(g, [0.16, top - y0, 0.16], M.timberDark, [x, (y0 + top) / 2, z]);
  // Its head weathered to a point under a lead cap; two iron straps hold its foot to the fascia.
  k.cone(g, [0.13, 0.12, 4], M.darkSteel, [x, top + 0.06, z]);
  for (const h of [y - 0.05]) k.box(g, [0.2, 0.05, 0.2], M.rusted, [x, h, z], null, false);
  k.bracketLamp(g, x, top - 0.45, z, arm, { intensity: 7, distance: 13 });
}

/** Every boardwalk lit: posts along the closed sides of each run, ten metres apart; round the stage and the pump stage. */
export function buildBoardwalkLamps(w) {
  const k = vdKit(w), M = w.M, plan = w.plan;
  const g = new THREE.Group();
  g.name = 'boardwalk-lamps';
  const placed = [];
  const near = (x, z, d) => placed.some(p => Math.hypot(p[0] - x, p[1] - z) < d);
  for (const wl of plan.work.walls) {
    const v = plan.byId.get(wl.volume);
    if (v.kind !== 'deck') continue;
    const L = wl.to - wl.from;
    const broad = v.id === 'stage' || v.id === 'pump';
    if (L < 3) continue;
    // One side of a run only (its north or west side), both sides of the broad stages.
    if (!broad && (wl.side === 'maxX' || wl.side === 'maxZ') && Math.min(v.rect.maxX - v.rect.minX, v.rect.maxZ - v.rect.minZ) < 4) continue;
    const gap = broad ? 13 : 10;
    const n = Math.max(1, Math.round(L / gap));
    for (let i = 0; i < n; i++) {
      const s = wl.from + L * (i + 0.5) / n;
      const alongX = wl.side === 'minZ' || wl.side === 'maxZ';
      const out = -(wl.dirX + wl.dirZ);
      const x = alongX ? s : wl.plane + out * 0.2, z = alongX ? wl.plane + out * 0.2 : s;
      if (near(x, z, 6)) continue;
      const y = plan.work.floorOf(v, Math.min(Math.max(x, v.rect.minX), v.rect.maxX - 1e-6), Math.min(Math.max(z, v.rect.minZ), v.rect.maxZ - 1e-6));
      // A lamp would stand against a tower or a cistern head here: not on a wall face.
      if (plan.structureAt(x + (alongX ? 0 : out * 0.4), z + (alongX ? out * 0.4 : 0))) continue;
      boardLamp(k, g, M, x, z, y - PLANK - 0.45, y, alongX ? [0, -out * 0.75] : [-out * 0.75, 0]);
      placed.push([x, z]);
    }
  }
  return g;
}

/** A bracket lamp in the gate passage and on the wall of each cistern stair. */
export function buildPassageLamps(w) {
  const k = vdKit(w), plan = w.plan;
  const g = new THREE.Group();
  g.name = 'passage-lamps';
  // The gate passage: on its west wall, over the channel, two along it.
  for (const z of [28, 36]) k.bracketLamp(g, 9.05, 3.0, z, [0.9, 0], { intensity: 6, distance: 11 });
  for (const id of ['stair-3', 'stair-5', 'stair-8']) {
    const v = plan.byId.get(id), r = v.rect, f = v.floor;
    const alongX = f.axis === 'x';
    const mid = alongX ? (r.minX + r.maxX) / 2 : (r.minZ + r.maxZ) / 2;
    const x = alongX ? mid : r.minX + 0.05, z = alongX ? r.minZ + 0.05 : mid;
    const y = plan.work.floorOf(v, alongX ? mid : (r.minX + r.maxX) / 2, alongX ? (r.minZ + r.maxZ) / 2 : mid);
    k.bracketLamp(g, x, y + 2.45, z, alongX ? [0, 0.5] : [0.5, 0], { intensity: 6, distance: 11 });
  }
  return g;
}

/** The gate's two sluices, one in each channel of the passage, near its inner mouth. */
export function buildGateSluices(w) {
  const k = vdKit(w), M = w.M;
  const g = new THREE.Group();
  g.name = 'gate-sluices';
  const z = 26.2;
  for (const [x0, x1] of [[9.0, 10.4], [13.6, 15.0]]) {
    const cx = (x0 + x1) / 2;
    // Two grooved posts in the channel, a cross head, the gate plate raised clear of the water, a rack and a wheel.
    for (const x of [x0 + 0.12, x1 - 0.12]) k.box(g, [0.18, 4.6, 0.26], M.castIron, [x, -2.6 + 2.3, z]);
    k.box(g, [x1 - x0, 0.3, 0.34], M.castIron, [cx, 2.15, z]);
    k.box(g, [x1 - x0 - 0.36, 1.1, 0.08], M.patinaDark, [cx, WATER + 0.3, z]);
    k.box(g, [0.08, 1.4, 0.08], M.steel, [cx, 1.4, z]);
    const rim = new THREE.Mesh(w.own(new THREE.TorusGeometry(0.26, 0.018, 8, 28)), M.darkSteel);
    rim.position.set(cx, 2.42, z); rim.rotation.x = Math.PI / 2; g.add(rim);
    for (let i = 0; i < 3; i++) k.box(g, [0.52, 0.02, 0.026], M.darkSteel, [cx, 2.42, z], [0, i * Math.PI / 3, 0], false);
  }
  return g;
}

/** The pump's discharge: a main from the pump stage over the north breach, its end pouring into the moat. */
export const DISCHARGE = { x: 24, z1: -72, y: 1.9 };
export function buildPumpDischarge(w) {
  const k = vdKit(w), M = w.M;
  const g = new THREE.Group();
  g.name = 'pump-discharge';
  const { x, z1, y } = DISCHARGE;
  // From the stage's north edge, on two timber trestles over the breach's stump, out over the moat.
  k.pipe(g, [[x, DECK + 0.6, -62.45], [x, y, -63.6], [x, y, z1]], 0.22, M.rusted);
  for (const z of [-62.5, -67.5]) {
    for (const dx of [-0.5, 0.5]) k.box(g, [0.16, y - 0.3 - (WATER - 1), 0.16], M.timberDark, [x + dx, (y - 0.3 + WATER - 1) / 2, z]);
    k.box(g, [1.3, 0.16, 0.3], M.timberDark, [x, y - 0.3, z]);
  }
  // The water leaving the pipe's mouth: a sheet that falls to the moat and slides down itself.
  const fallH = y - WATER;
  const sheetGeo = w.own(new THREE.PlaneGeometry(0.5, fallH, 5, 10));
  {
    // It leaves the pipe level, bends over and thins; round, not a flat sheet.
    const p = sheetGeo.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = 0.5 - p.getY(i) / fallH, u = p.getX(i) / 0.25; p.setXYZ(i, p.getX(i) * (0.8 + v * 0.35), p.getY(i), -0.75 * Math.sqrt(Math.max(0, v)) + 0.17 * u * u); }
    sheetGeo.computeVertexNormals();
  }
  const sheet = new THREE.Mesh(sheetGeo, w.M.fall);
  sheet.position.set(x, WATER + fallH / 2 - 0.1, z1 - 0.3);
  sheet.name = 'discharge-fall';
  sheet.userData.noMerge = true;
  sheet.userData.phys = 'ambient';
  g.add(sheet);
  g.userData.movers = [{ update(t) { sheet.scale.x = 1 + Math.sin(t * 3.1) * 0.04; } }];
  return g;
}

/** The Fifth's stores where the ship sets down and by the pump, against the kerbs, off every way across. */
export function buildClutter(w) {
  const k = vdKit(w), M = w.M, g = new THREE.Group(), colliders = [];
  g.name = 'clutter';
  const put = (name, x, z, ry = 0, s = 1, o = {}) => { piece(w, g, name, x, o.y ?? DECK, z, ry, s, o); if (o.r) colliders.push({ x, z, r: o.r }); };
  // The stage, west side, by where the ship's party step off.
  put('barrel', 58.95, 50.2, 0.4, 1, { r: 0.42 });
  put('barrel', 59.0, 51.15, 2.1, 1, { r: 0.42 });
  put('cask', 59.85, 50.75, 1.2, 0.95, { r: 0.4 });
  put('crate', 58.9, 53.1, 1.5708, 1.25, { r: 0.55 });
  put('crate', 58.92, 53.06, 1.68, 1.0, { y: DECK + 0.436 });
  put('lantern', 58.86, 52.95, 0.7, 1.1, { y: DECK + 0.785 });
  put('bucket', 59.9, 52.5, 0.6);
  // Its north kerb.
  put('crate', 71.5, 34.85, 0.05, 1.3, { r: 0.6 });
  put('crate', 72.75, 34.8, -0.12, 1.15, { r: 0.55 });
  put('sack', 72.0, 35.75, 1.1, 1.1);
  put('sack', 72.62, 35.68, 0.4, 1.1);
  put('sack', 72.3, 35.72, 1.9, 1.1, { y: DECK + 0.165 });
  colliders.push({ x: 72.3, z: 35.7, r: 0.55 });
  put('barrel', 74.0, 34.9, 1.0, 1.05, { r: 0.45 });
  // Its far corners.
  put('barrel', 90.9, 35.2, 0.2, 1.05, { r: 0.45 }); put('barrel', 90.0, 35.1, 1.9, 1, { r: 0.42 }); put('tub', 90.8, 36.3, 0, 1.1, { r: 0.4 });
  put('crate', 90.8, 74.6, 0.3, 1.4, { r: 0.65 }); put('cask', 89.5, 74.9, 0, 1, { r: 0.42 }); put('ladder', 91.45, 71.5, 1.5708, [1, 1.35, 1]);
  put('barrel', 66.0, 75.1, 0.2, 1, { r: 0.42 }); put('barrel', 66.95, 75.05, 0.9, 1, { r: 0.42 }); put('barrel', 66.45, 74.25, 2.4, 0.96, { r: 0.42 });
  // The pump stage's near corners.
  put('barrel', 23.0, -28.75, 0.3, 1, { r: 0.42 }); put('barrel', 23.95, -28.7, 2.3, 1, { r: 0.42 }); put('bucket', 23.2, -29.6, 0.2);
  put('crate', 41.2, -28.9, 0.1, 1.3, { r: 0.6 }); put('sack', 41.3, -29.85, 1.4, 1.1); put('sack', 41.22, -29.9, 1.7, 1.05, { y: DECK + 0.17 });
  colliders.push({ x: 41.3, z: -29.9, r: 0.45 });
  // Coils of mooring rope by the bollards along the stage's west edge, and the bollards.
  const coil = (x, z, r0, n) => { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(w.own(new THREE.TorusGeometry(r0 - (i % 3) * 0.03, 0.022, 7, 26)), M.rope); m.rotation.x = Math.PI / 2; m.position.set(x + (i % 2) * 0.012, DECK + 0.022 + i * 0.036, z); m.castShadow = m.receiveShadow = w.t4; g.add(m); } };
  coil(59.0, 62.3, 0.27, 6); coil(59.2, 38.0, 0.24, 5);
  for (const z of [38.7, 61.5, 66.5]) { k.cyl(g, [0.13, 0.15, 0.62, 12], M.timberDark, [58.5, DECK + 0.31, z]); k.cyl(g, [0.16, 0.16, 0.05, 12], M.castIron, [58.5, DECK + 0.645, z], null, false); colliders.push({ x: 58.5, z, r: 0.2 }); }
  // A punt lying to the stage.
  const punt = new THREE.Group();
  punt.name = 'punt';
  Object.assign(punt.userData, { phys: 'ambient' });
  const L = 4.6, W = 1.05;
  for (const s of [-1, 1]) k.box(punt, [0.045, 0.36, L - 1.1], M.timber, [s * W / 2, 0.16, 0]);
  for (let i = 0; i < 6; i++) k.box(punt, [W / 6 - 0.008, 0.035, L - 1.1], M.timberDark, [-W / 2 + (i + 0.5) * W / 6, 0.02, 0]);
  for (const s of [-1, 1]) { k.box(punt, [W, 0.04, 0.78], M.timber, [0, 0.17, s * (L / 2 - 0.25)], [-s * 0.45, 0, 0]); k.box(punt, [W + 0.04, 0.05, 0.3], M.timber, [0, 0.35, s * (L / 2 - 0.02)]); }
  for (const z of [-0.9, 0.7]) k.box(punt, [W, 0.04, 0.26], M.timber, [0, 0.27, z]);
  k.strut(punt, [0.3, 0.32, -1.9], [0.12, 0.3, 2.2], 0.02, M.timber, 7);
  punt.position.set(56.7, WATER - 0.1, 63.6);
  punt.rotation.y = 0.07;
  g.add(punt);
  k.pipe(g, [[58.42, DECK + 0.5, 61.5], [57.6, DECK - 0.05, 61.45], [56.85, WATER + 0.28, 61.4]], 0.014, M.rope);
  g.userData.colliders = colliders;
  return g;
}

/** What the water has brought and left: trunks half sunk, stumps, stones, in the shallows a few paces off the walk. */
export function buildDrift(w) {
  const plan = w.plan, g = new THREE.Group(), r = rng(0xd21f7), at = [];
  g.name = 'drift';
  const free = (x, z, d) => !plan.structureAt(x, z) && !onWorks(x, z, d) && Math.abs(fortDistance(x, z)) > d + 2.2 && plan.volumes.every(v => x < v.rect.minX - d || x > v.rect.maxX + d || z < v.rect.minZ - d || z > v.rect.maxZ + d);
  for (let i = 0; i < 900 && at.length < 46; i++) {
    const v = plan.openVols[Math.floor(r() * plan.openVols.length)].rect, a = r() * 6.283, d = 2 + r() * 13;
    const x = (v.minX + v.maxX) / 2 + Math.cos(a) * (d + (v.maxX - v.minX) / 2), z = (v.minZ + v.maxZ) / 2 + Math.sin(a) * (d + (v.maxZ - v.minZ) / 2);
    const pick = r(), name = pick < 0.24 ? 'trunk' : pick < 0.45 ? 'stump' : pick < 0.6 ? 'log' : ['rocka', 'rockb', 'rockc'][Math.floor(r() * 3)];
    const room = name === 'trunk' ? 2.7 : name === 'log' ? 1.9 : 1.4;
    if (!free(x, z, room) || at.some(p => Math.hypot(p[0] - x, p[1] - z) < 5.5) || w.lamps.some(m => Math.hypot(m.position.x - x, m.position.z - z) < 1.5)) continue;
    at.push([x, z]);
    const s = 0.8 + r() * 0.5, y = name === 'trunk' ? WATER - 0.42 * s : name === 'log' ? WATER - 0.12 : name === 'stump' ? WATER - 0.14 * s : WATER - 0.3 * s;
    piece(w, g, name, x, y, z, r() * 6.283, s, { lie: (r() - 0.5) * 0.12, roll: (r() - 0.5) * 0.1 });
  }
  // All of one cloth: drawn together, square by square.
  const props = g.children.map(o => { o.updateMatrix(); return o.geometry.clone().applyMatrix4(o.matrix); });
  const merged = w.mergedGroup('drift', { props }, { props: w.M.props }, { phys: 'ambient', square: 90 });
  merged.traverse(o => { if (o.isMesh) o.userData.phys = 'ambient'; });
  return merged;
}

/** An arched wall: `span` between springings at (0, 0), from `y0` up to `y1`, `deep` thick (along x once turned); the hole a half circle on `leg` of pier. */
function archWall(wide, tall, open, spring, deep) {
  const s = new THREE.Shape();
  s.moveTo(-wide / 2, 0); s.lineTo(-wide / 2, tall); s.lineTo(wide / 2, tall); s.lineTo(wide / 2, 0); s.lineTo(open / 2, 0); s.lineTo(open / 2, spring);
  s.absarc(0, spring, open / 2, 0, Math.PI, false); s.lineTo(-open / 2, 0); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -deep / 2);
  return g;
}

/**
 * THE FAR COUNTRY, beyond the walk and in the haze: a ruined outwork tower (north), a drowned chapel with a green copper dome (east), the pump
 * line's trestles (south), a broken aqueduct (west). The woods and the dead trees are `growth.js`'s.
 */
export function buildFarCountry(w) {
  const plan = w.plan, r = rng(0xfa7), G = { stone: [], coping: [], cap: [], roof: [], timber: [], slit: [], iron: [], rubble: [] };
  const put = (key, g, o = {}) => G[key].push(finish(g, { out: 1, ...o }));
  const ground = (x, z) => Math.min(plan.land(x, z), WATER) - 0.4;
  // North: the ravelin's round tower, split from the top, one side still at its height.
  {
    const x = -14, z = -178, y0 = ground(x, z), R = 6.8, n = 26;
    for (let i = 0; i < n; i++) {
      const a0 = i / n * 6.2832, a = a0 + 0.12, top = 5.2 + 9.2 * Math.max(0, Math.cos(a0 - 2.2)) ** 1.6 + r() * 1.4, chord = 2 * R * Math.sin(Math.PI / n) + 0.12;
      const g = block(chord, top - y0, 1.5, 0, (top + y0) / 2, 0); g.translate(0, 0, R); g.rotateY(a); g.translate(x, 0, z); put('stone', g);
      for (let q = 0; q < 2; q++) { const c = block(0.7 + r() * 0.5, 0.4 + r() * 0.4, 0.9, (r() - 0.5) * 0.8, top + 0.15, 0); c.rotateY((r() - 0.5) * 0.4); c.translate(0, 0, R); c.rotateY(a); c.translate(x, 0, z); put('cap', c); }
      if (i % 5 === 1 && top > 8) { const s = block(0.3, 1.4, 0.2, 0, 6.4, R + 0.68); s.rotateY(a); s.translate(x, 0, z); put('slit', s); }
    }
    for (let i = 0; i < 16; i++) { const a = r() * 6.283, d = 9 + r() * 7, g = block(0.8 + r() * 1.6, 0.6 + r(), 0.8 + r() * 1.4, 0, 0, 0); g.rotateX((r() - 0.5) * 0.7); g.rotateY(r() * 3); g.translate(x + Math.cos(a) * d, WATER - 0.1, z + Math.sin(a) * d); put('stone', g); }
  }
  // East: the drowned chapel. A nave of five bays with pointed windows, its lead gone and its rafters showing at one end; a drum with an arcade
  // under a ribbed copper dome.
  {
    const x = 196, z = 18, y0 = ground(x, z), eave = 7;
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
      const bay = archWall(5.2, eave - y0, 1.7, 4.6 - y0, 1.1); bay.translate(x - 0.4 + i * 5.2, y0, z + s * 6); put('stone', bay);
      put('stone', span(x - 0.4 + i * 5.2 - 1.7, x - 0.4 + i * 5.2 + 1.7, y0, 1.7, z + s * 6 - 0.5, z + s * 6 + 0.5));
      put('coping', span(x + 2.2 + i * 5.2 - 0.5, x + 2.2 + i * 5.2 + 0.5, y0, eave - 1.2, z + s * 6.9 - 0.7, z + s * 6.9 + 0.7));
    }
    const gable = new THREE.Shape([[-6.5, y0], [6.5, y0], [6.5, eave], [0, eave + 6.2], [-6.5, eave]].map(p => new THREE.Vector2(...p)));
    const end = new THREE.ExtrudeGeometry(gable, { depth: 1.1, bevelEnabled: false }); end.rotateY(Math.PI / 2); end.translate(x + 22.4, 0, z); put('stone', end);
    for (const s of [-1, 1]) {
      const pitch = Math.atan2(5.8, 6.6), len = Math.hypot(5.8, 6.6), g = block(17, 0.16, len, 0, 0, 0); g.rotateX(s * pitch); g.translate(x + 5.6, eave + 2.95, z + s * 3.3); put('roof', g);
      for (let i = 0; i < 7; i++) { const q = block(0.18, 0.24, len, 0, 0, 0); q.rotateX(s * pitch); q.translate(x + 14.7 + i * 1.15, eave + 2.85, z + s * 3.3); put('timber', grainAlong(q, new THREE.Vector3(0, -s * Math.sin(pitch), Math.cos(pitch)), i), { keepUV: true }); }
    }
    const cx = x - 6, drum = 7.4, n = 16;
    put('stone', at3(turnedGeometry(6.7, 6.9, 3.2 - y0, 32), cx, (3.2 + y0) / 2, z));
    for (let i = 0; i < n; i++) { const g = archWall(2.72, drum - 3.2, 1.3, 2.3, 0.9); g.translate(0, 3.2, 6.1); g.rotateY((i + 0.5) / n * 6.2832); g.translate(cx, 0, z); put('stone', g); }
    put('slit', at3(turnedGeometry(5.5, 5.5, 4, 24), cx, 5.2, z));
    put('coping', at3(turnedGeometry(7.0, 6.75, 0.5, 32), cx, drum + 0.25, z));
    const dome = new THREE.SphereGeometry(6.5, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), duv = dome.attributes.uv;
    for (let i = 0; i < duv.count; i++) duv.setXY(i, duv.getX(i) * 20, duv.getY(i) * -10);
    put('roof', at3(dome, cx, drum + 0.5, z), { keepUV: true });
    for (let i = 0; i < 20; i++) { const rib = new THREE.TorusGeometry(6.53, 0.07, 4, 12, Math.PI / 2); rib.rotateY(i / 20 * 6.2832); put('roof', at3(rib, cx, drum + 0.5, z)); }
    put('roof', at3(turnedGeometry(0.9, 1.1, 1.5, 12), cx, drum + 7.5, z)); put('roof', at3(new THREE.ConeGeometry(1.3, 1.6, 12), cx, drum + 9.0, z)); put('iron', span(cx - 0.05, cx + 0.05, drum + 9.6, drum + 12, z - 0.05, z + 0.05)); put('iron', span(cx - 0.6, cx + 0.6, drum + 11.1, drum + 11.22, z - 0.05, z + 0.05));
  }
  // South: the pump line on trestles, running off into the haze.
  {
    const strut = (key, a, b, t, o) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = turnedGeometry(t, t, d.length(), 7, { open: true }); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(...A.add(B).multiplyScalar(0.5)); put(key, key === 'timber' ? grainAlong(g, d, r() * 4) : g, { keepUV: key === 'timber', ...o }); };
    for (let z = 112; z < 260; z += 12) {
      const x = 46 + (z - 112) * 0.35, y0 = ground(x, z);
      for (const s of [-1, 1]) strut('timber', [x + s * 1.3, y0, z], [x + s * 0.3, 3.2, z], 0.13);
      strut('timber', [x - 1.0, 0.9, z], [x + 1.0, 0.9, z], 0.07); strut('timber', [x - 1.1, 0.2, z], [x + 0.6, 2.2, z], 0.06);
      put('timber', grainAlong(span(x - 0.8, x + 0.8, 3.15, 3.35, z - 0.15, z + 0.15), new THREE.Vector3(1, 0, 0), r()), { keepUV: true });
    }
    strut('iron', [46, 3.68, 112], [46 + 148 * 0.35, 3.68, 260], 0.32);
  }
  // West: the broken aqueduct, round arches on tall piers; two spans down and one hanging by a stub.
  for (let i = 0; i < 14; i++) {
    const z = -110 + i * 17, x = -168 - i * 1.5, y0 = ground(x, z), down = i === 5 || i === 6 || i === 10, lean = Math.atan2(1.5, 17);
    if (down) {
      put('stone', span(x - 1.5, x + 1.5, y0, 0.6 + r() * 2.4, z - 1.7, z + 1.7));
      for (let q = 0; q < 7; q++) { const g = block(1 + r() * 1.6, 0.7 + r(), 1 + r() * 1.4, 0, 0, 0); g.rotateZ((r() - 0.5) * 0.8); g.rotateY(r() * 3); g.translate(x + (r() - 0.5) * 6, WATER - 0.1, z + (r() - 0.5) * 12); put('stone', g); }
      continue;
    }
    put('stone', span(x - 1.5, x + 1.5, y0, 9, z - 1.7, z + 1.7));
    put('coping', span(x - 1.7, x + 1.7, 4.0, 4.4, z - 1.9, z + 1.9)); put('coping', span(x - 1.75, x + 1.75, y0, 0.5, z - 2, z + 2));
    if (i < 13 && i !== 4 && i !== 9) {
      // Two arches to a span, on a slimmer pier between them.
      for (const s of [-1, 1]) { const g = archWall(8.5, 7.2, 6.3, 1.6, 2.6); g.rotateY(Math.PI / 2 - lean); g.translate(x - 0.75 + s * 0.375, 5.4, z + 8.5 + s * -4.25); put('stone', g); }
      put('stone', span(x - 2.05, x + 0.55, y0, 5.42, z + 7.4, z + 9.6)); put('coping', span(x - 2.2, x + 0.7, 4.9, 5.25, z + 7.2, z + 9.8));
      const c = block(2.9, 0.35, 17.2, 0, 0, 0); c.rotateY(-lean); c.translate(x - 0.75, 12.75, z + 8.5); put('cap', c);
    } else if (i !== 13) for (let q = 0; q < 4; q++) put('cap', at3(block(2.6, 1.2, 1.3 - q * 0.2, 0, 0, 0), x, 9.5 + q * 0.95, z + 1.2 + q * 0.75));
  }
  const M = w.M, g = w.mergedGroup('far-country', G, { stone: M.stoneG, coping: M.copingG, cap: M.capG, roof: M.roof, timber: M.timberG, slit: M.slit, iron: M.rusted, rubble: M.props }, { phys: 'ambient', noShadow: Object.keys(G), square: 260 });
  g.traverse(o => { if (o.isMesh) o.userData.phys = 'ambient'; });
  return g;
}
const at3 = (g, x, y, z) => { g.translate(x, y, z); return g; };

/** The plant, in the order the world builds it. */
export const PLANT_BUILDERS = [buildBoardwalkLamps, buildPassageLamps, buildGateSluices, buildPumpDischarge, buildClutter, buildDrift, buildFarCountry];
