/**
 * quicklight/units.js — The process units the packer (`plant.js`) stands between the alleys: each a whole piece of plant on its own plot, drawn from the
 * parts every refinery has (`parts.js`). A builder draws round (0, 0) on y = 0 in the frame it is called in, its long side along x, inside its plot.
 *
 *   column      a fractionating column: skirt, jacketed shell, platforms with caged ladders between, the overhead vapour line down its side
 *   finfan      a bank of air coolers on legs: headers, finned tubes, two fans under them
 *   structure   three floors of steel round a tall vessel, with exchangers on them and a stair up
 *   hdrum       a reflux drum on saddles: a platform on its back, relief valves, a level glass
 *   exchangers  two shell-and-tube exchangers, one on the other
 *   pumps       three pump sets under their headers
 *   skid        packaged plant: an electrical house, an air compressor and its receiver, a transformer, or a chemical dosing set
 *   pot         a knock-out pot on legs
 *   station     a valve station, or a firewater monitor on its hydrant
 */

import { out, shell, vessel, hvessel, band, pipe, flange, valve, nozzle, gauge, cagedLadder, ringPlatform, bulkhead, stair, hsec, frame, motor, pumpSet, exchanger, deck } from './parts.js';

const PI = Math.PI, TAU = PI * 2;
const pick = (s, a) => a[Math.min(a.length - 1, Math.floor((s * 997 % 1) * a.length))];

export function column(F, s) {
  const r = 0.9 + s * 0.9, h = 16 + s * 18, key = pick(s, ['cladding', 'cladding', 'jacketDull', 'tankWhite', 'cladding']), base = 3.3, t0 = s * 37 % TAU, arc = 3.5, swage = s > 0.45 && s < 0.8, r2 = swage ? r * 0.76 : r, hs = h * 0.55;
  const rAt = y => (y < base + hs ? r : r2);
  F.cyl('concrete', r + 0.62, r + 0.62, 0.5, 8, 0, 0.2, 0, 0, PI / 8);
  shell(F, 'skirt', [[r + 0.16, 0], [r + 0.13, base - 0.25], [r + 0.02, base]], 0, 0.4, 0, 28);
  if (F.lod < 2) { F.at(0, 0, 0, t0 + 0.6, () => { F.box('void', 0.62, 1.3, 0.1, 0, 1.25, r + 0.12, 0, 0, 0, 0); F.box('concrete', 0.86, 0.12, 0.2, 0, 1.96, r + 0.12); for (const q of [-1, 1]) F.box('concrete', 0.12, 1.4, 0.2, q * 0.37, 1.25, r + 0.12); }); for (let i = 0; i < 12; i++) { const [a, b] = out(i / 12 * TAU, r + 0.26); F.at(a, 0, b, i / 12 * TAU, () => { F.box('steel', 0.2, 0.28, 0.02, 0, 0.6, 0.02, 0, 0, 0, 0); F.cyl('steel', 0.022, 0.022, 0.3, 5, 0, 0.62, 0.06); }); } }
  const prof = [[r, 0], [r, swage ? hs - 0.01 : h]]; if (swage) prof.push([r2, hs + r * 0.55], [r2, h]);
  for (let i = 1; i <= 6; i++) prof.push([r2 * Math.cos(i / 6 * PI / 2), h + r2 * 0.5 * Math.sin(i / 6 * PI / 2)]);
  shell(F, key, prof, 0, base + 0.4, 0, 30);
  const y0 = base + 0.4, tops = []; for (let y = 8.5; y < y0 + h - 1.4; y += 6) tops.push(y); tops.push(y0 + h - 0.15);
  let from = 0.45;
  tops.forEach((y, k) => {
    const last = k === tops.length - 1, rr = rAt(y - 0.4), a = t0 + (k % 2 ? arc - 0.5 : 0.5);
    ringPlatform(F, 0, y, 0, rr, 0.98, t0, last ? t0 + TAU : t0 + arc);
    cagedLadder(F, 0, 0, Math.max(rr, rAt(from)), a, from, y + 1.0);
    if (F.lod < 2 && !last) { const m = t0 + arc * 0.72, [mx, mz] = out(m, rr - 0.05), [dx, dz] = out(m, 1); nozzle(F, key, [mx, y + 1.0, mz], [dx, 0, dz], 0.27, 0.16); band(F, 'galv', 0, y + 2.4, 0, rr, 0.06, 0.02, 30); }
    from = y;
  });
  // The overhead line, and what goes up with it, on the side the platforms leave clear.
  const top = y0 + h + r2 * 0.5, tp = t0 - 0.85, [px, pz] = out(tp, r + 0.62), R = 0.17 + s * 0.1, off = out(tp, 0.62);
  pipe(F, key === 'tankWhite' ? 'cladding' : key, [[0, top - 0.1, 0], [0, top + 0.95, 0], [px, top + 0.95, pz], [px, 1.0, pz], [px + off[0] * 0.5, 1.0, pz + off[1] * 0.5]], R, { seg: 14, bend: R * 2.6, laps: 2.4 });
  for (const [k, dt, rr, hh, mat] of [[0, -1.35, 0.08, 0.86, 'pipeBare'], [1, -1.72, 0.06, 0.62, 'pipeGrey'], [2, -2.0, 0.1, 0.4, 'cladding']]) {
    const t = t0 + dt, H = y0 + h * hh, e = rAt(H), [a, b] = out(t, r + 0.3 + rr), [c, d] = out(t, e - 0.05); pipe(F, mat, [[c, H, d], [a, H, b], [a, 0.7, b]], rr, { seg: 9, bend: rr * 3.5 }); if (k < 2 && F.lod === 0) valve(F, [a, 1.5, b], [0, 1, 0], rr, { up: [...out(t, 1)].flatMap((v, i) => (i ? [0, v] : [v])) });
  }
  // The clips that hold them, the vent and the davit on top.
  if (F.lod < 2) for (let y = 5; y < y0 + h - 2; y += 4.2) { const [a, b] = out(tp, rAt(y) - 0.02); F.beam('steel', [a, y, b], [px, y, pz], 0.1, 0.06); }
  F.tube('steel', [r2 * 0.5, top - 0.35, 0], [r2 * 0.5, top + 2.1, 0], 0.05, 6); const [da, db] = out(t0 + 2, r2 + 0.4); pipe(F, 'rail', [[da, y0 + h, db], [da, y0 + h + 2.6, db], [da * 1.7, y0 + h + 2.6, db * 1.7]], 0.05, { seg: 6, bend: 0.4 });
}

