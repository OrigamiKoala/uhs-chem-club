/**
 * ember/works/outfit.js — what the walk goes past: the galleries' fronts, the turbine hall's outside, the pipes along the retaining walls, the
 * overlook's edge, the deck underfoot, and the crew's vehicles on the rim.
 *
 * Over the road nothing hangs lower than 4 m; on it nothing stands but what is collided (`colliders`).
 */

import { EmberWorks, TAU, mix, kit } from './kit.js';
import { ROOMS, LEVEL, ARENA } from '../caldera-plan.js';

const room = i => ROOMS[i - 1];

/** A canopy over a door: channel frame, chequer top, two tie rods, a lamp under it, the unit's plate on its nose. */
function canopy(w, x0, x1, y, z, out, id, { key = 'darkSteel', top = 'chequer', ties = true } = {}) {
  const n = Math.max(2, Math.round((x1 - x0) / 1.6)), c = (x0 + x1) / 2;
  for (let i = 0; i <= n; i++) w.joist(key, [mix(x0, x1, i / n), y, z], [mix(x0, x1, i / n), y - 0.12, z - out], 0.16, 0.09, 0.012, { solid: false });
  w.joist(key, [x0 - 0.08, y - 0.12, z - out], [x1 + 0.08, y - 0.12, z - out], 0.24, 0.1); w.joist(key, [x0 - 0.08, y, z - 0.05], [x1 + 0.08, y, z - 0.05], 0.22, 0.1, 0.014, { solid: false });
  w.box(top, [x1 - x0 + 0.3, 0.03, out + 0.16], [c, y + 0.05, z - out / 2], { rot: [-0.12 / out, 0, 0] });
  if (ties) for (const x of [x0 + 0.1, x1 - 0.1]) { w.bar('darkSteel', [x, y + 0.02, z - out + 0.12], [x, y + 1.05, z - 0.04], 0.018, 6); w.box('darkSteel', [0.2, 0.2, 0.03], [x, y + 1.05, z - 0.02], { solid: false }); }
  if (id) w.sign(id, 1.7, [c, y + 0.36, z - out - 0.02], Math.PI, { back: 'steel' });
  w.bulkhead(c, y - 0.26, z - 0.02, Math.PI);
}
/** Rock bolts: a square plate, a dome washer and a nut, on the pattern a drilled face has; mesh pinned under them. */
function bolts(w, x0, x1, y0, y1, z, step = 1.25) {
  if (x1 - x0 < 0.6) return;
  w.skin('mesh', 1, 1, (u, v) => [mix(x1, x0, u), mix(y0, y1, v), z - 0.05], {});
  let k = 0; for (let y = y0 + 0.4; y < y1; y += step, k++) for (let x = x0 + 0.35 + (k % 2) * step / 2; x < x1 - 0.15; x += step) { w.box('rusted', [0.2, 0.2, 0.02], [x, y, z - 0.07], { rot: [0, 0, 0.3 * ((k * 7 + Math.round(x)) % 3 - 1)], solid: false }); w.cyl('darkSteel', 0.03, 0.055, 0.05, 6, [x, y, z - 0.1], { rot: [-Math.PI / 2, 0, 0], solid: false }); }
}
/** A downpipe with its hopper head and shoe. */
function down(w, x, y0, y1, z, r = 0.06) { w.pipe('galv', [[x, y1, z - 0.12], [x, y0 + 0.2, z - 0.12], [x, y0 + 0.06, z - 0.3]], r, { bend: 0.12 }); w.slab('galv', [[-0.1, 0], [0.1, 0], [0.18, 0.26], [-0.18, 0.26]], 0.22, [x, y1, z - 0.13], { solid: false }); for (let y = y0 + 1; y < y1; y += 1.4) w.band('darkSteel', [x, y, z - 0.12], [0, 1, 0], r, 0.05); }

