/**
 * ember/works/landmarks.js — the plant's own landmarks (`world-data/ember.json`): wellheads, cooling cells, transformer, pylons, the comms mast, the
 * shelters, the lamp posts and the caldera main.
 *
 * Each maker builds in the world's frame with an `EmberWorks` and hands back `{ groups, node }`. `node` is an empty that stands at the landmark's place
 * and carries what the world reads there: `userData.colliders` (circles, or boxes for an unturned one), `vents` and `attach` (where the
 * power line's wires end), all in the landmark's own frame. The bodies they stand for have not moved since the first Ember Reach.
 */

import * as THREE from 'three';
import { EmberWorks, wheel, TAU, mix, mix3, kit } from './kit.js';
import { tree } from './gather.js';

const node = data => { const n = new THREE.Group(); Object.assign(n.userData, { noMerge: true, ...data }); return n; };

function wellhead(w, lm) {
  w.span('concrete', -1.9, 1.9, -0.5, 0.08, -1.9, 1.9, { c: 0.03 });
  tree(w, { r: 0.18 });
  w.bar('lagging', [1.2, 1.75, 0], [2.3, 1.75, 0], 0.24, 14); w.flange([2.34, 1.75, 0], [1, 0, 0], 0.2);
  const P = 1.78; w.rail('yellowP', [[P, 0.08, P], [-P, 0.08, P], [-P, 0.08, -P], [P, 0.08, -P]], { step: 1.2 });
  w.sign(lm.pos[0] > 0 ? 'well1' : 'well2', 1.1, [-P - 0.03, 0.82, 0], -Math.PI / 2);
  return node({ colliders: [{ x: 0, z: 0, r: 1.4 }, { x: -1.75, z: 0, r: 0.35 }, { x: 0, z: 1.75, r: 0.35 }, { x: 0, z: -1.75, r: 0.35 }], vents: [{ x: 0, y: 3.2, z: 0, size: 0.25, rise: 4, life: 6, rate: 0.25, alpha: 0.25 }] });
}

