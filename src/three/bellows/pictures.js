/**
 * bellows/pictures.js — the photographs and renders Bellows is built with (`public/textures/bellows/real/`, see LICENSE.md in the folder
 * above it). The sky and the cloud sea come before the world does, with the sea's shape (`sea.bin`) and the props' (`props.bin`); how they
 * are fetched, held and stood in for is `materials/scan-pictures.js`.
 */

import { makePictures, plain } from '../materials/scan-pictures.js';
import { preparePieces } from './props.js';
import { unpacked } from '../../shared/packed-file.js';

export const REAL = '/textures/bellows/real';
const grey = [170, 176, 186];
const EARLY = {
  // Deep blue at the zenith (the foot of the column is v = 0): sqrt(L / 3) as sky.jpg holds it.
  sky: () => plain([[110, 128, 140], [92, 118, 138], [70, 100, 130], [52, 80, 114], [42, 68, 100]], false),
  far: () => plain([[160, 168, 180], [165, 172, 182], [150, 162, 178], [110, 130, 150]], false),
  near: () => plain([grey], false),
  heads: () => plain([[0, 0, 0], grey], false),
  seah: () => plain([[128, 128, 128]], false)
};

let sea = null;
const fetchSea = () => fetch(`${REAL}/sea.bin`).then(r => (r.ok ? unpacked(r) : null)).then(b => { sea = b; }).catch(() => {});
/** The cloud's shape (`tools/scans/prep_bellows_sky.py`), or null when it did not come (the Node checks): the sea is then level. */
export const seaShape = () => sea;

export const { picture, fetchSkins, prepare } = makePictures({
  folder: REAL, early: EARLY, clampV: ['sky', 'far', 'near', 'heads', 'seah'], aniso: { sky: 1, far: 1, near: 4, heads: 1, seah: 1, tread: 8 },
  also: () => [fetchSea(), preparePieces(`${REAL}/props.bin`)]
});
