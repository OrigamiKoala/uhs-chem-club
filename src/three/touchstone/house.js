/**
 * touchstone/house.js — The assay house itself: its stone walls and slates outside, its hall under a glass roof, the shells of its eight laboratories.
 * What is in the laboratories is `rooms.js`.
 */

import { PI, WARM, structure } from './build.js';
import { placard } from '../materials/pbr-kit.js';
import { HOUSE, INNER, OUTER, FACE, BACK, DOOR, PORCH, WINDOW, BENCH_OFF, ROOM_NAMES, span } from './site-plan.js';

const { wall: W, hall: H, ceiling: C, eaves: E, hallTop: T, ridge: R } = HOUSE;
const mid = n => { const [a, b] = span(n); return (a + b) / 2; };
/** Windows along one long side, by z. */
const LIGHTS = Array.from({ length: HOUSE.rooms }, (_, n) => [1, -1].map(s => mid(n) + s * BENCH_OFF)).flat();
/** The tall windows either side of the front door, by x. */
const FRONT = [6.1, 9.9], FRONT_HALF = 0.95;

/** The line of the roof over the front wall, from the left eaves to the right. */
const gable = (x, lift = 0) => { const a = Math.abs(x); return (a > H + 0.6 ? E + (T - E) * (FACE - a) / (FACE - H - 0.6) : T + 0.25 + (R - T) * (1 - a / (H + 0.6))) + lift; };

export function buildHouse(ctx) {
  return [
    structure(ctx, 'house-floor', F => {
      F.span('ashlar', -FACE - 0.12, FACE + 0.12, -0.6, -0.1, BACK - 0.12, 0.12, 0); F.span('marble', -H, H, -0.1, 0, BACK + W, 0, 0); F.span('dressed', -PORCH.half, PORCH.half, -0.5, 0, 0.12, PORCH.deep, 0.02); F.span('dressed', -PORCH.half - 0.02, PORCH.half + 0.02, -0.5, -0.12, PORCH.deep, PORCH.deep + 0.34, 0.02);
      for (const s of [-1, 1]) for (let n = 0; n < HOUSE.rooms; n++) { const [z0, z1] = span(n), m = mid(n), X = (a, b) => (s > 0 ? [a, b] : [-b, -a]); F.span('floor', ...X(INNER, OUTER), -0.1, 0, z0, z1, 0); F.span('dressed', ...X(H, INNER), -0.1, 0.0, m - DOOR.room, m + DOOR.room, 0); }
      F.span('dressed', -DOOR.front, DOOR.front, -0.1, 0.0, -0.02, 0.12, 0);
    }, { phys: 'ground' }),
    structure(ctx, 'house-walls', (F, g) => outer(F, g)),
    structure(ctx, 'house-roof', F => roof(F)),
    structure(ctx, 'hall', (F, g) => hall(F, g))
  ];
}

