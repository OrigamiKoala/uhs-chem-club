/** tallow/skin.js — the scanned surfaces the plant is built in: which there are, how big a tile of each is, and what colour (materials/skin.js). */

import { skins } from '../materials/skin.js';
import { picture } from './pictures.js';

/** Metres one tile of each skin covers (LICENSE.md). */
export const SKIN_METRES = {
  wall: 6, steel: 2.2, drum: 2, plate: 2.5, pipe: 1, tread: 0.5, concrete: 2.71, floor: 4.5, block: 2, cliff: 1.83, rock: 2.7,
  timber: 1.8, sacking: 0.3, rubber: 0.9, salt: 2, props: 1
};
/** The mean colour of each (sRGB hex): the light bake's bounce and the 3D Off map read a material's `color`, which is only a tint here. */
export const SKIN_MEAN = {
  wall: 0xb3aea0, steel: 0x5e4f44, drum: 0x594940, plate: 0xa09c91, pipe: 0x8e8171, tread: 0x5f5c54, concrete: 0xa39f96, floor: 0x857f76,
  block: 0x9b968c, cliff: 0x9f8e7c, rock: 0x978b7c, timber: 0x837565, sacking: 0xa6967d, rubber: 0x2e2c2a, salt: 0xd8d4cd, props: 0x7a6f62
};

/** Dress a stock MeshStandardMaterial in one of them: `wearSkin(mat, name, options)`. */
export const wearSkin = skins({ picture, metres: SKIN_METRES, mean: SKIN_MEAN, key: 'tallow-skin' });
