/**
 * ligar/dressing.js — What lies about: boulders come off the cliffs, stepped causeways nobody has quarried, wet grass, and the gear the crews have left
 * where they last used it. Placed over the real ground, clear of what is worked and walked; each thing big enough to stop a boot gives its collider.
 */

import * as THREE from 'three';
import { uniform, vec3, sin, positionGeometry, vec4, float, normalize, cameraViewMatrix } from 'three/tsl';
import { rng, noise2 } from '../erebus/noise.js';
import { addPatch } from '../gpu/patch.js';
import { loadImageTexture } from '../materials/image-texture.js';
import { instanceRoot, instanceDir, instanceColumns } from '../gpu/patch.js';
import { RockBuilder } from './basalt.js';
import { causeway } from './cliffs.js';
import { pieceGeometry, pieceSize } from './pictures.js';
import { structure } from './works.js';
import { pipe } from '../quicklight/parts.js';

const PI = Math.PI;

/** A scanned thing set down at a point. */
export function piece(F, name, x, y, z, turn = 0, { scale = 1, tilt = null, key = 'props' } = {}) {
  const g = pieceGeometry(name); g.scale(scale, scale, scale); if (tilt) g.rotateX(tilt[0]).rotateZ(tilt[1]); if (turn) g.rotateY(turn); g.translate(x, y, z); return F.add(key, g);
}

/** The causeways: [x, z, half-width, half-depth, top]. */
const FIELDS = [[24, -86, 11, 6.5, 3.2], [-36, -88, 9, 5.5, 2.8], [72, -72, 10, 8, 3.4], [-84, -58, 8, 9, 2.6], [-86, 78, 9, 7, 3.0], [12, 97, 8, 5.5, 2.4], [90, 82, 7, 9, 3.0]];
/** Boulders in the open, from the scans: [name, x, z, scale, turn]. */
const STONES = [['rocka', 14, -78, 1.5, 0.4], ['rockc', 17.5, -76.5, 0.9, 2.1], ['rockb', -22, -82, 1.4, 1.2], ['rockd', -19.4, -80.4, 0.8, 0.2], ['crag', -48, -78, 1.7, 0.9], ['rockf', -50.6, -76.2, 0.8, 2.6], ['rockb', 36, -76, 1.6, 2.8], ['rocka', 60, -46, 1.2, 0.1], ['rocke', 62.6, -44.4, 0.9, 1.9], ['rockc', -76, -40, 1.5, 0.7],
  ['crag', -90, -34, 1.9, 2.4], ['rockd', -87, -31.6, 0.9, 1.0], ['rocka', -71, 72, 1.6, 0.5], ['rockb', -68.6, 75, 1.0, 1.7], ['rockc', -8, 90, 1.5, 2.2], ['rockf', -5.2, 92.2, 1.0, 0.3], ['rocka', 78, 74, 1.5, 1.4], ['crag', 64, 73, 1.4, 0.3], ['rockb', 92, 24, 1.4, 2.0], ['rocke', 89.4, 27.0, 0.9, 0.6], ['rockc', 56, -76, 1.3, 1.1], ['rocka', -56, 54, 1.1, 2.7]];
/** Gear, by where it was left: [x, z, turn, [[thing, right, ahead, turn, options], ...]]. */
const GEAR = [
  [36.5, 0.8, 0.5, [['compressor', 0, 0, 0.3], ['hose', 1.1, 0.5, 1.2], ['drum', -1.1, 0.4, 0.2], ['drumb', -1.3, -0.4, 1.4], ['extinguisher', 0.8, -0.8, 2]]],
  [13.4, -24.6, 1.4, [['trolley', 0, 0, 0.2], ['gas', 1.3, 0.2, 0.1], ['gas', 1.3, 0.75, 1.1], ['weld', -1.4, 0.3, 0.5]]],
  [-30.8, -37.6, -0.4, [['gen', 0, 0, 0.4], ['can', 0.8, 0.3, 0.2], ['canb', 0.9, -0.1, 0.9], ['barrier', -1.7, 0.4, 0.1], ['barrier', 2.6, 0.2, -0.1]]],
  [66.6, 34.4, 0.1, [['cart', 0, 0, 0.2], ['chest', 1.2, 0.3, 0.1], ['drum', -1.2, 0.2, 0.7], ['bin', -1.3, -0.8, 1.7]]],
  [66.4, 52.6, -0.2, [['barrierb', 0, 0, 0.1], ['barrierb', 1.8, 0.1, -0.1], ['truck', 0.6, 1.4, 1.1]]],
  [-71.6, -13.4, 0.3, [['gas', 0, 0, 0], ['gas', 0.45, 0.1, 1], ['gas', 0.2, 0.5, 2], ['bin', 1.4, 0.1, 0.2], ['tote', 2.2, 0.3, 0.5]]],
  [-86.8, 2.4, 1.3, [['drum', 0, 0, 0.1], ['drum', 0.72, 0.05, 1.2], ['drumb', 0.35, 0.68, 0.4], ['canb', 1.3, 0.6, 0.7], ['hose', -0.8, 0.4, 2.2]]],
  [38.6, 66.4, 0.9, [['gen', 0, 0, 0.2], ['chest', 1.1, 0.1, 0.4], ['can', 0.9, 0.8, 0.2], ['drum', -1.1, 0.1, 0.4]]],
  [-14.6, 34.6, 0.6, [['barrier', 0, 0, 0.05], ['barrier', 1.8, 0.1, -0.08], ['cart', 0.4, 1.4, 0.7]]],
  [-16.4, 30.4, 2.2, [['trolley', 0, 0, 0.3], ['drumb', 1.4, 0.2, 0.1], ['drum', 1.6, 0.95, 0.8], ['ladder', -1.3, 0, 0.1, { tilt: [PI / 2, 0], up: 0.1 }]]]
];

