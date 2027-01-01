/**
 * places.js — Every place the 3D Off pixel game walks, and where its baked map comes from.
 *
 * Pure data, no DOM and no THREE. `tools/gen-pixel-maps.mjs` builds each place from `module`/`className`
 * (the same classes the 3D game walks) and writes `src/pixel/maps/<key>.json`; the game loads that file.
 * `sources` are where a map is baked from; with every src/three/ file they import (tools/lib/pixel-source.mjs)
 * they are hashed into the map, and `verify:pixel` fails on a stale one.
 * `cell` is metres per map cell (each cell is drawn 2 × 2 screen pixels on a world, 4 × 4 aboard).
 */

const worldSources = (module, data = module) => [
  `../src/three/${module}.js`,
  `../src/three/world-data/${data}.json`
];

export const PLACES = Object.freeze({
  ship: { kind: 'ship', cell: 0.25, colours: 40, sources: ['../src/three/ship.js', '../src/three/ship-rooms.js'] },
  erebus: { kind: 'world', worldId: 'erebus', module: 'world', className: 'WorldScene', cell: 0.5, ground: '#b48a52', sources: worldSources('world', 'erebus') },
  tallow: { kind: 'world', worldId: 'unit01', module: 'tallow', className: 'TallowWorld', cell: 0.5, sources: worldSources('tallow') },
  lanternfall: { kind: 'world', worldId: 'unit02', module: 'lanternfall', className: 'LanternfallWorld', cell: 0.5, sources: worldSources('lanternfall') },
  ligar: { kind: 'world', worldId: 'unit03', module: 'ligar', className: 'LigarWorld', cell: 0.5, sources: worldSources('ligar') },
  bellows: { kind: 'world', worldId: 'unit04', module: 'bellows', className: 'BellowsWorld', cell: 0.5, sources: worldSources('bellows') },
  ember: { kind: 'world', worldId: 'unit05', module: 'ember', className: 'EmberReachWorld', cell: 0.5, sources: worldSources('ember') },
  mirrowen: { kind: 'world', worldId: 'unit06', module: 'mirrowen', className: 'MirrowenWorld', cell: 0.5, sources: worldSources('mirrowen') },
  kettle: { kind: 'world', worldId: 'unit07', module: 'kettle', className: 'KettleWorld', cell: 0.5, sources: worldSources('kettle') },
  teeter: { kind: 'world', worldId: 'unit08', module: 'teeter', className: 'TeeterWorld', cell: 0.5, colours: 56, sources: worldSources('teeter') },
  verdigris: { kind: 'world', worldId: 'unit09', module: 'verdigris', className: 'VerdigrisWorld', cell: 0.5, sources: worldSources('verdigris') },
  brinewire: { kind: 'world', worldId: 'unit10', module: 'brinewire', className: 'BrinewireWorld', cell: 0.5, sources: worldSources('brinewire') },
  quicklight: { kind: 'world', worldId: 'unit11', module: 'quicklight', className: 'QuicklightWorld', cell: 0.5, sources: worldSources('quicklight') },
  lodestone: { kind: 'world', worldId: 'unit12', module: 'lodestone', className: 'LodestoneWorld', cell: 0.5, sources: worldSources('lodestone') },
  thornmere: { kind: 'world', worldId: 'unit13', module: 'thornmere', className: 'ThornmereWorld', cell: 0.5, colours: 56, sources: worldSources('thornmere') },
  cinderhalo: { kind: 'world', worldId: 'unit14', module: 'cinderhalo', className: 'CinderHaloWorld', cell: 0.5, sources: worldSources('cinderhalo') },
  touchstone: { kind: 'world', worldId: 'unit15', module: 'touchstone', className: 'TouchstoneWorld', cell: 0.5, colours: 56, sources: worldSources('touchstone') }
});

/** The place key for a Learn world id ('unit03' -> 'ligar'), 'erebus' for the campaign world, or null. */
export function placeForWorld(worldId) {
  for (const [key, p] of Object.entries(PLACES)) if (p.worldId === worldId) return key;
  return null;
}
