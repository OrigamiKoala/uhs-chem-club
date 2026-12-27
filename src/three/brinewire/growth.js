/**
 * brinewire/growth.js — What lives here: cord grass and reed along the marsh's edges and the lagoon's shore, rough grass on the headlands over the
 * walk, and the gulls over the tail race.
 *
 * The tufts are cut from Verdigris's sheet of photographed plants (`verdigris/real/plants.webp`), crossed cards rooted on the drawn land.
 */

import * as THREE from 'three';
import { uv, vec3, vec4, float, max, log2, length, dFdx, dFdy, sin, positionWorld, attribute, cameraViewMatrix, normalize } from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { picture } from './pictures.js';
import { bwSkyUniforms } from './atmosphere.js';
import { LAGOON, BASIN, WALL, OUTFALLS } from './barrage-plan.js';
import { landAt } from './land.js';
import { rng } from '../ember/kit.js';

function tuftMaterial() {
  const m = new THREE.MeshStandardMaterial({ map: picture('verdigris:plants'), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8, metalness: 0, vertexColors: true });
  addPatch(m, {
    key: 'bw-tuft', share: '',
    // A cut-out thins as its picture shrinks: its alpha is raised by how many levels down it is read.
    color: c => { const q = uv().mul(2048), lod = max(log2(max(length(dFdx(q)), length(dFdy(q)))), 0.0); return vec4(c.rgb, c.a.mul(lod.mul(0.45).add(1.0))); },
    position: p => { const t = bwSkyUniforms.uBwTime, k = attribute('sway', 'float'); return p.add(vec3(sin(t.mul(1.5).add(p.x.mul(0.7)).add(p.z.mul(0.4))).mul(0.6).add(0.5), 0, sin(t.mul(1.9).add(p.z.mul(0.9))).mul(0.5)).mul(k)); },
    // Lit as the ground it grows on is.
    normal: () => normalize(cameraViewMatrix.mul(vec4(0.12, 1, 0.05, 0)).xyz)
  });
  void positionWorld; void float;
  return m;
}

