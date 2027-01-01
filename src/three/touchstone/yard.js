/**
 * touchstone/yard.js — Everything out of doors at the old laboratory: the ground to the horizon, the gravel, the landing field, the yard's wall, the lamps, the
 * boiler house and its stack, the stores, and what grows.
 */

import * as THREE from 'three';
import { attribute, cameraPosition, cameraViewMatrix, clamp, dFdx, dFdy, dot, length, log2, max, normalize, positionWorld, uv, vec3, vec4 } from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { quadGround } from '../lib/quad-ground.js';
import { kit } from '../lib/lite.js';
import { tableware } from '../lib/lab-table.js';
import { rng } from '../mirrowen/kit.js';
import { picture } from './pictures.js';
import { TOUCHSTONE_SUN, TSSKY } from './atmosphere.js';
import { SHADE_LAYER } from '../bake/static-set.js';
import SHADE from '../world-data/tree-shade.json' with { type: 'json' };
import { Mason, PI, WARM, structure } from './build.js';
import { land, height, outside, noise, FACE, BACK, PORCH, YARD, PATHS, PAD, PAD_R, PAD_RISE, DRIVE, BOILER, STACK, STORE, TANK } from './site-plan.js';

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const HOUSE_RECT = [-FACE, FACE, BACK, 0];

/* ------------------------------------------------------------------ ground */
/** The ground to the horizon, cut away under the house. Its colour carries where it is trodden, shaded or dry. */
export function buildGround(ctx) {
  const lite = kit.lite, Y = [YARD.x0 - 4, YARD.x1 + 4, YARD.z0 - 4, YARD.z1 + 4];
  const { pts, index } = quadGround({ cz: -10, R: 1024, least: lite ? 2 : 1, want: (x, z, s) => { const d = outside(Y, x + s / 2, z + s / 2) - s * 0.7; return d <= 0 ? 1 : Math.max(2, Math.min(32, d / (lite ? 9 : 14))); } });
  const n = pts.length, P = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const [x, z] = pts[i], h = outside(HOUSE_RECT, x, z), y = h < 0.01 ? -0.5 : land(x, z), d = outside(Y, x, z), worn = Math.min(...PATHS.map(p => outside(p, x, z)), Math.abs(Math.hypot(x - PAD[0], z - PAD[1]) - PAD_R));
    P.set([x, y, z], i * 3); U.set([x / 2, z / 2], i * 2);
    // Mown in the yard, rank and heathery outside it; trodden at the paths' edges; shaded at the foot of the walls.
    const shut = 1 - 0.4 * (1 - smooth(0, 2.2, h)), heath = smooth(4, 60, d) * smooth(0.42, 0.66, noise(x * 0.021 + 4, z * 0.021)), dry = 0.5 * (1 - smooth(0, 1.6, worn)) + 0.25 * noise(x * 0.23, z * 0.23);
    C.set([shut * (1.16 + 0.5 * dry + 0.1 * heath), shut * (1.46 - 0.1 * dry - 0.42 * heath), shut * (0.84 + 0.24 * dry + 0.2 * heath)], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('uv1', g.attributes.uv); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(index, 1)); g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
  return ctx.own(g);
}

/** Gravel between stone edgings. */
const paths = ctx => structure(ctx, 'paths', F => {
  for (const [x0, x1, z0, z1] of PATHS) F.span('gravel', x0, x1, -0.4, -0.125, z0, z1, 0);
  const edge = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 0.9)), t = Math.atan2(b[0] - a[0], b[1] - a[1]); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; F.box('dressed', 0.13, 0.3, L / n - 0.012, a[0] + (b[0] - a[0]) * k, -0.235 + (F.r() - 0.5) * 0.012, a[1] + (b[1] - a[1]) * k, 0, t, 0, 0.014); } };
  const foot = PORCH.deep + 4.2, top = PAD[1] - PAD_R + 0.3, back = BACK - 7.2, K = DRIVE.half;
  for (const s of [-1, 1]) { edge([s * (K + 0.065), foot + 0.1], [s * (K + 0.065), top]); edge([s * (K + 0.13), foot + 0.065], [s * 16.6, foot + 0.065]); edge([s * 16.665, foot + 0.1], [s * 16.665, s > 0 ? -44 : -46]); edge([s * 16.665, s > 0 ? -47.6 : -49.6], [s * 16.665, back]); edge([s * 12.935, PORCH.deep - 0.07], [s * 12.935, BACK - 3.4]); edge([s * 13, PORCH.deep - 0.065], [s * (PORCH.half + 0.1), PORCH.deep - 0.065]); }
  edge([-16.6, back - 0.065], [16.6, back - 0.065]); edge([-12.9, BACK - 3.335], [12.9, BACK - 3.335]); edge([16.73, -43.935], [24, -43.935]); edge([16.73, -47.665], [20, -47.665]); edge([-16.73, -45.935], [-25, -45.935]); edge([-16.73, -49.665], [-25, -49.665]);
}, { phys: 'ground' });

