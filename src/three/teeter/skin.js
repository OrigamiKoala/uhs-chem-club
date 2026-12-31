/**
 * teeter/skin.js — Teeter's scanned surfaces (`scan/skin.js` says how one is worn), and what brine and years have done to them (`applyWear`).
 *
 *   DRIFT AND RUNS  a wall is lighter and darker over metres, and water has run down what stands up.
 *   SALT            brine creeps through a wall that holds a pan up and dries on its face: white first in the joints, then in curtains down the stone, thick
 *                   under the coping and in a tide line over the foot. On what faces up it lies as dust. (After the owner's `grime.js`, which this replaces.)
 *   DAMP            the foot of a wall is dark where the brine stands behind it.
 */

import * as THREE from 'three';
import { Fn, If, Loop, min, max, mix, renderGroup, float, vec2, vec3, vec4, uniform, uniformArray, positionWorld, abs, exp, smoothstep, select, all, greaterThanEqual, lessThanEqual, texture, clamp } from 'three/tsl';
import { wardrobe } from '../scan/skin.js';
import { laidOn } from '../scan/laid.js';
import { sharedUniforms, addPatch } from '../gpu/patch.js';
import { surfaceNormalWorld, weatherNoise, optionalAttribute } from '../gpu/tsl-lib.js';
import { picture } from './pictures.js';
import { NO_FOOT } from './grime.js';

/** Metres one tile of each skin covers (LICENSE.md). */
export const SKIN_METRES = {
  wall: 2.4, dressed: 2, flags: 3, setts: 2, brick: 2, lime: 2.6, tile: 3.6, boards: 2, oak: 1.4, twigs: 2.2, linen: 0.6, salt: 1.6, rock: 5, marl: 3.4, props: 1,
  'cinderhalo:worn': 2.2, 'cinderhalo:rust': 2.2, 'cinderhalo:plate': 2, 'cinderhalo:paint': 2.2
};
/** The mean colour of each (sRGB hex), for the light bake's bounce and the 3D Off map. */
export const SKIN_MEAN = {
  wall: 0xaa9e8c, dressed: 0xa89e8e, flags: 0x978d7d, setts: 0x8c8477, brick: 0x856753, lime: 0xd1cbc0, tile: 0x946d53, boards: 0x7b7166, oak: 0x766d63, twigs: 0x4d4439, linen: 0xc1b9ab,
  salt: 0xd4d2cf, rock: 0x948677, marl: 0x978875, props: 0x6a5c48,
  'cinderhalo:worn': 0xa19894, 'cinderhalo:rust': 0x5e473b, 'cinderhalo:plate': 0x767778, 'cinderhalo:paint': 0xc3c2c1
};
export const wearSkin = wardrobe({ key: 'tt-skin', picture, metres: SKIN_METRES, mean: SKIN_MEAN });
export const laid = laidOn(picture);

/* ---------------------------------------------------------------- under a roof */

const ROOMS = 11, room = Array.from({ length: ROOMS * 2 }, (_, i) => (i < ROOMS ? new THREE.Vector4(1e6, 1e6, 1e6, 0) : new THREE.Vector4(-1e6, -1e6, -1e6, 0))), roomsU = uniformArray(room, 'vec4').setGroup(renderGroup);
/** The air in every room, as boxes `{ min, max }`. */
export function setRooms(boxes) { boxes.slice(0, ROOMS).forEach((b, i) => { room[i].set(...b.min, 0); room[ROOMS + i].set(...b.max, 0); }); }
/** How far the eye has come in under a roof, 0 to 1 (`TeeterWorld.adaptEye`). */
export const roomU = uniform(0).setGroup(renderGroup);
/** A room lit by shaded lamps is darker over the shades, where only the floor's light comes back up, and into its corners. */
export const roomShade = Fn(([p]) => {
  const k = float(1.0).toVar();
  If(roomU.greaterThan(0.01), () => {
    Loop(ROOMS, ({ i }) => {
      const lo = roomsU.element(i).xyz, hi = roomsU.element(i.add(ROOMS)).xyz;
      If(all(greaterThanEqual(p, lo)).and(all(lessThanEqual(p, hi))), () => {
        const d = min(p.sub(lo), hi.sub(p)).toVar(), least = min(d.x, min(d.y, d.z)), most = max(d.x, max(d.y, d.z)), edge = d.x.add(d.y).add(d.z).sub(least).sub(most);
        k.assign(mix(0.55, 1.0, smoothstep(0.0, 1.8, edge)).mul(mix(1.0, 0.5, smoothstep(2.9, 4.8, p.y.sub(lo.y)))));
      });
    });
    k.assign(mix(1.0, k, roomU));
  });
  return k;
});

/* ---------------------------------------------------------------- brine and years */

