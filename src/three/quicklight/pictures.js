/**
 * quicklight/pictures.js — the photographs and scanned shapes Quicklight is built with (`public/textures/quicklight/real/`, CC0, see LICENSE.md in
 * the folder above it). How they come, and what stands in for them, is `scan/store.js`.
 */

import { pictureStore, plain } from '../scan/store.js';
import { pieceStore } from '../scan/pieces.js';
import { realPicture } from '../scan/shared-pictures.js';
import { kit, thin } from '../lib/lite.js';
import PROPS from '../world-data/quicklight-props.json' with { type: 'json' };

export const REAL = '/textures/quicklight/real';

const shapes = pieceStore(PROPS);
export const { pieceSize } = shapes;
/** A scanned shape; a lighter cut of it in the light version. */
const cuts = new Map();
export const pieceGeometry = name => {
  if (!kit.lite) return shapes.pieceGeometry(name);
  if (!cuts.has(name)) { const g = shapes.pieceGeometry(name); cuts.set(name, g.index.count > 4000 ? thin(g, Math.max(...pieceSize(name)) / 28) : g); }
  return cuts.get(name).clone();
};

export const { picture, fetchSkins, prepare } = pictureStore({
  early: {
    // Row 0 is the horizon: sqrt(L / 6) as sky.jpg holds it.
    sky: () => plain([[92, 86, 80], [80, 82, 86], [72, 77, 86], [66, 72, 84], [60, 68, 80], [58, 66, 78]], false),
    ropes_c: () => plain([[64, 63, 64]], true), ropes_n: () => plain([[128, 128, 128]], false),
    clink_c: () => plain([[62, 58, 56]], true), clink_n: () => plain([[128, 128, 128]], false),
    gravel_c: () => plain([[85, 84, 83]], true), gravel_n: () => plain([[128, 128, 128]], false),
    slab_c: () => plain([[117, 117, 114]], true), slab_n: () => plain([[128, 128, 128]], false),
    tar_c: () => plain([[65, 64, 64]], true), tar_n: () => plain([[128, 128, 128]], false)
  },
  url: (name, small) => realPicture('quicklight', name, small),
  pieces: () => [shapes.preparePieces(`${REAL}/props.bin`)]
});