/* -------------------------------------------------------------- the outside */
function outer(F) {
  const hole = (c, half, lo, hi) => ({ a: c - half, b: c + half, lo, hi }), wins = LIGHTS.map(z => hole(z, WINDOW.half, WINDOW.sill, WINDOW.head));
  // The long sides: an ashlar leaf outside, plaster over glazed tile within. Each is laid along x in its own frame.
  for (const s of [-1, 1]) F.at(0, 0, 0, s * PI / 2, () => {
    // In this frame +z is outdoors; x runs along the side: x = -s z.
    const f = z => -s * z, along = wins.map(w => { const p = f(w.a), q = f(w.b); return { a: Math.min(p, q), b: Math.max(p, q), lo: w.lo, hi: w.hi }; }), x0 = Math.min(f(0), f(BACK)), x1 = Math.max(f(0), f(BACK));
    F.wall('ashlar', x0, x1, -0.3, E, OUTER + W / 2, FACE, along);
    F.span('dressed', x0 - 0.06, x1 + 0.06, -0.3, 0.55, FACE, FACE + 0.07, 0.02); F.cornice('dressed', [x0 - 0.1, 4.95, FACE], [x1 + 0.1, 4.95, FACE], 0.16, 0.09, [0, 1]); F.cornice('dressed', [x0 - 0.3, E - 0.34, FACE], [x1 + 0.3, E - 0.34, FACE], 0.34, 0.26, [0, 1]);
    for (const w of along) F.at((w.a + w.b) / 2, w.lo, OUTER + W / 2 - 0.02, 0, () => F.sash(w.b - w.a, w.hi - w.lo, W / 2 + 0.02, { cols: 6 }));
    // Buttress strips between the laboratories, and the rainwater goods.
    for (let n = 0; n <= HOUSE.rooms; n++) { const x = f(-W / 2 - n * (HOUSE.long + W)); F.box('dressed', 0.62, E - 0.9, 0.12, x, 0.55 + (E - 0.9) / 2, FACE + 0.06, 0, 0, 0, 0.02); if (n % 2 || n === 0 || n === HOUSE.rooms) { F.tube('castIron', [x + 0.5, 0.1, FACE + 0.1], [x + 0.5, E - 0.25, FACE + 0.1], 0.05, 12); for (const y of [0.9, 2.6, 4.3]) F.tube('castIron', [x + 0.5, y, FACE + 0.1], [x + 0.5, y + 0.09, FACE + 0.1], 0.064, 12); F.tube('castIron', [x + 0.5, 0.1, FACE + 0.1], [x + 0.5, -0.02, FACE + 0.3], 0.05, 10); F.box('castIron', 0.26, 0.22, 0.2, x + 0.5, E - 0.2, FACE + 0.12, 0, 0, 0, 0.02); } }
    F.tube('castIron', [x0 - 0.2, E + 0.03, FACE + 0.36], [x1 + 0.2, E + 0.03, FACE + 0.36], 0.075, 10);
  });
  // The front: a gabled wall round its door, and the back one.
  const face = (key, z0, z1, lift, holes) => { const xs = [-FACE, -H - 0.6, -H - 0.5999, 0, H + 0.5999, H + 0.6, FACE]; F.prism(key, [[-FACE, -0.3], [FACE, -0.3], ...xs.slice().reverse().map(x => [x, gable(x, lift)])], z1 - z0, g => g.translate(0, 0, z0), holes); };
  const rect = (a, b, lo, hi) => [[a, lo], [a, hi], [b, hi], [b, lo]], tall = FRONT.flatMap(x => [x, -x]).map(x => rect(x - FRONT_HALF, x + FRONT_HALF, WINDOW.sill, WINDOW.head)), round = (c, w, lo, hi) => { const p = [[c - w, lo], [c - w, hi - w]]; for (let i = 1; i < 12; i++) { const a = PI - i / 12 * PI; p.push([c + Math.cos(a) * w, hi - w + Math.sin(a) * w]); } p.push([c + w, hi - w], [c + w, lo]); return p; };
  face('ashlar', -W / 2, 0, 0.45, [rect(-DOOR.front, DOOR.front, -0.1, DOOR.frontTop), ...tall, round(0, 1.5, 5.4, 8.0)]);
  face('ashlar', BACK, BACK + W / 2, 0.45, [round(0, 2.1, 1.4, 7.2)]);
  for (const [z, s] of [[0, 1], [BACK, -1]]) {
    // Copings up the gable, a plinth, a string course, the quoins.
    const line = [-FACE, -H - 0.6, 0, H + 0.6, FACE]; for (let i = 0; i < 4; i++) { const a = line[i], b = line[i + 1], e = i < 2 ? [0, -0.0002] : [0.0002, 0]; F.beam('dressed', [a, gable(a + e[0], 0.5), z - s * 0.13], [b, gable(b + e[1], 0.5), z - s * 0.13], 0.42, 0.12); }
    const open = z ? [] : [[-DOOR.front - 0.3, DOOR.front + 0.3]]; for (const [a, b] of open.length ? [[-FACE - 0.06, open[0][0]], [open[0][1], FACE + 0.06]] : [[-FACE - 0.06, FACE + 0.06]]) F.span('dressed', a, b, -0.3, 0.55, Math.min(z, z + s * 0.07), Math.max(z, z + s * 0.07), 0.02);
    if (z) F.cornice('dressed', [-FACE, 4.95, z], [FACE, 4.95, z], 0.16, 0.09, [0, s]); else for (const q of [-1, 1]) F.cornice('dressed', [q * (PORCH.half + 0.2), 4.95, z], [q * FACE, 4.95, z], 0.16, 0.09, [0, s]);
    for (const q of [-1, 1]) for (let i = 0; i < 11; i++) { const w = i % 2 ? 0.34 : 0.52; F.box('dressed', w, 0.38, 0.05, q * (FACE - w / 2 + 0.03), 0.78 + i * 0.395, z + s * 0.024, 0, 0, 0, 0.012); }
  }
  for (const x of FRONT.flatMap(x => [x, -x])) F.at(x, WINDOW.sill, -W / 2 - 0.02, 0, () => F.sash(FRONT_HALF * 2, WINDOW.head - WINDOW.sill, W / 2 + 0.02, { cols: 3 }));
  for (const [z, turn, c, w, lo, hi] of [[-W / 2, 0, 0, 1.5, 5.4, 8.0], [BACK + W / 2, PI, 0, 2.1, 1.4, 7.2]]) F.at(c, lo, z, turn, () => { // the round-headed windows over the door and at the hall's end
    const h = hi - lo, arc = (r, t, zz, key, d) => { for (let i = 0; i < 16; i++) { const a = i / 16 * PI, b = (i + 1) / 16 * PI; F.beam(key, [Math.cos(a) * r, h - w + Math.sin(a) * r, zz], [Math.cos(b) * r, h - w + Math.sin(b) * r, zz], d, t); } };
    arc(w - 0.04, 0.09, 0.12, 'joinery', 0.1); arc(w + 0.14, 0.26, W / 2 + 0.03, 'dressed', 0.07); for (const s of [-1, 1]) { F.box('joinery', 0.09, h - w, 0.1, s * (w - 0.045), (h - w) / 2, 0.12); F.box('dressed', 0.26, h - w, 0.07, s * (w + 0.14), (h - w) / 2, W / 2 + 0.03); }
    F.box('joinery', w * 2, 0.1, 0.12, 0, 0.05, 0.12); F.box('dressed', w * 2 + 0.6, 0.14, 0.2, 0, -0.07, W / 2 + 0.05); const n = Math.round(w * 2 / 0.6); for (let i = 1; i < n; i++) { const x = -w + i * 2 * w / n; F.box('joinery', 0.035, h - w + Math.sqrt(w * w - x * x) - 0.06, 0.05, x, (h - w + Math.sqrt(w * w - x * x)) / 2, 0.12, 0, 0, 0, 0); } for (let y = 0.7; y < h - 0.3; y += 0.7) { const q = y < h - w ? w : Math.sqrt(Math.max(0, w * w - (y - h + w) ** 2)); F.box('joinery', q * 2 - 0.1, 0.03, 0.045, 0, y, 0.12, 0, 0, 0, 0); }
    F.prism('pane', round(0, w - 0.05, 0.05, h - 0.05), 0.006, g => g.translate(0, 0, 0.117));
  });
  // THE PORCH: four turned columns, their entablature, a pediment with the house's name cut under it.
  const y1 = 3.7, px = [-3.9, -2.0, 2.0, 3.9], pz = PORCH.deep - 0.42;
  const column = (x, z) => { F.box('dressed', 0.66, 0.14, 0.66, x, 0.07, z, 0, 0, 0, 0.012); F.lathe('dressed', [[0.3, 0.14], [0.31, 0.2], [0.27, 0.25], [0.28, 0.3], [0.235, 0.34], [0.235, 1.2], [0.2, y1 - 0.36], [0.225, y1 - 0.33], [0.225, y1 - 0.29], [0.2, y1 - 0.27], [0.21, y1 - 0.19], [0.285, y1 - 0.11]], x, 0, z, 28); F.box('dressed', 0.62, 0.11, 0.62, x, y1 - 0.055, z, 0, 0, 0, 0.01); };
  for (const x of px) column(x, pz); for (const s of [-1, 1]) F.box('dressed', 0.5, y1 - 0.02, 0.14, s * 3.9, (y1 - 0.02) / 2, 0.071, 0, 0, 0, 0.012);
  F.span('dressed', -PORCH.half + 0.1, PORCH.half - 0.1, y1, y1 + 0.5, 0.001, PORCH.deep - 0.06, 0.02); F.cornice('dressed', [-PORCH.half + 0.1, y1 + 0.5, PORCH.deep - 0.06], [PORCH.half - 0.1, y1 + 0.5, PORCH.deep - 0.06], 0.16, 0.16, [0, 1]);
  F.prism('ashlar', [[-PORCH.half + 0.1, y1 + 0.5], [PORCH.half - 0.1, y1 + 0.5], [0, y1 + 1.62]], PORCH.deep - 0.18, g => g.translate(0, 0, 0.001)); for (const s of [-1, 1]) { F.beam('dressed', [s * (PORCH.half + 0.06), y1 + 0.62, PORCH.deep - 0.12], [0, y1 + 1.74, PORCH.deep - 0.12], 0.34, 0.14); F.pitch('lead', [s * (PORCH.half + 0.1), y1 + 0.68, 0.02], [s * (PORCH.half + 0.1), y1 + 0.68, PORCH.deep - 0.3], [0, y1 + 1.8, 0.02], [0, y1 + 1.8, PORCH.deep - 0.3], 0.03); }
  // The front door, both leaves hooked open against the porch wall.
  for (const s of [-1, 1]) { F.box('dressed', 0.3, DOOR.frontTop + 0.3, 0.09, s * (DOOR.front + 0.15), (DOOR.frontTop + 0.3) / 2, 0.046, 0, 0, 0, 0.012); F.at(s * (DOOR.front + 0.32), 0.02, 0.15, 0, () => leaf(F, 'doorGreen', DOOR.front - 0.06, DOOR.frontTop - 0.06, s)); }
  F.box('dressed', DOOR.front * 2, 0.3, 0.09, 0, DOOR.frontTop + 0.15, 0.046, 0, 0, 0, 0.012);
}
/** A panelled door leaf lying in the xy plane, hinged at x = 0 and reaching toward `s`, its face to +z. */
function leaf(F, key, w, h, s, { glass = false } = {}) {
  const c = s * w / 2; F.box(key, w, h, 0.045, c, h / 2, 0, 0, 0, 0, 0.006);
  const rows = glass ? [[0.16, 0.86]] : [[0.14, 0.34], [0.4, 0.64], [0.7, 0.93]]; for (const [a, b] of rows) for (const q of [-1, 1]) { const pw = w * 0.34, x = c + q * w * 0.22, y = h * (a + b) / 2, ph = h * (b - a); for (const t of [-1, 1]) { F.box(key, pw, 0.03, 0.02, x, y + t * ph / 2, 0.03, 0, 0, 0, 0); F.box(key, 0.03, ph, 0.02, x + t * pw / 2, y, 0.03, 0, 0, 0, 0); } F.box(key, pw - 0.1, ph - 0.1, 0.014, x, y, 0.027, 0, 0, 0, 0.005); }
  F.lathe('brass', [[0.001, 0], [0.03, 0], [0.032, 0.02], [0.016, 0.03], [0.014, 0.05], [0.032, 0.065], [0.03, 0.085], [0.001, 0.095]].map(([r, y]) => [r, y]), 0, 0, 0, 16); { const g = F.buckets.get('brass').at(-1); g.applyMatrix4(F.m.clone().invert()); g.rotateX(PI / 2); g.translate(c + s * w * 0.42, h * 0.43, 0.022); g.applyMatrix4(F.m); }
  for (const y of [0.12, 0.5, 0.88]) F.tube('brass', [0, h * y - 0.06, 0.02], [0, h * y + 0.06, 0.02], 0.011, 8);
}

