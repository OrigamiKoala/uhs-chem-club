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
import { rng, part } from '../ember/kit.js';

const { cyl, box, tree, limb, between } = shapes;
const no = false;

/** A tree still whole: a tall stem and boughs that end in ragged masses of hanging moss and twig. */
function wholeTree(ctx, g, x, z, h, rb, r) {
  const { M } = ctx, y = TAR_LEVEL - 0.6, seed = Math.floor(r() * 9999);
  tree(ctx, g, rb * 0.42, rb, h, r() < 0.5 ? M.barkV : M.barkDarkV, x, y + h / 2, z, { seed, flare: 0.5, cols: 12, rows: 6, depth: 0.22 }, no);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * 6.283 + r(), L = 5 + r() * 5, y0 = y + h * (0.68 + r() * 0.28), end = [x + Math.cos(a) * L, y0 + 2.5 + r() * 3, z + Math.sin(a) * L];
    g.add(limb(ctx, [x, y0, z], end, rb * 0.34, 0.16, M.barkDarkV, { seed: seed + i, cols: 7, rows: 3 }));
    for (let k = i % 2; k < 2; k++) { const f = 0.62 + k * 0.38, m = part(ctx, crown(2.9 + r() * 1.6, seed + i * 3 + k), M.moss, x + Math.cos(a) * L * f, y0 + (2.5 + k) * f + 0.8, z + Math.sin(a) * L * f); m.rotation.y = a; g.add(m); }
  }
}
/** A bough's end hung with moss: a couple of dozen narrow curtains falling from a loose dome of twigs, each its own length, light showing between. */
function crown(R, seed) {
  const r = rng(seed), pos = [], nor = [], uv = [], idx = [], n = 18;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + r() * 0.5, d = R * Math.sqrt((i + 0.5) / n) * (0.85 + r() * 0.35), x = Math.cos(a) * d, z = Math.sin(a) * d;
    const y = 0.5 * R * Math.sqrt(Math.max(0, 1 - (d / (R * 1.2)) ** 2)) + (r() - 0.5) * 0.5, L = R * (0.3 + 0.62 * r() * r() + 0.2 * r()), w = 0.3 + 0.55 * r();
    const t = a + (r() - 0.5) * 2.6, c = Math.cos(t), q = Math.sin(t), out = 0.35 + r() * 0.4, b = pos.length / 3;
    // Three points down: where it hangs from, where it is widest, its tip; the whole leaning a little out.
    for (const [k, f, h] of [[0.5, 0, 0], [-0.5, 0, 0], [1, 0.12, 0.36], [-0.8, 0.1, 0.42], [0.1 * (r() - 0.5), 0.16, 1]]) {
      pos.push(x + c * w * k + Math.cos(a) * out * f, y - L * h, z + q * w * k + Math.sin(a) * out * f);
      nor.push(Math.cos(a) * 0.6, 0.75 - h * 0.5, Math.sin(a) * 0.6); uv.push(k * w, h * L);
    }
    idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.normalizeNormals();
  return g;
}

