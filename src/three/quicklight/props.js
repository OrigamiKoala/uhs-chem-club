/**
 * quicklight/props.js — What stands about in a working refinery, and what is fixed to its rooms' walls.
 *
 *   ROOMS     each room's coat of paint, its conduit, pipes, lockers and switchgear, fixed to the walls clear of the door; the scanned things in its corners.
 *   THE PLOT  fire points, tool carts, bottle cages, drums and barriers, set down beyond the kerbs where the plant leaves room for them.
 *   THE YARDS the landing pad and its approach lamps; what waits by it to be carried in.
 *
 * Scanned things (`pictures.js`) are set down by a line in a table: [piece, x, z, turn, { y, scale, tilt }]. A room's table is in its bench's frame: the plate
 * at the origin, +z to the player.
 */

import * as THREE from 'three';
import { structure } from '../mirrowen/forge.js';
import { rng } from '../ember/kit.js';
import { pieceGeometry, pieceSize } from './pictures.js';
import { HOST_PLAN, hostExtent } from './host-plan.js';
import { ROOMS as PLAN_ROOMS, PLOT, GRADE } from './refinery-plan.js';
import { out, shell, band, pipe, flange, valve, gauge, tray, bulkhead } from './parts.js';

const PI = Math.PI, TAU = PI * 2, FLAT = [PI / 2, 0];
const LAMP = 0xffbe72;

/** A scanned thing set down at a point. */
export function piece(F, name, x, y, z, turn = 0, { scale = 1, tilt = null } = {}) {
  const g = pieceGeometry(name);
  g.scale(scale, scale, scale);
  if (tilt) g.rotateX(tilt[0]).rotateZ(tilt[1]);
  if (turn) g.rotateY(turn);
  g.translate(x, y, z);
  return F.add(name === 'sack' ? 'sack' : 'props', g);
}

/* ================================================================== the rooms */

