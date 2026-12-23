/**
 * lanternfall/skin.js — the scanned surfaces of Lanternfall's rock and gear (materials/skin.js), and the snow that has settled on them.
 *
 * The steel, sheet, timber and canvas are the ones scanned for Tallow (`public/textures/tallow/real/`): one set of files for both worlds.
 */

import { vec3, vec4, float, mix, smoothstep, clamp, positionWorld, normalWorldGeometry } from 'three/tsl';
import { skins } from '../materials/skin.js';
import { addPatch, sharedUniforms } from '../gpu/patch.js';
import { weatherNoise } from '../gpu/tsl-lib.js';
import { uniform } from 'three/tsl';
import { pictureSet } from '../materials/pictures.js';
import { SKIN_METRES as SHARED_METRES, SKIN_MEAN as SHARED_MEAN } from '../tallow/skin.js';
import { picture, fetchSkins as fetchOwn } from './pictures.js';

const shared = pictureSet({ real: '/textures/tallow/real' });

export const SKIN_METRES = { bedrock: 4, boulder: 3.2, till: 3, stack: 2.2, props: 1 };
export const SKIN_MEAN = { bedrock: 0x585757, boulder: 0x767471, till: 0x6b6967, stack: 0x5f5d5a, props: 0x7a7672 };

const own = skins({ picture, metres: SKIN_METRES, mean: SKIN_MEAN, key: 'lf-skin' });
const borrowed = skins({ picture: shared.picture, metres: SHARED_METRES, mean: SHARED_MEAN, key: 'tallow-skin' });

/** Dress a material in one of this world's own surfaces, or in one of Tallow's. */
export const wearSkin = (mat, name, o) => (name in SKIN_METRES ? own : borrowed)(mat, name, o);

/** Every picture a skin has asked for, once the world stands. */
export const fetchSkins = renderer => Promise.all([fetchOwn(renderer), shared.fetchSkins(renderer)]);

/**
 * What stands outdoors here has snow on whatever faces up, and rime on the side the wind comes from (the west): `snow` how much of a flat top
 * is covered, `rime` how white the windward side is.
 */
export function wearSnow(mat, { snow = 0.9, rime = 0.35 } = {}) {
  if (!mat || mat.userData.snowed) return mat;
  mat.userData.snowed = true;
  const { U, share } = sharedUniforms('lf-snowed', [snow, rime], () => ({ snow: uniform(snow), rime: uniform(rime) }));
  let k = null;
  const cover = () => k || (k = (() => {
    const N = normalWorldGeometry, P = positionWorld;
    const n = weatherNoise(P.xz.mul(1.7).add(P.y.mul(0.9))).mul(0.6).add(weatherNoise(P.xz.mul(7.0).add(P.y.mul(5.0))).mul(0.4)).toVar('lsN');
    const top = smoothstep(0.35, 0.75, N.y.add(n.sub(0.5).mul(0.7))).mul(U.snow);
    const side = clamp(N.x.negate().add(0.15), 0.0, 1.0).mul(smoothstep(0.35, 0.8, n)).mul(U.rime);
    return clamp(top.add(side), 0.0, 1.0).toVar('lsK');
  })());
  return addPatch(mat, {
    key: 'lf-snowed', share,
    setup() { k = null; },
    color: c => vec4(mix(c.rgb, vec3(0.74, 0.78, 0.82), cover()), c.a),
    roughness: r => mix(r, float(0.9), cover()),
    metalness: m => m.mul(cover().oneMinus())
  });
}