/** The landing field: setts in rings on a stone kerb, four lamps let into it. */
const pad = ctx => structure(ctx, 'landing-pad', (F, g) => {
  g.position.set(0, 0, 0); const [x, z] = PAD, y = -0.16 + PAD_RISE + 0.06;
  F.cyl('setts', PAD_R - 0.3, PAD_R - 0.3, 0.4, 72, x, y - 0.2, z, 0, 0, 0, 0); for (let i = 0; i < 48; i++) { const a = (i + 0.5) / 48 * PI * 2; F.box('dressed', 2 * PI * PAD_R / 48 - 0.015, 0.42, 0.34, x + Math.sin(a) * (PAD_R - 0.13), y - 0.19, z + Math.cos(a) * (PAD_R - 0.13), 0, a, 0, 0.02); }
  for (const r of [3, 6]) for (let i = 0, n = r * 8; i < n; i++) { const a = (i + 0.5) / n * PI * 2; F.box('dressed', 2 * PI * r / n - 0.012, 0.03, 0.22, x + Math.sin(a) * r, y - 0.011, z + Math.cos(a) * r, 0, a, 0, 0.006); }
  for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2, px = x + Math.sin(a) * (PAD_R - 0.8), pz = z + Math.cos(a) * (PAD_R - 0.8); F.cyl('castIron', 0.15, 0.17, 0.05, 20, px, y + 0.02, pz); F.lathe('lantern', [[0.1, 0], [0.09, 0.04], [0.04, 0.06], [0.001, 0.065]], px, y + 0.045, pz, 18); F.lamp(g, px, y + 0.4, pz, { intensity: 3, distance: 8, color: WARM }); }
}, { phys: 'ground' });

/** A garden seat facing +z: three cast standards, oak slats screwed to them. */
const seat = F => {
  for (const x of [-0.86, 0, 0.86]) { F.path('castIron', [[x, -0.05, 0.25], [x, 0.2, 0.2], [x, 0.4, 0.24], [x, 0.42, 0], [x, 0.4, -0.2], [x, 0.62, -0.25], [x, 0.9, -0.34]], 0.017, 10); F.path('castIron', [[x, -0.05, -0.32], [x, 0.2, -0.22], [x, 0.4, -0.2]], 0.017, 10); F.tube('castIron', [x, 0.16, 0.2], [x, 0.16, -0.23], 0.011, 8); if (x) F.path('castIron', [[x, 0.42, 0.22], [x, 0.6, 0.24], [x, 0.665, 0.16], [x, 0.66, -0.1], [x, 0.63, -0.25]], 0.014, 10); for (const z of [0.25, -0.32]) F.box('castIron', 0.07, 0.02, 0.1, x, -0.005, z); }
  for (let i = 0; i < 6; i++) F.box('oak', 1.9, 0.026, 0.062, 0, 0.452 + (i === 0 ? -0.004 : 0), 0.215 - i * 0.073, 0, 0, 0, 0.006); for (let i = 0; i < 4; i++) F.box('oak', 1.9, 0.07, 0.024, 0, 0.56 + i * 0.1, -0.208 - i * 0.031, -0.3, 0, 0, 0.006);
};