function fronts(W) {
  const w = new EmberWorks(W, 'works-fronts', { cell: 70 }), vents = [], colliders = [], F = rm => ({ y: rm.floor, z: rm.rect.minZ - 0.6, x0: rm.rect.minX - 0.6, x1: rm.rect.maxX + 0.6, d: rm.door, b: rm.bay, t: rm.floor + rm.top + 0.45 });
  const post = (x, z, r = 0.22) => colliders.push({ x, z, radius: r });
  { // 1. The wellhead gallery: rock held back with bolts and steel sets, two lagged mains climbing out of it.
    const f = F(room(1)); bolts(w, f.x0 + 1.9, f.d[0] - 1.0, f.y + 0.6, f.t - 0.3, f.z); bolts(w, f.d[1] + 1.0, f.x1 - 0.1, f.y + 0.6, f.t - 0.3, f.z);
    canopy(w, f.d[0] + 0.1, f.d[1] - 0.1, f.y + 4.55, f.z - 0.1, 2.0, 'c1');
    for (const [x, r] of [[-11.9, 0.2], [-11.3, 0.13]]) { w.pipe('lagging', [[x, f.y + 0.02, f.z - 0.26], [x, f.t + 0.5, f.z - 0.26], [x, f.t + 0.5, f.z + 1.6], [x, f.t - 0.6, f.z + 1.6]], r, { every: 1.5, lap: 'galv' }); post(x, f.z - 0.26, 0.3); w.cyl('concrete', r + 0.1, r + 0.14, 0.16, 16, [x, f.y + 0.08, f.z - 0.26], { solid: false }); } w.valve([-11.9, f.y + 1.3, f.z - 0.26], [0, 1, 0], 0.2, { up: [0, 0, -1], key: 'redP' }); w.gauge([-11.3, f.y + 1.75, f.z - 0.42], [0, 0, -1], 0.1);
    down(w, 2.35, f.y, f.t - 0.2, f.z);
  }
  { // 2. The spring gallery: a copper cowl over it, salts run down its face.
    const f = F(room(2)); canopy(w, f.d[0] + 0.05, f.d[1] - 0.05, f.y + 4.5, f.z - 0.1, 1.7, 'c2', { key: 'timber', top: 'copper' }); canopy(w, f.b[0], f.b[1], f.y + 4.62, f.z - 0.1, 1.2, null, { key: 'timber', top: 'copper' });
    const cx = 33, cz = 49, y = Math.max(f.t, w.land(cx, cz)); w.lathe('concrete', [[1.7, -1], [1.7, 0.5], [1.3, 0.62]], 28, [cx, y, cz]); w.lathe('copper', [[1.25, 0.4], [1.25, 2.6], [1.7, 2.8]], 28, [cx, y, cz]); w.lathe('copper', [[2.0, 3.1], [2.05, 3.2], [1.4, 3.8], [0.4, 4.4], [0.12, 5.1], [0, 5.15]], 28, [cx, y, cz]); w.lathe('copper', [[0.3, 4.3], [1.4, 3.7], [2.0, 3.1]].reverse().map(([a, b]) => [a - 0.02, b - 0.03]).reverse(), 28, [cx, y, cz], { solid: false }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; w.bar('copper', [cx + Math.cos(a) * 1.3, y + 2.6, cz + Math.sin(a) * 1.3], [cx + Math.cos(a) * 1.75, y + 3.25, cz + Math.sin(a) * 1.75], 0.03, 5); }
    for (const h of [0.9, 1.6, 2.3]) w.cyl('copper', 1.28, 1.28, 0.08, 28, [cx, y + h, cz], { open: true, solid: false }); vents.push({ x: cx, y: y + 3.2, z: cz, size: 1.5, rise: 18, life: 13, rate: 0.8, alpha: 0.34 });
  }
  { // 3. The boiler house: brick arch over the door, iron tie plates, the chimney.
    const f = F(room(3)), c = (f.d[0] + f.d[1]) / 2, n = 17, RR = 3.2; for (let i = 0; i < n; i++) { const a = Math.PI * (0.13 + 0.74 * i / (n - 1)); w.within([c - Math.cos(a) * RR, f.y + 2.4 + Math.sin(a) * RR, f.z - 0.26], () => w.box(i % 4 ? 'brick' : 'concrete', i % 4 ? [0.5, 0.62, 0.5] : [0.52, 0.76, 0.6], [0, 0, 0], { c: 0.012, solid: false }), [0, 0, Math.PI / 2 - a]); }
    for (const x of [f.x0 + 1.1, f.x0 + 2.6, f.x1 - 2.6, f.x1 - 1.1]) for (const y of [1.7, 3.9]) { w.within([x, f.y + y, f.z - 0.05], () => { for (const s of [-1, 1]) w.box('rusted', [0.62, 0.09, 0.04], [0, 0, 0], { rot: [0, 0, s * Math.PI / 4], solid: false }); w.cyl('rusted', 0.06, 0.06, 0.08, 6, [0, 0, -0.03], { rot: [Math.PI / 2, 0, 0], solid: false }); }); }
    w.sign('c3', 1.7, [c, f.t + 0.34, f.z - 0.5], Math.PI); for (const [p, q] of [[f.x0 + 0.02, c - 2.2], [c + 2.2, f.x1 - 0.02]]) w.box('concrete', [q - p, 0.2, 0.3], [(p + q) / 2, f.y + 4.8, f.z - 0.05], { c: 0.02, solid: false }); for (const s of [-1, 1]) { w.box('concrete', [0.78, 0.34, 0.56], [c + s * 2.98, f.y + 3.32, f.z - 0.26], { c: 0.02, solid: false }); w.bulkhead(c + s * 3.7, f.y + 3.0, f.z, Math.PI); }
    const x = 54.6, z = 28.2, g = w.land(x, z); w.at(x, g, z, 0, () => { w.span('brick', -1.5, 1.5, -0.8, 1.6, -1.5, 1.5, {}); w.span('concrete', -1.62, 1.62, 1.6, 1.78, -1.62, 1.62, { c: 0.03 }); const h = 15, r = q => mix(1.16, 0.72, q); w.lathe('brick', Array.from({ length: 9 }, (_, i) => [r(i / 8), 1.78 + i / 8 * h]), 28, [0, 0, 0]); w.lathe('brick', [[0.74, h + 1.7], [0.98, h + 2.0], [0.98, h + 2.35], [0.8, h + 2.6], [0.58, h + 2.6], [0.55, h + 1.8]], 28, [0, 0, 0], { solid: false }); w.cyl('blackP', 0.56, 0.56, 0.02, 20, [0, h + 2.2, 0], { solid: false }); for (let i = 1; i < 7; i++) { const q = i / 7; w.cyl('rusted', r(q) + 0.02, r(q) + 0.02, 0.09, 28, [0, 1.78 + q * h, 0], { open: true, solid: false }); } w.ladder('galv', 0, 0.2, h + 1.9, 1.3, 0, { off: 0.12 }); w.bar('copper', [0.6, h + 2.5, -0.5], [0.6, h + 3.9, -0.5], 0.02, 5); }); vents.push({ x, y: g + 17.6, z, size: 1.0, rise: 34, life: 18, rate: 0.7, tint: 0.45, alpha: 0.24, lean: 0.9 });
  }
  { // 4. The coil under the overhang: its fume main out of the rock, up to a fan and a stack.
    const f = F(room(4)); canopy(w, f.d[0] + 0.3, f.d[1] - 0.3, f.y + 4.7, f.z - 0.1, 2.2, 'c4'); bolts(w, f.x0 + 0.2, f.d[0] - 0.1, f.y + 0.6, f.t - 0.3, f.z); bolts(w, f.d[1] + 0.1, f.x1 - 0.2, f.y + 0.6, f.t - 0.3, f.z);
    const x = 11.6, g = w.land(x, 21.6), D = 0.42; w.pipe('galv', [[x, f.y + 3.9, f.z + 0.3], [x, f.y + 3.9, f.z - 0.62], [x, g + 1.5, f.z - 0.62], [x, g + 1.5, 21.2]], D, { every: 0.8, bend: 0.75 }); w.flange([x, f.y + 3.9, f.z - 0.04], [0, 0, 1], D);
    w.at(x, g, 22.2, 0, () => { w.span('concrete', -1.5, 1.5, -0.9, 0.3, -1.1, 1.3, { c: 0.03 }); const P = Array.from({ length: 27 }, (_, i) => { const a = i / 26 * TAU * 0.92, r = 0.72 + i / 26 * 0.62; return [Math.cos(a) * r, 1.5 + Math.sin(a) * r]; }); w.slab('orangeP', P, 0.62, [0, 0, 0]); for (const s of [-0.33, 0.33]) w.slab('darkSteel', P.map(([a, b]) => [a * 1.05, 1.5 + (b - 1.5) * 1.05]), 0.03, [0, 0, s], { solid: false }); w.cyl('blueP', 0.3, 0.3, 0.8, 18, [0, 1.5, 0.95], { rot: [Math.PI / 2, 0, 0] }); w.box('darkSteel', [0.7, 0.95, 0.7], [0, 0.72, 0.95], {}); w.cyl('galv', 0.42, 0.42, 6.4, 22, [1.02, 4.8, 0], {}); for (const h of [2.6, 4.4, 6.2]) w.flange([1.02, h, 0], [0, 1, 0], 0.42); w.lathe('galv', [[0.42, 8], [0.62, 8.3], [0.62, 8.34], [0, 8.75]], 20, [1.02, 0.2, 0], { solid: false }); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; w.stay('steel', [1.02 + Math.cos(a) * 2.2, w.land(1.02 + Math.cos(a) * 2.2, Math.sin(a) * 2.2) + 0.05, Math.sin(a) * 2.2], [1.02 + Math.cos(a) * 0.42, 6.2, Math.sin(a) * 0.42], 0.01); } });
    vents.push({ x: x + 1.02, y: g + 8.9, z: 22.2, size: 0.8, rise: 22, life: 14, rate: 0.7, tint: 0.92, alpha: 0.3 });
  }
  { // 5. The pipe gallery: four mains out through the wall, over the parapet and away.
    const f = F(room(5)); canopy(w, f.d[0] + 0.2, f.d[1] - 0.2, f.y + 4.6, f.z - 0.1, 2.0, 'c5');
    for (const [i, [key, r]] of [['lagging', 0.24], ['greenP', 0.17], ['redP', 0.12], ['lagging', 0.2]].entries()) { const x = -35.7 + i * 0.75; w.pipe(key, [[x, f.y + 2.9 + i * 0.12, f.z + 0.3], [x, f.y + 2.9 + i * 0.12, f.z - 0.42], [x, f.t + 0.7, f.z - 0.42], [x, f.t + 0.7, f.z + 3.2 + i * 0.6], [x, f.t - 0.5, f.z + 3.2 + i * 0.6]], r, { every: 1.6, lap: key === 'lagging' ? 'galv' : null }); w.flange([x, f.y + 2.9 + i * 0.12, f.z - 0.05], [0, 0, 1], r); } w.beam('darkSteel', [-36.2, f.y + 4.7, f.z - 0.68], [-32.9, f.y + 4.7, f.z - 0.68], [0.08, 0.12], { solid: false }); w.sign('brine', 0.9, [-34.6, f.y + 5.3, f.z - 0.7], Math.PI);
    down(w, -21.6, f.y, f.t - 0.2, f.z);
  }
  { // 6. The silencer house: two drums on its roof with their crowns, baffles down its front.
    const f = F(room(6)); canopy(w, f.d[0], f.d[1], f.y + 4.55, f.z - 0.1, 1.7, 'c6'); for (let x = f.b[0] + 0.5; x < f.b[1]; x += 0.75) w.box('concrete', [0.12, 0.7, 0.62], [x, f.t - 0.42, f.z - 0.32], { c: 0.015, solid: false });
    for (const x of [7.6, 14.2]) { const z = 1.6, y = Math.max(f.t + 0.35, w.land(x, z)); w.lathe('tower', [[1.75, -0.35], [1.75, 0.3], [1.5, 0.3], [1.5, 3.5], [1.62, 3.6], [1.62, 3.9], [1.3, 3.9], [1.3, 2.4]], 30, [x, y, z]); w.lathe('rusted', [[1.34, 3.7], [1.34, 4.7], [1.4, 4.7], [1.4, 3.7]], 28, [x, y, z], { solid: false }); w.cyl('blackP', 1.3, 1.3, 0.03, 24, [x, y + 3.0, z], { solid: false }); for (const h of [1.2, 2.5]) w.cyl('darkSteel', 1.53, 1.53, 0.1, 30, [x, y + h, z], { open: true, solid: false }); w.ladder('galv', x, y - 0.2, y + 3.9, z - 1.55, Math.PI, { off: 0.12 }); vents.push({ x, y: y + 4.6, z, size: 1.2, rise: 20, life: 13, rate: 0.7, alpha: 0.32 }); }
  }
  { // 8. The engine house: a canopy, the compressor's exhaust up its face.
    const f = F(room(8)); canopy(w, f.d[0] + 0.1, f.d[1] - 0.1, f.y + 4.55, f.z - 0.1, 1.9, null); w.pipe('lagging', [[7.0, f.y + 2.6, f.z + 0.3], [7.0, f.y + 2.6, f.z - 0.4], [7.0, f.t + 1.4, f.z - 0.4]], 0.14, { every: 1.4, lap: 'galv' }); w.flange([7.0, f.y + 2.6, f.z - 0.04], [0, 0, 1], 0.14); w.gauge([8.2, f.y + 2.1, f.z - 0.12], [0, 0, -1], 0.12);
    for (const s of [9.9, 16.5]) w.bulkhead(s, f.y + 3.4, f.z, Math.PI); down(w, 19.6, f.y, f.t - 0.2, f.z);
  }
  { // 9. The crystal store: iron tie plates in the brick, a canopy, a lamp either side of the door.
    const f = F(room(9)); canopy(w, f.d[0] + 0.05, f.d[1] - 0.05, f.y + 4.5, f.z - 0.1, 1.7, null, { key: 'timber', top: 'copper' });
    for (const x of [f.x0 + 1.0, f.x1 - 1.0]) for (const y of [1.7, 3.9]) w.within([x, f.y + y, f.z - 0.05], () => { for (const s of [-1, 1]) w.box('rusted', [0.62, 0.09, 0.04], [0, 0, 0], { rot: [0, 0, s * Math.PI / 4], solid: false }); w.cyl('rusted', 0.06, 0.06, 0.08, 6, [0, 0, -0.03], { rot: [Math.PI / 2, 0, 0], solid: false }); });
    for (const s of [31.0, 38.4]) w.bulkhead(s, f.y + 3.2, f.z, Math.PI); down(w, 28.0, f.y, f.t - 0.2, f.z);
  }
  // Along the tops of the retaining walls: pipes and a tray on saddles, a valve here and there.
  for (const [a, b, z, l, k] of [[38.9, 45.6, 42.34, 1, 1], [-25.4, -3.0, 18.34, 2, 0], [13.9, 26.9, 18.34, 2, 1], [58.9, 75.6, 18.34, 2, 0], [-55.6, -37.0, -5.66, 3, 1], [-20.7, 3.1, -5.66, 3, 0], [18.9, 33.6, -5.66, 3, 1], [47.6, 63.6, -29.66, 4, 0]]) {
    const y = LEVEL[l] + 1.3, m = Math.max(2, Math.round((b - a) / 3)); w.pipe(k ? 'lagging' : 'greenP', [[a + 0.2, y - 1.2, z + 0.12], [a + 0.2, y + 0.3, z + 0.12], [b - 0.2, y + 0.3, z + 0.12], [b - 0.2, y - 1.2, z + 0.12]], 0.11, { every: 3, lap: k ? 'galv' : null }); w.pipe('copper', [[a + 0.5, y - 0.1, z - 0.13], [a + 0.5, y + 0.2, z - 0.13], [b - 0.5, y + 0.2, z - 0.13], [b - 0.5, y - 0.1, z - 0.13]], 0.035, { bend: 0.1 });
    for (let i = 0; i <= m; i++) { const x = mix(a + 0.6, b - 0.6, i / m); w.box('darkSteel', [0.08, 0.17, 0.4], [x, y + 0.085, z], { solid: false }); w.band('darkSteel', [x, y + 0.3, z + 0.12], [1, 0, 0], 0.11, 0.05); } const v = mix(a, b, 0.62); w.valve([v, y + 0.3, z + 0.12], [1, 0, 0], 0.11, { key: 'redP' }); w.gauge([v - 1.1, y + 0.62, z + 0.0], [0, 0.2, -1], 0.08); w.bar('brass', [v - 1.1, y + 0.38, z + 0.1], [v - 1.1, y + 0.55, z + 0.03], 0.012, 5);
  }
  return { g: w.done({ phys: 'ground' }), vents, colliders };
}