export function finfan(F, s) {
  const H = 7.2, k = pick(s, ['frame', 'steel', 'frame']);
  for (const x of [-3.4, 0, 3.4]) for (const z of [-2.6, 2.6]) { F.box('concrete', 0.6, 0.34, 0.6, x, 0.13, z); hsec(F, k, [x, 0.3, z], [x, H, z], 0.26, 0.24); }
  for (const z of [-2.6, 2.6]) { hsec(F, k, [-3.6, H, z], [3.6, H, z], 0.32, 0.2); hsec(F, k, [-3.4, 3.6, z], [3.4, 3.6, z], 0.2, 0.14); F.beam(k, [-3.4, 0.4, z], [0, 3.5, z], 0.08, 0.08); F.beam(k, [0, 3.7, z], [3.4, H - 0.2, z], 0.08, 0.08); } for (const x of [-3.4, 0, 3.4]) hsec(F, k, [x, H, -2.6], [x, H, 2.6], 0.3, 0.18);
  // The bundle: tubes with their fins in a galvanised frame, a header box with its plugs at each end.
  F.box('galv', 7.0, 0.62, 5.5, 0, H + 1.05, 0); F.box('fins', 6.7, 0.3, 5.1, 0, H + 1.42, 0, 0, 0, 0, 0);
  for (const z of [-2.68, 2.68]) F.box('galv', 7.1, 0.8, 0.08, 0, H + 1.4, z, 0, 0, 0, 0);
  for (const e of [-1, 1]) { F.box('pipeGrey', 0.24, 0.52, 5.2, e * 3.62, H + 1.42, 0); if (!F.lod) for (let i = 0; i < 26; i++) for (const q of [0.12, -0.12]) F.tube('steel', [e * 3.73, H + 1.42 + q, -2.4 + i * 0.192], [e * 3.77, H + 1.42 + q, -2.4 + i * 0.192], 0.035, 6);
    pipe(F, 'cladding', [[e * 3.62, H + 1.7, -1.5], [e * 3.62, H + 2.25, -1.5], [e * 3.62, H + 2.25, 2.95], [e * 3.62, 1.0, 2.95], [e * 2.4, 1.0, 2.95]], 0.17, { seg: 12, laps: 2 }); for (const z of [0, 1.5]) nozzle(F, 'pipeGrey', [e * 3.62, H + 1.66, z], [0, 1, 0], 0.13, 0.28);
    deck(F, 'grating', e > 0 ? 3.45 : -4.15, e > 0 ? 4.15 : -3.45, -3.0, 3.0, H + 0.2); F.railing('rail', [[e * 3.5, H + 0.2, -3.0], [e * 4.12, H + 0.2, -3.0], [e * 4.12, H + 0.2, 2.6]], { h: 1.05, step: 1.4, r: 0.018 }); for (const z of [-2.6, 0, 2.6]) F.beam(k, [e * 3.3, H + 0.1, z], [e * 4.1, H + 0.1, z], 0.08, 0.14); }
  // Two fans blowing up through it: a bell, six blades, a guard, a motor slung under.
  for (const x of [-1.75, 1.75]) { shell(F, 'galv', [[1.72, -0.62], [1.56, -0.42], [1.52, 0.1]], x, H + 0.68, 0, 26); shell(F, 'galv', [[1.50, 0.1], [1.54, -0.42], [1.71, -0.62]], x, H + 0.68, 0, 26); for (let i = 0; i < 6; i++) F.turned(x, H + 0.34, 0, 0, i / 6 * TAU + s * 9, 0, () => F.box('shedPale', 1.12, 0.03, 0.3, 0.82, 0, 0, 0.42, 0, 0, 0)); F.cyl('darkSteel', 0.24, 0.24, 0.2, 14, x, H + 0.34, 0);
    F.tube('steel', [x, H - 0.55, 0], [x, H + 0.3, 0], 0.05, 6); hsec(F, k, [x, H - 0.55, -2.6], [x, H - 0.55, 2.6], 0.16, 0.12); if (F.lod < 2) F.turned(x, H - 0.95, 0.5, 0, 0, PI / 2, () => motor(F, 0, 0, 0, 0.2, 0.6)); }
  cagedLadder(F, -3.95, 2.4, 0, PI, 0.1, H + 1.2, { off: 0.15 }); bulkhead(F, 0, 3.2, 2.74, 0);
  valve(F, [-2.6, 1.0, 2.95], [1, 0, 0], 0.15); pipe(F, 'cladding', [[-2.4, 1.0, 2.95], [2.4, 1.0, 2.95]], 0.12, { seg: 10 }); for (const x of [-1.6, 1.6]) F.box('concrete', 0.3, 0.85, 0.3, x, 0.4, 2.95);
}

