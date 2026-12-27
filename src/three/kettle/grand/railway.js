/**
 * kettle/grand/railway.js — the works line across the front of the building: a wagon turntable let into the charge road, track either way from it,
 * the works' own saddle-tank engine, and what it pulls.
 */

import { Rig, TAU, polar, mix } from './kit.js';

export const LINE = { z: 52, table: [2.4, 52], r: 2.45, east: [5.0, 48.5], west: [-0.2, -14.6], head: 0.142 };
const HEAD = LINE.head, G = 0.72;

/** Plain line from (x0, z) to (x1, z): ballast, sleepers with their chairs, bullhead rail in keys. */
export function track(A, a, b, { ballast = 'slagRock', y = 0 } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
  A.at(a[0], y, a[1], yaw, () => {
    if (ballast) A.skin(ballast, 6, Math.ceil(L / 0.5), (u, v) => { const x = (u - 0.5) * 3.1, e = Math.abs(u - 0.5) * 2; return [x + Math.sin(v * L * 3.1 + u * 9) * 0.05 * e, e > 0.9 ? -0.05 : 0.045 + Math.sin(v * L * 7.7 + u * 21) * 0.012, v * L]; }, { flip: true, tier: 0 });
    for (const s of [-1, 1]) { A.box('rusted', [0.12, 0.018, L], [s * G, 0.05, L / 2], { solid: false, tier: 0 }); A.box('rusted', [0.02, 0.06, L], [s * G, 0.085, L / 2], { solid: false, tier: 0 }); A.box('ingot', [0.066, 0.036, L], [s * G, 0.124, L / 2], { solid: false, tier: 0 }); }
    for (let z = 0.35, i = 0; z < L - 0.1; z += 0.76, i++) {
      A.box('timber', [2.42 + Math.sin(i * 7.7) * 0.08, 0.09, 0.24], [Math.sin(i * 3.7) * 0.05, 0.012, z], { rot: [0, Math.sin(i * 12.3) * 0.025, 0], c: 0.012, solid: false, tier: 0 });
      for (const s of [-1, 1]) { A.box('rusted', [0.36, 0.03, 0.17], [s * G, 0.065, z], { solid: false, tier: 1 }); for (const e of [-1, 1]) { A.box('rusted', [0.05, 0.07, 0.13], [s * G + e * 0.055, 0.1, z], { solid: false, tier: 2 }); A.bolt('rusted', [s * G + e * 0.14, 0.08, z], 0.02); } }
    }
  });
}