const ROOM_THINGS = {
  'site-1': [['desk', -4.9, 8.0, PI / 2], ['monitor', -5.1, 7.6, PI / 2, { y: 0.79 }], ['scope', -5.0, 8.4, PI / 2 + 0.2, { y: 0.79 }], ['stool', -3.9, 7.9, 0.5], ['gas', 5.2, 7.0, 0.4], ['gas', 5.3, 7.5, 1.9], ['extinguisher', 5.4, 8.7, -PI / 2], ['meter', 5.0, 5.55, -1.3, { y: 0.93 }], ['can', 5.2, 4.7, 0.4, { y: 0.255 }]],
  'site-2': [['cabinetb', -5.9, 5.2, PI / 2], ['cabinetb', -5.9, 6.2, PI / 2], ['meter', -5.9, 5.3, PI / 2, { y: 1.12 }], ['bin', -5.7, 9.2, 1.4], ['stool', 4.9, 5.4, -1.2], ['extinguisher', 5.95, 9.3, -PI / 2], ['chest', 5.7, 7.3, -PI / 2]],
  'site-3': [['drumb', 5.2, 6.4, 0.4], ['drumb', 5.2, 7.0, 2.0], ['drum', -5.2, 7.2, 0.8], ['canb', -5.3, 6.5, 0.6], ['hose', -5.35, 8.2, PI / 2], ['extinguisher', 5.45, 8.4, -PI / 2], ['wrench', 5.1, 6.4, 0.7, { y: 0.9, tilt: FLAT }]],
  'site-4': [['trolley', -4.9, 7.9, PI / 2 + 0.1], ['weld', 5.2, 7.7, -PI / 2 - 0.2], ['gas', 5.5, 8.7, 0.2], ['chest', -5.5, 9.1, PI / 2], ['sack', 4.55, 6.75, 0.2], ['sack', 4.6, 6.8, 0.1, { y: 0.18 }]],
  'site-5': [['compressor', -7.9, 6.0, 0.15], ['rack', -8.35, 7.6, PI / 2], ['desk', 7.9, 7.4, -PI / 2], ['vice', 7.8, 6.8, -PI / 2, { y: 0.79 }], ['chest', 8.2, 8.7, -PI / 2], ['truck', -6.9, 8.4, 2.3], ['drumb', -8.3, 8.5, 0.6], ['ladder', 8.6, 5.9, -PI / 2]],
  'site-6': [['sack', -5.1, 5.2, 0.1], ['sack', -5.1, 5.75, 0.05], ['sack', -4.6, 5.3, 0.2], ['sack', -4.65, 5.8, 0.0], ['sack', -4.9, 5.5, 0.15, { y: 0.18 }], ['sack', -5.0, 5.6, 1.6, { y: 0.36 }], ['truck', -4.9, 7.2, 1.1], ['drumb', 5.2, 7.6, 0.3], ['extinguisher', 5.45, 8.5, -PI / 2], ['tote', 4.6, 7.4, 0.5]],
  'site-7': [['desk', -5.3, 7.9, PI / 2], ['scope', -5.35, 7.6, PI / 2 + 0.3, { y: 0.79 }], ['monitor', -5.45, 8.3, PI / 2, { y: 0.79 }], ['stool', -4.3, 7.9, 0.4], ['stool', 4.0, 1.9, 1.2], ['meter', 5.35, 3.3, -1.4, { y: 0.93 }], ['gas', 5.55, 5.6, 0.4], ['bin', 5.45, 6.4, 1.1], ['extinguisher', 5.6, 8.9, -PI / 2]],
  'site-9': [['drumb', -6.0, 7.1, 0.3], ['drum', -6.0, 7.75, 1.7], ['trolley', 5.6, 7.5, -PI / 2 + 0.1], ['chest', 6.2, 8.5, -PI / 2], ['wrench', -5.7, 7.1, 0.8, { y: 0.9, tilt: FLAT }], ['extinguisher', -6.3, 8.6, PI / 2], ['canb', -5.3, 7.5, 0.5]],
  'site-8': [['desk', -5.3, 7.7, PI / 2], ['monitor', -5.45, 8.0, PI / 2, { y: 0.79 }], ['stool', -4.3, 7.7, 1.4], ['stool', -4.1, 1.6, 0.2], ['gas', 5.55, 5.4, 0.7], ['trolley', 5.2, 6.9, -PI / 2 - 0.1], ['extinguisher', 5.6, 8.9, -PI / 2]]
};
/** Each room's coat: the paint to shoulder height, the line over it. A blockwork room has its own courses showing through. */
const COAT = { 'site-1': ['dadoGreen', 1.35], 'site-2': ['dadoGrey', 1.0], 'site-3': ['dadoGreen', 1.45], 'site-4': ['dadoOchre', 1.2], 'site-5': ['dadoBlue', 1.4], 'site-6': ['dadoOchre', 1.3], 'site-7': ['dadoGrey', 1.45], 'site-9': ['dadoBlue', 1.15], 'site-8': ['dadoGreen', 1.4] };
/** What is fixed along the side walls: [thing, side, from, to, height, options]; `side` 1 is the player's right as they face the plate. */
const WALLS = {
  'site-1': [['conduit', -1, -2.6, 9.2, 1.86], ['conduit', 1, -2.6, 9.2, 1.86], ['lockers', 1, 7.9, 8.5, 0], ['lamp', -1, 5.0, 5.4, 1.75], ['board', -1, 6.9, 8.5, 1.25]],
  'site-2': [['trunk', -1, -2.6, 9.8, 3.0], ['lockers', 1, 7.9, 9.0, 0], ['switches', -1, 7.0, 8.8, 1.5], ['blind', -1, 0.0, 3.8, 1.9], ['duct', 1, 3.2, 9.8, 3.7]],
  'site-3': [['pipe', -1, -2.6, 8.8, 3.6, { key: 'pipeGreen', r: 0.13 }], ['pipe', 1, -2.6, 8.8, 3.4, { key: 'pipeOchre', r: 0.09 }], ['pipe', 1, -2.6, 8.8, 3.75, { key: 'pipeRed', r: 0.06 }], ['wheels', 1, 5.2, 7.4, 1.6], ['conduit', -1, -2.6, 8.8, 2.9], ['lamp', -1, 6.4, 6.8, 2.2]],
  'site-4': [['conduit', 1, 2.2, 9.4, 2.55], ['conduit', -1, 6.4, 9.4, 2.55], ['switches', 1, 7.0, 8.6, 1.45], ['coils', -1, 6.9, 8.9, 1.9]],
  'site-5': [['pipe', -1, -2.4, 8.9, 3.7, { key: 'insul', r: 0.15 }], ['pipe', 1, -2.4, 8.9, 3.7, { key: 'pipeBlue', r: 0.11 }], ['tools', 1, 6.3, 8.4, 1.35], ['tray', 1, -2.4, 8.9, 4.15], ['tray', -1, -2.4, 8.9, 4.2], ['switches', -1, 4.6, 5.6, 1.5], ['lamp', -1, 5.9, 6.3, 2.3]],
  'site-6': [['conduit', -1, 0.2, 8.8, 2.9], ['conduit', 1, -2.6, 8.8, 2.9], ['shelf', -1, 6.2, 8.4, 1.45], ['duct', 1, -2.6, 8.8, 3.6], ['switches', 1, 7.0, 8.4, 1.5]],
  'site-7': [['conduit', -1, 4.4, 9.4, 2.7], ['conduit', 1, 4.4, 9.4, 2.7], ['shelf', -1, 4.6, 6.6, 1.5], ['lockers', 1, 7.0, 8.5, 0], ['board', -1, 7.1, 8.8, 1.55], ['pipe', 1, -2.4, 9.4, 3.8, { key: 'pipeBlue', r: 0.05 }]],
  'site-9': [['tray', 1, -2.4, 9, 4.25], ['tray', -1, -2.4, 9, 4.25], ['switches', 1, 5.2, 6.8, 1.75], ['tools', -1, 5.0, 6.4, 1.6], ['pipe', 1, -2.4, 9, 3.7, { key: 'insul', r: 0.1 }], ['pipe', -1, -2.4, 9, 3.7, { key: 'pipeBlue', r: 0.08 }]],
  'site-8': [['conduit', -1, 4.2, 9.4, 2.7], ['conduit', 1, 4.2, 9.4, 2.7], ['shelf', 1, 5.0, 6.6, 1.5], ['board', -1, 6.8, 8.6, 1.55], ['pipe', 1, -2.4, 9.4, 3.8, { key: 'pipeGreen', r: 0.05 }], ['lamp', -1, 5.4, 5.8, 2.2]]
};
/** Either side of the door, on its own wall: [thing, side, from the middle, width, height]. */
const BY_DOOR = [['hosereel', 1, 2.7, 0.7, 1.3], ['switches', -1, 2.3, 0.9, 1.45], ['aid', 1, 3.8, 0.5, 1.55], ['lamp', -1, 3.8, 0.4, 2.35]];

