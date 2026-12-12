/**
 * air-fx.js — the two air effects several worlds share, as node materials.
 *
 *  - GROUND STREAMS: grit or salt blown over the ground in ribbons, gated by gusts that run downwind; a sheet laid
 *    just over the surface, drawn only between a few metres and a few tens of metres from the eye.
 *  - SMOKE PUFFS: point sprites that grow as they age, lit on one side, fading into the haze with distance.
 *
 * Each world gives its own numbers (they were tuned per world and are kept exactly).
 */

import { NodeMaterial } from 'three/webgpu';
import {
  Fn, Loop, float, vec2, vec4, varying, max, mix, exp, smoothstep, distance, dot, floor, fract,
  sin, normalize, positionWorld, cameraPosition, cameraViewMatrix, modelViewMatrix, cameraProjectionMatrix
} from 'three/tsl';
import { pointAttribute, pointClip, pointCoord } from './points.js';

const fxHash = Fn(([p]) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453)))
  .setLayout({ name: 'fxHash', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });
const fxNoise = Fn(([p_immutable]) => {
  const p = vec2(p_immutable);
  const i = floor(p);
  const f0 = fract(p);
  const f = f0.mul(f0).mul(f0.mul(-2.0).add(3.0));
  return mix(mix(fxHash(i), fxHash(i.add(vec2(1, 0))), f.x), mix(fxHash(i.add(vec2(0, 1))), fxHash(i.add(vec2(1, 1))), f.x), f.y);
}).setLayout({ name: 'fxNoise', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });
const fxFbm = Fn(([p_immutable]) => {
  const p = vec2(p_immutable).toVar();
  const s = float(0.0).toVar();
  const a = float(0.5).toVar();
  Loop(4, () => { s.addAssign(a.mul(fxNoise(p))); p.assign(p.mul(2.03).add(7.1)); a.mulAssign(0.5); });
  return s;
}).setLayout({ name: 'fxFbm', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });

/**
 * The ground-stream sheet's material.
 *
 * @param {object} U uniform nodes: uTime, uWind (vec2), uColor, uStrength, and with `pit` uPit (minX, maxX, minZ, maxZ)
 * @param {object} o the world's tuning
 *   reach  [n0, n1, f0, f1]: fades in over n0..n1 m from the eye and out over f0..f1
 *   gust   [sx, sz, vx, vz]: the gust field's scale along/across the wind and its drift speeds
 *   gate   [a, b]: gust strength that opens the ribbons
 *   snake  [sx, sz, v]: the ribbons' meander
 *   rib    [sx, sz, v]: the ribbons themselves
 *   edge   [a, b]: the ribbons' edge
 *   pit    true to leave the uPit rectangle bare
 */
export function groundStreamMaterial(U, { reach, gust, gate, snake, rib, edge, pit = false }) {
  const mat = new NodeMaterial();
  Object.assign(mat, {
    name: 'ground-streams', transparent: true, depthWrite: false, fog: false, lights: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4
  });
  mat.fragmentNode = Fn(() => {
    const vW = positionWorld;
    // Cheapest tests first: distance, then the open pit, then one gust fbm.
    const d = distance(vW, cameraPosition).toVar();
    const k = smoothstep(reach[0], reach[1], d).mul(float(1.0).sub(smoothstep(reach[2], reach[3], d))).toVar();
    k.lessThanEqual(0.0).discard();
    if (pit) vW.x.greaterThan(U.uPit.x).and(vW.x.lessThan(U.uPit.y)).and(vW.z.greaterThan(U.uPit.z)).and(vW.z.lessThan(U.uPit.w)).discard();
    const perp = vec2(U.uWind.y.negate(), U.uWind.x);
    const q = vec2(dot(vW.xz, U.uWind), dot(vW.xz, perp)).toVar();
    // Gusts: patches a few tens of metres across where the wind is up, running downwind through the ribbons.
    const g = fxFbm(vec2(q.x.mul(gust[0]).sub(U.uTime.mul(gust[2])), q.y.mul(gust[1]).add(U.uTime.mul(gust[3]))));
    const open = smoothstep(gate[0], gate[1], g).toVar();
    open.lessThanEqual(0.0).discard();
    // Ribbons: long along the wind, thin across it, racing downwind.
    const sn = fxFbm(vec2(q.x.mul(snake[0]).sub(U.uTime.mul(snake[2])), q.y.mul(snake[1]))).mul(3.0);
    const r = fxFbm(vec2(q.x.mul(rib[0]).sub(U.uTime.mul(rib[2])), q.y.mul(rib[1]).add(sn)));
    const a = smoothstep(edge[0], edge[1], r).mul(open).mul(k);
    return vec4(U.uColor, a.mul(U.uStrength));
  })();
  return mat;
}

/**
 * A smoke-puff point-sprite material. Per point: `position`, `aAge` (0..1), `aSize`; the sprite is
 * `aSize * (grow[0] + grow[1] * age) * proj[1][1] * uViewH / 2 / depth` pixels across, as the GLSL drew it.
 *
 * @param {object} P uniform nodes: uPuff (texture), uViewH, uShade, uLit, uHaze, and uSun when `shade` uses it
 * @param {object} o
 *   grow   [a, b]
 *   shade  ({ pc, age, dist, sunScr }) => { color, alpha }: the world's own lighting of a puff. `pc` is
 *          gl_PointCoord, `sunScr` the sun's direction on screen (only if P.uSun is given).
 */
export function smokePuffMaterial(P, { grow, shade }) {
  const mat = new NodeMaterial();
  Object.assign(mat, { name: 'smoke', transparent: true, depthWrite: false, fog: false, lights: false });
  const center = pointAttribute('position', 'vec3');
  const age = pointAttribute('aAge', 'float');
  const mvz = modelViewMatrix.mul(vec4(center, 1.0)).z.negate();
  const sizePx = pointAttribute('aSize', 'float').mul(age.mul(grow[1]).add(grow[0]))
    .mul(cameraProjectionMatrix.element(1).element(1)).mul(P.uViewH).mul(0.5).div(max(mvz, 1.0));
  mat.vertexNode = pointClip(center, sizePx);
  const vAge = varying(age, 'vAge');
  const vDist = varying(mvz, 'vDist');
  const sunScr = P.uSun ? varying(normalize(cameraViewMatrix.mul(vec4(P.uSun, 0.0)).xyz.xy.add(vec2(1e-4))), 'vSunScr') : null;
  mat.fragmentNode = Fn(() => {
    const pc = pointCoord().toVar();
    const { color, alpha } = shade({ pc, age: vAge, dist: vDist, sunScr, a: P.uPuff.sample(pc).a });
    return vec4(color, alpha);
  })();
  return mat;
}

/** The common puff lighting: lit side `lit`, shaded `uShade`→`uLit`, then haze by distance. */
export const puffColor = (P, lit, age, ageDim, dist, hazeM) => {
  const c = mix(P.uShade, P.uLit, ageDim ? lit.mul(float(1.0).sub(age.mul(ageDim))) : lit).toVar();
  c.assign(mix(c, P.uHaze, float(1.0).sub(exp(dist.negate().div(hazeM)))));
  return c;
};