/** The turbine hall from outside: true gables, a ventilator along its ridge, three stacks, a lean-to, gutters. */
function hall(W) {
  const w = new EmberWorks(W, 'works-hall', { cell: 70 }), vents = [], r = room(7).rect, x0 = r.minX - 0.6, x1 = r.maxX + 0.6, z0 = r.minZ - 0.6, z1 = r.maxZ + 0.6, T = 6.8, RG = 9.0, cz = (z0 + z1) / 2, half = (z1 - z0) / 2, pitch = Math.atan2(RG - T, half);
  for (const [x, s] of [[x0 - 0.06, -1], [x1 + 0.06, 1]]) {
    w.within([x, 0, cz], () => { w.slab('sheetR', [[-half - 0.02, T - 0.3], [half + 0.02, T - 0.3], [half + 0.02, T + 0.1], [0, RG + 0.1], [-half - 0.02, T + 0.1]], 0.06, [0, 0, 0]); for (const q of [-1, 1]) w.beam('whiteP', [q * (half + 0.35), T + 0.02, 0.05], [0, RG + 0.18, 0.05], [0.3, 0.05], { solid: false }); w.box('blackP', [2.2, 0.9, 0.05], [0, T + 0.7, 0.04], { solid: false }); for (let k = 0; k < 7; k++) w.box('whiteP', [2.2, 0.03, 0.12], [0, T + 0.32 + k * 0.125, 0.09], { rot: [0.5, 0, 0], solid: false }); }, [0, s * Math.PI / 2, 0]);
  }
  // Ridge ventilator.
  w.at((x0 + x1) / 2, RG + 0.15, cz, 0, () => { const L = 12.4; for (const s of [-1, 1]) { w.box('sheetR', [L, 0.85, 0.05], [0, 0.42, s * 0.85], {}); for (let k = 0; k < 4; k++) w.box('blackP', [L - 0.4, 0.05, 0.03], [0, 0.26 + k * 0.16, s * 0.885], { solid: false }); w.box('roofSheet', [L + 0.5, 0.05, 1.25], [0, 1.02, s * 0.56], { rot: [s * 0.3, 0, 0], solid: false }); } for (const s of [-1, 1]) w.slab('sheetR', [[-0.85, 0], [0.85, 0], [0.85, 0.85], [0, 1.2], [-0.85, 0.85]], 0.05, [s * L / 2, 0, 0], { solid: false }); });
  for (const x of [31, 36, 41]) vents.push({ x, y: RG + 1.2, z: cz, size: 0.9, rise: 14, life: 11, rate: 0.5, alpha: 0.24 });
  // Eaves' gutters and downpipes; louvred windows along the front, high; the big door's canopy; crane beam over it.
  for (const z of [z0 - 0.62, z1 + 0.62]) w.beam('galv', [x0 - 0.8, T - 0.28, z], [x1 + 0.8, T - 0.28, z], [0.16, 0.14], { solid: false });
  for (const x of [x0 + 0.3, x1 - 0.3]) w.pipe('galv', [[x, T - 0.36, z0 - 0.62], [x, T - 0.8, z0 - 0.14], [x, 0.2, z0 - 0.14], [x, 0.08, z0 - 0.32]], 0.06, { bend: 0.16 });
  canopy(w, 33.5, 38.5, 4.7, z0, 2.0, 'c7');
  for (const x of [29.2, 31.6, 40.4, 42.8]) w.window(x, 3.3, z0 - 0.03, Math.PI, 1.5, 1.6, { frame: 'greenP', nx: 3, ny: 3, glass: 'glassDark' }); for (const x of [30.4, 41.6]) w.bulkhead(x, 4.6, z0, Math.PI);
  // Three relief stacks up the north-west corner of the roof, stayed to it.
  for (const [i, x] of [29.6, 31.0, 32.4].entries()) { const z = -20.2, yb = RG - Math.abs(z - cz) / half * (RG - T), h = 6.4 - i * 0.8; w.cyl('concrete', 0.42, 0.5, 0.4, 18, [x, yb + 0.25, z], { solid: false }); w.pipe('rusted', [[x, yb, z], [x, yb + h, z]], 0.22, { every: 2, ends: false }); w.lathe('rusted', [[0.3, 0], [0.42, 0.5], [0.38, 0.5], [0.26, 0]], 18, [x, yb + h, z], { solid: false }); vents.push({ x, y: yb + h + 0.6, z, size: 0.5, rise: 16, life: 11, rate: 0.5, alpha: 0.28 }); } w.beam('darkSteel', [29.3, RG + 2.4, -20.5], [32.7, RG + 2.4, -20.5], [0.08, 0.08], { solid: false });
  // On the west wall: the lube-oil skid's lean-to, fenced from the deck by the rail.
  w.at(x0 - 0.02, 0, -21, -Math.PI / 2, () => { w.sign('fire', 1.0, [3.4, 1.9, 0.02], 0); w.box('redP', [0.9, 1.0, 0.24], [3.4, 1.2, 0.14], { c: 0.03 }); for (const [dx, key, r] of [[-4.6, 'greenP', 0.2], [-3.9, 'copper', 0.09], [-3.4, 'lagging', 0.16]]) w.pipe(key, [[dx, 0, 0.42], [dx, 5.4, 0.42], [dx, 5.4, -0.2]], r, { every: 2 }); });
  return { g: w.done({ phys: 'ground' }), vents };
}