/** Each is built against a wall at z = 0 facing +z, x running from 0 to L. */
const FITTINGS = {
  lockers(F, L) { const n = Math.max(1, Math.round(L / 0.5)), w = L / n; F.box('darkSteel', L - 0.04, 0.1, 0.4, L / 2, 0.05, 0.22); for (let i = 0; i < n; i++) { const x = (i + 0.5) * w; F.box('pipeGreen', w - 0.012, 1.82, 0.46, x, 1.01, 0.24, 0, 0, 0, 0.01); F.box('pipeGreen', w - 0.07, 1.7, 0.02, x, 1.01, 0.475); for (const y of [0.35, 1.55]) for (let k = 0; k < 5; k++) F.box('void', w * 0.45, 0.012, 0.008, x, y + k * 0.045, 0.485, 0, 0, 0, 0); F.box('steel', 0.022, 0.11, 0.03, x + w * 0.32, 1.05, 0.495); } },
  conduit(F, L) { [[0, 0.016], [0.07, 0.012], [0.12, 0.012]].forEach(([y, r], i) => F.tube(i ? 'galv' : 'steel', [0, y, r + 0.03], [L, y, r + 0.03], r, 8)); for (let x = 0.4; x < L; x += 1.15) F.box('galv', 0.04, 0.2, 0.012, x, 0.06, 0.07, 0, 0, 0, 0); for (let x = 1.6; x < L - 0.6; x += 3.1) { F.box('galv', 0.16, 0.2, 0.1, x, 0.05, 0.06, 0, 0, 0, 0.008); F.tube('steel', [x, -0.05, 0.05], [x, -0.42, 0.05], 0.01, 7); F.box('pipeGrey', 0.1, 0.13, 0.06, x, -0.48, 0.035, 0, 0, 0, 0.008); F.box('caseDark', 0.03, 0.045, 0.02, x, -0.48, 0.072); } },
  trunk(F, L) { F.box('galv', L, 0.16, 0.14, L / 2, 0, 0.075); for (let x = 0; x < L; x += 1.5) F.box('steel', 0.02, 0.18, 0.16, x, 0, 0.077, 0, 0, 0, 0); for (let x = 1; x < L - 0.4; x += 2.4) F.box('galv', 0.07, 1.2, 0.05, x, -0.66, 0.03); },
  tray(F, L) { tray(F, 0, L, 0, 0.22, 0.32); for (let i = 0; i < 6; i++) F.tube(i % 4 ? 'rubber' : 'pipeOchre', [0, 0.05 + (i % 2) * 0.014, 0.1 + i * 0.045], [L, 0.05 + (i % 2) * 0.014, 0.1 + i * 0.045], 0.016, 6); for (let x = 0.5; x < L; x += 1.8) F.beam('steel', [x, -0.03, 0.36], [x, -0.24, 0.01], 0.035, 0.035); },
  pipe(F, L, { key, r }) { pipe(F, key, [[0, 0, r + 0.1], [L, 0, r + 0.1]], r, { seg: 16, laps: key === 'insul' ? 1.2 : 0 }); for (let x = 1.1; x < L - 0.3; x += 3.4) flange(F, [x, 0, r + 0.1], [1, 0, 0], r, { pair: true }); for (let x = 0.4; x < L; x += 1.7) { F.beam('steel', [x, -r - 0.03, 0], [x, -r - 0.03, r * 2 + 0.14], 0.05, 0.05); F.beam('steel', [x, -r - 0.05, r * 2 + 0.08], [x, -r - 0.32, 0.01], 0.035, 0.035); } if (L > 6) valve(F, [L * 0.62, 0, r + 0.1], [1, 0, 0], r, { up: [0, 0, 1] }); },
  duct(F, L) { F.box('galv', L, 0.38, 0.46, L / 2, 0, 0.27, 0, 0, 0, 0.006); for (let x = 0.1; x < L; x += 1.2) F.box('galv', 0.035, 0.44, 0.52, x, 0, 0.27, 0, 0, 0, 0); for (let x = 0.7; x < L - 0.4; x += 2.4) { F.box('steel', 0.62, 0.2, 0.02, x, 0, 0.505); for (let k = 0; k < 4; k++) F.box('void', 0.54, 0.016, 0.01, x, -0.06 + k * 0.04, 0.517, 0, 0, 0, 0); } },
  wheels(F, L) { const n = Math.max(2, Math.round(L / 0.62)); F.tube('pipeGreen', [0, -0.55, 0.2], [L, -0.55, 0.2], 0.07, 14); for (let i = 0; i < n; i++) { const x = (i + 0.5) * L / n; pipe(F, 'pipeGrey', [[x, -0.55, 0.2], [x, 0.7, 0.2], [x, 0.7, 0]], 0.04, { seg: 10, bend: 0.1 }); valve(F, [x, 0, 0.2], [0, 1, 0], 0.045, { up: [0, 0, 1] }); gauge(F, [x + 0.05, 0.42, 0.24], [0, 0, 1], 0.075); } },
  coils(F, L) { const n = Math.max(1, Math.round(L / 0.8)); F.box('steel', L, 0.09, 0.025, L / 2, 0.36, 0.014); for (let i = 0; i < n; i++) { const x = (i + 0.5) * L / n; F.tube('steel', [x, 0.34, 0.02], [x, 0.37, 0.22], 0.014, 7); for (let k = 0; k < 6; k++) F.ring(i % 2 ? 'hydrant' : 'rubber', 0.27 + (k % 2) * 0.022, 0.018, x + (k - 2.5) * 0.01, 0.08 - (k % 3) * 0.014, 0.06 + k * 0.028, 0.04 * (k - 2.5), 0, 26, 6); } },
  shelf(F, L) { const r = F.r; for (const y of [0, 0.5]) { F.box('timber', L, 0.035, 0.34, L / 2, y, 0.18); for (let x = 0.2; x < L; x += 0.95) F.beam('steel', [x, y - 0.02, 0.3], [x, y - 0.22, 0.01], 0.03, 0.03); for (let x = 0.14; x < L - 0.14;) { const k = r(), w = 0.1 + r() * 0.08, h = 0.13 + r() * 0.16, q = x + w / 2, z = 0.17 + r() * 0.04; if (k < 0.4) { F.cyl(['paint', 'pipeBlue', 'pipeOchre'][Math.floor(r() * 3)], w * 0.5, w * 0.5, h, 16, q, y + 0.018 + h / 2, z); F.ring('steel', w * 0.5, 0.004, q, y + 0.015 + h, z, PI / 2, 0, 16, 4); } else if (k < 0.7) F.box('paper', w, h * 0.8, 0.2, q, y + 0.018 + h * 0.4, z, 0, (r() - 0.5) * 0.2, 0, 0.004); else { F.cyl('stainless', w * 0.42, w * 0.48, h, 16, q, y + 0.018 + h / 2, z); F.cyl('caseDark', w * 0.2, w * 0.2, 0.03, 10, q, y + 0.03 + h, z); } x += w + 0.03 + r() * 0.1; } } },
  tools(F, L) { F.box('timber', L, 1.0, 0.03, L / 2, 0.35, 0.016); const n = Math.round(L / 0.17); for (let i = 0; i < n; i++) { const x = (i + 0.5) * L / n, h = 0.2 + (i % 5) * 0.07, y = i % 2 ? 0.72 : 0.34; if (i % 4 === 0) { F.tube('timber', [x, y - h, 0.055], [x, y, 0.055], 0.015, 7); F.box('steel', 0.12, 0.045, 0.045, x, y, 0.06); } else { F.box('steel', 0.024, h, 0.01, x, y - h / 2, 0.045, 0, 0, 0, 0.003); F.ring('steel', 0.024, 0.009, x, y, 0.045, 0, 0, 12, 5); F.ring('steel', 0.02, 0.008, x, y - h, 0.045, 0, 0, 12, 5); } } },
  switches(F, L) { const n = Math.max(1, Math.round(L / 0.42)); F.box('steel', L, 0.05, 0.03, L / 2, 0.34, 0.016); F.box('steel', L, 0.05, 0.03, L / 2, -0.2, 0.016); for (let i = 0; i < n; i++) { const x = (i + 0.5) * L / n, h = 0.44 + (i % 2) * 0.16; F.box('pipeGrey', 0.34, h, 0.18, x, 0.06, 0.12, 0, 0, 0, 0.012); F.box('pipeGrey', 0.3, h - 0.06, 0.012, x, 0.06, 0.214, 0, 0, 0, 0.004); if (i % 2) { F.turned(x, 0.1, 0.225, PI / 2, 0, 0, () => F.cyl('caseDark', 0.05, 0.055, 0.03, 18, 0, 0, 0)); F.box('paintRed', 0.022, 0.1, 0.03, x, 0.1, 0.25, 0, 0, 0.5); } else { F.box('paintRed', 0.03, 0.18, 0.03, x + 0.19, 0.12, 0.16, 0.3, 0, 0); for (let k = 0; k < 3; k++) F.tube(['pipeGreen', 'paintRed', 'pipeOchre'][k], [x - 0.07 + k * 0.07, 0.18, 0.22], [x - 0.07 + k * 0.07, 0.18, 0.24], 0.014, 10); } F.tube('galv', [x - 0.08, 0.06 + h / 2, 0.1], [x - 0.08, 1.0, 0.1], 0.014, 7); F.tube('galv', [x + 0.05, 0.06 + h / 2, 0.1], [x + 0.05, 1.0, 0.1], 0.011, 7); } F.box('galv', L, 0.09, 0.12, L / 2, 1.0, 0.08); },
  board(F, L) { F.box('timber', L, 0.9, 0.03, L / 2, 0.3, 0.02); F.box('pipeGrey', L - 0.08, 0.82, 0.012, L / 2, 0.3, 0.036, 0, 0, 0, 0); for (let i = 0; i < 7; i++) F.box('paper', 0.21, 0.29, 0.003, 0.2 + (i % 4) * 0.36, 0.5 - Math.floor(i / 4) * 0.36, 0.044, 0, 0, (F.r() - 0.5) * 0.06, 0); },
  blind(F, L) { F.box('steel', L, 0.05, 0.05, L / 2, 0.55, 0.03); F.box('pipeGrey', L - 0.06, 1.0, 0.03, L / 2, 0.02, 0.02); for (let i = 0; i < 5; i++) { const x = 0.38 + i * (L - 0.76) / 4; F.box('caseDark', 0.42, 0.42, 0.06, x, 0.16, 0.06, 0, 0, 0, 0.01); F.cyl('paint', 0.16, 0.16, 0.012, 26, x, 0.16, 0.094, PI / 2, 0, 0, 0); F.turned(x, 0.16, 0.102, 0, 0, 0.9 - i * 0.45, () => F.box('caseDark', 0.008, 0.13, 0.004, 0, 0.05, 0, 0, 0, 0, 0)); F.tube('stainless', [x, -0.24, 0.03], [x, -0.24, 0.07], 0.035, 14); } },
  hosereel(F, L) { F.box('hydrant', 0.66, 0.66, 0.02, L / 2, 0, 0.012); F.turned(L / 2, 0, 0.14, PI / 2, 0, 0, () => { shell(F, 'hydrant', [[0.3, -0.1], [0.3, -0.09], [0.1, -0.085], [0.1, 0.085], [0.3, 0.09], [0.3, 0.1], [0.09, 0.105], [0, 0.105]], 0, 0, 0, 30); }); for (let k = 0; k < 6; k++) F.ring('rubber', 0.2 + (k % 2) * 0.03, 0.017, L / 2, 0, 0.07 + k * 0.028, 0, 0, 28, 6); pipe(F, 'hydrant', [[L / 2 - 0.36, -1.28, 0.08], [L / 2 - 0.36, 0, 0.08], [L / 2, 0, 0.08]], 0.022, { seg: 9, bend: 0.1 }); F.tube('brass', [L / 2 + 0.2, -0.26, 0.2], [L / 2 + 0.23, -0.48, 0.2], 0.014, 8); },
  aid(F, L) { F.box('paint', 0.42, 0.42, 0.15, L / 2, 0, 0.085, 0, 0, 0, 0.012); F.box('pipeGreen', 0.2, 0.06, 0.006, L / 2, 0.02, 0.163, 0, 0, 0, 0); F.box('pipeGreen', 0.06, 0.2, 0.006, L / 2, 0.02, 0.164, 0, 0, 0, 0); F.box('steel', 0.03, 0.05, 0.02, L / 2 + 0.17, -0.02, 0.168); },
  lamp(F) { bulkhead(F, 0.2, 0, 0, 0); F.tube('galv', [0.2, 0.1, 0.03], [0.2, 0.9, 0.03], 0.012, 7); }
};

