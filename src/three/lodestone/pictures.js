/**
 * lodestone/pictures.js — the photographs and shapes Lodestone is built with (`public/textures/lodestone/real/`, CC0, see LICENSE.md in the folder
 * above it). How they come, and what stands in for them, is `scan/store.js`. The canyon's rock (`rock.bin`) is carved by
 * `tools/scans/gen_lodestone_rock.py` and read by `rock-mesh.js`.
 */

import { pictureStore, plain } from '../scan/store.js';
import { realPicture } from '../scan/shared-pictures.js';
import { pieceStore } from '../scan/pieces.js';
import { kit, thin } from '../lib/lite.js';
import { isTouchPrimary } from '../tier.js';
import PROPS from '../world-data/lodestone-props.json' with { type: 'json' };
import WILD from '../world-data/lodestone-wild.json' with { type: 'json' };
import { unpacked } from '../../shared/packed-file.js';

export const REAL = '/textures/lodestone/real';

/** Two sets, each with one picture: what people left (`props`), and rocks and what grows (`wild`). */
const made = pieceStore(PROPS, () => 'props'), wild = pieceStore(WILD, () => 'wild');
export const setOf = name => (PROPS[name] ? 'props' : 'wild');
const thinned = new Map();
/** A scanned piece, for the caller to keep. `cell` (metres of the piece as scanned) thins it for small or far copies; the light version thins every one. */
export function pieceGeometry(name, cell = 0) {
  const store = PROPS[name] ? made : wild, c = kit.lite ? Math.max(cell * 1.6, Math.max(...store.pieceSize(name)) * 0.055) : cell; if (!c) return store.pieceGeometry(name);
  const k = `${name}|${c.toFixed(4)}`; if (!thinned.has(k)) thinned.set(k, thin(store.pieceGeometry(name), c)); return thinned.get(k).clone();
}
/** The scanned pieces off the disk, for a Node check that counts what a browser draws; elsewhere in Node a box stands in for each. */
export async function piecesFromDisk() {
  const fs = globalThis.process.getBuiltinModule('node:fs');
  for (const [store, f] of [[made, 'props'], [wild, 'wild']]) await store.preparePieces(`data:application/octet-stream;base64,${fs.readFileSync(new URL(`../../../public${REAL}/${f}.bin`, import.meta.url)).toString('base64')}`, f);
}
export const pieceSize = name => (PROPS[name] ? made : wild).pieceSize(name);

let rock = null;
/** The carved canyon as it was packed: from the network in a browser, from the disk in a Node check. */
export function rockFile() {
  if (!rock && globalThis.process?.versions?.node) {
    const fs = globalThis.process?.getBuiltinModule?.('node:fs'), at = new URL(`../../../public${REAL}/rock.bin`, import.meta.url);
    if (fs?.existsSync(at)) { const b = fs.readFileSync(at); rock = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }
  }
  return rock;
}
const fetchRock = () => fetch(`${REAL}/${isTouchPrimary() ? 'small/' : ''}rock.bin`).then(r => (r.ok ? unpacked(r) : null)).then(b => { rock = b; });

export const { picture, fetchSkins, prepare } = pictureStore({
  early: {
    // Row 0 is the horizon: sqrt(L / 6) as sky.jpg holds it.
    sky: () => plain([[128, 115, 103], [145, 130, 116], [130, 133, 136], [92, 103, 118], [73, 86, 104], [57, 71, 88]], false),
    cliff_c: () => plain([[128, 104, 87]], true), cliff_n: () => plain([[128, 128, 215]], false),
    grit_c: () => plain([[104, 76, 60]], true), grit_n: () => plain([[128, 128, 128]], false)
  },
  url: (name, small) => {
    if (name === 'verdigris:plants') return `/textures/verdigris/real/${small ? 'small/' : ''}plants.webp`;   // a cut-out: it keeps its alpha
    return realPicture('lodestone', name, small);
  },
  pieces: () => [made.preparePieces(`${REAL}/props.bin`, 'props'), wild.preparePieces(`${REAL}/wild.bin`, 'wild'), fetchRock()],
  clamped: ['sky', 'verdigris:plants']
});