function grass(w, group) {
  const R = rng(0x9a55), G = (x, z) => landAt(w.plan, x, z), cells = new Map(), mat = tuftMaterial(); w.own(mat);
  const tuft = (x, z, h, tint) => {
    const y = G(x, z), key = `${Math.floor(x / 70)}|${Math.floor(z / 70)}`; if (!cells.has(key)) cells.set(key, { p: [], n: [], t: [], c: [], s: [], i: [] });
    const c = cells.get(key), i4 = Math.floor(R() * 4), u0 = i4 * 0.25 + 0.004, u1 = u0 + 0.242, turn = R() * 3.14, b = 0.75 + R() * 0.45;
    for (let k = 0; k < 2; k++) {
      const a = turn + k * 1.4 + R() * 0.3, dx = Math.cos(a) * h * 0.62, dz = Math.sin(a) * h * 0.62, o = c.p.length / 3;
      for (const [s, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { c.p.push(x + dx * s, y - 0.06 * h + v * h, z + dz * s); c.n.push(0, 1, 0); c.t.push(s < 0 ? u0 : u1, 0.004 + v * 0.242); const q = b * (v ? 1.1 : 0.62); c.c.push(tint[0] * q, tint[1] * q, tint[2] * q); c.s.push(v * h * 0.12); }
      c.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
  };
  const OCHRE = [0.66, 0.42, 0.25], GREEN = [0.44, 0.40, 0.29], STRAW = [0.62, 0.47, 0.33], keep = (x, z) => !w.plan.onWalk(x, z) && !(x > WALL.west - 1 && x < WALL.east + 7 && z > WALL.north && z < 80);
  // The marsh east of the race, thickest on the creeks' lips; the lagoon's shore; the headlands' lips, thinning uphill.
  for (let i = 0; i < 26000; i++) { const t = R() ** 1.5, a = -1.25 + R() * 2.5, x = 46 + Math.cos(a) * (6 + t * 175), z = -50 + Math.sin(a) * (6 + t * 175), y = G(x, z); if (y > BASIN.water + 0.35 && y < 3.2 && keep(x, z)) tuft(x, z, 0.55 + R() * 0.7 + (y < BASIN.water + 1 ? 0.35 : 0), R() < 0.72 ? OCHRE : GREEN); }
  for (let i = 0; i < 9000; i++) { const n = R() < 0.5, x = -175 + R() * 145, z = n ? -96 - R() * 34 : 78 + R() * 34, y = G(x, z); if (y > LAGOON.water + 0.25 && y < LAGOON.water + 3.2 && keep(x, z)) tuft(x, z, 0.8 + R() * 0.9, R() < 0.5 ? STRAW : GREEN); }
  for (let i = 0; i < 15000; i++) { const n = R() < 0.55, back = R() ** 1.8 * 60, x = -60 + R() * 128, z = n ? -96.5 - back : 79.5 + back, y = G(x, z), sx = (G(x + 1.5, z) - G(x - 1.5, z)) / 3, sz = (G(x, z + 1.5) - G(x, z - 1.5)) / 3; if (y > 12.5 && Math.hypot(sx, sz) < 0.85 && keep(x, z)) tuft(x, z, 0.4 + R() * 0.6, R() < 0.55 ? GREEN : STRAW); }
  for (const [k, c] of cells) {
    const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', c.p, 3], ['normal', c.n, 3], ['uv', c.t, 2], ['color', c.c, 3], ['sway', c.s, 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(c.i);
    const m = new THREE.Mesh(w.own(g), mat); m.name = `grass:${k}`; m.receiveShadow = w.t4; Object.assign(m.userData, { phys: 'ambient', noMerge: true, noWeather: true, walkThrough: true }); group.add(m); (w.unseen = w.unseen || []).push(m);
  }
}

/** The gulls: a body and two wings each, gliding and beating round the falls. Three instanced meshes, moved every frame. */
function gulls(w, group) {
  const N = 14, R = rng(31), white = w.own(new THREE.MeshStandardMaterial({ color: 0xe6e8e8, roughness: 0.8 })), grey = w.own(new THREE.MeshStandardMaterial({ color: 0x9aa2a8, roughness: 0.8, side: THREE.DoubleSide }));
  const body = new THREE.SphereGeometry(1, 12, 8).scale(0.075, 0.07, 0.24); { const p = body.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z < -0.1) p.setX(i, p.getX(i) * (1 + (-0.1 - z) * 5)); } }
  const wing = s => { const g = new THREE.BufferGeometry(), P = [[0, 0, 0.09], [0, 0, -0.09], [0.3, 0.05, 0.12], [0.3, 0.05, -0.05], [0.68, 0.0, -0.06], [0.62, 0.0, -0.13]].map(([x, y, z]) => [x * s, y, z]); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); g.setIndex(s > 0 ? [0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5] : [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4]); g.computeVertexNormals(); return g; };
  const meshes = [[body, white], [wing(1), grey], [wing(-1), grey]].map(([g, m], i) => { const k = new THREE.InstancedMesh(w.own(g), m, N); k.name = `gulls-${i}`; k.frustumCulled = false; Object.assign(k.userData, { phys: 'ambient', noMerge: true, noWeather: true }); group.add(k); return k; });
  const birds = Array.from({ length: N }, (_, i) => ({ x: 26 + R() * 16, z: OUTFALLS[i % OUTFALLS.length] + (R() - 0.5) * 20, r: 7 + R() * 16, h: 5 + R() * 17, v: (0.28 + R() * 0.2) * (R() < 0.5 ? -1 : 1), a: R() * 6.28, beat: 5 + R() * 2 }));
  const M = new THREE.Matrix4(), W = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), one = new THREE.Vector3(1.25, 1.25, 1.25), at = new THREE.Vector3();
  const update = t => {
    birds.forEach((b, i) => {
      const a = b.a + b.v * t, dir = Math.sign(b.v); at.set(b.x + Math.cos(a) * b.r, b.h + Math.sin(t * 0.4 + i) * 1.3, b.z + Math.sin(a) * b.r * 0.8);
      M.compose(at, q.setFromEuler(e.set(0, -a + (dir > 0 ? 0 : Math.PI), dir * 0.42)), one); meshes[0].setMatrixAt(i, M);
      const beating = Math.max(0, Math.sin(t * 0.55 + i * 2.1)), f = Math.sin(t * b.beat + i) * 0.62 * beating + 0.12;
      for (const s of [1, -1]) { W.makeRotationZ(s * f).premultiply(M); meshes[s > 0 ? 1 : 2].setMatrixAt(i, W); }
    });
    for (const m of meshes) m.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { update };
}

export function buildGrowth(w) {
  const g = new THREE.Group(); g.name = 'growth'; g.userData.noMerge = true; g.userData.phys = 'ambient';
  if (w.t4) grass(w, g);
  g.userData.movers = [gulls(w, g)];
  g.userData.colliders = [];
  return g;
}