/** THE LINE, its turntable, its buffer stops and its lamps. */
export function buildLine(w) {
  const A = new Rig(w, 'works-line'), { z, east, west, table: [tx, tz], r } = LINE;
  track(A, [east[0], z], [east[1], z]); track(A, [west[1], z], [west[0], z]);
  // The turntable: a cast rim in the ground, a chequered disc in four quarters, two lines of rail crossing on it.
  A.lathe('oldIron', [[r + 0.02, 0.0], [r + 0.02, 0.075], [r + 0.2, 0.075], [r + 0.26, 0.0]], 48, [tx, 0, tz], { solid: false }); A.cyl('deckPlate', r, r, 0.06, 48, [tx, 0.035, tz], { solid: false });
  for (const q of [0, 1]) A.at(tx, 0, tz, q * Math.PI / 2, () => { for (const s of [-1, 1]) for (const e of [-1, 0, 1]) { const L = Math.sqrt(r * r - G * G), len = e ? L - G - 0.05 : 2 * G - 0.1, c = e ? e * (G + 0.05 + len / 2) : 0; A.box('ingot', [0.066, 0.036, len], [s * G, 0.124, c], { solid: false, tier: 0 }); A.box('rusted', [0.09, 0.05, len], [s * G, 0.082, c], { solid: false, tier: 0 }); } });
  for (let i = 0; i < 8; i++) { const [a, b] = polar(r - 0.22, (i + 0.5) / 8 * TAU); A.cyl('oldIron', 0.09, 0.09, 0.03, 12, [tx + a, 0.07, tz + b], { tier: 1 }); }
  A.cyl('oldIron', 0.24, 0.26, 0.05, 20, [tx, 0.08, tz], { solid: false }); for (let i = 0; i < 6; i++) { const [a, b] = polar(0.17, i / 6 * TAU); A.bolt('steel', [tx + a, 0.1, tz + b], 0.022); }
  A.lathe('oldIron', [[0.12, 0], [0.12, 0.1], [0.05, 0.16], [0.045, 0.7], [0.07, 0.72], [0.07, 0.78], [0.001, 0.8]], 10, [tx + 1.75, 0, tz + 2.75]);
  // The stops: old rail bent and bolted, a timber beam across with its two spring buffers, a red target.
  for (const [x, s] of [[east[1] + 0.35, -1], [west[1] - 0.35, 1]]) A.at(x, 0, z, s * Math.PI / 2, () => {
    for (const e of [-1, 1]) { A.tube('rusted', [[e * G, 0.1, 1.5], [e * G, 0.5, 0.5], [e * G, 1.05, 0.05], [e * G, 1.1, -0.15]], 0.06, 7, 14, { solid: true, tier: 0 }); A.beam('rusted', [e * G, 0.05, -1.4], [e * G, 1.05, -0.05], [0.09, 0.12], {}); A.cyl('darkSteel', 0.1, 0.13, 0.26, 14, [e * 0.86, 0.98, 0.42], { rot: [Math.PI / 2, 0, 0] }); A.cyl('steel', 0.2, 0.2, 0.05, 18, [e * 0.86, 0.98, 0.6], { rot: [Math.PI / 2, 0, 0], bevel: 0.015 }); }
    A.box('timber', [2.5, 0.36, 0.28], [0, 0.98, 0.16], { c: 0.03 }); for (const e of [-1, 1]) for (const v of [-0.08, 0.08]) A.bolt('steel', [e * G + v, 0.98 + v, 0.3], 0.035, [0, 0, 1]); A.box('paintRed', [0.7, 0.7, 0.03], [0, 1.75, 0.1], { solid: false }); A.beam('darkSteel', [0, 1.1, 0.07], [0, 2.0, 0.07], 0.05, {});
  });
  // Hand points' lever and a signal at the crossing: a lattice post, its red arm at danger, its lamp's spectacle, the wire and weight at the foot.
  const sx = -3.3, sz = 54.4; A.span('wallConcrete', sx - 0.4, sx + 0.4, -0.05, 0.25, sz - 0.4, sz + 0.4, { c: 0.03 }); A.lattice('paintCream', [sx, 0.25, sz], [sx, 6.6, sz], 0.34, 0.2, { n: 20, chord: 0.05, brace: 0.03 }); A.box('paintCream', [0.3, 0.05, 0.3], [sx, 6.62, sz], {}); A.lathe('paintCream', [[0.1, 0], [0.06, 0.1], [0.13, 0.28], [0.03, 0.5], [0.001, 0.75]], 10, [sx, 6.64, sz]);
  A.at(sx, 5.7, sz, 0, () => { A.slab('paintRed', [[0.16, -0.14], [1.5, -0.17], [1.5, 0.17], [0.16, 0.14]], 0.03, [0, 0, 0.18]); A.box('paint2', [0.16, 0.33, 0.034], [1.22, 0, 0.18], { solid: false, tier: 0 }); A.slab('oldIron', [[-0.36, -0.1], [0.2, -0.16], [0.2, 0.14], [-0.36, 0.3]], 0.03, [0, 0, 0.17], { holes: [Array.from({ length: 12 }, (_, i) => [-0.2 + Math.cos(i / 12 * TAU) * 0.09, 0.09 + Math.sin(i / 12 * TAU) * 0.09])] }); A.drum('oldIron', 0.05, 0.3, 10, [0, 0, 0.1], 'z', {}); }); A.lamp(sx - 0.22, 5.72, sz - 0.12, { s: 0.7, arm: [sx, 5.9, sz] });
  A.bar('steel', [sx + 0.17, 0.8, sz + 0.05], [sx + 0.12, 5.7, sz + 0.12], 0.012, 5, { tier: 1 }); A.beam('oldIron', [sx - 0.3, 0.8, sz + 0.2], [sx + 0.3, 0.72, sz + 0.2], [0.03, 0.05], { tier: 1 }); A.drum('oldIron', 0.13, 0.12, 14, [sx - 0.32, 0.8, sz + 0.2], 'z', { tier: 1 }); A.ladder('darkSteel', sx - 0.3, 0.2, 5.0, sz, -Math.PI / 2, { hoops: 0, w: 0.3, off: 0.14 });
  // Sleepers, chairs and rail stacked by the line for its mending.
  for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) A.box('timber', j % 2 ? [0.25, 0.13, 2.5] : [2.5, 0.13, 0.25], [43.0 + (j % 2 ? (i - 2) * 0.5 : 0), 0.08 + j * 0.14, 48.4 + (j % 2 ? 0 : (i - 2) * 0.5)], { c: 0.012, solid: i % 4 === 0 }); for (let i = 0; i < 6; i++) A.box('rusted', [5.8, 0.12, 0.07], [37.6 + Math.sin(i * 3) * 0.2, 0.1 + Math.floor(i / 3) * 0.13, 47.9 + (i % 3) * 0.16], { solid: i === 1 });
  return A.done();
}