/** The overlook: a floor plate round the Crucible, rails in the deck, and off its edge the two instrument stages over the drop. */
function overlook(W) {
  const w = new EmberWorks(W, 'works-overlook', { cell: 1000 }), g = new EmberWorks(W, 'works-deckplate', { cell: 1000, sink: false }), H = W.plan.height, [bx, , bz] = ARENA.boss;
  // The apron: chequer plate in sectors round the boss's stand, a gutter ring, a painted margin.
  const y = 0.03, N = 12, seg = kit.lite ? 2 : 5;
  for (let i = 0; i < N; i++) for (const [r0, r1, key] of [[2.4, 4.6, 'chequer'], [4.66, 6.9, 'chequer'], [7.35, 7.62, 'yellowP']]) { const a0 = i / N * TAU + 0.012, a1 = (i + 1) / N * TAU - (key === 'yellowP' ? 0.26 : 0.012); g.skin(key, seg, 1, (u, v) => { const a = mix(a0, a1, u), r = mix(r1, r0, v); return [bx + Math.sin(a) * r, H(bx, bz) + y, bz + Math.cos(a) * r]; }, {}); }
  g.skin('blackP', 60, 1, (u, v) => { const a = u * TAU, r = mix(7.26, 6.94, v); return [bx + Math.sin(a) * r, H(bx, bz) + 0.022, bz + Math.cos(a) * r]; }, {}); for (let i = 0; i < (kit.lite ? 60 : 150); i++) { const a = i / (kit.lite ? 60 : 150) * TAU; g.within([bx + Math.sin(a) * 7.1, H(bx, bz) + 0.03, bz + Math.cos(a) * 7.1], () => g.box('darkSteel', [0.03, 0.02, 0.36], [0, 0, 0], { solid: false }), [0, a, 0]); }
  // A narrow-gauge line from the hall's door out to the overlook, let into the ground.
  const T = [[36, -30.4], [36, -34], [31, -37.6], [22, -37.8], [15.6, -40.5], [14.4, -47], [14.4, -66], [14.4, -71.2]]; for (const s of [-0.38, 0.38]) { const pts = []; for (let i = 0; i < T.length; i++) { const a = T[Math.max(0, i - 1)], b = T[Math.min(T.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; pts.push([T[i][0] + nx * s, 0.012, T[i][1] + nz * s]); } g.tube('steel', pts, 0.034, 4, kit.lite ? 60 : 150); }
  // Markings on the roads.
  const mark = (id, x, z, l, W2, yaw = 0) => g.decal(id, (u, v) => { const c = Math.cos(yaw), s = Math.sin(yaw), a = (u - 0.5) * W2, b = (0.5 - v) * W2 / 4; const px = x + a * c + b * s, pz = z - a * s + b * c; return [px, W.plan.height(px, pz) + 0.02, pz]; }, 6, 2);
  mark('lvl0', 22, 62, 0, 4.4, -Math.PI / 2); mark('lvl1', -22, 50, 1, 4.4, 0); mark('lvl2', 82, 28, 2, 4.4, 0); mark('lvl3', -62, 4, 3, 4.4, Math.PI); mark('lvl4', 70, -34, 4, 4.4, 0); mark('muster', 48, 70, 0, 3.2, Math.PI);
  // The stages: a steel floor on brackets off the edge, what looks at the lake standing on it.
  for (const [cx, side] of [[-16, -1], [10, 1]]) {
    w.at(cx, 0, 0, 0, () => {
      const z0 = -76.6, z1 = -72.5; w.deck(-4.4, 4.4, z0, z1, 0.0); w.rail('yellowP', [[-4.36, 0.02, z1], [-4.36, 0.02, z0 + 0.04], [4.36, 0.02, z0 + 0.04], [4.36, 0.02, z1]], { toe: 'yellowP' }); for (const x of [-3.8, 0, 3.8]) { w.joist('darkSteel', [x, -0.28, z1 + 0.2], [x, -0.28, z0], 0.3, 0.18); w.beam('darkSteel', [x, -0.4, z0 + 0.5], [x, -4.2, z1 - 0.1], [0.2, 0.2]); w.box('concrete', [0.8, 1.4, 1.0], [x, -4.1, z1 + 0.3], { c: 0.04, solid: false }); }
      // Radiometer on its yoke; a camera in a heat jacket; a jib with a sampling lance; the winch.
      w.at(-side * 2.6, 0.02, -75.2, Math.PI, () => { w.cyl('greyP', 0.2, 0.3, 1.2, 18, [0, 0.6, 0], { bevel: 0.03 }); for (const s of [-1, 1]) w.box('greyP', [0.09, 0.9, 0.26], [s * 0.42, 1.55, 0], { c: 0.02 }); w.box('greyP', [0.95, 0.12, 0.3], [0, 1.2, 0], { c: 0.02, solid: false }); w.within([0, 1.8, 0], () => { w.lathe('whiteP', [[0.06, -0.3], [0.28, -0.16], [0.5, 0.16], [0.53, 0.16], [0.3, -0.2], [0.1, -0.36]], 28, [0, 0, 0], { solid: false }); w.lathe('whiteP', [[0.5, 0.16], [0.28, -0.14], [0, -0.22]], 28, [0, 0, 0], { solid: false }); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; w.bar('darkSteel', [Math.cos(a) * 0.48, 0.16, Math.sin(a) * 0.48], [0, 0.6, 0], 0.012, 4); } w.cyl('blackP', 0.07, 0.07, 0.16, 12, [0, 0.6, 0], { solid: false }); w.cyl('greyP', 0.16, 0.16, 0.36, 14, [0, -0.4, 0], { solid: false }); }, [1.35, 0, 0]); });
      w.at(side * 2.9, 0.02, -74.9, side * 0.35, () => { w.cyl('orangeP', 0.17, 0.2, 3.4, 18, [0, 1.7, 0], { bevel: 0.02 }); w.flange([0, 0.05, 0], [0, 1, 0], 0.2); w.joist('orangeP', [0, 3.3, 0.5], [0, 3.3, -4.4], 0.24, 0.14); w.bar('darkSteel', [0, 4.3, 0], [0, 3.4, -4.1], 0.02, 5); w.bar('darkSteel', [0, 4.3, 0], [0, 3.4, 0.45], 0.02, 5); w.cyl('orangeP', 0.08, 0.1, 1.0, 12, [0, 3.85, 0], { solid: false }); w.cyl('gearDark', 0.16, 0.16, 0.5, 16, [0, 1.3, 0.34], { rot: [0, 0, Math.PI / 2] }); w.box('blueP', [0.4, 0.3, 0.3], [0.42, 1.3, 0.34], { c: 0.03, solid: false }); w.bar('cable', [0, 3.18, -4.2], [0, -4.4, -4.2], 0.01, 4); w.cyl('steel', 0.05, 0.03, 1.6, 10, [0, -5.2, -4.2], {}); w.cyl('terracotta', 0.12, 0.1, 0.34, 12, [0, -4.5, -4.2], { solid: false }); });
      w.at(0, 0.02, -75.9, Math.PI, () => { for (const x of [-0.7, 0.7]) w.beam('darkSteel', [x, 0, 0], [x, 1.0, 0], [0.07, 0.07]); w.within([0, 1.12, 0], () => { w.box('greyP', [1.7, 0.06, 0.6], [0, 0, 0], { c: 0.01 }); w.box('blackP', [1.5, 0.02, 0.42], [0, 0.036, 0], { solid: false }); for (let k = 0; k < 4; k++) w.cyl('brass', 0.075, 0.075, 0.03, 16, [-0.54 + k * 0.36, 0.06, 0], { solid: false }); }, [0.5, 0, 0]); });
    });
  }
  // Floodlight masts at the overlook's four corners.
  for (const [x, z] of [[-26.4, -73.6], [22.6, -73.6], [-27.6, -35.4], [22.8, -46]]) { const y0 = w.land(x, z); w.at(x, y0, z, Math.atan2(-x, -52 - z), () => { w.span('concrete', -0.8, 0.8, -1.4, 0.35, -0.8, 0.8, { c: 0.04 }); const h = 13 - Math.min(0, y0); w.lattice('galv', [0, 0.35, 0], [0, h, 0], 0.9, 0.45, { chord: 0.06, brace: 0.018 }); w.deck(-1.0, 1.0, -0.6, 0.6, h, { t: 0.04 }); w.rail('yellowP', [[-1, h, -0.58], [1, h, -0.58], [1, h, 0.58], [-1, h, 0.58]], { close: true, step: 1 }); for (const s of [-0.72, 0, 0.72]) w.within([s, h + 0.45, 0.72], () => { w.box('greyP', [0.56, 0.44, 0.26], [0, 0, 0], { c: 0.04, solid: false }); w.box('glassDark', [0.48, 0.36, 0.02], [0, 0, 0.14], { solid: false }); for (let k = 0; k < 6; k++) w.box('greyP', [0.02, 0.4, 0.1], [-0.2 + k * 0.08, 0, -0.17], { solid: false }); }, [0.45, s * 0.3, 0]); w.ladder('galv', 0, 0.4, h, -0.42, Math.PI, { off: 0.12 }); }); }
  return { groups: [w.done(), g.done({ phys: 'ground' })] };
}

/** On the rim: a flatbed truck with drill pipe, a pair of workshop containers under one roof, and the fuel bowser. */
function rim(W) {
  const w = new EmberWorks(W, 'works-rimyard', { cell: 90 }), colliders = [], Y = LEVEL[0];
  const tyre = (x, y, z, R, t) => { w.within([x, y, z], () => { w.lathe('rubber', [[R * 0.56, -t / 2], [R * 0.9, -t / 2], [R * 0.985, -t * 0.4], [R, -t * 0.28], [R, t * 0.28], [R * 0.985, t * 0.4], [R * 0.9, t / 2], [R * 0.56, t / 2]], 30, [0, 0, 0]); w.fine(() => { for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; w.within([Math.cos(a) * R, 0, Math.sin(a) * R], () => w.box('rubber', [0.03, t * 0.86, 0.05], [0, 0, 0], { rot: [0.35 * (i % 2 ? 1 : -1), 0, 0], solid: false }), [0, -a, 0]); } }); w.lathe('greyP', [[0, -t * 0.12], [R * 0.3, -t * 0.12], [R * 0.36, t * 0.2], [R * 0.52, t * 0.32], [R * 0.58, t * 0.42]], 20, [0, 0, 0], { solid: false }); w.lathe('greyP', [[R * 0.58, -t * 0.42], [R * 0.3, -t * 0.2], [0, -t * 0.2]], 20, [0, 0, 0], { solid: false }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; w.cyl('darkSteel', 0.022, 0.022, 0.05, 6, [Math.cos(a) * R * 0.26, -t * 0.1, Math.sin(a) * R * 0.26], { solid: false }); } }, [Math.PI / 2, 0, 0]); };
  // The truck stands nose to the west along the south wall. x forward is -x here.
  w.at(38, Y, 88.2, 0, () => {
    const RR = 0.56; for (const x of [-3.5, 1.75, 3.05]) for (const s of [-1, 1]) { tyre(x, RR, s * 1.02, RR, 0.34); } for (const x of [-3.5, 1.75, 3.05]) w.cyl('darkSteel', 0.09, 0.09, 1.9, 10, [x, RR, 0], { rot: [Math.PI / 2, 0, 0], solid: false });
    for (const s of [-0.42, 0.42]) w.beam('darkSteel', [-4.3, 0.92, s], [4.2, 0.92, s], [0.1, 0.24]);
    // Cab: a bevelled shell, glazing set in, grille, lamps, mirrors, steps, exhaust, snorkel.
    w.slab('orangeP', [[-4.55, 0.72], [-2.45, 0.72], [-2.4, 2.72], [-3.95, 2.72], [-4.5, 1.72]], 2.24, [0, 0, 0], {}); w.box('orangeP', [1.72, 0.07, 2.1], [-3.18, 2.75, 0], { c: 0.03, solid: false }); w.within([-4.245, 2.22, 0], () => w.box('glassDark', [0.03, 0.92, 1.94], [0, 0, 0], { solid: false }), [0, 0, -0.505]); for (const s of [-1, 1]) { w.slab('glassDark', [[-4.12, 1.78], [-2.95, 1.78], [-2.95, 2.55], [-3.8, 2.55]], 0.02, [0, 0, s * 1.125], { solid: false }); w.box('blackP', [0.03, 1.72, 0.02], [-2.85, 1.72, s * 1.125], { solid: false }); w.box('steel', [0.18, 0.03, 0.03], [-3.1, 1.6, s * 1.14], { solid: false }); w.bar('darkSteel', [-4.2, 2.35, s * 1.12], [-4.4, 2.3, s * 1.42], 0.016, 5); w.box('blackP', [0.05, 0.42, 0.24], [-4.4, 2.15, s * 1.42], { c: 0.01, solid: false }); w.box('blackP', [0.4, 0.05, 0.26], [-2.9, 0.5, s * 1.08], { solid: false }); w.skin('blackP', 10, 1, (u, v) => { const a = Math.PI * (0.02 + 0.96 * u); return [-3.5 + Math.cos(a) * 0.68, RR + Math.sin(a) * 0.68, s * mix(0.8, 1.24, v)]; }, { flip: s > 0 }); w.cyl('steel', 0.12, 0.12, 0.05, 18, [-4.58, 1.02, s * 0.84], { rot: [0, 0, Math.PI / 2], solid: false }); w.box('lantern', [0.03, 0.09, 0.16], [-4.57, 1.24, s * 0.86], { solid: false }); }
    w.box('blackP', [0.06, 0.52, 1.3], [-4.56, 1.28, 0], { solid: false }); for (let k = 0; k < 6; k++) w.box('steel', [0.03, 0.03, 1.24], [-4.6, 1.08 + k * 0.08, 0], { solid: false }); w.box('darkSteel', [0.24, 0.26, 2.3], [-4.7, 0.66, 0], { c: 0.04 }); w.pipe('steel', [[-2.25, 0.9, 0.95], [-2.25, 3.05, 0.95], [-2.1, 3.15, 0.95]], 0.06, {}); w.cyl('perf', 0.09, 0.09, 1.1, 14, [-2.25, 2.0, 0.95], { solid: false });
    w.cyl('greyP', 0.3, 0.3, 1.1, 20, [-1.2, 0.86, 0.98], { rot: [0, 0, Math.PI / 2] }); w.box('greyP', [0.8, 0.5, 0.42], [-1.2, 0.84, -0.98], { c: 0.03 });
    // The bed, its headboard and stakes, the pipe lashed on it.
    w.span('darkSteel', -2.15, 4.35, 1.08, 1.2, -1.16, 1.16, {}); w.span('timber', -2.15, 4.35, 1.2, 1.26, -1.14, 1.14, { solid: false }); w.span('mesh', -2.1, -2.06, 1.26, 2.5, -1.1, 1.1, { solid: false }); for (const z of [-1.1, 0, 1.1]) w.beam('darkSteel', [-2.08, 1.2, z], [-2.08, 2.55, z], [0.07, 0.07], {}); w.beam('darkSteel', [-2.08, 2.52, -1.1], [-2.08, 2.52, 1.1], [0.07, 0.07], { solid: false }); for (const x of [-0.6, 1.4, 3.6]) for (const s of [-1, 1]) w.beam('darkSteel', [x, 1.1, s * 1.12], [x, 2.15, s * 1.12], [0.07, 0.07], { solid: s > 0 });
    for (let k = 0; k < 4; k++) for (let i = 0; i < 9 - k; i++) { const z = (i - (8 - k) / 2) * 0.22, y = 1.4 + k * 0.185, j = ((i * 7 + k * 3) % 5) * 0.03; w.rod('pipeSteel', [-1.9 + j, y, z], [4.4 + j, y, z], 0.09, 9, { solid: i === 0 }); w.cyl('darkSteel', 0.115, 0.115, 0.3, 9, [4.45 + j, y, z], { rot: [0, 0, Math.PI / 2], solid: false }); } for (const x of [0.4, 2.6]) w.tube('orangeP', [[x, 1.2, -1.17], [x, 1.62, -1.1], [x, 2.08, -0.62], [x, 2.08, 0.62], [x, 1.62, 1.1], [x, 1.2, 1.17]], 0.02, 5, 30);
    for (const s of [-1, 1]) { w.box('redP', [0.03, 0.1, 0.3], [4.37, 1.0, s * 0.9], { solid: false }); w.box('blackP', [0.02, 0.5, 0.4], [3.75, 0.52, s * 1.02], { solid: false }); } w.box('blackP', [0.08, 0.16, 1.9], [4.36, 0.72, 0], { solid: false });
  }); colliders.push({ minX: 33.0, maxX: 42.8, minZ: 86.9, maxZ: 89.5 });
  // Two containers and the roof between them; a bench, a rack and a hoist in its shade.
  const box = (x, z, key) => w.at(x, Y, z, 0, () => { w.span(key, -3.0, 3.0, 0.14, 2.74, -1.2, 1.2, {}); for (const a of [-3.0, 3.0]) for (const b of [-1.2, 1.2]) { w.beam('darkSteel', [a, 0.06, b], [a, 2.8, b], [0.12, 0.12], { solid: false }); for (const h of [0.08, 2.76]) w.box('darkSteel', [0.2, 0.14, 0.18], [a, h, b], { solid: false }); } for (const s of [-1, 1]) { for (let k = 0; k < 19; k++) w.box(key, [0.16, 2.3, 0.05], [-2.76 + k * 0.307, 1.44, s * 1.205], { c: 0.02, solid: false }); for (const h of [0.18, 2.72]) w.beam('darkSteel', [-3, h, s * 1.2], [3, h, s * 1.2], [0.08, 0.1], { solid: false }); } for (const b of [-0.58, 0.58]) { w.box(key, [0.04, 2.36, 1.08], [-3.02, 1.44, b], { solid: false }); for (const q of [-0.3, 0.3]) { w.bar('steel', [-3.07, 0.3, b + q], [-3.07, 2.62, b + q], 0.018, 6); w.box('steel', [0.04, 0.05, 0.3], [-3.09, 1.2, b + q * 0.55], { solid: false }); } } });
  box(86.4, 84.2, 'blueP'); box(86.4, 78.4, 'orangeP'); colliders.push({ minX: 83.2, maxX: 89.6, minZ: 82.9, maxZ: 85.5 }, { minX: 83.2, maxX: 89.6, minZ: 77.1, maxZ: 79.7 });
  w.at(86.4, Y, 81.3, 0, () => { const n = 9, P = Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (0.12 + 0.76 * i / n); return [-Math.cos(a) * 2.95, 2.4 + Math.sin(a) * 1.95]; }); for (const x of [-2.9, -0.97, 0.97, 2.9]) w.run('galv', P.map(([z, y]) => [x, y, z]), 0.045, 7); w.skin('canvasT', 1, n, (u, v) => { const f = v * n, i = Math.min(n - 1, Math.floor(f)), q = f - i; return [mix(-3.0, 3.0, u), mix(P[i][1], P[i + 1][1], q) + 0.06, mix(P[i][0], P[i + 1][0], q)]; }, { flip: true });
    w.beam('orangeP', [-2.6, 3.72, 0], [2.6, 3.72, 0], [0.12, 0.2], { solid: false }); w.box('yellowP', [0.34, 0.3, 0.24], [0.4, 3.46, 0], { c: 0.03, solid: false }); for (const q of [-0.05, 0.05]) w.bar('darkSteel', [0.4 + q, 3.4, 0], [0.4 + q, 2.55, 0], 0.01, 4); w.lamp(-1, 3.3, 0, { intensity: 6, distance: 11 });
    w.span('timber', 0.4, 2.8, 0.84, 0.92, -1.5, -0.7, {}); for (const x of [0.5, 2.7]) for (const z of [-1.4, -0.8]) w.beam('darkSteel', [x, 0, z], [x, 0.84, z], [0.07, 0.07], {}); w.bit([0.8, 0.92, -1.1], 0.15); w.bit([1.3, 0.92, -1.15], 0.11); w.box('greyP', [0.4, 0.22, 0.24], [2.2, 1.03, -1.1], { c: 0.02, solid: false }); w.at(1.7, 0, 0.9, 0, () => { w.span('timber', -0.8, 0.8, 0, 0.14, -0.45, 0.45, {}); w.valve([0, 0.5, 0], [1, 0, 0], 0.22, { key: 'redP' }); }); }); colliders.push({ minX: 86.6, maxX: 89.4, minZ: 79.7, maxZ: 80.8 }, { minX: 87.1, maxX: 89.1, minZ: 81.6, maxZ: 82.9 });
  return { g: w.done(), colliders };
}

export function buildOutfit(W) {
  const f = fronts(W), h = hall(W), o = overlook(W), r = rim(W);
  return { groups: [f.g, h.g, ...o.groups, r.g], vents: [...f.vents, ...h.vents], colliders: [...f.colliders, ...r.colliders] };
}