/** The paint, the fittings, the floor's marks, in a room's own frame. The door is in the far wall's middle. */
function fitRoom(F, id, y) {
  const plan = HOST_PLAN[id], room = PLAN_ROOMS.find(r => r.id === plan.room), [x0, x1, z0, z1] = hostExtent(plan), X0 = x0 - 0.3, X1 = x1 + 0.3, Z0 = z0 - 0.3, Z1 = z1 + 0.3, [key, h] = COAT[id], T = 0.014, solids = [];
  F.at(plan.pos[0], y, plan.pos[1], Math.atan2(plan.face[0], plan.face[1]), () => {
    const door = 1.86;
    for (const [q, H, k, t] of [[0.09, h - 0.09, key, T], [0, 0.09, 'caseDark', T + 0.01], [h, 0.05, 'dadoLine', T + 0.004]]) {
      F.box(k, X1 - X0, H, t, (X0 + X1) / 2, q + H / 2, Z0 + t / 2, 0, 0, 0, 0); for (const s of [[X0 + t / 2], [X1 - t / 2]]) F.box(k, t, H, Z1 - Z0, s[0], q + H / 2, (Z0 + Z1) / 2, 0, 0, 0, 0);
      for (const s of [-1, 1]) { const a = door, b = s > 0 ? X1 : -X0; F.box(k, b - a, H, t, s * (a + b) / 2, q + H / 2, Z1 - t / 2, 0, 0, 0, 0); }
    }
    // Yellow lines keep the way from the door to the plate clear; a rubber mat to stand on; a gully down one side.
    for (const s of [-1, 1]) F.box('floorLine', 0.09, 0.004, Z1 - 1.4, s * 2.95, 0.004, (Z1 + 1.4) / 2, 0, 0, 0, 0); F.box('floorLine', 5.99, 0.004, 0.09, 0, 0.004, 1.36, 0, 0, 0, 0);
    F.box('rubber', 3.2, 0.014, 0.95, 0, 0.008, 1.9, 0, 0, 0, 0.004); for (let i = 0; i < 15; i++) F.box('rubber', 3.1, 0.005, 0.022, 0, 0.0165, 1.48 + i * 0.06, 0, 0, 0, 0);
    F.box('void', 0.22, 0.004, Z1 - Z0 - 1, X1 - 1.35, 0.003, (Z0 + Z1) / 2, 0, 0, 0, 0); for (let z = Z0 + 0.55; z < Z1 - 0.5; z += 0.1) F.box('galv', 0.22, 0.007, 0.03, X1 - 1.35, 0.0065, z, 0, 0, 0, 0); for (const s of [-1, 1]) F.box('galv', 0.025, 0.007, Z1 - Z0 - 1, X1 - 1.35 + s * 0.115, 0.0068, (Z0 + Z1) / 2, 0, 0, 0, 0);
    const put = (what, x, z, turn, yy, L, o) => F.at(x, yy, z, turn, () => FITTINGS[what](F, L, o || {}));
    for (const [what, side, a, b, yy, o] of WALLS[id]) { const e = 0.016; if (side > 0) put(what, X1 - e, a, -PI / 2, yy, b - a, o); else put(what, X0 + e, b, PI / 2, yy, b - a, o); if (yy === 0 || what === 'wheels') solids.push(side > 0 ? [X1 - 0.6, X1, a, b] : [X0, X0 + 0.6, a, b]); }
    for (const [what, side, m, L, yy] of BY_DOOR) if (m + L < X1 - 0.2) put(what, side * m + (side > 0 ? L : 0), Z1 - 0.016, PI, yy, L);
  });
  return solids;
}

