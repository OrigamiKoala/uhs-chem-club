/** ligar/skin.js — Ligar's scanned surfaces (`scan/skin.js` says how one is worn): how large a tile of each is, and its mean colour. */

import { wardrobe } from '../scan/skin.js';
import { picture } from './pictures.js';

/** Metres one tile of each skin covers (LICENSE.md). */
export const SKIN_METRES = {
  face: 2.4, lid: 2, gravel: 2.5, talus: 2.9, moss: 2.2, mud: 2.2,
  conc: 2.7, forms: 2, floor: 3, paint: 2.2, worn: 2.2, rust: 2.2, plate: 2, chequer: 1, sheet: 2.7, profile: 2.4, props: 1, timber: 1.8
};
/** The mean colour of each (sRGB hex), for the light bake's bounce and the 3D Off map. */
export const SKIN_MEAN = {
  face: 0x4b4b4b, lid: 0x5d5d5a, gravel: 0x494848, talus: 0x4a4a4a, moss: 0x4a4d31, mud: 0x413e3a,
  conc: 0x8d8b89, forms: 0x787775, floor: 0x767673, paint: 0xc3c2c1, worn: 0x988c88, rust: 0x5f473a, plate: 0x767778, chequer: 0x616262,
  sheet: 0x838384, profile: 0x949494, props: 0x5a524a, timber: 0x5e5042
};
export const wearSkin = wardrobe({ key: 'lg-skin', picture, metres: SKIN_METRES, mean: SKIN_MEAN });
