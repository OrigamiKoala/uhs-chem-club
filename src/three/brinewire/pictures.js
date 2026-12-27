/**
 * brinewire/pictures.js — the photographs and shapes Brinewire is built with (`public/textures/brinewire/real/`, CC0, see LICENSE.md in the folder
 * above it). How they come, and what stands in for them, is `scan/store.js`. A name with a world's name before it (`tallow:steel`) is that
 * world's surface: rolled steel, tread plate and rubber are the same stuff in every works, so they are one file and not five.
 */

import { pictureStore, plain } from '../scan/store.js';
import { pieceStore } from '../scan/pieces.js';
import { prepareLand } from './land-grid.js';
import { kit, thin } from '../lib/lite.js';
import OWN from '../world-data/brinewire-props.json' with { type: 'json' };
import BELLOWS from '../world-data/bellows-props.json' with { type: 'json' };
import EMBER from '../world-data/ember-props.json' with { type: 'json' };

export const REAL = '/textures/brinewire/real';

/** The scanned things: this world's own, Bellows' and Ember Reach's, each set sharing one picture (`props`, `bellows:props`, `ember:props`). */
const own = pieceStore(OWN, () => 'props'), bellows = pieceStore(BELLOWS, () => 'props'), ember = pieceStore(EMBER, p => (p.rock ? 'rocks' : 'props'));
const SETS = { '': own, 'bellows:': bellows, 'ember:': ember };
const setOf = name => { const i = name.indexOf(':') + 1; return [SETS[name.slice(0, i)], name.slice(i)]; };
/** A scanned shape; a lighter cut of it in the light version (cliffs and blocks have theirs already: `crag`, `block*`). */
const cuts = new Map();
export const pieceGeometry = name => {
  const [s, n] = setOf(name);
  if (!kit.lite || /^(crag|block)/.test(n)) return s.pieceGeometry(n);
  // A drum or a crate is light as it is, and creases when it is cut.
  if (!cuts.has(name)) { const g = s.pieceGeometry(n); cuts.set(name, g.index.count > 6000 ? thin(g, Math.max(...s.pieceSize(n)) / 28) : g); }
  return cuts.get(name).clone();
};
export const pieceSize = name => { const [s, n] = setOf(name); return s.pieceSize(n); };

export const { picture, fetchSkins, prepare } = pictureStore({
  early: {
    // Row 0 is the horizon: sqrt(L / 6) as sky.jpg holds it.
    sky: () => plain([[88, 92, 100], [84, 90, 100], [78, 86, 98], [72, 82, 98], [74, 82, 98], [94, 98, 108]], false),
    // Row 0 is the bottom: a third for what grows, two for the slopes and the sky.
    land: () => plain([[160, 0, 40], [128, 128, 235], [128, 128, 235]], false)
  },
  url: (name, small) => {
    const [from, file] = name.includes(':') ? name.split(':') : ['brinewire', name];
    if (file === 'plants') return `/textures/${from}/real/${small ? 'small/' : ''}plants.webp`;   // a cut-out: it keeps its alpha
    return `/textures/${from}/real/${small ? 'small/' : ''}${file}.jpg`;
  },
  pieces: () => [own.preparePieces(`${REAL}/props.bin`, 'props'), bellows.preparePieces('/textures/bellows/real/props.bin', 'props'),
    ember.preparePieces('/textures/ember/real/props.bin', 'props'), ember.preparePieces('/textures/ember/real/rocks.bin', 'rocks'), prepareLand(`${REAL}/land.bin`)],
  clamped: ['sky', 'land', 'verdigris:plants']
});