/* ================================================================== the plot */

/** A group of things that belong together, about its own middle, at most 2 m by 1.3; its back to -z. */
const CLUSTERS = [
  // A fire point: a hydrant, its hose box, two extinguishers.
  { w: 2.0, d: 0.8, build(F) { piece(F, 'hydrant', -0.7, 0, 0, 0, { scale: 1.15 }); piece(F, 'extinguisher', 0.75, 0, 0.1, 0.3); F.box('hydrant', 0.72, 0.8, 0.34, 0.1, 0.72, -0.05, 0, 0, 0, 0.02); F.box('hydrant', 0.64, 0.7, 0.02, 0.1, 0.72, 0.125); F.box('steel', 0.03, 0.12, 0.03, 0.34, 0.72, 0.145); for (const s of [-0.28, 0.28]) F.box('darkSteel', 0.05, 0.34, 0.05, 0.1 + s, 0.17, -0.05); F.beam('rail', [-0.98, 0, 0.36], [-0.98, 1.0, 0.36], 0.09, 0.09); F.beam('rail', [-0.42, 0, 0.36], [-0.42, 1.0, 0.36], 0.09, 0.09); } },
  // Gas bottles chained in a cage.
  { w: 1.8, d: 0.9, build(F) { F.box('chequer', 1.7, 0.05, 0.8, 0, 0.06, 0); for (const x of [-0.82, 0.82]) for (const z of [-0.37, 0.37]) F.box('rail', 0.05, 1.75, 0.05, x, 0.9, z); for (const y of [0.55, 1.2, 1.76]) { F.box('rail', 1.69, 0.04, 0.04, 0, y, -0.37); for (const x of [-0.82, 0.82]) F.box('rail', 0.04, 0.04, 0.78, x, y, 0); } F.box('corrugated', 1.9, 0.02, 1.0, 0, 1.82, 0, 0.08); F.rope('steel', [-0.82, 1.0, 0.36], [0.82, 1.0, 0.36], 0.05, 0.009, 4, 12); for (let i = 0; i < 10; i++) { const x = -0.62 + (i % 5) * 0.31, z = i < 5 ? -0.18 : 0.14, k = ['tankGrey', 'pipeGreen', 'craneRed', 'pipeBlue', 'caseDark'][(i * 3) % 5]; shell(F, k, [[0.1, 0], [0.115, 0.03], [0.115, 1.2], [0.09, 1.3], [0.04, 1.35], [0.03, 1.42]], x, 0.085, z, 16); F.cyl('steel', 0.055, 0.055, 0.12, 12, x, 1.52, z); } } },
  // Drums on a spill pallet, one laid in its cradle with a tap.
  { w: 2.0, d: 1.3, build(F) { F.box('rail', 1.3, 0.2, 1.24, -0.3, 0.1, 0, 0, 0, 0, 0.02); F.box('grating', 1.2, 0.01, 1.14, -0.3, 0.212, 0, 0, 0, 0, 0); piece(F, 'drum', -0.62, 0.215, -0.29, 0.3); piece(F, 'drum', 0.02, 0.215, -0.29, 2.0); piece(F, 'drumb', -0.6, 0.215, 0.3, 1.0); piece(F, 'drumb', -0.05, 0.215, 0.3, 4.0); piece(F, 'canb', 0.66, 0, 0.34, 0.5); piece(F, 'can', 0.7, 0, -0.1, 1.4); } },
  // Where a fitter has been working: the cart, the welding set, a bottle.
  { w: 2.0, d: 1.1, build(F) { piece(F, 'cart', -0.3, 0, -0.1, 0.12); piece(F, 'weld', 0.68, 0, 0, -0.3); piece(F, 'tote', -0.5, 0, 0.42, 1.5, { scale: 0.8 }); } },
  // A generator and its cable, behind a barrier.
  { w: 2.0, d: 1.2, build(F) { piece(F, 'gen', -0.35, 0, -0.15, 0.1); piece(F, 'barrierb', 0.05, 0, 0.42, 0); piece(F, 'canb', 0.5, 0, -0.2, 0.9); for (let k = 0; k < 5; k++) F.ring('rubber', 0.2 + k * 0.022, 0.016, 0.78, 0.02 + (k % 2) * 0.02, -0.2, PI / 2, 0, 22, 6); } },
  // Lengths of pipe on bearers, their ends capped.
  { w: 2.2, d: 1.1, build(F) { for (const x of [-0.8, 0.8]) F.box('timber', 0.14, 0.12, 1.0, x, 0.06, 0); for (let i = 0; i < 6; i++) { const y = 0.12 + 0.1 + (i > 3 ? 0.17 : 0), z = i > 3 ? -0.2 + (i - 4) * 0.21 : -0.32 + i * 0.21; F.tube(i % 3 ? 'pipeBare' : 'galv', [-1.08, y, z], [1.08, y, z], 0.1, 16); for (const s of [-1, 1]) F.tube('pipeOchre', [s * 1.07, y, z], [s * 1.1, y, z], 0.106, 16); } } },
  // A compressor.
  { w: 1.9, d: 0.9, build(F) { piece(F, 'compressor', 0, 0, 0, PI / 2); piece(F, 'wrench', 0.6, 0.02, 0.38, 0.5, { tilt: FLAT }); } }
];