/** Three cells of a forced-draught tower: a basin, a timber-slatted skirt in a frame, a fan deck, and three flared stacks with their fans. */
function coolingCells(w, lm, W, extra) {
  const L = 16, D = 7, H = 6.4, vents = [];
  w.span('concrete', -L / 2 - 0.5, L / 2 + 0.5, -0.8, 0.2, -D / 2 - 0.5, D / 2 + 0.5, { c: 0.04 });
  for (const [a, b, c, d] of [[-L / 2 - 0.5, L / 2 + 0.5, -D / 2 - 0.5, -D / 2 - 0.25], [-L / 2 - 0.5, L / 2 + 0.5, D / 2 + 0.25, D / 2 + 0.5], [-L / 2 - 0.5, -L / 2 - 0.25, -D / 2 - 0.25, D / 2 + 0.25], [L / 2 + 0.25, L / 2 + 0.5, -D / 2 - 0.25, D / 2 + 0.25]]) w.span('concrete', a, b, 0.2, 0.95, c, d, {});
  w.span('pool', -L / 2 - 0.25, L / 2 + 0.25, 0.7, 0.74, -D / 2 - 0.25, D / 2 + 0.25, { solid: false });
  for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) { const x = -L / 2 + i * L / 6; w.beam('galv', [x, 0.3, s * D / 2], [x, H, s * D / 2], [0.16, 0.16], { solid: i % 2 === 0 }); if (i < 6) for (const [y0, y1] of [[4.6, H - 0.1]]) w.cross('galv', [x + 0.1, y0, s * (D / 2 + 0.1)], [x + 0.1, y1, s * (D / 2 + 0.1)], [x + L / 6 - 0.1, y0, s * (D / 2 + 0.1)], [x + L / 6 - 0.1, y1, s * (D / 2 + 0.1)], 0.03); }
  for (const s of [-1, 1]) { for (let k = 0; k < 11; k++) w.box('timber', [L - 0.1, 0.035, 0.46], [0, 1.15 + k * 0.32, s * (D / 2 - 0.12)], { rot: [s * 0.72, 0, 0], solid: k % 5 === 0 }); w.sheetWall('sheetR', -L / 2, L / 2, 4.7, H, s * (D / 2 - 0.06)); w.span('sheetR', s * (L / 2 - 0.03) - 0.03, s * (L / 2 - 0.03) + 0.03, 0.95, H, -D / 2 + 0.1, D / 2 - 0.1, {}); }
  w.span('towerIn', -L / 2 + 0.2, L / 2 - 0.2, 0.9, 4.7, -D / 2 + 0.6, D / 2 - 0.6, {});
  for (const x of [-L / 6, L / 6]) w.span('timber', x - 0.06, x + 0.06, 4.7, H, -D / 2 + 0.1, D / 2 - 0.1, { solid: false });
  const ring = Array.from({ length: 24 }, (_, i) => [Math.cos(-i / 24 * TAU) * 1.8, Math.sin(-i / 24 * TAU) * 1.8]), xs = [-5.2, 0, 5.2];
  w.plate('chequer', [[-L / 2 - 0.2, -D / 2 - 0.2], [L / 2 + 0.2, -D / 2 - 0.2], [L / 2 + 0.2, D / 2 + 0.2], [-L / 2 - 0.2, D / 2 + 0.2]], H + 0.1, 0.12, { holes: xs.map(x => ring.map(([a, b]) => [a + x, b])) });
  for (const [i, x] of xs.entries()) {
    w.lathe('creamP', [[2.18, H + 0.1], [2.0, H + 0.4], [1.84, H + 0.95], [1.86, H + 1.6], [2.08, H + 2.9], [2.16, H + 2.95], [2.1, H + 2.95], [1.98, H + 2.85], [1.78, H + 1.6], [1.76, H + 0.95], [1.92, H + 0.3], [2.1, H + 0.02]], kit.lite ? 20 : 40, [x, 0, 0], {});
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; w.run('creamP', [[2.03, 0.4], [1.89, 0.95], [1.91, 1.6], [2.12, 2.85]].map(([r, h]) => [x + Math.cos(a) * r, H + h, Math.sin(a) * r]), 0.035, 4); }
    w.beam('darkSteel', [x, H + 0.5, -1.7], [x, H + 0.5, 1.7], [0.2, 0.2], { solid: false }); w.cyl('blueP', 0.3, 0.34, 0.5, 14, [x, H + 0.7, 0], { bevel: 0.03, solid: false }); w.bar('darkSteel', [x, H + 0.7, 0], [x, H + 0.7, 2.7], 0.05, 8); w.cyl('blueP', 0.24, 0.24, 0.7, 16, [x, H + 0.7, 2.95], { rot: [Math.PI / 2, 0, 0], bevel: 0.03, solid: false }); w.box('darkSteel', [0.5, 0.34, 0.7], [x, H + 0.27, 2.95], { solid: false });
    const f = new EmberWorks(W, `works-cell-fan-${i}`, { cell: 1e4, sink: false });
    f.lathe('gearDark', [[0, -0.12], [0.3, -0.12], [0.32, 0.05], [0.2, 0.2], [0, 0.26]], 16, [0, 0, 0]);
    for (let b = 0; b < 7; b++) f.within([0, 0, 0], () => { for (const flip of [true, false]) f.skin('gearYellow', 4, 5, (u, v) => { const r = mix(0.28, 1.7, v), c = mix(0.24, 0.36, Math.min(1, v * 1.6)) * (1 - 0.3 * v * v), tw = mix(0.6, 0.26, v), s = (u - 0.5) * c * 2; return [r, Math.sin(tw) * s + 0.05 * (1 - (2 * u - 1) ** 2) - (flip ? 0 : 0.015), Math.cos(tw) * s]; }, { flip }); }, [0, b / 7 * TAU, 0]);
    const fan = f.mover(), [wx, wy, wz] = w.world([x, H + 1.12, 0]); fan.position.set(wx, wy, wz); fan.userData.mover = { kind: 'yaw', rate: 2.6 + x * 0.04 }; extra.push(fan);
    vents.push({ x, y: H + 3.0, z: 0, size: 1.05, rise: 30, life: 16, rate: 1.0, alpha: 0.3 });
  }
  const R = [[-L / 2 - 0.15, -D / 2 - 0.15], [L / 2 + 0.15, -D / 2 - 0.15], [L / 2 + 0.15, D / 2 + 0.15], [-L / 2 - 0.15, D / 2 + 0.15]].map(([a, b]) => [a, H + 0.1, b]); w.rail('yellowP', R, { close: true, step: 1.4, toe: 'yellowP' });
  w.stair('galv', [-L / 2 - 0.85, 0.05, -2.9], [-L / 2 - 0.85, H + 0.08, 3.1], 0.95, { rail: 'yellowP', tread: 'perf' }); w.span('perf', -L / 2 - 1.35, -L / 2 - 0.1, H + 0.03, H + 0.08, 3.1, 4.2, { solid: false }); for (const x of [-L / 2 - 1.25, -L / 2 - 0.4]) w.beam('galv', [x, 0, 4.1], [x, H, 4.1], [0.1, 0.1], {});
  w.pipe('greenP', [[-6.9, H + 0.55, -2.8], [6.9, H + 0.55, -2.8]], 0.24, { every: 3.4, ends: true }); for (const x of xs) w.pipe('greenP', [[x + 1, H + 0.55, -2.8], [x + 1, H + 0.55, -2.35], [x + 1, H + 0.0, -2.35]], 0.12, { bend: 0.2 });
  w.sign('cool', 2.6, [0, 5.5, D / 2 + 0.16], 0);
  const colliders = []; for (let x = -L / 2 + 1.2; x <= L / 2 - 1.2; x += 2.4) for (const z of [-D / 2 + 0.4, 0, D / 2 - 0.4]) colliders.push({ x, z, r: 1.5 });
  colliders.push({ x: -L / 2 - 0.7, z: 0, r: 1.0 }, { x: -L / 2 - 0.7, z: 2.2, r: 1.0 }, { x: -L / 2 - 0.7, z: -2.2, r: 1.0 });
  return node({ colliders, vents });
}

