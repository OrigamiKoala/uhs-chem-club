/**
 * tallow/pictures.js — the photographs Tallow is built with (`public/textures/tallow/real/`; materials/pictures.js says how they come).
 * The sky and the ground come before the world does: the pan is the one thing in every view.
 */

import { pictureSet, plain } from '../materials/pictures.js';
import { preparePieces } from './props.js';
import { REAL } from './real-folder.js';

export { REAL };
const EARLY = {
  // Pale at the horizon (row 0 is v = 0), blue above: sqrt(L / 6) as sky.jpg holds it.
  sky: () => plain([[92, 92, 90], [90, 92, 93], [74, 80, 88], [62, 70, 82], [54, 63, 78], [48, 58, 74]], false),
  crust_c: () => plain([[210, 206, 198]], true),
  crust_n: () => plain([[128, 128, 60]], false),
  grain_n: () => plain([[128, 128, 128]], false)
};

export const { picture, fetchSkins, prepare } = pictureSet({ real: REAL, early: EARLY, also: () => [preparePieces(`${REAL}/props.bin`)] });
