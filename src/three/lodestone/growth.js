/**
 * lodestone/growth.js — What lives in the canyon: tussock grass, quiver trees, dead wood brought down by floods.
 *
 * Grass grows where a little water gets: along the feet of the walls, thick at the seep's bend, on the ledges, thinly over the tableland. The tussocks are crossed
 * cards of a photographed tuft, one mesh to a square of 80 m; the trees and the wood are scans. All of it is `phys: 'ambient'`.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cameraViewMatrix, dFdx, dFdy, dot, length, log2, max, normalize, select, sin, uv, vec3, vec4 } from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { picture, pieceGeometry } from './pictures.js';
import { lsSkyUniforms, LODESTONE_SUN } from './atmosphere.js';
import { rng } from '../mirrowen/kit.js';
import { kit } from '../lib/lite.js';
import { makeDrawnHeight } from './terrain.js';
import { PAD, fbm } from './canyon-plan.js';
import { structure } from './build.js';

function grassMaterial() {
  const m = new THREE.MeshStandardMaterial({ map: picture('verdigris:plants'), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.8, metalness: 0 }), L = vec3(LODESTONE_SUN.x, LODESTONE_SUN.y, LODESTONE_SUN.z);
  addPatch(m, {
    key: 'ls-grass', share: 'plants',
    // The sheet is held as it is stored, so it is taken out of its curve here. A cut-out thins as its picture shrinks: its alpha is raised by how many levels down it is read.
    color: c => { const q = uv().mul(2048), lod = max(log2(max(length(dFdx(q)), length(dFdy(q)))), 0.0), k = c.rgb.mul(c.rgb).mul(0.9), g = dot(k, vec3(0.35, 0.5, 0.15)); return vec4(vec3(g).mul(vec3(1.55, 1.12, 0.62)).mul(0.58).add(k.mul(0.25)), c.a.mul(lod.mul(0.45).add(1.0))); },
    position: p => { const h = max(uv().y, 0.0).mul(4.0), t = lsSkyUniforms.uLsTime; return p.add(vec3(sin(t.mul(1.3).add(p.x.mul(1.7)).add(p.z)).mul(0.035), 0, sin(t.mul(1.7).add(p.z.mul(1.9))).mul(0.03)).mul(h)); },
    normal: n => { const l = cameraViewMatrix.mul(vec4(L, 0)).xyz, u = cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz; return normalize(select(dot(n, l).lessThan(0.0), n.negate(), n).add(u.mul(0.9))); }
  });
  m.name = 'ls:grass'; return m;
}
/** Three cards crossed, each leaning out a little, one of the sheet's four tufts. */
function tussock(kind) {
  const P = [], U = [], N = [], I = [], u0 = kind * 0.25 + 0.004, u1 = (kind + 1) * 0.25 - 0.004;
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4 + 0.2, c = Math.cos(a), s = Math.sin(a), lean = k % 2 ? 0.16 : -0.12, i = P.length / 3; for (const [x, y, u, v] of [[-0.5, 0, u0, 0.003], [0.5, 0, u1, 0.003], [0.5, 0.72, u1, 0.247], [-0.5, 0.72, u0, 0.247]]) { P.push(x * c - s * lean * y, y - 0.03, x * s + c * lean * y); U.push(u, v); N.push(-s, 0.3, c); } I.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
/** Dead wood and a stone or two where a flood dropped them, by the foot of a wall: [x, z, piece, scale, turn]. */
const DRIFT = [[-14.6, 58, 'deadtrunk', 1.5, 0.4], [33, 15.5, 'branches', 1.2, 2.0], [31.7, 27.4, 'deadtrunk', 1.5, 0.1], [-37.6, -20, 'branches', 1.4, 0.7], [18.0, -36, 'deadtrunk', 1.4, 2.6], [40.4, 23, 'branches', 1.1, 1.1], [-29.8, -11.5, 'deadbranch', 2.2, 0.4], [20, 43.8, 'branches', 1.2, 0.2], [2, 77.8, 'deadtrunk', 1.5, 1.9]];
/** Quiver trees on the tableland and at the rims: [x, z, height]. */
const TREES = [[42.5, 47.2, 3.6], [71, 46.5, 4.2], [98.5, 63, 3.8], [97.5, 86, 3.2], [80, 99.5, 4.4], [59.5, 100, 3.0], [27, 82.5, 2.6], [-28, 58, 3.4], [-1.5, 55, 3.2], [23.5, 25, 3.6], [47, 22, 3.4], [-22, 12, 3.8], [3, -14, 3.0], [27, -14, 3.6], [-46, -26, 3.4], [4, -38, 3.0], [30, -40, 3.8], [41, -62, 4.0], [38, -84, 3.4], [103, 40, 4.6], [88, 38, 3.0], [-25, 41, 2.8]];

const SQUARE = 80;
let nth = 0;
export function buildGrowth(w) {
  const { ctx, field, plan, probe } = w, r = rng(171), drawn = makeDrawnHeight(field, plan), cells = new Map(), mat = w.own(grassMaterial()), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const put = (x, y, z, s) => { const k = `${Math.floor((x + 400) / SQUARE)},${Math.floor((z + 400) / SQUARE)}`, kind = r() * 4 | 0; if (!cells.has(k)) cells.set(k, []); const q = M4.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set((r() - 0.5) * 0.3, r() * 6.3, (r() - 0.5) * 0.3)), new THREE.Vector3(s, s * (0.8 + r() * 0.5), s)).clone(); if (!kit.lite || nth++ % 2) cells.get(k).push([kind, q]); };
  // The feet of the walls.
  for (const loop of plan.edgeLoops()) for (let i = 0; i < loop.length; i++) {
    const [ax, az] = loop[i]; for (let k = 0; k < 2; k++) { const a = r() * 6.3, o = r() * r() * 1.1, x = ax + Math.cos(a) * o, z = az + Math.sin(a) * o, d = plan.sample(x, z), wet = Math.exp(-Math.hypot(x - 46, z - 38) / 14); if (d.depth < 0.05 || !/^(run|hollow|pothole)/.test(d.shape) || r() > (fbm(x * 0.1, z * 0.1, 411, 2) - 0.46) * 2.4 + wet * 0.7 || Math.hypot(x - PAD[0], z - PAD[1]) < 11) continue; put(x, field.height(x, z), z, d.depth > 0.12 ? 0.22 + r() * 0.08 : 0.4 + r() * 0.5 + wet * 0.25); }   // out on the walk only the short ones
  }
  // Ledges: a ray straight down from over a wall's lip finds one.
  if (probe.down) for (let i = 0; i < 700; i++) { const x = -50 + r() * 150, z = -92 + r() * 190, d = plan.sample(x, z).depth; if (d > -0.8 || d < -9) continue; const y = probe.down(x, plan.tableland(x, z) + 6, z); if (y !== null && y > plan.sample(x, z).floor + 3) put(x, y, z, 0.3 + r() * 0.45); }
  // The tableland, thinner as it goes.
  for (let i = 0; i < 5200; i++) { const a = r() * 6.3, R = 20 + 200 * Math.pow(r(), 0.75), x = 20 + Math.cos(a) * R, z = 15 + Math.sin(a) * R, d = plan.sample(x, z).depth; if (d > -9.6 || fbm(x * 0.045, z * 0.045, 421, 3) < 0.47) continue; put(x, drawn(x, z), z, 0.45 + r() * 0.65); }
  // A square's tussocks are one mesh: eight triangles each, so there is nothing to win by instancing them.
  const g = new THREE.Group(); g.name = 'grass'; g.userData.phys = 'ambient'; g.userData.noMerge = true; const tufts = [0, 1, 2, 3].map(tussock);
  for (const [k, list] of cells) {
    if (!list.length) continue;
    const geo = w.own(mergeGeometries(list.map(([kind, q]) => tufts[kind].clone().applyMatrix4(q)))), m = new THREE.Mesh(geo, mat); m.name = `grass@${k}`; m.receiveShadow = ctx.t4;
    Object.assign(m.userData, { phys: 'ambient', noMerge: true, noBake: true }); g.add(m);
  }
  const wood = structure(ctx, 'dead-wood', F => { for (const [x, z, n, s, t] of DRIFT) F.put(n, x, field.height(x, z) - 0.03, z, t, { scale: s, tilt: /trunk/.test(n) ? [1.45, 0.1] : null }); }, { phys: 'ambient', seed: 173, colliders: DRIFT.filter(d => d[2] === 'deadtrunk').map(([x, z]) => ({ x, z, r: 0.45 })) });
  // None is nearer the walk than eight metres, so each is thinned. A quiver tree: the scanned trunk, forked, a head of the scanned leaves on every fork.
  const trees = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([e, n]) => structure(ctx, `quiver-trees-${e}${n}`, F => {
    for (const [x, z, h] of TREES.filter(t => (t[0] > 32 ? 1 : 0) === e && (t[1] > 30 ? 1 : 0) === n)) {
      const s = h / 4.3, y = (probe.down?.(x, plan.tableland(x, z) + 8, z) ?? drawn(x, z)) - 0.15; F.at(x, y, z, r() * 6.3, () => {
        const trunk = pieceGeometry('trunk', 0.13); trunk.scale(s * 1.15, s, s * 1.15); F.add('wild', trunk); const n = 5 + (r() * 3 | 0);
        for (let i = 0; i < n; i++) { const a = i / n * 6.3 + r() * 0.5, l = 0.55 + r() * 0.45; F.turned(0, 2.25 * s, 0, 0, a, 0, () => F.turned(0, 0, 0, 0.45 + r() * 0.3, 0, 0, () => { const b = pieceGeometry('trunk', 0.24); b.scale(s * 0.42, s * 0.52 * l, s * 0.42); F.add('wild', b); F.turned(0, 1.18 * s * l, 0, -0.35, 0, 0, () => { for (let k = 0; k < 2; k++) { const f = pieceGeometry('leaf', 0.085); f.scale(s * 0.95, s * 1.05, s * 0.95); f.rotateY(k * 1.7 + a); f.translate(0, -0.1 * s, 0); F.add('wild', f); } }); })); }
      });
    }
  }, { phys: 'ambient', seed: 175, own: true }));
  return [g, wood, ...trees];
}
