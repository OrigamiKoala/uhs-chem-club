/**
 * mirrowen/props.js — What lies about: casks, crates, tools, a dory on trestles, buoys hauled ashore for the winter. Scanned things (`pictures.js`), each
 * set down by a line in a table: [piece, x, z, turn, { y, scale, tilt }]; `y` over the floor there, which puts it on top of another.
 *
 * Out of doors the table is in the world's frame; in a room, in its bench's (the plate at the origin, +z to the player), kept to the corners in front of
 * the machinery and off the way in from the door.
 */

import { structure } from './forge.js';
import { piece, lifeboat } from './ships.js';

/** Laid on its side: what is scanned standing. */
const FLAT = [Math.PI / 2, 0];

const QUAY = [
  // The main quay: what the crane is loading, and what waits against the back wall.
  ['case', 24.6, 38.2, 0.05], ['case', 24.6, 39.2, -0.03], ['case', 26.6, 38.7, 0.02], ['case', 24.6, 38.2, 0.02, { y: 0.3 }], ['case', 24.7, 39.2, 0.04, { y: 0.3 }], ['case', 24.8, 38.7, 1.5, { y: 0.6 }],
  ['cask', 2.0, 38.4, 0.4], ['cask', 2.9, 38.6, 2.1], ['cask', 2.4, 39.4, 1.2], ['cask', 3.3, 39.5, 3.0], ['cask', 1.5, 39.3, 5.0], ['drum', -5.0, 38.8, 0.2], ['drum', -4.3, 38.6, 1.9], ['drumb', -4.6, 39.4, 0.9], ['drum', -3.7, 39.3, 4.0], ['truck', 14.2, 38.4, 2.4],
  ['crate', 12.0, 39.4, 0.1], ['crate', 13.0, 39.5, -0.1], ['crate', 12.5, 39.4, 0.05, { y: 0.41 }], ['tyre', -8.9, 39.5, 0.4, { y: 0.09, tilt: FLAT }], ['tyre', -8.8, 39.4, 1.0, { y: 0.26, tilt: FLAT }], ['tyre', -8.95, 39.5, 2.0, { y: 0.43, tilt: FLAT }],
  // Outside the water laboratory's door: crates of sample bottles come in from the wells.
  ['crate', -62.7, 25.4, 1.57], ['crate', -62.7, 25.4, 1.5, { y: 0.41 }], ['crate', -62.7, 26.4, 1.6], ['drumb', -62.9, 36.4, 0.4], ['truck', -62.6, 37.4, 1.9],
  // The mole.
  ['drumb', 42.6, 14.2, 0.2], ['drumb', 43.3, 14.6, 1.4], ['drum', 42.7, 15.0, 2.5], ['crate', 49.9, -21.6, 0.1], ['crate', 49.9, -20.8, 1.5], ['crate', 49.9, -21.2, 0.0, { y: 0.41 }], ['case', 42.9, -35.6, 1.57], ['case', 42.0, -35.6, 1.54], ['case', 42.5, -35.6, 1.6, { y: 0.3 }], ['cask', 49.7, -45.0, 0.6], ['cask', 49.9, -44.0, 2.6], ['truck', 42.6, -18.0, 0.7], ['tyre', 50.2, 8.4, 0.2, { y: 0.09, tilt: FLAT }], ['tyre', 50.2, 8.4, 1.1, { y: 0.26, tilt: FLAT }],
  // The pump yard and the mole head's corners.
  ['gas', 31.4, -76.8, 0], ['gas', 31.9, -76.9, 1.2], ['gas', 31.6, -76.3, 2.2], ['toolbox', 33.0, -76.6, 0.3], ['drum', 34.2, -76.8, 1.0], ['case', 80.2, -90.6, 0.2], ['case', 80.2, -89.6, 0.15], ['case', 80.2, -90.1, 0.2, { y: 0.3 }],
  // The north quay.
  ['cask', -52.6, -80.4, 0.4], ['cask', -51.7, -80.3, 1.4], ['cask', -53.5, -80.2, 2.2], ['crate', -60.4, -86.0, 0.2], ['crate', -60.4, -85.2, 0.1], ['crate', -59.4, -85.6, 1.6], ['crate', -60.2, -85.6, 0.0, { y: 0.41 }], ['drum', -24.6, -76.0, 0.5], ['drum', -23.9, -76.3, 2.5], ['drumb', -24.2, -75.3, 1.5],
  // The west shore: buoys ashore, ropes, a dory's gear.
  ['buoy', -61.2, -27.0, 0.6], ['buoy', -59.2, -29.2, 2.4], ['buoy', -63.4, -29.6, 4.0], ['ring', -53.4, -13.8, 0.8, { y: 0.08, tilt: FLAT }], ['bucket', -53.0, -15.0, 0.3], ['can', -52.6, -14.4, 1.0], ['drumb', -56.6, 6.2, 0.5], ['drum', -57.4, 6.7, 1.7], ['cask', -54.0, 10.6, 0.4], ['cask', -54.9, 10.9, 2.0], ['ladder', -57.0, -3.2, 1.2],
  // Old guns on the terrace, over the harbour; a hand cart by the pad.
  ['cannon', 60.2, 46.4, Math.PI], ['cannon', 66.0, 46.4, Math.PI], ['cannon', 77.8, 46.4, Math.PI], ['truck', 53.4, 84.2, 0.5], ['case', 52.2, 85.6, 0.2], ['case', 52.2, 86.6, 0.1], ['case', 52.2, 86.1, 0.2, { y: 0.3 }]
];

