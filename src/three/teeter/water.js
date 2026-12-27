/**
 * teeter/water.js — the brine: a hand deep and nearly still, each pan its own colour by how strong it is, so clear at its edge that the salt shows through.
 *
 * It shows the sky, and on the terrace under the player also what stands round it (`gpu/mirror.js`: one picture, laid at the height of the pans the player looks
 * over; `on` says how much of it is to be believed). `aDeep` on the sheet is the depth at each point and how ripe the brine is; the colour is on the vertices.
 */

import * as THREE from 'three';
import { float, vec2, vec3, vec4, texture, attribute, positionWorld, cameraPosition, cameraViewMatrix, normalize, dot, max, mix, smoothstep, clamp, length, reflect, uniform, exp, abs, renderGroup, uv, normalViewGeometry } from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { weatherNoise, optionalAttribute } from '../gpu/tsl-lib.js';
import { ripples } from '../verdigris/water.js';
import { ttSkyUniforms, skyLight, ttAir } from './atmosphere.js';
import { SALT } from './skin.js';

/** @param {{ mirror?: import('../gpu/mirror.js').LevelMirror|null }} o */
export function brineWater({ mirror = null } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.08, metalness: 0, transparent: true, depthWrite: false, vertexColors: true });
  m.envMapIntensity = 0;
  const wave = texture(ripples()), on = mirror ? mirror.on || (mirror.on = uniform(0).setGroup(renderGroup)) : null;
  let made = null;
  const look = () => made || (made = (() => {
    const P = positionWorld, w = P.xz, t = ttSkyUniforms.uTtTime, V = cameraPosition.sub(P).toVar('brV'), far = length(V).toVar('brF'); V.divAssign(far);
    const D = optionalAttribute('aDeep', 'vec2', vec2(0.14, 0.2)).toVar('brD'), n0 = weatherNoise(w.mul(0.13).add(vec2(t.mul(0.02), 5))).toVar('brN'), n1 = weatherNoise(w.mul(0.9).add(31)).toVar('brM');
    // Breath of wind on it, in patches: most of it lies like glass.
    const gust = smoothstep(0.42, 0.85, n0).mul(0.030).add(0.004), a = wave.sample(w.div(3.7).add(vec2(t.mul(-0.018), t.mul(0.011)))).xy.mul(2).sub(1), b = wave.sample(vec2(w.y.mul(0.8).add(w.x.mul(0.6)), w.y.mul(0.6).sub(w.x.mul(0.8))).div(1.3).add(vec2(t.mul(-0.03), t.mul(0.024)))).xy.mul(2).sub(1);
    const g = a.mul(0.6).add(b.mul(0.4)).mul(gust).div(far.mul(0.02).add(1)).toVar('brG'), n = normalize(vec3(g.x, 1, g.y)).toVar('brU');
    const F = float(0.024).add(float(0.976).mul(float(1).sub(clamp(dot(V, n), 0, 1)).pow(5))).toVar('brR');
    // Salt that has begun to drop floats as thin rafts, drawn in to the edge by the wind.
    const ripe = D.y, raft = smoothstep(0.60, 0.72, weatherNoise(w.mul(0.62).add(17)).mul(0.62).add(weatherNoise(w.mul(3.1).add(3)).mul(0.24)).add(weatherNoise(w.mul(9.0)).mul(0.14)).add(smoothstep(0.07, 0.0, D.x).mul(0.10))).mul(smoothstep(0.52, 0.80, ripe)).mul(0.9).toVar('brC');
    return { P, V, far, g, n, F, raft, deep: D.x, ripe, n0, n1 };
  })());
  addPatch(m, {
    key: `tt-brine:${mirror ? 1 : 0}`, setup() { made = null; },
    // (three multiplies the vertex colour in after: what is written here is a share of it.)
    color: () => {
      const k = look(), clear = float(1).sub(exp(k.deep.mul(-13.0))), over = mix(clear, 1, smoothstep(0.30, 0.04, k.V.y).mul(0.6));
      return vec4(mix(vec3(0.60).mul(k.n0.mul(0.35).add(0.82)).mul(smoothstep(0.0, 0.14, k.deep).mul(-0.35).add(1.15)), SALT.div(max(attribute('color', 'vec3'), 0.12)), k.raft), max(clamp(over, 0.0, 0.93), k.raft.mul(smoothstep(0.0, 0.02, k.deep))));
    },
    roughness: () => mix(float(0.10), float(0.8), look().raft),
    normal: () => normalize(cameraViewMatrix.mul(vec4(look().n, 0)).xyz),
    indirect: () => ({ specular: float(0) }),
    emissive: () => {
      const k = look(), r = reflect(k.V.negate(), k.n), up = normalize(vec3(r.x, max(r.y, 0.03), r.z)), sky = mix(ttAir(up), skyLight(up, 1.5), smoothstep(0.02, 0.16, up.y)).min(2.2);
      const seen = mirror ? mix(sky, mirror.light(vec2(k.g.x.mul(0.6), k.g.y.mul(1.2)), smoothstep(12, 90, k.far).mul(1.2).add(0.2)).min(2.2), on.mul(smoothstep(0.12, 0.04, abs(k.P.y.sub(mirror.level))))) : sky;
      return seen.mul(k.F).mul(k.raft.mul(0.85).oneMinus()).mul(smoothstep(0.0, 0.012, k.deep));
    }
  });
  return m;
}

/** Brine running down a face: a skin of water a finger thick, drawn into threads that part and join as they fall. The sheet's uv is metres along and down. */
export function fallWater() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const wave = texture(ripples());
  addPatch(m, {
    key: 'tt-fall',
    color: () => {
      const q = uv(), t = ttSkyUniforms.uTtTime, side = smoothstep(0, 0.10, q.x).mul(smoothstep(0.7, 0.60, q.x));
      const a = weatherNoise(vec2(q.x.mul(16).add(weatherNoise(vec2(q.y.mul(1.4).sub(t.mul(0.9)), 3)).mul(1.6)), q.y.mul(0.9).sub(t.mul(1.7)))), b = weatherNoise(vec2(q.x.mul(42), q.y.mul(1.7).sub(t.mul(2.6)).add(9)));
      const thread = smoothstep(0.30, 0.78, a.mul(0.62).add(b.mul(0.38))), low = smoothstep(0.4, 2.2, q.y).mul(0.25);
      return vec4(mix(vec3(0.50, 0.55, 0.53), vec3(0.94, 0.95, 0.94), thread.mul(0.8).add(low)), side.mul(thread.mul(0.62).add(0.16).add(low.mul(0.6))));
    },
    normal: () => { const q = uv(), t = ttSkyUniforms.uTtTime, w = wave.sample(vec2(q.x.mul(1.3), q.y.mul(0.35).sub(t.mul(0.55)))).xy.mul(2).sub(1).mul(0.35); return normalize(normalViewGeometry.add(vec3(w.x, w.y.mul(0.4), 0))); }
  });
  return m;
}
