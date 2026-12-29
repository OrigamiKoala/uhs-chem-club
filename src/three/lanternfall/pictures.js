/**
 * lanternfall/pictures.js — the photographs and measurements Lanternfall is built with (`public/textures/lanternfall/real/`, made by
 * `tools/scans/prep_lanternfall.py` and `prep_lanternfall_far.py`; materials/pictures.js says how they come).
 *
 * Before the world: the snow's relief, the far country (its shape, its colour and its light) and the stars. The rest during the flight.
 */

import { pictureSet, plain } from '../materials/pictures.js';
import { pieces } from '../materials/pieces.js';
import MAN from '../world-data/lanternfall-props.json' with { type: 'json' };
import { unpacked } from '../../shared/packed-file.js';

export const REAL = '/textures/lanternfall/real';
export const { preparePieces, pieceGeometry, pieceSize } = pieces(MAN);

/** Numbers that are no picture: the far country's heights (Int16 decimetres, 1024 bearings x 192 distances) and the stars. */
export const numbers = { far: null, stars: null };
const fetchNumbers = name => fetch(`${REAL}/${name}.bin`).then(r => (r.ok && !/html/.test(r.headers.get('content-type')) ? unpacked(r) : null)).then(b => { numbers[name] = b; }).catch(() => {});

export const { picture, fetchSkins, prepare } = pictureSet({
  real: REAL,
  early: {
    snow_n: () => plain([[128, 128, 110]], false),
    far_c: () => plain([[206, 212, 218]], true),
    far_n: () => plain([[128, 128, 255]], false),
    milky: () => plain([[0, 0, 0]], false)
  },
  clamp: ['far_c', 'far_n', 'milky'],
  also: () => [fetchNumbers('far'), fetchNumbers('stars'), preparePieces(`${REAL}/props.bin`)]
});