/* ------------------------------------------------------------------ the roof */
function roof(F) {
  const z0 = BACK + W / 2 + 0.02, z1 = -W / 2 - 0.02, a = FACE + 0.42, b = H + 0.62, ya = E - 0.02, yb = T;
  for (const s of [-1, 1]) {
    F.pitch('slate', [s * a, ya, z0], [s * a, ya, z1], [s * b, yb, z0], [s * b, yb, z1]);
    // The hall's clerestory kerb, and its glass on iron bars.
    F.span('lead', Math.min(s * b, s * (b - 0.14)), Math.max(s * b, s * (b - 0.14)), T - 0.05, T + 0.16, z0, z1, 0.02); const e = [b - 0.07, T + 0.17], top = R - 0.08;
    F.pitch('roofGlass', [s * e[0], e[1], z0], [s * e[0], e[1], z1], [s * 0.1, top, z0], [s * 0.1, top, z1], 0.008);
    const n = Math.round((z1 - z0) / 0.62); for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n, big = i % 5 === 0; F.beam('joinery', [s * e[0], e[1] + 0.02, z], [s * 0.08, top + 0.02, z], big ? 0.07 : 0.035, big ? 0.1 : 0.05); }
    for (const t of [0.33, 0.67]) F.beam('joinery', [s * (e[0] + (0.1 - e[0]) * t), e[1] + (top - e[1]) * t - 0.03, z0], [s * (e[0] + (0.1 - e[0]) * t), e[1] + (top - e[1]) * t - 0.03, z1], 0.05, 0.06);
    // Two chimney breasts a side, and a hood's cowl over every laboratory.
    for (let k = 0; k < HOUSE.rooms; k++) { const x = s * (OUTER - 0.55), z = mid(k), y = E + (T - E) * (a - Math.abs(x)) / (a - b); F.tube('lead', [x, y - 0.1, z], [x, y + 1.25, z], 0.19, 20); F.lathe('lead', [[0.19, 0], [0.34, -0.05], [0.33, 0.02], [0.06, 0.26], [0.001, 0.28]], x, y + 1.5, z, 22); for (let q = 0; q < 4; q++) F.tube('castIron', [x + Math.cos(q * PI / 2) * 0.18, y + 1.2, z + Math.sin(q * PI / 2) * 0.18], [x + Math.cos(q * PI / 2) * 0.2, y + 1.5, z + Math.sin(q * PI / 2) * 0.2], 0.012, 6); F.box('lead', 0.7, 0.05, 0.7, x, y + 0.03, z, 0, 0, s * Math.atan2(E - T, a - b), 0); }
    for (const z of [mid(0) - 7.75, mid(2) - 7.75]) { const x = s * 7.6, y = E + (T - E) * (a - 7.6) / (a - b); F.box('brick', 1.5, 2.9, 0.8, x, y + 0.7, z, 0, 0, 0, 0.01); F.box('dressed', 1.7, 0.16, 1.0, x, y + 2.2, z, 0, 0, 0, 0.02); for (const q of [-0.45, 0, 0.45]) F.lathe('brick', [[0.13, 0], [0.15, 0.03], [0.11, 0.5], [0.13, 0.55], [0.1, 0.55]], x + q, y + 2.28, z, 16); }
  }
  F.tube('lead', [0, R - 0.02, z0], [0, R - 0.02, z1], 0.09, 12);
  // A cupola on the ridge over the porch end, with its vane.
  F.box('joinery', 1.3, 0.9, 1.3, 0, R + 0.35, -3.2, 0, 0, 0, 0.02); for (const s of [-1, 1]) for (const q of [0, 1]) F.at(0, 0, -3.2, q * PI / 2, () => { for (let i = 0; i < 6; i++) F.box('doorGreen', 0.9, 0.09, 0.03, 0, R + 0.08 + i * 0.11, s * 0.66, s * 0.5, 0, 0, 0); });
  F.lathe('copper', [[0.95, 0], [0.9, 0.06], [0.74, 0.34], [0.42, 0.66], [0.1, 0.84], [0.05, 1.1], [0.09, 1.16], [0.001, 1.24]], 0, R + 0.8, -3.2, 30); F.tube('castIron', [0, R + 2.0, -3.2], [0, R + 3.1, -3.2], 0.022, 8); F.beam('castIron', [-0.55, R + 2.8, -3.2], [0.6, R + 2.8, -3.2], 0.02, 0.05); F.box('castIron', 0.3, 0.26, 0.014, -0.46, R + 2.86, -3.2, 0, 0, 0, 0);
}

