/**
 * touchstone/pictures.js — the photographs and scanned shapes the old laboratory is built with. All but the gravel and the plaster are other worlds' files, read where they lie
 * (`brinewire:ashlar` is `public/textures/brinewire/real/ashlar_*.jpg`): a laboratory's tile, stone, oak and slate are the same stuff anywhere.
 * How they come, and what stands in for them, is `scan/store.js`.
 */

import { pictureStore, plain } from '../scan/store.js';
import { realPicture } from '../scan/shared-pictures.js';
import { pieceStore } from '../scan/pieces.js';
import { kit, thin } from '../lib/lite.js';
import PROPS from '../world-data/mirrowen-props.json' with { type: 'json' };

const shapes = pieceStore(PROPS), cuts = new Map();
export const { pieceSize } = shapes;
/** A scanned piece, for the caller to keep; the light version thins the heavy ones. */
export function pieceGeometry(name) {
  if (!kit.lite) return shapes.pieceGeometry(name);
  if (!cuts.has(name)) { const g = shapes.pieceGeometry(name); cuts.set(name, g.index.count > 6000 ? thin(g, Math.max(...pieceSize(name)) / 28) : g); }
  return cuts.get(name).clone();
}

export const { picture, fetchSkins, prepare } = pictureStore({
  early: {
    // Row 0 is the horizon: sqrt(L / 6) as sky.jpg holds it.
    sky: () => plain([[88, 92, 100], [84, 90, 100], [78, 86, 98], [72, 82, 98], [74, 82, 98], [94, 98, 108]], false),
    turf_c: () => plain([[93, 88, 63]], true), turf_n: () => plain([[128, 128, 220]], false)
  },
  url: (name, small) => {
    if (name === 'sky' || name.startsWith('turf')) return realPicture('brinewire', name, small);
    const [from, file] = name.includes(':') ? name.split(':') : ['touchstone', name];
    if (file === 'trees_c' || file === 'plants_c') return `/textures/${from}/real/${small ? 'small/' : ''}${file.slice(0, -2)}.webp`;   // a cut-out: it keeps its alpha
    return realPicture(from, file, small);
  },
  pieces: () => [shapes.preparePieces('/textures/mirrowen/real/props.bin')],
  clamped: ['sky', 'verdigris:trees_c', 'verdigris:plants_c']
});