/** What stands low enough to be in the way of something on the ground: every built part's box under 2.4 m, on the plan in half-metre cells. */
function groundTaken(scene, height) {
  const taken = new Set(), key = (i, j) => i * 4096 + j, box = new THREE.Box3();
  scene.traverse(o => { for (const b of o.userData?.partBoxes || []) { box.copy(b); if (o.matrixWorld) box.applyMatrix4(o.matrixWorld); const y = height((box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2); if (box.min.y > y + 2.4 || box.max.y < y + 0.02) continue; for (let i = Math.floor(box.min.x * 2); i <= Math.floor(box.max.x * 2); i++) for (let j = Math.floor(box.min.z * 2); j <= Math.floor(box.max.z * 2); j++) taken.add(key(i + 512, j + 512)); } });
  return (x0, x1, z0, z1) => { for (let i = Math.floor(x0 * 2); i <= Math.floor(x1 * 2); i++) for (let j = Math.floor(z0 * 2); j <= Math.floor(z1 * 2); j++) if (taken.has(key(i + 512, j + 512))) return true; return false; };
}

/** The open volumes' edges: along each, past the kerb, a cluster wherever the plant leaves its ground free. */
function plotThings(w) {
  const { plan } = w, height = (x, z) => w.getTerrainHeight(x, z), spots = [], r = rng(907); w.scene.updateMatrixWorld(true); const taken = groundTaken(w.scene, height);
  let n = 0;
  for (const v of plan.volumes) {
    if (v.kind === 'room' || v.kind === 'passage' || v.kind === 'ramp' || v.kind === 'stair') continue;
    const q = v.rect;
    for (const side of ['minX', 'maxX', 'minZ', 'maxZ']) {
      const alongZ = side.endsWith('X'), [lo, hi] = alongZ ? [q.minZ, q.maxZ] : [q.minX, q.maxX], sgn = side.startsWith('max') ? 1 : -1;
      for (let t = lo + 1.8 + r() * 3; t < hi - 1.4; t += 1) {
        const c = CLUSTERS[n % CLUSTERS.length], off = 0.62 + c.d / 2, x = alongZ ? q[side] + sgn * off : t, z = alongZ ? t : q[side] + sgn * off, hx = (alongZ ? c.d : c.w) / 2 + 0.1, hz = (alongZ ? c.w : c.d) / 2 + 0.1;
        if ([[0, 0], [-hx, -hz], [hx, hz], [-hx, hz], [hx, -hz]].some(([a, b]) => plan.volumeAt(x + a, z + b) || plan.underEarth?.(x + a, z + b))) continue;
        const y = height(x, z); if ([[-hx, -hz], [hx, hz], [-hx, hz], [hx, -hz]].some(([a, b]) => Math.abs(height(x + a, z + b) - y) > 0.05) || (y !== PLOT && y !== GRADE && Math.abs(y - PLOT) > 0.1 && Math.abs(y - GRADE) > 0.1)) continue;
        if (taken(x - hx, x + hx, z - hz, z + hz) || spots.some(s => Math.hypot(s.x - x, s.z - z) < 7)) continue;
        // It faces the alley.
        spots.push({ x, y, z, c, turn: alongZ ? (sgn > 0 ? -PI / 2 : PI / 2) : (sgn > 0 ? PI : 0) }); n++; t += 7 + r() * 5;
      }
    }
  }
  return spots;
}

/* ================================================================== the yards */

/** The landing pad: a deck of steel plates on a concrete ring, its circle and arrow worn by landings, scorched in the middle, a guard of lights round it. */
export function buildPad(ctx, field) {
  const R = field.PAD_R, top = field.PAD_TOP + 0.06;
  return structure(ctx, 'landing-pad', (F, g) => {
    F.lod = 0; const oct = (r, y) => Array.from({ length: 8 }, (_, i) => { const a = i / 8 * TAU + PI / 8; return [Math.sin(a) * r, y, Math.cos(a) * r]; });
    F.loft('concrete', [oct(R + 0.45, -0.14), oct(R + 0.3, top - 0.05), oct(R, top - 0.012)], { close: true, capB: true }); shell(F, 'rail', [[R * 0.92, top - 0.01], [R * 0.92, top + 0.002], [R * 0.86, top + 0.002]], 0, 0, 0, 96);
    // Chequer plate laid in 1.5 m squares, bolted; the seams a finger wide.
    const s = 1.5; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const x = i * s, z = j * s; if (Math.hypot(Math.abs(x) + s / 2, Math.abs(z) + s / 2) > R * 0.85) continue; F.box('chequer', s - 0.014, 0.03, s - 0.014, x, top - 0.014, z, 0, 0, 0, 0); if (Math.hypot(x, z) < R * 0.6) for (const a of [-1, 1]) for (const b of [-1, 1]) F.cyl('steel', 0.026, 0.03, 0.012, 8, x + a * (s / 2 - 0.1), top + 0.005, z + b * (s / 2 - 0.1), 0, 0, 0, 0); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; if (i % 2) F.at(Math.sin(a) * R * 0.56, top + 0.0035, Math.cos(a) * R * 0.56, a, () => F.box('padLine', R * 0.13, 0.004, 0.14, 0, 0, 0, 0, 0, 0, 0)); }
    F.prism('padLine', [[0, 1.5], [0.85, -0.1], [0.32, -0.1], [0.32, -1.4], [-0.32, -1.4], [-0.32, -0.1], [-0.85, -0.1]], 0.004, q => q.rotateX(-PI / 2).translate(0, top + 0.0016, 0));
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4, x = Math.cos(a) * (R - 0.35), z = Math.sin(a) * (R - 0.35); shell(F, 'darkSteel', [[0.15, 0], [0.15, 0.05], [0.1, 0.08], [0.075, 0.08]], x, top - 0.02, z, 20); shell(F, 'lantern', [[0.075, 0.05], [0.07, 0.11], [0.04, 0.14], [0, 0.145]], x, top - 0.02, z, 16); for (let k = 0; k < 3; k++) { const [p, q] = out(k / 3 * TAU, 0.09); F.tube('darkSteel', [x + p, top + 0.05, z + q], [x + p * 0.2, top + 0.155, z + q * 0.2], 0.007, 4); } const m = new THREE.Object3D(); m.position.set(x, top + 0.4, z); m.userData.lamp = { color: LAMP, intensity: 3, distance: 9, decay: 1.6 }; g.add(m); ctx.lamps.push(m); }
  }, { phys: 'ground', seed: 3, shadow: false });
}

