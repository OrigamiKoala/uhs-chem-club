/**
 * tallow/pictures.js — the photographs Tallow is built with (`public/textures/tallow/real/`, CC0, see LICENSE.md in the folder above it).
 * The sky and the ground come before the world does, the pan being the one thing in every view; how they are fetched, held and stood in for
 * is `materials/scan-pictures.js`.
 */

import { makePictures, plain } from '../materials/scan-pictures.js';
import { preparePieces } from './props.js';

export const REAL = '/textures/tallow/real';
const EARLY = {
  // Pale at the horizon (row 0 is v = 0), blue above: sqrt(L / 6) as sky.jpg holds it.
  sky: () => plain([[92, 92, 90], [90, 92, 93], [74, 80, 88], [62, 70, 82], [54, 63, 78], [48, 58, 74]], false),
  crust_c: () => plain([[210, 206, 198]], true),
  crust_n: () => plain([[128, 128, 60]], false),
  grain_n: () => plain([[128, 128, 128]], false)
};

export const { picture, fetchSkins, prepare } = makePictures({
  folder: REAL, early: EARLY, clampV: ['sky'], aniso: { sky: 1 }, also: () => [preparePieces(`${REAL}/props.bin`)]
});