/** A pair of wheels on an axle across x at height R over the rail: tyre and flange, disc or spokes. */
function pair(A, z, R, { spokes = 0, key = 'oldIron', gauge = G } = {}) {
  for (const s of [-1, 1]) A.within([s * (gauge + 0.0), HEAD + R, z], () => { const f = s;
    A.lathe('steel', [[R * 0.86, -0.07], [R + (f > 0 ? 0.03 : 0), -0.07], [R + (f > 0 ? 0.03 : 0), -0.045], [R, -0.03], [R, 0.03], [R + (f < 0 ? 0.03 : 0), 0.045], [R + (f < 0 ? 0.03 : 0), 0.07], [R * 0.86, 0.07], [R * 0.86, -0.07]], 30, [0, 0, 0], { solid: true, tier: 0 });
    A.cyl(key, R * 0.24, R * 0.24, 0.17, 14, [0, 0, 0], { bevel: 0.012, tier: 0 });
    if (spokes) for (let i = 0; i < spokes; i++) { const [a, b] = polar(1, i / spokes * TAU); A.beam(key, [a * R * 0.2, 0, b * R * 0.2], [a * R * 0.88, 0, b * R * 0.88], [0.05, 0.07], { solid: false, tier: 0 }); } else { A.lathe(key, [[R * 0.2, -0.05], [R * 0.6, -0.015], [R * 0.88, -0.04], [R * 0.88, 0.04], [R * 0.6, 0.015], [R * 0.2, 0.05]], 24, [0, 0, 0], { solid: false, tier: 0 }); }
  }, [0, 0, -Math.PI / 2]);
  A.rod('oldIron', [-gauge, HEAD + R, z], [gauge, HEAD + R, z], 0.07, 10);
}
/** Buffers, the draw hook and its three links on an end at `z`, looking along `s`. */
function ends(A, z, s, { beam = 'paintRed', h = 1.0, w = 2.3 } = {}) {
  A.box(beam, [w, 0.42, 0.12], [0, h, z], { c: 0.015 });
  for (const e of [-1, 1]) { A.turn('oldIron', [[0.19, 0], [0.19, 0.04], [0.13, 0.06], [0.1, 0.34], [0.12, 0.35]], 16, [e * 0.86, h, z + s * 0.06], [0, 0, s]); A.turn('steel', [[0.055, 0.3], [0.055, 0.5], [0.2, 0.52], [0.21, 0.55], [0.12, 0.575], [0.001, 0.58]], 20, [e * 0.86, h, z + s * 0.06], [0, 0, s]); for (const a of [-1, 1]) for (const b of [-1, 1]) A.bolt('steel', [e * 0.86 + a * 0.12, h + b * 0.12, z + s * 0.1], 0.02, [0, 0, s]); }
  A.box('oldIron', [0.2, 0.26, 0.05], [0, h, z + s * 0.08], { solid: false, tier: 1 }); A.tube('oldIron', [[0, h, z + s * 0.08], [0, h, z + s * 0.24], [0, h + 0.08, z + s * 0.34], [0, h + 0.14, z + s * 0.27]], 0.026, 6, 10, { tier: 1 }); A.chain('oldIron', [0, h + 0.02, z + s * 0.27], [0, h - 0.5, z + s * 0.24], 0, 0.17);
}

