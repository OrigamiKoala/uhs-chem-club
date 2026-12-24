/**
 * kettle/pictures.js — the photographs Kettle is built with (`public/textures/kettle/real/`; materials/pictures.js says how they come).
 * The sky and the yard's ground come before the world does.
 */

import { pictureSet, plain } from '../materials/pictures.js';
import { preparePieces } from './props.js';

export const REAL = '/textures/kettle/real';
const EARLY = {
  // Row 0 is v = 0, the horizon: sqrt(L / 6) as sky.jpg holds it.
  sky: () => plain([[88, 84, 78], [80, 78, 74], [66, 66, 66], [56, 57, 60], [50, 52, 56], [46, 48, 53]], false),
  crust_c: () => plain([[140, 131, 118]], true),
  crust_n: () => plain([[128, 128, 120]], false),
  cinder_c: () => plain([[82, 76, 69]], true),
  cinder_n: () => plain([[128, 128, 110]], false)
};

export const { picture, fetchSkins, prepare } = pictureSet({ real: REAL, early: EARLY, also: () => [preparePieces(`${REAL}/props.bin`)] });