export function structure(F, s) {
  const L = [4.4, 8.8, 13.2], q = 2.75, key = pick(s, ['frame', 'steel', 'frame']);
  frame(F, -q, q, -q, q, 0, L, { key, d: 0.3 });
  const vk = pick(s * 1.7, ['cladding', 'tankWhite', 'jacketDull', 'pipeGrey']), r = 0.95 + s * 0.35; vessel(F, vk, 1.0, 5.4, -1.0, r, 9.4, { top: 0.5, bot: 0.5 }); shell(F, vk, [[0.16, 0], [r * 0.5, 0.9]], 1.0, 4.4, -1.0, 16);
  for (const h of [0, 1, 2]) for (const t of [0.4, 2.5, 4.6]) { const [a, b] = out(t, r - 0.05); F.box('steel', 0.18, 0.3, 0.34, 1.0 + a * 1.12, L[h] + (h ? 0 : 1.05) + 0.18, -1.0 + b * 1.12, 0, t, 0, 0); }
  exchanger(F, -0.6, L[0] + 1.0, 1.7, 0.42, 2.6, { floor: L[0], key: 'cladding' }); hvessel(F, 'pipeGrey', -0.5, L[1] + 1.05, 1.75, 0.55, 2.4); for (const x of [-1.2, 0.2]) F.box('steel', 0.14, 0.55, 0.9, x, L[1] + 0.3, 1.75, 0, 0, 0, 0);
  for (let i = 0; i < 3; i++) stair(F, [-2.3, i ? L[i - 1] : 0.1, i % 2 ? 2.2 : -2.4], [-2.3, L[i], i % 2 ? -1.7 : 1.5], 0.72);
  pipe(F, vk, [[1.0, 14.8 + r * 0.5, -1.0], [1.0, 16.0 + r * 0.5, -1.0], [2.98, 16.0 + r * 0.5, -1.0], [2.98, 0.8, -1.0], [2.98, 0.8, 1.6]], 0.16, { laps: 2.4 });
  pipe(F, 'pipeBare', [[1.0, 4.5, -1.0], [1.0, 3.2, -1.0], [1.0, 3.2, 2.0], [1.0, 0.8, 2.0], [2.6, 0.8, 2.0]], 0.11, {}); pipe(F, 'pipeOchre', [[-0.6, L[0] + 1.5, 1.7], [-0.6, L[1] - 0.6, 1.7], [-0.6, L[1] - 0.6, 2.98], [-0.6, 0.6, 2.98], [0.6, 0.6, 2.98]], 0.08, { seg: 9 });
  valve(F, [1.0, 2.2, 2.0], [0, 1, 0], 0.11, { up: [0, 0, 1] }); valve(F, [2.98, 1.7, -1.0], [0, 1, 0], 0.15, { up: [1, 0, 0] });
  hsec(F, 'rail', [-0.6, L[2] + 2.6, -q], [-0.6, L[2] + 2.6, q], 0.24, 0.16); for (const z of [-q, q]) hsec(F, key, [-0.6, L[2], z], [-0.6, L[2] + 2.5, z], 0.18, 0.16); F.box('rail', 0.3, 0.4, 0.5, -0.6, L[2] + 2.2, 0.5); F.tube('steel', [-0.6, L[2] + 1.2, 0.5], [-0.6, L[2] + 2.0, 0.5], 0.012, 4);
}