const BODIES = {
  channels(ctx, g, r, at) {
    const { M } = ctx;
    for (const h of Object.values(REGION_HOSTS)) {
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
    for (let i = 0; i < 14; i++) { const a = i * 2.399, d = 9 + 9 * Math.sqrt(i); wholeTree(ctx, g, Math.cos(a) * d, Math.sin(a) * d, 26 + r() * 13, 1.7 + r() * 0.9, r); if (i % 3 === 0) cyl(ctx, g, 2.4, 2.5, 0.5, M.rusted, Math.cos(a) * d, 2.4, Math.sin(a) * d, 18, no); }
  },
  pools(ctx, g, r) {
    const { M } = ctx;
    // Each pair leans the same way by the same amount, one the other's twin across still tar.
    for (let i = 0; i < 9; i++) {
      const a = i * 2.399 + 0.4, d = 13 + 9.6 * Math.sqrt(i), x = Math.cos(a) * d, z = Math.sin(a) * d, h = 17 + r() * 9, lean = 5 + r() * 4, seed = Math.floor(r() * 9999), c = Math.cos(a + 1.57), s = Math.sin(a + 1.57);
      for (const q of [-1, 1]) {
        g.add(limb(ctx, [x + c * q * 5.4, TAR_LEVEL - 1, z + s * q * 5.4], [x + c * q * (5.4 - lean), h, z + s * q * (5.4 - lean)], 1.25, 0.5, M.barkV, { seed, broken: 1.4, flare: 0.4, cols: 12, rows: 6, depth: 0.14 }));
        g.add(limb(ctx, [x + c * q * (5.4 - lean * 0.6), h * 0.6, z + s * q * (5.4 - lean * 0.6)], [x + c * q * (9.5 - lean * 0.6), h * 0.78, z + s * q * (9.5 - lean * 0.6)], 0.34, 0.12, M.barkDarkV, { seed: seed + 1, cols: 7, rows: 3 }));
      }
    }
  },
  rings(ctx, g, r) {
    const { M } = ctx;
    for (const [R, n, h] of [[12, 15, 7], [25, 28, 10], [40, 40, 12.5]]) for (let i = 0; i < n; i++) {
      const a = i / n * 6.283; if ([0, 1].includes((i + Math.round(R)) % 9)) continue;
      const k = h * (0.55 + 0.55 * r()), x = Math.cos(a), z = Math.sin(a), bow = 1.4 + r() * 1.6;
      g.add(part(ctx, rootGeometry([[x * (R - 0.6), k, z * (R - 0.6)], [x * (R + bow * 0.7), k * 0.62, z * (R + bow * 0.7)], [x * (R + bow), k * 0.2, z * (R + bow)], [x * (R + 1.2 + bow), TAR_LEVEL - 0.6, z * (R + 1.2 + bow)]], 0.75, 1.35, { seed: i * 7 + R, seg: 6, steps: 5 }), i % 2 ? M.rootV : M.barkDarkV));
    }
  },
  snags(ctx, g, r) {
    const { M } = ctx, tops = [];
    // The hill: the region's ground is not finished, so its rise stands here as a heap of old flows.
    const hill = new THREE.CylinderGeometry(7, 46, 12, 40, 7), p = hill.attributes.position, uv = hill.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 8 + y); p.setXYZ(i, x * k, y + 0.5 * Math.sin(a * 5 + y * 1.7), z * k); uv.setXY(i, a * 4, y / 3); }
    hill.computeVertexNormals();
    g.add(part(ctx, hill, M.pitchRock, 0, TAR_LEVEL + 5.4, 0));
    for (let i = 0; i < 15; i++) {
      const a = i * 2.399, d = 4 + 9.4 * Math.sqrt(i), x = Math.cos(a) * d, z = Math.sin(a) * d, h = 24 + r() * 14, y = Math.max(TAR_LEVEL - 1, 11 - d * 0.31);
      tree(ctx, g, 0.4, 1.3, h, M.barkDarkV, x, y + h / 2 - 1, z, { seed: i * 11 + 3, broken: 4, flare: 0.4, cols: 11, rows: 8, depth: 0.12 }, no);
      tops.push([x, y + h * 0.72, z]);
    }
    for (let i = 0; i + 1 < tops.length; i++) { const [a, b] = [tops[i], tops[i + 1]], m = a.map((v, k) => (v + b[k]) / 2 - (k === 1 ? 1.6 : 0)); g.add(between(ctx, a, m, 0.05, M.darkSteel, 6)); g.add(between(ctx, m, b, 0.05, M.darkSteel, 6)); }
  },
  mire(ctx, g, r) {
    const { M } = ctx;
    for (let i = 0; i < 15; i++) {
      const a = i * 2.399, d = 7 + 9.2 * Math.sqrt(i), x = Math.cos(a) * d, z = Math.sin(a) * d, t = r() * 3.14, L = 9 + r() * 8, rr = 1.4 + r() * 1.1, c = Math.cos(t), s = Math.sin(t);
      g.add(limb(ctx, [x - c * L, rr * 0.5, z - s * L], [x + c * L, rr * (0.9 + r() * 2.4), z + s * L], rr, rr * 0.7, M.barkV, { seed: i * 13, cols: 11, rows: 5, broken: 1 }));
      for (let k = 0; k < 2; k++) { const f = (r() - 0.5) * 1.3 * L, m = part(ctx, crown(rr * 1.5, i * 5 + k), M.moss, x + c * f, rr * 1.8, z + s * f); m.scale.y = 0.55; g.add(m); }
      // Shelves of fungus out of the trunk's side: half discs, thick at the wood and thin at the lip.
      for (let k = 0; k < 4; k++) { const f = (k / 3 - 0.5) * L * 1.2; const m = part(ctx, new THREE.CylinderGeometry(1.1 + r() * 0.5, 0.5, 0.3, 10, 1, false, 0, Math.PI), M.fungus, x + c * f - s * rr * 0.86, rr * (1.0 + (k % 2) * 0.5), z + s * f + c * rr * 0.86); m.rotation.y = Math.PI / 2 - t + Math.PI; g.add(m); }
    }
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
