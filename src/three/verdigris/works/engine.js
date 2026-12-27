/**
 * verdigris/works/engine.js — The beam engine: what once kept the fort dry, still nodding over.
 *
 * A house engine of the old sort, its near wall fallen so the whole of it shows: a boiler set in brick, a cylinder in its jacket, a cast beam on a
 * fluted entablature, the crank and a flywheel in its pit; beside it the stack. Everything that moves is worked out from the crank's angle:
 * the beam's rock, both ends' rods, the governor's arms, the valve gear. It stands between the curtain and the keep (`PLOTS.engine`), west of the pumps.
 */

import * as THREE from 'three';
import { VdWorks, TAU, WATER, polar, mix, dist3 } from './kit.js';

/* THE ENGINE'S LAYOUT, metres, in its own frame: x along the beam, the cylinder at -x, the crank at +x; y = 0 is the engine floor. */
const FLOOR = 1.4, O = [11.2, FLOOR, -55.4];
const PIVOT_Y = 6.1, ARM = 3.5, CRANK_R = 1.15, CRANK_Y = 1.5, ROD = 4.55;

export function buildEngine(w) {
  const A = new VdWorks(w, 'works-engine');
  house(A);
  A.at(O[0], O[1], O[2], 0, () => fixed(A));
  stack(A);
  const groups = [A.done()], turn = moving(w, groups);
  return { groups, update: t => turn(t * 0.95) };
}

