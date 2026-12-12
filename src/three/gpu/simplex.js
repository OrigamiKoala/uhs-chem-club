/**
 * gpu/simplex.js — 3D simplex noise (Ashima Arts / Stefan Gustavson, MIT) and its fbm and ridged sums, in TSL.
 *
 * A line-for-line port of the GLSL `snoise`, `fbm` and `ridged` the planets used (celestial.js), so a body keeps
 * its continents. Each is a real shader function (`setLayout`), so a surface that calls it many times does not
 * inline it many times.
 */

import {
  Fn, float, vec2, vec3, vec4, floor, dot, step, min, max, abs, Loop, If, Break, int
} from 'three/tsl';

const mod289v3 = x => x.sub(floor(x.mul(1.0 / 289.0)).mul(289.0));
const mod289v4 = x => x.sub(floor(x.mul(1.0 / 289.0)).mul(289.0));
const permute = x => mod289v4(x.mul(34.0).add(10.0).mul(x));
const taylorInvSqrt = r => float(1.79284291400159).sub(r.mul(0.85373472095314));

// ns = n_ * D.wyz - D.xzx with n_ = 1/7 and D = (0, 0.5, 1, 2).
const N_ = 0.142857142857;
const NS = [N_ * 2.0 - 0.0, N_ * 0.5 - 1.0, N_ * 1.0 - 0.0];

export const snoise = Fn(([v_immutable]) => {
  const v = vec3(v_immutable);
  const i = floor(v.add(dot(v, vec3(1.0 / 3.0)))).toVar();
  const x0 = v.sub(i).add(dot(i, vec3(1.0 / 6.0))).toVar();
  const g = step(x0.yzx, x0.xyz).toVar();
  const l = vec3(1.0).sub(g).toVar();
  const i1 = min(g.xyz, l.zxy).toVar();
  const i2 = max(g.xyz, l.zxy).toVar();
  const x1 = x0.sub(i1).add(1.0 / 6.0).toVar();
  const x2 = x0.sub(i2).add(1.0 / 3.0).toVar();
  const x3 = x0.sub(0.5).toVar();
  i.assign(mod289v3(i));
  const p = permute(permute(permute(
    i.z.add(vec4(0.0, i1.z, i2.z, 1.0)))
    .add(i.y).add(vec4(0.0, i1.y, i2.y, 1.0)))
    .add(i.x).add(vec4(0.0, i1.x, i2.x, 1.0))).toVar();
  const ns = vec3(NS[0], NS[1], NS[2]);
  const j = p.sub(floor(p.mul(ns.z.mul(ns.z))).mul(49.0)).toVar();
  const x_ = floor(j.mul(ns.z)).toVar();
  const y_ = floor(j.sub(x_.mul(7.0))).toVar();
  const x = x_.mul(ns.x).add(ns.y).toVar();
  const y = y_.mul(ns.x).add(ns.y).toVar();
  const h = vec4(1.0).sub(abs(x)).sub(abs(y)).toVar();
  const b0 = vec4(x.xy, y.xy).toVar();
  const b1 = vec4(x.zw, y.zw).toVar();
  const s0 = floor(b0).mul(2.0).add(1.0).toVar();
  const s1 = floor(b1).mul(2.0).add(1.0).toVar();
  const sh = step(h, vec4(0.0)).negate().toVar();
  const a0 = b0.xzyw.add(s0.xzyw.mul(sh.xxyy)).toVar();
  const a1 = b1.xzyw.add(s1.xzyw.mul(sh.zzww)).toVar();
  const p0 = vec3(a0.xy, h.x).toVar();
  const p1 = vec3(a0.zw, h.y).toVar();
  const p2 = vec3(a1.xy, h.z).toVar();
  const p3 = vec3(a1.zw, h.w).toVar();
  const norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3))).toVar();
  p0.mulAssign(norm.x);
  p1.mulAssign(norm.y);
  p2.mulAssign(norm.z);
  p3.mulAssign(norm.w);
  const m = max(vec4(0.5).sub(vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3))), 0.0).toVar();
  m.assign(m.mul(m));
  return float(105.0).mul(dot(m.mul(m), vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3))));
}).setLayout({ name: 'snoise', type: 'float', inputs: [{ name: 'v', type: 'vec3' }] });

const fbmCache = new Map();
const ridgedCache = new Map();

/** `fbm(p, octaves)`: amp 0.5 halving, p = p * 2.03 + (17.1, 9.7, 3.3). One shader function per octave count. */
export function fbm3(p, octaves) {
  octaves = Math.min(octaves, 8);
  let f = fbmCache.get(octaves);
  if (!f) {
    f = Fn(([p_immutable]) => {
      const q = vec3(p_immutable).toVar();
      const sum = float(0.0).toVar();
      const amp = float(0.5).toVar();
      Loop(octaves, () => {
        sum.addAssign(amp.mul(snoise(q)));
        q.assign(q.mul(2.03).add(vec3(17.1, 9.7, 3.3)));
        amp.mulAssign(0.5);
      });
      return sum;
    }).setLayout({ name: `fbm${octaves}`, type: 'float', inputs: [{ name: 'p', type: 'vec3' }] });
    fbmCache.set(octaves, f);
  }
  return f(p);
}

/** `ridged(p, octaves)`: sum of amp * (1 - |snoise|), p = p * 2.07 + (5.3, 11.9, 7.1). */
export function ridged3(p, octaves) {
  octaves = Math.min(octaves, 8);
  let f = ridgedCache.get(octaves);
  if (!f) {
    f = Fn(([p_immutable]) => {
      const q = vec3(p_immutable).toVar();
      const sum = float(0.0).toVar();
      const amp = float(0.5).toVar();
      Loop(octaves, () => {
        sum.addAssign(amp.mul(float(1.0).sub(abs(snoise(q)))));
        q.assign(q.mul(2.07).add(vec3(5.3, 11.9, 7.1)));
        amp.mulAssign(0.5);
      });
      return sum;
    }).setLayout({ name: `ridged${octaves}`, type: 'float', inputs: [{ name: 'p', type: 'vec3' }] });
    ridgedCache.set(octaves, f);
  }
  return f(p);
}

export { vec2, If, Break, int };
