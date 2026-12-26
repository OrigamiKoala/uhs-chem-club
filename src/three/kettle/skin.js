/** kettle/skin.js — the scanned surfaces the works is built in: which there are, how big a tile of each is, and what colour (materials/skin.js). */

import { skins } from '../materials/skin.js';
import { picture } from './pictures.js';

/** Metres one tile of each skin covers (tools/scans/prep_kettle_real.py, LICENSE.md). */
export const SKIN_METRES = {
  brick: 3.36, firebrick: 3.2, sheet: 6.08, shell: 4.8, floor: 5, paver: 2, concrete: 2.71, steel: 2.2, rust: 2.2, iron: 2, plate: 2.5, tread: 0.5,
  timber: 1.8, clinker: 2, ore: 2, rock: 2.7, crust: 4, cinder: 2.6, props: 1
};
/** The mean colour of each (sRGB hex): the light bake's bounce and the 3D Off map read a material's `color`, which is only a tint here. */
export const SKIN_MEAN = {
  brick: 0x624a3f, firebrick: 0x6a5646, sheet: 0x64584f, shell: 0x644d40, floor: 0x635c53, paver: 0x493c33, concrete: 0x69645d, steel: 0x4b3f39, rust: 0x624432, iron: 0x3f3834,
  plate: 0x8f8b80, tread: 0x51443b, timber: 0x5e5042, clinker: 0x423d3a, ore: 0x513528, rock: 0x8b7c6c, crust: 0x898175, cinder: 0x514b44, props: 0x58524c
};

/** Dress a stock MeshStandardMaterial in one of them: `wearSkin(mat, name, options)`. */
export const wearSkin = skins({ picture, metres: SKIN_METRES, mean: SKIN_MEAN, key: 'kettle-skin' });
