/**
 * teeter/valley.js — What is seen from the terraces and never walked to: the great evaporation ponds on the valley floor, each
 * a different colour by how strong its brine is, boulders and bunch grass on the hill, mills along the ridges, and the reservoir on
 * the hill that feeds the aqueduct. Tagged `ambient`: it is the horizon.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { land, SHELF, LEVEL } from './terrace-plan.js';
import { panBowl, panBrine } from './pans.js';
import { pieceGeometry, pieceSize } from './pictures.js';
import { relief } from './terrain.js';
import { Assembly, sheet, saltHeap } from './assembly.js';
import { cone } from './aqueduct.js';

const VALLEY = -22;
/** The lowest the drawn hill comes under a footprint. */
const footing = (x, z, r) => { let m = Infinity; for (let a = 0; a < 8; a++) for (const q of [0, r]) { const px = x + Math.cos(a * 0.785) * q, pz = z + Math.sin(a * 0.785) * q; m = Math.min(m, land(px, pz) + relief(px, pz)); } return m; };

/** The great evaporation ponds under the last terrace, wherever the valley floor lies level: the terraces' own pans, four times the size. */
function ponds(A) {
  const bowls = [], brine = [];
  for (let c = 0; c < 4; c++) for (let z = -170, r = 0; z < 150; z += 21, r++) {
    // Each stands level on its own bank, as high as the highest ground under it; where the floor falls by more than a man's height there is none.
    const a = -165 - c * 21.5, hs = []; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) hs.push(height(a - 1 + i * 5.1, z - 1 + j * 5)); const top = Math.max(...hs), low = Math.min(...hs);
    if (top - low > 1.7 || top > VALLEY + 4) continue;
    const p = { minX: a, maxX: a + 18.5, minZ: z, maxZ: z + 18, level: top + 0.40, terrace: 9, skirt: top - low + 0.9 };
    p.ripe = Math.abs(Math.sin(c * 1.1 + r * 0.43)) * 0.8 + ((c * 5 + r * 3) % 7) * 0.03;
    bowls.push(panBowl(p)); const b = panBrine(p); if (b) brine.push(b);
    if (p.ripe > 0.72) for (let i = 0; i < 3; i++) saltHeap(A, a + 4 + A.rnd() * 10, p.level - 0.34, z + 4 + A.rnd() * 10, 1.9 + A.rnd(), c * 100 + r * 10 + i, { seg: 14, rings: 5 });
  }
  return [['ground', bowls], ['pond', brine]].filter(q => q[1].length).map(([key, list]) => { const m = new THREE.Mesh(A.w.own(mergeGeometries(list)), A.w.M[key]); m.name = `valley-${key}`; Object.assign(m.userData, { phys: 'ambient', noMerge: true, noWeather: true, onMap: true }); if (key === 'pond') m.renderOrder = 2; return m; });
}

/** A ridge mill: enough to read at three hundred metres. */
function ridgeMill(A, x, z, s, a0) {
  const y = footing(x, z, 5) - 1;
  A.at(x, y, z, a0 * 0.3 - 0.3, () => {
    A.lathe('lime', [[3.4 * s, 0], [3.2 * s, 2], [2.4 * s, 11 * s]], 18, [0, 0, 0]);
    cone(A, 0, 11 * s, 0, 3.0 * s, 2.6 * s, { seg: 16 });
    for (let i = 0; i < 8; i++) {
      const a = a0 + i * 0.7854, P = (t, r) => [-3.4 * s, 10.6 * s + Math.cos(t) * r * s, Math.sin(t) * r * s];
      A.rod('timberDark', P(a, 0), P(a, 7), 0.1, 5);
      A.geo('canvas', sheet([[P(a, 1.2), P(a + 0.42, 1.2)], [P(a, 6.7), P(a + 0.05, 6.7)]], { color: () => [1, 0.94, 0.82] }), null);
    }
  });
}

/** The reservoir on the hill: a stepped stone dam across the head of the aqueduct, its valve house on it. */
function reservoir(A) {
  const x = 121, z = -50, y = footing(x, z, 6) - 4, top = 34;
  if (top - y < 2) return;
  A.span('masonry', x - 3, x + 3, y, top, z - 16, z + 16, { c: 0.08 });
  A.span('coping', x - 3.5, x + 3.5, top, top + 0.5, z - 16.5, z + 16.5, { c: 0.06 });
  for (const s of [-12, -6, 6, 12]) A.slab('masonry', [[0, y], [-4.2, y], [-1, top - 1.2], [0, top - 1.2]], 1.6, [x - 3, 0, z + s]);
  A.span('masonry', x - 2.4, x + 2.4, top + 0.5, top + 4.6, z - 3.2, z + 3.2, { c: 0.05 });
  cone(A, x, top + 4.6, z, 4.4, 2.8, { seg: 20 });
}

/**
 * THE HILL'S OWN DETAIL, which gives it its size: boulders broken out of its harder beds and lying where they stopped, and bunch grass, dry and leaning with the
 * wind, wherever earth has gathered. Seeded, sunk into the DRAWN hill, clear of the works.
 */
const height = (x, z) => land(x, z) + relief(x, z);
const clear = (x, z) => !(x > 92 && x < 168 && Math.abs(z - 9) < 36) && !(x > 90 && x < 136 && Math.abs(z + 50) < 24) && !(x < 97 && Math.abs(z) < 134) && !(x > 62 && x < 100 && z > 40 && z < 66);
const steepness = (x, z) => Math.hypot(height(x + 1.5, z) - height(x - 1.5, z), height(x, z + 1.5) - height(x, z - 1.5)) / 3;