export function buildDressing(w) {
  const colliders = [], H = (x, z) => w.surfaceHeight(x, z);
  const rb = new RockBuilder();
  FIELDS.forEach(([x, z, rx, rz, top], i) => { causeway(rb, { x0: x, z0: z, rx, rz, top, seed: 0x711 + i * 37, heightAt: H, t4: w.t4, pitch: 0.72 }); const n = Math.ceil(Math.max(rx, rz) / Math.min(rx, rz)); for (let k = 0; k < n; k++) { const t = n > 1 ? (k / (n - 1) - 0.5) * 2 : 0, r = Math.min(rx, rz) * 0.86; colliders.push({ x: x + (rx > rz ? t * (rx - r) * 0.92 : 0), z: z + (rz > rx ? t * (rz - r) * 0.92 : 0), radius: r }); } });
  w.scene.add(w.rockMesh(rb, 'causeways'));
  // What stands on a slope stands on the lowest ground under it.
  const low = (x, z, r) => Math.min(H(x, z), H(x - r, z), H(x + r, z), H(x, z - r), H(x, z + r), H(x - r * 0.7, z - r * 0.7), H(x + r * 0.7, z - r * 0.7), H(x - r * 0.7, z + r * 0.7), H(x + r * 0.7, z + r * 0.7));
  structure(w, 'boulders', F => { for (const [name, x, z, s, t] of STONES) { const [a, , c] = pieceSize(name); piece(F, name, x, low(x, z, Math.max(a, c) * s * 0.45) - 0.12 * s, z, t, { scale: s, key: 'basalt' }); colliders.push({ x, z, radius: Math.min(a, c) * s * 0.46 + 0.1 }); } }, { seed: 251 });
  structure(w, 'gear', F => {
    for (const [x, z, t, things] of GEAR) for (const [name, r, a, turn, o = {}] of things) {
      const c = Math.cos(t), s = Math.sin(t), px = x + r * c + a * s, pz = z - r * s + a * c, [sx, , sz] = pieceSize(name); piece(F, name, px, low(px, pz, Math.max(sx, sz) * 0.45) + (o.up || 0), pz, t + turn, o); colliders.push({ x: px, z: pz, radius: Math.max(0.2, Math.min(sx, sz) / 2) });
    }
    // The pipeline that takes the pit's water away west: on stub sleepers, its joints clamped, one of them weeping.
    const L = [[-27.4, -9.3], [-38.4, -9.3], [-49.6, -13.9]], P = L.map(([x, z]) => [x, H(x, z) + 0.42, z]); pipe(F, 'pipe', P, 0.11); for (let i = 0; i < L.length - 1; i++) for (let u = 0; u <= 1; u += 0.08) colliders.push({ x: L[i][0] + (L[i + 1][0] - L[i][0]) * u, z: L[i][1] + (L[i + 1][1] - L[i][1]) * u, radius: 0.6, step: true }); for (let i = 0; i < L.length - 1; i++) { const n = Math.ceil(Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]) / 3); for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, x = L[i][0] + (L[i + 1][0] - L[i][0]) * u, z = L[i][1] + (L[i + 1][1] - L[i][1]) * u, q = P[i][1] + (P[i + 1][1] - P[i][1]) * u; F.box('concrete', 0.36, q - H(x, z) - 0.02, 0.36, x, (q - 0.11 + H(x, z)) / 2 - 0.05, z); } }
  }, { seed: 252 });
  return colliders;
}