/** THE WORKS ENGINE: a four-coupled saddle tank, outside cylinders, an open-backed cab; standing in steam at the crossing. Built facing -z, turned as it is set. */
export function buildLoco(w, x, yaw = Math.PI / 2) {
  const A = new Rig(w, 'works-engine'), gr = 'paintGreen', bk = 'paintBlack';
  A.at(x, 0, LINE.z, yaw, () => {
    const R = 0.5, za = -0.85, zb = 0.95, yb = 1.72, zf = -2.75, zr = 2.75;
    pair(A, za, R, { spokes: 11, key: 'paintRed' }); pair(A, zb, R, { spokes: 11, key: 'paintRed' });
    // Frames, with the holes they are lightened by, stretchers, brake hangers and blocks, sandboxes.
    for (const s of [-1, 1]) { A.slab(bk, [[zf, 0.74], [-1.5, 0.52], [-1.3, 0.42], [1.4, 0.42], [1.6, 0.55], [zr, 0.7], [zr, 1.2], [zf, 1.2]].reverse(), 0.035, [s * 0.52, 0, 0], { ry: -Math.PI / 2 }); for (const z of [za, zb]) { A.box('oldIron', [0.1, 0.42, 0.34], [s * 0.58, HEAD + R, z], { c: 0.02, tier: 0 }); A.beam(bk, [s * 0.92, 1.2, z + 0.62], [s * 0.86, 0.4, z + 0.62], [0.03, 0.05], { tier: 1 }); A.box('oldIron', [0.1, 0.3, 0.09], [s * 0.76, 0.62, z + 0.585], { solid: false, tier: 1 }); }
      A.box(bk, [0.26, 0.36, 0.28], [s * 0.95, 1.06, za - 0.75], { c: 0.02, tier: 0 }); A.pipe(bk, [[s * 0.95, 0.88, za - 0.7], [s * 0.72, 0.22, za - 0.44]], 0.016, { every: 0, ends: false, solid: false }); }
    // The footplate, its valance, and the steps up to the cab.
    A.box(bk, [2.3, 0.045, zr - zf], [0, 1.23, 0], { }); for (const s of [-1, 1]) { A.box(gr, [0.03, 0.15, zr - zf - 0.1], [s * 1.14, 1.15, 0], { solid: false, tier: 0 }); A.box('brass', [0.006, 0.012, zr - zf - 0.2], [s * 1.157, 1.09, 0], { solid: false, tier: 1 }); for (const y of [0.42, 0.78]) A.box('deckPlate', [0.24, 0.03, 0.4], [s * 1.08, y, 2.1], { tier: 0 }); for (const z of [1.9, 2.3]) A.beam(bk, [s * 1.12, 0.4, z], [s * 1.12, 1.2, z], [0.02, 0.05], { tier: 1 }); }
    ends(A, zf - 0.04, -1, {}); ends(A, zr + 0.04, 1, {});
    // Cylinders, their covers and chests; the piston, crosshead, slidebars; the connecting and coupling rods on their pins.
    for (const s of [-1, 1]) {
      const cx = s * 0.98, q = s > 0 ? 0.6 : 2.17, py = HEAD + R + Math.cos(q) * 0.24, pz = Math.sin(q) * 0.24, ch = zb + pz - Math.sqrt(1.55 * 1.55 - 0.24 * 0.24 * Math.cos(q) ** 2);
      A.turn(gr, [[0.001, 0], [0.2, 0.0], [0.25, 0.03], [0.25, 0.06], [0.235, 0.07], [0.235, 0.62], [0.25, 0.63], [0.25, 0.67], [0.2, 0.69], [0.001, 0.69]], 22, [cx, 0.66, -2.35], [0, 0, 1]); for (let k = 0; k < 8; k++) A.bolt('steel', [cx + Math.sin(k / 8 * TAU) * 0.2, 0.66 + Math.cos(k / 8 * TAU) * 0.2, -2.35], 0.018, [0, 0, -1]); A.box(gr, [0.36, 0.32, 0.6], [cx - s * 0.06, 0.96, -2.0], { c: 0.03 }); for (const y of [0.45, 0.4]) A.bar('brass', [cx, 0.44, -2.2 + (y < 0.42 ? 0.35 : 0)], [cx, 0.32, -2.2 + (y < 0.42 ? 0.35 : 0)], 0.018, 6, { tier: 1 });
      A.bar('steel', [cx, 0.66, -1.68], [cx, 0.66, ch], 0.028, 8); for (const y of [0.57, 0.75]) A.box('steel', [0.07, 0.035, 0.75], [cx, y, -1.28], { solid: false, tier: 0 }); A.box('steel', [0.14, 0.2, 0.18], [cx, 0.66, ch], { c: 0.02, solid: false, tier: 0 }); A.beam('oldIron', [cx, 0.8, -0.92], [s * 0.54, 0.86, -0.92], [0.04, 0.1], { solid: false, tier: 0 });
      A.beam('ingot', [cx + s * 0.06, 0.66, ch], [cx + s * 0.06, py, zb + pz], [0.045, 0.1], { solid: false, tier: 0, c: 0.01 }); A.beam('ingot', [cx - s * 0.05, py, za + pz], [cx - s * 0.05, py, zb + pz], [0.045, 0.09], { solid: false, tier: 0, c: 0.01 });
      for (const z of [za, zb]) { A.drum('ingot', 0.085, 0.09, 14, [cx - s * 0.05, py, z + pz], 'x', { solid: false, tier: 0 }); A.beam('paintRed', [s * 0.84, HEAD + R, z], [s * 0.84, py, z + pz], [0.06, 0.2], { solid: false, tier: 0 }); } A.drum('ingot', 0.1, 0.09, 14, [cx + s * 0.06, py, zb + pz], 'x', { solid: false, tier: 0 }); A.drum('brass', 0.03, 0.05, 8, [cx + s * 0.06, py + 0.1, zb + pz], 'x', { tier: 2 });
    }
    // Boiler and smokebox: the door dished and dogged, its dart handles, the hinge.
    A.turn(bk, [[0.001, -0.14], [0.3, -0.12], [0.47, -0.05], [0.49, 0.0], [0.62, 0.01], [0.62, 0.78], [0.56, 0.8]], 34, [0, yb, -2.45], [0, 0, 1]); A.turn(gr, [[0.55, 0], [0.55, 3.35]], 30, [0, yb, -1.7], [0, 0, 1]); for (let k = 0; k < 18; k++) A.head(bk, [Math.sin(k / 18 * TAU) * 0.56, yb + Math.cos(k / 18 * TAU) * 0.56, -2.45], [0, 0, -1], 0.022); for (const s of [-0.2, 0.2]) A.beam(bk, [-0.52, yb + s, -2.5], [0.1, yb + s, -2.58], [0.05, 0.025], { solid: false, tier: 1 }); A.bar(bk, [-0.53, yb - 0.3, -2.5], [-0.53, yb + 0.3, -2.5], 0.022, 6, { tier: 1 }); A.drum('steel', 0.05, 0.08, 10, [0, yb, -2.62], 'z', { tier: 1 }); A.bar('steel', [0, yb, -2.66], [0.1, yb - 0.16, -2.66], 0.012, 5, { tier: 1 }); A.bar('steel', [0, yb, -2.69], [-0.04, yb - 0.19, -2.69], 0.012, 5, { tier: 1 });
    for (const s of [-1, 1]) A.box(bk, [0.24, 0.7, 0.75], [s * 0.4, 1.42, -2.06], { solid: false, tier: 0 });
    // The saddle tank over the boiler: flat sides, a round crown, riveted strips at its ends and its joints, the filler on top.
    const o = [[0.88, yb - 0.32], [0.88, yb + 0.28]]; for (let i = 1; i < 12; i++) { const a = i / 12 * Math.PI; o.push([Math.cos(a) * 0.88, yb + 0.28 + Math.sin(a) * 0.62]); } o.push([-0.88, yb + 0.28], [-0.88, yb - 0.32], [-0.62, yb - 0.36], [-0.6, yb], [0.6, yb], [0.62, yb - 0.36]); A.slab(gr, o, 2.62, [0, 0, -0.36], {});
    for (const z of [-1.67, -0.8, 0.08, 0.95]) for (let i = 0; i < 26; i++) { const t = i / 25, a = t * Math.PI, p = [Math.cos(a) * 0.885, yb + 0.28 + Math.sin(a) * 0.625, z + (z < -1 ? 0.06 : z > 0.9 ? -0.06 : 0)]; A.head(gr, p, [Math.cos(a), Math.sin(a), 0], 0.017); } for (const s of [-1, 1]) for (const y of [-0.26, 0.24]) A.rivets(gr, [s * 0.88, yb + y, -1.6], [s * 0.88, yb + y, 0.9], [s, 0, 0], 0.13, 0.016);
    for (const s of [-1, 1]) { for (const [y0, y1] of [[-0.2, 0.2]]) { for (const y of [y0, y1]) A.box('brass', [0.006, 0.014, 2.1], [s * 0.886, yb + y, -0.36], { solid: false, tier: 1 }); for (const z of [-1.41, 0.69]) A.box('brass', [0.006, y1 - y0, 0.014], [s * 0.886, yb, z], { solid: false, tier: 1 }); } A.box('brass', [0.02, 0.2, 0.46], [s * 0.89, yb + 0.02, -0.36], { solid: false, tier: 1 }); A.box('paintRed', [0.022, 0.16, 0.42], [s * 0.891, yb + 0.02, -0.36], { solid: false, tier: 1 }); A.bar('steel', [s * 0.8, yb + 0.68, -1.6], [s * 0.8, yb + 0.68, 0.9], 0.015, 6); for (const z of [-1.5, -0.4, 0.8]) A.bar('steel', [s * 0.8, yb + 0.68, z], [s * 0.72, yb + 0.6, z], 0.012, 5, { tier: 1 }); }
    A.lathe(bk, [[0.2, 0], [0.2, 0.12], [0.23, 0.13], [0.23, 0.17], [0.001, 0.2]], 16, [0, yb + 0.88, -1.2]); A.bar('steel', [-0.1, yb + 1.1, -1.2], [0.1, yb + 1.1, -1.2], 0.012, 5, { tier: 1 });
    // Chimney with its copper cap, dome, safety valves, whistle.
    A.lathe(bk, [[0.32, 0.5], [0.24, 0.58], [0.19, 0.7], [0.17, 1.3], [0.2, 1.36]], 24, [0, yb, -2.06]); A.lathe('copper', [[0.19, 1.34], [0.24, 1.38], [0.27, 1.46], [0.25, 1.52], [0.2, 1.55], [0.15, 1.55], [0.14, 1.2]], 24, [0, yb, -2.06]); A.lathe('brass', [[0.34, 0], [0.27, 0.08], [0.25, 0.4], [0.2, 0.54], [0.1, 0.61], [0.001, 0.63]], 26, [0, yb + 0.86, -0.3]); A.lathe('brass', [[0.2, 0], [0.13, 0.1], [0.12, 0.3], [0.16, 0.34]], 18, [0, yb + 0.86, 0.6]); for (const s of [-0.07, 0.07]) A.cyl('brass', 0.035, 0.04, 0.22, 10, [s, yb + 1.3, 0.6], { tier: 1 }); A.cyl('brass', 0.03, 0.03, 0.2, 10, [0.45, 3.1, 1.15], { tier: 1 });
    // The cab: sides cut away, round lights before and behind in brass rims, the roof bowed, the bunker with coal.
    for (const s of [-1, 1]) { A.slab(gr, [[1.05, 1.25], [2.72, 1.25], [2.72, 2.1], [2.35, 2.12], [2.2, 2.4], [2.25, 2.95], [1.05, 2.95]].map(([a, b]) => [a, b]).reverse(), 0.03, [s * 1.1, 0, 0], { ry: -Math.PI / 2 }); A.tube('steel', [[s * 1.13, 1.35, 2.22], [s * 1.17, 1.4, 2.26], [s * 1.17, 2.2, 2.26], [s * 1.13, 2.26, 2.22]], 0.013, 5, 12, { tier: 1 }); for (const z of [1.06, 2.7]) A.rivets(gr, [s * 1.115, 1.3, z + (z < 2 ? 0.05 : -0.05)], [s * 1.115, z < 2 ? 2.9 : 2.05, z + (z < 2 ? 0.05 : -0.05)], [s, 0, 0], 0.12, 0.014); }
    for (const [z, y0] of [[1.06, 1.25], [2.7, 1.25]]) { const top = z < 2 ? 2.95 : 2.1; const h = z < 2 ? [-1, 1].map(s => Array.from({ length: 18 }, (_, i) => [s * 0.66 + Math.cos(i / 18 * TAU) * 0.2, 2.6 + Math.sin(i / 18 * TAU) * 0.2])) : []; A.slab(gr, [[-1.1, y0], [1.1, y0], [1.1, top], [-1.1, top]], 0.03, [0, 0, z], { holes: h }); if (z < 2) for (const s of [-1, 1]) A.within([s * 0.66, 2.6, z - 0.02], () => { A.ring('brass', 0, 0, 0, 0.21, 0.02, { n: 24, tier: 0 }); }, [Math.PI / 2, 0, 0]); }
    A.skin(bk, 14, 1, (u, v) => { const a = (u - 0.5) * 0.9; return [Math.sin(a) * 2.75, 0.35 + Math.cos(a) * 2.75, 0.95 + v * 1.7]; }, { flip: false, tier: 0 }); A.skin(bk, 14, 1, (u, v) => { const a = (u - 0.5) * 0.9; return [Math.sin(a) * 2.72, 0.35 + Math.cos(a) * 2.72, 0.95 + v * 1.7]; }, { flip: true, tier: 0 }); for (const s of [-1, 1]) A.beam(bk, [s * 1.08, 2.1, 2.62], [s * 1.08, 2.85, 2.5], 0.045, {});
    // Inside it: the backhead, the regulator, the reversing lever, the firehole, gauges.
    A.box(bk, [1.1, 1.2, 0.1], [0, 1.95, 1.2], { c: 0.05 }); A.box('oldIron', [0.42, 0.3, 0.06], [0, 1.62, 1.28], { c: 0.03, solid: false, tier: 1 }); A.beam('steel', [-0.05, 2.2, 1.3], [0.32, 2.3, 1.34], [0.03, 0.04], { tier: 1 }); A.gauge(-0.24, 2.42, 1.3, 0, 0.08); A.gauge(0.2, 2.45, 1.3, 0, 0.07); A.beam('steel', [0.72, 1.3, 1.6], [0.72, 2.25, 1.45], [0.03, 0.05], { tier: 1 }); for (const s of [-0.16, 0.16]) A.bar('glassDark', [s, 2.0, 1.29], [s, 2.24, 1.29], 0.012, 5, { tier: 1 }); A.box(gr, [2.14, 0.75, 0.04], [0, 1.62, 2.32], {}); A.heap('coal', 0, 1.85, 2.5, 0.95, 0.2, 0.28, { n: 16, m: 4, seed: 4 });
    // Lamps on their irons, a toolbox, fire irons along the tank, an oil can on the footplate.
    for (const [lx, lz] of [[-0.75, zf + 0.08], [0.75, zr - 0.08]]) { A.box(bk, [0.17, 0.22, 0.15], [lx, 1.39, lz], { c: 0.02, solid: false, tier: 1 }); A.drum('brass', 0.055, 0.04, 14, [lx, 1.4, lz + (lz < 0 ? -0.09 : 0.09)], 'z', { solid: false, tier: 1 }); A.drum('glass', 0.045, 0.012, 14, [lx, 1.4, lz + (lz < 0 ? -0.113 : 0.113)], 'z', { solid: false, tier: 1 }); A.tube(bk, [[lx - 0.06, 1.5, lz], [lx, 1.62, lz], [lx + 0.06, 1.5, lz]], 0.008, 4, 8, { tier: 2 }); }
    A.box('timber', [0.3, 0.26, 0.6], [-0.96, 1.39, -1.05], { c: 0.02, solid: false, tier: 0 }); for (let i = 0; i < 2; i++) A.bar('steel', [1.0, 1.3 + i * 0.05, -1.4], [1.02, 1.3 + i * 0.05, 0.9], 0.014, 5);
  });
  return A.done();
}

