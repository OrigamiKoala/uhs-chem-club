/**
 * thornmere/outlines.js — Each region as it is seen from outside: what shows over the tar from the swamp, from the ring and from a shut
 * gate. A finished region wears its outline until the player nears it and it is built for real; an unfinished one has only this.
 *
 * They are the same trees, pitch and timber as everywhere else in Thornmere, placed so that each place can be told from its shape alone:
 *   channels  timber sluice frame over banked pitch, roofs          grove  whole trees, close together, their crowns joining
 *   pools     trunks leaning in pairs over flat tar                 rings  broken walls of root, one inside another
 *   snags     burned trunks on the highest ground, wires between     mire   fallen trunks heaped, shelved with fungus and hung with moss
 *   swamp     the middle's own rooms, for when the player is out in a region
 * Everything is told apart from the inside of the gate (some 20 m off at the nearest) to the far side of the map.
 */

import * as THREE from 'three';
import { REGIONS, REGION_HOSTS, landHeight } from './map-plan.js';
import { ARENA, HOST_PLAN, ROOM, TAR_LEVEL, HALLS, yardOf, yardToWorld } from './site-plan.js';
import { chamferBoxGeometry, turnedGeometry } from '../kettle/kit.js';
import { TOWERS } from './works/lake.js';
import { mergeStatic } from '../materials/pbr-kit.js';
import { shapes, buildCarapaceGate } from './plant.js';
import { rootGeometry } from './trunk.js';
import { ropeGeometry } from './regions/parts.js';
import { LIVING } from './trees.js';
import { SNAGS } from './burnt.js';
import { TREES as SNAG_TREES, WIRES } from './regions/snags-plan.js';
import { rng, part } from '../ember/kit.js';
import { STATIONS, ELDER } from './regions/grove-plan.js';

const { cyl, box, tree, limb } = shapes;
const no = false;

/** The seven rooms that came later (`regions/later-rooms.js`), by their shapes from far off; `m` wears their walls, `top` their roofs. False for any other room. */
function laterOutline(ctx, g, structure, x, y, z, yaw, m, top = m) {
  // Plain drums, without a stock cylinder's rounded ends: nobody sees them from here.
  const drum = (a, b, tall, mat, px, py, pz, n) => { const o = part(ctx, new THREE.CylinderGeometry(a, b, tall, n), mat, px, py, pz); g.add(o); return o; };
  const turned = (o, by = 0) => { o.rotation.y = yaw + by; return o; };
  if (structure === 'tally-house') { turned(drum(10.2, 10.2, 1.5, m, x, y + 0.6, z, 4), Math.PI / 4); turned(drum(0.4, 12.2, 5, top, x, y + 6.6, z, 4), Math.PI / 4); }
  else if (structure === 'leaning-roof') { drum(8.9, 8.9, 2, m, x, y + 0.9, z, 10); drum(1.6, 9.8, 3.6, top, x, y + 5.8, z, 10); }
  else if (structure === 'pane-house') { turned(box(ctx, g, 15.4, 5, 14.4, m, x, y + 2.4, z, no)); const o = box(ctx, g, 16, 2.4, 16, top, x, y + 5.4, z, no); o.rotation.order = 'YXZ'; o.rotation.set(-0.28, yaw, 0); }
  else if (structure === 'saw-shed') { turned(box(ctx, g, 15.2, 5, 16.2, m, x, y + 2.4, z, no)); for (const s of [-1, 1]) { const o = box(ctx, g, 8.9, 0.3, 17.4, top, x + Math.cos(yaw) * s * 3.9, y + 6.8, z - Math.sin(yaw) * s * 3.9, no); o.rotation.order = 'YXZ'; o.rotation.set(0, yaw, -s * 0.385); } }
  else if (structure === 'settling-tower') { drum(8.1, 8.4, 3, m, x, y + 1.4, z, 12); drum(8.8, 8.8, 4.2, m, x, y + 8, z, 11); drum(0.4, 9.3, 2.4, top, x, y + 11.2, z, 11); }
  else if (structure === 'iron-vault') { const o = drum(7.8, 7.8, 15.9, m, x, y + 0.7, z, 11); o.rotation.set(Math.PI / 2, 0, -yaw); }
  else if (structure === 'pleated-house') { drum(8.9, 8.9, 4.2, m, x, y + 2, z, 9); drum(1.5, 9.6, 3.6, top, x, y + 6, z, 9); drum(0.2, 2.1, 1.1, top, x, y + 9, z, 9); }
  else return false;
  return true;
}