export function hdrum(F, s) {
  const key = pick(s, ['cladding', 'tankWhite', 'pipeGrey', 'jacketDull']), r = 1.05, Y = 2.75;
  F.box('concrete', 6.6, 0.34, 2.6, 0, 0.13, 0); for (const x of [-1.7, 1.7]) { F.box('concrete', 0.42, 1.35, 2.0, x, 0.95, 0); F.prism('concrete', [[-1.0, 0], [1.0, 0], [1.0, 0.55], ...Array.from({ length: 9 }, (_, i) => { const a = -0.9 + i * 0.225; return [-Math.sin(a) * 1.1, 1.13 - Math.cos(a) * 1.08]; }), [-1.0, 0.55]], 0.42, g => { g.rotateY(PI / 2); g.translate(x - 0.21, 1.6, 0); }); }
  hvessel(F, key, 0, Y, 0, r, 4.6); for (const x of [-2.3, 2.3]) F.turned(x, Y, 0, 0, 0, PI / 2, () => band(F, 'galv', 0, -0.03, 0, r, 0.06, 0.018));
  // On its back: a platform, two relief valves and the pipe that carries off what they let go.
  const T = Y + r + 0.35; deck(F, 'grating', -1.8, 1.8, -0.95, 0.95, T); for (const z of [-0.95, 0.95]) F.beam('steel', [-1.8, T - 0.07, z], [1.8, T - 0.07, z], 0.06, 0.12); for (const x of [-1.5, 0, 1.5]) { F.beam('steel', [x, T - 0.06, -0.95], [x, T - 0.06, 0.95], 0.06, 0.1); F.tube('steel', [x, Y + r * 0.95, 0], [x, T - 0.1, 0], 0.05, 5); }
  F.railing('rail', [[-1.8, T, -0.95], [1.8, T, -0.95], [1.8, T, 0.95], [-1.8, T, 0.95], [-1.8, T, 0.45]], { h: 1.05, step: 1.2, r: 0.018 }); cagedLadder(F, -1.8, 0.0, 0, -PI / 2, 0.3, T + 1.0, { off: 0.22 });
  for (const x of [-0.7, 0.3]) { F.tube(key, [x, T - 0.4, -0.3], [x, T + 0.25, -0.3], 0.09, 10); valve(F, [x, T + 0.55, -0.3], [0, 1, 0], 0.08, { up: [0, 0, 1], key: 'paintRed' }); pipe(F, 'pipeGrey', [[x, T + 0.85, -0.3], [x, T + 1.55, -0.3], [x, T + 1.55, -0.8]], 0.08, { seg: 9 }); } pipe(F, 'pipeGrey', [[-0.75, T + 1.55, -0.8], [1.2, T + 1.55, -0.8], [1.2, T + 4.2, -0.8]], 0.12, {});
  // The level glass on its bridle, the manway in the end, the drain and its valve.
  F.tube('steel', [0.9, Y - 0.75, r + 0.18], [0.9, Y + 0.75, r + 0.18], 0.04, 6); for (const q of [-0.6, 0.6]) F.tube('steel', [0.9, Y + q, r * 0.8], [0.9, Y + q, r + 0.18], 0.03, 5); F.box('darkSteel', 0.09, 0.9, 0.07, 0.9, Y, r + 0.27, 0, 0, 0, 0); F.box('pane', 0.04, 0.8, 0.02, 0.9, Y, r + 0.31, 0, 0, 0, 0);
  nozzle(F, key, [2.55, Y, 0], [1, 0, 0], 0.3, 0.42); pipe(F, 'cladding', [[-0.4, Y - r * 0.95, 0], [-0.4, 0.95, 0], [-0.4, 0.95, 1.25], [2.9, 0.95, 1.25]], 0.12, { laps: 2 }); valve(F, [1.0, 0.95, 1.25], [1, 0, 0], 0.11); F.box('concrete', 0.24, 0.6, 0.24, 2.4, 0.5, 1.2); gauge(F, [-0.9, 1.07, 1.25]); pipe(F, 'pipeOchre', [[-2.0, Y + r * 0.9, 0.3], [-2.0, Y + r + 0.5, 0.3], [-3.1, Y + r + 0.5, 0.3], [-3.1, 0.5, 0.3]], 0.1, { seg: 10 });
}