/** A side-tipping hopper of ore or lime: a V of plate in an iron cradle, ribs down its sides, its load heaped. */
export function hopper(w, name, x, z, yaw, load, { y = 0 } = {}) {
  const A = new Rig(w, name);
  A.at(x, y, z, yaw, () => {
    for (const q of [-1.15, 1.15]) { pair(A, q, 0.36, {}); for (const s of [-1, 1]) { A.box('oldIron', [0.16, 0.22, 0.26], [s * 0.92, HEAD + 0.36, q], { c: 0.02, tier: 0 }); for (let i = 0; i < 5; i++) A.box('steel', [0.08, 0.018, 0.9 - i * 0.16], [s * 0.92, HEAD + 0.52 + i * 0.02, q], { solid: false, tier: 1 }); } }
    for (const s of [-1, 1]) { A.joist('rusted', [s * 0.92, 0.86, -2.15], [s * 0.92, 0.86, 2.15], 0.26, 0.12); A.beam('rusted', [s * 0.92, 0.95, -1.7], [s * 1.12, 1.95, -1.0], [0.07, 0.07], { solid: false, tier: 0 }); A.beam('rusted', [s * 0.92, 0.95, 1.7], [s * 1.12, 1.95, 1.0], [0.07, 0.07], { solid: false, tier: 0 }); }
    for (const q of [-1.4, 0, 1.4]) A.beam('rusted', [-0.92, 0.88, q], [0.92, 0.88, q], [0.12, 0.2], { solid: false, tier: 0 }); ends(A, -2.2, -1, { beam: 'rusted' }); ends(A, 2.2, 1, { beam: 'rusted' });
    const top = 2.5, L = 1.85;
    A.slab('rusted', [[-0.3, 1.02], [0.3, 1.02], [1.2, 1.9], [1.2, top], [1.13, top], [1.13, 1.94], [0.26, 1.1], [-0.26, 1.1], [-1.13, 1.94], [-1.13, top], [-1.2, top], [-1.2, 1.9]], 2 * L, [0, 0, 0], {});
    for (const q of [-L, L]) A.slab('rusted', [[-0.3, 1.02], [0.3, 1.02], [1.2, 1.9], [1.2, top], [-1.2, top], [-1.2, 1.9]], 0.05, [0, 0, q], {});
    for (const s of [-1, 1]) { for (const q of [-1.55, -0.78, 0, 0.78, 1.55]) { A.beam('oldIron', [s * 0.34, 1.02, q], [s * 1.24, 1.9, q], [0.06, 0.06], { solid: false, tier: 0 }); A.box('oldIron', [0.06, top - 1.9, 0.06], [s * 1.23, (top + 1.9) / 2, q], { solid: false, tier: 0 }); A.rivets('oldIron', [s * 1.265, 1.95, q], [s * 1.265, top - 0.05, q], [s, 0, 0], 0.14, 0.018); } A.box('oldIron', [0.09, 0.08, 2 * L + 0.1], [s * 1.22, top, 0], { solid: false, tier: 0 }); }
    for (const q of [-L, L]) { A.box('oldIron', [2.5, 0.08, 0.09], [0, top, q], { solid: false, tier: 0 }); for (const u of [-0.6, 0, 0.6]) A.box('oldIron', [0.06, 1.0, 0.06], [u, 1.95, q + Math.sign(q) * 0.05], { solid: false, tier: 0 }); }
    if (load) { A.skin(load, 12, 18, (u, v) => { const e = Math.min(u, 1 - u, v * 1.6, (1 - v) * 1.6) * 2; return [(u - 0.5) * 2.26, top - 0.16 + Math.pow(Math.min(1, e), 0.7) * 0.42 + Math.sin(u * 23 + v * 31) * 0.03 * Math.min(1, e * 4), (v - 0.5) * 2 * L * 0.99]; }, { flip: true, tier: 0 }); A.lumps(load, 0, top + 0.12, 0, 0.75, 40, 0.1); }
    A.beam('steel', [1.16, 0.55, 0.2], [1.2, 0.8, 1.9], [0.02, 0.05], { solid: false, tier: 1 }); A.beam('steel', [0.9, 0.82, 0.24], [1.18, 0.56, 0.24], [0.05, 0.04], { solid: false, tier: 1 }); A.beam('steel', [0.9, 0.84, 1.7], [1.22, 0.78, 1.7], [0.05, 0.04], { solid: false, tier: 1 });
  });
  return A.done();
}