/** An oil transformer: ribbed tank, radiators with their headers, conservator, three bushings, tap changer, all inside a mesh fence. */
export function oilTransformer(w, { s = 1 } = {}) {
  w.span('concrete', -1.5 * s, 1.5 * s, -0.5, 0.35, -1.05 * s, 1.05 * s, { c: 0.04 });
  w.box('greyP', [2.4 * s, 2.0 * s, 1.35 * s], [0, 0.35 + 1.05 * s, 0], { c: 0.05 }); w.box('greyP', [2.6 * s, 0.09, 1.55 * s], [0, 0.4 + 2.07 * s, 0], { solid: false });
  for (let i = 0; i < 7; i++) for (const q of [-1, 1]) w.box('greyP', [0.06, 1.8 * s, 0.08], [(-1.05 + i * 0.35) * s, 0.35 + 1.05 * s, q * 0.7 * s], { solid: false });
  for (const q of [-1, 1]) { for (const y of [0.6, 1.95]) w.bar('greyP', [-0.95 * s, 0.35 + y * s, q * 1.02 * s], [0.95 * s, 0.35 + y * s, q * 1.02 * s], 0.06 * s, 8); for (const x of [-0.8, 0.8]) for (const y of [0.6, 1.95]) w.bar('greyP', [x * s, 0.35 + y * s, q * 0.6 * s], [x * s, 0.35 + y * s, q * 1.02 * s], 0.06 * s, 8); for (let i = 0; i < 12; i++) w.box('greyP', [0.035, 1.45 * s, 0.4 * s], [(-0.9 + i * 0.164) * s, 0.35 + 1.28 * s, q * 1.16 * s], { solid: false }); }
  const top = 0.44 + 2.1 * s; w.along([0, top + 0.62 * s, -0.42 * s], [1, 0, 0], () => w.cyl('greyP', 0.3 * s, 0.3 * s, 2.3 * s, 20, [0, 0, 0], { bevel: 0.05, solid: false })); for (const x of [-0.8, 0.8]) w.beam('greyP', [x * s, top, -0.42 * s], [x * s, top + 0.4 * s, -0.42 * s], [0.09, 0.3], { solid: false }); w.pipe('greyP', [[0.4 * s, top + 0.4 * s, -0.42 * s], [0.4 * s, top + 0.16 * s, -0.42 * s], [0.4 * s, top + 0.1, -0.1 * s]], 0.05, { bend: 0.08 });
  w.box('blueP', [0.4 * s, 0.9 * s, 0.7 * s], [1.42 * s, 0.35 + 1.1 * s, 0], { c: 0.03, solid: false }); w.gauge([1.0 * s, 0.35 + 1.9 * s, 0.7 * s], [0, 0.2, 1], 0.08);
  return top;
}
function transformer(w) {
  w.span('concrete', -3.2, 3.2, -0.6, 0.1, -2.5, 2.5, { c: 0.04 });
  oilTransformer(w); const tips = [];
  for (const x of [-0.7, 0, 0.7]) { w.cyl('greyP', 0.15, 0.17, 0.2, 12, [x, 2.62, 0.3], { solid: false }); w.sheds([x, 2.68, 0.3], [x, 3.28, 0.3], 0.13); w.cyl('brass', 0.035, 0.035, 0.18, 8, [x, 3.35, 0.3], { solid: false }); tips.push([x, 3.4, 0.3]); }
  const X = 2.8, Z = 2.1, C = [[X, Z], [-X, Z], [-X, -Z], [X, -Z]];
  for (let k = 0; k < 4; k++) { const [ax, az] = C[k], [bx, bz] = C[(k + 1) % 4], n = k % 2 ? 2 : 3; for (let i = 0; i < n; i++) { const x = mix(ax, bx, i / n), z = mix(az, bz, i / n); w.bar('galv', [x, 0, z], [x, 2.4, z], 0.035, 7, { solid: true }); w.bar('galv', [x, 2.38, z], [x + Math.sign(x) * 0.22, 2.62, z + Math.sign(z) * 0.2], 0.02, 5); } for (const y of [0.18, 1.25, 2.34]) w.bar('galv', [ax, y, az], [bx, y, bz], 0.02, 5); w.skin('mesh', 1, 1, (u, v) => [mix(ax, bx, u), mix(0.15, 2.32, v), mix(az, bz, u)], {}); for (const o of [2.46, 2.54, 2.62]) w.bar('cable', [ax + Math.sign(ax) * (o - 2.4), o, az + Math.sign(az) * (o - 2.4)], [bx + Math.sign(bx) * (o - 2.4), o, bz + Math.sign(bz) * (o - 2.4)], 0.008, 4); }
  w.sign('hv', 1.1, [0, 1.6, Z + 0.05], 0); w.sign('hv', 1.1, [X + 0.05, 1.6, 0], Math.PI / 2);
  return node({ colliders: [{ minX: -3.0, maxX: 3.0, minZ: -2.3, maxZ: 2.3 }], attach: tips });
}

