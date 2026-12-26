/**
 * thornmere/tar-look.js — The tar lake's surface: black, still, and a mirror (gpu/mirror.js) for the works, the trees and the sky.
 *
 *   HOW MUCH IT MIRRORS   what any still liquid does: a twentieth looking straight down, where it is black; nearly all of it along the surface.
 *   THE SKIN              in wide patches the top has set to a dull wrinkled skin, which blurs and dims the picture.
 *   WHAT FLOATS ON IT     leaves blown off the banks, in loose rafts (the litter photograph's own leaves).
 *   THE FILM              rain on oil: a faint band of colour here and there.
 *   THE STILL POOLS       (`still`) are kept clear by those who cast on them: no skin, hardly a ripple, few leaves, and a cleaner picture.
 */

import * as THREE from 'three';
import { float, vec2, vec3, vec4, texture, positionWorld, positionView, cameraPosition, cameraViewMatrix, normalize, dot, max, mix, smoothstep, clamp, length, cos } from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { noise127 } from '../gpu/tsl-lib.js';
import { groundTextures } from './ground-look.js';

export function tarMaterial({ mirror, skin, still = null }) {
  const m = new THREE.MeshStandardMaterial({ color: 0x0b0a09, roughness: 0.1, metalness: 0 });
  m.envMapIntensity = 0;
  const folds = texture(skin.normalMap);
  let made = null;
  const look = () => made || (made = (() => {
    const w = positionWorld.xz;
    const n0 = noise127(w.mul(0.028)).toVar(), n1 = noise127(w.mul(0.11).add(31)).toVar(), n2 = noise127(w.mul(0.47).add(7)).toVar();
    const calm = (still ? float(1).sub(smoothstep(still.r * 0.86, still.r * 1.25, length(w.sub(vec2(still.x, still.z))))) : float(0)).toVar();
    const set = smoothstep(0.52, 0.72, n0.mul(0.5).add(n1.mul(0.36)).add(n2.mul(0.14))).mul(calm.oneMinus()).toVar();
    const far = length(positionView).toVar();
    // Folds in the skin; on the open tar only the slowest swell. They flatten out with distance, where a pixel holds many.
    const f1 = folds.sample(w.div(7.3)).xy.mul(2).sub(1), f2 = folds.sample(vec2(w.y, w.x.negate()).div(2.9)).xy.mul(2).sub(1);
    const g = f1.add(f2.mul(0.7)).mul(mix(float(0.018), float(0.22), set)).mul(float(1).div(float(1).add(far.mul(0.03)))).mul(mix(float(1), float(0.22), calm)).toVar();
    const n = normalize(vec3(g.x, 1, g.y)).toVar();
    const V = normalize(cameraPosition.sub(positionWorld));
    const F = float(0.052).add(float(0.948).mul(float(1).sub(clamp(dot(V, n), 0, 1)).pow(5))).toVar();
    // Leaves: the photograph's bright pieces, where a raft lies.
    const leaf = groundTextures.litterC.sample(w.div(2.1)).rgb.toVar();
    const lum = max(leaf.r, max(leaf.g, leaf.b));
    const raft = smoothstep(0.56, 0.74, n1.mul(0.5).add(noise127(w.mul(0.9).add(53)).mul(0.5)));
    const leaves = smoothstep(0.16, 0.26, lum).mul(raft).mul(float(1).sub(smoothstep(30, 60, far))).mul(mix(float(1), float(0.3), calm)).toVar();
    return { w, set, calm, n, F, g, leaf, leaves, n1, n2, far };
  })());
  addPatch(m, {
    key: 'tarlook',
    setup() { made = null; },
    color: c => { const k = look(); return vec4(mix(mix(c.rgb, vec3(0.021, 0.019, 0.017), k.set), k.leaf, k.leaves), c.a); },
    roughness: () => { const k = look(); return mix(mix(float(0.09), float(0.34), k.set), float(0.7), k.leaves); },
    normal: () => { const k = look(); return normalize(cameraViewMatrix.mul(vec4(k.n, 0)).xyz); },
    emissive: () => {
      const k = look();
      // A ripple moves the picture up and down more than sideways.
      const seen = mirror.light(vec2(k.g.x.mul(0.10), k.g.y.mul(0.22)), mix(mix(float(0.4), float(0), k.calm), float(3.2), k.set));
      const band = k.n1.mul(9).add(k.n2.mul(5));
      const film = vec3(cos(band), cos(band.add(2.1)), cos(band.add(4.2))).mul(0.10).mul(smoothstep(0.5, 0.75, k.n2)).mul(float(1).sub(k.set)).add(1);
      return seen.mul(k.F).mul(mix(mix(vec3(0.66, 0.63, 0.59), vec3(0.88, 0.86, 0.83), k.calm), vec3(0.32, 0.30, 0.27), k.set)).mul(film).mul(float(1).sub(k.leaves));
    }
  });
  return m;
}
