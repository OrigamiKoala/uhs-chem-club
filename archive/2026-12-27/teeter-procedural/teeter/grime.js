/**
 * teeter/grime.js — What brine and weather leave on the terraces' stone, baked into the masonry (the realism pass,
 * `docs/plans/realism-teeter.md`).
 *
 * A wall that holds up a salt pan is wet from behind. Brine creeps through it and dries on its face, so every
 * terrace wall in a working salt garden carries the same three marks, measured from the ground in front of it:
 *
 *   a DAMP BAND at the foot, darkest where the wall meets the dike and fading over the first metre;
 *   a SALT TIDE LINE above it, a ragged white band where the creeping brine dries out (efflorescence);
 *   STREAKS down the face under the coping, where brine has overflowed and run (pbr-kit `addWorldVariation`).
 *
 * The masonry carries the height of the ground in front of each block as a vertex attribute (`ttFoot`, set by
 * `terrain.js` when the block is built), so the bands follow each wall's own foot whatever terrace it stands on. A
 * block with no ground in front of it (a floor, a roof, a coping stone high over the dike) carries `NO_FOOT` and is
 * left clean. The marks are drawn from that attribute and the fragment's world position; nothing is lit and no
 * texture is added. Only the masonry's own grimed clones (`grimed`) carry this patch: the kit's slabs elsewhere (the
 * spring house, the hosts' plinths) have no `ttFoot` and keep the plain materials.
 */

/** The `ttFoot` of a block that has no ground in front of it: far enough down that no band reaches it. */
export const NO_FOOT = -1000;

import { addPatch, sharedUniforms } from '../gpu/patch.js';
import { noise127 } from '../gpu/tsl-lib.js';
import { float, vec2, vec3, vec4, uniform, attribute, positionWorld, max, exp, step, smoothstep, mix, clamp } from 'three/tsl';

const GRIMED = new WeakMap();

/**
 * A clone of `m` that draws the foot's damp band and salt line. One clone per source material.
 * @param {THREE.Material} m
 * @param {{ damp?: number, salt?: number }} opts how dark the damp band goes (0..1) and how white the salt line
 */
export function grimed(m, { damp = 0.36, salt = 0.38 } = {}) {
  if (!m) return m;
  if (GRIMED.has(m)) return GRIMED.get(m);
  // `clone` copies userData through JSON, which would serialise every canvas map listed in it: lift it off first.
  const ud = m.userData;
  m.userData = {};
  const c = m.clone();
  m.userData = ud;
  c.name = `${m.name || 'masonry'}-grimed`;
  c.userData = { ...m.userData, grimeOf: m };
  addFootGrime(c, { damp, salt });
  GRIMED.set(m, c);
  return c;
}

/** The patch itself (stacks with any other patch on the material). */
export function addFootGrime(material, { damp = 0.36, salt = 0.5 } = {}) {
  if (!material || material.userData.footGrime) return material;
  material.userData.footGrime = true;
  const { U: { uDamp, uSalt }, share } = sharedUniforms('ttgrime', [damp, salt], () => ({ uDamp: uniform(damp), uSalt: uniform(salt) }));
  let st = null;
  const fields = () => st || (st = (() => {
    const w = positionWorld;
    // Along the wall: the walls run north-south or east-west, so x + z is a distance along any of them.
    const s = w.x.mul(0.83).add(w.z).toVar('ttS');
    const h = w.y.sub(attribute('ttFoot', 'float')).add(noise127(vec2(s.mul(0.9), 1.3)).sub(0.5).mul(0.14)).toVar('ttH');
    const hp = max(h, 0.0);
    const dampV = exp(hp.negate().div(0.26)).mul(0.75).add(exp(hp.negate().div(1.05)).mul(0.25)).mul(step(-3.0, h)).toVar('ttDampV');
    // The tide line wanders up and down the wall (0.4 to 0.9 m) and thins and breaks along it.
    const t0 = noise127(vec2(s.mul(0.21), 7.1)).sub(0.5).mul(0.5).add(0.62).toVar('ttT0');
    const top = t0.add(0.18).add(noise127(vec2(s.mul(1.3), 3.3)).mul(0.38));
    const band = smoothstep(t0.sub(0.06), t0.add(0.02), h).mul(float(1.0).sub(smoothstep(t0.add(0.05), top, h)))
      .mul(smoothstep(0.25, 0.75, noise127(vec2(s.mul(2.7), h.mul(5.0))).mul(0.6).add(noise127(vec2(s.mul(0.6), 9.0)).mul(0.6))));
    return { dampV, saltV: band.mul(uSalt).toVar('ttSaltV') };
  })());
  addPatch(material, {
    key: 'ttgrime',
    share,
    setup() { st = null; },
    color(c) {
      const { dampV, saltV } = fields();
      return vec4(mix(c.rgb, vec3(0.9, 0.89, 0.85), saltV).mul(float(1.0).sub(dampV.mul(uDamp))), c.a);
    },
    roughness(r) {
      const { dampV, saltV } = fields();
      return clamp(r.sub(dampV.mul(uDamp).mul(0.45)).add(saltV.mul(0.1)), 0.04, 1.0);
    }
  });
  material.needsUpdate = true;
  return material;
}