const BODIES = {
  channels(ctx, g, r, at) {
    const { M } = ctx;
    for (const h of Object.values(REGION_HOSTS)) {
      if (h.region !== at.id) continue;
      const y = landHeight(h.centre[0], h.centre[1]), x = h.centre[0] - at.x, z = h.centre[1] - at.z;
      cyl(ctx, g, 7.4, 7.6, 5.4, M.timberDark, x, y + 2.5, z, 12, no); cyl(ctx, g, 1.2, 8.0, 1.6, M.timberDark, x, y + 5.9, z, 12, no);
    }
    const s = [-20.5, 29], d = [0.75, -0.66];
    for (const q of [-1, 1]) g.add(limb(ctx, [s[0] - d[1] * q * 4.6, 4.2, s[1] + d[0] * q * 4.6], [s[0] - d[1] * q * 3.7, 15, s[1] + d[0] * q * 3.7], 0.5, 0.4, M.barkDarkV, { seed: 5, cols: 10, rows: 6 }));
    g.add(limb(ctx, [s[0] - d[1] * 5, 15.5, s[1] + d[0] * 5], [s[0] + d[1] * 5, 15.5, s[1] - d[0] * 5], 0.42, 0.42, M.barkDarkV, { seed: 6, cols: 10, rows: 6 }));
    void r;
  },
  grove(ctx, g) {
    const { M } = ctx;
    // The trees themselves stand always (`regions/grove-plan.js`); this is the rooms between them, and the floor high on the Elder.
    const at = Object.fromEntries(STATIONS.map(s => [s.structure, s])), low = (id, y) => [at[id].at[0], at[id].top + y, at[id].at[1]];
    cyl(ctx, g, 8.6, 8.6, 6.5, M.barkDark, ...low('great-vat', 3.2), 20, no);
    cyl(ctx, g, 0.5, 8.0, 2.8, M.barkDark, ...low('four-trunks', 6.4), 16, no); cyl(ctx, g, 7.5, 7.5, 2.7, M.barkDark, ...low('four-trunks', 1.3), 12, no);
    for (const s of [-1, 1]) { const p = at['press-house'], yaw = Math.atan2(p.face[0], p.face[1]), m = box(ctx, g, 8.6, 0.3, 14.2, M.barkDark, p.at[0] + Math.cos(yaw) * s * 3.4, p.top + 7.1, p.at[1] - Math.sin(yaw) * s * 3.4, no); m.rotation.order = 'YXZ'; m.rotation.set(0, yaw, -s * 0.55); if (s > 0) box(ctx, g, 13.3, 5, 13.2, M.barkDark, p.at[0], p.top + 2.4, p.at[1], no).rotation.y = yaw; }
    cyl(ctx, g, 1.2, 9.2, 6.4, M.barkDark, ...low('turf-house', 3.0), 16, no);
    cyl(ctx, g, 1.5, 8.4, 4.4, M.barkDark, ...low('canvas-house', 5.3), 14, no);
    cyl(ctx, g, 4.6, 7.0, 6.4, M.barkDark, ...low('bark-house', 3.1), 14, no);
    for (const id of ['tally-house', 'leaning-roof']) { const p = at[id]; laterOutline(ctx, g, id, p.at[0], p.top, p.at[1], Math.atan2(p.face[0], p.face[1]), M.barkDark); }
    cyl(ctx, g, 5.0, 5.0, 0.2, M.barkDark, ELDER.u, 8.6, ELDER.v, 16, no);
  },
  pools(ctx, g, r, at) {
    // Its leaning pairs stand always (`TREES` of its plan); from outside, the roofs by their shapes.
    const { M } = ctx;
    for (const h of Object.values(REGION_HOSTS)) {
      if (h.region !== 's4-stereo') continue;
      const [cx, cz] = h.centre, y = Math.max(h.top, landHeight(cx, cz)), x = cx - at.x, z = cz - at.z, yaw = Math.atan2(h.face[0], h.face[1]);
      const turned = o => { o.rotation.y = yaw; return o; };
      if (laterOutline(ctx, g, h.structure, x, y, z, yaw, M.timberDark, M.barkDark)) continue;
      if (h.structure === 'split-trunk') for (const q of [-1, 1]) cyl(ctx, g, 2.6, 4.2, 11.4, M.barkDark, x + h.face[1] * 5.2 * q, y + 5.4, z - h.face[0] * 5.2 * q, 10, no);
      else if (h.structure === 'cruck-store') turned(cyl(ctx, g, 0.6, 11, 9.8, M.timberDark, x, y + 4.8, z, 4, no)).rotation.y += Math.PI / 4;
      else if (h.structure === 'swing-house') { cyl(ctx, g, 6.8, 9.2, 8.6, M.timberDark, x, y + 4.2, z, 8, no); cyl(ctx, g, 0.4, 7.4, 3.2, M.barkDark, x, y + 10.3, z, 14, no); }
      else if (h.structure === 'hull-house') { turned(box(ctx, g, 16, 3.4, 16, M.timberDark, x, y + 1.6, z, no)); turned(box(ctx, g, 13, 4.2, 17, M.timberDark, x, y + 5.4, z, no)); }
      else if (h.structure === 'bottle-kiln') { cyl(ctx, g, 8.7, 9.4, 5.4, M.barkDark, x, y + 2.6, z, 16, no); cyl(ctx, g, 3.4, 8.7, 8, M.barkDark, x, y + 9.3, z, 16, no); cyl(ctx, g, 2.7, 3.4, 5, M.barkDark, x, y + 15.7, z, 16, no); }
      else { cyl(ctx, g, 9, 9, 5.4, M.timberDark, x, y + 2.7, z, 12, no); cyl(ctx, g, 1.2, 10.6, 4.6, M.barkDark, x, y + 7.6, z, 12, no); }
    }
    void r;
  },
  rings(ctx, g, r, at) {
    // The walls where they stand, and the cage the tree is held up on (the tree itself is of the forest); the roofs behind them by their shapes.
    const { M } = ctx, root = (pts, r0, r1, seed) => { const o = rootGeometry(pts, r0, r1, { seed, seg: 3, steps: 3 }); o.deleteAttribute('color'); g.add(part(ctx, o, M.barkDark)); };
    for (const p of at.plan.WALLS) for (let n = Math.round((p.a1 - p.a0) * p.R / (p.ring === 1 ? 5.5 : 8)), i = 0; i < n; i++) {
      const a = p.a0 + (p.a1 - p.a0) * (i + 0.5) / n, x = Math.cos(a), z = Math.sin(a), k = at.plan.wallTop(p, a) + 1.2, d = p.R + (i % 2 ? 1.4 : -1);
      root([[x * p.R, k, z * p.R], [x * (p.R + d) / 2, k * 0.5, z * (p.R + d) / 2], [x * (d + (i % 2 ? 1 : -0.6)), TAR_LEVEL - 0.6, z * (d + (i % 2 ? 1 : -0.6))]], 0.75, 1.5, i * 7 + p.seed);
    }
    for (let i = 0; i < 13; i++) { const a = 1.57 + 0.3 + i / 12 * 5.68, x = Math.cos(a), z = Math.sin(a), y = at.plan.STATIONS.find(s => s.structure === 'heart').top; root([[x * 1.6, y + 18, z * 1.6], [x * 5.2, y + 13.4, z * 5.2], [x * 9.4, y + 4.6, z * 9.4], [x * 12.4, y - 1, z * 12.4]], 0.9, 1.1, i + 40); }
    for (const s of at.plan.STATIONS) {
      const [x, z] = s.at, y = s.top, yaw = Math.atan2(s.face[0], s.face[1]);
      if (laterOutline(ctx, g, s.structure, x, y, z, yaw, M.barkDark)) continue;
      if (s.structure === 'bent-house') { cyl(ctx, g, 7.6, 9.4, 5, M.barkDark, x, y + 2.2, z, 10, no); cyl(ctx, g, 1.5, 7.6, 3.6, M.barkDark, x, y + 6.5, z, 10, no); }
      else if (s.structure === 'crib-house') for (const [r0, r1, h, c] of [[10, 10, 5.6, 2.6], [1.8, 10, 7.4, 9.1]]) cyl(ctx, g, r0, r1, h, M.barkDark, x, y + c, z, 6, no).rotation.y = yaw + Math.PI / 6;
      else if (s.structure === 'root-hall') { cyl(ctx, g, 9.2, 10, 6, M.barkDark, x, y + 2.8, z, 10, no); cyl(ctx, g, 1.8, 8.8, 5, M.barkDark, x, y + 8.2, z, 10, no); }
      else if (s.structure === 'wheel-house') { cyl(ctx, g, 9, 9, 5, M.barkDark, x, y + 2.4, z, 10, no); cyl(ctx, g, 0.5, 11.3, 7.6, M.barkDark, x, y + 8.6, z, 12, no); }
      else if (s.structure === 'great-cask') { const m = cyl(ctx, g, 8.7, 8.7, 18, M.barkDark, x, y + 3.3, z, 12, no); m.rotation.set(Math.PI / 2, 0, -yaw); }
    }
    void r;
  },
  snags(ctx, g, r, at) {
    // Its hill is real ground and its burned trunks stand always (`TREES` of its plan); from outside, the roofs by their shapes and the wires.
    const { M } = ctx, B = M.barkDark, rooms = {};
    for (const h of Object.values(REGION_HOSTS)) {
      if (h.region !== 's6-spectra') continue;
      const [cx, cz] = h.centre, y = Math.max(h.top, landHeight(cx, cz)), x = cx - at.x, z = cz - at.z;
      rooms[h.id] = [x, y, z];
      if (laterOutline(ctx, g, h.structure, x, y, z, Math.atan2(h.face[0], h.face[1]), B)) continue;
      if (h.structure === 'blasted-bole') cyl(ctx, g, 8.6, 9.8, 6.8, B, x, y + 3.2, z, 14, no);
      else if (h.structure === 'dug-house') { cyl(ctx, g, 8.8, 12.4, 3.4, B, x, y + 1.6, z, 14, no); cyl(ctx, g, 1.8, 10, 2.6, B, x, y + 4.7, z, 14, no); }
      else if (h.structure === 'pole-lodge') { cyl(ctx, g, 0.5, 9.4, 12, B, x, y + 5.9, z, 14, no); cyl(ctx, g, 1.3, 0.3, 1.6, B, x, y + 12.6, z, 10, no); }
      else if (h.structure === 'horn-house') { cyl(ctx, g, 9, 9, 5.6, B, x, y + 2.7, z, 16, no); cyl(ctx, g, 5.4, 8.9, 2.4, B, x, y + 6.7, z, 16, no); cyl(ctx, g, 0.6, 5.4, 1.4, B, x, y + 8.6, z, 16, no); }
      else if (h.structure === 'harp-house') { cyl(ctx, g, 8.6, 9, 7.2, B, x, y + 3.5, z, 16, no); cyl(ctx, g, 0.3, 10.3, 3.9, B, x, y + 9, z, 16, no); }
      else { cyl(ctx, g, 9, 9, 5, B, x, y + 2.4, z, 8, no); cyl(ctx, g, 2.4, 10.2, 3.2, B, x, y + 6.5, z, 8, no); box(ctx, g, 5, 5, 3.4, B, x, y + 10.4, z, no); }
    }
    // The wires, thicker than they are, for the distance.
    const trunk = Object.fromEntries(SNAG_TREES.filter(t => t.name).map(t => [t.name, t]));
    const end = (n, t) => { const p = trunk[n], h = SNAGS[p.kind].h * p.s * t; return [p.u + p.tilt[0] * h, Math.max(landHeight(at.x + p.u, at.z + p.v), TAR_LEVEL) - 0.7 + h, p.v + p.tilt[1] * h]; };
    for (const [from, t, to, t2] of WIRES) {
      if (rooms[to]) continue;
      g.add(part(ctx, ropeGeometry(end(from, t), end(to, t2), 0.05, 1.2, { steps: 4, seg: 3 }), B));
    }
    void r;
  },
  mire(ctx, g, r, at) {
    // The trunks where they lie, with a few of their shelves (the trees along the greatest are of the forest); the roofs behind by their shapes.
    const { M } = ctx, { GIANTS, along, STATIONS } = at.plan, B = M.barkDark, hanks = [];
    // Plain drums: a stock cylinder's rounded ends cost four times as much, and nobody sees them from here.
    const drum = (top, foot, tall, mat, x, y, z, n) => { const o = part(ctx, new THREE.CylinderGeometry(top, foot, tall, n), mat, x, y, z); g.add(o); return o; };
    for (const G of GIANTS) {
      const [a, b] = [along(G, 0), along(G, 1)], m = limb(ctx, [a[0], a[2], a[1]], [b[0], b[2], b[1]], a[3], b[3], M.barkV, { seed: G.seed, cols: 6, rows: 2 }); g.add(m);
      for (let i = 0; i < (G.plate ? 3 : 0); i++) { const [x, z, y, R] = along(G, 0.2 + i * 0.28), s = i % 2 ? 1 : -1, nx = -(b[1] - a[1]) / G.L * s, nz = (b[0] - a[0]) / G.L * s, f = part(ctx, new THREE.CylinderGeometry(R * 0.6, R * 0.25, 0.3, 5, 1, false, 0, Math.PI), M.fungus, x + nx * R * 0.9, y + 0.3, z + nz * R * 0.9); f.rotation.y = Math.atan2(nx, nz) - Math.PI / 2; g.add(f); }
      if (G.a[2] > 5) for (let i = 0; i < 5; i++) { const t = 0.1 + i * 0.17, [x, z, y, R] = along(G, t), s = i % 2 ? 1 : -1; hanks.push({ x: x + s * R * 0.8, y: y - R * 0.4, z, L: 1.6 + r() * 1.6, w: 1 + r() * 0.6, turn: r() * 3 }); }
      if (G.plate) { const p = drum(G.plate, G.plate * 0.86, 1.6, B, a[0], a[2], a[1], 10); p.rotation.set(Math.PI / 2, 0, -Math.atan2(a[0] - b[0], a[1] - b[1])); }
    }
    for (const s of STATIONS) {
      const [x, z] = s.at, y = s.top, yaw = Math.atan2(s.face[0], s.face[1]), back = d => [x - s.face[0] * d, z - s.face[1] * d];
      if (laterOutline(ctx, g, s.structure, x, y, z, yaw, B)) continue;
      if (s.structure === 'moss-dome') { drum(8.4, 9.8, 5, B, x, y + 2.2, z, 9); drum(1.8, 8.4, 5, B, x, y + 7.1, z, 9); }
      else if (s.structure === 'root-lean') { const [u, v] = back(9), p = drum(9.4, 8, 1.6, B, u, y + 5.9, v, 9); p.rotation.set(Math.PI / 2, 0, -yaw); box(ctx, g, 17, 6, 15, B, x, y + 2.8, z, no).rotation.y = yaw; }
      else if (s.structure === 'shelf-house') { const [u, v] = back(12.4); drum(9, 9.2, 5, B, x, y + 2.4, z, 10); drum(10, 9, 1.4, M.fungus, x, y + 5.9, z, 10); drum(1.4, 3, 22, M.barkDark, u, y + 10.6, v, 10); }
      else if (s.structure === 'log-hall') { box(ctx, g, 23, 4.4, 22, B, x, y + 2, z, no).rotation.y = yaw; const p = drum(0.3, 14, 4.6, B, x, y + 6.6, z, 4); p.rotation.y = yaw + Math.PI / 4; }
      else if (s.structure === 'spawn-house') { drum(9.6, 9.8, 5.2, M.glassDark, x, y + 2.5, z, 8); drum(2.2, 9.6, 3.6, M.glassDark, x, y + 6.9, z, 8); }
      else { drum(0.7, 10.3, 14.6, B, x, y + 7, z, 9); drum(1.7, 0.3, 2.4, B, x, y + 15.3, z, 8); }
    }
    g.add(ctx.forest.hanks(hanks));
  }
};