export function exchangers(F, s) {
  F.box('concrete', 6.8, 0.34, 2.2, 0, 0.13, 0); const k = pick(s, ['cladding', 'jacketDull', 'pipeGrey']);
  exchanger(F, 0.3, 1.15, 0, 0.56, 4.4, { key: k, floor: 0.3 }); exchanger(F, 0.3, 2.75, 0, 0.56, 4.4, { key: k }); for (const x of [-1.2, 1.4]) for (const z of [-0.5, 0.5]) F.box('steel', 0.2, 0.55, 0.03, x, 1.95, z, 0, 0, 0, 0);
  pipe(F, k, [[-2.35, 3.45, 0], [-2.35, 4.4, 0], [-2.35, 4.4, 1.0], [-2.35, 0.8, 1.0], [-3.2, 0.8, 1.0]], 0.15, { laps: 2 }); pipe(F, 'pipeBlue', [[1.53, 3.45, 0], [1.53, 3.95, 0], [3.35, 3.95, 0], [3.35, 0.6, 0]], 0.12, {}); valve(F, [-2.35, 2.3, 1.0], [0, 1, 0], 0.13, { up: [0, 0, 1] }); valve(F, [3.35, 1.5, 0], [0, 1, 0], 0.11, { up: [0, 0, 1] });
  pipe(F, 'pipeBare', [[1.4, 0.9, -0.7], [3.1, 0.9, -0.7]], 0.07, { seg: 8 }); gauge(F, [-0.6, 3.31, 0.1]); gauge(F, [2.2, 3.31, 0.1]);
}

export function pumps(F, s) {
  F.box('concrete', 6.0, 0.2, 2.3, 0, 0.04, 0); const b = pick(s, ['pumpBlue', 'motorGreen', 'pumpBlue']);
  for (const x of [-1.95, 0, 1.95]) {
    const p = pumpSet(F, x, 0.1, 0.12, PI / 2, 0.82, { body: b }), v = p.up, n = p.nose;
    pipe(F, 'pipeGrey', [v, [v[0], 2.75, v[2]], [v[0], 2.75, 0.62]], 0.085, { seg: 9 }); valve(F, [v[0], 1.85, v[2]], [0, 1, 0], 0.08, { up: [1, 0, 0] }); gauge(F, [v[0], 2.3, v[2] + 0.05], [0, 0, 1], 0.12);
    pipe(F, 'pipeGrey', [n, [n[0], n[1], -1.0], [n[0], 2.3, -1.0]], 0.1, { seg: 9 }); valve(F, [n[0], 1.55, -1.0], [0, 1, 0], 0.09, { up: [0, 0, -1] });
  }
  pipe(F, 'pipeOchre', [[-3.0, 2.75, 0.62], [3.0, 2.75, 0.62]], 0.14, { ends: true }); pipe(F, 'pipeGreen', [[-3.0, 2.3, -1.0], [3.0, 2.3, -1.0]], 0.16, { ends: true });
  for (const x of [-2.85, 2.85]) { for (const z of [-1.0, 0.62]) F.beam('frame', [x, 0.14, z], [x, z > 0 ? 2.6 : 2.14, z], 0.12, 0.12); F.beam('frame', [x, 2.08, -1.0], [x, 2.08, 0.62], 0.1, 0.12); }
}

