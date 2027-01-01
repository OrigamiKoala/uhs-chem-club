/**
 * quicklight/skin.js — Quicklight's scanned surfaces (`scan/skin.js` says how one is worn), and what a storm that never leaves has done to them.
 *
 *   DRIFT AND RUNS  a wall is lighter and darker over metres, and water has run down what stands up.
 *   RAIN            what faces up out of doors is wet: darker and shining, in patches where it has begun to dry. Nothing under a roof is (`setShelter`).
 */

import * as THREE from 'three';
import { Fn, If, Loop, min, max, mix, renderGroup, float, vec2, vec4, uniform, uniformArray, positionWorld, abs, smoothstep, select, all, greaterThanEqual, lessThanEqual } from 'three/tsl';
import { wardrobe } from '../scan/skin.js';
import { sharedUniforms, addPatch } from '../gpu/patch.js';
import { surfaceNormalWorld, weatherNoise } from '../gpu/tsl-lib.js';
import { picture } from './pictures.js';

/** Metres one tile of each skin covers (LICENSE.md). */
export const SKIN_METRES = {
  conc: 2.7, forms: 2, floor: 3, blocks: 2.4, paint: 2.2, worn: 2.2, rust: 2.2, plate: 2, chequer: 1, jacket: 3.6, sheet: 2.7, profile: 2.4, rock: 2.7, brick: 2, clink: 2.5, grey: 1.5, props: 1
};
/** The mean colour of each (sRGB hex), for the light bake's bounce and the 3D Off map. */
export const SKIN_MEAN = {
  conc: 0x8d8b89, forms: 0x787775, floor: 0x767673, blocks: 0x7f7d79, paint: 0xc3c2c1, worn: 0x988c88, rust: 0x5f473a, plate: 0x767778, chequer: 0x616262, jacket: 0xb7b8b8,
  sheet: 0x838384, profile: 0x949494, rock: 0x444344, brick: 0x5f4a3e, clink: 0x3e3a38, grey: 0x706c68, props: 0x5a524a
};

export const wearSkin = wardrobe({ key: 'ql-skin', picture, metres: SKIN_METRES, mean: SKIN_MEAN });

/* ---------------------------------------------------------------- under a roof */

const SHELTERS = 20;
const shelter = Array.from({ length: SHELTERS * 2 }, (_, i) => (i < SHELTERS ? new THREE.Vector4(1e6, 1e6, 1e6, 0) : new THREE.Vector4(-1e6, -1e6, -1e6, 0)));
const shelterU = uniformArray(shelter, 'vec4').setGroup(renderGroup);
/** The air under every roof, as boxes `{ min, max }`: no rain falls in them. */
export function setShelter(boxes) {
  if (boxes.length > SHELTERS) throw new Error(`${boxes.length} shelters; the rain knows ${SHELTERS}`);
  boxes.forEach((b, i) => { shelter[i].set(...b.min, 0); shelter[SHELTERS + i].set(...b.max, 0); });
}
/** 1 in the open, 0 under a roof. */
export const openSky = Fn(([p]) => {
  const k = float(1.0).toVar();
  Loop(SHELTERS, ({ i }) => { If(all(greaterThanEqual(p, shelterU.element(i).xyz)).and(all(lessThanEqual(p, shelterU.element(i.add(SHELTERS)).xyz))), () => { k.assign(0.0); }); });
  return k;
});

/** How far the eye has come in under a roof, 0 to 1 (`QuicklightWorld.adaptEye`). */
export const roomU = uniform(0).setGroup(renderGroup);
/** What a room lit by shaded lamps looks like: darker over the shades, where only the floor's light comes back up, and into its corners. */
const roomShade = Fn(([p]) => {
  const k = float(1.0).toVar();
  If(roomU.greaterThan(0.01), () => {
    Loop(SHELTERS, ({ i }) => {
      const lo = shelterU.element(i).xyz, hi = shelterU.element(i.add(SHELTERS)).xyz;
      If(all(greaterThanEqual(p, lo)).and(all(lessThanEqual(p, hi))), () => {
        const d = min(p.sub(lo), hi.sub(p)).toVar(), least = min(d.x, min(d.y, d.z)), most = max(d.x, max(d.y, d.z)), edge = d.x.add(d.y).add(d.z).sub(least).sub(most);
        k.assign(mix(0.5, 1.0, smoothstep(0.0, 1.9, edge)).mul(mix(1.0, 0.4, smoothstep(2.7, 4.7, p.y.sub(lo.y)))));
      });
    });
    k.assign(mix(1.0, k, roomU));
  });
  return k;
});

/* ---------------------------------------------------------------- weather */

/** `drift` the slow light and dark, `runs` where water has run down, `wet` how much of the rain a face that looks up holds. */
export function applyWeather(mat, { drift = 0.12, runs = 0, wet = 0.8 } = {}) {
  if (!mat || mat.userData.weathered) return mat;
  mat.userData.weathered = true;
  const { U: { ud, ur, uw }, share } = sharedUniforms('ql-weather', [drift, runs, wet], () => ({ ud: uniform(drift), ur: uniform(runs), uw: uniform(wet) }));
  let S = null;
  const at = () => S || (S = (() => {
    const P = positionWorld, Q = surfaceNormalWorld().toVar('qwQ'), N = abs(Q).toVar('qwN'), a = select(N.x.greaterThan(N.z), P.z, P.x).toVar('qwA');
    const flat = select(N.y.greaterThan(0.7), P.xz, vec2(a, P.y));
    const n = weatherNoise(flat.mul(0.61).add(8.4)).toVar('qwF');
    const wetness = float(0.0).toVar('qwW');
    if (wet > 0) If(Q.y.greaterThan(0.2), () => { wetness.assign(smoothstep(0.2, 0.75, Q.y).mul(smoothstep(0.22, 0.6, n)).mul(uw).mul(openSky(P))); });
    return { P, N, a, flat, n, wetness };
  })());
  return addPatch(mat, {
    key: `ql-weather:${runs > 0 ? 1 : 0}${wet > 0 ? 1 : 0}`, share,
    setup() { S = null; },
    color: c => {
      const s = at(), k = weatherNoise(s.flat.mul(0.19).add(3.1)).mul(0.6).add(s.n.mul(0.4)).sub(0.5).mul(1.7).mul(ud).add(1.0).toVar();
      if (runs > 0) k.mulAssign(float(1.0).sub(smoothstep(0.50, 0.92, weatherNoise(vec2(s.a.mul(3.1), s.P.y.mul(0.16).add(4.0))).mul(0.65).add(weatherNoise(vec2(s.a.mul(8.7), s.P.y.mul(0.3))).mul(0.35))).mul(ur).mul(smoothstep(0.55, 0.3, s.N.y))));
      return vec4(c.rgb.mul(k).mul(float(1.0).sub(s.wetness.mul(0.38))).mul(roomShade(s.P)), c.a);
    },
    ...(wet > 0 ? { roughness: r => r.mul(float(1.0).sub(at().wetness.mul(0.66))) } : {})
  });
}
