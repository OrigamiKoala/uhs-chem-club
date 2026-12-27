/**
 * brinewire/skin.js — Brinewire's photographed surfaces (`scan/skin.js` says how one is worn), and what the brine and the rain have done to them.
 */

import { float, vec2, vec3, vec4, uniform, positionWorld, smoothstep, step, max, mix, abs } from 'three/tsl';
import { wardrobe } from '../scan/skin.js';
import { addPatch, sharedUniforms } from '../gpu/patch.js';
import { surfaceNormalWorld, weatherNoise } from '../gpu/tsl-lib.js';
import { picture } from './pictures.js';
import { LAGOON, BASIN, WALL, HALL, TOWER, ROOMS, CREST } from './barrage-plan.js';

/** Metres one tile of each skin covers (LICENSE.md of the world it belongs to). */
export const SKIN_METRES = {
  board: 1.8, pour: 2, cast: 2.16, brick: 1.5, ashlar: 2, tiles: 2, marble: 3, glazed: 1.27, rock: 2, turf: 2, mud: 1.3, props: 1,
  'bellows:paint': 2.4, 'bellows:dark': 2, 'bellows:rivet': 4, 'bellows:tread': 0.6, 'bellows:bare': 0.8, 'bellows:casing': 6, 'bellows:props': 1,
  'verdigris:copper': 2, 'verdigris:iron': 2.2, 'verdigris:oak': 0.5, 'tallow:steel': 2.2, 'tallow:rubber': 0.9, 'tallow:sacking': 0.3, 'tallow:timber': 1.8, 'tallow:floor': 4.5,
  'ember:props': 1, 'ember:sheet': 1.8, 'ember:rust': 2.2, 'ember:rock': 4, 'ember:cliffa': 1, 'ember:cliffb': 1, 'ember:boulder': 1, 'verdigris:rust': 2.2
};
/** The mean colour of each (sRGB hex): the light bake's bounce and the 3D Off map read a material's `color`, which is only a tint here. */
export const SKIN_MEAN = {
  board: 0x949189, pour: 0x9a9790, cast: 0x9b978f, brick: 0x7d6050, ashlar: 0x9a958a, tiles: 0x70685d, marble: 0x7d7b78, glazed: 0xc8c6bd, rock: 0x6d6962, turf: 0x5d583f, mud: 0x59534b, props: 0x6a5a50,
  'bellows:paint': 0xa0a2a2, 'bellows:dark': 0x4e4d4f, 'bellows:rivet': 0x868989, 'bellows:tread': 0x7b7c7e, 'bellows:bare': 0xc9c9c9, 'bellows:casing': 0xa9aaab, 'bellows:props': 0x6f6b66,
  'verdigris:copper': 0x6f877c, 'verdigris:iron': 0x45413c, 'verdigris:oak': 0x656057, 'tallow:steel': 0x5e4f44, 'tallow:rubber': 0x2e2c2a, 'tallow:sacking': 0xa6967d, 'tallow:timber': 0x837565, 'tallow:floor': 0x857f76,
  'ember:props': 0x665f5c, 'ember:sheet': 0x7c7974, 'ember:rock': 0x544d48, 'ember:cliffa': 0x574f4a, 'ember:cliffb': 0x47423e, 'ember:boulder': 0x57524e, 'verdigris:rust': 0x6e523f
};

export const wearSkin = wardrobe({ key: 'bw-skin', picture, metres: SKIN_METRES, mean: SKIN_MEAN });

/**
 * WHAT THE WATER LEAVES. Rain carries soot and lime down every upright face from its coping, and where it has run off copper it leaves green.
 * Where a face stands in the brine there is a tide mark: weed and wet to the line, salt dried white over it. Colour and roughness only.
 *
 * `runs` how strong the dark and white runs are; `green` the copper's; `tide` 1 on a face that stands in either water.
 */
/** The insides of the roofed rooms, to the middle of their walls: [x0, x1, y0, y1, z0, z1]. */
const INSIDE = [
  [HALL.minX - 0.3, HALL.maxX + 0.3, HALL.floor - 0.3, HALL.crown + 0.2, HALL.minZ - 0.3, HALL.maxZ + 0.3], [TOWER.minX - 0.3, TOWER.maxX + 0.3, CREST - 0.3, CREST + TOWER.roof + 0.2, TOWER.minZ - 0.3, TOWER.maxZ + 0.3],
  ...ROOMS.filter(r => r.shell !== 'cage').map(r => [r.rect.minX - 0.2, r.rect.maxX + 0.2, r.floor - 0.3, r.floor + Math.max(r.top || 5, r.ridge || 0), r.rect.minZ - 0.2, r.rect.maxZ + 0.2])
];