/** A yard lamp: a tapered steel column on a bolted base, a swan neck, an enamelled shade with its caged glass; a door at its foot for the cable. */
export function buildPost(ctx, index = 0) {
  const H = 4.1, turn = (index * 2.399) % TAU;
  const g = structure(ctx, 'lamp-post', (F, node) => {
    F.lod = 0; F.box('concrete', 0.46, 0.2, 0.46, 0, 0.08, 0, 0, 0, 0, 0.03); F.box('steel', 0.3, 0.025, 0.3, 0, 0.19, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) { F.cyl('steel', 0.022, 0.022, 0.05, 6, a * 0.11, 0.22, b * 0.11, 0, 0, 0, 0); }
    shell(F, 'galv', [[0.095, 0.2], [0.095, 1.05], [0.075, 1.1], [0.05, H - 0.5]], 0, 0, 0, 18); F.box('galv', 0.1, 0.34, 0.03, 0, 0.62, 0.087); F.box('darkSteel', 0.02, 0.02, 0.01, 0, 0.72, 0.105); band(F, 'steel', 0, 1.06, 0, 0.078, 0.04, 0.02, 18);
    pipe(F, 'galv', [[0, H - 0.5, 0], [0, H + 0.12, 0], [0.62, H + 0.12, 0], [0.62, H - 0.18, 0]], 0.028, { seg: 10, bend: 0.28 }); F.tube('steel', [0.02, H - 0.55, 0], [0.3, H + 0.1, 0], 0.01, 5);
    shell(F, 'darkSteel', [[0.27, 0], [0.255, 0.03], [0.11, 0.13], [0.05, 0.2]], 0.62, H - 0.4, 0, 24); shell(F, 'paint', [[0.1, 0.115], [0.25, 0.022], [0.268, 0]], 0.62, H - 0.4, 0, 24); F.cyl('lantern', 0.055, 0.065, 0.14, 14, 0.62, H - 0.4, 0); for (let k = 0; k < 4; k++) { const [a, b] = out(k * PI / 2, 0.1); F.tube('darkSteel', [0.62 + a, H - 0.34, b], [0.62 + a * 0.55, H - 0.5, b * 0.55], 0.006, 4); }
    const m = new THREE.Object3D(); m.position.set(0.62, H - 0.45, 0); m.userData.lamp = { color: LAMP, intensity: 6, distance: 14, decay: 1.4 }; m.userData.lampMount = { kind: 'post', anchor: [0.62, H - 0.2, 0] }; node.add(m); ctx.lamps.push(m);
  }, { seed: 5 + index });
  g.rotation.y = turn; g.userData.colliders = [{ x: 0, z: 0, r: 0.3 }];
  return g;
}