const ROOMS = {
  'site-1': [['desk', 5.5, 8.6, 1.57], ['radio', 5.6, 8.3, 1.57, { y: 0.95 }], ['stool', 4.4, 8.6, 0.4], ['compass', -5.6, 6.4, 0.3], ['jacket', -5.9, 9.2, 1.4, { y: 0.1, tilt: FLAT }], ['stove', -5.7, 4.4, 0.6], ['boots', -5.0, 9.4, 0.7]],
  'site-2': [['rack', -6.1, 6.2, 1.57], ['toolbox', -5.6, 8.0, 0.4], ['gas', 6.0, 5.2, 0], ['gas', 6.0, 5.8, 1.0], ['drumb', 5.8, 8.6, 0.4], ['drum', 5.7, 7.7, 1.9]],
  'site-3': [['press', -6.0, 5.8, 1.57], ['desk', -5.6, 8.4, 1.57], ['vice', -5.6, 7.9, 1.57, { y: 0.95 }], ['toolbox', 5.8, 5.4, 0.2], ['bucket', 5.6, 8.6, 0.2], ['can', 5.2, 9.2, 1.1], ['ladder', 6.0, 7.2, 1.57]],
  'site-4': [['case', -5.4, 5.6, 0.1], ['case', -5.4, 6.6, 0.0], ['case', -5.4, 6.1, 0.1, { y: 0.3 }], ['cask', -5.9, 8.6, 0.3], ['cask', -5.0, 8.9, 2.0], ['box', -3.9, 9.4, 0.3], ['truck', -4.0, 7.6, 1.9]],
  'site-5': [['jacket', 5.9, 8.4, 1.0, { y: 0.1, tilt: FLAT }], ['ring', -5.6, 9.2, 0.4, { y: 0.08, tilt: FLAT }], ['stove', 5.7, 6.0, -0.4], ['boots', 5.0, 9.4, 0.2], ['bucket', 4.3, 9.6, 1.0]],
  'site-6': [['sack', -5.8, 5.4, 0.1], ['sack', -5.8, 5.9, 0.2], ['sack', -5.8, 5.6, 0.0, { y: 0.18 }], ['truck', -5.5, 7.6, 1.2], ['cask', 5.8, 5.6, 0.4], ['cask', 5.8, 6.5, 1.8], ['crate', 5.7, 8.6, 1.5], ['crate', 5.7, 8.6, 1.5, { y: 0.41 }]],
  'site-7': [['desk', 5.6, 6.2, -1.57], ['stool', 4.5, 6.3, 0.6], ['crate', -5.9, 5.4, 1.57], ['crate', -5.9, 5.4, 1.5, { y: 0.41 }], ['crate', -5.9, 6.5, 1.6], ['bucket', -5.8, 7.6, 0.4], ['boots', 5.9, 9.3, 0.3], ['stove', -5.7, 9.2, 1.2]],
  'site-8': [['rack', 6.1, 5.8, -1.57], ['gas', 5.9, 7.6, 0.3], ['gas', 5.9, 8.2, 1.6], ['toolbox', 5.0, 9.2, 0.2], ['bucket', 4.1, 9.4, 0.9]],
  'site-9': [['gas', 6.2, 4.6, 0], ['gas', 6.2, 5.0, 1.1], ['gas', 6.2, 5.4, 2.3], ['gas', 6.2, 5.8, 0.6], ['gas', 6.2, 6.2, 1.9], ['buoy', -5.2, 7.6, 0.7], ['desk', -5.6, 4.2, 1.57], ['vice', -5.6, 3.8, 1.57, { y: 0.95 }], ['toolbox', -5.5, 5.6, 0.3], ['stool', -4.5, 4.2, 0.4], ['can', 5.6, 8.9, 1.1], ['bucket', 5.0, 9.2, 0.4]],
  'site-10': [['cask', 6.0, 6.0, 0.4], ['cask', 6.0, 6.9, 1.8], ['cask', 5.1, 6.5, 2.6], ['truck', 5.4, 8.4, 1.9], ['desk', -5.6, 6.6, 1.57], ['stool', -4.5, 6.6, 0.4], ['toolbox', -5.6, 8.2, 0.3], ['bucket', -5.3, 9.2, 0.6]],
  'site-11': [['sack', 5.9, 5.8, 0.1], ['sack', 5.9, 6.3, 0.2], ['sack', 5.9, 6.0, 0, { y: 0.18 }], ['truck', 5.5, 7.8, 1.8], ['jacket', -5.9, 9.0, 1.4, { y: 0.1, tilt: FLAT }], ['boots', -5.2, 9.3, 0.7], ['crate', -5.9, 6.4, 1.5], ['crate', -5.9, 6.4, 1.6, { y: 0.41 }], ['crate', -5.9, 7.5, 1.57]]
};