function house(A) {
  const [x0, x1, z0, z1] = [3, 19.4, -61.4, -50.2], t = 0.75, y1 = 9.6;
  // The raft: brick piers out of the water, a flagged floor with a stone edge.
  A.span('copingG', x0 - 0.5, x1 + 0.5, -2.6, 0.2, z0 - 0.5, z1 + 0.5);
  A.span('brickG', x0 - 0.2, x1 + 0.2, 0.2, FLOOR - 0.25, z0 - 0.2, z1 + 0.2);
  A.courseLine([x1 + 0.35, z1 + 0.35], [x0 - 0.35, z1 + 0.35], FLOOR - 0.27, 0.27, 0.8); A.courseLine([x1 + 0.35, z0], [x1 + 0.35, z1], FLOOR - 0.27, 0.27, 0.8); A.courseLine([x0 - 0.35, z1], [x0 - 0.35, z0], FLOOR - 0.27, 0.27, 0.8);
  A.span('flags', x0, x1, FLOOR - 0.24, FLOOR, z0, z1);
  // Back wall and the two ends: brick, with round-headed windows, stone at the corners; the front fallen but for its stumps.
  const winTop = (w2, y, n = 10) => { const p = [[w2, y]]; for (let i = 0; i <= n; i++) p.push([Math.cos(i / n * Math.PI) * w2, y + Math.sin(i / n * Math.PI) * w2]); return p; };
  const wall = (cx, cz, yaw, L, wins, ragged) => A.at(cx, FLOOR, cz, yaw, () => {
    const top = []; const H = y1 - FLOOR;
    if (ragged) { const n = 16; for (let i = 0; i <= n; i++) { const u = i / n, h = Math.max(0.5, H * (1 - Math.pow(u, 1.3) * 1.02) + (A.rnd() - 0.5) * 0.35); top.push([L / 2 - u * L * 1 , h]); if (i < n) top.push([L / 2 - (i + 1) / n * L, h]); } }
    else top.push([L / 2, H], [-L / 2, H]);
    const holes = wins.filter(p => !ragged || p > -L * 0.02).map(p => [[p + 0.75, 1.3], ...winTop(0.75, 5.0).slice(1).map(([a, b]) => [p + a, b]), [p - 0.75, 1.3]].reverse());
    A.slab('brickG', [[-L / 2, 0], ...(ragged ? top.slice().reverse() : [[-L / 2, H], [L / 2, H]]), [L / 2, 0]].reverse(), t, [0, 0, 0], { holes });
    for (const p of wins) {
      if (ragged && p <= -L * 0.02) continue;
      A.within([p, 0, 0], () => {
        A.arch(1.5, 5.0, 0.28, t + 0.1, { pointed: false, n: 14, key: 'copingG' });
        A.box('copingG', [1.9, 0.18, t + 0.3], [0, 1.22, 0], { c: 0.03, solid: false });
        for (const s of [-1, 1]) for (let k = 0; k < 7; k++) A.box('copingG', [k % 2 ? 0.32 : 0.2, 0.5, t + 0.08], [s * (0.75 + (k % 2 ? 0.16 : 0.1)), 1.58 + k * 0.52, 0], { c: 0.02, solid: false });
        // Its cast frame, half its glass.
        for (const x of [-0.375, 0, 0.375]) A.bar('gearRust', [x, 1.3, 0], [x, 5.0 + Math.sqrt(0.5625 - x * x), 0], 0.02, 4);
        for (let k = 1; k < 8; k++) A.bar('gearRust', [-0.75, 1.3 + k * 0.52, 0], [0.75, 1.3 + k * 0.52, 0], 0.016, 4);
        for (let k = 0; k < 12; k++) if (A.rnd() < 0.5) A.box('pane', [0.35, 0.49, 0.008], [-0.56 + (k % 4) * 0.375, 1.56 + Math.floor(A.rnd() * 7) * 0.52, 0], { solid: false });
      });
    }
    if (!ragged) { for (let k = 0; k < 3; k++) A.box('brickG', [L + 0.1 + k * 0.06, 0.16, t + 0.12 + k * 0.12], [0, H - 0.5 + k * 0.16, 0], { solid: false }); }
  });
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  wall(cx, z0 + t / 2, Math.PI, x1 - x0, [-5.6, -1.9, 1.9, 5.6], false);
  wall(x0 + t / 2, cz, -Math.PI / 2, z1 - z0 - 0.02, [-3.1, 0, 3.1], true);
  wall(x1 - t / 2, cz, Math.PI / 2, z1 - z0 - 0.02, [3.1], true);
  A.rubble(8.5, WATER, z1 + 1.4, 1.6, 16, { s: 0.5, seed: 4, key: 'brickG' }); A.rubble(4.2, FLOOR, z1 - 0.9, 0.9, 12, { s: 0.34, seed: 7, key: 'brickG' }); A.rubble(18.3, FLOOR, z1 - 1.0, 0.9, 12, { s: 0.34, seed: 9, key: 'brickG' });
  // The roof as it is: cast trusses, purlins, the copper left on the back slope and in a few sheets of the front.
  const ridge = y1 + 3.0;
  for (let i = 0; i < 5; i++) {
    const x = mix(x0 + 0.5, x1 - 0.5, i / 4), f = i === 0 || i === 4 ? 0.62 : 1;
    A.beam('gearRust', [x, y1, z0 + 0.3], [x, ridge, cz], [0.1, 0.16]); A.beam('gearRust', [x, ridge, cz], [x, mix(ridge, y1, f), mix(cz, z1 - 0.3, f)], [0.1, 0.16]);
    A.beam('gearRust', [x, y1, z0 + 0.3], [x, y1, mix(z0, z1 - 0.3, f === 1 ? 1 : 0.8)], [0.08, 0.12]);
    A.bar('gearRust', [x, ridge, cz], [x, y1, cz], 0.028, 6); for (const s of [-1, 1]) if (s < 0 || f === 1) { A.bar('gearRust', [x, y1, cz], [x, y1 + 1.5, cz + s * 2.75], 0.03, 6); A.bar('gearRust', [x, y1 + 1.5, cz + s * 2.75], [x, y1, cz + s * 2.75], 0.022, 5); }
    if (f === 1) A.cyl('castIron', 0.12, 0.15, y1 - FLOOR, 12, [x, (y1 + FLOOR) / 2, z1 - 0.35]);
  }
  for (const t2 of [0, 0.33, 0.66, 1]) A.beam('gearRust', [x0, mix(y1, ridge, t2) + 0.1, mix(z0 + 0.3, cz, t2)], [x1, mix(y1, ridge, t2) + 0.1, mix(z0 + 0.3, cz, t2)], [0.09, 0.09]);
  for (const t2 of [0.33, 0.66]) A.beam('gearRust', [x0 + 4, mix(ridge, y1, t2) + 0.1, mix(cz, z1 - 0.3, t2)], [x1 - 4, mix(ridge, y1, t2) + 0.1, mix(cz, z1 - 0.3, t2)], [0.09, 0.09]);
  A.slope([x0 - 0.4, y1 - 0.12, z0 - 0.1], [x1 + 0.4, y1 - 0.12, z0 - 0.1], [x1 + 0.4, ridge + 0.2, cz], [x0 - 0.4, ridge + 0.2, cz]);
  for (const [a, b, u, v] of [[8.0, 10.6, 0, 0.55], [12.4, 14.0, 0, 0.92], [14.6, 15.5, 0, 0.4]]) { const P = (x, q) => [x, mix(ridge + 0.2, y1 + 0.05, q), mix(cz, z1 - 0.1, q)]; A.slope(P(b, v), P(a, v), P(a, u), P(b, u), { laps: 1, swell: 0.05 }); }
  A.bar('roof', [x0 - 0.4, ridge + 0.25, cz], [x1 + 0.4, ridge + 0.25, cz], 0.1, 8);
}

