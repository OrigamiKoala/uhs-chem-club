/**
 * thornmere/outlines.js — Each region as it is seen from outside: what shows over the tar from the swamp, from the ring and from a shut
 * gate. A finished region wears its outline until the player nears it and it is built for real; an unfinished one has only this.
 *
 * They are the same trees, pitch and timber as everywhere else in Thornmere, placed so that each place can be told from its shape alone:
 *   channels  timber sluice frame over banked pitch, roofs          grove  whole trees, close together, their crowns joining
 *   pools     trunks leaning in pairs over flat tar                 rings  broken walls of root, one inside another
 *   snags     bare trunks on the highest ground, wires between      mire   fallen trunks heaped, shelved with fungus and hung with moss
 *   swamp     the middle's own rooms, for when the player is out in a region
 * Everything is told apart from the inside of the gate (some 20 m off at the nearest) to the far side of the map.
 */

import * as THREE from 'three';
import { REGIONS, REGION_HOSTS, landHeight } from './map-plan.js';
import { HOST_PLAN, ROOM, TAR_LEVEL, HALLS, yardOf, yardToWorld } from './site-plan.js';
import { chamferBoxGeometry, turnedGeometry } from '../kettle/kit.js';
import { TOWERS } from './works/lake.js';
import { mergeStatic } from '../materials/pbr-kit.js';
import { shapes } from './plant.js';
import { rootGeometry } from './trunk.js';
import { LIVING, DEAD } from './trees.js';
import { rng, part } from '../ember/kit.js';

const { cyl, box, tree, limb, between } = shapes;
const no = false;

