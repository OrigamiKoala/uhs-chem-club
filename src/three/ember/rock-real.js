/**
 * ember/rock-real.js — scanned rock: the cliff faces along the roads (their own pictures, laid by the scan's own uv) and the fallen blocks
 * (the flows' jointed rock, read along all three axes). Both take what the ground beside them has (`ground-real.js`): grain a hand's length
 * across that the pictures are too coarse to hold, ash on whatever faces up, a red-baked band at the foot of the flow, the lake's light.
 */

import * as THREE from 'three';
import {
  float, vec2, vec3, vec4, texture, uniform, uv, positionWorld, cameraPosition, cameraViewMatrix, normalize, length, smoothstep, mix, abs, dot, pow, clamp, normalViewGeometry
} from 'three/tsl';
import { addPatch, sharedUniforms } from '../gpu/patch.js';
import { surfaceNormalWorld, weatherNoise, weatherFbm, perturbNormalFromUv } from '../gpu/tsl-lib.js';
import { picture } from './pictures.js';
import { SKIN_MEAN } from './skin.js';
import { lakeLight } from './ground-real.js';

/** @param {string|null} scan  the scan whose pictures it wears (`cliffa`, `cliffb`, `boulder`), or null for a block */
export function scanRockMaterial(scan, { tint = 0xffffff, ash = 0.8 } = {}) {
  const mat = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.92, metalness: 0 });
  mat.userData.skinMean = SKIN_MEAN[scan || 'rock'];
  const { U, share } = sharedUniforms('ember-rock', [scan || 'block', ash], () => ({
    C: scan ? texture(picture(`${scan}_c`)) : null, N: scan ? texture(picture(`${scan}_n`)) : null,
    R: texture(picture('rock_c')), RN: texture(picture('rock_n')), ash: uniform(ash)
  }));
  let S = null;
  const at = () => S || (S = (() => {
    const P = positionWorld, Ng = surfaceNormalWorld().toVar('rkG'), near = smoothstep(26.0, 5.0, length(P.sub(cameraPosition))).toVar('rkD');
    const k = scan ? 0.62 : 0.33, w0 = pow(abs(Ng), vec3(5.0)), w = w0.div(dot(w0, vec3(1.0))).toVar('rkW');
    const f = (T, a) => T.sample(P[a].mul(k)).rgb;
    const grain = f(U.R, 'zy').mul(w.x).add(f(U.R, 'xz').mul(w.y)).add(f(U.R, 'xy').mul(w.z)).toVar('rkR');
    const x = f(U.RN, 'zy').toVar(), y = f(U.RN, 'xz').toVar(), z = f(U.RN, 'xy').toVar();
    const slope = vec3(0.0, x.y.sub(0.5), x.x.sub(0.5)).mul(w.x).add(vec3(y.x.sub(0.5), 0.0, y.y.sub(0.5)).mul(w.y)).add(vec3(z.x.sub(0.5), z.y.sub(0.5), 0.0).mul(w.z)).mul(2.0);
    const nf = weatherFbm(P.xz.mul(0.55).add(P.y.mul(0.4)).sub(5.0)).toVar('rkF'), nm = weatherFbm(P.xz.mul(0.045).add(11.0)).toVar('rkM');
    let col = grain, N = normalize(Ng.add(slope.mul(1.2))), rough = float(0.88);
    if (scan) {
      const n3 = U.N.sample(uv()).rgb.toVar('rkN3'), t = n3.xy.mul(2.0).sub(1.0);
      const v = perturbNormalFromUv(vec3(t, float(1.0).sub(dot(t, t)).max(0.05).sqrt()), vec2(1.1, 1.1), uv(), normalViewGeometry);
      N = normalize(vec4(v, 0.0).mul(cameraViewMatrix).xyz.add(slope.mul(near.mul(0.75))));
      // The grain round its own mean, close to, where the scan's own texels would show.
      col = U.C.sample(uv()).rgb.mul(mix(1.0, clamp(dot(grain, vec3(1 / 3)).div(0.076), 0.35, 1.9), near.mul(0.75)));
      rough = n3.z;
    }
    const NN = N.toVar('rkN');
    const flow = P.y.add(nf.sub(0.5).mul(1.3)).add(nm.mul(2.0)).div(6.0).fract();
    const red = smoothstep(0.20, 0.03, flow).add(smoothstep(0.90, 0.985, flow)).mul(0.6).mul(smoothstep(0.3, 0.6, nm)).add(smoothstep(0.55, 0.75, nm).mul(0.35));
    const settle = smoothstep(0.62, 0.92, mix(NN.y, Ng.y, 0.5).add(nf.sub(0.5).mul(0.35))).mul(U.ash).toVar('rkA');
    const c = mix(col.mul(mix(vec3(1.0), vec3(1.32, 0.98, 0.82), clamp(red, 0.0, 1.0))).mul(nf.mul(0.6).add(1.0)), vec3(0.098, 0.084, 0.074).mul(nf.mul(0.7).add(0.65)), settle);
    return { c: c.toVar('rkC'), N: NN, rough: mix(rough, 0.95, settle), P };
  })());
  return addPatch(mat, {
    key: `ember-rock:${scan ? 'scan' : 'block'}`, share,
    setup() { S = null; },
    color: c => vec4(c.rgb.mul(at().c), c.a),
    roughness: () => at().rough,
    emissive: e => e.add(lakeLight(at().P, at().N).mul(at().c)),
    normal: () => normalize(cameraViewMatrix.mul(vec4(at().N, 0.0)).xyz),
    indirect: () => ({ specular: float(0.6) })
  });
}
