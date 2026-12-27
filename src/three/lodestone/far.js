/**
 * lodestone/far.js — The diggings beyond the canyon, seen from the hollow and over the rims.
 *
 *   the digger      a bucket-wheel excavator on the east bench, its wheel turning, eighty metres of lattice from the wheel to the tail
 *   the stockyard   three piles of ore under a stacker's arm, and the long conveyor that feeds it
 *   the pylons      a line of them from the north-east to the mill, wires between
 *   the mast, the water tower, the old butte headgear
 *
 * It is all `phys: 'ambient'` but the water tower: nobody walks within thirty metres of it.
 */

import { makeDrawnHeight } from './terrain.js';
import { structure, moving, lerp3, PI } from './build.js';

const DIG = { x: 146, z: 44, turn: -2.05 };

/** The digger, looking along +z: crawlers, a turntable house, the wheel's arm forward, the counterweight's aft, masts and stays over both. */
function digger(F) {
  const K = 'truck'; for (const s of [-1, 1]) for (const z of [-5, 5]) { F.box('castIron', 2.6, 2.0, 9, s * 6, 1.1, z); for (let i = 0; i < 12; i++) F.box('darkSteel', 3.0, 0.18, 0.62, s * 6, 2.2, z - 4.2 + i * 0.76, 0, 0, 0, 0); for (const e of [-1, 1]) F.turned(s * 6, 1.15, z + e * 4.4, 0, 0, PI / 2, () => F.cyl('castIron', 1.1, 1.1, 2.7, 16, 0, 0, 0)); } for (const z of [-4, 4]) F.beam('frame', [-6, 3.2, z], [6, 3.2, z], 1.4, 1.3); F.box('frame', 9, 1.6, 8, 0, 4.4, 0); F.cyl('castIron', 4.4, 4.6, 1.0, 32, 0, 5.6, 0); F.box(K, 9, 1.4, 11, 0, 6.8, -0.5);
  F.box('sheetWhite', 8, 4.6, 8, 0, 9.8, -2.5); F.box('sheetRust', 8.6, 0.25, 8.8, 0, 12.2, -2.5); for (const s of [-1, 1]) F.at(s * 4.03, 0, -2.5, s * PI / 2, () => { for (const x of [-2.4, 0, 2.4]) F.window(x, 10.4, 1.7, 1.5, { bars: [3, 2], sill: null }); });
  const head = [0, 12, 33], pivot = [0, 9, 3], tail = [0, 14, -27]; F.lattice(K, pivot, head, 4.4, 2.2, 13, { chord: 0.22, brace: 0.1, seg: 6 }); F.lattice(K, [0, 11, -6], tail, 4.4, 3.6, 9, { chord: 0.22, brace: 0.1, seg: 6 }); F.box('concrete', 6.4, 4.6, 4.4, tail[0], 13.0, -28); F.belt([0, 10.4, 4], [0, 13.2, 31], 1.5, { ore: 'ore', pulleys: false });
  const m1 = [0, 33, -1], m2 = [0, 28, -12]; for (const s of [-1, 1]) { F.beam(K, [s * 3.6, 12, 1], [s * 0.8, 33, -1], 0.45, 0.45); F.beam(K, [s * 3.6, 12, -7], [s * 0.8, 33, -1], 0.4, 0.4); F.beam(K, [s * 3.4, 12, -8], [s * 0.8, 28, -12], 0.4, 0.4); for (const t of [0.55, 0.8, 0.98]) F.tube('darkSteel', [s * 0.8, m1[1], m1[2]], lerp3([s * 1.6, 9.9, 3], [s * 1.0, 12.8, 33], t), 0.06, 5); for (const t of [0.6, 0.98]) F.tube('darkSteel', [s * 0.8, m2[1], m2[2]], lerp3([s * 1.6, 12, -6], [s * 1.6, 15.6, -27], t), 0.06, 5); F.tube('darkSteel', [s * 0.8, 33, -1], [s * 0.8, 28, -12], 0.07, 5); } for (const y of [17, 22, 27.5]) { const k = (y - 12) / 21, x = 3.6 - 2.8 * k; F.beam(K, [-x, y, 1 - 2 * k], [x, y, 1 - 2 * k], 0.25, 0.25); }
  F.lattice(K, [3, 9.4, -4], [16, 12, -26], 2.4, 1.6, 9, { chord: 0.16, brace: 0.07, seg: 5 }); F.walkway([-2.6, 10.8, 4], [-1.7, 13.4, 31], 0.9, { rails: 'l' }); F.at(2.6, 13.6, 25, 0, () => { F.box('sheetWhite', 2.2, 2.2, 2.8, 0, 0, 0); F.box('pane', 2.0, 1.0, 0.05, 0, 0.3, 1.41); F.box('pane', 0.05, 1.0, 2.4, 1.11, 0.3, 0); }); for (const s of [-1, 1]) F.box('castIron', 0.7, 2.4, 2.4, s * 1.5, 12, 34);
}
const wheel = F => { const R = 5.4; for (const s of [-1, 1]) F.ring('truck', R * 0.86, 0.24, s * 0.75, 0, 0, 0, PI / 2, 40, 6); F.turned(0, 0, 0, 0, 0, PI / 2, () => { F.cyl('castIron', 1.0, 1.0, 2.4, 20, 0, 0, 0); F.cyl('truck', 3.0, 3.0, 0.5, 30, 0, 0, 0); }); for (let i = 0; i < 12; i++) F.turned(0, 0, 0, i * PI / 6, 0, 0, () => { for (const s of [-1, 1]) F.beam('truck', [s * 0.4, 0.8, 0], [s * 0.75, R * 0.86, 0], 0.18, 0.3); F.box('rusted', 1.7, 1.15, 0.12, 0, R * 0.96, -0.5); F.box('rusted', 1.7, 0.12, 1.1, 0, R * 0.88, 0); for (const s of [-1, 1]) F.box('rusted', 0.1, 1.05, 1.0, s * 0.82, R * 0.95, -0.02); for (let k = -2; k <= 2; k++) F.box('bright', 0.13, 0.4, 0.12, k * 0.36, R * 1.09, -0.52); }); };