/** What waits in the landing yard: a cart to load, crates of parts, barriers; outside the pad's circle and off the way in. */
const YARD = [['trolley', -93.7, -84.4, PI / 2], ['chest', -91.0, -94.0, 0.2], ['chest', -90.0, -94.1, -0.1], ['barrier', -67.9, -93.5, 0.15], ['barrier', -65.6, -93.7, -0.1], ['barrierb', -63.4, -93.9, 0.05], ['gen', -93.9, -88.2, PI / 2], ['drum', -94.1, -63.6, 0.5], ['drum', -94.1, -62.9, 2.2], ['drumb', -93.4, -63.2, 1.1], ['cart', -94.0, -76.4, PI / 2], ['truck', -94.1, -79.0, 1.7], ['cabinet', -88.6, -54.8, PI], ['cabinet', -88.0, -54.8, PI], ['compressor', -61.6, -92.2, 0], ['barrierb', 41.4, 80.6, PI / 2], ['drum', 84.9, 54.0, 0.4], ['drum', 84.2, 53.7, 1.9], ['drumb', 84.9, 54.8, 2.8], ['gen', 76.4, 53.2, 0.1], ['cart', 41.2, 66.2, PI / 2], ['chest', 78.0, 53.1, 0.2]];

/** @returns {{ groups: THREE.Group[], solids: object[] }} */
export function buildProps(w) {
  const ctx = w.ctx, groups = [], solids = [], height = (x, z) => w.getTerrainHeight(x, z);
  const cells = new Map(); for (const s of plotThings(w)) { const k = `${Math.floor(s.x / 40)},${Math.floor(s.z / 40)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(s); }
  w.plotCount = [...cells.values()].reduce((a, c) => a + c.length, 0);
  for (const [k, list] of cells) groups.push(structure(ctx, `plot@${k}`, F => { F.lod = 1; for (const s of list) F.at(s.x, s.y, s.z, s.turn, () => s.c.build(F)); }, { seed: 71 }));
  groups.push(structure(ctx, 'yard-things', F => { for (const [n, x, z, a] of YARD) { piece(F, n, x, height(x, z), z, a); const [sx, , sz] = pieceSize(n), c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), hx = (sx * c + sz * s) / 2 + 0.05, hz = (sx * s + sz * c) / 2 + 0.05; solids.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz }); } }, { seed: 72 }));
  for (const site of w.data.sites) {
    const id = site.id, plan = HOST_PLAN[id], y = height(site.pos[0], site.pos[2]), f = Math.atan2(plan.face[0], plan.face[1]), c = Math.cos(f), n = Math.sin(f), at = (x, z) => [plan.pos[0] + x * c + z * n, plan.pos[1] - x * n + z * c];
    const wall = (a, b, p, q) => { const u = at(a, p), v = at(b, q); solids.push({ minX: Math.min(u[0], v[0]), maxX: Math.max(u[0], v[0]), minZ: Math.min(u[1], v[1]), maxZ: Math.max(u[1], v[1]) }); };
    groups.push(structure(ctx, `props-${id}`, F => { for (const [name, x, z, a, o = {}] of ROOM_THINGS[id]) { const [wx, wz] = at(x, z); piece(F, name, wx, y + (o.y || 0), wz, a + f, o); if (o.y > 0.1) continue; const [sx, , sz] = pieceSize(name), hc = Math.abs(Math.cos(a)), hs = Math.abs(Math.sin(a)), hx = (sx * hc + sz * hs) / 2 + 0.04, hz = (sx * hs + sz * hc) / 2 + 0.04; wall(x - hx, x + hx, z - hz, z + hz); } }, { shadow: false, own: true }));
    groups.push(structure(ctx, `props-${id}-walls`, F => { F.lod = 0; for (const [a, b, p, q] of fitRoom(F, id, y)) wall(a, b, p, q); }, { seed: 31, shadow: false, own: true }));
  }
  return { groups, solids };
}