/* ------------------------------------------------------------------ a room's walls */

const PI = Math.PI;
/**
 * What hangs along a room's two side walls, from the back wall to the door: [thing, side, from, to, height, options], in the bench's frame, the
 * walls' faces at x = 6.7 and -6.7. A thing that would cross a doorway or a window is left out.
 */
const WALLS = {
  'site-1': [['lockers', 1, 3.6, 6.0, 0], ['rail', -1, 3.4, 9.8, 1.15], ['tray', 1, -3.2, 10, 3.3], ['pipe', -1, -3.2, 10, 3.2, { key: 'tankGreen', r: 0.08 }], ['buoy', -1, 7.6, 8.4, 1.95], ['buoy', -1, 8.9, 9.7, 1.95], ['lamp', 1, 7.2, 7.6, 2.3]],
  'site-2': [['pipe', 1, -3.2, 10, 3.5, { key: 'tankGreen', r: 0.13 }], ['pipe', 1, -3.2, 10, 3.05, { key: 'paintRed', r: 0.07 }], ['pipe', -1, -3.2, 10, 3.4, { key: 'steel', r: 0.1 }], ['wheels', -1, 7.4, 9.6, 1.35], ['tray', -1, -3.2, 10, 3.9]],
  'site-3': [['tools', 1, 5.2, 7.2, 1.35], ['pipe', 1, -3.2, 10, 3.0, { key: 'tankGreen', r: 0.12 }], ['pipe', -1, -3.2, 10, 3.0, { key: 'tankGreen', r: 0.12 }], ['tray', 1, -3.2, 10, 3.45], ['lamp', -1, 6.8, 7.2, 2.3], ['wheels', -1, 9.0, 10, 1.4]],
  'site-4': [['coils', 1, 4.4, 8.4, 1.75], ['coils', -1, 7.0, 9.6, 1.75]],
  'site-5': [['oars', 1, 3.6, 7.6, 2.2], ['shelf', -1, 4.4, 7.6, 1.5], ['buoy', 1, 8.6, 9.4, 1.95], ['coils', -1, 8.2, 9.8, 1.8]],
  'site-6': [['shelf', 1, 3.6, 6.2, 1.55], ['shelf', 1, 7.2, 9.8, 1.55], ['tools', -1, 7.0, 9.0, 1.5], ['lamp', -1, 5.2, 5.6, 2.3]],
  'site-7': [['shelf', 1, 3.6, 5.0, 1.6], ['shelf', -1, 3.4, 7.4, 1.5], ['rail', 1, 7.6, 9.8, 1.55], ['lamp', -1, 8.2, 8.6, 2.3], ['pipe', 1, -3.2, 10, 3.3, { key: 'insul', r: 0.06 }]],
  'site-8': [['pipe', 1, -3.2, 10, 3.3, { key: 'insul', r: 0.16 }], ['pipe', 1, -3.2, 10, 2.85, { key: 'copper', r: 0.06 }], ['pipe', -1, -3.2, 10, 3.2, { key: 'paintRed', r: 0.08 }], ['lockers', -1, 3.6, 6.4, 0], ['wheels', -1, 7.6, 9.4, 1.35]],
  'site-9': [['tray', 1, -3.2, 10, 3.6], ['pipe', -1, -3.2, 10, 3.3, { key: 'copper', r: 0.06 }], ['tools', -1, 2.8, 5.6, 1.4], ['lamp', -1, 6.6, 7.0, 2.4]],
  'site-10': [['pipe', 1, -3.2, 10, 3.6, { key: 'copper', r: 0.06 }], ['pipe', -1, -3.2, 10, 3.6, { key: 'insul', r: 0.1 }], ['shelf', 1, 4.6, 7.2, 1.6], ['wheels', -1, 7.8, 9.4, 1.35], ['lamp', -1, 5.2, 5.6, 2.4]],
  'site-11': [['pipe', 1, -3.2, 10, 3.6, { key: 'insul', r: 0.12 }], ['pipe', 1, -3.2, 10, 3.25, { key: 'insul', r: 0.08 }], ['lockers', -1, 3.6, 5.6, 0], ['shelf', 1, 4.8, 7.4, 1.55], ['lamp', -1, 8.0, 8.4, 2.4]]
};
/** Each is built against a wall at z = 0 facing +z, x running from 0 to L. */
const FITTINGS = {
  lockers(F, L) { const n = Math.max(1, Math.round(L / 0.62)), w = L / n; for (let i = 0; i < n; i++) { const x = (i + 0.5) * w; F.box('ironGreen', w - 0.02, 1.9, 0.48, x, 0.98, 0.25); F.box('ironGreen', w - 0.09, 1.76, 0.02, x, 0.99, 0.497); for (let k = 0; k < 4; k++) F.box('darkSteel', w * 0.45, 0.014, 0.012, x, 1.68 - k * 0.05, 0.509); F.box('steel', 0.025, 0.12, 0.03, x + w * 0.32, 1.05, 0.515); } F.box('darkSteel', L, 0.06, 0.46, L / 2, 0.03, 0.24); F.box('timberDark', L, 0.03, 0.5, L / 2, 1.95, 0.26); },
  rail(F, L) { F.box('timber', L, 0.14, 0.05, L / 2, 0, 0.03); F.box('timberDark', L, 0.03, 0.09, L / 2, 0.085, 0.045); for (let x = 0.3; x < L; x += 0.42) F.beam('brass', [x, -0.02, 0.05], [x, 0.03, 0.14], 0.018, 0.018); },
  tray(F, L) { for (const z of [0.06, 0.34]) F.box('steel', L, 0.07, 0.012, L / 2, 0, z); for (let x = 0.2; x < L; x += 0.35) F.box('steel', 0.03, 0.012, 0.28, x, -0.025, 0.2); for (let i = 0; i < 5; i++) F.tube('rubber', [0, 0.005 + (i % 2) * 0.012, 0.1 + i * 0.05], [L, 0.005, 0.1 + i * 0.05], 0.018, 5); for (let x = 0.5; x < L; x += 1.8) F.beam('darkSteel', [x, -0.04, 0.34], [x, -0.24, 0.0], 0.035, 0.035); },
  pipe(F, L, { key, r }) { F.tube(key, [0, 0, r + 0.09], [L, 0, r + 0.09], r, 14); for (let x = 0.7; x < L - 0.3; x += 2.3) { for (const d of [-0.03, 0.03]) F.turned(x + d, 0, r + 0.09, 0, 0, PI / 2, () => F.cyl('darkSteel', r * 1.62, r * 1.62, 0.035, 14, 0, 0, 0)); for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; F.box('steel', 0.13, 0.022, 0.022, x, Math.sin(a) * r * 1.35, r + 0.09 + Math.cos(a) * r * 1.35); } } for (let x = 1.7; x < L; x += 2.3) { F.ring('darkSteel', r + 0.012, 0.014, x, 0, r + 0.09, 0, PI / 2, 14, 5); F.box('darkSteel', 0.05, 0.05, 0.1, x, 0, 0.04); } },
  wheels(F, L) { const n = Math.max(2, Math.round(L / 0.6)); F.tube('steel', [0, -0.35, 0.16], [L, -0.35, 0.16], 0.06, 12); for (let i = 0; i < n; i++) { const x = (i + 0.5) * L / n; F.tube('steel', [x, -0.35, 0.16], [x, 0.62, 0.16], 0.04, 10); F.box('darkSteel', 0.14, 0.18, 0.14, x, 0, 0.17); F.tube('brass', [x, 0, 0.24], [x, 0, 0.36], 0.014, 6); F.ring(i % 2 ? 'paintRed' : 'tankGreen', 0.13, 0.016, x, 0, 0.36, 0, 0, 18, 6); for (let k = 0; k < 2; k++) F.box(i % 2 ? 'paintRed' : 'tankGreen', k ? 0.022 : 0.25, k ? 0.25 : 0.022, 0.014, x, 0, 0.36); F.turned(x, 0.68, 0.18, PI / 2, 0, 0, () => { F.cyl('brass', 0.09, 0.09, 0.05, 18, 0, 0, 0); F.cyl('paint2', 0.075, 0.075, 0.006, 18, 0, 0.028, 0); }); F.beam('darkSteel', [x - 0.03, 0.65, 0.213], [x + 0.03, 0.72, 0.213], 0.008, 0.004); } },
  coils(F, L) { const n = Math.max(1, Math.round(L / 0.95)); F.box('timber', L, 0.12, 0.05, L / 2, 0.36, 0.03); for (let i = 0; i < n; i++) { const x = (i + 0.5) * L / n; F.tube('darkSteel', [x, 0.36, 0.03], [x, 0.39, 0.2], 0.014, 6); for (let k = 0; k < 4; k++) F.ring('rope', 0.25 + (k % 2) * 0.02, 0.018, x + (k - 1.5) * 0.012, 0.1 - k * 0.012, 0.08 + k * 0.032, 0.05 * (k - 1.5), 0, 22, 5); } },
  buoy(F) { const y = 0; F.turned(0.4, y, 0.08, 0, 0, 0, () => { F.ring('paintRed', 0.29, 0.062, 0, 0, 0, 0, 0, 26, 9); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; F.turned(Math.cos(a) * 0.29, Math.sin(a) * 0.29, 0, 0, 0, a, () => F.box('sash', 0.14, 0.12, 0.14, 0, 0, 0)); } F.ring('rope', 0.37, 0.008, 0, 0, 0, 0, 0, 26, 4); }); F.tube('darkSteel', [0.4, 0.27, 0.0], [0.4, 0.25, 0.13], 0.012, 5); },
  oars(F, L) { for (const y of [-0.4, 0, 0.4]) { for (const x of [0.7, L - 0.9]) F.box('timberDark', 0.07, 0.1, 0.2, x, y - 0.06, 0.1); F.tube('spar', [0, y + 0.03, 0.12], [L - 0.7, y + 0.03, 0.12], 0.026, 8); F.box('spar', 0.75, 0.14, 0.025, L - 0.4, y + 0.03, 0.12); } },
  shelf(F, L) { const r = F.r; for (const y of [0, 0.52]) { F.box('timber', L, 0.035, 0.34, L / 2, y, 0.18); for (let x = 0.3; x < L; x += 1.1) F.beam('darkSteel', [x, y - 0.02, 0.3], [x, y - 0.24, 0.01], 0.03, 0.03); for (let x = 0.16; x < L - 0.12;) { const k = r(), w = 0.09 + r() * 0.07, h = 0.14 + r() * 0.16; if (k < 0.4) { F.cyl('paint2', w * 0.55, w * 0.55, h, 12, x, y + 0.018 + h / 2, 0.18); F.cyl('worn', w * 0.57, w * 0.57, 0.02, 12, x, y + 0.018 + h, 0.18); } else if (k < 0.75) { F.cyl('glassDark', w * 0.5, w * 0.5, h, 12, x, y + 0.018 + h / 2, 0.18); F.cyl('timber', w * 0.26, w * 0.26, 0.05, 8, x, y + 0.03 + h, 0.18); } else if (k < 0.9) F.box('timber', w * 1.5, h * 0.8, 0.2, x + 0.02, y + 0.018 + h * 0.4, 0.18); x += w * 1.25 + 0.06 + r() * 0.12; } } },
  tools(F, L) { F.box('timber', L, 0.95, 0.03, L / 2, 0.35, 0.02); const n = Math.round(L / 0.2); for (let i = 0; i < n; i++) { const x = (i + 0.5) * L / n, h = 0.26 + (i % 4) * 0.09, y = 0.68; if (i % 3 === 0) { F.box('spar', 0.035, h, 0.03, x, y - h / 2, 0.06); F.box('steel', 0.13, 0.05, 0.05, x, y, 0.065); } else { F.box('steel', 0.03, h, 0.012, x, y - h / 2, 0.05); F.ring('steel', 0.028, 0.011, x, y, 0.05, 0, 0, 10, 5); F.ring('steel', 0.024, 0.01, x, y - h, 0.05, 0, 0, 10, 5); } } },
  lamp(F) { F.box('darkSteel', 0.12, 0.2, 0.04, 0.2, 0, 0.02); F.tube('darkSteel', [0.2, 0.02, 0.03], [0.2, 0.08, 0.2], 0.014, 6); F.lathe('darkSteel', [[0.11, 0.0], [0.09, 0.05], [0.03, 0.09], [0, 0.1]], 0.2, 0.0, 0.2, 14); F.cyl('lantern', 0.045, 0.06, 0.13, 12, 0.2, -0.07, 0.2); for (let k = 0; k < 4; k++) { const a = k * PI / 2; F.tube('darkSteel', [0.2 + Math.cos(a) * 0.085, 0, 0.2 + Math.sin(a) * 0.085], [0.2 + Math.cos(a) * 0.06, -0.17, 0.2 + Math.sin(a) * 0.06], 0.006, 4); } }
};
/** The lamp over the door's half of a room: the bench's own lamps stop at the bench, and without this one the way out is a black ceiling over a cold floor. */
function doorLamp(F, g, plan, s, f) {
  const top = plan.volumeAt(s.pos[0], s.pos[2]).room.top, y = 3.95, z = 7;
  F.at(s.pos[0], s.pos[1], s.pos[2], f, () => {
    F.tube('darkSteel', [0, y + 0.22, z], [0, top, z], 0.016, 6);
    F.lathe('darkSteel', [[0.26, 0.13], [0.12, 0.27], [0, 0.28]], 0, y, z, 14);
    F.lamp(g, 0, y + 0.1, z, { intensity: 7, distance: 12, w: 0.2, h: 0.1 });
  });
}
function fitRoom(F, plan, s, f) {
  const v = plan.volumeAt(s.pos[0], s.pos[2]), r = v.rect, c = Math.cos(f), n = Math.sin(f);
  // The gaps in the two side walls, along the bench's own z.
  const gaps = { 1: [], [-1]: [] };
  for (const o of v.openings) for (const q of [o.lo, o.hi]) { const X = o.side === 'minX' ? r.minX : o.side === 'maxX' ? r.maxX : q, Z = o.side === 'minZ' ? r.minZ : o.side === 'maxZ' ? r.maxZ : q, dx = X - s.pos[0], dz = Z - s.pos[2], lx = dx * c - dz * n, lz = dx * n + dz * c; if (Math.abs(Math.abs(lx) - 7) < 0.1) gaps[Math.sign(lx)].push(lz); }
  const solids = [];
  F.at(s.pos[0], s.pos[1], s.pos[2], f, () => { for (const [what, side, a, b, y, o] of WALLS[s.id] || []) {
    const g = gaps[side]; if (g.length && a < Math.max(...g) + 0.3 && b > Math.min(...g) - 0.3) continue;
    F.at(side * 6.69, y, side > 0 ? a : b, side > 0 ? -PI / 2 : PI / 2, () => FITTINGS[what](F, b - a, o || {}));
    if (y === 0) { const p = [[side * 6.7, a], [side * 6.15, b]].map(([x, z]) => [s.pos[0] + x * c + z * n, s.pos[2] - x * n + z * c]); solids.push({ minX: Math.min(p[0][0], p[1][0]), maxX: Math.max(p[0][0], p[1][0]), minZ: Math.min(p[0][1], p[1][1]), maxZ: Math.max(p[0][1], p[1][1]) }); }
  } });
  return solids;
}