export function buildFar(w) {
  const { ctx } = w, drawn = makeDrawnHeight(w.field, w.plan), out = [], amb = { phys: 'ambient', far: true };
  const add = (name, build, seed) => { const g = structure(ctx, name, build, { ...amb, seed }); out.push(g); return g; };
  const c = Math.cos(DIG.turn), s = Math.sin(DIG.turn), gy = drawn(DIG.x, DIG.z), W = (x, y, z) => [DIG.x + x * c + z * s, gy + y, DIG.z - x * s + z * c];
  add('digger', F => F.at(DIG.x, gy, DIG.z, DIG.turn, () => digger(F)), 101);
  const q = moving(ctx, 'digger-wheel', wheel, { move: (o, t) => { o.rotation.set(0, DIG.turn, 0); o.rotateX(t * 0.35); } }); q.position.set(...W(0, 11.6, 37.6)); out.push(q);
  add('stockyard', F => {
    for (const [x, z, r, h, k] of [[121, 92, 13, 8.5, 'ore'], [140, 106, 15, 9.5, 'ore'], [118, 118, 11, 7, 'oreBlack']]) F.heap(k, r, r * 0.95, h, x, drawn(x, z) - 0.6, z, { rings: 12, seg: 40, lump: 0.12 });
    const B = [132, drawn(132, 82), 82], T = [138, B[1] + 17, 103]; F.lattice('truck', [B[0], B[1] + 6, B[2]], T, 2.6, 1.6, 12, { chord: 0.16, brace: 0.07, seg: 5 }); F.lattice('truck', [B[0], B[1] + 6, B[2]], [B[0] - 3, B[1] + 9, B[2] - 11], 2.6, 2.4, 5, { chord: 0.16, brace: 0.07, seg: 5 }); F.box('concrete', 3, 3, 3, B[0] - 3.2, B[1] + 8.6, B[2] - 12); for (const a of [-1, 1]) { F.beam('truck', [B[0] + a * 2.4, B[1] + 0.8, B[2] - 2.6], [B[0] + a * 0.5, B[1] + 20, B[2] - 2], 0.35, 0.35); F.beam('truck', [B[0] + a * 2.4, B[1] + 0.8, B[2] + 2.6], [B[0] + a * 0.5, B[1] + 20, B[2] - 2], 0.35, 0.35); F.box('castIron', 1.2, 1.2, 7, B[0] + a * 2.6, B[1] + 0.5, B[2]); F.tube('darkSteel', [B[0], B[1] + 20, B[2] - 2], lerp3(B.map((v, i) => v + (i === 1 ? 6 : 0)), T, 0.9), 0.06, 5); F.tube('darkSteel', [B[0], B[1] + 20, B[2] - 2], [B[0] - 3, B[1] + 9.5, B[2] - 11], 0.06, 5); }
    // The long conveyor in from the digger, on trestles.
    const a = W(16, 0, -28), b = [B[0] - 1, 0, B[2] - 9], n = 9; let p = null; for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, y = drawn(x, z), v = [x, y + 3.6 + (i === n ? 4 : 0), z]; if (p) F.belt(p, v, 1.4, { ore: 'ore', pulleys: false }); for (const o of [-1, 1]) F.beam('frame', [x + o * 1.5, y - 0.4, z], [x + o * 0.7, v[1] - 0.4, z], 0.2, 0.2); p = v; }
  }, 103);
  add('pylons', F => {
    const L = [[30, 131], [73, 126], [112, 137], [178, 92], [232, 22], [292, -58]], tops = L.map(([x, z], i) => { const y = drawn(x, z), h = 19, d = L[Math.min(L.length - 1, i + 1)], e = L[Math.max(0, i - 1)], t = Math.atan2(d[0] - e[0], d[1] - e[1]); F.at(x, y, z, t, () => { F.lattice('steel', [0, -0.5, 0], [0, h, 0], 4.2, 0.7, 9, { chord: 0.09, brace: 0.045, up: [0, 0, 1], seg: 5 }); for (const [yy, r] of [[h - 0.6, 3.0], [h - 3.6, 4.0]]) for (const o of [-1, 1]) { F.beam('steel', [0, yy, 0], [o * r, yy, 0], 0.16, 0.16); F.beam('steel', [0, yy + 1.0, 0], [o * r, yy, 0], 0.08, 0.08); F.tube('sash', [o * r, yy, 0], [o * r, yy - 1.0, 0], 0.09, 6); } }); const c1 = Math.cos(t), s1 = Math.sin(t); return [[-3, h - 1.6], [3, h - 1.6], [-4, h - 4.6], [4, h - 4.6]].map(([o, yy]) => [x + c1 * o, y + yy, z - s1 * o]); });
    for (let i = 0; i < tops.length - 1; i++) for (let k = 0; k < 4; k++) F.rope('darkSteel', tops[i][k], tops[i + 1][k], 3.2, 0.035, 4, 9);
  }, 105);
  add('mast', F => { const x = -46, z = 56, y = drawn(x, z), h = 34; F.lattice('paintRed', [x, y, z], [x, y + h, z], 0.9, 0.7, 26, { chord: 0.05, brace: 0.022, up: [0, 0, 1], seg: 5 }); for (let i = 0; i < 3; i++) for (const k of [0.5, 0.96]) { const a = i * 2.094; F.tube('darkSteel', [x, y + h * k, z], [x + Math.cos(a) * 15, drawn(x + Math.cos(a) * 15, z + Math.sin(a) * 15), z + Math.sin(a) * 15], 0.02, 4); } F.shed(x + 4, y, z + 3, 0.3, 4, 3, 2.6, 0.7, { down: 1.4, monitor: 0, win: 3 }); }, 107);
  // The old workings on the skyline: a timber headgear and its shed on the north-west mesa, a line of wrecked wagons.
  add('old-workings', F => { const x = -112, z = 18, y = drawn(x, z); for (const a of [-1, 1]) for (const b of [-1, 1]) F.beam('timberDark', [x + a * 3.6, y - 1, z + b * 3.6], [x + a * 1.1, y + 17, z + b * 1.1], 0.4, 0.4); for (const k of [0.25, 0.5, 0.75]) { const r = 3.6 - 2.5 * k; for (const q of [-1, 1]) { F.beam('timberDark', [x - r, y + 17 * k, z + q * r], [x + r, y + 17 * k, z + q * r], 0.26, 0.26); F.beam('timberDark', [x + q * r, y + 17 * k, z - r], [x + q * r, y + 17 * k, z + r], 0.26, 0.26); } } F.wheel('rusted', 1.7, 0.25, x, y + 18.6, z, { spokes: 8, rim: 0.2 }); F.shed(x + 12, y, z + 4, 0.2, 12, 8, 4.5, 2, { wall: 'sheetRust', down: 2, monitor: 0 }); F.heap('tailings', 22, 16, 9, x - 24, drawn(x - 24, z + 22) - 1, z + 22, { rings: 10, seg: 34, lump: 0.1 }); }, 109);
  // The water tower stands near enough to be a thing.
  const tx = 34.5, tz = 103, foot = (x, z) => w.field.height(x, z), ty = foot(tx, tz);
  out.push(structure(ctx, 'water-tower', F => { const h = 9.5; for (let i = 0; i < 6; i++) { const a = i * PI / 3 + 0.3, A = [tx + Math.cos(a) * 2.5, ty, tz + Math.sin(a) * 2.5], b = a + PI / 3, B = [tx + Math.cos(b) * 2.5, ty, tz + Math.sin(b) * 2.5], up = (p, y, k = 1) => [tx + (p[0] - tx) * k, ty + y, tz + (p[2] - tz) * k]; F.iBeam('frame', up(A, 0.2), up(A, h, 0.84), 0.22, 0.2); F.foot('concrete', 0.9, 4, 0.9, A[0], ty - 1.7, A[2]); for (const [y0, y1] of [[0.6, 4.6], [4.8, 9.2]]) { const k0 = 1 - 0.16 * y0 / h, k1 = 1 - 0.16 * y1 / h; F.angle('frame', up(A, y0, k0), up(B, y1, k1), 0.08); F.angle('frame', up(B, y0, k0), up(A, y1, k1), 0.08); F.angle('frame', up(A, y1, k1), up(B, y1, k1), 0.09); } } F.cyl('timberDark', 2.75, 2.75, 0.2, 28, tx, ty + h + 0.1, tz); F.drumTank('sheetWhite', 2.45, 3.4, tx, ty + h + 0.2, tz, { rows: 4, roof: 1.0, ladder: 0.9 }); F.pipe('rusted', [[tx, ty + h, tz], [tx, ty + 0.4, tz]], 0.12, { every: 2.4 }); F.ladder('darkSteel', [tx + 2.75 * Math.cos(0.9), ty + 0.2, tz + 2.75 * Math.sin(0.9)], [tx + 2.63 * Math.cos(0.9), ty + h + 0.2, tz + 2.63 * Math.sin(0.9)], 0.42, 0.02, [-Math.sin(0.9), 0, Math.cos(0.9)]); }, { seed: 111 }));
  return out;
}
