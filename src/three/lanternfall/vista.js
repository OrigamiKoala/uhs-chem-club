/**
 * lanternfall/vista.js — the country round the lake, out to where the air takes it: real mountains, from the public elevation survey.
 *
 * The survey is of the end of a glacier that comes down to a lake between mountains (`tools/scans/prep_lanternfall_far.py`), and holds, for every
 * bearing from the middle of the lake and 192 distances, how high the land stands. The world ends 850 m out and the valley's summits are up to
 * 13 km away, so a place R metres off is drawn at r and its height made less by r / R: every summit stands at its true angle, in front of
 * the right one behind it. Its colour, its slopes and its shadows were worked out at full size and are in two pictures read by the same bearing
 * and distance (`surfaces.js` vistaLook).
 *
 * The ground under the player (`ground.js`) is this world's own; from 112 to 178 m out the one passes into the other (`joined`).
 */

import * as THREE from 'three';
import { LAKE, smooth } from './glacier-plan.js';
import { numbers } from './pictures.js';

const NA = 1024, NR = 192, NEAR = 100, FAR = 850, R1 = 13400;
/** Metres in the valley for metres here (the same curve as in the prep script). */
const realOf = r => r * Math.exp(Math.log(R1 / FAR) * Math.pow((r - NEAR) / (FAR - NEAR), 0.8));
/** The near ground's mesh ends this far from the middle of the lake, and the far country's begins a little inside it. */
export const NEAR_END = 176;
const BEGIN = 168;

let table = null;
function heights() {
  if (!table && numbers.far) {
    const q = new Int16Array(numbers.far);
    table = new Float32Array(NA * NR);
    for (let j = 0; j < NR; j++) {
      const r = NEAR + (FAR - NEAR) * j / (NR - 1), k = r / realOf(r) / 10;
      for (let i = 0; i < NA; i++) table[j * NA + i] = q[j * NA + i] * k;
    }
  }
  return table;
}

/** The far country's height at (x, z), or null where it is not to hand (the Node checks). */
export function farHeight(x, z) {
  const t = heights();
  if (!t) return null;
  const dx = x - LAKE.x, dz = z - LAKE.z, r = Math.max(NEAR, Math.min(FAR, Math.hypot(dx, dz)));
  const a = ((Math.atan2(dx, -dz) / (Math.PI * 2) + 1) % 1) * NA, b = (r - NEAR) / (FAR - NEAR) * (NR - 1);
  const i = Math.floor(a), j = Math.min(NR - 2, Math.floor(b)), u = a - i, v = b - j, i1 = (i + 1) % NA, i0 = i % NA;
  return (t[j * NA + i0] * (1 - u) + t[j * NA + i1] * u) * (1 - v) + (t[(j + 1) * NA + i0] * (1 - u) + t[(j + 1) * NA + i1] * u) * v;
}

/** This world's own land passing into the far country. */
export function joined(y, x, z) {
  const k = smooth(112, NEAR_END - 4, Math.hypot(x - LAKE.x, z - LAKE.z));
  if (k <= 0) return y;
  const f = farHeight(x, z);
  return f === null ? y : y + (f - y) * k;
}

/**
 * The far country's mesh: a ring round the lake, in `sectors`, each a mesh of its own so that what is behind the eye is not drawn. `every`: how many of
 * the survey's columns and rows lie between two of the mesh's (its slopes come from the picture, not from the mesh).
 */
export function buildFarGeometry(plan, { every = 1, sectors = 8 } = {}) {
  const cols = NA / every, rows = [BEGIN];
  const j0 = Math.ceil((BEGIN + 2 - NEAR) / (FAR - NEAR) * (NR - 1));
  for (let j = j0; j < NR; j += every) rows.push(NEAR + (FAR - NEAR) * j / (NR - 1));
  if (rows[rows.length - 1] < FAR) rows.push(FAR);
  const pos = new Float32Array(rows.length * (cols + 1) * 3), uv = new Float32Array(rows.length * (cols + 1) * 2), idx = Array.from({ length: sectors }, () => []);
  rows.forEach((r, j) => {
    for (let i = 0; i <= cols; i++) {
      const a = i / cols * Math.PI * 2, x = LAKE.x + Math.sin(a) * r, z = LAKE.z - Math.cos(a) * r, k = j * (cols + 1) + i;
      const f = farHeight(x, z), y = joined(f === null ? plan.landHeight(x, z) : r < NEAR_END ? plan.landHeight(x, z) : f, x, z);
      // The inner edge is tucked under the near ground's.
      pos.set([x, y - (r < NEAR_END ? 1.2 + (NEAR_END - r) * 0.25 : 0), z], k * 3);
      uv.set([i / cols, (r - NEAR) / (FAR - NEAR)], k * 2);
      if (j && i) idx[Math.min(sectors - 1, Math.floor((i - 1) / cols * sectors))].push(k - 1, k - cols - 2, k - cols - 1, k - 1, k - cols - 1, k);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx.flat());
  g.computeVertexNormals();
  g.computeBoundingBox();
  // The sectors share one set of vertices; each has its own bounds.
  g.userData.sectors = idx.map(list => {
    const s = new THREE.BufferGeometry(), box = new THREE.Box3(), p = new THREE.Vector3();
    for (const k of ['position', 'normal', 'uv']) s.setAttribute(k, g.attributes[k]);
    s.setIndex(list);
    for (const i of list) box.expandByPoint(p.fromBufferAttribute(g.attributes.position, i));
    s.boundingBox = box; s.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    return s;
  });
  return g;
}
