/**
 * scan/wear.js — what years out of doors do to a made thing, as one shader patch: it drifts lighter and darker, rust and water run down what stands up
 * (`runs`), the place's own dust lies on what faces up (`dust`).
 *
 * `weathering({ key, dust })`: `key` names the world's shader programs, `dust` is the colour of its dust (a vec3 node, linear).
 */

import { float, vec2, vec4, uniform, positionWorld, abs, mix, smoothstep, select } from 'three/tsl';
import { sharedUniforms, addPatch } from '../gpu/patch.js';
import { surfaceNormalWorld, weatherNoise } from '../gpu/tsl-lib.js';

export function weathering({ key, dust: DUST }) {
  return function applyWear(mat, { drift = 0.12, runs = 0, dust = 0.6 } = {}) {
    if (!mat || mat.userData.weathered) return mat;
    mat.userData.weathered = true;
    const { U: { ud, ur, uk }, share } = sharedUniforms(key, [drift, runs, dust], () => ({ ud: uniform(drift), ur: uniform(runs), uk: uniform(dust) }));
    let S = null;
    const at = () => S || (S = (() => {
      const P = positionWorld, n = surfaceNormalWorld().toVar('weN'), N = abs(n), a = select(N.x.greaterThan(N.z), P.z, P.x).toVar('weA');
      const uvw = select(N.y.greaterThan(0.7), P.xz, vec2(a, P.y)), slow = weatherNoise(uvw.mul(0.21).add(3.1)).toVar(), quick = weatherNoise(uvw.mul(1.3).add(8.4)).toVar();
      const k = slow.mul(0.6).add(quick.mul(0.4)).sub(0.5).mul(1.7).mul(ud).add(1.0).toVar('weK');
      if (runs > 0) k.mulAssign(float(1.0).sub(smoothstep(0.50, 0.92, weatherNoise(vec2(a.mul(3.1), P.y.mul(0.16).add(4.0))).mul(0.65).add(weatherNoise(vec2(a.mul(8.7), P.y.mul(0.3))).mul(0.35))).mul(ur).mul(smoothstep(0.55, 0.3, N.y))));
      const lie = smoothstep(0.50, 0.92, n.y.add(quick.sub(0.5).mul(0.35))).mul(0.85).add(smoothstep(0.55, 0.9, slow).mul(0.16)).mul(uk).toVar('weD');
      return { k, lie, quick };
    })());
    return addPatch(mat, {
      key: `${key}:${runs > 0 ? 1 : 0}`, share,
      setup() { S = null; },
      color: c => { const s = at(); return vec4(mix(c.rgb.mul(s.k), DUST.mul(s.quick.mul(0.4).add(0.8)), s.lie), c.a); },
      roughness: r => mix(r, 0.93, at().lie),
      metalness: q => q.mul(float(1.0).sub(at().lie))
    });
  };
}