function boulders(A) {
  const names = ['boulder', 'boulderb', 'boulderc'];
  const lay = (x, z, r) => { const n = names[Math.floor(A.rnd() * 3)], [a, b, c] = pieceSize(n), k = r * 2 / Math.max(a, c), g = pieceGeometry(n, r < 0.6 ? 0.22 : 0.12); A.geo('stone', g, new THREE.Matrix4().compose(new THREE.Vector3(x, height(x, z) - b * k * (0.12 + A.rnd() * 0.2), z), new THREE.Quaternion().setFromEuler(new THREE.Euler((A.rnd() - 0.5) * 0.5, A.rnd() * 6.28, (A.rnd() - 0.5) * 0.5)), new THREE.Vector3(k, k, k)), { solid: false, plain: () => pieceGeometry(n, r < 0.6 ? 0.4 : 0.2) }); };
  for (let i = 0; i < 64; i++) {
    const far = i % 3 === 0, x = far ? -40 + A.rnd() * 260 : 99 + Math.pow(A.rnd(), 1.5) * 90, z = far ? (A.rnd() < 0.5 ? -1 : 1) * (137 + A.rnd() * 70) : -130 + A.rnd() * 260;
    if (!clear(x, z)) continue;
    const r = 0.7 + A.rnd() * A.rnd() * 2.4; lay(x, z, r);
    // What broke off it lies below it.
    const gx = height(x + 2, z) - height(x - 2, z), gz = height(x, z + 2) - height(x, z - 2), l = Math.hypot(gx, gz) || 1;
    for (let q = 0; q < 4; q++) { const d = r * (1.3 + A.rnd() * 4), o = (A.rnd() - 0.5) * r * 4, px = x - gx / l * d - gz / l * o, pz = z - gz / l * d + gx / l * o; if (clear(px, pz)) lay(px, pz, r * (0.12 + A.rnd() * 0.24)); }
  }
}

/** Bunch grass: a tuft of curved blades, straw over grey-green, thrown out from one root. */
function tufts(A) {
  const pos = [], nor = [], col = [], idx = [];
  // Each patch is its own part, so what is behind the eye need not be drawn.
  const lay = () => {
    if (!pos.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx);
    A.geo('scrub', g, null, { solid: false });
    pos.length = nor.length = col.length = idx.length = 0;
  };
  const tuft = (x, y, z, r, n) => {
    const t = 0.75 + A.rnd() * 0.5, green = A.rnd() * 0.5;
    for (let b = 0; b < n; b++) {
      const a = A.rnd() * 6.283, o = r * (0.15 + A.rnd() * 0.85), h = r * (0.75 + A.rnd() * 0.75) * (1.25 - o / r * 0.5), w = r * 0.035 + 0.008, c = Math.cos(a), s = Math.sin(a), k = pos.length / 3, lean = r * 0.22, rx = c * r * 0.1 * A.rnd(), rz = s * r * 0.1 * A.rnd();
      for (const [q, ww, tone] of [[0, 1, 0.34], [0.5, 0.8, 0.8]]) for (const e of [-1, 1]) { pos.push(x + rx + c * o * q * q * 0.9 + s * w * ww * e + lean * q * q, y + h * q * 1.1, z + rz + s * o * q * q * 0.9 - c * w * ww * e); nor.push(c * 0.35, 0.9, s * 0.35); const m = tone * t; col.push((0.36 - green * 0.10) * m, (0.285 - green * 0.02) * m, (0.135 - green * 0.02) * m); }
      pos.push(x + rx + c * o + lean, y + h * (1 - o / r * 0.25), z + rz + s * o); nor.push(c * 0.4, 0.85, s * 0.4); col.push(0.50 * t, 0.40 * t, 0.21 * t);
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4);
    }
  };
  for (let d = 0; d < 170; d++) {
    const far = d % 4 === 0, cx = far ? -40 + A.rnd() * 250 : 97.5 + Math.pow(A.rnd(), 1.6) * 70, cz = far ? (A.rnd() < 0.5 ? -1 : 1) * (135 + A.rnd() * 50) : -132 + A.rnd() * 264;
    for (let q = 0; q < 9; q++) { const x = cx + (A.rnd() - 0.5) * 13, z = cz + (A.rnd() - 0.5) * 13; if (!clear(x, z) || steepness(x, z) > 0.85) continue; tuft(x, height(x, z) - 0.04, z, 0.28 + A.rnd() * 0.42, 22); }
    lay();
  }
  // A few have rooted along the foot of the shelf's bank and at the dikes' closed ends, out of the way of feet.
  for (let i = 0; i < 46; i++) tuft(SHELF.maxX - 0.05 - A.rnd() * 0.22, LEVEL[0] - 0.02, SHELF.minZ + 1 + A.rnd() * 47, 0.10 + A.rnd() * 0.13, 16);
  lay();
}

export function buildValley(w) {
  const A = new Assembly(w, 'valley', { cell: 2000 });
  const lying = ponds(A);
  boulders(A);
  tufts(A);
  for (const [x, z, s, a] of [[-36, -186, 1.3, 0.2], [18, -196, 1.4, 0.5], [70, -188, 1.3, 0.1], [-10, 188, 1.4, 0.4], [52, 196, 1.3, 0.7]]) ridgeMill(A, x, z, s, a);
  reservoir(A);
  const g = A.done({ shadow: false, phys: 'ambient' });
  for (const m of g.children) m.userData.phys = 'ambient';
  for (const m of lying) g.add(m);
  g.userData.partBoxes = [];
  return g;
}