/* ------------------------------------------------------------------- built */
export function buildYard(w) {
  const { ctx } = w, out = [], hits = []; const box = (x, z, hw, hd) => hits.push({ minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd });
  out.push(paths(ctx), pad(ctx));
  // THE YARD'S WALL, coped and buttressed, a pair of gate piers where the road comes in.
  out.push(structure(ctx, 'yard-wall', F => {
    const { x0, x1, z0, z1 } = YARD, h = 1.9; const run = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 6); F.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, t, () => { F.box('ashlar', 0.5, h + 0.7, L, 0, h / 2 - 0.35, 0, 0, 0, 0, 0); for (let i = 0; i < n * 6; i++) F.box('dressed', 0.66, 0.12, L / (n * 6) - 0.01, 0, h + 0.06, -L / 2 + (i + 0.5) * L / (n * 6), 0, 0, 0, 0.03); for (let i = 0; i <= n; i++) F.box('dressed', 0.8, h + 0.72, 0.8, 0, h / 2 - 0.2, -L / 2 + i * L / n, 0, 0, 0, 0.03); }); };
    run([x0 - 0.3, z0 - 0.3], [x0 - 0.3, z1 + 0.3]); run([x1 + 0.3, z0 - 0.3], [x1 + 0.3, z1 + 0.3]); run([x0 + 0.6, z0 - 0.3], [x1 - 0.6, z0 - 0.3]); for (const s of [-1, 1]) { run([s * 3.4, z1 + 0.3], [s * (x1 - 0.6), z1 + 0.3]); F.box('dressed', 1, 3.1, 1, s * 2.4, 1.25, z1 + 0.3, 0, 0, 0, 0.03); F.box('dressed', 1.24, 0.16, 1.24, s * 2.4, 2.88, z1 + 0.3, 0, 0, 0, 0.03); F.lathe('dressed', [[0.001, 0], [0.2, 0], [0.16, 0.08], [0.3, 0.3], [0.3, 0.42], [0.18, 0.62], [0.001, 0.66]], s * 2.4, 2.96, z1 + 0.3, 26); }
    for (const s of [-1, 1]) { F.at(s * 1.9, 0, z1 + 0.3, 0, () => { for (let i = 0; i < 12; i++) F.tube('castIron', [-s * (0.08 + i * 0.158), 0.02, 0], [-s * (0.08 + i * 0.158), 1.95 + Math.sin(i / 11 * PI) * 0.1, 0], 0.014, 8); for (const y of [0.16, 0.95, 1.82]) F.box('castIron', 1.84, 0.05, 0.03, -s * 0.94, y, 0, 0, 0, 0, 0); }); }
  }, { seed: 3 }));
  // Lamps up the drive and at the house's corners: scanned posts, their lanterns lit.
  out.push(structure(ctx, 'yard-lamps', (F, g) => { for (const [x, z] of [[3.7, 14], [-3.7, 14], [3.7, 26], [-3.7, 26], [17.6, 8.4], [-17.6, 8.4], [17.6, -40], [-17.6, -42], [17.6, BACK - 8.2], [-17.6, BACK - 8.2]]) { F.cyl('dressed', 0.3, 0.34, 0.3, 20, x, -0.09, z); F.put('streetlamp', x, 0.06, z, x > 0 ? PI / 2 : -PI / 2); F.lamp(g, x - Math.sign(x) * 0.2, 3.3, z, { intensity: 8, distance: 12, color: WARM }); hits.push({ x, z, radius: 0.36 }); } }));
  // THE BOILER HOUSE: brick, a slate roof, an iron door and a coal heap; its stack beside it.
  out.push(structure(ctx, 'boiler-house', (F, g) => {
    const { x0, x1, z0, z1 } = BOILER, h = 4.1, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rise = 2.4, wide = { a: -1.3, b: 1.3, lo: -0.4, hi: 2.9 };
    F.at(cx, 0, z1, 0, () => { F.wall('brick', x0 - cx, x1 - cx, -0.4, h, -0.4, 0, [wide, { a: -3.9, b: -2.5, lo: 1.3, hi: 3.1 }, { a: 2.5, b: 3.9, lo: 1.3, hi: 3.1 }]); for (const s of [-1, 1]) F.at(s * 3.2, 1.3, -0.4, 0, () => F.sash(1.4, 1.8, 0.4, { cols: 2, rows: 3 })); F.box('dressed', 3.0, 0.3, 0.1, 0, 3.05, 0.04, 0, 0, 0, 0.02); F.box('darkSteel', 2.6, 3.3, 0.07, 0, 1.25, -0.2); for (const s of [-1, 1]) { F.box('darkSteel', 0.1, 3.0, 0.03, s * 0.62, 1.35, -0.15, 0, 0, 0, 0); for (const y of [0.4, 2.4]) { F.box('darkSteel', 1.2, 0.09, 0.03, s * 0.62, y, -0.148, 0, 0, 0, 0); F.rivets?.('darkSteel', [s * 0.1, y, -0.13], [s * 1.2, y, -0.13]); } } F.ring('castIron', 0.07, 0.012, 0.16, 1.2, -0.13, 0, 0, 16, 6); });
    F.at(cx, 0, z0, PI, () => F.wall('brick', x0 - cx, x1 - cx, -0.4, h, -0.4, 0)); for (const s of [-1, 1]) F.at(s < 0 ? x0 : x1, 0, cz, s * PI / 2, () => { F.wall('brick', z0 - cz + 0.4, z1 - cz - 0.4, -0.4, h, -0.4, 0, [-2.2, 2.2].map(c => ({ a: c - 0.8, b: c + 0.8, lo: 1.5, hi: 3.2 }))); for (const c of [-2.2, 2.2]) F.at(c, 1.5, -0.4, 0, () => F.sash(1.6, 1.7, 0.4, { cols: 3, rows: 3 })); for (const c of [-4.4, 0, 4.4]) F.box('brick', 0.6, h - 0.5, 0.14, c, h / 2 - 0.25, 0.069, 0, 0, 0, 0.01); });
    for (const z of [z0 + 0.2, z1 - 0.2]) F.prism('brick', [[x0, h], [x1, h], [cx, h + rise]], 0.36, q => q.translate(0, 0, z - 0.18)); for (const s of [-1, 1]) F.pitch('slate', [cx + s * 5.4, h - 0.16, z0 - 0.25], [cx + s * 5.4, h - 0.16, z1 + 0.25], [cx, h + rise + 0.06, z0 - 0.25], [cx, h + rise + 0.06, z1 + 0.25]); F.tube('lead', [cx, h + rise + 0.08, z0 - 0.25], [cx, h + rise + 0.08, z1 + 0.25], 0.1, 12);
    F.lathe('brick', [[STACK.r + 0.25, -0.4], [STACK.r + 0.25, 1.4], [STACK.r, 1.6], [STACK.r * 0.68, STACK.h - 1], [STACK.r * 0.86, STACK.h - 0.8], [STACK.r * 0.86, STACK.h - 0.3], [STACK.r * 0.7, STACK.h], [STACK.r * 0.45, STACK.h], [STACK.r * 0.45, STACK.h - 1]], STACK.x, 0, STACK.z, 34); for (const y of [4, 7, 10, 13]) F.ring('castIron', STACK.r - y / STACK.h * STACK.r * 0.32 + 0.012, 0.02, STACK.x, y, STACK.z, PI / 2, 0, 34, 6); F.tube('lead', [x1 - 0.05, 2.4, cz], [STACK.x - 0.8, 2.4, cz], 0.34, 20);
    // The steam main to the house, on trestles high enough to walk under.
    const ry = 3.3, path = [[x0 + 0.05, ry, -51.4], [14.6, ry, -51.4], [FACE + 0.02, ry, -51.4]]; F.path('lead', path, 0.14, 16); for (const x of [18.4, 15.9]) { for (const s of [-1, 1]) F.beam('castIron', [x, -0.3, -51.4 + s * 0.5], [x, ry - 0.16, -51.4 + s * 0.16], 0.08, 0.08); F.box('castIron', 0.1, 0.06, 0.6, x, ry - 0.17, -51.4); hits.push({ x, z: -51.4, radius: 0.55 }); } for (const x of [19.2, 17, 14.2]) F.tube('castIron', [x, ry, -51.4], [x + 0.05, ry, -51.4], 0.17, 16);
    void g;
  }, { seed: 5 }));
  out.push(structure(ctx, 'coal', F => { F.chunk('rock', 0.1, 0.1, 0.1, 27, -0.1, -47.4); for (let i = 0; i < (kit.lite ? 90 : 340); i++) { const a = F.r() * PI * 2, q = Math.sqrt(F.r()) * 1.5, h = Math.max(0, 1 - q / 1.5) * 0.95, s = 0.12 + F.r() * 0.16; F.chunk('touch', s, s * 0.8, s, 31 + Math.cos(a) * q, -0.16 + h * (0.5 + F.r() * 0.5), -47 + Math.sin(a) * q, F.r() * 3); } }, { phys: 'ground', seed: 8 })); hits.push({ x: 31, z: -47, radius: 1.5 });
  // THE STORE: an open-fronted shed of oak posts for gas and solvents, a cage round the cylinders.
  out.push(structure(ctx, 'store', (F, g) => {
    const { x0, x1, z0, z1 } = STORE, cx = (x0 + x1) / 2; F.span('dressed', x0, x1, -0.4, -0.02, z0, z1, 0.02); F.at(cx, 0, z0, 0, () => F.wall('brick', x0 - cx, x1 - cx, -0.02, 3.3, 0, 0.35)); for (const s of [-1, 1]) F.span('brick', s < 0 ? x0 : x1 - 0.35, s < 0 ? x0 + 0.35 : x1, -0.02, 2.75, z0 + 0.35, z1 - 0.2, 0);
    for (const x of [x0 + 0.18, cx, x1 - 0.18]) F.box('oak', 0.2, 2.5, 0.2, x, 1.23, z1 - 0.1); F.box('oak', x1 - x0 + 0.3, 0.22, 0.16, cx, 2.58, z1 - 0.1); F.pitch('slate', [x0 - 0.3, 2.66, z1 + 0.35], [x1 + 0.3, 2.66, z1 + 0.35], [x0 - 0.3, 3.5, z0 - 0.15], [x1 + 0.3, 3.5, z0 - 0.15]); for (let i = 0; i < 9; i++) { const x = x0 + 0.5 + i * (x1 - x0 - 1) / 8; F.beam('oak', [x, 2.6, z1 + 0.2], [x, 3.33, z0 + 0.1], 0.07, 0.12); }
    const { L, done } = tableware({ mats: { ...w.M, ...w.lab, steelBright: w.M.bright }, lab: w.lab, wood: w.M.oak, own: q => ctx.own(q), group: g, shadow: ctx.t4, detail: 0.5 });
    const P = [w.M.paintGrey, w.M.paintGreen, w.M.paintRed, w.M.paintBlue]; for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) L.at(x0 + 0.7 + i * 0.34, -0.02, z0 + 0.7 + j * 0.34, { ry: i }, () => L.gasCylinder(P[(i >> 1) % 4], { h: 1.45, r: 0.115, band: i % 2 ? null : w.lab.china })); done();
    for (let i = 0; i < 24; i++) F.tube('castIron', [x0 + 0.45 + i * 0.145, 0, z0 + 1.5], [x0 + 0.45 + i * 0.145, 1.9, z0 + 1.5], 0.009, 6); for (const y of [0.1, 1.0, 1.88]) F.box('castIron', 3.4, 0.04, 0.03, x0 + 0.45 + 1.67, y, z0 + 1.5, 0, 0, 0, 0);
    for (const [n, x, z, t] of [['drum', 0.8, 0.9, 0.3], ['drumb', 1.55, 1.0, 1.4], ['drum', 2.3, 0.85, 2.2], ['cask', 1.1, 1.85, 0.5], ['cask', 2.05, 1.9, 1.9]]) F.put(n, x1 - 0.35 - 3.1 + x, -0.02, z0 + 0.35 + z, t); F.lamp(g, cx, 2.3, z1 - 1, { intensity: 7, distance: 8, color: WARM }); F.lathe('enamel', [[0.03, 0.2], [0.05, 0.14], [0.2, 0.0]], cx, 2.36, z1 - 1, 24); F.ball('lantern', 0.045, cx, 2.37, z1 - 1, 1.2, 12);
  }, { seed: 7 }));
  // Rain water off the house: a copper tank on brick piers.
  out.push(structure(ctx, 'rain-tank', F => {
    const { x, z, r } = TANK; for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; F.box('brick', 0.6, 2.6, 0.6, x + Math.cos(a) * (r - 0.45), 0.95, z + Math.sin(a) * (r - 0.45), 0, -a, 0, 0.01); } F.cyl('oak', r, r, 0.16, 40, x, 2.33, z); F.cyl('copper', r - 0.1, r - 0.1, 2.5, 48, x, 3.66, z); for (const y of [2.5, 3.3, 4.1, 4.86]) F.ring('castIron', r - 0.085, 0.022, x, y, z, PI / 2, 0, 48, 6); F.lathe('copper', [[r, 0], [r * 0.6, 0.3], [0.2, 0.5], [0.16, 0.62], [0.001, 0.64]], x, 4.9, z, 44); F.path('castIron', [[x + r - 0.4, 2.4, z + 0.9], [x + r - 0.4, 0.9, z + 0.9], [x + r + 0.15, 0.9, z + 0.9]], 0.04, 10); F.ladder?.('castIron', [x + r + 0.1, -0.16, z], [x + r - 0.02, 5.1, z], 0.42, 0.016, [0, 0, 1]);
  }, { seed: 9 }));
  // What a working yard leaves out: crates, a hand truck, a ladder, casks by the back door, long seats on the grass, stones.
  out.push(structure(ctx, 'yard-things', F => {
    const at = (n, x, z, t = 0, o = {}) => { F.put(n, x, height(x, z) + (o.up || 0), z, t, o); if (!o.up) hits.push({ x, z, radius: o.r || 0.55 }); };
    at('crate', 18.2, -49.8, 0.2); at('crate', 18.25, -49.75, 0.35, { up: 0.345 }); at('box', 18.3, -48.6, 1.5, { r: 0.7 }); at('truck', -20, -50.8, 2.2); at('cask', 12.2, BACK - 1.3, 0.4); at('cask', 11.3, BACK - 1.2, 1.9); at('bucket', 10.5, BACK - 1.0, 0.8, { r: 0.3 }); at('can', -22.5, -50.6, 1, { r: 0.3 }); at('ladder', -12, BACK - 1.2, 0.1); at('case', -9.5, BACK - 1.3, 0, { r: 1 });
    for (const [x, z, t] of [[9, 17, 0], [-9, 17, PI], [24, -12, PI / 2], [-24, -12, PI / 2], [24, -34, PI / 2]]) { F.at(x, height(x, z), z, t, () => seat(F)); box(x, z, Math.abs(Math.cos(t)) > 0.5 ? 1.0 : 0.42, Math.abs(Math.cos(t)) > 0.5 ? 0.42 : 1.0); }
  }, { seed: 11 }));
  out.push(structure(ctx, 'stones', F => { for (let i = 0; i < 90; i++) { const a = F.r() * PI * 2, d = 62 + F.r() ** 2 * 170, x = Math.cos(a) * d, z = -10 + Math.sin(a) * d * 1.1; if (outside([YARD.x0, YARD.x1, YARD.z0, YARD.z1], x, z) < 5) continue; const k = 0.5 + F.r() * 1.1; F.put(['rocka', 'rockb', 'rockc'][i % 3], x, land(x, z) - 0.25 * k, z, F.r() * 6, { scale: k }); } }, { phys: 'ambient', seed: 13 }));
  return { nodes: out, hits };
}

