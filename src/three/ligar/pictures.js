/**
 * ligar/pictures.js — the photographs and scanned shapes Ligar is built with. How they come, and what stands in for them, is `scan/store.js`.
 *
 * The stone, the ground, the growth and the sky are Ligar's own (`public/textures/ligar/real/`, CC0, see LICENSE.md in the folder above it). Steel, sheet,
 * concrete and the small man-made things are the same scans Quicklight's refinery wears, and the timber is Kettle's: they are read from those folders,
 * so nothing is stored or fetched twice.
 */

import { pictureStore, plain } from '../scan/store.js';
import { pieceStore } from '../scan/pieces.js';
import STONES from '../world-data/ligar-props.json' with { type: 'json' };
import THINGS from '../world-data/quicklight-props.json' with { type: 'json' };

const OWN = '/textures/ligar/real', STEEL = '/textures/quicklight/real', WOOD = '/textures/kettle/real';
/** Which folder a borrowed skin lies in. */
const FROM = { conc: STEEL, forms: STEEL, floor: STEEL, paint: STEEL, worn: STEEL, rust: STEEL, plate: STEEL, chequer: STEEL, sheet: STEEL, profile: STEEL, props: STEEL, timber: WOOD };

const stones = pieceStore(STONES), things = pieceStore(THINGS);
/** A scanned stone (it wears the world's own basalt) or a scanned thing (it wears `props`). */
export const pieceGeometry = name => (STONES[name] ? stones : things).pieceGeometry(name);
export const pieceSize = name => (STONES[name] ? stones : things).pieceSize(name);

export const { picture, fetchSkins, prepare } = pictureStore({
  early: {
    // Row 0 is the horizon: sqrt(L / 6) as sky.jpg holds it.
    sky: () => plain([[100, 90, 82], [84, 84, 88], [70, 76, 88], [66, 72, 82], [62, 66, 76], [60, 63, 70]], false),
    lid_c: () => plain([[93, 93, 90]], true), lid_n: () => plain([[128, 128, 190]], false),
    gravel_c: () => plain([[73, 72, 72]], true), gravel_n: () => plain([[128, 128, 128]], false),
    talus_c: () => plain([[74, 74, 74]], true), talus_n: () => plain([[128, 128, 128]], false),
    moss_c: () => plain([[74, 77, 49]], true)
  },
  url: (name, small) => `${FROM[name.replace(/_[cn]$/, '')] || OWN}/${small ? 'small/' : ''}${name}.jpg`,
  pieces: () => [stones.preparePieces(`${OWN}/props.bin`), things.preparePieces(`${STEEL}/props.bin`)]
});
