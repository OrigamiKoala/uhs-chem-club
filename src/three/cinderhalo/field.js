/**
 * cinderhalo/field.js — The landing: the lamp posts of the whole walk, and what stands round the pad.
 *
 *   west   a self-propelled transporter with a cask in its saddles, barriers, dunnage, a light tower
 *   east   two site cabins with a stair, a decontamination tent, a bench of instruments under an awning, generators, a radio mast on guys
 *   round  chain-link along the rim
 */

import * as THREE from 'three';
import { Plant, Q, PI, rect, structure } from './build.js';
import { PARTS } from './site-plan.js';
import * as K from './machines.js';

/** A works lamp on a mast at (0, 0): a galvanized pole in a cast base, a bracket, a caged lantern under its hood. */
export function buildLampPost(ctx, index = 0) {
  const g = new THREE.Group(), F = new Plant(ctx, 20 + index), H = 3.6; F.sink = new Plant(ctx, 40 + index);
  F.foot('concreteDark', 0.5, 0.7, 0.5, 0, -0.2, 0); F.cyl('castIron', 0.13, 0.17, 0.34, 12, 0, 0.32, 0); F.cyl('castIron', 0.1, 0.13, 0.1, 12, 0, 0.54, 0); F.cyl('galv', 0.045, 0.062, H - 0.5, 12, 0, 0.5 + (H - 0.5) / 2, 0); F.box('galv', 0.1, 0.34, 0.03, 0, 1.0, 0.062);
  F.ball('galv', 0.06, 0, H, 0); F.path('galv', [[0, H - 0.1, 0], [0.22, H + 0.06, 0], [0.5, H + 0.06, 0], [0.56, H, 0]], 0.022, 8); F.tube('galv', [0.02, H - 0.55, 0], [0.34, H + 0.04, 0], 0.013, 6);
  F.lathe('darkSteel', [[0.0, 0.03], [0.15, 0.01], [0.225, -0.035], [0.24, -0.03], [0.17, 0.03], [0.07, 0.08], [0.05, 0.13], [0.0, 0.13]], 0.56, H - 0.1, 0, 18); F.lamp(g, 0.56, H - 0.27, 0, { intensity: 5, distance: 13, w: 0.13, h: 0.22 });
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, c = Math.cos(a) * 0.1, s = Math.sin(a) * 0.1; F.tube('darkSteel', [0.56 + c, H - 0.1, s], [0.56 + c * 0.8, H - 0.42, s * 0.8], 0.006, 4); } for (const [y, r] of [[-0.2, 0.1], [-0.32, 0.09]]) F.ring('darkSteel', r, 0.006, 0.56, H + y, 0, Math.PI / 2, 0, 14, 4); F.cyl('darkSteel', 0.085, 0.085, 0.012, 12, 0.56, H - 0.42, 0);
  F.finish(g, 'lamp-post'); F.sink.finish(g, 'lamp-post-base', { phys: 'ground' });
  g.rotation.y = (index * 2.399) % (Math.PI * 2); g.userData.colliders = [{ x: 0, z: 0, r: 0.3 }];
  return g;
}

/* ------------------------------------------------ the landing */