/** A lattice pylon, 27 m: four legs, a waist, two trussed arms, a peak for the earth wire; three strings of porcelain. */
function pylon(w) {
  const H = 25, base = 1.62, C = [[1, 1], [1, -1], [-1, -1], [-1, 1]], hw = y => (y < 17 ? mix(base, 0.62, y / 17) : mix(0.62, 0.4, (y - 17) / (H - 17))), at = (k, y) => { const [a, b] = C[(k + 4) % 4], h = hw(y); return [a * h, y, b * h]; };
  const ys = [0, 3.8, 7.2, 10.2, 12.8, 15.0, 17, 18.8, 20.6, 22.4, 24, H];
  for (let k = 0; k < 4; k++) {
    w.beam('galv', [C[k][0] * base * 1.005, -0.4, C[k][1] * base * 1.005], at(k, 17), [0.15, 0.15]); w.beam('galv', at(k, 17), at(k, H), [0.11, 0.11]); w.span('concrete', C[k][0] * base - 0.34, C[k][0] * base + 0.34, -0.8, 0.32, C[k][1] * base - 0.34, C[k][1] * base + 0.34, { c: 0.04 });
    for (let i = 1; i < ys.length; i++) { const a = ys[i - 1], b = ys[i]; w.bar('galv', at(k, a), at(k + 1, b), 0.036, 4); w.bar('galv', at(k + 1, a), at(k, b), 0.036, 4); w.bar('galv', at(k, b), at(k + 1, b), 0.03, 4); if (i < 4) w.fine(() => { const m = (a + b) / 2, c = mix3(at(k, a), at(k + 1, b), 0.5); w.bar('galv', at(k, m), c, 0.022, 4); w.bar('galv', at(k + 1, m), c, 0.022, 4); }); }
    w.bar('galv', at(k, H), [0, H + 2.2, 0], 0.045, 5);
  }
  const attach = [], arm = (y, reach, s) => { for (const z of [-1, 1]) { w.bar('galv', [s * hw(y) * 0.95, y, z * hw(y)], [s * reach, y + 0.15, 0], 0.05, 5, { solid: z > 0 }); w.bar('galv', [s * hw(y + 1.6) * 0.95, y + 1.5, z * hw(y + 1.6)], [s * reach, y + 0.2, 0], 0.045, 5); for (const t of [0.3, 0.6]) { const a = mix3([s * hw(y), y, z * hw(y)], [s * reach, y + 0.15, 0], t), b = mix3([s * hw(y + 1.6), y + 1.5, z * hw(y + 1.6)], [s * reach, y + 0.2, 0], t); w.bar('galv', a, b, 0.025, 4); w.bar('galv', a, [a[0], a[1], -a[2]], 0.02, 4); } } const tip = [s * reach, y + 0.1, 0]; w.sheds([tip[0], tip[1] - 0.15, 0], [tip[0], tip[1] - 1.45, 0], 0.15, { pitch: 0.16 }); w.bar('galv', [tip[0], tip[1] + 0.05, 0], [tip[0], tip[1] - 0.18, 0], 0.03, 5); w.beam('galv', [tip[0], tip[1] - 1.5, -0.3], [tip[0], tip[1] - 1.5, 0.3], [0.05, 0.07], { solid: false }); attach.push([tip[0], tip[1] - 1.55, 0]); };
  arm(17, 3.9, -1); arm(17, 3.9, 1); arm(21.2, 3.0, 1);
  w.fine(() => { for (let y = 2.6; y < H; y += 0.42) { const p = at(0, y); w.bar('galv', p, [p[0] + 0.16, y, p[2] + 0.02], 0.01, 4); } });
  w.sign('hv', 0.9, [0, 3.3, 1.55], 0);
  return node({ colliders: C.map(([a, b]) => ({ x: a * base, z: b * base, r: 0.35 })), attach });
}