export function applyWear(mat, { runs = 0.6, green = 0.3, tide = 0, top = 0.15 } = {}) {
  if (!mat || mat.userData.bwWear) return mat;
  mat.userData.bwWear = true;
  const { U, share } = sharedUniforms('bw-wear', [runs, green, tide, top], () => ({ runs: uniform(runs), green: uniform(green), top: uniform(top) }));
  let S = null;
  const at = () => S || (S = (() => {
    const P = positionWorld, N = surfaceNormalWorld(), up = N.y.toVar('bwUp'), side = float(1).sub(smoothstep(0.3, 0.6, abs(up))).toVar('bwSide');
    // Along the wall: whichever way it runs.
    const s = mix(P.z, P.x, smoothstep(0.45, 0.55, abs(N.z))).toVar('bwS');
    const wide = weatherNoise(vec2(s.mul(0.32), P.y.mul(0.05).add(s.mul(0.02)))).toVar('bwWide');
    const fine = weatherNoise(vec2(s.mul(3.1), P.y.mul(0.11).add(4))).toVar('bwFine');
    const mott = weatherNoise(vec2(s.mul(0.6).add(9), P.y.mul(0.6))).toVar('bwMott');
    const dark = smoothstep(0.42, 0.85, wide.mul(0.55).add(fine.mul(0.5))).mul(U.runs).mul(side);
    const lime = smoothstep(0.66, 0.92, weatherNoise(vec2(s.mul(1.3).add(31), P.y.mul(0.16))).mul(0.7).add(fine.mul(0.35))).mul(U.runs).mul(side).mul(0.55);
    const cu = smoothstep(0.55, 0.85, weatherNoise(vec2(s.mul(0.21).add(17), P.y.mul(0.03))).mul(0.75).add(fine.mul(0.3))).mul(U.green).mul(side);
    // On what faces up: dirt in patches.
    const dirt = smoothstep(0.45, 0.8, mott.mul(0.6).add(wide.mul(0.5))).mul(U.top).mul(smoothstep(0.6, 0.9, up));
    // Rain does not run down the inside of a wall.
    const within = INSIDE.map(([x0, x1, y0, y1, z0, z1]) => step(x0, P.x).mul(step(P.x, x1)).mul(step(y0, P.y)).mul(step(P.y, y1)).mul(step(z0, P.z)).mul(step(P.z, z1))).reduce((p, q) => max(p, q));
    const out = float(1).sub(within).toVar('bwOut');
    const o = { dark: dark.mul(out), lime: lime.mul(out), cu: cu.mul(out), dirt, wet: float(0), salt: float(0), weed: float(0) };
    if (tide) {
      const line = mix(float(BASIN.water + 1.5), float(LAGOON.water + 0.55), smoothstep(WALL.west + 1.5, WALL.west - 0.5, P.x)).add(wide.sub(0.5).mul(0.9)).add(mott.sub(0.5).mul(0.35)).toVar('bwLine');
      o.wet = smoothstep(line.add(0.12), line.sub(0.1), P.y).toVar('bwWet');
      o.weed = smoothstep(line.sub(0.25), line.sub(1.1), P.y).mul(smoothstep(0.25, 0.6, mott.mul(0.6).add(fine.mul(0.5))));
      o.salt = smoothstep(line.add(0.9).add(fine.mul(0.8)), line.add(0.1), P.y).mul(float(1).sub(o.wet)).mul(smoothstep(0.3, 0.7, fine.mul(0.5).add(mott.mul(0.6))));
    }
    return o;
  })());
  return addPatch(mat, {
    key: `bw-wear:${tide ? 1 : 0}`, share,
    setup() { S = null; },
    color(c) {
      const o = at(), rgb = c.rgb.toVar();
      rgb.mulAssign(vec3(1).sub(vec3(0.62, 0.64, 0.68).mul(o.dark)));
      rgb.assign(mix(rgb, vec3(0.62, 0.60, 0.55), o.lime));
      rgb.assign(mix(rgb, vec3(0.115, 0.215, 0.175), o.cu.mul(0.75)));
      rgb.mulAssign(vec3(1).sub(vec3(0.42, 0.44, 0.48).mul(o.dirt)));
      if (tide) {
        rgb.assign(mix(rgb, vec3(0.66, 0.66, 0.60), o.salt.mul(0.75 * tide)));
        rgb.assign(mix(rgb, rgb.mul(vec3(0.36, 0.38, 0.33)), o.wet));
        rgb.assign(mix(rgb, vec3(0.022, 0.030, 0.012), o.weed.mul(0.85)));
      }
      return vec4(rgb, c.a);
    },
    ...(tide ? { roughness: r => mix(r, 0.35, at().wet.mul(0.7)) } : {})
  });
}
