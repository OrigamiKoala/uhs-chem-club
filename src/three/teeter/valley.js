/**
 * teeter/valley.js — What is seen from the terraces and never walked to: the great evaporation ponds on the valley floor, each
 * a different colour by how strong its brine is, the salt stacks beside them, mills along the ridges, and the reservoir on
 * the hill that feeds the aqueduct. Tagged `ambient`: it is the horizon.
 */

import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { land } from './terrace-plan.js';
import { relief } from './terrain.js';
import { Assembly, sheet, saltHeap } from './assembly.js';
import { cone } from './aqueduct.js';

const VALLEY = -22;
/** Pale sea-green when weak, green, ochre, rose, red when strong, white when it is dropping its salt. */
export const RIPE = [
  [0.30, 0.52, 0.50], [0.36, 0.60, 0.50], [0.50, 0.62, 0.42], [0.74, 0.62, 0.38], [0.82, 0.48, 0.40], [0.80, 0.40, 0.44], [0.93, 0.82, 0.78]
];

/** The lowest the drawn hill comes under a footprint. */
const footing = (x, z, r) => { let m = Infinity; for (let a = 0; a < 8; a++) for (const q of [0, r]) { const px = x + Math.cos(a * 0.785) * q, pz = z + Math.sin(a * 0.785) * q; m = Math.min(m, land(px, pz) + relief(px, pz)); } return m; };