/** The relay mast: a three-sided lattice 32 m tall, guyed at two heights, hung with dishes and whips. */
function commsMast(w) {
  const H = 32;
  w.span('concrete', -0.75, 0.75, -0.6, 0.32, -0.75, 0.75, { c: 0.04 }); w.lattice('redP', [0, 0.3, 0], [0, 11, 0], 0.72, 0.72, { sides: 3, chord: 0.04, brace: 0.016, turn: 0 }); w.lattice('whiteP', [0, 11, 0], [0, 21.5, 0], 0.72, 0.72, { sides: 3, chord: 0.04, brace: 0.016, turn: 0 }); w.lattice('redP', [0, 21.5, 0], [0, H, 0], 0.72, 0.5, { sides: 3, chord: 0.04, brace: 0.016, turn: 0 });
  const dish = (y, a, R) => w.within([Math.sin(a) * 0.5, y, Math.cos(a) * 0.5], () => { w.within([0, 0, 0.1], () => { const pr = Array.from({ length: 9 }, (_, i) => { const r = R * i / 8; return [r, 0.42 * r * r / R]; }); w.lathe('gearWhite', pr, 28, [0, 0, 0], { solid: false }); w.lathe('gearWhite', pr.map(([r, h]) => [r, h - 0.02]).reverse(), 28, [0, 0, 0], { solid: false }); w.cyl('gearWhite', R + 0.02, R + 0.02, 0.12, 28, [0, 0.42 * R, 0], { open: true, solid: false }); for (let k = 0; k < 3; k++) { const q = k / 3 * TAU; w.bar('galv', [Math.cos(q) * R * 0.9, 0.36 * R, Math.sin(q) * R * 0.9], [0, R * 0.85, 0], 0.014, 4); } w.cyl('blackP', 0.07, 0.07, 0.16, 10, [0, R * 0.86, 0], { solid: false }); w.cyl('greyP', 0.16, 0.2, 0.34, 12, [0, -0.18, 0], { solid: false }); }, [Math.PI / 2, 0, 0]); }, [0, a, 0]);
  dish(27.4, Math.PI * 1.1, 0.95); dish(23.6, -1.9, 0.75); dish(18.4, 2.5, 0.95); dish(29.6, 0.5, 0.6);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; w.box('gearWhite', [0.24, 1.6, 0.12], [Math.sin(a) * 0.62, 31, Math.cos(a) * 0.62], { rot: [0, a, 0], c: 0.03, solid: false }); w.bar('galv', [Math.sin(a) * 0.3, 14.6 + i, Math.cos(a) * 0.3], [Math.sin(a) * 1.3, 14.6 + i, Math.cos(a) * 1.3], 0.02, 5); w.bar('gearWhite', [Math.sin(a) * 1.3, 14.4 + i, Math.cos(a) * 1.3], [Math.sin(a) * 1.3, 17 + i, Math.cos(a) * 1.3], 0.018, 5); }
  w.bar('galv', [0, H, 0], [0, H + 2.4, 0], 0.025, 5); w.lamp(0, H + 0.2, 0, { intensity: 3, distance: 10 });
  w.box('greyP', [0.8, 1.35, 0.5], [0.95, 0.72, 0], { c: 0.03 }); w.pipe('cable', [[0.95, 1.4, 0], [0.95, 1.7, 0], [0.3, 1.7, 0], [0.3, 31, 0]], 0.03, { bend: 0.12, solid: false });
  w.ladder('galv', 0, 0.4, H - 1, 0.42, 0, { w: 0.34, off: 0.16 });
  // Guys to three anchors in the ground, thrown wide of the road and the pad.
  for (const a of [0.35, 2.15, 4.0]) { const x = Math.sin(a) * 10.5, z = Math.cos(a) * 10.5, g = w.land(x, z); for (const y of [20.6, 30.4]) w.stay('cable', [x, g + 0.25, z], [Math.sin(a) * 0.36, y, Math.cos(a) * 0.36], 0.012, 0.03); w.span('concrete', x - 0.35, x + 0.35, g - 0.6, g + 0.26, z - 0.35, z + 0.35, { c: 0.04 }); }
  return node({ colliders: [{ x: 0, z: 0, r: 0.75 }, { x: 0.9, z: 0, r: 0.5 }] });
}