export function skid(F, s) {
  const v = Math.floor(s * 4);
  if (v === 0) {   // an electrical house: ribbed sheet on a steel base, its door, louvres, cooler and cable entry
    const k = s < 0.13 ? 'shed' : 'shedPale'; F.box('concrete', 3.7, 0.2, 2.5, 0, 0.05, 0); F.box('darkSteel', 3.6, 0.2, 2.4, 0, 0.25, 0); F.box(k, 3.5, 2.5, 2.3, 0, 1.6, 0, 0, 0, 0, 0.03); F.box('roof', 3.75, 0.08, 2.55, 0, 2.93, 0, 0.03); for (const a of [-1.76, 1.76]) for (const b of [-1.16, 1.16]) F.box('galv', 0.08, 2.5, 0.08, a, 1.6, b);
    F.box('pipeGrey', 0.95, 2.05, 0.05, -0.8, 1.4, 1.17); F.box('darkSteel', 0.1, 0.03, 0.06, -0.48, 1.35, 1.21); F.box('pane', 0.35, 0.4, 0.01, -0.8, 1.95, 1.2, 0, 0, 0, 0); for (const q of [0.35, 1.2]) { F.box('darkSteel', 0.7, 0.8, 0.03, q, 1.6, 1.16, 0, 0, 0, 0); for (let i = 0; i < 7; i++) F.box('galv', 0.66, 0.09, 0.02, q, 1.27 + i * 0.11, 1.19, 0.6, 0, 0, 0); }
    F.box('shedPale', 0.5, 0.7, 0.9, 1.98, 1.7, 0); for (let i = 0; i < 6; i++) F.box('darkSteel', 0.02, 0.05, 0.8, 2.235, 1.45 + i * 0.1, 0, 0, 0, 0, 0); bulkhead(F, -0.1, 2.5, 1.16); for (const x of [-1.3, -1.1, -0.9]) F.tube('galv', [x, 0.1, -1.24], [x, 2.6, -1.24], 0.035, 6);
  } else if (v === 1) {   // an air compressor and its receiver under a sheet canopy
    F.box('concrete', 3.7, 0.2, 2.5, 0, 0.05, 0); for (const a of [-1.75, 1.75]) for (const b of [-1.15, 1.15]) F.beam('frame', [a, 0.15, b], [a, b > 0 ? 3.0 : 2.75, b], 0.1, 0.1); F.box('corrugated', 3.8, 0.05, 2.6, 0, 2.95, 0, -0.11); for (const b of [-1.15, 1.15]) F.beam('frame', [-1.8, b > 0 ? 3.0 : 2.75, b], [1.8, b > 0 ? 3.0 : 2.75, b], 0.1, 0.12);
    vessel(F, 'tankGrey', 1.15, 0.62, -0.25, 0.5, 1.5, { top: 0.5, bot: 0.4 }); for (const t of [0.5, 2.6, 4.7]) { const [a, b] = out(t, 0.42); F.box('steel', 0.08, 0.55, 0.06, 1.15 + a, 0.38, -0.25 + b, 0, t, 0, 0); } gauge(F, [1.15, 2.35, -0.25]); motor(F, -1.05, 0.72, -0.3, 0.27, 0.85); F.box('darkSteel', 2.2, 0.16, 0.9, -0.5, 0.26, -0.3); F.box('pumpBlue', 0.62, 0.7, 0.6, 0.05, 0.75, -0.3); for (const q of [-0.13, 0.17]) { for (let i = 0; i < 5; i++) F.box('pumpBlue', 0.26, 0.018, 0.4, 0.05 + q, 1.14 + i * 0.06, -0.3, 0, 0, 0, 0); F.tube('pumpBlue', [0.05 + q, 1.05, -0.3], [0.05 + q, 1.46, -0.3], 0.09, 10); }
    pipe(F, 'copper', [[0.2, 1.4, -0.3], [0.2, 1.75, -0.3], [1.15, 1.75, 0.1], [1.15, 1.7, 0.2]], 0.03, { seg: 7 }); pipe(F, 'pipeBlue', [[1.6, 1.4, -0.25], [1.72, 1.4, -0.25], [1.72, 3.6, -0.25]], 0.05, { seg: 8 }); bulkhead(F, -1.7, 2.3, 1.2);
  } else if (v === 2) {   // a transformer: its tank, the radiators either side, bushings, the oil conservator over it
    F.box('concrete', 3.7, 0.3, 2.5, 0, 0.1, 0); F.box('pipeGrey', 1.7, 1.75, 1.05, 0, 1.25, 0, 0, 0, 0, 0.04); F.box('pipeGrey', 1.85, 0.08, 1.2, 0, 2.15, 0); for (const z of [-1, 1]) for (let i = 0; i < (F.lod ? 7 : 14); i++) F.box('pipeGrey', 0.035, 1.35, 0.42, -0.72 + i * (F.lod ? 0.24 : 0.111), 1.3, z * 0.8, 0, 0, 0, 0); for (const z of [-1, 1]) for (const y of [0.68, 1.92]) F.tube('pipeGrey', [-0.8, y, z * 0.66], [0.8, y, z * 0.66], 0.06, 8);
    for (const x of [-0.5, 0, 0.5]) { shell(F, 'porcelain', [[0.05, 0], ...Array.from({ length: 12 }, (_, i) => [i % 2 ? 0.055 : 0.12, 0.05 + i * 0.05]), [0.04, 0.68]], x, 2.18, 0.2, 12, { flat: false }); F.tube('copper', [x, 2.8, 0.2], [x, 3.0, 0.2], 0.018, 6); } hvessel(F, 'pipeGrey', 0.1, 2.85, -0.42, 0.2, 1.2, { seg: 14, head: 0.3 }); for (const x of [-0.4, 0.6]) F.tube('pipeGrey', [x, 2.15, -0.42], [x, 2.7, -0.42], 0.035, 6);
    F.box('pipeGrey', 0.7, 1.3, 0.35, 1.35, 1.1, 0); for (const x of [-0.5, 0, 0.5]) pipe(F, 'rubber', [[x, 2.98, 0.2], [x, 3.5, 0.2], [x, 3.5, -1.15], [x, 0.1, -1.15]], 0.03, { seg: 6 });
  } else {   // a dosing set: two tanks in a kerbed tray, small pumps, a rack of small lines
    F.box('concrete', 3.7, 0.16, 2.5, 0, 0.03, 0); for (const [a, b, c, d] of [[-1.85, 1.85, -1.25, -1.12], [-1.85, 1.85, 1.12, 1.25], [-1.85, -1.72, -1.25, 1.25], [1.72, 1.85, -1.25, 1.25]]) F.span('coping', a, b, 0, 0.42, c, d); for (const [x, k] of [[-0.95, 'tankWhite'], [0.75, 'pipeOchre']]) { vessel(F, k, x, 0.12, -0.25, 0.68, 1.75, { top: 0.22, seg: 24 }); F.cyl('darkSteel', 0.2, 0.2, 0.08, 14, x, 2.05, -0.25); for (const y of [0.5, 1.1, 1.7]) band(F, 'galv', x, y, -0.25, 0.68, 0.05, 0.012, 24); F.box('pane', 0.04, 1.4, 0.02, x + 0.3, 1.0, 0.42, 0, 0, 0, 0); }
    for (const x of [-1.1, -0.3, 0.5]) { F.box('pumpBlue', 0.3, 0.32, 0.26, x, 0.32, 0.78); F.cyl('motorGreen', 0.09, 0.09, 0.28, 12, x, 0.62, 0.78); pipe(F, 'stainless', [[x + 0.1, 0.4, 0.86], [x + 0.1, 1.5, 0.86], [1.5, 1.5 + x * 0.05, 0.86]], 0.018, { seg: 6, bend: 0.08 }); } F.beam('galv', [1.5, 0.1, 0.86], [1.5, 2.1, 0.86], 0.08, 0.08); F.box('case', 0.4, 0.5, 0.16, 1.5, 1.75, 0.95); cagedLadder(F, -0.95, -0.25, 0.68, -PI / 2, 0.1, 2.3, { cage: false, off: 0.14 });
  }
}