/** The iron that stands still. */
function fixed(A) {
  // The entablature: six fluted columns, a cast beam all round, the bearings on it.
  for (const x of [-0.95, 0.95]) for (const z of [-1.5, 1.5]) {
    A.box('copingG', [0.85, 0.5, 0.85], [x, 0.25, z], { c: 0.04 });
    A.lathe('gearGreen', [[0.36, 0.5], [0.36, 0.62], [0.26, 0.72], [0.3, 0.8], [0.22, 0.9], [0.17, 5.0], [0.24, 5.08], [0.2, 5.18], [0.34, 5.42], [0.34, 5.5]], 16, [x, 0, z]);
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; A.bar('gearGreen', [x + Math.cos(a) * 0.215, 0.95, z + Math.sin(a) * 0.215], [x + Math.cos(a) * 0.168, 4.95, z + Math.sin(a) * 0.168], 0.022, 4); }
  }
  for (const z of [-1.5, 1.5]) { A.joist('gearGreen', [-1.9, 5.72, z], [1.9, 5.72, z], 0.44, 0.3, 0.06); }
  for (const x of [-1.75, 0, 1.75]) A.joist('gearGreen', [x, 5.72, -1.5], [x, 5.72, 1.5], 0.4, 0.26, 0.05);
  for (const z of [-0.62, 0.62]) { A.box('gearGreen', [0.75, 0.16, 0.42], [0, 5.98, z]); A.box('gearGreen', [0.42, 0.34, 0.36], [0, 6.1, z], { c: 0.05 }); A.cyl('brass', 0.15, 0.15, 0.4, 16, [0, PIVOT_Y, z], { rot: [Math.PI / 2, 0, 0], solid: false }); A.box('gearGreen', [0.75, 0.3, 0.3], [0, 5.72, z * 1.6], { solid: false }); }
  A.beam('gearGreen', [0, 5.72, -1.5], [0, 5.72, 1.5], [0.4, 0.3], { solid: false });
  // The cylinder in its lagging of staves and brass bands, its valve chest, its cover and gland.
  const cx = -ARM, R = 0.62;
  A.box('copingG', [1.9, 0.42, 1.9], [cx, 0.21, 0], { c: 0.05 });
  A.cyl('gearGreen', R + 0.2, R + 0.24, 0.16, 28, [cx, 0.5, 0]);
  for (let i = 0; i < 26; i++) A.at(cx, 0, 0, i / 26 * TAU, () => A.box('timberDark', [2 * R * Math.tan(Math.PI / 26) - 0.006, 2.1, 0.05], [0, 1.65, R], { c: 0.008, solid: false }));
  A.cyl('castIron', R, R, 2.1, 24, [cx, 1.65, 0]);
  for (const y of [0.75, 1.35, 1.95, 2.55]) A.cyl('brass', R + 0.045, R + 0.045, 0.07, 28, [cx, y, 0], { open: true, solid: false });
  A.lathe('gearGreen', [[R + 0.17, 2.7], [R + 0.17, 2.84], [R - 0.1, 2.9], [0.26, 2.94], [0.24, 3.16], [0.14, 3.2], [0.08, 3.2]], 28, [cx, 0, 0]);
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; A.cyl('steelBright', 0.03, 0.03, 0.06, 6, [cx + Math.cos(a) * (R + 0.1), 2.88, Math.sin(a) * (R + 0.1)], { solid: false }); }
  A.box('gearGreen', [0.6, 1.7, 0.5], [cx, 1.6, R + 0.34], { c: 0.04 }); for (const y of [0.9, 1.6, 2.3]) for (const x of [-0.22, 0.22]) A.cyl('steelBright', 0.028, 0.028, 0.05, 6, [cx + x, y, R + 0.61], { rot: [Math.PI / 2, 0, 0], solid: false });
  A.pipe('castIron', [[cx, 2.2, R + 0.45], [cx - 0.95, 2.2, R + 0.45], [cx - 0.95, 2.2, -2.2], [cx - 0.95, 3.0, -2.2]], 0.15, { every: 1.4 });
  A.valve(cx - 0.95, 2.62, -0.3, 0.26, { key: 'gearRed' });
  // The crankshaft's two pedestals either side of the wheel's pit, the pit's stone kerb.
  for (const z of [-0.75, 0.75, 2.6]) { A.box('copingG', [1.1, CRANK_Y - 0.42, 0.55], [ARM, (CRANK_Y - 0.42) / 2, z], { c: 0.04 }); A.box('gearGreen', [0.75, 0.24, 0.36], [ARM, CRANK_Y - 0.3, z], { c: 0.03 }); A.cyl('gearGreen', 0.24, 0.24, 0.34, 16, [ARM, CRANK_Y, z], { rot: [Math.PI / 2, 0, 0], solid: false }); A.cyl('brass', 0.05, 0.05, 0.14, 8, [ARM, CRANK_Y + 0.3, z], { solid: false }); }
  // The boiler: a riveted egg-ended shell in a brick setting, two fire doors, its gauges, its man-lid and safety valve.
  A.at(-1.2, 0, -4.2, 0, () => {
    A.box('brickG', [7.4, 1.3, 2.5], [0, 0.65, 0]);
    A.within([0, 1.55, 0], () => {
      A.lathe('gearRust', [[0.02, -3.75], [0.6, -3.62], [0.95, -3.3], [1.12, -2.8], [1.12, 2.8], [0.95, 3.3], [0.6, 3.62], [0.02, 3.75]], 28, [0, 0, 0]);
      for (let k = -2; k <= 2; k++) { A.cyl('gearRust', 1.15, 1.15, 0.14, 28, [0, k * 1.1, 0], { open: true, solid: false }); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; for (const e of [-0.04, 0.04]) A.geo('gearRust', new THREE.SphereGeometry(0.026, 5, 3), new THREE.Matrix4().makeTranslation(Math.cos(a) * 1.155, k * 1.1 + e, Math.sin(a) * 1.155), { solid: false }); } }
    }, [0, 0, Math.PI / 2]);
    for (const x of [-1.4, 1.4]) { A.arch(0.1, 0.1, 0.01, 0.01, { n: 6 }); A.box('castIron', [0.95, 0.75, 0.1], [x, 0.62, 1.28], { c: 0.03, solid: false }); for (const s of [-1, 1]) A.box('gearRust', [0.38, 0.56, 0.06], [x + s * 0.2, 0.62, 1.35], { c: 0.02, solid: false }); A.box('brass', [0.05, 0.16, 0.05], [x, 0.62, 1.4], { solid: false }); }
    A.cyl('gearRust', 0.34, 0.36, 0.35, 18, [0.6, 2.75, 0]); A.cyl('gearRust', 0.44, 0.44, 0.07, 18, [0.6, 2.94, 0], { solid: false });
    A.cyl('brass', 0.12, 0.14, 0.5, 12, [-1.2, 2.85, 0]); A.beam('gearRust', [-1.4, 3.15, 0], [0.0, 3.2, 0], [0.05, 0.08], { solid: false }); A.cyl('castIron', 0.16, 0.16, 0.24, 14, [-0.05, 3.02, 0], { solid: false });
    A.pipe('castIron', [[-3.2, 2.4, 0], [-3.2, 3.0, 0], [-3.25, 3.0, 2.0]], 0.15, { every: 1.2 });
    for (const x of [2.6, 2.95]) { A.cyl('brass', 0.15, 0.15, 0.07, 18, [x, 2.0, 1.3], { rot: [Math.PI / 2, 0, 0], solid: false }); A.cyl('paint2', 0.125, 0.125, 0.074, 18, [x, 2.0, 1.302], { rot: [Math.PI / 2, 0, 0], solid: false }); A.bar('darkSteel', [x, 2.0, 1.345], [x + 0.06, 2.08, 1.345], 0.008, 4); }
    A.box('slit', [6.6, 0.04, 0.02], [0, 1.3, 1.26], { solid: false });
  });
  // A stair up to the beam floor, its landing and rail, along the back.
  A.stair('gearRust', [6.4, 0, -3.8], [1.9, 5.5, -3.8], 0.8, { tread: 'gearRust', rail: 'gearRust' });
  A.box('gearRust', [3.6, 0.07, 2.4], [0.1, 5.5, -2.9]); A.rail('gearRust', [[-1.7, 5.54, -1.75], [-1.7, 5.54, -4.05], [1.4, 5.54, -4.05]], {});
  // Tools of the place: a bench of oil cans, coal, a barrow of ash, a long spanner on the wall.
  A.rubble(5.6, 0, -1.6, 0.95, 40, { s: 0.2, seed: 21, key: 'castIron' }); A.piece('barrel', [6.6, 0, 1.6], 0.4); A.piece('cask', [6.4, 0, 2.6], 1.4); A.piece('bucket', [4.9, 0, 3.9], 0.4);
  A.beam('timber', [5.2, 0.02, -0.4], [6.9, 1.15, -1.1], [0.05, 0.05], { solid: false }); A.box('gearRust', [0.3, 0.03, 0.34], [5.1, 0.03, -0.36], { solid: false });
}

