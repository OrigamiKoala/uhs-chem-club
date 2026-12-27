/**
 * ember/works/towers.js — THE TWO COOLING TOWERS, on the lowest terrace, west: 58 m hyperbolic shells on raking columns, the pump house that
 * feeds them, and the mains to and from the plant.
 *
 * WHY THAT SHAPE. The shell is a hyperboloid: every point of it lies on two straight lines, so its steel is straight and its wall can be 30 cm
 * thick at the height of a church. Nothing in it turns. Warm wet air is lighter than the air outside, so it rises out of the top and draws
 * cold air in through the columns at the foot, over the water falling through the packing.
 */

import { EmberWorks, TAU, mix, sheet, kit } from './kit.js';

const H = 58, YT = 43, A = 11.8, B = 32.7, FOOT = 5.6;
const radius = y => A * Math.sqrt(1 + ((y - YT) / B) ** 2);
export const TOWERS = [{ x: -128, z: -49, id: 't1', turn: 0.42 }, { x: -176, z: -52, id: 't2', turn: 0.35 }];

function tower(W, { x: cx, z: cz, id, turn }) {
  const y0 = Math.min(...[0, 1, 2, 3].map(i => W.plan.landHeight(cx + Math.cos(i * TAU / 4) * 21, cz + Math.sin(i * TAU / 4) * 21)));
  const w = new EmberWorks(W, `works-tower-${id}`, { cell: 1000 }), seg = kit.lite ? 40 : 88;
  w.at(cx, y0, cz, 0, () => {
    // The basin, and the water in it.
    w.lathe('concrete', [[22.6, -2.5], [22.6, 0.2], [21.9, 0.2], [21.9, 1.7], [21.4, 1.7], [21.4, 0.3], [0, 0.3]], seg, [0, 0, 0]);
    w.cyl('pool', 21.4, 21.4, 0.05, 48, [0, 1.15, 0], { solid: false });
    // Raking columns, crossing, on plinths.
    const N = 40, foot = 20.7, head = radius(FOOT) - 0.05;
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU;
      for (const s of [-1, 1]) { const b = a + s * TAU / N * 0.5; w.rod('tower', [Math.cos(a) * foot, 0.4, Math.sin(a) * foot], [Math.cos(b) * head, FOOT + 0.2, Math.sin(b) * head], 0.3, 10, { solid: s > 0 }); }
      w.cyl('concrete', 0.62, 0.8, 1.7, 10, [Math.cos(a) * foot, 0.95, Math.sin(a) * foot], { bevel: 0.05, solid: false });
    }
    // The packing the water falls through: slats, tier on tier, and the dark behind them.
    for (let k = 0; k < 7; k++) w.lathe('timber', [[18.2, 1.7 + k * 0.62], [18.7, 1.86 + k * 0.62], [18.7, 1.92 + k * 0.62], [18.2, 1.76 + k * 0.62]], 48, [0, 0, 0], { solid: false });
    w.cyl('towerIn', 17.9, 17.9, 5.2, 40, [0, 3.2, 0], { open: true, solid: false });
    // The shell, lift by lift: concrete, and two painted bands at its throat.
    const cuts = [[FOOT, 45, 'tower', 16], [45, 48.4, 'redP', 2], [48.4, 51.8, 'whiteP', 2], [51.8, 55.2, 'redP', 2], [55.2, H, 'tower', 2]];
    for (const [a, b, key, n] of cuts) w.lathe(key, Array.from({ length: n + 1 }, (_, i) => { const y = mix(a, b, i / n); return [radius(y), y]; }), seg, [0, 0, 0], { solid: false });
    w.lathe('towerIn', Array.from({ length: 13 }, (_, i) => { const y = mix(H, FOOT, i / 12); return [radius(y) - 0.32, y]; }), 48, [0, 0, 0], { solid: false });
    w.lathe('tower', [[head + 0.5, FOOT - 0.5], [head + 0.55, FOOT + 0.6], [radius(FOOT + 1.2), FOOT + 1.2]], seg, [0, 0, 0], { solid: false });
    w.lathe('tower', [[head - 0.6, FOOT - 0.5], [head + 0.5, FOOT - 0.5]], seg, [0, 0, 0], { solid: false });
    // Lift joints: where each day's pour stopped.
    for (let y = FOOT + 3.2; y < 44; y += 3.2) w.cyl('tower', radius(y) + 0.045, radius(y) + 0.045, 0.1, seg, [0, y, 0], { open: true, solid: false });
    // Wind ribs: they trip the gale so that it does not pull the shell in at its flanks.
    const ribs = kit.lite ? 24 : 64, rows = 18;
    for (let i = 0; i < ribs; i++) {
      const a = (i + 0.5) / ribs * TAU, half = 0.085, out = 0.2, grid = [];
      for (let j = 0; j <= rows; j++) { const y = mix(FOOT + 1.2, 44.8, j / rows), r = radius(y); grid.push([[-half, 0], [-half, out], [half, out], [half, 0]].map(([t, o]) => [Math.cos(a) * (r + o) - Math.sin(a) * t, y, Math.sin(a) * (r + o) + Math.cos(a) * t])); }
      const g = sheet(grid).toNonIndexed(); g.computeVertexNormals();
      w.geo('tower', g, null, { solid: false });
    }
    // The cornice walk, its rail, and what hangs from it.
    const R = radius(H);
    w.lathe('tower', [[R - 0.3, H - 0.05], [R - 0.3, H + 0.25], [R + 1.35, H + 0.25], [R + 1.35, H], [R + 0.9, H - 0.25], [R, H - 1.1]], seg, [0, 0, 0], { solid: false });
    const ring = Array.from({ length: 36 }, (_, i) => { const a = i / 36 * TAU; return [Math.cos(a) * (R + 1.22), H + 0.25, Math.sin(a) * (R + 1.22)]; });
    w.rail('galv', ring, { close: true, step: 3, r: 0.035 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; w.cyl('darkSteel', 0.12, 0.16, 0.5, 8, [Math.cos(a) * (R + 1.2), H + 1.55, Math.sin(a) * (R + 1.2)], { solid: false }); w.cyl('gearRed', 0.17, 0.2, 0.34, 10, [Math.cos(a) * (R + 1.2), H + 1.95, Math.sin(a) * (R + 1.2)], { solid: false }); }
    // Four lightning conductors, strapped down the shell.
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 1.1; w.run('copper', Array.from({ length: 15 }, (_, j) => { const y = mix(0.2, H + 1.4, j / 14), r = radius(Math.min(H, Math.max(FOOT, y))) + 0.23; return [Math.cos(a) * r, y, Math.sin(a) * r]; }), 0.03, 4); }
    // The ladder up the shell, in its cage, with a rest every ten metres.
    const la = turn + 0.42, ca = Math.cos(la), sa = Math.sin(la), P = (y, o, t) => { const r = radius(Math.max(FOOT, y)) + o; return [ca * r - sa * t, y, sa * r + ca * t]; }, up = n => Array.from({ length: n + 1 }, (_, i) => mix(1.2, H + 0.3, i / n));
    for (const t of [-0.24, 0.24]) w.run('galv', up(16).map(y => P(y, 0.42, t)), 0.035, 5);
    for (let y = 1.6; y < H; y += kit.lite ? 1.6 : 0.4) w.bar('galv', P(y, 0.42, -0.24), P(y, 0.42, 0.24), 0.018, 4);
    for (let y = 4; y < H; y += 1.3) { const n = 7; w.run('galv', Array.from({ length: n + 1 }, (_, i) => { const q = i / n * Math.PI; return P(y, 0.42 + Math.sin(q) * 0.78, -Math.cos(q) * 0.42); }), 0.016, 4); }
    for (const q of [0.6, Math.PI / 2, Math.PI - 0.6]) w.run('galv', up(16).filter(y => y > 4).map(y => P(y, 0.42 + Math.sin(q) * 0.78, -Math.cos(q) * 0.42)), 0.016, 4);
    for (let y = 10; y < 50; y += 10) { const a = P(y, 0, -1.1), b = P(y, 1.4, -1.1), c = P(y, 1.4, 1.1), d = P(y, 0, 1.1); w.skin('perf', 1, 1, (u, v) => (v ? (u ? c : b) : (u ? d : a)), {}); w.skin('perf', 1, 1, (u, v) => (v ? (u ? c : b) : (u ? d : a)), { flip: true }); w.rail('galv', [a, b, c, d], { step: 1.4 }); }
    // Its number, painted on the side the plant sees.
    w.decal(id, (u, v) => { const y = 27 + v * 9.5, a = -turn - (u - 0.5) * 9 / radius(y), r = radius(y) + 0.24; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, 14, 6);
  });
  return { g: w.done(), y0 };
}