/** A slag pot on its carriage: a cast bowl on trunnions in two stands, worm gear to tip it. `tip`: how far it is over. */
export function slagPot(w, name, x, z, yaw, { y = 0, tip = 0, skull = true, A = null } = {}) {
  const own = !A; if (own) A = new Rig(w, name);
  A.at(x, y, z, yaw, () => {
    for (const q of [-1.35, 1.35]) { pair(A, q, 0.38, {}); for (const s of [-1, 1]) A.box('oldIron', [0.2, 0.34, 0.4], [s * 0.94, HEAD + 0.4, q], { c: 0.03, tier: 0 }); }
    for (const s of [-1, 1]) A.joist('oldIron', [s * 0.94, 0.94, -2.3], [s * 0.94, 0.94, 2.3], 0.34, 0.2); for (const q of [-2.1, -1.35, 1.35, 2.1]) A.beam('oldIron', [-0.94, 0.94, q], [0.94, 0.94, q], [0.2, 0.3], { solid: false, tier: 0 }); ends(A, -2.36, -1, { beam: 'oldIron' }); ends(A, 2.36, 1, { beam: 'oldIron' });
    for (const s of [-1, 1]) { A.slab('oldIron', [[-0.75, 1.1], [0.75, 1.1], [0.3, 2.45], [-0.3, 2.45]], 0.14, [0, 0, s * 1.72], { ry: 0, holes: [[[-0.3, 1.3], [0.3, 1.3], [0.12, 1.95], [-0.12, 1.95]]] }); A.drum('oldIron', 0.26, 0.3, 18, [0, 2.42, s * 1.72], 'z', { bevel: 0.03, tier: 0 }); A.drum('steel', 0.13, 0.5, 14, [0, 2.42, s * 1.74], 'z', { solid: false, tier: 0 }); }
    A.within([0, 2.42, 0], () => {
      A.lathe('oldIron', [[0.001, -1.22], [0.45, -1.18], [0.8, -0.95], [1.05, -0.5], [1.28, 0.42], [1.42, 0.44], [1.42, 0.62], [1.2, 0.62], [0.98, -0.4], [0.7, -0.85], [0.001, -1.02]], 36, [0, 0, 0]); A.hoop('oldIron', 0, -0.12, 0, 1.17, 0.24, 0.1, 36); for (const s of [-1, 1]) { A.box('oldIron', [0.5, 0.5, 0.3], [0, 0, s * 1.3], { c: 0.05, tier: 0 }); A.rod('oldIron', [0, 0, s * 1.35], [0, 0, s * 1.66], 0.16, 14); }
      if (skull) A.lathe('slagRock', [[1.16, 0.44], [0.9, 0.38], [0.5, 0.44], [0.001, 0.4]].reverse(), 20, [0, 0, 0], { solid: false }); for (let i = 0; i < 7; i++) { const [a, b] = polar(1.38, 0.6 + i * 0.35); A.lathe('slagRock', [[0.02, -0.5 - (i % 3) * 0.2], [0.09, 0.1], [0.12, 0.55], [0.001, 0.68]], 6, [a, 0, b], { solid: false, tier: 1 }); }
    }, [0, 0, tip]);
    // The tipping gear: a worm wheel on one trunnion, the worm under it and its big hand wheel.
    A.within([0, 2.42, 1.98], () => A.gear('oldIron', 0.5, 36, 0.1, { holes: 5 }), [0, 0, 0.1]); A.drum('steel', 0.09, 0.7, 12, [0, 1.86, 1.98], 'x', { tier: 0 }); A.box('oldIron', [0.2, 0.3, 0.2], [0.42, 1.84, 1.98], { c: 0.02, tier: 0 }); A.handwheel('oldIron', [0.86, 1.86, 1.98], [1, 0, 0], 0.4, { spokes: 4 }); A.bar('steel', [0.3, 1.86, 1.98], [0.86, 1.86, 1.98], 0.03, 8);
  });
  return own ? A.done() : null;
}