/* ------------------------------------------------------------------ the hall */
function hall(F, g) {
  const z0 = BACK + W, z1 = -W, n = HOUSE.rooms;
  for (const s of [-1, 1]) F.at(0, 0, 0, -s * PI / 2, () => {
    // +z looks into the hall; x = s z runs along it. The wall's own thickness is from -INNER to -H.
    const f = z => s * z, lo = Math.min(f(z0), f(z1)), hi = Math.max(f(z0), f(z1)), doors = Array.from({ length: n }, (_, k) => ({ a: f(mid(k)) - DOOR.room, b: f(mid(k)) + DOOR.room, lo: 0, hi: DOOR.roomTop })), low = doors.map(d => ({ ...d, hi: 1.5 })), up = doors.map(d => ({ ...d, lo: 1.5, hi: DOOR.roomTop + 0.75 }));
    F.wall('glazed', lo, hi, 0, 1.5, -INNER + 0.02, -H, low); F.wall('plaster', lo, hi, 1.5, T + 0.02, -INNER + 0.02, -H, up);
    for (const [q, d] of doors.entries()) {
      const c = (d.a + d.b) / 2, h = DOOR.roomTop;
      // The opening: oak linings, an architrave, a fanlight over a transom, the leaf folded back into the laboratory.
      for (const t of [-1, 1]) { F.box('oak', 0.05, h, W + 0.02, c + t * (DOOR.room - 0.025), h / 2, -H - W / 2, 0, 0, 0, 0.005); F.box('oak', 0.16, h + 0.8, 0.045, c + t * (DOOR.room + 0.075), (h + 0.8) / 2, -H + 0.022, 0, 0, 0, 0.01); }
      F.box('oak', DOOR.room * 2, 0.09, W + 0.02, c, h + 0.0, -H - W / 2, 0, 0, 0, 0.005); F.box('oak', DOOR.room * 2 + 0.5, 0.12, 0.09, c, h + 0.84, -H + 0.044, 0, 0, 0, 0.012); for (let i = 1; i < 6; i++) F.box('joinery', 0.03, 0.68, 0.05, c - DOOR.room + i * DOOR.room / 3, h + 0.4, -H - 0.12, 0, 0, 0, 0); F.box('pane', DOOR.room * 2, 0.7, 0.006, c, h + 0.395, -H - 0.12, 0, 0, 0, 0);
      const room = q * 2 + (s > 0 ? 0 : 1), sign = placard(ROOM_NAMES[room], { w: 1.15, h: 0.24, fg: '#1d1a16', bg: '#cfc6ae' }); sign.position.set(c - DOOR.room - 0.9, 2.1, -H + 0.022).applyMatrix4(F.m); sign.rotation.y = -s * PI / 2; sign.userData.noMerge = true; g.add(sign); F.ctx.own(sign.geometry, sign.material, sign.material.map); F.box('oakDark', 1.23, 0.32, 0.02, c - DOOR.room - 0.9, 2.1, -H + 0.01, 0, 0, 0, 0.004);
    }
    // A black tile skirting, an oak rail along the head of the dado, pilasters between the doors, a cornice.
    let x = lo; for (const d of [...doors].sort((p, q) => p.a - q.a).concat({ a: hi + 0.15, b: 0 })) { const e = d.a - 0.155; F.box('benchTop', e - x, 0.18, 0.02, (x + e) / 2, 0.09, -H + 0.01, 0, 0, 0, 0); F.box('oak', e - x, 0.07, 0.05, (x + e) / 2, 1.52, -H + 0.025, 0, 0, 0, 0.008); x = d.b + 0.155; }
    for (let k = 0; k <= n; k++) { const c = f(-W / 2 - k * (HOUSE.long + W)), e = k === 0 || k === n; if (!e) { F.box('dressed', 0.5, T - 1.6, 0.1, c, 1.56 + (T - 1.6) / 2, -H + 0.05, 0, 0, 0, 0.012); F.box('dressed', 0.66, 0.16, 0.18, c, T - 0.34, -H + 0.09, 0, 0, 0, 0.015); } }
    F.cornice('ceiling', [lo, T - 0.22, -H], [hi, T - 0.22, -H], 0.22, 0.2, [0, 1]);
  });
  // The ends, lined inside.
  F.wall('plaster', -INNER, INNER, 0, T + 0.02, -W, -W / 2 - 0.001, [{ a: -DOOR.front, b: DOOR.front, lo: 0, hi: DOOR.frontTop }, { a: -1.5, b: 1.5, lo: 5.4, hi: 8 }].slice(0, 1)); F.wall('plaster', -INNER, INNER, 0, T + 0.02, BACK + W / 2 + 0.001, BACK + W, [{ a: -2.1, b: 2.1, lo: 1.4, hi: 7.2 }]);
  // Iron principals under the glass: rafters, a tie, a king rod, a turned boss.
  for (let k = 0, m = n * 4; k <= m; k++) { const z = z0 + 0.3 + (z1 - z0 - 0.6) * k / m; for (const s of [-1, 1]) { F.beam('castIron', [s * (H + 0.5), T + 0.1, z], [0, R - 0.24, z], 0.07, 0.12); F.tube('castIron', [s * (H - 0.02), T - 0.5, z], [s * (H - 0.9), T + 0.38, z], 0.022, 8); F.box('castIron', 0.12, 0.5, 0.2, s * (H - 0.06), T - 0.5, z, 0, 0, 0, 0.01); } F.tube('castIron', [-H, T + 0.12, z], [H, T + 0.12, z], 0.018, 8); F.tube('castIron', [0, T + 0.12, z], [0, R - 0.3, z], 0.016, 8); F.ball('castIron', 0.05, 0, T + 0.12, z, 1, 10); }
  // Globes on long rods down the middle.
  for (let k = 0; k < n * 2; k++) { const z = mid(k >> 1) + (k % 2 ? -1 : 1) * HOUSE.long / 4, y = 4.5; F.tube('brass', [0, y + 0.26, z], [0, T + 0.1, z], 0.012, 8); F.lathe('brass', [[0.001, 0.3], [0.05, 0.28], [0.09, 0.2], [0.1, 0.16]], 0, y, z, 18); F.ball('lantern', 0.17, 0, y, z, 1, 22); F.lamp(g, 0, y - 0.3, z, { intensity: 11, distance: 13, color: WARM }); }
  // THE TOUCHSTONE, in the middle of the floor: a slab of black basanite on a plinth, streaked with the metals that have been rubbed on it.
  const q = mid(1) + 7.75; F.box('dressed', 0.95, 0.12, 0.95, 0, 0.06, q, 0, 0, 0, 0.015); F.box('marble', 0.74, 0.74, 0.74, 0, 0.49, q, 0, 0, 0, 0.012); F.box('dressed', 0.9, 0.1, 0.9, 0, 0.91, q, 0, 0, 0, 0.018); F.turned(0, 0.985, q, 0.5, 0, 0, () => { F.chunk('touch', 0.62, 0.15, 0.5, 0, 0.14, 0, 0); for (let i = 0; i < 7; i++) F.box(['gold', 'copper', 'bright'][i % 3], 0.014 + (i % 2) * 0.006, 0.0016, 0.2 + (i * 7 % 5) * 0.03, -0.21 + i * 0.07, 0.2158, 0.01 * (i % 3), 0, 0.1 - i * 0.03, 0, 0); });
  // Oak settles between the doors, radiators behind them, a clock over the front door.
  for (const s of [-1, 1]) for (let k = 0; k < n; k++) for (const t of [-1, 1]) { const z = mid(k) + t * 4.6; if (t > 0 === s > 0 && k % 2) settle(F, s, z); else radiator(F, s, z); }
  F.lathe('oakDark', [[0.001, 0], [0.4, 0], [0.42, 0.04], [0.36, 0.1], [0.34, 0.09]], 0, 0, 0, 36); { const c = F.buckets.get('oakDark').at(-1); c.rotateX(-PI / 2); c.translate(0, 4.5, -W); }
  F.cyl('enamelWhite', 0.34, 0.34, 0.02, 36, 0, 4.5, -W - 0.06, PI / 2, 0, 0, 0); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; F.box('ink', 0.016, i % 3 ? 0.04 : 0.07, 0.004, Math.sin(a) * 0.285, 4.5 + Math.cos(a) * 0.285, -W - 0.072, 0, 0, -a, 0); } F.box('ink', 0.016, 0.19, 0.005, 0.05, 4.5 + 0.075, -W - 0.076, 0, 0, 0.6, 0); F.box('ink', 0.011, 0.26, 0.005, -0.1, 4.53, -W - 0.08, 0, 0, -1.25, 0);
}
function settle(F, s, z) { F.at(s * (H - 0.3), 0, z, -s * PI / 2, () => { F.box('oak', 1.9, 0.045, 0.44, 0, 0.45, 0.02, 0, 0, 0, 0.008); for (const q of [-1, 0, 1]) { F.box('oak', 0.06, 0.43, 0.4, q * 0.88, 0.215, 0.02, 0, 0, 0, 0.006); if (q) F.box('oak', 0.06, 0.28, 0.42, q * 0.92, 0.6, 0.02, 0, 0, 0, 0.01); } for (let i = 0; i < 4; i++) F.box('oak', 1.84, 0.09, 0.022, 0, 0.56 + i * 0.11, -0.2, -0.08, 0, 0, 0.005); F.box('oak', 1.96, 0.05, 0.06, 0, 1.0, -0.22, 0, 0, 0, 0.01); }); }
function radiator(F, s, z) { F.at(s * (H - 0.14), 0, z, -s * PI / 2, () => { for (let i = 0; i < 14; i++) { const x = -0.58 + i * 0.09; for (const q of [-0.045, 0.045]) F.tube('castIron', [x, 0.14, q], [x, 0.86, q], 0.021, 8); for (const y of [0.13, 0.87]) F.box('castIron', 0.07, 0.07, 0.15, x, y, 0, 0, 0, 0, 0.02); } F.tube('copper', [0.66, 0.16, 0], [0.66, 0, 0], 0.014, 8); F.tube('copper', [0.6, 0.16, 0], [0.66, 0.16, 0], 0.014, 8); }); }

