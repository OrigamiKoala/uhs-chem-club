/**
 * thornmere/grime.js — The tar line (the realism pass). Everything that stands in the lake, and the foot of every mound, is coated
 * where the tar has crept up it and slid back: black and wet-glossy at the lake's level, fading over a hand or two above it, with a
 * ragged upper edge. It is a band on WORLD HEIGHT measured from the one tar level, so it is exact on every shore and every snag
 * without a texture; a material opts in with `tarLine(material)`. Chains any existing patch (cover mask, world variation).
 */

import { TAR_LEVEL } from './site-plan.js';
import { addPatch, sharedUniforms } from '../gpu/patch.js';
import { noise127 } from '../gpu/tsl-lib.js';
import { float, vec4, uniform, positionWorld, smoothstep, mix } from 'three/tsl';

/**
 * @param {THREE.MeshStandardMaterial} material
 * @param {{ reach?: number, dark?: number, gloss?: number }} opts
 *   reach: how far above the tar the coat runs (m); dark: how much it darkens the albedo (0..1); gloss: the roughness it pulls to
 */
export function tarLine(material, { reach = 0.45, dark = 0.8, gloss = 0.12 } = {}) {
  if (!material || material.userData.tarLine) return material;
  material.userData.tarLine = true;
  const { U, share } = sharedUniforms('tarline', [reach, dark, gloss], () => ({ level: uniform(TAR_LEVEL), reach: uniform(reach), dark: uniform(dark), gloss: uniform(gloss) }));
  let k = null;
  const tarK = () => k || (k = (() => {
    const w = positionWorld;
    const edge = U.reach.mul(noise127(w.xz.mul(0.9).add(w.y.mul(0.3))).mul(0.7).add(0.65)).toVar('tarEdge');
    return float(1.0).sub(smoothstep(edge.mul(0.55), edge, w.y.sub(U.level))).toVar('tarK');
  })());
  addPatch(material, {
    key: 'tarline',
    share,
    setup() { k = null; },
    color: c => vec4(c.rgb.mul(float(1.0).sub(tarK().mul(U.dark))), c.a),
    roughness: r => mix(r, U.gloss, tarK())
  });
  material.needsUpdate = true;
  return material;
}
