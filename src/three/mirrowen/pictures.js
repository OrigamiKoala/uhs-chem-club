/**
 * mirrowen/pictures.js — the photographs and scanned shapes Mirrowen is built with (`public/textures/mirrowen/real/`, CC0, see LICENSE.md in the
 * folder above it). How they come, and what stands in for them, is `scan/store.js`.
 */

import { pictureStore, plain } from '../scan/store.js';
import { realPicture } from '../scan/shared-pictures.js';
import { pieceStore } from '../scan/pieces.js';
import { kit, thin } from '../lib/lite.js';
import PROPS from '../world-data/mirrowen-props.json' with { type: 'json' };

export const REAL = '/textures/mirrowen/real';

const shapes = pieceStore(PROPS);
export const { pieceSize } = shapes;

/** A scanned shape; a lighter cut of it in the light version. */
const cuts = new Map();
export const pieceGeometry = name => {
  if (!kit.lite) return shapes.pieceGeometry(name);
  // A drum or a crate is light as it is, and creases when it is cut.
  if (!cuts.has(name)) { const g = shapes.pieceGeometry(name); cuts.set(name, g.index.count > 6000 ? thin(g, Math.max(...pieceSize(name)) / 28) : g); }
  return cuts.get(name).clone();
};

export const { picture, fetchSkins, prepare } = pictureStore({
  early: {
    // Row 0 is the horizon: sqrt(L / 6) as sky.jpg holds it.
    sky: () => plain([[94, 95, 97], [88, 92, 97], [78, 86, 94], [68, 78, 90], [60, 72, 88], [56, 68, 86]], false),
    setts_c: () => plain([[120, 120, 119]], true), setts_n: () => plain([[128, 128, 128]], false),
    snow_n: () => plain([[128, 128, 128]], false),
    slush_c: () => plain([[138, 140, 143]], true), slush_n: () => plain([[128, 128, 128]], false),
    ice_c: () => plain([[65, 95, 102]], true), ice_n: () => plain([[128, 128, 70]], false),
    rock_c: () => plain([[97, 97, 97]], true), rock_n: () => plain([[128, 128, 200]], false)
  },
  url: (name, small) => realPicture('mirrowen', name, small),
  pieces: () => [shapes.preparePieces(`${REAL}/props.bin`)]
});
