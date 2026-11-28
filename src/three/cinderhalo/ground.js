/**
 * cinderhalo/ground.js — the photographed ground of Cinder Halo (realism pass, `docs/plans/realism-cinderhalo.md`).
 *
 * Ember Reach's ground shader (`ember/ground.js`) is used as it is: the ground sampled in world metres, crushed grit
 * from above on level ground, broken rock on all three axes on the crater walls, the edge between them frayed, a
 * rotated and a far sample so nothing tiles, and the ground darkened where a wall or a standing thing meets it. Only the
 * uniform VALUES differ: Cinder Halo's photographs (`public/textures/cinderhalo/`) have their own tile sizes and means.
 * The terrain's vertex paint (black cinder, pale ash floors, banded walls, fused glass) still sets every colour.
 *
 * One addition of Cinder Halo's own: THE FUSED FLOOR. The great crater's level floor is glass the runaway chain melted,
 * so there the ground is smooth and glossy instead of gritty: lower roughness, most of the grit's relief taken out, a
 * slow mottle in the gloss so it does not read as wet paint. Measured from the crater's centre, level ground only.
 */

import { patchEmberGround, setEmberGroundPacks, setEmberContacts } from '../ember/ground.js';
import { PARTS } from './site-plan.js';

export { setEmberContacts as setCinderContacts };

/** Real size (m) of one tile of each photograph (public/textures/cinderhalo/LICENSE.md). */
export const GROUND_TILE = { cinder: 1.5, rock: 2.0 };
/** Mean albedo of each graded photograph (tools/textures/prep_cinderhalo.py prints them). */
const GROUND_MEAN = { cinder: [0.461, 0.451, 0.438], rock: [0.334, 0.321, 0.305] };
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Install the ground patch on the terrain material, with Cinder Halo's tiles and means, and the fused floor. */
export function patchCinderGround(mat) {
  const u = patchEmberGround(mat);
  u.uCinderTile.value = GROUND_TILE.cinder;
  u.uBasaltTile.value = GROUND_TILE.rock;
  u.uCinderGain.value = 1 / lum(GROUND_MEAN.cinder);
  u.uBasaltGain.value = 1 / lum(GROUND_MEAN.rock);
  const G = PARTS.G;
  const prev = mat.onBeforeCompile;
  const prevKey = mat.customProgramCacheKey();
  mat.onBeforeCompile = (shader, renderer) => {
    prev.call(mat, shader, renderer);
    // After the normal map and before the lights: roughness and normal are final here.
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (uEGOn > 0.5) {
        float chD = length(vEGPos.xz - vec2(${G.x.toFixed(1)}, ${G.z.toFixed(1)}));
        float chGlass = (1.0 - smoothstep(${(G.r - 3).toFixed(1)}, ${(G.r + 1).toFixed(1)}, chD)) * smoothstep(0.92, 0.98, normalize(vEGN).y);
        float chMottle = egNoise(vEGPos.xz * 0.45) * 0.6 + egNoise(vEGPos.xz * 2.1) * 0.4;
        roughnessFactor = mix(roughnessFactor, 0.22 + chMottle * 0.22, chGlass);
        normal = normalize(mix(normal, nonPerturbedNormal, chGlass * 0.7));
      }`);
  };
  const key = `${prevKey}|cinderGlass:v1`;
  mat.customProgramCacheKey = () => key;
  mat.needsUpdate = true;
  return u;
}

/** Hand the ground its photographs (each a `{ diff, nor, arm }` from `texture-pack.js`) and switch them on. */
export function setCinderGroundPacks(mat, { cinder, rock }) {
  setEmberGroundPacks(mat, { cinder, basalt: rock });
}