/** A shelter: a panelled shell on a ring beam, its joints strapped, with an airlock, ports, a plant skid and a stub flue. */
function habitat(w) {
  const R = 4.2, K = 0.74, N = 20, rows = 6, P = (a, e, o = 0) => { const c = Math.cos(e), s = Math.sin(e); return [Math.sin(a) * c * (R + o), 0.42 + s * (R + o) * K, Math.cos(a) * c * (R + o)]; };
  w.lathe('concrete', [[R + 0.55, -0.7], [R + 0.55, 0.3], [R + 0.4, 0.44], [R - 0.5, 0.44]], 40, [0, 0, 0]);
  for (let i = 0; i < N; i++) for (let j = 0; j < rows; j++) { const a0 = i / N * TAU, a1 = (i + 1) / N * TAU, e0 = j / rows * 1.45, e1 = (j + 1) / rows * 1.45, lift = ((i * 7 + j * 3) % 5) * 0.004; w.skin('habShell', 3, 3, (u, v) => P(mix(a0, a1, u), mix(e0, e1, v), lift), { solid: j === 0 && i % 3 === 0 }); }
  for (let i = 0; i < N; i++) w.run('galv', Array.from({ length: 9 }, (_, k) => P(i / N * TAU, k / 8 * 1.45, 0.02)), 0.035, 5);
  for (let j = 1; j <= rows; j++) { const e = j / rows * 1.45, [, y] = P(0, e), r = Math.cos(e) * (R + 0.02); w.ring('galv', 0, y, 0, r, 0.028, { n: 40, seg: 4 }); }
  w.cyl('galv', 0.62, 0.7, 0.22, 20, [0, 0.42 + R * K, 0], { solid: false }); w.cyl('blackP', 0.46, 0.46, 0.06, 20, [0, 0.55 + R * K, 0], { solid: false });
  // The airlock: a round-shouldered porch, its steel door and wheel, a step.
  const zf = R + 1.05; w.box('creamP', [2.1, 2.3, 2.6], [0, 1.4, R - 0.25], { c: 0.12 }); w.box('greyP', [2.3, 0.12, 2.7], [0, 2.6, R - 0.2], { c: 0.03, solid: false }); w.box('orangeP', [1.0, 1.95, 0.07], [0, 1.35, zf + 0.02], { c: 0.03, solid: false }); w.handwheel([0, 1.4, zf + 0.12], [0, 0, 1], 0.16, 'galv'); w.box('glassDark', [0.3, 0.3, 0.08], [0, 1.95, zf + 0.03], { solid: false }); for (const s of [-1, 1]) w.bar('yellowP', [s * 0.75, 0.6, zf + 0.06], [s * 0.75, 1.8, zf + 0.06], 0.02, 6); w.span('concrete', -0.9, 0.9, -0.4, 0.22, zf - 0.02, zf + 0.5, { c: 0.03 });
  w.lamp(0, 2.42, zf + 0.25, { intensity: 4, distance: 9 }); w.sign('shelter', 1.0, [0, 2.86, zf - 0.2], 0);
  // Ports, bolted round.
  for (const a of [-1.15, -0.72, 0.72, 1.15, 2.5, -2.5]) { const e = 0.42, p = P(a, e, 0.04), d = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; w.along(p, d, () => { w.cyl('galv', 0.36, 0.4, 0.16, 20, [0, 0, 0], { bevel: 0.03, solid: false }); w.cyl('glassDark', 0.27, 0.27, 0.02, 20, [0, 0.085, 0], { solid: false }); w.fine(() => { for (let k = 0; k < 10; k++) w.cyl('steel', 0.02, 0.02, 0.03, 6, [Math.cos(k / 10 * TAU) * 0.32, 0.09, Math.sin(k / 10 * TAU) * 0.32], { solid: false }); }); }); }
  // Plant on the west side: the heat line in, an air handler, two bottles.
  w.pipe('lagging', [[-R - 0.4, -0.3, -1], [-R - 0.4, 1.25, -1], [-R + 0.5, 1.25, -1]], 0.2, { bend: 0.35, ends: false }); w.valve([-R - 0.4, 0.6, -1], [0, 1, 0], 0.16, { up: [-1, 0, 0], key: 'redP' });
  w.box('greyP', [0.8, 1.1, 1.5], [-R - 0.1, 0.6, 0.55], { c: 0.04, solid: false }); w.cyl('blackP', 0.34, 0.34, 0.05, 18, [-R - 0.52, 0.65, 0.55], { rot: [0, 0, Math.PI / 2], solid: false });
  w.pipe('rusted', [[1.3, 2.9, -1.4], [1.3, 5.0, -1.4]], 0.15, {}); w.cyl('rusted', 0.26, 0.2, 0.18, 12, [1.3, 5.12, -1.4], { solid: false }); w.bar('galv', [-1.0, 3.1, 0.8], [-1.0, 6.4, 0.8], 0.025, 5); w.bar('galv', [-1.35, 6.0, 0.8], [-0.65, 6.0, 0.8], 0.012, 4);
  return node({ colliders: [{ x: 0, z: 0, r: R - 0.1 }, { x: 0, z: R, r: 1.25 }, { x: -R - 0.4, z: -1.0, r: 0.4 }] });
}