/* ------------------------------------------------------------------ what grows */
const keepThin = c => { const q = uv().mul(2048), lod = max(log2(max(length(dFdx(q)), length(dFdy(q)))), 0.0); return vec4(c.rgb, c.a.mul(lod.mul(0.45).add(1.0))); };
/**
 * LEAVES LET THE SUN THROUGH. Looked at with the sun behind them they are lit, yellower than from in front, and not black. `bare` is the leaf's own colour where the
 * material is built; `k` the share that gets through.
 */
const SUN_THROUGH = new THREE.Color().copy(TSSKY.sun).multiplyScalar(5 / PI).multiply(new THREE.Color(1.05, 1.0, 0.42));
const throughLeaf = (bare, k) => { const d = normalize(positionWorld.sub(cameraPosition)), L = vec3(...TOUCHSTONE_SUN.toArray()); return bare.rgb.mul(vec3(SUN_THROUGH.r, SUN_THROUGH.g, SUN_THROUGH.b)).mul(clamp(dot(d, L).mul(0.62).add(0.38), 0.0, 1.0)).mul(k); };
/** A leaf or a blade: cut out of its photograph, without the gloss of a flat sheet. */
const leafy = o => new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, specularIntensity: 0.12, ...o });

/** Trees on cards that turn to the eye, shaded as rounded things, and tufts of grass at the walls' feet: cut from Verdigris' two sheets of photographs. */
export function buildGrowth(w) {
  const r = rng(77), P = [], C = [], T = [], K = [], I = [], shade = [];
  const spare = (x, z) => outside([YARD.x0 - 3, YARD.x1 + 3, YARD.z0 - 3, YARD.z1 + 3], x, z) > 0 && !(Math.abs(x) < 7 && z > YARD.z1);
  const tree = (x, y, z, h, cell, k) => {
    const row = cell >> 2, u = (cell & 3) / 4, tall = row ? 3.41 : 4.56, wide = row ? 4.29 : 4.65, s = h / tall, hw = wide * s / 2, b = P.length / 3, flip = r() < 0.5, tone = k * (0.8 + r() * 0.4);
    for (const [cx, cy] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { P.push(x, y - 0.03 * h, z); C.push(cx * hw, cy * hw * 2, cx, cy); T.push(u + 0.002 + ((flip ? -cx : cx) * 0.5 + 0.5) * 0.246, (row ? 0 : 0.5) + 0.002 + cy * 0.496); K.push(tone, tone * 0.98, tone * 0.86); }
    I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
    // Its shadow: the same outline on a sheet square to the sun, which only the sun sees.
    if (Math.abs(x) < 100 && Math.abs(z) < 100) for (const [x0, y0, x1, y1] of SHADE[cell][spare(x, z) ? 'plain' : 'fine']) { const f = (flip ? -hw : hw) / 100, g = hw * 2 / 100; shade.push([x, y - 0.03 * h, z, x0 * f, y0 * g, x1 * f, y1 * g]); }
  };
  const live = () => (r() < 0.6 ? 4 : 0) + Math.floor(r() * 3);
  const standing = [[-30, 22, 8.5], [-25, 34, 7.2], [29, 20, 8], [26, 36, 9], [-32, -6, 7.6], [31, -8, 8.2], [-31, -30, 9], [32, -26, 7.4], [-30, 48, 7.8], [31, 50, 8.4], [-10, -76, 7], [8, -77, 7.8]];
  for (const [x, z, h] of standing) tree(x, land(x, z), z, h, live(), 0.95);
  for (let i = 0; i < (kit.lite ? 1400 : 3600); i++) { const a = r() * 6.283, d = 55 + r() ** 1.5 * 560, x = Math.cos(a) * d, z = -10 + Math.sin(a) * d * 1.1, near = d < 110; if (!spare(x, z) || r() > smooth(near ? 0.3 : 0.5, near ? 0.6 : 0.72, noise(x * 0.014 + 7, z * 0.014 - 3)) + (near ? 0.1 : 0.01)) continue; tree(x, land(x, z), z, 6 + r() * 7, live(), near ? 0.85 : 0.66); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('corner', new THREE.Float32BufferAttribute(C, 4)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I);
  const m = leafy({ map: picture('verdigris:trees_c'), alphaTest: 0.35, roughness: 0.95, vertexColors: true }), right = foot => { const d = cameraPosition.sub(foot); return normalize(vec3(d.z, 0, d.x.negate())); };
  let bare = null; m.userData.noBake = true;   // (Not shaded by its own sheet, which would part it down the middle.)
  addPatch(m, { key: 'ts-tree', share: 'trees', color: c => (bare = keepThin(c)), emissive: e => e.add(throughLeaf(bare, 0.34)), position: p => { const c = attribute('corner', 'vec4'); return p.add(right(p).mul(c.x)).add(vec3(0, c.y, 0)); }, normal: () => { const c = attribute('corner', 'vec4'), out = normalize(cameraPosition.sub(positionWorld).mul(vec3(1, 0, 1))), q = vec3(out.z, 0, out.x.negate()); return normalize(cameraViewMatrix.mul(vec4(normalize(q.mul(c.z.mul(0.8)).add(vec3(0, 0.5, 0).add(vec3(0, 1, 0).mul(c.w.mul(0.7)))).add(out.mul(0.6))), 0)).xyz); } });
  const trees = new THREE.Mesh(w.own(g), w.own(m)); trees.name = 'trees'; trees.frustumCulled = false;
  const sun = TOUCHSTONE_SUN, rx = sun.z / Math.hypot(sun.x, sun.z), rz = -sun.x / Math.hypot(sun.x, sun.z), sp = [], si = [];
  for (const [x, y, z, u0, v0, u1, v1] of shade) { const b = sp.length / 3; for (const [u, v] of [[u0, v0], [u1, v0], [u0, v1], [u1, v1]]) sp.push(x + rx * u, y + v, z + rz * u); si.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setIndex(si); sg.computeVertexNormals();
  const shades = new THREE.Mesh(w.own(sg), w.own(new THREE.MeshBasicMaterial({ color: 0x4a5032, side: THREE.DoubleSide }))); shades.name = 'tree-shade'; shades.castShadow = ctxShadow(w); shades.layers.set(SHADE_LAYER); Object.assign(shades.userData, { noMerge: true, baked: true, noWeather: true, unseen: true });
  // Tufts: two crossed blades' breadths each, thickest along the walls and round the trees.
  const spots = []; const n = kit.lite ? 700 : 3400; for (let i = 0; i < n * 30 && spots.length < n; i++) { const x = YARD.x0 + r() * (YARD.x1 - YARD.x0), z = YARD.z0 + r() * (YARD.z1 - YARD.z0), h = outside(HOUSE_RECT, x, z), off = Math.min(outside([-PORCH.half - 0.4, PORCH.half + 0.4, 0, PORCH.deep + 0.4], x, z), ...PATHS.map(p => outside(p, x, z)), Math.hypot(x - PAD[0], z - PAD[1]) - PAD_R, outside([BOILER.x0, BOILER.x1, BOILER.z0, BOILER.z1], x, z), outside([STORE.x0, STORE.x1, STORE.z0, STORE.z1], x, z), h); if (off < 0.16) continue; const edge = Math.min(off, x - YARD.x0, YARD.x1 - x, z - YARD.z0, YARD.z1 - z, ...standing.map(t => Math.max(0, Math.hypot(x - t[0], z - t[1]) - 0.7))); if (r() < 0.02 + Math.exp(-edge * 2.2)) spots.push([x, z, edge < 0.8 ? 0.95 : 0.55]); }
  const gg = new THREE.BufferGeometry(), p = [], t = [], nn = []; for (let k = 0; k < 2; k++) { const a = k * PI / 2, c = Math.cos(a), s = Math.sin(a), q = [[-1, 0], [1, 0], [1, 1], [-1, -0], [1, 1], [-1, 1]]; for (const [u, v] of q) { p.push(u * 0.17 * c, Math.max(0, v) * 0.2, u * 0.17 * s); t.push((u * 0.5 + 0.5) * 0.242 + 0.004, 0.003 + Math.max(0, v) * 0.244); nn.push(0, 1, 0); } }
  gg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2));
  const gm = leafy({ map: picture('verdigris:plants_c'), alphaTest: 0.42, roughness: 0.8, color: 0xd4d6a4 }); let blade = null; addPatch(gm, { key: 'ts-tuft', share: 'plants', color: c => (blade = keepThin(c)), emissive: e => e.add(throughLeaf(blade, 0.22)), normal: () => cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz });
  const grass = new THREE.InstancedMesh(w.own(gg), w.own(gm), spots.length), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0); spots.forEach(([x, z, k], i) => { const s = k * (0.6 + r() * 0.9); M4.compose(new THREE.Vector3(x, land(x, z) - 0.01, z), q.setFromAxisAngle(Y, r() * 6.3), new THREE.Vector3(s * 1.2, s, s * 1.2)); grass.setMatrixAt(i, M4); grass.setColorAt(i, new THREE.Color().setScalar(0.7 + r() * 0.5)); }); grass.name = 'tufts'; grass.receiveShadow = ctxShadow(w); grass.computeBoundingSphere();
  for (const o of [trees, grass]) { o.userData.phys = 'ambient'; o.userData.noWeather = true; o.userData.noMerge = true; }
  return [trees, grass, shades];
}
const ctxShadow = w => Boolean(w.ctx.t4);
export { Mason };