export function pot(F, s) {
  const k = pick(s, ['pipeGrey', 'cladding', 'tankWhite']), r = 0.88; F.box('concrete', 2.5, 0.3, 2.2, 0, 0.1, 0); for (const a of [-0.62, 0.62]) for (const b of [-0.62, 0.62]) { hsec(F, 'steel', [a, 0.25, b], [a, 2.4, b], 0.15, 0.14); F.box('steel', 0.3, 0.03, 0.3, a, 0.26, b, 0, 0, 0, 0); } for (const b of [-0.62, 0.62]) F.beam('steel', [-0.62, 0.4, b], [0.62, 1.7, b], 0.05, 0.05); for (const a of [-0.62, 0.62]) F.beam('steel', [a, 1.7, -0.62], [a, 0.4, 0.62], 0.05, 0.05);
  vessel(F, k, 0, 2.0, 0, r, 3.6, { bot: 0.5 }); band(F, 'galv', 0, 2.3, 0, r, 0.1, 0.04); band(F, 'galv', 0, 5.4, 0, r, 0.06, 0.02);
  pipe(F, k, [[0, 1.65, 0], [0, 0.85, 0], [1.45, 0.85, 0]], 0.08, { seg: 9 }); valve(F, [0.85, 0.85, 0], [1, 0, 0], 0.07); pipe(F, 'cladding', [[r - 0.05, 4.6, 0], [1.5, 4.6, 0], [1.5, 0.3, 0]], 0.13, { laps: 1.6 }); pipe(F, 'cladding', [[0, 6.0, 0], [0, 6.7, 0], [-1.35, 6.7, 0], [-1.35, 0.4, 0]], 0.13, { laps: 1.6 }); nozzle(F, k, [0, 3.0, r - 0.06], [0, 0, 1], 0.24, 0.14);
  F.tube('steel', [-0.45, 2.6, r + 0.05], [-0.45, 4.4, r + 0.05], 0.03, 6); F.box('darkSteel', 0.08, 1.2, 0.06, -0.45, 3.5, r + 0.12, 0, 0, 0, 0); F.box('pane', 0.035, 1.1, 0.02, -0.45, 3.5, r + 0.155, 0, 0, 0, 0); for (const y of [2.7, 4.3]) F.tube('steel', [-0.45, y, 0.6], [-0.45, y, r + 0.05], 0.025, 5); cagedLadder(F, 0, 0, r, PI, 0.3, 6.2, { cage: false });
}