/** A lamp post: a tapered column on a bolted base, a swan bracket, an enamel hood over a caged lantern, its number and its isolator. */
function lampPost(w) {
  const H = 3.75;
  w.span('concrete', -0.22, 0.22, -0.4, 0.13, -0.22, 0.22, { c: 0.02 }); w.box('darkSteel', [0.32, 0.025, 0.32], [0, 0.142, 0], { solid: false }); w.lathe('darkSteel', [[0.1, 0.15], [0.1, 0.5], [0.075, 0.56], [0.06, 1.4], [0.045, H], [0.0, H + 0.02]], 10, [0, 0, 0]); w.cyl('darkSteel', 0.085, 0.085, 0.05, 10, [0, 0.58, 0], { solid: false });
  w.fine(() => { for (const s of [-1, 1]) for (const t of [-1, 1]) w.cyl('steel', 0.016, 0.016, 0.06, 6, [s * 0.125, 0.17, t * 0.125], { solid: false }); });
  w.tube('darkSteel', [[0, H - 0.5, 0], [0.04, H - 0.1, 0], [0.24, H + 0.08, 0], [0.48, H + 0.04, 0], [0.56, H - 0.1, 0]], 0.026, 6, 12); w.bar('darkSteel', [0.04, H - 0.75, 0], [0.38, H + 0.06, 0], 0.012, 5);
  w.lathe('greenP', [[0.045, 0.1], [0.07, 0.04], [0.16, 0.0], [0.25, -0.09], [0.262, -0.12], [0.235, -0.105], [0.14, -0.03], [0.02, 0.0]], 18, [0.56, H - 0.2, 0], { solid: false });
  w.lamp(0.56, H - 0.44, 0, { intensity: 5, distance: 13, s: 1.35 });
  w.box('greyP', [0.14, 0.24, 0.1], [0, 1.5, 0.09], { c: 0.01, solid: false });
  return node({ colliders: [{ x: 0, z: 0, r: 0.3 }] });
}

const MAKERS = { wellhead: [wellhead], 'cooling-cells': [coolingCells], transformer: [transformer], pylon: [pylon], 'comms-mast': [commsMast], habitat: [habitat], 'lamp-post': [lampPost, 1] };
export const UPGRADED = new Set(Object.keys(MAKERS));

/** All the landmarks named in `list` (`{ lm, y }`), built in as few groups as they fall in: `{ groups, nodes: [{ lm, node }] }`. */
export function buildLandmarks(W, list) {
  const works = new Map(), nodes = [], extra = [];
  let post = 0;
  for (const { lm, y } of list) {
    const [make, turns] = MAKERS[lm.asset], ry = turns ? (post++ * 2.399) % TAU : lm.rotY || 0;
    if (!works.has(lm.asset)) works.set(lm.asset, new EmberWorks(W, `works-${lm.asset}`, { cell: 40, sink: false }));
    let n; works.get(lm.asset).at(lm.pos[0], y, lm.pos[2], ry, () => { n = make(works.get(lm.asset), lm, W, extra); });
    n.rotation.y = ry; nodes.push({ lm, node: n });
  }
  return { groups: [...[...works.values()].map(w => w.done()), ...extra], nodes };
}