/** The stack: a square foot, an octagon with iron straps, a flared cap; its top broken on one side. It draws from the boiler by a brick flue. */
function stack(A) {
  const x = 3.6, z = -58.6, b = 0.2;
  A.at(x - 0.0, 0, z - 0.0, 0, () => {
    A.box('copingG', [3.6, 3.4, 3.6], [-0.6, -0.9 + 0, 0], { c: 0.05 });
    A.box('brickG', [3.0, 5.4, 3.0], [-0.6, b + 3.2, 0]); for (const k of [0, 1, 2]) A.box('copingG', [3.12 + k * 0.16, 0.18, 3.12 + k * 0.16], [-0.6, 5.6 + k * 0.18, 0], { c: 0.02, solid: false });
    for (let k = 0; k < 4; k++) A.at(-0.6, 0, 0, k * Math.PI / 2, () => { A.box('brickG', [1.9, 3.4, 0.12], [0, 3.2, 1.5], { solid: false }); A.box('copingG', [2.1, 0.14, 0.24], [0, 4.95, 1.5], { c: 0.02, solid: false }); });
    A.lathe('drumBrick', [[1.42, 6.0], [1.36, 7.0], [0.98, 24.4], [1.1, 24.5], [1.1, 24.8], [1.3, 25.0], [1.3, 25.5], [1.42, 25.7], [1.42, 26.1], [1.2, 26.4], [1.15, 27.0], [0.7, 27.0], [0.65, 24]], 8, [-0.6, 0, 0]);
    for (let y = 8; y < 24; y += 1.9) { const r = mix(1.36, 0.98, (y - 7) / 17.4) + 0.02; A.lathe('gearRust', [[r, y], [r + 0.03, y + 0.01], [r + 0.025, y + 0.12], [r - 0.01, y + 0.13]], 8, [-0.6, 0, 0], { solid: false }); }
    A.ladder('gearRust', -0.6, 6.4, 26, 1.42, 0, { off: 0.25 });
    A.bar('brass', [0.5, 6, 0], [0.42, 28.4, 0], 0.014, 4);
  });
}

