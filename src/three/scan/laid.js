/**
 * scan/laid.js — a rock's photograph laid from the world: a picture's colour and relief at `P` (metres) on a face looking along `n`, read down the two axes
 * it faces most, so there is no seam where a wall turns. `dx`, `dy` are P's screen derivatives. The picture's `_n` holds the relief in R and G and one more
 * number in B (roughness, or height).
 */

import { If, float, vec3, texture, abs, min, max } from 'three/tsl';

// How much of the least of the three is taken off each, and a little more. All of it may never go: a face turned alike to all three axes would be left with
// nothing and be drawn black (`laidWeights` is the same sum in numbers; `verify:cinderhalo` asks it of such a face).
const LEAST = 0.8, TRIM = 0.012;
export const laidWeights = n => { const a = n.map(v => v ** 4), l = Math.min(...a), w = a.map(v => Math.max(v - l * LEAST - TRIM, 0)), sum = Math.max(1e-4, w[0] + w[1] + w[2]); return w.map(v => v / sum); };

export const laidOn = picture => function laid(name, P, n, per, dx, dy) {
  const C = texture(picture(`${name}_c`)), N = texture(picture(`${name}_n`)), A = abs(n);
  const w3 = A.mul(A).mul(A).mul(A).toVar(), least = min(w3.x, min(w3.y, w3.z)); w3.assign(max(w3.sub(least.mul(LEAST)).sub(TRIM), 0.0)); w3.divAssign(w3.x.add(w3.y).add(w3.z).max(1e-4));
  const c = vec3(0.0).toVar(), t = vec3(0.0).toVar(), b = float(0.0).toVar();
  const take = (w, uvOf, along) => If(w.greaterThan(0.01), () => {
    const u = uvOf(P).mul(per), gx = uvOf(dx).mul(per), gy = uvOf(dy).mul(per), q = N.sample(u).grad(gx, gy).rgb.toVar(), s = q.xy.mul(2.0).sub(1.0);
    c.addAssign(C.sample(u).grad(gx, gy).rgb.mul(w)); t.addAssign(along(s).mul(w)); b.addAssign(q.b.mul(w));
  });
  take(w3.x, p => p.zy, s => vec3(0.0, s.y, s.x));
  take(w3.y, p => p.xz, s => vec3(s.x, 0.0, s.y.negate()));
  take(w3.z, p => p.xy, s => vec3(s.x, s.y, 0.0));
  return { c, t, b };
};
