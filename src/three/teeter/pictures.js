/**
 * teeter/pictures.js — the photographs, scanned shapes and surveyed numbers Teeter is built with (`public/textures/teeter/real/`, CC0 and public elevation
 * data, see LICENSE.md in the folder above it). How they come, and what stands in for them, is `scan/store.js`.
 */

import { pictureStore, plain } from '../scan/store.js';
import { realPicture } from '../scan/shared-pictures.js';
import { pieceStore } from '../scan/pieces.js';
import { kit, thin } from '../lib/lite.js';
import { prepareLand } from './land-grid.js';
import { farFrom } from './far-plan.js';
import PROPS from '../world-data/teeter-props.json' with { type: 'json' };
import { unpacked } from '../../shared/packed-file.js';

export const REAL = '/textures/teeter/real';

const shapes = pieceStore(PROPS), thinned = new Map();
export const { pieceSize } = shapes;
/** Shapes that carry no picture of their own: they wear one of the world's skins. */
export const BARE = new Set(['sack']);
/** Made of thin parts: thinned, they fall to pieces. */
const SPINDLY = new Set(['ladder', 'truck', 'basket', 'basketb', 'lamp', 'lampb', 'oillamp', 'chalkboard', 'broom', 'spade', 'stool', 'branch', 'branchb', 'bench', 'table']);
/** A scanned piece, for the caller to keep. `cell` (metres of the piece as scanned) thins it for small or far copies; the light version thins every one. */
export function pieceGeometry(name, cell = 0) {
  const c = kit.lite && !SPINDLY.has(name) ? Math.max(cell * 1.6, Math.max(...pieceSize(name)) * 0.055) : cell;
  if (!c) return shapes.pieceGeometry(name);
  const k = `${name}|${c.toFixed(4)}`;
  if (!thinned.has(k)) thinned.set(k, thin(shapes.pieceGeometry(name), c));
  return thinned.get(k).clone();
}
/** The scanned pieces off the disk, for a Node check that counts what a browser draws; elsewhere in Node a box stands in for each. */
export async function piecesFromDisk() {
  const fs = globalThis.process.getBuiltinModule('node:fs');
  await shapes.preparePieces(`data:application/octet-stream;base64,${fs.readFileSync(new URL(`../../../public${REAL}/props.bin`, import.meta.url)).toString('base64')}`);
}

/** The surveyed country: a function (x, z) => height, or null until it has come (and in the Node checks). */
export const country = { height: null };
const prepareFar = url => fetch(url).then(r => (r.ok ? unpacked(r) : null)).then(b => { if (b?.byteLength === 1024 * 192 * 2) country.height = farFrom(new Int16Array(b)); }).catch(() => {});

export const { picture, fetchSkins, prepare } = pictureStore({
  early: {
    // Row 0 is the horizon: sqrt(L / 6) as sky.jpg holds it.
    sky: () => plain([[84, 82, 74], [80, 80, 80], [70, 77, 84], [62, 72, 84], [54, 66, 80], [48, 60, 74]], false),
    clay_c: () => plain([[127, 117, 102]], true), clay_n: () => plain([[128, 128, 128]], false),
    crust_c: () => plain([[208, 205, 199]], true), crust_n: () => plain([[128, 128, 128]], false),
    salt_c: () => plain([[212, 210, 207]], true),
    marl_c: () => plain([[151, 136, 117]], true), marl_n: () => plain([[128, 128, 128]], false),
    rock_c: () => plain([[148, 134, 119]], true), rock_n: () => plain([[128, 128, 128]], false),
    land: () => plain([[128, 128, 255]], false), far_c: () => plain([[140, 124, 100]], true), far_n: () => plain([[128, 128, 255]], false)
  },
  // Metals and paint are Cinder Halo's photographs: the same steel, another place's dust on it.
  url: (name, small) => (name.startsWith('cinderhalo:') ? realPicture('cinderhalo', name.slice(11), small) : `${REAL}/${small ? 'small/' : ''}${name}.jpg`),
  pieces: () => [shapes.preparePieces(`${REAL}/props.bin`), prepareLand(`${REAL}/land.bin`), prepareFar(`${REAL}/far.bin`)],
  clamped: ['sky', 'land', 'far_c', 'far_n']
});