/** One region's outline, in its own frame, merged by the caller. */
export function buildOutline(ctx, region) {
  const g = new THREE.Group();
  g.name = `outline-${region.key}`;
  BODIES[region.key](ctx, g, rng(0x300 + REGIONS.indexOf(region) * 17), region);
  g.position.set(region.x, 0, region.z);
  g.userData.phys = 'ambient';
  return g;
}

/** The swamp's six rooms and the fortress's gate as they are seen from far off, each on its own: [{ o, x, z, to }], gone beyond `to` metres. */
export function buildSwampOutlines(ctx) {
  const { M } = ctx, R = ROOM.r;
  const [gx, gz] = [ARENA.boss[0], ARENA.boss[2] - 9], gate = buildCarapaceGate(ctx, { plain: true });
  gate.name = 'outline-gate'; gate.userData.phys = 'ambient'; gate.userData.colliders = []; gate.position.set(gx, landHeight(gx, gz), gz);
  const rooms = Object.values(HOST_PLAN).map(h => {
    const g = new THREE.Group(); g.name = `outline-${h.structure}`; g.userData.phys = 'ambient';
    const [x, z] = h.centre, y = landHeight(x, z), [fx, fz] = h.face;
    if (h.structure === 'mirror-vault') tree(ctx, g, 3.2, 4.4, 24, M.barkV, x, y + 13, z, { seed: 3, flare: 1.1, cols: 18, rows: 8 }, no);
    else if (h.structure === 'fallen-trunk') g.add(limb(ctx, [x - fx * 8, y + 1.5, z - fz * 8], [x + fx * 8, y + 1.5, z + fz * 8], R - 0.6, R - 0.6, M.barkDarkV, { seed: 4, cols: 20, rows: 5 }));
    else {
      const top = { 'tapped-stump': 8, 'tar-still': 5.4, 'wood-acid-pit': 5.9, 'plate-works': 6.4 }[h.structure];
      if (h.structure === 'tapped-stump') tree(ctx, g, R + 0.2, R + 0.9, top + 0.4, M.barkV, x, y + top / 2 - 0.2, z, { seed: 9, flare: 0.2, broken: 1.2, cols: 28, rows: 7 }, no);
      else cyl(ctx, g, R + 0.3, R + 0.7, top, h.structure === 'plate-works' ? M.armourDark : M.barkDark, x, y + top / 2 - 0.2, z, 20, no);
    }
    // The way in shows dark: pitch, or, on a body that bakes its own shade, a shade of that, which adds nothing to draw.
    const own = { 'mirror-vault': M.barkV, 'tapped-stump': M.barkV, 'fallen-trunk': M.barkDarkV }[h.structure], door = box(ctx, g, 3.6, 3.4, 0.3, own || M.pitch, x + fx * (R + 0.72), y + 1.7, z + fz * (R + 0.72), no);
    door.rotation.y = Math.atan2(fx, fz);
    if (own) { const n = door.geometry.attributes.position.count; door.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(0.12), 3)); }
    return { o: g, x, z };
  });
  return [...rooms, { o: gate, x: gx, z: gz, to: 200 }];
}