/** West of the pad: the heavy-haul transporter that brought the last cask out, and the barriers that mark its bay. */
function haulage(w) {
  const { ctx } = w, y = PARTS.L.floor;
  const rig = structure(ctx, 'heavy-haul', F => { F.at(-18.2, y, 73.4, 0.14, () => { K.transporter(F, 7, 3.0); F.at(0, 0, 0.6, 0, () => K.flask(F, 2.62, 5.2, 1.0, 1.18, 'stainless')); }); }, { seed: 1301, colliders: [] });
  const bay = structure(ctx, 'haul-bay', F => { for (const [x, z, t] of [[-15.2, 63.6, 0.1], [-17.0, 63.7, 0.0], [-18.8, 63.9, 0.08], [-13.2, 66.0, 1.5]]) F.put(F.r() < 0.5 ? 'barrier' : 'barrierb', x, y, z, t); for (const [n, x, z, t] of [['tyre', -14.4, 68.4, 0], ['chest', -14.6, 71.6, 1.4], ['can', -14.2, 70.6, 0.3], ['gas', -14.4, 77.2, 0]]) F.put(n, x, y, z, t, n === 'tyre' ? { tilt: [PI / 2, 0] } : {}); F.put('tyre', -14.3, y + 0.17, 68.45, 1, { tilt: [PI / 2, 0] }); for (let i = 0; i < 3; i++) F.box('timberDark', 0.26, 0.22, 1.5, -14.6 + i * 0.32, y + 0.11, 74.4, 0, 0.1 * i, 0, 0.02); F.box('timberDark', 0.26, 0.22, 1.5, -14.3, y + 0.33, 74.4, 0, 0.3, 0, 0.02); }, { seed: 1303 });
  const light = structure(ctx, 'light-tower', (F, g) => { F.at(-13.6, y, 80.9, 1.9, () => K.lightTower(F, g)); }, { seed: 1305 });
  return [rig, bay, light];
}
/** East of the pad: two cabins, one on the other, with a stair; the decontamination tent; benches of instruments; generators; the radio mast. */
function camp(w) {
  const { ctx } = w, y = PARTS.L.floor;
  const cabins = structure(ctx, 'site-cabins', (F, g) => {
    F.at(18.4, y, 58.6, -PI / 2, () => { for (const x of [-2.6, 0, 2.6]) F.box('timberDark', 0.3, 0.16, 2.5, x, 0.06, 0, 0, 0, 0, 0.01); F.at(0, 0.14, 0, 0, () => K.cabin(F, g, { key: 'sheetWhite', door: 1 })); F.at(0, 2.84, 0, 0, () => K.cabin(F, g, { key: 'sheetWhite', door: -1 })); F.grating('steel', [-3.0, 2.86, 1.8], [3.0, 2.86, 1.8], 1.1); F.railing('rail', [[-1.4, 2.86, 2.32], [3.0, 2.86, 2.32], [3.0, 2.86, 1.3]], { step: 1.3 }); F.stair([-7.0 + 0.4, 0, 1.8], [-3.0, 2.86, 1.8], 0.95, { rails: 'lr' }); for (const x of [-2.9, 0, 2.9]) { F.iBeam('girder', [x, 0, 2.25], [x, 2.76, 2.25], 0.12, 0.1); F.beam('girder', [x, 2.72, 1.25], [x, 2.72, 2.3], 0.1, 0.1); } for (const x of [-1.8, 1.6]) F.put('aircon', x, 5.5, -0.4, 0, { scale: 0.7 }); F.tube('galv', [2.6, 5.4, -0.9], [2.6, 8.4, -0.9], 0.025, 6); for (const q of [0.4, 0.9, 1.4]) F.tube('galv', [2.6 - 0.5 + q * 0.1, 8.3 - q, -0.9], [2.6 + 0.5 - q * 0.1, 8.3 - q, -0.9], 0.01, 5); });
  }, { seed: 1311, colliders: [rect(15.9, 19.9, 55.3, 65.4)] });
  const wash = structure(ctx, 'wash-tent', (F, g) => {
    F.at(18.2, y, 70.6, -PI / 2, () => { K.tent(F, { L: 7, W: 4.2, H: 3.0 }); F.span('tread', -1.6, 1.6, 0.01, 0.06, -3.2, 3.6, 0.01); for (const s of [-1, 1]) for (const z of [-1.6, 0.6]) { F.tube('stainless', [s * 1.1, 0.06, z], [s * 1.1, 2.1, z], 0.022, 7); F.tube('stainless', [s * 1.1, 2.1, z], [0, 2.3, z], 0.02, 7); for (const h of [0.7, 1.3, 1.9]) F.tube('brass', [s * 1.1, h, z], [s * 1.0, h, z], 0.022, 7); } F.lamp(g, 0, 2.55, 0.4, { intensity: 7, distance: 10 }); });
    F.at(14.6, y, 74.2, 0.3, () => { for (const [x, k] of [[0, 'drumBlue'], [0.9, 'drumYellow'], [1.8, 'drumBlue']]) { Q.shell(F, k, [[0.02, 0.01], [0.28, 0.01], [0.3, 0.05], [0.3, 0.84], [0.27, 0.88], [0.26, 0.8], [0.02, 0.8]], x, 0, 0, 20, { flat: true }); } });
  }, { seed: 1313, colliders: [rect(14.4, 21.9, 68.2, 73.0)] });
  const lab = structure(ctx, 'field-bench', F => { F.at(11.6, y, 54.4, 0.5, () => { F.put('desk', 0, 0, 0, 0); F.put('desk', 2.1, 0, 0.1, 0.06); for (const [n, x, z, t] of [['monitor', -0.6, -0.15, 0.2], ['scope', 0.1, -0.1, -0.1], ['meter', 0.62, 0.1, 0.3], ['clip', -0.1, 0.28, 0.7], ['meter', 1.7, 0, 0], ['medic', 2.5, 0.1, 0.2]]) F.put(n, x, 0.79, z, t); F.put('stool', -0.2, 0, 0.95, 0.6); F.put('geiger', 1.4, 0, 1.2, 1.7); F.put('camera', 3.5, 1.28, 0.3, 2.4); for (const a of [0, 2.1, 4.2]) F.tube('darkSteel', [3.5, 1.3, 0.3], [3.5 + Math.cos(a) * 0.45, 0.02, 0.3 + Math.sin(a) * 0.45], 0.016, 5); for (let i = 0; i < 4; i++) { const p = [[-1.6, -1.3], [3.3, -1.2], [3.3, 1.8], [-1.6, 1.8]][i]; F.tube('galv', [p[0], 0, p[1]], [p[0], 2.6, p[1]], 0.025, 7); } F.tube('galv', [-1.6, 2.6, 1.8], [3.3, 2.6, 1.8], 0.02, 6); F.tube('galv', [-1.6, 2.6, -1.3], [3.3, 2.6, -1.2], 0.02, 6); for (let i = 0; i < 6; i++) F.box('canvas', 0.84, 0.02, 3.2, -1.2 + i * 0.82, 2.62 - Math.sin((i + 0.5) / 6 * PI) * 0.06, 0.25, 0, 0, 0, 0); }); }, { seed: 1315, colliders: [] });
  const sets = structure(ctx, 'camp-power', (F, g) => { for (const [n, x, z, t] of [['gen', 13.6, 64.6, 0.2], ['gen', 13.6, 65.9, 0.1], ['can', 13.0, 65.3, 0.4], ['fuses', 13.9, 66.9, 1.4], ['crate', 13.4, 62.4, 1.5], ['crate', 13.45, 62.4, 1.62]]) F.put(n, x, y + (x === 13.45 ? 0.31 : 0), z, t); F.path('cable', [[14.0, y + 0.3, 64.6], [14.5, y + 0.03, 64.4], [15.2, y + 0.03, 63.2], [16.6, y + 0.2, 62.6]], 0.025, 6); F.at(9.8, y, 90.2, -2.6, () => K.lightTower(F, g)); }, { seed: 1317 });
  const mast = structure(ctx, 'radio-mast', F => { const X = 28.5, Z = 79, H = 27, yy = w.getTerrainHeight(X, Z); F.foot('concreteDark', 1.6, 1.0, 1.6, X, yy - 0.1, Z); F.lattice('paintRed', [X, yy + 0.4, Z], [X, yy + H * 0.34, Z], 0.62, 0.62, 9, { chord: 0.05, brace: 0.026 }); F.lattice('paintWhite', [X, yy + H * 0.34, Z], [X, yy + H * 0.67, Z], 0.62, 0.62, 9, { chord: 0.05, brace: 0.026 }); F.lattice('paintRed', [X, yy + H * 0.67, Z], [X, yy + H, Z], 0.62, 0.5, 9, { chord: 0.05, brace: 0.026 }); for (const [h, a, r] of [[0.7, 0.4, 0.55], [0.8, 2.6, 0.42]]) F.at(X, yy + H * h, Z, a, () => F.turned(0, 0, 0.55, PI / 2, 0, 0, () => { Q.shell(F, 'paintWhite', [[0.02, 0], [r * 0.5, 0.05], [r, 0.2], [r, 0.34]], 0, 0, 0, 26); F.cyl('paintWhite', r, r, 0.02, 26, 0, 0.35, 0); })); for (const h of [0.88, 0.94, 0.99]) for (const a of [0, PI / 2]) F.tube('galv', [X - Math.cos(a) * 1.1, yy + H * h, Z - Math.sin(a) * 1.1], [X + Math.cos(a) * 1.1, yy + H * h, Z + Math.sin(a) * 1.1], 0.016, 5); F.tube('galv', [X, yy + H, Z], [X, yy + H + 3, Z], 0.03, 6); for (let k = 0; k < 3; k++) { const a = 0.31 + (k - 1) * 2, ax = X + Math.cos(a) * 8, az = Z + Math.sin(a) * 8, ay = w.getTerrainHeight(ax, az); for (const h of [0.45, 0.9]) F.tube('darkSteel', [X, yy + H * h, Z], [ax, ay + 0.1, az], 0.012, 4); F.sunk('cyl', 'concreteDark', 0.4, 0.5, 0.6, 12, ax, ay, az); } }, { phys: 'ambient', seed: 1319 });
  return [cabins, wash, lab, sets, mast];
}
/** Chain-link round the rim of the landing, open where the way leaves it and at the spur. */
function perimeter(w) {
  const pts = []; for (let i = 0; i <= 46; i++) { const a = (-46 + i * 236 / 46) * PI / 180, r = 31.5 + Math.sin(i * 1.3) * 0.5; pts.push([Math.cos(a) * r, 70 + Math.sin(a) * r]); }
  return structure(w.ctx, 'perimeter-fence', F => { F.fence(pts, (x, z) => w.getTerrainHeight(x, z), { h: 2.4, step: 4.4, out: -1 }); }, { phys: 'ground', seed: 1331 });
}
export const LANDING = [haulage, camp, perimeter];
