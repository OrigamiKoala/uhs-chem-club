/**
 * photo-stills.mjs — short headless stills of a photographed world (Tallow, Lanternfall, Bellows, Ember Reach, Kettle, Verdigris, Mirrowen, Brinewire, Quicklight, Lodestone, Cinder Halo, Teeter)
 * from fixed eye-level views, with what each view costs to draw.
 *
 * Starts its own server (own port and cache, closed at the end). The page is the real game at 3D On; the camera is stood at each place.
 * It also runs on a machine with no GPU (`--soft`): Chromium's software WebGPU is let past the app's weak-GPU check, so the desktop picture
 * (TRAA, occlusion, clustered lamps) is what is saved. That takes seconds a frame; the frame times it gives mean nothing, the draw and
 * triangle counts do.
 *
 *   node tools/photo-stills.mjs <outdir> [view ...] [--world=tallow|lanternfall|bellows|ember|kettle|verdigris|mirrowen|brinewire|quicklight|lodestone|cinderhalo|teeter|touchstone] [--size=1280x720] [--soft] [--webgl] [--full] [--phone] [--eval=expr] [--pick=0.5,0.6;...] [--port=3031]
 *   a view is a name in VIEWS or name:x,z,h,tx,tz,ty   (`h` eye height over the ground, `@y` absolute; `ty` absolute)
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import base from '../vite.config.js';
import lanternfallData from '../src/three/world-data/lanternfall.json' with { type: 'json' };
const { chromium } = createRequire(import.meta.url)('playwright');

const TALLOW = {
  spawn: [0, 44, 1.7, 0, 0, 1.6], hall: [8, 24, 1.7, 30, -10, 3], evap: [-10, -14, 1.7, -16, -40, 4],
  in1: [23.5, 5.5, 1.7, 17, 4, 1.4], in2: [-2, -36.5, 1.7, -4, -43, '-4.2'], in3: [38, -12.5, 1.7, 36, -18, 1.4], in4: [33, -46.5, 1.7, 31, -52, 1.4],
  in5: [-7, 14.5, 1.7, -8.69, 9, 1.4], in6: [-18.5, 14.5, 1.7, -20.09, 9, 1.4],
  row: [-28, -20, 1.7, 32, -36, 3], tower: [-10, -52, 1.7, -28, -66, 8], pad: [30, 58, 1.7, 42, 50, 1], belt: [2, 22, 1.7, 6, 4, 4],
  horizon: [-30, 46, 1.7, -160, 160, 8], ground: [4, 40, 1.7, 4.5, 36.5, 0], hauler: [40, 20, 1.7, 20, 40, 2]
};
/** Lanternfall: round the lake by the walk, then every room from inside its door (in1..in10). */
const LANTERNFALL = {
  spawn: [10, 40, 1.6, 0, -30, 9], yard: [-6, 47, 1.6, -40, 20, 4], lake: [4, 33, 1.6, -10, -18, 5], pad: [8, 50, 1.6, 22, 58, 1.5], ground: [10, 42, 1.6, 10.6, 38.5, 2],
  east: [44, 24, 1.6, 40, -16, 8], crossing: [12, -72, 1.6, -30, -76, 15], glacier: [0, -74, 1.6, 6, -30, 14], west: [-56, -30, 1.6, -84, -33, 26], erratic: [-56, 12, 1.6, -44, 2, 9],
  camp: [-20, 50, 1.6, -26, 40, 2.4], sky: [10, 46, 1.6, -4, -40, 40], south: [0, 44, 1.6, -10, 120, 6]
};
for (const [i, s] of lanternfallData.sites.entries()) {
  const [x, y, z] = s.pos, fx = (s.approachPos[0] - x) / 4.6, fz = (s.approachPos[2] - z) / 4.6, at = (f, r) => [x + fx * f + fz * r, z + fz * f - fx * r];
  LANTERNFALL[`in${i + 1}`] = [...at(7.4, 1.8), `@${y + 1.6}`, ...at(-3, -0.4), y + 1.9];
  LANTERNFALL[`side${i + 1}`] = [...at(5.6, -4.2), `@${y + 1.6}`, ...at(-1, 6), y + 2.2];
}
// Ember Reach: `@y` heights are absolute, for the views that stand off the walk.
const EMBER = {
  spawn: [26, 66, 1.6, -6, 60, 24.8], rim: [30, 60, 1.6, -10, -150, -14], pad: [48, 66, 1.6, 66, 78, 24.4], ramp1: [12, 62, 1.6, -30, 58, 17],
  road1: [-14, 38, 1.6, 30, 42, 19.5], cliff1: [16, 35.5, 1.6, 14, 44, 21], road2: [70, 14, 1.6, 10, 16, 13.5], road3: [-50, -10, 1.6, 10, -8, 8],
  arena: [0, -42, 1.6, 0, -120, -8], lake: [-10, -70.5, 1.6, -12, -155, -20], hall: [28, -38, 1.6, 40, -28, 3], plant: [10, -36, 1.6, -26, -54, 3],
  ground: [2, 15, 1.6, 3, 12.5, 12], up: [0, -50, 1.6, 20, 20, 12],
  in1: [-5, 46, 1.6, -5, 54, 19.2], in2: [27, 49.1, 1.6, 37, 49.1, 19.2], in3: [51, 21, 1.6, 51, 30, 13.2], in4: [5.5, 21, 1.6, 5.5, 30, 13.2],
  in5: [-28.8, -3, 1.6, -28.8, 6, 7.4], in6: [15, 1.1, 1.6, 5, 1.1, 7.2], in7: [36, -27.5, 1.6, 36, -18, 1.6], out4: [5.5, 27, 1.6, 5.5, 0, 12],
  // The great works (`docs/plans/ember-grand-works.md`).
  rig: [-20, 64, 1.7, -84, 92, 44], towers: [-55, -12, 1.7, -128, -49, 30], station: [-8, -71.2, 1.7, 40, -110, 4], plug: [-22, -71, 1.7, -60, -170, -8], river: [-8, -71.2, 1.7, 75, -290, 0], sulphur: [90, 58.6, 1.7, 116, 32, 20],
  sep: [74, -30, 1.7, 100, -18, 8], bridge: [70, -36, 1.7, 68, -18, 12], exch: [-12, 36, 1.7, -17, 28, 19], rack: [20, 38, 1.7, 30, 28, 21], ropes: [60, 37, 1.7, 20, 22, 26], glass: [-12, 12, 1.7, -6, 4, 13.5],
  core: [-14, -9, 1.7, -6, -20, 8.5], switch: [-46, -8, 1.7, -56, -22, 9], domes: [-28, 36, 1.7, -80, 30, 22], gas: [52, 60, 1.7, 51, 50, 27], truck: [29, 83, 1.7, 38, 88, 25], over: [80, -120, '@50', 0, 10, 0],
  ex1: [-8, 46.5, 1.7, -12, 51.4, 19], boil: [49, 25, 1.7, 44, 27.4, 13.8], rotor: [36, -28, 1.7, 42, -23, 1.2]
};
const BELLOWS = {
  spawn: [-2, 60, 1.6, 0, 20, 4], deck: [2, 64, 1.6, 3, 56, 0], apron: [6, 34, 1.7, 0, -10, 9], stage: [16, 90, 1.7, -20, 40, 4], pad: [-14, 88, 1.7, 6, 76, 0],
  west: [-20, 30, 1.7, -75, 25, 16], sphere: [-56, 38, 1.7, -75, 25, 18], tower: [16, -30, 1.7, 0, -10, 8], holder: [-8, -46, 1.7, -34, -55, 4],
  moor: [46, 10, 1.7, 67, 25, 16], cold: [46, -34, 1.7, 57, -63, 26], cradle: [-46, 80, 1.7, -67, 69, 3], rail: [12, 38, 1.7, 40, 60, -8], sea: [23, 92, 1.7, 80, 160, -20],
  // The yards round the walk.
  lungs: [-13, 34, 1.7, -36, -6, 6], westyard: [-30, 30, '@18', -73, -42, 2], columns: [44, -34, 1.7, 92, -60, 24], coolers: [46, -34, 1.7, 31, 0, -8], tower2: [12, 36, 1.7, 32, 44, 12], ship: [22, 90, 1.7, 96, 84, 20],
  south: [-2, 60, 1.7, 0, 120, 8], gear: [-14.4, 78, 1.7, -19, 72.5, 1.2], east2: [10, 34, 1.7, 60, -30, 12], far: [-60, 130, '@60', 60, 0, 0],
  over: [60, 120, '@60', -10, 0, 0], under: [-52, 86, '@-22', 0, 60, -4], sun: [22, 70, 1.7, -60, 48, 20], up: [-8, 36, 1.7, 0, -10, 22],
  in1: [-69.2, 27.6, 1.7, -78.4, 24.4, 9.6], in2: [5.6, -15, 1.7, -3.4, -17.6, -2.4], in3: [-28.4, -53, 1.7, -37.4, -55.6, -6.4],
  in4: [60, 27.4, 1.7, 72.4, 24.6, 5.8], in5: [-64.6, 74.6, 1.7, -67.4, 65.6, -3.2], in6: [59.4, -57.6, 1.7, 56.4, -66.4, 13.8],
  in8: [12.4, 46.6, 1.7, 14.2, 53, 19.3], in9: [33.9, 22.6, 1.7, 35.7, 29, 13.3]
};
const VERDIGRIS = {
  spawn: [63, 42, 1.65, 36, 40, 1.6], stage: [84, 70, 1.65, 50, 30, 2], w1: [50, 45, 1.65, 20, 34, 3], reeds: [36, 56, 1.65, 60, 90, 0.5], bridge: [12, 52, 1.65, 12, 30, 3],
  gate: [12, 42, 1.65, 12, 20, 2], ward: [12, 21, 1.65, -10, -30, 4], keep: [-4, -5.2, 1.65, 13, -28, 5], west: [-37.6, 0, 1.65, -54, 24, 5], north: [-17, -30, 1.65, -8, -62, 5],
  pump: [30, -34, 1.65, 26, -66, 1], breach: [-28, -50, 1.65, -40, -66, 1], tower: [20, 20, 1.65, 40, 20, 5], water: [12, 10, 1.65, 6, 6, -0.6], plank: [44, 45, 1.65, 41, 45.4, 0],
  far: [90, 60, 1.65, 200, 20, 6], stair: [-3.6, -4.4, 1.65, -3.6, 6, -1.6],
  r1: [17.2, 31.8, 1.65, 26, 31.8, 1.4], r2: [34.8, 20, 1.65, 44, 20, '3.4'], r3: [-3.6, 9.6, 1.65, -3.6, 18, '-1.3'], r4: [-54, 21, 1.65, -54, 30, '4.2'], r5: [-37.6, -34.8, 1.65, -37.6, -44, '-0.6'],
  r9: [29.2, -5.2, 1.65, 38, -5.2, '-1'], r6: [7.2, -28, 1.65, 17, -28, '6.4'], r7: [-7.4, -57.8, 1.65, -7.4, -67, '2.6'], r8: [-43.4, -56, 1.65, -53, -56, '-2.2'],
  r3b: [2, 12, 1.65, -12, 15, '-1.4'], r8b: [-54, -52, 1.65, -44, -61, '-2.4'],
  r10: [68.6, 25.2, 1.65, 68.6, 16, '-0.9'], r10l: [72.6, 23.6, 1.65, 63, 17.6, '-1.2'], r10r: [65, 22.6, 1.65, 75, 17.4, '-1.3'], r11: [69.8, 84.8, 1.65, 69.8, 94, '-0.9'], r11l: [66.4, 87, 1.65, 76, 91.6, '-1.3'], r11r: [73.4, 87, 1.65, 64, 91.4, '-1.4'],
  outer: [76, 40, 1.65, 68, 24, 1]
};
// Mirrowen: from the terrace down and round the quays, then every room from inside its door (in1..in7).
const MIRROWEN = {
  spawn: [24, 50, 1.6, 6, 20, 5.8], terrace: [50, 47, 1.6, 10, -40, 4], stair: [-10, 48, 1.6, -30, 0, 2], quay: [10, 36, 1.6, -30, 10, 3], basin: [-30, 24, 1.6, 20, -40, 2],
  mole: [46, 18, 1.6, 46, -60, 4], tanker: [48, -20, 1.6, 64, 8, 5], head: [62, -68, 1.6, 40, -90, 5], arena: [62, -70, 1.6, 62, -140, 2], dockrim: [24, -64, 1.6, 18, -84, -4],
  dock: [12, -92, 1.6, 19, -72, -3], north: [-20, -66, 1.6, -60, -80, 4], canal: [-44, -48, 1.6, -100, -49, 3], shore: [-50, -20, 1.6, -20, -20, 3], west: [-60, 10, 1.6, -110, -10, 4],
  town: [30, 34, 1.6, 20, 130, 16], pad: [48, 70, 1.6, 66, 76, 5], ground: [0, 34, 1.6, 1.5, 31, 0], over: [90, 100, '@60', -10, -30, 0], sea: [60, -90, 1.6, 0, -330, 10],
  in1: [11, 12, 1.6, 13, 0, 3.2], in2: [65, -35.5, 1.6, 65, -48, -2.6], in3: [31.5, -85, 1.6, 44, -85, -5.2], in4: [-81.5, -53, 1.6, -94, -49, -1.8], in5: [-33, -33, 1.6, -20, -33, 1.2], in6: [-33, -13, 1.6, -20, -13, 2.4], in7: [-13, 11, 1.6, -26, 6, -0.6], in8: [83.6, -85, 1.6, 96, -85, 1.5], in10: [-76.6, -23.2, 1.7, -83, -25, 1.3], in11: [-76.6, 12.8, 1.7, -83, 11, 1.3], gas: [66, -74, 1.6, 88, -86, 4]
};
// Brinewire (unit10): the crest, both faces of the dam, the foot, the gallery and the six rooms (in1..in6).
const BRINEWIRE = {
  spawn: [-29, -67, 1.6, -29, 0, 12], yard: [-10, -72, 1.6, -40, -30, 14], pad: [-20, -70, 1.6, -38, -82, 13], road: [-29, -20, 1.6, -29, 60, 12.5], lagoon: [-33, 12, 1.6, -120, -20, 10], pylons: [-33, -50, 1.6, -90, 40, 16],
  east: [1, -68, 1.6, 40, 20, 0], ramp: [7, 56, 1.6, 8, -20, 6], landing: [8, 9, 1.6, -4, 8, 7.4], foot: [30, -50, 1.6, 4, -20, 7], face: [44, -48, 1.6, 0, 20, 8], arena: [34, -58, 1.6, 34, -74, 2], yardS: [-10, 74, 1.6, -30, 0, 14],
  gallery: [-5.5, 27, 1.6, -5.5, -34, 7.6], ground: [-29, -40, 1.6, -28, -37, 12], over: [90, 100, '@60', -15, -10, 4], lagoonOver: [-120, 60, '@40', -20, -20, 8], horizon: [2, -70, 1.6, 200, 60, 6],
  in1: [-36.2, -33.6, 1.6, -46, -36, 13.4], in2: [-36.2, -6, 1.6, -45, -8.4, 13.4], in3: [-10.2, 22.4, 1.6, -20, 20.2, 7.4], in4: [-10.2, -1, 1.6, -19, -3.4, 7.4], in5: [-10.2, -23.8, 1.6, -20, -26, 7.6], in6: [16.4, -71.8, 1.6, 6, -74, 1.6],
  in7: [-39, -55.3, 1.7, -45.6, -57, 13.3], in8: [-56.4, -78.8, 1.7, -63, -80.6, 13.3],
  in9: [-36.0, 12.7, 1.6, -46, 12.1, 13.4], in9l: [-38.6, 9.7, 1.6, -46, 17.7, 13.1], in9r: [-38.6, 15.3, 1.6, -45, 6.7, 13.1], in10: [-36.0, 44.6, 1.6, -47, 43.8, 13.4], in10l: [-39, 41, 1.6, -46.4, 50, 13], in10r: [-39, 47.6, 1.6, -46, 38, 13.1],
  houses: [-30, 22, 1.6, -42, 46, 15], houseN: [-29, -44, 1.6, -42, -58, 15]
};
// Quicklight (unit11): the laydown yard, the lower grid, the rise, the plot, the flare yard, then every room from inside its door (in1..in6).
const QUICKLIGHT = {
  spawn: [-63, -68.5, 1.6, -40, -68.5, 3], yard: [-90, -58, 1.6, -40, -40, 8], pad: [-64, -60, 1.6, -79, -74.5, 1], b1: [-30, -68, 1.6, 30, -69, 5], a1: [-56, -60, 1.6, -56, 0, 6], cross: [-6, -66, 1.6, -10, 0, 10],
  east: [50, -68, 1.6, 10, -20, 10], b2: [-20, -23, 1.6, -45, -5, 0], reactor: [10, -23, 1.6, -25, 27, 14], a2s: [-6, -10, 1.6, -7, 30, 8], rise: [-6, 14, 1.6, -20, 30, 14], train: [-10, 42, 1.6, 27, 31, 10],
  c1: [40, 41, 1.6, -30, 42, 6], d2: [10, 50, 1.6, 10, 84, 6], c2: [-40, 84, 1.6, 30, 83, 6], arena: [50, 60, 1.6, 80, 82, 12], flare: [44, 84, 1.6, 80, 82, 20], back: [70, 86, 1.6, 0, 20, 10],
  tip: [52, 60, 1.6, 82, 82, 54], flame: [66, 60, '@52', 82, 82, 60], cool: [-7, -24, 1.6, -74, -20, 14], farflare: [58, -58, 1.6, 196, -236, 60], bund: [-40, -20.5, 1.6, -30, -5, -1], lava: [-94, -56, 1.6, -200, 60, 6], over: [110, -120, '@60', -10, 10, 0], overS: [-120, 130, '@55', 0, 20, 5], horizon: [58, -70, 1.6, 300, -60, 10], ground: [-64, -66, 1.6, -62.5, -68, 0],
  in1: [-32, -38.4, 1.6, -42, -41, -2.2], in2: [-1, -45, 1.6, 9, -48, 1.6], in3: [-52, -5, 1.6, -61, -8, -2.4], in4: [-23.4, 33, 1.6, -26, 23, 6.6], in5: [28.6, 36.4, 1.6, 26, 27, 6.6], in6: [-26, 57.4, 1.6, -36, 54, 3.4], in7: [28.6, 77.6, 1.6, 26.6, 68, 6.4], in8: [73.6, 50, 1.6, 71.6, 41, 6.6], in9: [-45.6, 77.6, 1.7, -47.4, 71.2, 6.3]
};
// Lodestone (unit12): the hollow, the canyon run by run, the pothole, the far country, then every alcove from its mouth (in1..in6) and across it (side1..side6).
const LODESTONE = {
  spawn: [44, 86, 1.6, 30, 74, 1.6], hollow: [86, 74, 1.6, 40, 62, 5], camp: [70, 63, 1.6, 86, 58, 3], crane: [58, 64, 1.6, 48, 55, 7], bridge: [16, 74, 1.6, 7, 74, 8], rope: [36, 34, 1.6, 36, 22, 5], span: [-9, 70, 1.6, -10, 56, 5], winch: [-34, -4, 1.6, -34, -24, 6], jogup: [12, 12, 1.6, 22, 12, 0], pad: [48, 66, 1.6, 66, 74, 2], cleft: [36, 74, 1.6, -10, 74, 0], run1: [18, 74, 1.6, -20, 73, 1], bend1: [-9, 70, 1.6, -10, 40, 0], run2: [-9, 58, 1.6, -9, 28, -1], run3: [0, 41, 1.6, 45, 39, -3],
  run4: [35, 34, 1.6, 34, 4, -4], run5: [28, 13, 1.6, 0, 11, -4], jog: [4, 11, 1.6, -14, -3, -6], run6: [-12, -1, 1.6, -45, -3, -6], run7: [-33, -8, 1.6, -33, -36, -8], run8: [-26, -28, 1.6, 20, -28, -8], run9: [14, -30, 1.6, 14, -70, -10],
  arena: [14, -53, 1.6, 14, -75, -8], pothole: [2, -78, 1.6, 26, -56, -6], up: [14, -60, 1.6, 4, -80, 12], ground: [20, 74, 1.6, 17, 72.6, -1], wall: [8, 72, 1.6, 4, 79, 1],
  north: [60, 60, 1.6, 60, 200, 14], south: [50, 90, 1.6, 0, -300, 40], west: [80, 74, 1.6, -200, 60, 20], east: [40, 74, 1.6, 300, 40, 20], over: [80, 130, '@60', -5, 10, -5], overS: [60, -130, '@55', 5, -20, -8]
};
{
  const { default: ls } = await import('../src/three/world-data/lodestone.json', { with: { type: 'json' } });
  for (const [i, s] of ls.sites.entries()) {
    const [x, y, z] = s.pos, fx = (s.approachPos[0] - x) / 4.6, fz = (s.approachPos[2] - z) / 4.6, at = (f, r) => [x + fx * f + fz * r, z + fz * f - fx * r];
    LODESTONE[`in${i + 1}`] = [...at(9.4, 1.8), `@${y + 1.6}`, ...at(-3, -0.4), y + 1.9];
    LODESTONE[`side${i + 1}`] = [...at(5.8, -3.6), `@${y + 1.6}`, ...at(-2, 5), y + 1.7];
  }
}
// Cinder Halo (unit14): the landing and its overlook, each crater from its floor, the cuttings, the great crater, the far country, then every cell from inside its door
// (in1..in6), across it (side1..side6) and its front from the crater floor (out1..out6).
const CINDERHALO = {
  spawn: [0, 60, 1.6, -17.2, 57.9, 1.6], south: [0, 60, 1.6, 0, -26, -6], pad: [-14, 62, 1.6, 0, 80, 1], look: [0, 36, 1.6, 0, -26, -10], lookw: [-3, 38, 1.6, -66, -10, 2], cut1: [-22, 54, 1.6, -60, 28, -1], c1: [-50, 27, 1.6, -78, 24, 1], cut2: [-65, 6, 1.6, -66, -40, -3],
  c2: [-52, -30, 1.6, -80, -40, -1], cut3: [-52, -46, 1.6, -26, -74, -5], c3: [-14, -64, 1.6, -30, -90, -3], cut4: [-2, -74, 1.6, 38, -66, -7], c4: [28, -54, 1.6, 44, -80, -5], cut5: [47, -46, 1.6, 62, -14, -9], c5: [52, -18, 1.6, 78, -6, -7],
  cut6: [56, 2, 1.6, 46, 24, -10], c6: [36, 14, 1.6, 52, 40, -8], cut7: [30, 14, 1.6, 0, -14, -10], arena: [0, 4, 1.6, 0, -26, -8], core: [13, -6, 1.6, -3, -28, -8], coreside: [-19, -16, 1.6, 2, -28, -9], back: [-14, -28, 1.6, 10, 20, -6], up: [6, -4, 1.6, -20, -50, 10],
  ground: [0, 56, 1.6, 1.5, 53.5, 0], glass: [6, 2, 1.6, 8, -1.5, -15], north: [0, 66, 1.6, -40, 230, 40], east: [20, 66, 1.6, 190, 0, 14], west: [-18, 66, 1.6, -210, 40, 10], over: [70, 110, '@60', 0, -10, -8], overS: [-60, -130, '@60', 0, 0, -8]
};
{
  const { HOST_PLAN, PARTS, hostToWorld } = await import('../src/three/cinderhalo/site-plan.js');
  for (const [i, plan] of Object.values(HOST_PLAN).entries()) {
    const y = PARTS[plan.crater].floor, m = plan.mirror;
    CINDERHALO[`in${i + 1}`] = [...hostToWorld(plan, 2.6 * m, 6.4), `@${y + 1.6}`, ...hostToWorld(plan, -1, -4), y + 1.9];
    CINDERHALO[`side${i + 1}`] = [...hostToWorld(plan, -4.4 * m, -1.6), `@${y + 1.6}`, ...hostToWorld(plan, 4 * m, 5), y + 1.9];
    CINDERHALO[`out${i + 1}`] = [...hostToWorld(plan, 9.5 * m, 20), `@${y + 1.6}`, ...hostToWorld(plan, 0, 4), y + 3];
  }
}
// Touchstone (unit15): the yard, the hall, then every laboratory from inside its door (r0..r7) and every bench (in1..in16).
const TOUCHSTONE = {
  spawn: [0, 31, 1.6, 0, 0, 4], pad: [-16, 56, 1.6, 2, 42, 1], front: [-9, 14, 1.6, 3, 0, 4.5], side: [32, 6, 1.6, 12, -30, 4], back: [-24, -76, 1.6, 0, -58, 5], yard: [18, -36, 1.6, 27, -56, 5], store: [-17, -42, 1.6, -29, -50, 1.4],
  porch: [0, 5, 1.6, 0, -6, 2.4], hall: [0, -3.5, 1.6, 0, -40, 3], hallb: [1.6, -48, 1.6, -0.6, 0, 3.4], up: [0, -14, 1.6, 0, -30, 9], horizon: [0, 58, 1.6, -200, 200, 12], east: [30, 30, 1.6, 200, -20, 10], ground: [4, 22, 1.6, 5.4, 19, 0], over: [60, 70, '@42', 0, -25, 0]
};
{
  const { HOST_PLAN, hostToWorld } = await import('../src/three/touchstone/site-plan.js');
  for (const [i, p] of Object.values(HOST_PLAN).entries()) TOUCHSTONE[`in${i + 1}`] = [...hostToWorld(p, 1.6, 4.0), 1.6, ...hostToWorld(p, -0.6, -2), 1.35];
  for (let r = 0; r < 8; r++) { const p = Object.values(HOST_PLAN)[r * 2], q = Object.values(HOST_PLAN)[r * 2 + 1], c = [(p.pos[0] + q.pos[0]) / 2, (p.pos[1] + q.pos[1]) / 2], m = { ...p, pos: c }; TOUCHSTONE[`r${r}`] = [...hostToWorld(m, 0, 5.6), 1.6, ...hostToWorld(m, 0, -2), 1.9]; TOUCHSTONE[`q${r}`] = [...hostToWorld(m, 6, 5.6), 1.6, ...hostToWorld(m, -6, 0), 1.6]; }
}
// Ligar (unit03): the quarry floor by the walk, the pit, the east deck, the arches, the two hills, then every bench from the approach (in1..in9) and across it (side1..side9).
const LIGAR = {
  spawn: [0, 48, 1.6, 0, 0, 5], pad: [-10, 62, 1.6, 3, 68, 1.5], yard: [8, 16, 1.6, 30, -4, 5], pit: [9, 4, 1.6, -14, -24, -2], pitlow: [4.9, -12, 1.6, -14, -28, -1], pitwest: [-10, -18, 1.6, 10, -26, -2],
  tube: [-6, -14, 1.6, -6, -30, -3], arch: [-6, -34, 1.6, -4, -66, 9], archw: [-44, -28, 1.6, -64, -35, 8], arche: [36, -40, 1.6, 48, -58, 8], under: [-4, -66, 1.6, 40, -100, 14], slab: [-26, 10, 1.6, -38, -4, 2],
  deck: [14, 0, 1.6, 32, 2, 4], hauler: [8, 12, 1.6, 16, 4, 2], stackw: [-34, -12, 1.6, -45, -22, 8], tower: [-10, 12, 1.6, -18, 4, 6], hilla: [44, -2, 1.6, 66, -4, 8], hillb: [-46, 30, 1.6, -66, 26, 6], portal: [54, 0, 1.6, 70, 0, 3],
  shed: [-18, 36, 1.6, -28, 28, 3], ground: [2, 40, 1.6, 2.6, 37, 0], wall: [-6, -8.8, 1.6, -20, -6, -3], horizon: [30, 60, 1.6, 160, -110, 10], west: [0, 20, 1.6, -200, 60, 14], south: [0, 50, 1.6, 20, 200, 12], sun: [10, 30, 1.6, -80, 80, 12],
  over: [70, 90, '@50', -5, -10, 0], overW: [-100, 60, '@45', 0, -20, 0],
  goliath: [4, 2, 1.6, -13, -22, 8], goliathw: [-32, -8, 1.6, -10, -24, 8], crab: [-2, 0, '@15', -12, -17, 9], head: [-46, 48, 1.6, -77, 38, 22], headtop: [-60, 70, '@32', -77, 38, 24], rope: [34, 6, 1.6, 48, -9, 7], ropeup: [36, -22, '@20', 90, 0, 16],
  rail: [58, 24, 1.6, 78, 44, 9], raile: [97, 20, 1.6, 74, 44, 9], load: [72, 26, 1.6, 72, 44, 5], camp: [-66, 6, 1.6, -82, -10, 4], campw: [-99, 6, 1.6, -78, -9, 4], piles: [30, 60, 1.6, 48, 92, 4], fall: [-4, -84, 1.6, -10, -118, 12], cove: [-30, -78, 1.6, -40, -118, 14], mast: [44, 52, 1.6, 57, 46, 10], truck: [8.6, 10.5, 1.6, 15, 4.6, 1.8], digger: [-3, -14, 1.6, 4.6, -22, 1.6], drill: [0, -10, 1.6, 6, -13, 2], loader: [35, 70, 1.6, 41, 74, 1.4], train: [64, 24, 1.6, 73, 34, 2], wheel: [-52, 84, 1.6, -60, 112, 12], causeway: [12, -76, 1.6, 26, -88, 1], spoil: [2, 30, 1.6, 6, 24, 0.6]
};
{
  const { default: lg } = await import('../src/three/world-data/ligar.json', { with: { type: 'json' } });
  for (const [i, s] of lg.sites.entries()) {
    const [x, y, z] = s.pos, fx = (s.approachPos[0] - x) / 5, fz = (s.approachPos[2] - z) / 5, at = (f, r) => [x + fx * f + fz * r, z + fz * f - fx * r];
    LIGAR[`in${i + 1}`] = [...at(6.6, 1.2), `@${y + 1.6}`, ...at(-3, -0.4), y + 1.6];
    LIGAR[`side${i + 1}`] = [...at(4.6, -3.4), `@${y + 1.6}`, ...at(-1, 5), y + 1.7];
  }
}
export const WORLDS = {
  ligar: { unit: 'unit03', views: LIGAR },
  cinderhalo: { unit: 'unit14', views: CINDERHALO },
  touchstone: { unit: 'unit15', views: TOUCHSTONE },
  lodestone: { unit: 'unit12', views: LODESTONE },
  quicklight: { unit: 'unit11', views: QUICKLIGHT },
  brinewire: { unit: 'unit10', views: BRINEWIRE },
  tallow: { unit: 'unit01', views: TALLOW },
  lanternfall: { unit: 'unit02', views: LANTERNFALL },
  bellows: { unit: 'unit04', views: BELLOWS },
  ember: { unit: 'unit05', views: EMBER },
  verdigris: { unit: 'unit09', views: VERDIGRIS },
  mirrowen: { unit: 'unit06', views: MIRROWEN }
};
// Kettle (unit07): the yard and the halls, then every bay from inside its door (in1..in7) and across it (side1..side7).
{
  const { default: kettle } = await import('../src/three/world-data/kettle.json', { with: { type: 'json' } });
  const views = {
    spawn: [0, 76, 1.6, 0, 40, 5], front: [-9, 58, 1.6, 1, 44, 5], gate: [1.5, 50, 1.6, 0, 20, 4], nave: [-2, 40, 1.6, 0, -30, 5], mid: [2.5, 4, 1.6, -1, -40, 5], back: [-1, -30, 1.6, 0, 46, 5],
    cast: [-6, -40, 1.6, 2, -64, 3], fire: [-3.5, -55, 1.6, 2, -64, 1.2], castback: [6, -60, 1.6, -6, -30, 5], yard: [30, 60, 1.6, 0, 20, 6], pad: [34, 74, 1.6, 56, 78, 1], tip: [-20, 74, 1.6, -76, 60, 6],
    ore: [57, 12, 1.6, 74, -30, 8], kilns: [58, 34, 1.6, 70, 50, 6], ionyard: [57, 30, 1.6, 52, 20, 4], west: [-46, 4, 1.6, -20, -30, 6], south: [0, 60, 1.6, 40, 200, 8], ground: [2, 74, 1.6, 2.6, 71, 0], lobby: [-9, 14, 1.6, -28, 8, 2], ramp: [9, 23, 1.6, 10, 0, 5], pitdown: [14, -40, 1.6, 28, -42, -1],
    tap: [-2.2, -61, 1.6, 0.3, -64, 0.7], runner: [6, -54.6, 1.6, 9, -57.5, 0.2], crane: [-1, -10, 1.6, 0.6, -16, 9], ladle: [21, -53, -0.6, 14, -58, 0.2], far: [-46, -20, 1.6, -300, -60, 20], farn: [40, -78, 1.6, 0, -400, 25],
    furnace: [-40, -70, 1.6, 0, -72, 14], up: [0, 20, 1.6, -4, -4, 13], wall: [-4, 34, 1.6, -6, 35.5, 1.6]
  };
  for (const [i, s] of kettle.sites.entries()) {
    const [x, y, z] = s.pos, fx = (s.approachPos[0] - x) / 4.6, fz = (s.approachPos[2] - z) / 4.6, at = (f, r) => [x + fx * f + fz * r, z + fz * f - fx * r];
    views[`in${i + 1}`] = [...at(7.2, 1.8), `@${y + 1.6}`, ...at(-3, -0.4), y + 1.7];
    views[`side${i + 1}`] = [...at(5.4, -4.4), `@${y + 1.6}`, ...at(-1, 6), y + 1.8];
  }
  WORLDS.kettle = { unit: 'unit07', views };
}
// Teeter (unit08): the shelf, the stair and the dikes, the works round them, then every room from inside its door (in1..in9) and across it (side1..side9).
{
  const { default: teeter } = await import('../src/three/world-data/teeter.json', { with: { type: 'json' } });
  const views = {
    spawn: [70, 30, 1.6, 20, 34, 18], shelf: [66, 6, 1.6, -60, -30, 4], pad: [66, 34, 1.6, 82, 8, 23], hill: [66, 20, 1.6, 120, 6, 40], stair: [61, 36.2, 1.6, 20, 36, 12], dike1: [37, 38, 1.6, 38, -10, 18.5],
    dike2: [8.5, 34, 1.6, 9.5, -22, 12.5], dike3: [-19.5, 34, 1.6, -18, -20, 7], pans: [35, 12, 1.6, -40, -10, 2], wall: [35.4, 10, 1.6, 40, 13, 18], up: [-47, 36.2, 1.6, 40, 20, 18], floor: [-50, 34, 1.6, -58, -30, 5],
    arena: [-55, -6, 1.6, -56, -70, 9], west: [-60, 10, 1.6, -300, -30, 0], south: [-52, 20, 1.6, -60, 90, 6], ground: [8.6, 26, 1.6, 9.4, 23, 11], crust: [36, 4, 1.6, 31, 1, 16.1], mill: [64, -16, 1.6, 52, -21, 27], over: [-90, 95, '@55', 20, -10, 5], north: [-52, -30, 1.6, -40, -120, 14]
  };
  for (const [i, s] of teeter.sites.entries()) {
    const [x, y, z] = s.pos, fx = (s.approachPos[0] - x) / 4.6, fz = (s.approachPos[2] - z) / 4.6, at = (f, r) => [x + fx * f + fz * r, z + fz * f - fx * r];
    views[`in${i + 1}`] = [...at(6.6, 1.6), `@${y + 1.6}`, ...at(-3, -0.4), y + 1.7];
    views[`side${i + 1}`] = [...at(5.0, -4.2), `@${y + 1.6}`, ...at(-1, 6), y + 1.8];
  }
  WORLDS.teeter = { unit: 'unit08', views };
}
const args = process.argv.slice(2);
const flag = (k, d) => { const a = args.find(s => s === `--${k}` || s.startsWith(`--${k}=`)); return a ? (a.includes('=') ? a.slice(a.indexOf('=') + 1) : true) : d; };
const WORLD = String(flag('world', process.env.STILLS_WORLD || 'tallow')), { unit: UNIT, views: VIEWS } = WORLDS[WORLD];
export { VIEWS };
const [out, ...names] = args.filter(a => !a.startsWith('--'));
const [W, H] = String(flag('size', flag('phone') ? '844x390' : '1280x720')).split('x').map(Number);
const views = (names.length ? names : Object.keys(VIEWS)).map(v => {
  if (!v.includes(':')) return [v, VIEWS[v]];
  const [n, r] = v.split(':'); return [n, r.split(',').map(s => (s.startsWith('@') ? s : Number(s)))];
}).filter(([n, v]) => v || console.log('no such view', n));
fs.mkdirSync(out, { recursive: true });
const root = fileURLToPath(new URL('..', import.meta.url));
const t0 = Date.now(), at = s => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)} s] ${s}`);
const port = Number(flag('port', 3031));
// A dev server already answering on the port is used as it is (and left running): a second look then starts at once.
const up = await fetch(`http://localhost:${port}/`).then(r => r.ok).catch(() => false);
const server = up ? { close: async () => {} } : await createServer({ ...base, configFile: false, root, cacheDir: `${root}node_modules/.vite-stills-${port}`, logLevel: 'error', server: { port, hmr: false, watch: null, fs: { strict: false } } });
if (!up) await server.listen();
const soft = Boolean(flag('soft')), webgl = Boolean(flag('webgl') || flag('phone'));
// AVALON_CHROME: a Chromium other than Playwright's own (one already on the machine).
const browser = await chromium.launch({ headless: true, ...(process.env.AVALON_CHROME ? { executablePath: process.env.AVALON_CHROME } : {}), args: soft
  ? ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--disable-gpu-watchdog', '--disable-gpu-process-crash-limit']
  : ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'] });
const done = async code => { await browser.close().catch(() => {}); await server.close().catch(() => {}); process.exit(code); };
process.on('SIGINT', () => done(1)); process.on('SIGTERM', () => done(1));
try {
  const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, ...(flag('phone') ? { hasTouch: true, isMobile: true } : {}) })).newPage();
  page.setDefaultTimeout(600000);
  const seen = new Set(); const say = s => { if (!seen.has(s)) { seen.add(s); console.log(s); } };
  // The GPU process gone means nothing more will be drawn: stop at once.
  let broke; const lost = new Promise(r => { broke = r; });
  page.on('pageerror', e => { if (/Instance dropped|device.*lost/i.test(String(e))) broke('lost'); say(`pageerror ${String(e.stack || e).slice(0, 600)}`); });
  page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/\[hitch\]/.test(m.text())) say(`${m.type()} ${m.text().slice(0, 500)}`); });
  await page.addInitScript(({ soft, webgl }) => {
    if (webgl) { Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined }); return; }
    if (!soft || !globalThis.GPUAdapter) return;
    Object.defineProperty(GPUAdapter.prototype, 'info', { get: () => ({ vendor: 'stills', architecture: 'soft', device: '', description: '', isFallbackAdapter: false }) });
    Object.defineProperty(GPUAdapter.prototype, 'isFallbackAdapter', { get: () => false });
  }, { soft, webgl });
  // --full: the full world even where the phone's light version would be built (`lib/lite.js`), so a machine with no GPU can look at it by --webgl.
  if (flag('full')) await page.route('**/three/lib/lite.js*', async r => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('asked: null', 'asked: false') }); });
  await page.goto(`http://localhost:${port}/`); await page.waitForTimeout(1500);
  await page.evaluate(async unit => {
    const { session } = await import('/src/session.js'); const { WORLDS } = await import('/src/learn/curriculum.js');
    session.startGuest(); session.player = { ...(session.player || {}), team_id: 'T1', player_id: 'guest' }; session.setFlag?.('story_onboarding_completed', true); session.learn = session.learn || {};
    for (const w of WORLDS) { for (const q of w.quests || []) session.learn[`${w.id}/${q.id}`] = { stages: [0], completedAt: Date.now() }; session.setFlag?.(`intro_${w.id}`, true); }
    session.saveLearn?.(); session.saveSession?.(); (await import('/src/three/tier.js')).tierManager.choose3D(true); window.__skipVoyage = true;
    window.location.hash = `#/learn/${unit}`;
  }, UNIT);
  const find = `Object.values(window.__avalonStage || {}).find(v => v?.scene?.name === '${WORLD}')`;
  const within = (p, ms) => Promise.race([p, lost, new Promise(r => setTimeout(() => r('late'), ms))]);
  const came = await within(page.waitForFunction(`!!(${find})`, null, { timeout: 90000 }), 90000);
  if (came === 'lost' || came === 'late') { at(`no world: ${came}`); await done(1); }
  at('world built');
  // Drawn in software a frame takes seconds: nothing is drawn while the pictures come.
  if (soft) await page.evaluate(() => { window.__avalonStage.isPaused = true; });
  if (!soft) await page.waitForFunction(() => { const l = document.querySelector('.loading-screen'); return !l || !l.classList.contains('is-active') || getComputedStyle(l).opacity === '0'; }, null, { timeout: 150000 }).catch(() => at('still loading'));
  await page.evaluate(f => { const w = (0, eval)(f); return Promise.race([Promise.all([w.packsReady, w.scansReady, w.skinsReady, w.bake?.ready, new Promise(r => setTimeout(r, 2500))]), new Promise(r => setTimeout(r, 60000))]).then(() => 0); }, find);
  at('loaded');
  await page.addStyleTag({ content: 'body > *:not(canvas):not(:has(canvas)) { visibility: hidden !important; }' }).catch(() => {});
  for (const [name, [x, z, h, tx, tz, ty]] of views) {
    const info = await page.evaluate(async ({ x, z, h, tx, tz, ty, find, frames, quick, W, H, world }) => {
      const S = window.__avalonStage; const w = (0, eval)(find); const c = S.controls || Object.values(S).find(v => v?.basePosition);
      const y = typeof h === 'string' ? Number(h.slice(1)) : w.getTerrainHeight(x, z) + h; const cam = S.camera, t = performance.now();
      if (c) { c.enabled = false; c.update = () => {}; }
      S.isPaused = quick;
      if (cam.parent !== w.scene) w.scene.add(cam);
      cam.position.set(x, y, z); cam.lookAt(tx, Number(ty), tz); cam.updateMatrixWorld(); c?.basePosition.copy(cam.position);
      const r = { draws: 0, tris: 0, gpu: Boolean(S.renderer.backend.isWebGPUBackend) };
      const note = () => { const n = S.renderer.info.render; if (n.drawCalls > r.draws) { r.draws = n.drawCalls; r.tris = n.triangles; } };
      if (quick) {
        // Software drawing: the loop is stopped and the frames are drawn by hand, whole (a shader not built yet is waited for), and the
        // picture is read in the same breath as the draw, before the browser takes the canvas away.
        S.renderer.toneMappingExposure = S.exposureFor(world);
        for (let i = 0; i < frames; i++) { (S.renderer._nodes || S.renderer.nodes).nodeFrame.update(); S._drawFrame++; w.update(0.016, cam.position); cam.updateMatrixWorld(true); S.draw(w.scene, cam); note(); }
        const k = document.createElement('canvas'); k.width = W; k.height = H; k.getContext('2d').drawImage(S.renderer.domElement, 0, 0, W, H);
        r.jpg = k.toDataURL('image/jpeg', 0.92); r.s = (performance.now() - t) / 1000; return r;
      }
      const { drawsSettled } = await import('/src/three/gpu/renderer.js');
      const end = performance.now() + 60000; let calm = 0;
      while (calm < frames && performance.now() < end) { await new Promise(requestAnimationFrame); calm = drawsSettled(S.renderer) ? calm + 1 : 0; }
      if (calm < frames) console.warn('shaders still building');
      for (let i = 0; i < 3; i++) { await new Promise(requestAnimationFrame); note(); }
      return r;
    }, { x, z, h, tx, tz, ty, find, frames: Number(flag('frames', soft ? 2 : 24)), quick: soft, W, H, world: WORLD });
    if (flag('eval')) console.log(name, JSON.stringify(await page.evaluate(({ e, find }) => new Function('w', 'S', `return ${e}`)((0, eval)(find), window.__avalonStage), { e: flag('eval'), find }).catch(e => String(e.message).slice(0, 300))));
    if (flag('pick')) console.log(await page.evaluate(async ({ pts, find }) => {
      const THREE = await import('/node_modules/.vite/deps/three.js').catch(() => null) || await import('three'); const w = (0, eval)(find), cam = window.__avalonStage.camera, o2 = [];
      for (const [x, y] of pts) {
        const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), cam);
        const vis = o => { for (let k = o; k; k = k.parent) if (!k.visible) return false; return true; };
        const h = ray.intersectObjects(w.scene.children, true).find(i => vis(i.object) && !/sky/.test(i.object.name)); if (!h) { o2.push('nothing'); continue; }
        const nm = []; for (let k = h.object; k; k = k.parent) nm.push(k.name || k.type); const m = [].concat(h.object.material)[0];
        o2.push(`${x},${y}: ${nm.join(' < ')} | ${m.name || m.type} #${m.color?.getHexString()} | ${h.distance.toFixed(1)} m at ${h.point.toArray().map(v => v.toFixed(1))}`);
      }
      return o2.join('\n');
    }, { pts: String(flag('pick')).split(';').map(p => p.split(',').map(Number)), find }).catch(e => `pick failed ${e.message.slice(0, 200)}`));
    if (info.jpg) fs.writeFileSync(`${out}/${name}.jpg`, Buffer.from(info.jpg.split(',')[1], 'base64'));
    else await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 92, timeout: 300000 });
    at(`${name.padEnd(10)} draws ${info.draws} k tris ${Math.round(info.tris / 1000)} ${info.gpu ? 'webgpu' : 'webgl2'}${info.s ? ` ${info.s.toFixed(1)} s` : ''}`);
  }
} catch (e) { console.log('failed', e.stack); await done(1); }
await done(0);