/** What moves. Returns `turn(angle)`. */
function moving(w, groups) {
  const part = (name, x, y, z, make) => { const P = new VdWorks(w, `works-engine-${name}`, { cell: 1e6 }); make(P); const g = P.mover(); g.userData.reach = 85; g.position.set(O[0] + x, O[1] + y, O[2] + z); groups.push(g); return g; };
  // The beam: a fish-bellied casting with a web, flanges and bosses.
  const beam = part('beam', 0, PIVOT_Y, 0, A => {
    const up = [], lo = [], n = 18; for (let i = 0; i <= n; i++) { const x = mix(-ARM - 0.25, ARM + 0.25, i / n), h = 0.16 + 0.42 * (1 - (x / (ARM + 0.25)) ** 2); up.push([x, h]); lo.push([x, -h]); }
    A.slab('gearRed', [...lo, ...up.slice().reverse()], 0.13, [0, 0, 0]);
    for (const line of [up, lo]) for (let i = 1; i < line.length; i++) A.beam('gearRed', [...line[i - 1], 0], [...line[i], 0], [0.09, 0.34], { solid: false });
    for (let i = 1; i < 6; i++) for (const s of [-1, 1]) { const x = s * i * 0.6, h = 0.14 + 0.42 * (1 - (x / (ARM + 0.25)) ** 2); A.box('gearRed', [0.06, h * 2, 0.26], [x, 0, 0], { solid: false }); }
    for (const [x, r, l] of [[0, 0.32, 0.5], [-ARM, 0.17, 0.42], [ARM, 0.17, 0.42]]) { A.cyl('gearRed', r, r, l, 20, [x, 0, 0], { rot: [Math.PI / 2, 0, 0], bevel: 0.02, solid: false }); A.cyl('steelBright', r * 0.5, r * 0.5, x ? 0.74 : 1.6, 14, [x, 0, 0], { rot: [Math.PI / 2, 0, 0], solid: false }); }
  });
  // The connecting rod, the crank with its shaft and flywheel, the piston rod with its crosshead and links.
  const rod = part('rod', 0, 0, 0, A => {
    for (const s of [-1, 1]) A.box('gearRed', [0.12, 0.62, 0.09], [0, -0.12, s * 0.27], { c: 0.01, solid: false });
    A.box('gearRed', [0.18, 0.16, 0.62], [0, -0.48, 0], { c: 0.02, solid: false });
    A.lathe('gearRed', [[0.05, -ROD + 0.16], [0.09, -ROD + 0.35], [0.12, -ROD * 0.55], [0.08, -0.6], [0.09, -0.5]], 14, [0, 0, 0], { solid: false });
    A.box('gearRed', [0.36, 0.46, 0.24], [0, -ROD, 0], { c: 0.04, solid: false }); A.cyl('brass', 0.13, 0.13, 0.27, 14, [0, -ROD, 0], { rot: [Math.PI / 2, 0, 0], solid: false });
  });
  const crank = part('crank', ARM, CRANK_Y, 0, A => {
    A.cyl('steelBright', 0.15, 0.15, 4.0, 18, [0, 0, 1.55], { rot: [Math.PI / 2, 0, 0], solid: false }); A.cyl('steelBright', 0.15, 0.15, 0.9, 18, [0, 0, -0.75], { rot: [Math.PI / 2, 0, 0], solid: false });
    for (const z of [-0.27, 0.27]) A.slab('gearRed', [[-0.28, -0.3], [0.28, -0.3], [0.2, CRANK_R + 0.2], [-0.2, CRANK_R + 0.2]], 0.16, [0, 0, z]);
    A.cyl('steelBright', 0.1, 0.1, 0.62, 14, [0, CRANK_R, 0], { rot: [Math.PI / 2, 0, 0], solid: false });
    A.within([0, 0, 1.68], () => {      // the flywheel, 4.2 m across
      const R = 2.12; A.within([0, 0, 0], () => A.lathe('gearRed', [[R - 0.24, -0.14], [R, -0.15], [R + 0.02, 0], [R, 0.15], [R - 0.24, 0.14], [R - 0.26, 0], [R - 0.24, -0.14]], 56, [0, 0, 0], { solid: false }), [Math.PI / 2, 0, 0]);
      A.cyl('gearRed', 0.36, 0.36, 0.42, 20, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], bevel: 0.03, solid: false });
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; A.bar('gearRed', [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0], [Math.cos(a) * (R - 0.2), Math.sin(a) * (R - 0.2), 0], 0.095, 10, { r2: 0.065 }); }
    });
  });
  const piston = part('piston', -ARM, 0, 0, A => {
    A.cyl('steelBright', 0.065, 0.065, 2.2, 14, [0, -1.1, 0], { solid: false }); A.box('gearRed', [0.3, 0.24, 0.72], [0, 0.05, 0], { c: 0.03, solid: false });
    for (const s of [-1, 1]) { A.box('gearRed', [0.1, 0.8, 0.07], [0, 0.4, s * 0.3], { c: 0.01, solid: false }); }
  });
  // The governor: two iron balls on hinged arms, geared off the shaft, standing at the end of the entablature.
  const gov = part('governor', 1.75, 6.0, 1.5, A => {
    A.cyl('brass', 0.035, 0.035, 1.5, 10, [0, 0.75, 0], { solid: false }); A.cyl('brass', 0.12, 0.12, 0.08, 14, [0, 0.42, 0], { solid: false }); A.lathe('brass', [[0.02, 1.5], [0.08, 1.56], [0.02, 1.66]], 10, [0, 0, 0], { solid: false });
    for (const s of [-1, 1]) { A.bar('brass', [0, 1.42, 0], [s * 0.46, 0.92, 0], 0.018, 6); A.bar('brass', [s * 0.3, 1.08, 0], [s * 0.08, 0.46, 0], 0.013, 5); A.geo('gearRed', new THREE.SphereGeometry(0.13, 16, 12), new THREE.Matrix4().makeTranslation(s * 0.5, 0.88, 0), { solid: false }); }
  });
  let rock = 0;
  return a => {
    const px = ARM + Math.sin(a) * CRANK_R, py = CRANK_Y + Math.cos(a) * CRANK_R;
    // The beam's angle at which its end stands one rod's length from the crank pin.
    for (let k = 0; k < 6; k++) { const ex = Math.cos(rock) * ARM, ey = PIVOT_Y + Math.sin(rock) * ARM, d = Math.hypot(ex - px, ey - py), slope = ((ex - px) * -Math.sin(rock) + (ey - py) * Math.cos(rock)) * ARM / d; rock -= (d - ROD) / slope; }
    const ex = Math.cos(rock) * ARM, ey = PIVOT_Y + Math.sin(rock) * ARM;
    crank.rotation.z = -a;
    beam.rotation.z = rock;
    rod.position.set(O[0] + ex, O[1] + ey, O[2]); rod.rotation.z = Math.atan2(px - ex, ey - py);
    piston.position.set(O[0] - ARM, O[1] + PIVOT_Y - Math.sin(rock) * ARM - 0.82, O[2]);
    gov.rotation.y = a * 2.6;
  };
}
void dist3; void polar;
