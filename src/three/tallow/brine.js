/**
 * tallow/brine.js — the evaporation ponds' sheet: brine going down to salt, one surface from the bank to the middle.
 *
 * The salt's scan is under all of it. A field of the distance from the bank and slow noise says how deep the brine stands: dry crust at the
 * bank, a dark wet hand's breadth where it soaks in, a pale shallow over the salt, and the pond's own colour where it is deep, with rafts of
 * crystal floating on it. What is brine is smooth and lies level, so it takes the sky.
 * The mesh gives `uv.x`, 0 in the middle to 1 at the bank.
 */

import { addPatch, sharedUniforms } from '../gpu/patch.js';
import { weatherNoise } from '../gpu/tsl-lib.js';
import { Color } from 'three';
import { vec2, vec3, vec4, float, uv, uniform, positionWorld, mix, smoothstep, normalize, cameraViewMatrix, clamp } from 'three/tsl';

/** Stand brine on a material already in the `salt` skin. `tint` the colour of its depth (sRGB hex). */
export function floodWithBrine(mat, tint) {
  const { U, share } = sharedUniforms('tallow-brine', [tint], () => ({ tint: uniform(new Color(tint)) }));
  // What the pixel map and the light bake take it for: mostly the brine, some of the salt showing.
  mat.userData.skinMean = new Color(mat.userData.skinMean ?? 0xffffff).lerp(new Color(tint), 0.65).getHex();
  let S = null;
  const at = () => S || (S = (() => {
    const P = positionWorld.xz;
    const n = weatherNoise(P.mul(0.55)).mul(0.55).add(weatherNoise(P.mul(1.9).add(7.0)).mul(0.3)).add(weatherNoise(P.mul(6.3).add(3.0)).mul(0.15)).toVar('brN');
    const depth = float(0.86).sub(uv().x).add(n.sub(0.5).mul(0.3)).toVar('brD');      // 0 at the water's edge, up to ~0.9
    const raft = smoothstep(0.66, 0.74, weatherNoise(P.mul(0.9).add(21.0)).mul(0.65).add(weatherNoise(P.mul(4.7)).mul(0.35))).mul(smoothstep(0.55, 0.1, depth));
    const wet = smoothstep(0.0, 0.02, depth).mul(float(1.0).sub(raft)).toVar('brW');
    return { P, depth, wet, damp: smoothstep(-0.1, 0.0, depth) };
  })());
  return addPatch(mat, {
    key: 'tallow-brine-v1',
    share,
    setup() { S = null; },
    color(c) {
      const { depth, wet, damp } = at();
      const soaked = c.rgb.mul(mix(vec3(1.0), vec3(0.62, 0.57, 0.5), damp));
      // The salt under it, seen through more and more of it.
      const seen = mix(c.rgb.mul(vec3(0.72, 0.74, 0.7)), U.tint, clamp(depth.mul(2.6).add(0.2), 0.0, 0.92));
      return vec4(mix(soaked, seen, wet), c.a);
    },
    roughness: r => { const { wet, damp } = at(); return mix(mix(r, 0.45, damp), 0.05, wet); },
    normal: n => {
      const { P, wet } = at();
      const w = vec2(weatherNoise(P.mul(2.3)).sub(0.5), weatherNoise(P.mul(2.3).add(31.0)).sub(0.5)).mul(0.012);
      return normalize(mix(n, cameraViewMatrix.mul(vec4(normalize(vec3(w.x, 1.0, w.y)), 0.0)).xyz, wet));
    }
  });
}