/** The white of dried brine: warm in the light, never paper. */
export const SALT = vec3(0.74, 0.715, 0.665);

/**
 * `drift` the slow light and dark, `runs` where water has run down, `salt` how much brine has dried on it, `foot`: it carries the height of the ground in
 * front of it (`ttFoot`, terrain.js), `joints`: the picture of its height, so the salt lies in the joints first, `dust` the salt dust on what faces up.
 */
export function applyWear(mat, { drift = 0.12, runs = 0, salt = 0, foot = false, damp = 0.45, joints = null, metres = 1, dust = 0.25 } = {}) {
  if (!mat || mat.userData.weathered) return mat;
  mat.userData.weathered = true;
  const { U, share } = sharedUniforms('tt-wear', [drift, runs, salt, damp, dust, metres, joints ? picture(joints) : 0], () => ({ ud: uniform(drift), ur: uniform(runs), us: uniform(salt), ug: uniform(damp), uk: uniform(dust), ...(joints ? { h: texture(picture(joints)) } : {}) }));
  let S = null;
  const at = () => S || (S = (() => {
    const P = positionWorld, Q = surfaceNormalWorld().toVar('twQ'), N = abs(Q).toVar('twN'), side = N.x.greaterThan(N.z), a = select(side, P.z, P.x).toVar('twA');
    const up = N.y.greaterThan(0.7), flat = select(up, P.xz, vec2(a, P.y)).toVar('twF');
    const slow = weatherNoise(flat.mul(0.19).add(3.1)).toVar('twS'), mid = weatherNoise(flat.mul(0.83).add(8.4)).toVar('twM'), fine = weatherNoise(flat.mul(4.7).add(1.4)).toVar('twI');
    const k = slow.mul(0.6).add(mid.mul(0.4)).sub(0.5).mul(1.7).mul(U.ud).add(1.0).toVar('twK');
    const run = weatherNoise(vec2(a.mul(2.7), P.y.mul(0.17).add(4.0))).mul(0.6).add(weatherNoise(vec2(a.mul(7.9), P.y.mul(0.31))).mul(0.4)).toVar('twR');
    const wall = smoothstep(0.55, 0.3, N.y);
    if (runs > 0) k.mulAssign(float(1.0).sub(smoothstep(0.52, 0.9, run).mul(U.ur).mul(wall)));
    const white = smoothstep(0.55, 0.92, Q.y.add(mid.sub(0.5).mul(0.3))).mul(smoothstep(0.30, 0.78, slow.mul(0.5).add(mid.mul(0.3)).add(fine.mul(0.2)))).mul(U.uk).toVar('twW'), wet = float(0.0).toVar('twD');
    if (salt > 0) {
      const h = joints ? U.h.sample(select(side, P.zy, P.xy).div(metres)).r : fine;
      const y = foot ? P.y.sub(optionalAttribute('ttFoot', 'float', float(NO_FOOT))) : float(-10.0), ground = foot ? smoothstep(-1.0, -0.4, y).mul(smoothstep(30.0, 20.0, y)) : float(0.0);
      // Curtains hang from under the coping; the tide line wanders over the foot.
      const tide = weatherNoise(vec2(a.mul(0.33), 7.1)).mul(0.9).add(0.45), low = exp(abs(y.sub(tide)).mul(-3.2)).mul(0.34).mul(ground), high = smoothstep(2.6, 5.4, y).mul(0.16).mul(ground);
      const s = run.mul(0.62).add(slow.mul(0.42)).add(fine.mul(0.10)).add(low).add(high).add(float(0.5).sub(h).mul(0.42)).toVar();
      white.assign(max(white, smoothstep(0.62, 0.98, s.add(U.us.sub(0.5).mul(0.5))).mul(wall).mul(0.8)));
      wet.assign(exp(max(y, 0.0).mul(-2.1)).mul(ground).mul(U.ug).mul(mid.mul(0.6).add(0.7)));
    }
    return { P, k, white, wet, fine, mid };
  })());
  return addPatch(mat, {
    key: `tt-wear:${runs > 0 ? 1 : 0}${salt > 0 ? 1 : 0}${foot ? 1 : 0}${joints ? 1 : 0}`, share,
    setup() { S = null; },
    color: c => { const s = at(); return vec4(mix(c.rgb.mul(s.k), SALT.mul(s.fine.mul(0.22).add(s.mid.mul(0.16)).add(0.80)), s.white).mul(float(1.0).sub(clamp(s.wet, 0.0, 0.62))).mul(roomShade(s.P)), c.a); },
    roughness: r => { const s = at(); return clamp(mix(r, 0.88, s.white).sub(s.wet.mul(0.5)), 0.12, 1.0); },
    metalness: q => q.mul(float(1.0).sub(at().white))
  });
}
