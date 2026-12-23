/** ember/skin.js — Ember Reach's scanned surfaces (`scan/skin.js` says how one is worn), and the ash that has settled on them. */

import { float, vec3, vec4, uniform, positionWorld, smoothstep, mix, clamp } from 'three/tsl';
import { wardrobe } from '../scan/skin.js';
import { addPatch, sharedUniforms } from '../gpu/patch.js';
import { surfaceNormalWorld, weatherFbm } from '../gpu/tsl-lib.js';
import { picture } from './pictures.js';

/** Metres one tile of each skin covers (LICENSE.md). */
export const SKIN_METRES = {
  brick: 1.5, poured: 2, slab: 2, sheet: 1.8, clad: 2, paint: 1, panel: 2.5, grate: 0.5, mud: 1.39, crust: 3, rock: 4, boulder: 1, cliffa: 1, cliffb: 1, props: 1,
  'tallow:steel': 2.2, 'tallow:drum': 2, 'tallow:plate': 2.5, 'tallow:tread': 0.5, 'tallow:timber': 1.8, 'tallow:rubber': 0.9, 'tallow:sacking': 0.3
};
/** The mean colour of each (sRGB hex), for the light bake's bounce and the 3D Off map. */
export const SKIN_MEAN = {
  brick: 0x6a5347, poured: 0x716e69, slab: 0x625e5b, sheet: 0x7c7974, clad: 0xa2a09b, paint: 0xccc9c4, panel: 0xccc9c4, grate: 0x594c41, mud: 0x77716c,
  crust: 0xb3ab9f, rock: 0x544d48, boulder: 0x57524e, cliffa: 0x574f4a, cliffb: 0x47423e, props: 0x665f5c,
  'tallow:steel': 0x5e4f44, 'tallow:drum': 0x594940, 'tallow:plate': 0xa09c91, 'tallow:tread': 0x5f5c54, 'tallow:timber': 0x837565, 'tallow:rubber': 0x2e2c2a, 'tallow:sacking': 0xa6967d
};

export const wearSkin = wardrobe({ key: 'ember-skin', picture, metres: SKIN_METRES, mean: SKIN_MEAN });

/**
 * ASH. Everything that stands out of doors here has a film of it: thick on whatever faces up, thin and rain-streaked on what does not.
 * `amount` 0..1. Colour and roughness only.
 */
export function applyAsh(mat, amount = 0.6) {
  if (!mat || mat.userData.ash !== undefined || amount <= 0) return mat;
  mat.userData.ash = amount;
  const { U, share } = sharedUniforms('ember-ash', [amount], () => ({ k: uniform(amount) }));
  let S = null;
  const at = () => S || (S = (() => {
    const P = positionWorld, n = weatherFbm(P.xz.mul(1.7).add(P.y.mul(0.9))).toVar('ashN');
    const up = smoothstep(0.35, 0.92, surfaceNormalWorld().y.add(n.sub(0.5).mul(0.5)));
    return clamp(up.mul(0.8).add(smoothstep(0.55, 0.85, n).mul(0.16)), 0.0, 1.0).mul(U.k).toVar('ashK');
  })());
  return addPatch(mat, {
    key: 'ember-ash', share,
    setup() { S = null; },
    color: c => vec4(mix(c.rgb, vec3(0.120, 0.106, 0.094), at()), c.a),
    metalness: m => m.mul(float(1.0).sub(at())),
    roughness: r => mix(r, 0.95, at())
  });
}
