/**
 * kettle/molten.js — iron running from the furnace, as it looks: white-yellow where it is moving, orange where it has slowed, and a dark skin of
 * slag and oxide that forms on it in plates, is carried down the channel and tears open again. Its colours are a black body's at 1000 to 1700 K.
 * It is lit because it is hot; it does not bloom. `uv` is in metres with v along the run (kit.js `bar`).
 */

import * as THREE from 'three';
import { vec2, vec3, uniform, uv, mix, smoothstep, abs, positionWorld, float } from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { uniforms } from '../gpu/sky.js';
import { weatherNoise, weatherFbm } from '../gpu/tsl-lib.js';

const U = uniforms({ uKtMolten: 0 });
export const setMoltenTime = t => { U.uKtMolten.value = t; };

export function molten(mat, { flow = 0.22, still = false } = {}) {
  const F = uniform(still ? 0.02 : flow);
  addPatch(mat, {
    key: `kt-molten:${still ? 1 : 0}`,
    share: String(still ? 0.02 : flow),
    emissive: () => {
      const p = still ? positionWorld.xz : uv();
      const t = U.uKtMolten;
      const q = vec2(p.x.mul(5.0), p.y.mul(2.1).sub(t.mul(F).mul(2.1)));
      const warp = vec2(weatherNoise(q.mul(0.8)), weatherNoise(q.mul(0.8).add(5.2))).sub(0.5).mul(1.3);
      const n = weatherFbm(q.add(warp).add(vec2(0.0, t.mul(0.03))));
      // The seams between plates: thin, hot, never the same width.
      const seam = float(1.0).sub(smoothstep(0.02, 0.16, abs(n.sub(0.5))));
      const open = smoothstep(0.56, 0.72, weatherNoise(q.mul(0.55).add(9.1)));
      const heat = seam.mul(0.62).add(open.mul(0.55)).add(0.1).add(weatherNoise(q.mul(4.0)).mul(0.08)).clamp(0.0, 1.0);
      const c = mix(vec3(0.16, 0.012, 0.0), vec3(0.72, 0.085, 0.006), smoothstep(0.1, 0.5, heat));
      return mix(c, vec3(1.75, 0.62, 0.1), smoothstep(0.5, 1.0, heat));
    }
  });
  mat.userData.onMap = 0xc4602a;
  return mat;
}

/** What the runner's light is on the things round it: the melt's own colour, averaged. */
export const MELT = new THREE.Color(1.0, 0.36, 0.08);