/** @returns {{ groups: THREE.Group[], solids: object[] }} */
export function buildProps(ctx, plan, { sites, facing, height }) {
  const groups = [], solids = [];
  const set = (name, rows, at, o = {}) => groups.push(structure(ctx, name, F => {
    for (const [n, x, z, turn, o = {}] of rows) {
      const [wx, wz, a] = at(x, z, turn), key = n === 'sack' ? 'sack' : 'props'; piece(F, n, wx, height(wx, wz) + (o.y || 0), wz, a, o.scale || 1, key, o.tilt);
      if (o.y > 0.1) continue;
      const g = F.buckets.get(key).at(-1); g.computeBoundingBox(); const b = g.boundingBox; solids.push({ minX: b.min.x - 0.05, maxX: b.max.x + 0.05, minZ: b.min.z - 0.05, maxZ: b.max.z + 0.05 });
    }
  }, o));
  const cells = new Map(); for (const r of QUAY) { const k = `${Math.floor(r[1] / 40)},${Math.floor(r[2] / 40)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(r); }
  for (const [k, rows] of cells) set(`props@${k}`, rows, (x, z, a) => [x, z, a]);
  for (const s of sites) {
    const f = facing(s), c = Math.cos(f), n = Math.sin(f);
    set(`props-${s.id}`, ROOMS[s.id], (x, z, a) => [s.pos[0] + x * c + z * n, s.pos[2] - x * n + z * c, a + f], { shadow: false, own: true });
    groups.push(structure(ctx, `props-${s.id}-walls`, (F, g) => { solids.push(...fitRoom(F, plan, s, f)); doorLamp(F, g, plan, s, f); }, { seed: 31, shadow: false, own: true }));
  }
  // Two boats hauled out for the winter, keels down on their trestles.
  groups.push(structure(ctx, 'dories', F => { for (const [x, z, a] of [[-56.5, -20.5, 0.12], [-56.8, -8.0, -0.08]]) F.at(x, 0, z, a + Math.PI / 2, () => { for (const q of [-1.7, 1.7]) { F.box('timberDark', 0.16, 0.16, 2.0, q, 0.5, 0); for (const s of [-1, 1]) { F.beam('timberDark', [q - 0.3, 0, s * 0.8], [q, 0.5, s * 0.6], 0.1, 0.1); F.beam('timberDark', [q + 0.3, 0, s * 0.8], [q, 0.5, s * 0.6], 0.1, 0.1); } } F.at(0, 1.55, 0, 0, () => lifeboat(F, 5.6, 1.9)); }); }));
  for (const z of [-20.5, -8.0]) solids.push({ minX: -58, maxX: -55, minZ: z - 3, maxZ: z + 3 });
  return { groups, solids };
}
