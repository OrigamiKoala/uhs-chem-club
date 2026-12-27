/**
 * ember/pictures.js — the photographs and shapes Ember Reach is built with (`public/textures/ember/real/`, CC0, see LICENSE.md in the folder
 * above it). How they come, and what stands in for them, is `scan/store.js`. A name that begins `tallow:` is one of Tallow's surfaces
 * (rolled steel, tread plate, timber, rubber are the same stuff in both plants), so it is one file, not two.
 */

import { pictureStore, plain } from '../scan/store.js';
import { REAL as TALLOW } from '../tallow/real-folder.js';
import { preparePieces } from './pieces.js';
import { prepareLand } from './land-grid.js';

export const REAL = '/textures/ember/real';

export const { picture, fetchSkins, prepare } = pictureStore({
  early: {
    // Row 0 is the horizon: sqrt(L / 6) as sky.jpg holds it.
    sky: () => plain([[90, 84, 78], [86, 82, 77], [78, 77, 75], [72, 73, 74], [66, 68, 72], [64, 66, 70]], false),
    cinder_c: () => plain([[79, 71, 68]], true), cinder_n: () => plain([[128, 128, 90]], false),
    talus_c: () => plain([[94, 88, 84]], true), talus_n: () => plain([[128, 128, 128]], false),
    rock_c: () => plain([[84, 78, 72]], true), rock_n: () => plain([[128, 128, 128]], false),
    // Row 0 is the bottom: a third for the rubble and sun, two for the slopes and sky.
    land: () => plain([[0, 0, 128], [128, 128, 230], [128, 128, 230]], false)
  },
  url: (name, small) => {
    const [from, file] = name.startsWith('tallow:') ? [TALLOW, name.slice(7)] : [REAL, name];
    return `${from}/${small ? 'small/' : ''}${file}.${file === 'vine_c' ? 'webp' : 'jpg'}`;   // the vine is a cut-out: it keeps its alpha
  },
  pieces: () => [preparePieces(`${REAL}/props.bin`, 'props'), preparePieces(`${REAL}/rocks.bin`, 'rocks'), prepareLand(`${REAL}/land.bin`)],
  clamped: ['sky', 'land']
});