export function buildTowers(W) {
  const groups = [], vents = [];
  for (const t of TOWERS) {
    const { g, y0 } = tower(W, t);
    groups.push(g);
    vents.push({ x: t.x, y: y0 + H - 1, z: t.z, size: 11, rise: 150, life: 46, rate: 1.5, tint: 0.85, alpha: 0.34, lean: 0.9 }, { x: t.x + 2, y: y0 + H + 6, z: t.z, size: 17, rise: 190, life: 60, rate: 1.1, tint: 0.8, alpha: 0.24, lean: 1.1 });
  }

  // The pump house: brick piers and panels, a sheet roof on trusses, three pumps' worth of mains out of its west wall.
  const p = new EmberWorks(W, 'works-pumphouse'), y = W.plan.landHeight(-93, -51), X0 = -98.5, X1 = -88.5, Z0 = -60, Z1 = -42, E = 5.4, RID = 7.6;
  p.at(0, y, 0, 0, () => {
    p.span('concrete', X0 - 0.4, X1 + 0.4, -1.4, 0.35, Z0 - 0.4, Z1 + 0.4, { c: 0.04 });
    for (const [a, b, c, d] of [[X0, X0 + 0.3, Z0, Z1], [X1 - 0.3, X1, Z0, Z1], [X0 + 0.3, X1 - 0.3, Z0, Z0 + 0.3], [X0 + 0.3, X1 - 0.3, Z1 - 0.3, Z1]]) p.span('brick', a, b, 0.35, E, c, d, {});
    for (const s of [Z0, Z1 - 0.3]) p.slab('brick', [[X0, E], [X1, E], [(X0 + X1) / 2, RID]], 0.3, [0, 0, s + 0.15]);
    for (let i = 0; i <= 5; i++) { const z = mix(Z0 + 0.3, Z1 - 0.3, i / 5); for (const [x, s] of [[X0, -1], [X1, 1]]) p.box('brick', [0.22, E - 0.35, 0.55], [x + s * 0.1, (E + 0.35) / 2, z], { solid: false }); }
    const half = (X1 - X0) / 2 + 0.5, pitch = Math.atan2(RID - E, (X1 - X0) / 2), L = half / Math.cos(pitch), mid = (X0 + X1) / 2;
    for (const s of [-1, 1]) p.box('roofSheet', [L, 0.07, Z1 - Z0 + 1], [mid + s * half / 2, RID + 0.1 - half / 2 * Math.tan(pitch), (Z0 + Z1) / 2], { rot: [0, 0, -s * pitch], solid: s > 0 });
    p.span('galv', mid - 0.2, mid + 0.2, RID + 0.08, RID + 0.2, Z0 - 0.5, Z1 + 0.5, { solid: false });
    // A louvred lantern along the ridge, windows between the piers, the big door.
    p.span('livery', mid - 0.8, mid + 0.8, RID - 0.1, RID + 0.8, Z0 + 3, Z1 - 3, {}); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) p.box('galv', [0.24, 0.03, Z1 - Z0 - 6.4], [mid + s * 0.86, RID + 0.16 + i * 0.17, (Z0 + Z1) / 2], { rot: [0, 0, s * 0.7], solid: false });
    p.box('roofSheet', [2.2, 0.06, Z1 - Z0 - 5.6], [mid, RID + 0.84, (Z0 + Z1) / 2], { solid: false });
    for (let i = 0; i < 5; i++) { const z = mix(Z0 + 0.3, Z1 - 0.3, (i + 0.5) / 5); p.window(X1 + 0.01, 3.1, z, Math.PI / 2, 1.7, 2.1, { frame: 'greenP', nx: 4, ny: 4, hood: false }); }
    p.span('greenP', mid - 1.7, mid + 1.7, 0.35, 4, Z1 - 0.02, Z1 + 0.08, { solid: false }); for (let i = 0; i < 9; i++) p.box('darkSteel', [3.4, 0.03, 0.03], [mid, 0.6 + i * 0.4, Z1 + 0.09], { solid: false });
    p.sign('cool', 2.6, [mid, 4.55, Z1 + 0.06], 0);
    // Mains: three out to the first tower, two round its south side to the second.
    for (const [z, r] of [[-56, 0.75], [-51, 0.75], [-46, 0.75]]) {
      p.pipe('greenP', [[X0 + 0.2, 1.7, z], [-103.4, 1.7, z], [-103.4, 4.1, z], [-112, 4.1, mix(z, -49, 0.35)]], r, { every: 3, ends: false, solid: false });
      p.rod('greenP', [X0, 1.7, z], [-103.4, 1.7, z], r - 0.02, 16);
      p.valve([-100.8, 1.7, z], [1, 0, 0], r, { motor: true, key: 'greyP' });
      p.shoe([-102.6, 1.7, z], r, Math.PI / 2, { foot: -0.4 });
    }
    // One main to the second tower: up on to the terrace, along its lip, down again and in between the two basins.
    { const r = 0.75, h = x => W.plan.landHeight(x, -24.9) - y + 1.25, x = -152.1, G = z => W.plan.landHeight(x, z) - y + 1.3;
      p.pipe('greenP', [[-93.2, 1.3, Z1 - 0.1], [-93.2, 1.3, -33], [-93.2, h(-93.2), -26.4], [-93.2, h(-93.2), -24.9], [-120, h(-120), -24.9], [x, h(x), -24.9], [x, h(x), -26.6], [x, G(-36), -34], [x, G(-46), -46]], r, { every: 6 });
      p.pipe('greenP', [[x, G(-46), -46], [x, G(-46), -49], [-161, G(-46) + 2.4, -50]], r, { solid: false });
      for (let q = -98; q > -150; q -= 7) p.shoe([q, q > -120 ? mix(h(-93.2), h(-120), (q + 93.2) / -26.8) : mix(h(-120), h(x), (q + 120) / (x + 120)), -24.9], r, Math.PI / 2); p.valve([-104, mix(h(-93.2), h(-120), 0.4), -24.9], [1, 0, 0], r, { motor: true, key: 'greyP' }); }
    // To and from the cooling cells by the hall.
    p.pipe('greenP', [[X1 - 0.2, 1.2, -48], [-70, 1.2, -48], [-70, 1.2, -36], [-53.5, 1.2, -36]], 0.5, { every: 6 });
    p.pipe('greenP', [[X1 - 0.2, 1.2, -50], [-68, 1.2, -50], [-68, 1.2, -38], [-53.5, 1.2, -38]], 0.5, { every: 6 });
    for (const x of [-84, -77]) p.at(0, 0, 0, 0, () => { p.shoe([x, 1.2, -48], 0.5, Math.PI / 2, { w: 1.1 }); p.shoe([x, 1.2, -50], 0.5, Math.PI / 2, { w: 1.1 }); });
    for (const x of [-64, -58]) { p.shoe([x, 1.2, -36], 0.5, Math.PI / 2, { w: 1.1 }); p.shoe([x, 1.2, -38], 0.5, Math.PI / 2, { w: 1.1 }); }
  });
  groups.push(p.done());
  return { groups, vents };
}
