/**
 * thornmere/wood-look.js — What years of rain have done to Thornmere's wood: a second bark breaking up the first, moss on whatever faces up,
 * on the side away from the sun and round the foot, and dark wet runs down it. Laid over a material's own photographs by the uvs in metres
 * that every shape here carries (trunk.js, plant.js).
 */

import * as THREE from 'three';
import { float, vec2, vec3, vec4, texture, uv, positionWorld, normalViewGeometry, mix, smoothstep, clamp, normalize } from 'three/tsl';
import { addPatch, ownNumbers } from '../gpu/patch.js';
import { surfaceNormalWorld, noise127 } from '../gpu/tsl-lib.js';
import { loadImageTexture } from '../materials/image-texture.js';
import { groundTextures } from './ground-look.js';
import { TAR_LEVEL } from './site-plan.js';
import { THORNMERE_SUN } from './atmosphere.js';

const plain = new THREE.DataTexture(new Uint8Array([104, 92, 78, 255]), 1, 1);
plain.colorSpace = THREE.SRGBColorSpace; plain.magFilter = plain.minFilter = THREE.LinearFilter; plain.needsUpdate = true;
const other = texture(plain);
let asked = false;
export function loadWood(onTexture = null, aniso = 8) {
  if (asked || typeof document === 'undefined') return;
  asked = true;
  loadImageTexture('/textures/thornmere/real/mossbark_diff.jpg', t => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
    onTexture?.(t);
    other.value = t;
  }, () => {});
}

/** `moss` how much it may carry (0 none), `patch` how much of the second bark shows, `wet` how dark the runs are; `atlas`: the uvs are a
 * scan's own, not metres, so moss is laid by place in the world. */
export function woodLook(material, { moss = 1, patch = 0.6, wet = 0.4, atlas = false } = {}) {
  if (!material || material.userData.woodLook) return material;
  material.userData.woodLook = true;
  const own = ownNumbers(material, 'woodlook', { moss, patch, wet });
  let made = null;
  const look = () => made || (made = (() => {
    const w = positionWorld, N = surfaceNormalWorld().toVar(), m = (atlas ? w.xz.add(w.y.mul(vec2(0.61, 0.53))) : uv()).toVar();
    const flat = w.xz.add(w.y.mul(vec2(0.37, -0.29)));
    const n1 = noise127(flat.mul(0.55)).toVar(), n2 = noise127(flat.mul(2.3).add(11)).toVar(), n3 = noise127(flat.mul(8.7).add(3)).toVar();
    const above = w.y.sub(TAR_LEVEL).toVar();
    const lee = clamp(N.x.mul(-THORNMERE_SUN.x).add(N.z.mul(-THORNMERE_SUN.z)), 0, 1);
    const foot = float(1).sub(smoothstep(0.6, 3.6, above));
    const grow = n1.mul(0.42).add(n2.mul(0.3)).add(n3.mul(0.16)).add(clamp(N.y, 0, 1).mul(0.42)).add(lee.mul(0.13)).add(foot.mul(0.14));
    const green = smoothstep(0.6, 0.78, grow).mul(own.moss).mul(smoothstep(0.35, 0.8, above)).toVar();
    const run = smoothstep(0.55, 0.8, noise127(vec2(m.x.mul(1.7).add(n2.mul(0.35)), m.y.mul(0.13)))).mul(float(1).sub(clamp(N.y, 0, 1))).mul(own.wet).toVar();
    const swap = smoothstep(0.42, 0.62, noise127(flat.mul(0.34).add(41)).mul(0.7).add(n2.mul(0.3))).mul(own.patch).toVar();
    return { m, green, run, swap, n1, n2, n3 };
  })());
  addPatch(material, {
    key: 'woodlook',
    share: `${atlas}`,
    setup() { made = null; },
    color: c => {
      const k = look();
      const bark = mix(c.rgb, other.sample(k.m.div(1.45).add(0.31)).rgb.mul(0.9), k.swap).mul(k.n1.mul(0.35).add(0.8)).mul(float(1).sub(k.run)).toVar();
      const g = groundTextures.mossC.sample(k.m.div(1.25)).rgb.mul(mix(vec3(0.72, 0.74, 0.6), vec3(1.12, 1.1, 0.8), k.n3));
      return vec4(mix(bark, g, k.green), c.a);
    },
    roughness: r => { const k = look(); return mix(mix(r, float(0.42), k.run), float(0.96), k.green); },
    normal: n => { const k = look(); return normalize(mix(n, normalViewGeometry, k.green.mul(0.6))); }
  });
  material.needsUpdate = true;
  return material;
}
