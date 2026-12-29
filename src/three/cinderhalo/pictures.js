/**
 * cinderhalo/pictures.js — the photographs and scanned shapes Cinder Halo is built with (`public/textures/cinderhalo/real/`, CC0, see LICENSE.md in the
 * folder above it; made by `tools/scans/prep_cinderhalo_real.py`). How they come, and what stands in for them, is `scan/store.js`.
 */

import { pictureStore, plain } from '../scan/store.js';
import { realPicture } from '../scan/shared-pictures.js';
import { pieceStore } from '../scan/pieces.js';
import { kit, thin } from '../lib/lite.js';
import PROPS from '../world-data/cinderhalo-props.json' with { type: 'json' };

export const REAL = '/textures/cinderhalo/real';

const shapes = pieceStore(PROPS), thinned = new Map();
export const { pieceSize } = shapes;
/** Shapes that carry no picture of their own: they wear one of the world's skins. */
export const BARE = new Set(['sack', 'ra', 'rb', 'rc', 'rd', 're', 'rf', 'rg']);
/** Made of thin tube: thinned, it falls to pieces. */
const SPINDLY = new Set(['truck', 'cart', 'trolley', 'ladder', 'stool', 'geiger', 'camera', 'rack']);
/** A scanned piece, for the caller to keep. `cell` (metres of the piece as scanned) thins it for small or far copies; the light version thins every one. */
export function pieceGeometry(name, cell = 0) {
  const c = kit.lite && !SPINDLY.has(name) ? Math.max(cell * 1.6, Math.max(...pieceSize(name)) * 0.055) : cell; if (!c) return shapes.pieceGeometry(name);
  const k = `${name}|${c.toFixed(4)}`; if (!thinned.has(k)) thinned.set(k, thin(shapes.pieceGeometry(name), c)); return thinned.get(k).clone();
}
/** The scanned pieces off the disk, for a Node check that counts what a browser draws; elsewhere in Node a box stands in for each. */
export async function piecesFromDisk() {
  const fs = globalThis.process.getBuiltinModule('node:fs');
  await shapes.preparePieces(`data:application/octet-stream;base64,${fs.readFileSync(new URL(`../../../public${REAL}/props.bin`, import.meta.url)).toString('base64')}`);
}

export const { picture, fetchSkins, prepare } = pictureStore({
  early: {
    // Row 0 is the horizon: sqrt(L / 6) as sky.jpg holds it.
    sky: () => plain([[95, 93, 90], [84, 88, 94], [64, 74, 88], [50, 61, 76], [40, 50, 64], [34, 42, 54]], false),
    ash_n: () => plain([[128, 128, 128]], false),
    cinder_c: () => plain([[65, 63, 62]], true), cinder_n: () => plain([[128, 128, 128]], false),
    stone_c: () => plain([[97, 95, 92]], true), stone_n: () => plain([[128, 128, 128]], false),
    prints_n: () => plain([[128, 128, 128]], false), glass_n: () => plain([[128, 128, 20]], false)
  },
  url: (name, small) => {
    // The refinery's aluminium jacketing, for lagged pipe.
    if (name.startsWith('quicklight:')) return realPicture('quicklight', name.slice(11), small);
    return realPicture('cinderhalo', name, small);
  },
  pieces: () => [shapes.preparePieces(`${REAL}/props.bin`)]
});