/** The caldera main and its taps, along the runs in the world's data: lagged pipe with bent corners, on shoes, the expansion loop on its blocks. */
export function buildMains(W, runs) {
  const w = new EmberWorks(W, 'works-mains', { cell: 40, sink: false }), H = W.plan.height, colliders = [];
  for (const run of runs) {
    const r = run.radius, main = run.id === 'caldera-main', P = run.points.map(([x, h, z]) => [x, H(x, z) + h, z]);
    w.pipe('lagging', P, r, { bend: main ? 0.95 : 0.5, every: 2.2, lap: 'galv' });
    let since = 2;
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.ceil(L / 3)), up = Math.hypot(b[0] - a[0], b[2] - a[2]) < 0.05;
      if (up && main && Math.min(a[1], b[1]) - H(a[0], a[2]) < 3.95) {
        const g = H(a[0], a[2]), t = g + 3.8 - r - 0.34; w.span('concrete', a[0] - r - 0.25, a[0] + r + 0.25, g - 0.4, t, a[2] - r - 0.25, a[2] + r + 0.25, { c: 0.05 }); w.box('darkSteel', [r * 2 + 0.3, 0.06, r * 2 + 0.3], [a[0], t + 0.03, a[2]], { solid: false }); w.cyl('darkSteel', r * 0.7, r * 0.7, 0.4, 16, [a[0], t + 0.2, a[2]], { solid: false });
        colliders.push({ x: a[0], z: a[2], radius: r + 0.45 });
      }
      if (up) continue;
      for (let k = 1; k <= n; k++) {
        since += L / n; if ((i === P.length - 1 && k === n) || run.points[i - 1][1] < 2.9 || run.points[i][1] < 2.9 || since < 6) continue;
        const p = mix3(a, b, k / n), g = H(p[0], p[2]), top = p[1] - r - 0.05; if (top - g < 1.2) continue;
        const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
        // A trestle: two rolled posts leaning together, a crosshead, a roller under the pipe.
        w.at(p[0], g, p[2], yaw, () => { w.span('concrete', -0.55, 0.55, -0.3, 0.1, -0.3, 0.3, { c: 0.03 }); for (const s of [-1, 1]) w.beam('blueP', [s * 0.34, 0.08, 0], [s * 0.22, top - g - 0.14, 0], [0.12, 0.16]); w.box('blueP', [r * 2 + 0.36, 0.14, 0.24], [0, top - g - 0.08, 0], { solid: false }); w.bar('blueP', [-0.3, 0.9, 0], [0.24, top - g - 0.8, 0], 0.025, 5); w.bar('blueP', [0.3, 0.9, 0], [-0.24, top - g - 0.8, 0], 0.025, 5); w.cyl('steel', 0.06, 0.06, r * 1.4, 10, [0, top - g + 0.02, 0], { rot: [0, 0, Math.PI / 2], solid: false }); });
        colliders.push({ x: p[0], z: p[2], radius: 0.32 }); since = 0;
      }
    }
    const top = run.points.filter(p => p[1] > 6);
    if (main && top.length >= 2) {
      const [ax, h, az] = top[0], [bx, , bz] = top[top.length - 1], mx = (ax + bx) / 2, mz = (az + bz) / 2, y = H(mx, mz) + h - r - 0.42;
      w.sign('main', 1.9, [mx, y, mz + r + 0.02], 0); w.sign('main', 1.9, [mx, y, mz - r - 0.02], Math.PI);
      for (const dx of [-0.8, 0.8]) for (const s of [-1, 1]) w.bar('darkSteel', [mx + dx, y + 0.18, mz + s * (r + 0.02)], [mx + dx, y + 0.42, mz + s * r * 0.6], 0.015, 4);
      const flat = run.points.findIndex((p, i) => i > 6 && p[1] < 4), a = P[flat], b = P[flat + 1]; if (a && b && a[2] === b[2]) w.valve(mix3(a, b, 0.22), [1, 0, 0], r, { key: 'greyP', motor: true });
    }
  }
  return { group: w.done(), colliders };
}