const BODIES = {
  channels(ctx, g, r, at) {
    const { M } = ctx;
    for (const h of Object.values(REGION_HOSTS)) {
      if (h.region !== 's2-nucleophiles') continue;
      const y = landHeight(h.centre[0], h.centre[1]), x = h.centre[0] - at.x, z = h.centre[1] - at.z;
      cyl(ctx, g, 7.4, 7.6, 5.4, M.timberDark, x, y + 2.5, z, 12, no); cyl(ctx, g, 1.2, 8.0, 1.6, M.timber, x, y + 5.9, z, 12, no);
    }
    const s = [-20.5, 29], d = [0.75, -0.66];
    for (const q of [-1, 1]) g.add(limb(ctx, [s[0] - d[1] * q * 4.6, 4.2, s[1] + d[0] * q * 4.6], [s[0] - d[1] * q * 3.7, 15, s[1] + d[0] * q * 3.7], 0.5, 0.4, M.barkV, { seed: 5, cols: 10, rows: 6 }));
    g.add(limb(ctx, [s[0] - d[1] * 5, 15.5, s[1] + d[0] * 5], [s[0] + d[1] * 5, 15.5, s[1] - d[0] * 5], 0.42, 0.42, M.barkDarkV, { seed: 6, cols: 10, rows: 6 }));
    void r;
  },
  grove(ctx, g, r) {
    const { M } = ctx;
    const trees = [];
    for (let i = 0; i < 26; i++) { const a = i * 2.399, d = 6 + 8 * Math.sqrt(i); trees.push({ kind: LIVING[i % 3], x: Math.cos(a) * d, y: TAR_LEVEL - 2, z: Math.sin(a) * d, s: 0.85 + r() * 0.4, tall: 0.9 + r() * 0.25, turn: r() * 6.28 }); }
    g.add(ctx.forest.stand(trees, 'grove-trees'));
    for (let i = 0; i < 14; i++) { const a = i * 2.399, d = 9 + 9 * Math.sqrt(i); if (i % 3 === 0) cyl(ctx, g, 2.4, 2.5, 0.5, M.rusted, Math.cos(a) * d, 2.4, Math.sin(a) * d, 18, no); }
  },
  pools(ctx, g, r, at) {
    // Its leaning pairs stand always (`TREES` of its plan); from outside, the roofs by their shapes.
    const { M } = ctx;
    for (const h of Object.values(REGION_HOSTS)) {
      if (h.region !== 's4-stereo') continue;
      const [cx, cz] = h.centre, y = Math.max(h.top, landHeight(cx, cz)), x = cx - at.x, z = cz - at.z, yaw = Math.atan2(h.face[0], h.face[1]);
      const turned = o => { o.rotation.y = yaw; return o; };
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
    for (let i = 0; i < 13; i++) { const a = 1.57 + 0.3 + i / 12 * 5.68, x = Math.cos(a), z = Math.sin(a), y = at.plan.STATIONS[5].top; root([[x * 1.6, y + 18, z * 1.6], [x * 5.2, y + 13.4, z * 5.2], [x * 9.4, y + 4.6, z * 9.4], [x * 12.4, y - 1, z * 12.4]], 0.9, 1.1, i + 40); }
    for (const s of at.plan.STATIONS) {
      const [x, z] = s.at, y = s.top, yaw = Math.atan2(s.face[0], s.face[1]);
      if (s.structure === 'bent-house') { cyl(ctx, g, 7.6, 9.4, 5, M.barkDark, x, y + 2.2, z, 10, no); cyl(ctx, g, 1.5, 7.6, 3.6, M.barkDark, x, y + 6.5, z, 10, no); }
      else if (s.structure === 'crib-house') for (const [r0, r1, h, c] of [[10, 10, 5.6, 2.6], [1.8, 10, 7.4, 9.1]]) cyl(ctx, g, r0, r1, h, M.barkDark, x, y + c, z, 6, no).rotation.y = yaw + Math.PI / 6;
      else if (s.structure === 'root-hall') { cyl(ctx, g, 9.2, 10, 6, M.barkDark, x, y + 2.8, z, 10, no); cyl(ctx, g, 1.8, 8.8, 5, M.barkDark, x, y + 8.2, z, 10, no); }
      else if (s.structure === 'wheel-house') { cyl(ctx, g, 9, 9, 5, M.barkDark, x, y + 2.4, z, 10, no); cyl(ctx, g, 0.5, 11.3, 7.6, M.barkDark, x, y + 8.6, z, 12, no); }
      else if (s.structure === 'great-cask') { const m = cyl(ctx, g, 8.7, 8.7, 18, M.barkDark, x, y + 3.3, z, 12, no); m.rotation.set(Math.PI / 2, 0, -yaw); }
    }
    void r;
  },
  snags(ctx, g, r) {
    const { M } = ctx, tops = [], trees = [];
    // The hill: the region's ground is not finished, so its rise stands here as a heap of old flows.
    const hill = new THREE.CylinderGeometry(7, 46, 12, 40, 7), p = hill.attributes.position, uv = hill.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 8 + y); p.setXYZ(i, x * k, y + 0.5 * Math.sin(a * 5 + y * 1.7), z * k); uv.setXY(i, a * 4, y / 3); }
    hill.computeVertexNormals();
    g.add(part(ctx, hill, M.pitchRock, 0, TAR_LEVEL + 5.4, 0));
    for (let i = 0; i < 15; i++) {
      const a = i * 2.399, d = 4 + 9.4 * Math.sqrt(i), x = Math.cos(a) * d, z = Math.sin(a) * d, h = 24 + r() * 14, y = Math.max(TAR_LEVEL - 1, 11 - d * 0.31);
      trees.push({ kind: DEAD[i % 2], x, y: y - 1, z, s: h / 30, turn: r() * 6.28 });
      tops.push([x, y + h * 0.72, z]);
    }
    for (let i = 0; i + 1 < tops.length; i++) { const [a, b] = [tops[i], tops[i + 1]], m = a.map((v, k) => (v + b[k]) / 2 - (k === 1 ? 1.6 : 0)); g.add(between(ctx, a, m, 0.05, M.darkSteel, 6)); g.add(between(ctx, m, b, 0.05, M.darkSteel, 6)); }
    g.add(ctx.forest.stand(trees, 'high-ground-trees'));
  },
  mire(ctx, g, r) {
    const { M } = ctx, hanks = [];
    for (let i = 0; i < 15; i++) {
      const a = i * 2.399, d = 7 + 9.2 * Math.sqrt(i), x = Math.cos(a) * d, z = Math.sin(a) * d, t = r() * 3.14, L = 9 + r() * 8, rr = 1.4 + r() * 1.1, c = Math.cos(t), s = Math.sin(t);
      g.add(limb(ctx, [x - c * L, rr * 0.5, z - s * L], [x + c * L, rr * (0.9 + r() * 2.4), z + s * L], rr, rr * 0.7, M.barkV, { seed: i * 13, cols: 11, rows: 5, broken: 1 }));
      for (let k = 0; k < 9; k++) { const f = (r() - 0.5) * 1.7 * L, q = k % 2 ? 1 : -1; hanks.push({ x: x + c * f - s * rr * 0.8 * q, y: rr * (1.5 + r() * 0.6), z: z + s * f + c * rr * 0.8 * q, L: 1 + r() * 1.6, w: 0.9 + r() * 0.8, turn: r() * 6.28 }); }
      // Shelves of fungus out of the trunk's side: half discs, thick at the wood and thin at the lip.
      for (let k = 0; k < 4; k++) { const f = (k / 3 - 0.5) * L * 1.2; const m = part(ctx, new THREE.CylinderGeometry(1.1 + r() * 0.5, 0.5, 0.3, 10, 1, false, 0, Math.PI), M.fungus, x + c * f - s * rr * 0.86, rr * (1.0 + (k % 2) * 0.5), z + s * f + c * rr * 0.86); m.rotation.y = Math.PI / 2 - t + Math.PI; g.add(m); }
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

/** The swamp's six rooms as they are seen from far off, each on its own: [{ o, x, z }]. */
export function buildSwampOutlines(ctx) {
  const { M } = ctx, R = ROOM.r;
  return Object.values(HOST_PLAN).map(h => {
    const g = new THREE.Group(); g.name = `outline-${h.structure}`; g.userData.phys = 'ambient';
    const [x, z] = h.centre, y = landHeight(x, z), [fx, fz] = h.face;
    if (h.structure === 'mirror-vault') tree(ctx, g, 3.2, 4.4, 24, M.barkV, x, y + 13, z, { seed: 3, flare: 1.1, cols: 18, rows: 8 }, no);
    else if (h.structure === 'fallen-trunk') g.add(limb(ctx, [x - fx * 8, y + 1.5, z - fz * 8], [x + fx * 8, y + 1.5, z + fz * 8], R - 0.6, R - 0.6, M.barkDarkV, { seed: 4, cols: 20, rows: 5 }));
    else {
      const top = { 'tapped-stump': 8, 'tar-still': 5.4, 'wood-acid-pit': 5.9, 'plate-works': 6.4 }[h.structure];
      if (h.structure === 'tapped-stump') tree(ctx, g, R + 0.2, R + 0.9, top + 0.4, M.barkV, x, y + top / 2 - 0.2, z, { seed: 9, flare: 0.2, broken: 1.2, cols: 28, rows: 7 }, no);
      else cyl(ctx, g, R + 0.3, R + 0.7, top, h.structure === 'plate-works' ? M.armourDark : M.barkDark, x, y + top / 2 - 0.2, z, 20, no);
    }
    // The way in shows dark.
    box(ctx, g, 3.6, 3.4, 0.3, M.pitch, x + fx * (R + 0.72), y + 1.7, z + fz * (R + 0.72), no).rotation.y = Math.atan2(fx, fz);
    return { o: g, x, z };
  });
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