/** The shell of one laboratory: tiled and plastered walls, its ceiling on iron joists. One group, so it can be put away with what is in it. */
export function roomShell(F, g, room) {
  const s = room % 2 ? -1 : 1, k = room >> 1, L = HOUSE.long, D = HOUSE.deep, hole = (c, half, lo, hi) => ({ a: c - half, b: c + half, lo, hi });
  const line = (x0, x1, z, holes = []) => { const deep = holes.some(h => h.lo > 1) ? W / 2 - 0.002 : 0.03; const cut = (a, b) => holes.map(h => ({ ...h, lo: Math.max(a, h.lo), hi: Math.min(b, h.hi) })).filter(h => h.hi > h.lo); F.wall('glazed', x0, x1, 0, 1.5, z - deep, z, cut(0, 1.5)); F.wall('plaster', x0, x1, 1.5, C, z - deep, z, cut(1.5, C)); let x = x0; for (const h of [...holes.filter(h => h.lo < 1.5), { a: x1, b: x1 }].sort((p, q) => p.a - q.a)) { if (h.a - x > 0.05) F.box('benchTop', h.a - x, 0.05, 0.035, (x + h.a) / 2, 1.525, z + 0.012, 0, 0, 0, 0.006); x = h.b; } };
  // In the room's frame: origin on the floor in the middle of the window wall's inner face, +z to the hall, +x to the right of one coming in.
  // The window wall is two leaves: its inner one is this room's.
  F.wall('glazed', -L / 2, L / 2, 0, 1.49, -W / 2, 0); F.wall('plaster', -L / 2, L / 2, 1.49, C + 0.3, -W / 2, 0, [-1, 1].map(q => hole(q * BENCH_OFF, WINDOW.half, WINDOW.sill, WINDOW.head)));
  const front = room < 2 ? FRONT.map(x => hole(OUTER - x, FRONT_HALF, WINDOW.sill, WINDOW.head)) : [];
  // Its two ends, and the wall to the hall.
  F.at(-L / 2, 0, 0, PI / 2, () => line(-D, 0, 0, s < 0 ? front.map(h => ({ ...h, a: -h.b, b: -h.a })) : [])); F.at(L / 2, 0, 0, -PI / 2, () => line(0, D, 0, s > 0 ? front : []));
  F.at(0, 0, D, PI, () => line(-L / 2, L / 2, 0, [hole(0, DOOR.room + 0.0, 0, DOOR.roomTop + 0.75)]));
  for (const t of [-1, 1]) F.box('oak', 0.15, DOOR.roomTop + 0.8, 0.045, t * (DOOR.room + 0.075), (DOOR.roomTop + 0.8) / 2, D - 0.023, 0, 0, 0, 0.01); F.box('oak', DOOR.room * 2 + 0.5, 0.12, 0.08, 0, DOOR.roomTop + 0.84, D - 0.04, 0, 0, 0, 0.012);
  for (const t of [-1, 1]) F.at(t * (DOOR.room + 0.16), 0.01, D - 0.1, PI, () => leaf(F, 'oak', DOOR.room - 0.03, DOOR.roomTop - 0.04, -t, { glass: true }));
  F.span('ceiling', -L / 2, L / 2, C, C + 0.14, 0, D, 0); for (let i = 0; i <= 6; i++) { const x = -L / 2 + 0.3 + (L - 0.6) * i / 6; F.box('paintGrey', 0.15, 0.02, D - 0.02, x, C - 0.23, D / 2, 0, 0, 0, 0); F.box('paintGrey', 0.15, 0.02, D - 0.02, x, C - 0.012, D / 2, 0, 0, 0, 0); F.box('paintGrey', 0.016, 0.2, D - 0.02, x, C - 0.12, D / 2, 0, 0, 0, 0); }
  // Four lamps under enamel shades, clear of the benches' work.
  for (const x of [-BENCH_OFF - 2.3, -BENCH_OFF + 2.3, BENCH_OFF - 2.3, BENCH_OFF + 2.3]) { const z = 3.0, y = 3.15; F.tube('castIron', [x, y + 0.3, z], [x, C - 0.02, z], 0.011, 8); F.lathe('enamel', [[0.035, 0.3], [0.05, 0.29], [0.06, 0.2], [0.13, 0.14], [0.27, 0.02], [0.28, 0.0]], x, y, z, 30); F.lathe('enamelWhite', [[0.272, 0.0], [0.262, 0.018], [0.125, 0.13], [0.04, 0.17]], x, y, z, 30); F.ball('lantern', 0.055, x, y + 0.06, z, 1.3, 16); F.lamp(g, x, y - 0.12, z, { intensity: 10, distance: 11 }); }
  void k;
}
