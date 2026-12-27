/**
 * teeter/far.js — the country round Teeter out to where the air takes it: the real mountains of the Urubamba, from the public elevation survey
 * (`tools/scans/prep_teeter_far.py`; `far-plan.js` says how they are folded in). Their colour, slopes and shadows were worked out at full size and are in two
 * pictures read by bearing and distance. The near ground (`terrain.js`) passes into it before it ends, so the two meet at one height.
 */
import * as THREE from 'three';
import { texture, uv, vec3, vec4, normalize, sqrt, dot, max, float, cameraViewMatrix } from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { NA, NR, NEAR, FAR } from './far-plan.js';
import { country, picture } from './pictures.js';

/** The near ground ends this far out, and the far country begins a little inside it. */
export const NEAR_END = 424;
const BEGIN = 410;

/** A ring in `sectors`, each a mesh of its own so that what is behind the eye is not drawn. `every`: survey columns and rows to a cell. */
export function buildFar({ every = 2, sectors = 8 } = {}) {
  if (!country.height) return [];
  const cols = NA / every, rows = [BEGIN]; for (let j = Math.ceil((BEGIN + 2 - NEAR) / (FAR - NEAR) * (NR - 1)); j < NR; j += every) rows.push(NEAR + (FAR - NEAR) * j / (NR - 1));
  if (rows[rows.length - 1] < FAR) rows.push(FAR);
  const pos = new Float32Array(rows.length * (cols + 1) * 3), uvs = new Float32Array(rows.length * (cols + 1) * 2), idx = Array.from({ length: sectors }, () => []);
  rows.forEach((r, j) => { for (let i = 0; i <= cols; i++) {
    const a = i / cols * Math.PI * 2, x = Math.sin(a) * r, z = -Math.cos(a) * r, k = j * (cols + 1) + i;
    // The inner edge is tucked under the near ground's; the outer hangs down, so no sky shows under it.
    pos.set([x, country.height(x, z) - (r < NEAR_END ? 1.5 : 0), z], k * 3); uvs.set([i / cols, (r - NEAR) / (FAR - NEAR)], k * 2);
    if (j && i) idx[Math.min(sectors - 1, Math.floor((i - 1) / cols * sectors))].push(k - 1, k - cols - 2, k - cols - 1, k - 1, k - cols - 1, k);
  } });
  const P = new THREE.BufferAttribute(pos, 3), U = new THREE.BufferAttribute(uvs, 2), N = new THREE.BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3);
  return idx.map(list => { const g = new THREE.BufferGeometry(), box = new THREE.Box3(), p = new THREE.Vector3(); g.setAttribute('position', P); g.setAttribute('normal', N); g.setAttribute('uv', U); g.setIndex(list); for (const i of list) box.expandByPoint(p.fromBufferAttribute(P, i)); g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); return g; });
}

/** Its colour, its slopes, and how much of the sun gets past its ridges, all from the pictures. */
export function farMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }); m.userData.skinMean = 0x8c7c64; m.envMapIntensity = 0.75;
  const C = texture(picture('far_c')), N = texture(picture('far_n')); let S = null;
  const at = () => S || (S = (() => { const n = N.sample(uv()).rgb.toVar(), q = n.xy.mul(2).sub(1); return { c: C.sample(uv()).rgb, n: normalize(vec3(q.x, sqrt(max(dot(q, q).oneMinus(), 0.03)), q.y)), sun: n.b }; })());
  return addPatch(m, {
    key: 'tt-far', setup() { S = null; }, color: c => vec4(at().c, c.a), roughness: () => float(0.97),
    normal: () => normalize(cameraViewMatrix.mul(vec4(at().n, 0)).xyz), direct: (c, light) => (light?.name === 'teeter-sun' ? c.mul(at().sun) : c), indirect: () => ({ specular: float(0.3) })
  });
}