export function station(F, s) {
  if (s < 0.3) {   // a firewater monitor over its hydrant, and a hose box
    F.box('concrete', 1.2, 0.2, 1.1, -0.6, 0.06, 0); F.tube('hydrant', [-0.6, 0.15, 0], [-0.6, 1.25, 0], 0.13, 14); flange(F, [-0.6, 0.62, 0], [0, 1, 0], 0.12, { key: 'hydrant', pair: true }); shell(F, 'hydrant', [[0.19, 0], [0.19, 0.06], [0.1, 0.16], [0.02, 0.19]], -0.6, 1.25, 0, 14); for (const q of [-1, 1]) { F.tube('hydrant', [-0.6, 0.95, 0], [-0.6 + q * 0.32, 0.95, 0], 0.075, 12); F.tube('brass', [-0.6 + q * 0.3, 0.95, 0], [-0.6 + q * 0.39, 0.95, 0], 0.09, 12); }
    F.tube('hydrant', [-0.6, 1.3, 0], [-0.6, 1.75, 0], 0.075, 10); F.turned(-0.6, 1.8, 0, 0.5, 0.7, 0, () => { shell(F, 'hydrant', [[0.02, -0.12], [0.1, -0.08], [0.1, 0.08], [0.02, 0.12]], 0, 0, 0, 12); F.turned(0, 0, 0, PI / 2 - 0.9, 0, 0, () => shell(F, 'hydrant', [[0.085, 0], [0.06, 0.7], [0.075, 0.78], [0.06, 0.95]], 0, 0, 0, 12)); }); F.ring('darkSteel', 0.13, 0.012, -0.38, 1.7, 0, 0, PI / 2, 14, 5);
    F.box('paintRed', 0.75, 0.85, 0.4, 0.75, 0.95, 0); F.box('paintRed', 0.68, 0.76, 0.02, 0.75, 0.95, 0.205); for (const q of [-0.3, 0.3]) for (const z of [-0.14, 0.14]) F.box('darkSteel', 0.05, 0.55, 0.05, 0.75 + q, 0.27, z); F.box('steel', 0.03, 0.12, 0.03, 1.0, 0.95, 0.23); return;
  }
  for (const x of [-1.05, 1.05]) F.box('concrete', 0.3, 0.42, 1.2, x, 0.14, 0); const k = ['pipeGreen', 'pipeOchre', 'pipeGrey'], R = [0.13, 0.1, 0.13];
  [-0.45, 0, 0.45].forEach((z, i) => { pipe(F, k[i], [[-1.35, 0.35 + R[i], z], [1.35, 0.35 + R[i], z]], R[i], { ends: true }); valve(F, [-0.35 + i * 0.4, 0.35 + R[i], z], [1, 0, 0], R[i]); if (i !== 1) gauge(F, [0.85, 0.35 + 2 * R[i], z]); });
  pipe(F, 'pipeGrey', [[-0.9, 0.58, -0.45], [-0.9, 1.5, -0.45], [-0.9, 1.5, 0.45], [-0.9, 0.58, 0.45]], 0.06, { seg: 8 });
}

/** The packer's table: the plot each needs (`s` its size 0..1, `ax` its long side along x), and its builder. */
export const UNITS = [
  { name: 'column', fp: s => 2 * (0.9 + s * 0.9) + 2.4, build: column },
  { name: 'finfan', fp: () => [8.6, 6.6], build: finfan },
  { name: 'structure', fp: () => [6.9, 6.9], build: structure },
  { name: 'hdrum', fp: (s, ax) => (ax ? [7.2, 3.2] : [3.2, 7.2]), build: hdrum },
  { name: 'exchangers', fp: (s, ax) => (ax ? [7.2, 2.8] : [2.8, 7.2]), build: exchangers },
  { name: 'pumps', fp: (s, ax) => (ax ? [6.4, 2.6] : [2.6, 6.4]), build: pumps },
  { name: 'skid', fp: (s, ax) => (ax ? [4.6, 2.8] : [2.8, 4.6]), build: skid },
  { name: 'pot', fp: () => [3.4, 2.4], build: pot },
  { name: 'station', fp: (s, ax) => (ax ? [2.9, 1.4] : [1.4, 2.9]), build: station }
];