/** Wet hill grass: three crossed cards of photographed tufts, instanced, leaning with the wind. */
export function buildGrass(w, clear) {
  const rand = rng(0x6a55), n = w.t4 ? 9000 : 2200, P = [], U = [], N = [];
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * PI + 0.2, dx = Math.cos(a) * 0.5, dz = Math.sin(a) * 0.5, cu = (k % 2) * 0.5, cv = k < 2 ? 0.5 : 0, lean = (k - 1) * 0.12;
    for (const [s, y, u, v] of [[-1, 0, 0, 0], [1, 0, 1, 0], [1, 1, 1, 1], [-1, 0, 0, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) { P.push(dx * s - dz * lean * y, y * 0.5, dz * s + dx * lean * y); U.push(cu + u * 0.5, cv + v * 0.498 + 0.001); N.push(0, 1, 0); }
  }
  const geo = w.own(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  const tex = w.own(new THREE.Texture()); loadImageTexture('/textures/ligar/real/tuft.webp', t => { tex.image = t.image; tex.flipY = t.flipY; tex.needsUpdate = true; }); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = w.own(new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.8, metalness: 0 })); mat.name = 'lg-grass';
  w.scrubTime = uniform(0); const time = w.scrubTime;
  addPatch(mat, {
    key: 'ligar-scrub',
    // Dark at the root, and each tuft a little greener or drier than the next.
    color: c => { const r = instanceRoot(); const dry = sin(r.x.mul(0.37).add(r.z.mul(0.53))).mul(0.5).add(0.5); return vec4(c.rgb.mul(positionGeometry.y.mul(1.7).add(0.35)).mul(vec3(1.05, 1.0, 0.9).mul(float(1).sub(dry)).add(vec3(1.5, 1.25, 0.95).mul(dry))), c.a); },
    // Lit as the ground it grows from is, whichever side of a card is seen.
    normal: () => normalize(cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz),
    position: p => { const r = instanceRoot(), g = sin(time.mul(1.7).add(r.x.mul(0.21)).add(r.z.mul(0.17))).mul(0.5).add(0.5), s = g.mul(0.16).add(0.05).mul(positionGeometry.y).mul(positionGeometry.y).mul(2); return p.add(instanceDir(vec3(s.mul(0.906), 0, s.mul(-0.408)))); }
  });
  const cells = new Map(), CELL = 49, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), smp = { height: 0, yard: 0, ash: 0, wet: 0, tone: 0 }; geo.computeBoundingBox();
  let placed = 0;
  for (let tries = 0; tries < n * 6 && placed < n; tries++) {
    const x = (rand() - 0.5) * 196, z = (rand() - 0.5) * 196; if (!clear(x, z, 0.4)) continue;
    w.field.sample(x, z, smp); const field = noise2(x * 0.07 + 5, z * 0.07) + 0.5 * noise2(x * 0.3, z * 0.3); if (smp.yard > 0.25 || rand() > 0.12 + field * 2.4) continue;
    for (let j = 0, k = 2 + Math.floor(rand() * 7); j < k && placed < n; j++) {
      const px = x + (rand() - 0.5) * 2.2, pz = z + (rand() - 0.5) * 2.2; if (!clear(px, pz, 0.1)) continue; const h = 0.45 + rand() * 0.5;
      q.setFromAxisAngle(up, rand() * PI * 2); m4.compose(new THREE.Vector3(px, w.surfaceHeight(px, pz) - 0.03, pz), q, new THREE.Vector3(h * 1.25, h * (0.8 + rand() * 0.5), h * 1.25)); const a = Math.floor(px / CELL), b = Math.floor(pz / CELL), id = `${a},${b}`; if (!cells.has(id)) cells.set(id, { rect: { minX: a * CELL, maxX: (a + 1) * CELL, minZ: b * CELL, maxZ: (b + 1) * CELL }, at: [] }); cells.get(id).at.push(m4.clone()); placed++;
    }
  }
  // A mesh for each square of ground, so grass behind the eye or across the quarry is not drawn.
  w.grass = [...cells.values()].map(({ rect, at }) => {
    const mesh = new THREE.InstancedMesh(w.own(geo.clone()), mat, at.length); // its own copy: the instances' columns are kept on the geometry
    at.forEach((m, i) => mesh.setMatrixAt(i, m)); mesh.instanceMatrix.needsUpdate = true; instanceColumns(mesh); mesh.computeBoundingSphere(); mesh.receiveShadow = w.t4; mesh.name = 'plateau-scrub';
    Object.assign(mesh.userData, { phys: 'ambient', noWeather: true, noMerge: true, partBoxes: at.map(m => geo.boundingBox.clone().applyMatrix4(m)) }); w.scene.add(mesh); return { rect, mesh };
  });
}
