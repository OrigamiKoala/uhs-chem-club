/**
 * tallow/rock.js — the rock of the islands out on the pan, from a scanned cliff face.
 *
 * An island is seen from 150 to 500 m, so the scan is laid large and at two sizes that do not divide (13 m and 47 m): the small one is the
 * jointing, the large one the buttresses and gullies the mesh is too coarse to carry. Its colour is only a grain round its own mean; the
 * colour itself comes from the beds (`surfaces.js` createTallowStrataTexture) by altitude, as it does on a real mesa, with the beds'
 * contacts wandering and the talus under the cliff its own mixed grey. Salt lies on whatever faces up and climbs the foot.
 */

import * as THREE from 'three';
import {
  float, vec2, vec3, vec4, texture, uniform, positionWorld, normalize, smoothstep, mix, abs, dot, pow, clamp, cameraViewMatrix
} from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { surfaceNormalWorld, weatherNoise } from '../gpu/tsl-lib.js';
import { STRATA_Y0, STRATA_SPAN } from '../erebus/rocks.js';
import { picture } from './pictures.js';

const MEAN = new THREE.Color(0x9f8e7c);

/** @param {{ strata: THREE.Texture, small?: number, large?: number, bump?: number }} o  small, large — metres one tile covers */
export function tallowRockMaterial({ strata, small = 13, large = 47, bump = 1.5 }) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94, metalness: 0 });
  const C = texture(picture('cliff_c')), NR = texture(picture('cliff_n')), B = texture(strata), S = texture(picture('salt_c'));
  const kS = uniform(1 / small), kL = uniform(1 / large), kB = uniform(bump);
  let st = null;
  const at = () => st || (st = (() => {
    const P = positionWorld, N = normalize(surfaceNormalWorld()).toVar('trN');
    const w0 = pow(abs(N), vec3(5.0)), w = w0.div(dot(w0, vec3(1.0))).toVar('trW');
    const tri = (T, k) => T.sample(P.zy.mul(k)).rgb.mul(w.x).add(T.sample(P.xz.mul(k)).rgb.mul(w.y)).add(T.sample(P.xy.mul(k)).rgb.mul(w.z));
    const mean = dot(vec3(MEAN.r, MEAN.g, MEAN.b), vec3(1 / 3));
    const near = dot(tri(C, kS), vec3(1 / 3)).div(mean).toVar('trA');
    const far = dot(tri(C, kL), vec3(1 / 3)).div(mean).toVar('trB');
    const m = weatherNoise(P.xz.div(29.0).add(P.y.div(41.0))).toVar('trM');
    // Scree under the cliff: what is neither wall nor top.
    const talus = smoothstep(0.38, 0.62, N.y).toVar('trT');
    const salt = clamp(smoothstep(0.72, 0.9, N.y.add(m.sub(0.5).mul(0.3)).add(near.sub(1.0).mul(-0.16))).mul(0.85)
      .add(talus.mul(smoothstep(0.55, 0.8, m.add(far.sub(1.0).mul(-0.3)))).mul(0.5)), 0.0, 1.0).toVar('trS');
    return { P, N, w, near, far, m, talus, salt };
  })());
  return addPatch(mat, {
    key: 'tallow-rock-v1',
    setup() { st = null; },
    color(c) {
      const { P, near, far, m, talus, salt } = at();
      const yb = P.y.add(m.sub(0.5).mul(1.6)).add(far.sub(1.0).mul(2.0));
      const bed = B.sample(vec2(0.5, yb.sub(STRATA_Y0).div(STRATA_SPAN))).rgb;
      const face = bed.mul(vec3(0.74, 0.68, 0.6));
      const scree = vec3(0.36, 0.32, 0.27).mul(m.mul(0.35).add(0.85));
      const rgb = mix(face, scree, talus.mul(0.75)).mul(near.mul(0.75).add(0.25)).mul(far.mul(0.8).add(0.2)).toVar();
      rgb.assign(mix(rgb, S.sample(P.xz.div(3.1)).rgb.mul(0.92), salt));
      return vec4(c.rgb.mul(rgb), c.a);
    },
    normal: n => {
      const { P, w, salt } = at();
      const tri = k => {
        const f = uv => NR.sample(uv.mul(k)).xy.mul(2.0).sub(1.0);
        const x = f(P.zy), y = f(P.xz), z = f(P.xy);
        return vec3(0.0, x.y, x.x).mul(w.x).add(vec3(y.x, 0.0, y.y).mul(w.y)).add(vec3(z.x, z.y, 0.0).mul(w.z));
      };
      const along = tri(kS).add(tri(kL).mul(1.3)).mul(kB).mul(float(1.0).sub(salt.mul(0.7)));
      return normalize(n.add(cameraViewMatrix.mul(vec4(along, 0.0)).xyz));
    }
  });
}
