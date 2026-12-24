/** bellows/skin.js — the photographed surfaces the works is built in: their sizes and mean colours. How they are worn is `materials/scan-skin.js`. */

import { vec2, vec3, vec4, float, positionWorld, texture, mix, smoothstep, clamp } from 'three/tsl';
import { makeSkins } from '../materials/scan-skin.js';
import { addPatch } from '../gpu/patch.js';
import { picture } from './pictures.js';
import { DECK_MAP } from './works-plan.js';

/** Metres one tile of each skin covers (LICENSE.md). */
export const SKIN_METRES = {
  tread: 0.6, floor: 0.75, paint: 2.4, dark: 2, clad: 5, rivet: 4, casing: 6, concrete: 2.7, bag: 4, canvas: 0.6, rubber: 0.9, bare: 0.8, lag: 2, frost: 0.8, props: 1
};
/** The mean colour of each (sRGB hex): the light bake's bounce and the 3D Off map read a material's `color`, which is only a tint here. */
export const SKIN_MEAN = {
  tread: 0x7b7c7e, floor: 0x565757, paint: 0xa0a2a2, dark: 0x4e4d4f, clad: 0xbdbebd, rivet: 0x868989, casing: 0xa9aaab, concrete: 0x969593, bag: 0x949696, canvas: 0x787469,
  rubber: 0x2f2e2d, bare: 0xc9c9c9, lag: 0xbdbfc0, frost: 0xdbe1e8, props: 0x6f6b66
};

/** Dress a stock material in a skin (`materials/scan-skin.js` has the options). */
export const wearSkin = makeSkins({ id: 'bellows', picture, metres: SKIN_METRES, mean: SKIN_MEAN });

/**
 * What years of boots, weather and paint pots have left on the decks, drawn once for the whole works at 4 cm (`deck.jpg`): R dirt (wash, oil,
 * tide marks at the kerbs, the seams between the plates), G white paint, B where the plate is worn bright. Laid over the tread plate.
 */
export function wearDeck(mat) {
  // Asked for here, not when the shader is built: `fetchSkins` fetches what has been asked for by the time the world stands.
  const map = picture('deck');
  let D = null;
  const at = () => D || (D = texture(map, vec2(positionWorld.x.sub(DECK_MAP.c[0]).div(DECK_MAP.m).add(0.5), float(0.5).sub(positionWorld.z.sub(DECK_MAP.c[1]).div(DECK_MAP.m)))).rgb.toVar('deckMap'));
  return addPatch(mat, {
    key: 'bellows-deck',
    share: '',
    setup() { D = null; },
    color(c) {
      const d = at();
      // Paint wears off the bars first, and takes the dirt with everything else.
      const bar = smoothstep(0.16, 0.42, c.g);
      const paint = d.g.mul(mix(float(1.0), float(0.42), bar.mul(d.b.add(0.35)).min(1.0)));
      const base = mix(c.rgb, vec3(0.62, 0.62, 0.58), paint.mul(0.9));
      return vec4(base.mul(mix(vec3(1.0), vec3(0.44, 0.42, 0.38), d.r)).mul(d.b.mul(0.3).add(1.0)), c.a);
    },
    roughness: r => { const d = at(); return clamp(r.add(d.r.mul(0.16)).sub(d.b.mul(0.14)).add(d.g.mul(0.12)), 0.2, 1.0); }
  });
}
