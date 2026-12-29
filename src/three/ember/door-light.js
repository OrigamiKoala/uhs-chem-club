/**
 * ember/door-light.js — the daylight a gallery's mouth lets in.
 *
 * Every gallery is a room with one wall partly open to the road. The cover mask (`lib/cover.js`) keeps the sky's own light out of it, evenly;
 * what really comes in through a doorway falls off with distance and with how squarely a surface faces the opening, and that is what gives a
 * room its shape. So the openings of the room the player is in (or nearest) are lit as what they are: rectangles of sky, each taken as four
 * panes, over whatever faces them inside the room. What bounces round the room is a small even share of the same light.
 */

import * as THREE from 'three';
import { Fn, If, uniform, uniformArray, renderGroup, positionWorld, vec3, float, dot, max, normalize, diffuseColor, step } from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { surfaceNormalWorld } from '../gpu/tsl-lib.js';

const HEAD = 4.2, PANES = 4;
const U = {
  lo: uniform(new THREE.Vector3(0, -99, 0)), hi: uniform(new THREE.Vector3(0, -99, 0)),
  pane: uniformArray(Array.from({ length: PANES }, () => new THREE.Vector4()), 'vec4').setGroup(renderGroup),   // centre x, centre y, z of the opening's plane, area
  sky: uniform(new THREE.Color(0.95, 0.90, 0.84)), fill: uniform(0.045)
};
let at = null;

/** Point the light at the openings of the room nearest (x, y, z). */
export function aimDoorLight(rooms, p) {
  let best = null, d = 1e9;
  for (const r of rooms) {
    const q = r.rect, k = Math.hypot(Math.max(q.minX - p.x, 0, p.x - q.maxX), Math.max(q.minZ - p.z, 0, p.z - q.maxZ)) + 2 * Math.max(0, Math.abs(p.y - 1.6 - r.floor) - 2);
    if (k < d) { d = k; best = r; }
  }
  if (!best || best === at) return;
  at = best;
  const q = best.rect, f = best.floor;
  U.lo.value.set(q.minX - 0.1, f - 0.3, q.minZ - 0.1); U.hi.value.set(q.maxX + 0.1, f + 9.4, q.maxZ + 0.1);
  const cuts = [best.door, best.bay].filter(Boolean), panes = [];
  const n = cuts.length === 2 ? 2 : PANES;
  for (const [a, b] of cuts) for (let i = 0; i < n; i++) panes.push([a + (b - a) * (i + 0.5) / n, f + HEAD / 2, q.minZ, (b - a) / n * HEAD]);
  panes.forEach((v, i) => U.pane.array[i].set(...v));
}

export function applyDoorLight(mat) {
  if (!mat || mat.userData.doorLight || !mat.isMeshStandardMaterial || mat.transparent) return;
  mat.userData.doorLight = true;
  addPatch(mat, {
    key: 'ember-door', share: '',
    emissive: e => e.add(Fn(() => {
      const P = positionWorld, sum = vec3(0.0).toVar();
      const inside = step(U.lo.x, P.x).mul(step(P.x, U.hi.x)).mul(step(U.lo.z, P.z)).mul(step(P.z, U.hi.z)).mul(step(U.lo.y, P.y)).mul(step(P.y, U.hi.y));
      If(inside.greaterThan(0.5), () => {
        const N = surfaceNormalWorld(), k = float(0.0).toVar();
        for (let i = 0; i < PANES; i++) {
          const v = U.pane.element(i), to = vec3(v.x, v.y, v.z).sub(P), d2 = dot(to, to), L = normalize(to);
          k.addAssign(v.w.mul(max(dot(N, L), 0.0)).mul(max(L.z.negate(), 0.0)).div(d2.mul(Math.PI).add(v.w)));
        }
        sum.assign(diffuseColor.rgb.mul(U.sky).mul(k.add(U.fill)));
      });
      return sum;
    })())
  });
}