/** The tar works round those rooms, seen from another region: its halls, chimneys, towers and tanks, one dark shape. */
export function buildWorksOutline(ctx) {
  const { M } = ctx, g = new THREE.Group(); g.name = 'outline-works'; g.userData.phys = 'ambient';
  const block = (x, z, y, w, h, d, yaw = 0) => { const m = part(ctx, chamferBoxGeometry(w, h, d, 0), M.barkDark, x, y + h / 2, z); m.rotation.y = yaw; g.add(m); };
  const stack = (x, z, y, r, h, k = 0.7, seg = 9) => g.add(part(ctx, turnedGeometry(r * k, r, h, seg), M.barkDark, x, y + h / 2, z));
  for (const [id, h, rise] of [['engine', 5.6, 2.8], ['store', 4.6, 2.5]]) {
    const q = yardOf(id), [x0, x1, z0, z1] = HALLS[id], [x, z] = yardToWorld(q, (x0 + x1) / 2, (z0 + z1) / 2);
    block(x, z, q.top, x1 - x0, h, z1 - z0, q.yaw);
    stack(x, z, q.top + h, (x1 - x0) / 2 + 0.7, rise, 0.05, 4);
  }
  const e = yardOf('engine'), k = yardOf('kilns');
  stack(...yardToWorld(e, -4.25, -11.4), TAR_LEVEL, 1.4, e.top - TAR_LEVEL + 24, 0.62); stack(...yardToWorld(k, 0, -10), TAR_LEVEL, 0.95, k.top - TAR_LEVEL + 14.2, 0.76, 6);
  for (const s of [-1, 1]) stack(...yardToWorld(k, s * 4.3, -4.2), k.top, 2.6, 3.9, 0.4);
  for (const [x, z, r, h] of [[-4.6, -1.6, 1.6, 26], [0.2, -2.2, 1.25, 20.5], [4.1, -1.8, 1, 15.5], [11.4, 3.2, 0.24, 29]]) stack(TOWERS[0] + x, TOWERS[1] + z, TAR_LEVEL + 1.2, r, h, 1);
  block(TOWERS[0], TOWERS[1], TAR_LEVEL + 1, 16, 0.6, 11.6);
  stack(28.5, 44.2, TAR_LEVEL, 3.6, 6, 0.9); stack(-24, -44.4, TAR_LEVEL, 2.6, 6, 0.9);
  for (const id of ['plates', 'quay']) { const q = yardOf(id); block(q.x, q.z, q.top + 5.4, 14, 1.1, 1, q.yaw); for (const s of [-1, 1]) block(...yardToWorld(q, s * 6.8, 0), q.top, 0.4, 5.6, 2, q.yaw); }
  mergeStatic(g); g.userData.noMerge = true;
  return g;
}
