/**
 * works-plan.js — where the big works stand on Tallow's pan, as data. No THREE. (docs/plans/tallow-structures.md)
 *
 * `rect` is the ground a thing covers, in the world: `verify:tallow` holds every rect clear of the others, of the halls, of the boss's ground, of the spawn
 * and of every place the crew stand. What is over head height may reach past its rect (a boom, a gallery).
 */
export const WORKS = Object.freeze({
  dome: { pos: [-84, 33], turn: -0.873, rect: [-100, -68.2, 17, 49] },
  gallery: { pos: [-44, 33], rect: [-46.2, -41.6, 31.2, 34.8] },
  stacker: { pos: [-78, -35.5], rect: [-101, -57, -61, -31.6] },
  crystalHouse: { pos: [4, -90], rect: [-12, 20, -99, -81.5] },
  tankA: { pos: [33, -91], rect: [24, 42, -100, -82] },
  tankB: { pos: [55, -91], rect: [44.6, 65.4, -101.4, -80.6] },
  sphere: { pos: [82, -89.5], rect: [74, 90, -97.5, -81.5] },
  railway: { x: 84, z0: -58, z1: 430 },
  loadingBin: { pos: [84, -36], rect: [79.4, 88.6, -40.6, -31.4] },
  binGallery: { pos: [60.5, -36], rect: [57.6, 79.2, -38, -34] },
  train: { z: [-36, 38] },
  harvester: { pos: [-79, -9], rect: [-90.5, -67.5, -14, -4] },
  dryer: { pos: [-15.5, -15.2], rect: [-25.8, -5, -18.4, -11.6] },
  elevator: { pos: [-9.5, -1.3], rect: [-14.6, -3.4, -3.9, 1.6] },
  rack: { z: -7, x: [-45, -38.2, -31.6, -24.4, -17.8, -11.2, -4.2, 2.4, 9, 15.6, 22.6] },
  links: [-28, 18.5],
  exchangers: { pos: [7, -13.4], rect: [1, 13.6, -16.2, -10.8] },
  chemHouse: { pos: [-38, -17], rect: [-43, -32.4, -23, -12] },
  substation: { pos: [64, -20], rect: [56, 72, -27, -13] },
  loader: { pos: [35.4, 16], turn: Math.PI, rect: [32.6, 38.2, 11.2, 20] },
  trailer: { pos: [-33, 14], rect: [-38.4, -27, 12.4, 15.6] },
  tanker: { pos: [-19, 33.2], turn: 0.42, rect: [-24.4, -13.8, 29.6, 36.8] },
  crane: { pos: [21.4, 31.4], turn: 2.2, slew: 0.75, rect: [16.8, 26, 26.4, 36.4] },
  scaffold: { pos: [-46.9, -40.4], rect: [-47.9, -46, -41, -31.6] },
  /** [kind, x, z, turn]: the yard's small things (`works/yard.js`). */
  small: [
    ['pallets', -28.5, 11.0, 1.62], ['pallets', -28.5, 4.6, 1.5], ['empties', -28.6, 1.4, 0.2], ['reel', 32.4, 24.8, 0.3], ['reel', 34.6, 23.4, 1.7], ['reel', 51.2, -23.6, 0.9],
    ['gas', 26.6, 9.9, Math.PI / 2], ['pipes', 8.6, 21.4, 0.06], ['ibc', -31.0, -15.8, 1.6], ['skip', 34.4, -4.6, 0.35], ['barrow', 30.9, 11.4, 2.4], ['lights', -17.6, 24.8, 2.5],
    ['bench', -36.4, 4.2, 0.4], ['sleepers', 79.0, 8.6, 1.5], ['wheelset', 79.6, 14.6, 0.2], ['spools', 1.6, -79.0, 0.1], ['spools', -34.0, -27.4, 0.9], ['tubes', -49.6, -36.4, 0.05],
    ['pallets', -63.4, 51.4, 0.8], ['empties', -60.6, 52.8, 0.5], ['ibc', 22.4, -84.6, 0.1], ['skip', -14.4, -72.6, 0.1], ['pipes', 45.6, -68.6, 0.03], ['lights', -57.4, 26.4, 1.2], ['reel', -53.6, -26.4, 0.4], ['bench', 13.0, -78.8, 0.2], ['barrow', -66.0, 28.6, 1.0]
  ],
  /** [x, z, height, wheel radius, still] beside the ponds. */
  pumps: [[74, 20.5, 11, 2.5, false], [-68.4, -25.6, 9.5, 2.2, false], [62.6, -57.6, 10.5, 2.4, false], [-55.2, 55.5, 9.5, 2.2, false], [73.5, 46.5, 10, 2.3, true]],
  /** The pole lines: [x, z] of each pole, in order. */
  poles: [
    [[74, -78.8], [47, -79.4], [22, -79.8], [-16, -79.8], [-46, -79.4], [-78, -80]],
    [[53.6, -30.4], [55.6, -8], [55.2, 18], [50.6, 48.6], [28, 58.5], [2, 60], [-24, 59.5], [-52, 60]]
  ],
  /** Floodlight masts over the yard. */
  floods: [[-29.6, 8.2], [30.2, 27.5], [-14.6, 22.6], [27.6, -8.0]]
});
/** Every ground rect as { name, minX, maxX, minZ, maxZ }. */
export const worksRects = () => Object.entries(WORKS).filter(([, w]) => w.rect).map(([name, { rect: [minX, maxX, minZ, maxZ] }]) => ({ name, minX, maxX, minZ, maxZ }));