function ponds(A) {
  const riverAt = z => -230 - Math.sin(z * 0.012) * 40;
  for (const [x0, x1, cols] of [[-181, -146, 2], [-420, -286, 6]]) for (let c = 0; c < cols; c++) for (let z = -340, r = 0; z < 340; z += 24, r++) {
    const w = (x1 - x0) / cols, a = x0 + c * w + 1.6, b = a + w - 3.2, za = z + 1.4, zb = z + 22.6;
    if (Math.max(a, x0) - 12 < riverAt(z) && b + 12 > riverAt(z)) continue;
    const s = Math.abs(Math.sin(c * 3.7 + r * 1.31 + Math.floor(r / 3) * 2.1)), t = RIPE[Math.min(6, Math.floor(s * 7))], y = VALLEY + 0.52;
    const j = () => (A.rnd() - 0.5) * 1.6;
    const g = (q, h, col, mat) => { const e = q; A.geo(mat, sheet([[[a - e + j() * 0.2, h, za - e], [b + e, h, za - e + j() * 0.2]], [[a - e, h, zb + e + j() * 0.2], [b + e + j() * 0.2, h, zb + e]]], { color: () => col, flip: true }), null, { solid: false }); };
    g(1.1, y, [0.9, 0.87, 0.8], 'flowstone');
    g(-0.5, y + 0.12, t, 'pond');
    if (s > 0.86) for (let i = 0; i < 3; i++) saltHeap(A, a + 4 + A.rnd() * (b - a - 8), y, za + 3 + A.rnd() * 15, 2.2, c * 100 + r * 10 + i, { seg: 7, rings: 2 });
  }
  // The stacks: salt piled by the season's end into long white ridges.
  for (const [x, z, r, l] of [[-164, 40, 9, 3], [-160, -62, 8, 2], [-168, -140, 10, 3], [-162, 150, 8, 2], [-300, -30, 14, 3], [-310, 90, 12, 3], [-296, -170, 13, 3]]) for (let i = 0; i < l; i++) saltHeap(A, x + (A.rnd() - 0.5) * r * 0.6, VALLEY + 0.3, z + (i - (l - 1) / 2) * r * 1.15, r * (0.8 + A.rnd() * 0.25), Math.round(z + i), { seg: 20, rings: 4, h: r * 0.6 });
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
 * THE HILL'S OWN DETAIL, which gives it its size: ledges of harder rock breaking out of the slope along its beds, boulders
 * fallen from them, thorn scrub in the hollows. Seeded, sunk into the DRAWN hill, clear of the works.
 */
function hillside(A) {
  const h = (x, z) => land(x, z) + relief(x, z);
  const clear = (x, z) => !(x > 92 && x < 168 && Math.abs(z - 9) < 42) && !(x > 90 && x < 136 && Math.abs(z + 50) < 24) && !(x < 100 && Math.abs(z) < 134) && !(x > 62 && x < 100 && z > 40 && z < 66);
  const spot = () => { for (let t = 0; t < 40; t++) { const far = A.rnd() < 0.35, x = far ? -40 + A.rnd() * 340 : 97 + Math.pow(A.rnd(), 1.4) * 130, z = far ? (A.rnd() < 0.5 ? -1 : 1) * (136 + A.rnd() * 120) : -130 + A.rnd() * 260; if (clear(x, z)) return [x, z]; } return null; };
  /** One broken block: a cube's corners knocked in and its faces split, flat-faced, half sunk. */
  const rock = (x, y, z, s, ry, tilt, tint) => {
    const g0 = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2);
    g0.deleteAttribute('normal'); g0.deleteAttribute('uv');
    const g1 = mergeVertices(g0, 1e-3), p = g1.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), n = (X !== 0) + (Y !== 0) + (Z !== 0), k = (n === 3 ? 0.74 : n === 2 ? 0.9 : 1.04) * (0.86 + A.rnd() * 0.28);
      p.setXYZ(i, X * k + (A.rnd() - 0.5) * 0.1, Y * k, Z * k + (A.rnd() - 0.5) * 0.1);
    }
    const g = g1.toNonIndexed(), n = g.attributes.position, uv = new Float32Array(n.count * 2);
    for (let i = 0; i < n.count; i++) { uv[i * 2] = (n.getX(i) + n.getZ(i)) * s[0]; uv[i * 2 + 1] = n.getY(i) * s[1]; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.computeVertexNormals();
    A.geo('crag', g, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, ry, tilt * 0.7)), new THREE.Vector3(...s)), { tint, solid: false });
  };
  for (let i = 0; i < 46; i++) {
    const s = spot(); if (!s) continue;
    const [x, z] = s, e = 2, gx = h(x + e, z) - h(x - e, z), gz = h(x, z + e) - h(x, z - e), gl = Math.hypot(gx, gz) || 1, ux = gx / gl, uz = gz / gl, ry = Math.atan2(ux, uz);
    const t = 0.4 + A.rnd() * 0.2, tint = [[1.08, 0.98, 0.84], [1.0, 0.8, 0.66], [0.92, 0.9, 0.82]][i % 3].map(v => v * t), size = 1.1 + A.rnd() * A.rnd() * 3.2;
    // A rib of the bed stands out across the slope as a row of jointed blocks; its fallen pieces lie below it.
    for (let q = -2; q <= 2; q++) {
      const k = size * (1 - Math.abs(q) * 0.2) * (0.8 + A.rnd() * 0.4), px = x - uz * q * size * 0.95, pz = z + ux * q * size * 0.95;
      if (clear(px, pz)) rock(px, h(px, pz) + k * 0.12, pz, [k * 1.15, k * (0.9 + A.rnd() * 0.5), k], ry + (A.rnd() - 0.5) * 0.4, (A.rnd() - 0.5) * 0.3, tint);
    }
    for (let q = 0; q < 2; q++) { const d = size * (1.4 + A.rnd() * 4), o = (A.rnd() - 0.5) * size * 5, px = x - ux * d - uz * o, pz = z - uz * d + ux * o, k = size * (0.16 + A.rnd() * 0.26); if (clear(px, pz)) rock(px, h(px, pz) + k * 0.15, pz, [k, k * 0.8, k * 1.1], A.rnd() * 6, A.rnd() * 0.8, tint); }
  }
  // Scrub: tussocks of a dozen stiff blades, in drifts.
  const pos = [], col = [], uv = [];
  for (let d = 0; d < 58; d++) {
    const s = spot(); if (!s) continue;
    for (let q = 0; q < 9; q++) {
      const x = s[0] + (A.rnd() - 0.5) * 16, z = s[1] + (A.rnd() - 0.5) * 16; if (!clear(x, z)) continue;
      const y = h(x, z) - 0.1, r = 0.4 + A.rnd() * 0.7, g = 0.55 + A.rnd() * 0.5, c = [[0.42, 0.42, 0.25], [0.5, 0.43, 0.27], [0.34, 0.38, 0.24]][q % 3].map(v => v * g * 1.5);
      for (let b = 0; b < 8; b++) {
        const a = b / 8 * 6.283 + A.rnd(), o = r * (0.35 + A.rnd() * 0.65), w2 = 0.09 + r * 0.09;
        pos.push(x + Math.cos(a + 1.57) * w2, y, z + Math.sin(a + 1.57) * w2, x - Math.cos(a + 1.57) * w2, y, z - Math.sin(a + 1.57) * w2, x + Math.cos(a) * o, y + r * (0.6 + A.rnd() * 0.6), z + Math.sin(a) * o);
        for (let k = 0; k < 3; k++) { col.push(...c.map(v => v * (k === 2 ? 1.35 : 0.7))); uv.push(b * 0.1, k * 0.2); }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  // Lit as a tuft, not as blades: every normal leans up.
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => [-0.25, 0.93, 0.25][i % 3]), 3));
  A.geo('scrub', g, null, { solid: false });
}

export function buildValley(w) {
  const A = new Assembly(w, 'valley', { cell: 2000 });
  ponds(A);
  hillside(A);
  for (const [x, z, s, a] of [[-36, -186, 1.3, 0.2], [18, -196, 1.4, 0.5], [70, -188, 1.3, 0.1], [-10, 188, 1.4, 0.4], [52, 196, 1.3, 0.7]]) ridgeMill(A, x, z, s, a);
  reservoir(A);
  void THREE;
  const g = A.done({ shadow: false, phys: 'ambient' });
  for (const m of g.children) m.userData.phys = 'ambient';
  g.userData.partBoxes = [];
  return g;
}
