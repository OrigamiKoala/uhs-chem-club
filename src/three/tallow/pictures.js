/**
 * tallow/pictures.js — the photographs Tallow is built with (`public/textures/tallow/real/`, CC0, see LICENSE.md in the folder above it).
 * How they come, and what stands in for them, is `scan/store.js`.
 */

import { pictureStore, plain } from '../scan/store.js';
import { preparePieces } from './props.js';
import { REAL } from './real-folder.js';

export { REAL };

export const { picture, fetchSkins, prepare } = pictureStore({
  early: {
    // Pale at the horizon (row 0 is v = 0), blue above: sqrt(L / 6) as sky.jpg holds it.
    sky: () => plain([[92, 92, 90], [90, 92, 93], [74, 80, 88], [62, 70, 82], [54, 63, 78], [48, 58, 74]], false),
    crust_c: () => plain([[210, 206, 198]], true),
    crust_n: () => plain([[128, 128, 60]], false),
    grain_n: () => plain([[128, 128, 128]], false)
  },
  url: (name, small) => `${REAL}/${small ? 'small/' : ''}${name}.jpg`,
  pieces: () => [preparePieces(`${REAL}/props.bin`)]
});
