/**
 * cinderhalo/far.js — The country nobody walks to: the station the works were built to feed.
 *
 *   south      two cooling towers, one of them broken open; the turbine hall with half its sheet gone and the stack beside it
 *   east       the switchyard, and the line of pylons that leaves it past the craters
 *   west       a freighter that came down short of the pad and broke its back
 *   north      a dish on its pedestal, looking at the ring
 *
 * Seen from a hundred metres and more over the crater rims, so each is right in its outline and its big parts and bare of small ones. Each stands on ground made
 * level for it (`PLOTS`).
 */

import { structure, moving, lerp3, PI, Q } from './build.js';
import { tornShell } from './core.js';

const TAU = PI * 2, AMB = { phys: 'ambient', far: true };
const n2 = (u, v) => { const q = Math.sin(u * 91.7 + v * 47.3) * 43758.5453; return q - Math.floor(q); };
const wave = (x, s) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return n2(i, s) * (1 - k) + n2(i + 1, s) * k; };

/** A string of insulators, as it shows from a hundred metres: one ribbed rod. */
const string = (F, x, y, z, h, r) => F.cyl('insulBrown', r, r, h, 7, x, y + h / 2, z);

/** A cooling tower: a thin shell on leaning legs over its basin. `broken` tears its rim down one side. */
function tower(w, X, Z, H, seed, broken) {
  const y = w.getTerrainHeight(X, Z), lite = w.ctx.lite, R = h => { const t = h / H, neck = 0.76; return H * 0.36 * Math.sqrt(0.36 + 0.64 * ((neck - t) / neck) ** 2) * (t > neck ? 1 + (t - neck) * 0.42 : 1); }, foot = 7;
  return structure(w.ctx, 'cooling-tower', F => {
    const rows = lite ? 14 : 30, prof = Array.from({ length: rows + 1 }, (_, i) => { const h = foot + i / rows * (H - foot); return [R(h), h]; }), S = tornShell(prof, 1.1, (phi, v) => !broken || v < 0.62 + 0.42 * Math.min(1, Math.abs(Math.atan2(Math.sin(phi - 0.7), Math.cos(phi - 0.7))) / 1.5) + (wave(phi * 9, seed) - 0.5) * 0.2, lite ? 48 : 96);
    F.at(X, y, Z, 0, () => {
      F.add('concrete', S.outer); F.add('concreteDark', S.inner); if (broken) F.add('spall', S.edge); for (const { p, d } of S.tears) if (F.r() < 0.3) F.tube('rusted', p, [p[0] + d[0] * 2.4, p[1] + d[1] * 2.4, p[2] + d[2] * 2.4], 0.07, 4);
      const n = 36; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 0.5) / n * TAU, c = (i + 1) / n * TAU, r0 = R(0) + 1.5, r1 = R(foot) - 0.4, T = [Math.cos(b) * r1, foot + 0.4, Math.sin(b) * r1]; F.beam('concreteDark', [Math.cos(a) * r0, -0.5, Math.sin(a) * r0], T, 0.85, 0.85); F.beam('concreteDark', [Math.cos(c) * r0, -0.5, Math.sin(c) * r0], T, 0.85, 0.85); F.beam('concrete', [Math.cos(a) * (r0 + 1.2), 0.6, Math.sin(a) * (r0 + 1.2)], [Math.cos(c) * (r0 + 1.2), 0.6, Math.sin(c) * (r0 + 1.2)], 0.6, 2.2); }
      if (!broken) for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, c = (i + 1) / 48 * TAU; F.beam('concrete', [Math.cos(a) * (R(H) + 0.3), H - 0.3, Math.sin(a) * (R(H) + 0.3)], [Math.cos(c) * (R(H) + 0.3), H - 0.3, Math.sin(c) * (R(H) + 0.3)], 0.9, 0.7); }
      if (broken) for (let i = 0; i < 24; i++) { const a = 0.7 + (F.r() - 0.5) * 1.6, r = R(0) + 3 + F.r() * 16, s = 1.5 + F.r() ** 2 * 7; F.box(F.r() < 0.4 ? 'spall' : 'concrete', s, s * 0.7, 1.1, Math.cos(a) * r, s * 0.18, Math.sin(a) * r, F.r() * 1.4, F.r() * 6, F.r() * 0.6, 0.1); }
    });
  }, { ...AMB, seed });
}
function hall(w) {
  const X = 122, Z = -238, y = w.getTerrainHeight(X, Z), L = 96, D = 34, H = 25;
  const shed = structure(w.ctx, 'turbine-hall', F => {
    F.at(X, y, Z, 0.35, () => {
      F.box('concreteDark', L + 4, 5, D + 4, 0, 1.4, 0, 0, 0, 0, 0.1); const n = 12; for (let i = 0; i <= n; i++) { const x = -L / 2 + i * L / n; for (const s of [-1, 1]) F.iBeam('girder', [x, 3, s * D / 2], [x, H, s * D / 2], 0.9, 0.6); F.truss('girder', [x, H - 2.6, -D / 2], [x, H - 2.6, D / 2], 2.6, 9, { chord: 0.4, web: 0.22, gusset: false }); }
      for (const s of [-1, 1]) for (let h = 6; h < H; h += 4.6) F.iBeam('girder', [-L / 2, h, s * (D / 2 + 0.3)], [L / 2, h, s * (D / 2 + 0.3)], 0.35, 0.25); const gone = (u, v) => wave(u * 0.12, 3) * 0.7 + wave(v * 0.25 + u * 0.05, 9) * 0.5 + (u > 6 ? 0.18 : -0.12);
      for (const s of [-1, 1]) for (let i = 0; i < 64; i++) for (let j = 0; j < 5; j++) { const x = -L / 2 + (i + 0.5) * L / 64; if (gone(x, j * 4) + F.r() * 0.2 > 0.72) continue; F.box(F.r() < 0.35 ? 'sheetRust' : 'sheet', L / 64 + 0.05, 4.7, 0.08, x, 5.6 + j * 4.4, s * (D / 2 + 0.55), 0, 0, 0, 0); } for (let i = 0; i < 64; i++) for (let j = 0; j < 6; j++) { const x = -L / 2 + (i + 0.5) * L / 64, z = -D / 2 + (j + 0.5) * D / 6; if (gone(x + 9, z * 0.5) + F.r() * 0.2 > 0.66) continue; F.box(F.r() < 0.3 ? 'sheetRust' : 'sheet', L / 64 + 0.05, 0.08, D / 6 + 0.1, x, H + 0.4, z, 0, 0, 0, 0); }
      for (const x of [-34, -16]) { F.cyl('galv', 1.5, 1.5, 3, 18, x, H + 2, 0); F.cyl('galv', 2.1, 2.1, 0.7, 18, x, H + 3.8, 0); } for (const x of [-26, 0, 24]) { F.turned(x, 9, 0, 0, 0, PI / 2, () => F.cyl('paintGreen', 3.4, 3.4, 13, 28, 0, 0, 0)); F.box('concreteDark', 16, 4, 6, x, 5, 0, 0, 0, 0, 0.1); }
      for (const [x, h] of [[-L / 2 - 14, 16], [-L / 2 - 24, 13]]) { Q.shell(F, 'tank', [[6, 0], [6, h], [0.1, h + 1.6]], x, 0, 4, 32); for (let q = 2; q < h; q += 3) F.ring('tank', 6.05, 0.1, x, q, 4, PI / 2, 0, 32, 4); }
      F.lagged([[-L / 2, 12, 4], [-L / 2 - 30, 12, 4]], 1.0, { step: 5 });
    });
  }, { ...AMB, seed: 1411 });
  const stack = structure(w.ctx, 'station-stack', F => { const x = 62, z = -236, h = 118, b = w.getTerrainHeight(x, z), k = 9; for (let i = 0; i < k; i++) { const r = t => 5.4 - 2.5 * t; F.lathe(i >= k - 3 ? (i % 2 ? 'paintWhite' : 'paintRed') : 'concrete', [[r(i / k), i * h / k], [r((i + 1) / k), (i + 1) * h / k]], x, b - 1, z, 30); F.ring('concreteDark', r((i + 1) / k) + 0.1, 0.22, x, b - 1 + (i + 1) * h / k, z, PI / 2, 0, 30, 5); } F.cyl('caseDark', 2.5, 2.5, 0.2, 26, x, b + h - 0.9, z); for (const q of [0.62, 0.97]) { const r = 5.4 - 2.5 * q + 1.1; F.ring('rail', r, 0.09, x, b - 1 + h * q + 1.2, z, PI / 2, 0, 30, 4); F.cyl('steel', r, r, 0.14, 30, x, b - 1 + h * q, z); } F.ladder('rail', [x + 5.6, b, z], [x + 3.1, b + h - 1, z], 0.8, 0.05, [0, 0, 1]); }, { ...AMB, seed: 1413 });
  return [shed, stack];
}
/** A lattice pylon, `H` high: a spread foot, a waist, three pairs of arms with their strings of insulators. */
const ARM = [[0.70, 7.2], [0.82, 9.0], [0.94, 6.4]];
function pylon(F, x, y, z, H, turn) {
  F.at(x, y, z, turn, () => { const r = t => (t < 0.6 ? 4.2 - t / 0.6 * 2.9 : 1.3 - (t - 0.6) / 0.4 * 0.7), n = 9, at = (k, t) => { const [a, b] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][k % 4]; return [a * r(t), t * H, b * r(t)]; }; for (let i = 0; i < n; i++) { const t = (i / n) ** 0.85, u = ((i + 1) / n) ** 0.85; for (let k = 0; k < 4; k++) { F.beam('galv', at(k, t), at(k, u), 0.26, 0.26); F.beam('galv', at(k, t), at(k + 1, u), 0.12, 0.12); F.beam('galv', at(k + 1, t), at(k, u), 0.12, 0.12); F.beam('galv', at(k, u), at(k + 1, u), 0.12, 0.12); } } for (let k = 0; k < 4; k++) F.box('concreteDark', 1.6, 1.8, 1.6, ...at(k, 0), 0, 0, 0, 0.08);
    for (const [t, a] of ARM) for (const s of [-1, 1]) { const tip = [s * a, t * H, 0], q = r(t); for (const b of [-q, q]) { F.beam('galv', [s * q, t * H, b], tip, 0.14, 0.14); F.beam('galv', [s * q, t * H + 1.7, b], tip, 0.12, 0.12); } F.beam('galv', [s * (q + (a - q) / 2), t * H, -q / 2], [s * (q + (a - q) / 2), t * H, q / 2], 0.1, 0.1); string(F, s * a, t * H - 2.3, 0, 2.1, 0.17); } });
}
function power(w) {
  const at = i => { const x = 170 + Math.sin(i * 1.9) * 3, z = -164 + i * 62; return [x, w.getTerrainHeight(x, z), z]; }, H = 36, N = 5;
  const line = structure(w.ctx, 'pylon-line', F => { const P = Array.from({ length: N }, (_, i) => at(i)); P.forEach(p => pylon(F, ...p, H, 0)); for (let i = 0; i < N - 1; i++) for (const [t, a] of ARM) for (const s of [-1, 1]) F.rope('cable', [P[i][0] + s * a, P[i][1] + t * H - 2.6, P[i][2]], [P[i + 1][0] + s * a, P[i + 1][1] + t * H - 2.6, P[i + 1][2]], 4.2, 0.055); }, { ...AMB, seed: 1421 });
  const yard = structure(w.ctx, 'switchyard', F => {
    const X = 162, Z = -60, y = w.getTerrainHeight(X, Z); F.at(X, y, Z, 0, () => {
      F.box('slab', 40, 0.5, 84, 0, 0.05, 0, 0, 0, 0, 0.05); for (const z of [-36, -12, 12, 36]) { for (const x of [-16, 0, 16]) F.lattice('galv', [x, 0.3, z], [x, 13, z], 1.4, 0.7, 7, { chord: 0.14, brace: 0.07 }); F.truss('galv', [-17, 12.4, z], [17, 12.4, z], 1.3, 14, { chord: 0.18, web: 0.1, gusset: false }); for (let q = 0; q < 6; q++) { const x = -13.5 + q * 5.4; string(F, x, 10.2, z, 1.9, 0.17); } }
      for (let q = 0; q < 6; q++) { const x = -13.5 + q * 5.4; for (const [a, b] of [[-36, -12], [-12, 12], [12, 36]]) F.rope('cable', [x, 9.9, a], [x, 9.9, b], 1.2, 0.06); for (const z of [-26, -20, 4, 24]) { F.cyl('galv', 0.12, 0.14, 2.4, 8, x, 1.5, z); string(F, x, 2.7, z, 2.3, 0.2); F.tube('bright', [x, 5.1, z], [x, 5.1, z + 2.6], 0.07, 6); } }
      for (const z of [-30, 0, 30]) F.at(-9, 0, z, 0, () => { F.box('paintGrey', 6.5, 4.4, 4.0, 0, 2.6, 0, 0, 0, 0, 0.12); for (const s of [-1, 1]) for (let i = 0; i < 12; i++) F.box('paintGrey', 0.12, 3.4, 1.3, -2.9 + i * 0.53, 2.5, s * 2.6, 0, 0, 0, 0); F.turned(0.4, 6.4, -0.8, 0, 0, PI / 2, () => F.cyl('paintGrey', 0.75, 0.75, 4.2, 18, 0, 0, 0)); for (const x of [-2, 0, 2]) { F.cyl('insulBrown', 0.2, 0.3, 2.6, 12, x, 6.0, 1.0); string(F, x, 5.0, 1.0, 2.2, 0.36); } });
      F.box('sheet', 8, 4.2, 14, 14, 2.3, 4, 0, 0, 0, 0.05); F.box('sheetRust', 8.8, 0.2, 14.8, 14, 4.5, 4, 0, 0, 0.05, 0.02);
    });
  }, { ...AMB, seed: 1423 });
  return [line, yard];
}
/** The freighter: frames and stringers with its plate on them, heeled over, its back broken amidships where the frames show. */
function wreck(w) {
  const X = -150, Z = 60, y = w.getTerrainHeight(X, Z), L = 92;
  return structure(w.ctx, 'freighter-wreck', F => {
    // A section of the hull, `s` its size: a chined box, wider than it is high.
    const SEC = [[-0.62, -0.78], [0.62, -0.78], [0.96, -0.36], [1, 0.12], [0.82, 0.55], [0.56, 0.78], [-0.56, 0.78], [-0.82, 0.55], [-1, 0.12], [-0.96, -0.36]], C = SEC.length;
    const half = (z0, z1, build) => build(Array.from({ length: Math.round((z1 - z0) / 3.1) + 1 }, (_, i) => z0 + i * 3.1)); const size = z => { const t = (z + L / 2) / L; return [8.6 * Math.min(1, 0.55 + t * 2.4) * Math.min(1, 0.16 + (1 - t) * 2.7), 6.6 * Math.min(1, 0.6 + t * 2) * Math.min(1, 0.22 + (1 - t) * 3.0)]; };
    const part = (z0, z1, open) => half(z0, z1, zs => {
      const at = (i, k) => { const [a, b] = size(zs[i]), p = SEC[((k % C) + C) % C]; return [p[0] * a, p[1] * b, zs[i]]; };
      for (let i = 0; i < zs.length; i++) for (let k = 0; k < C; k++) { F.beam('girder', at(i, k).map((v, q) => (q < 2 ? v * 0.97 : v)), at(i, k + 1).map((v, q) => (q < 2 ? v * 0.97 : v)), 0.4, 0.28); }
      for (let i = 0; i < zs.length - 1; i++) { const near = open > 0 ? (zs.length - 2 - i) : i; for (let k = 0; k < C; k++) { F.beam('girder', at(i, k).map((v, q) => (q < 2 ? v * 0.96 : v)), at(i + 1, k).map((v, q) => (q < 2 ? v * 0.96 : v)), 0.24, 0.24);
        const a = at(i, k), b = at(i + 1, k), c = at(i + 1, k + 1), d = at(i, k + 1), wide = Math.hypot(d[0] - a[0], d[1] - a[1]), m = Math.max(1, Math.round(wide / 2.6)); for (let q = 0; q < m; q++) { if (F.r() < (near < 2 ? 0.8 : near < 4 ? 0.4 : 0.07)) continue; const p0 = lerp3(a, d, (q + 0.5) / m), p1 = lerp3(b, c, (q + 0.5) / m), n = [d[1] - a[1], -(d[0] - a[0])], nl = Math.hypot(...n); const ang = Math.atan2(d[1] - a[1], d[0] - a[0]), len = Math.hypot(...p1.map((v, z) => v - p0[z])), pitch = -Math.asin(Math.max(-1, Math.min(1, (p1[1] - p0[1]) / len))), yaw = Math.atan2(p1[0] - p0[0], p1[2] - p0[2]); F.turned(...lerp3(p0, p1, 0.5).map((v, z) => v + (z < 2 ? n[z] / nl * 0.12 : 0)), pitch, yaw, 0, () => F.box(wave(zs[i] * 0.11 + k * 0.6, 21) + (F.r() - 0.5) * 0.22 > 0.5 ? 'rusted' : F.r() < 0.12 ? 'rust' : 'paintGrey', wide / m + 0.05, 0.1, len + 0.08, 0, 0, 0, 0, 0, ang, 0)); } } }
      });
    F.at(X, y, Z, 0.9, () => {
      F.turned(0, 3.6, 0, 0.05, 0, 0.2, () => { part(-L / 2, -4, 1);
        for (const [x, yy] of [[-3.4, 1.0], [3.4, 1.0], [0, -2.0]]) F.turned(x, yy, -L / 2 - 1.6, PI / 2, 0, 0, () => Q.shell(F, 'darkSteel', [[2.3, -3.4], [1.7, -1.6], [1.1, 0], [1.3, 1.6]], 0, 0, 0, 24)); F.box('paintGrey', 9, 4.2, 14, 0, 6.6, -30, 0, 0, 0, 0.3); F.box('paintWhite', 7, 2.6, 8, 0, 9.8, -31, 0, 0, 0, 0.3); F.box('glassDark', 6.2, 0.8, 0.1, 0, 10.3, -26.95, 0, 0, 0, 0); F.lattice('galv', [2, 11, -32], [2, 19, -32], 0.8, 0.4, 6, { chord: 0.1, brace: 0.05 }); for (const x of [-7.6, 7.6]) F.box('rusted', 4, 0.7, 13, x * 1.25, 0.6, -34, 0, 0, x > 0 ? -0.14 : 0.14, 0.1); });
      F.turned(2.6, 2.4, 3, -0.045, 0.16, -0.1, () => part(0, L / 2 - 4, 0));
      for (let i = 0; i < 26; i++) { const x = (F.r() - 0.5) * 34, z = (F.r() - 0.5) * 22; F.turned(x, 0.3, z, F.r() * 0.6, F.r() * 6, F.r() * 0.5, () => F.box(F.r() < 0.5 ? 'rusted' : 'paintGrey', 1 + F.r() * 3, 0.1, 1 + F.r() * 2.4, 0, 0, 0, 0, 0, 0, 0)); } for (const [x, z, t] of [[-15, 4, 0.3], [-18, 9, 1.2], [14, -7, 0.8]]) F.container(['container', 'containerGreen', 'containerGrey'][Math.abs(z) % 3], x, 0.0, z, t);
      F.heap('ore', 13, 30, 2.6, -8, -0.8, -8);
    });
  }, { ...AMB, seed: 1431 });
}
function dish(w) {
  const X = 40, Z = 150, y = w.getTerrainHeight(X, Z), R = 9;
  const base = structure(w.ctx, 'dish-pedestal', F => { F.at(X, y, Z, 0, () => { F.cyl('concrete', 3.4, 4.2, 5, 30, 0, 2.2, 0); F.cyl('steel', 2.6, 2.6, 0.8, 30, 0, 5.0, 0); for (const s of [-1, 1]) F.prism('paintWhite', [[-1.7, 5.3], [1.7, 5.3], [0.6, 10.2], [-0.6, 10.2]], 0.6, g => { g.rotateY(PI / 2); g.translate(s * 2.0 - 0.3, 0, 0); }); F.box('sheetWhite', 6, 3, 4, 8, 1.4, 1, 0, 0, 0, 0.05); }); }, { ...AMB, seed: 1441 });
  const bowl = moving(w.ctx, 'dish-bowl', F => { F.turned(0, 0, 0, 0.72, 0, 0, () => { const P = [], n = 12; for (let i = 0; i <= n; i++) { const r = Math.max(0.02, i / n * R); P.push([r, 1.6 + r * r / 26]); } Q.shell(F, 'paintWhite', P, 0, 0, 0, 40); Q.shell(F, 'paintGrey', P.map(([a, b]) => [a, b + 0.08]).reverse(), 0, 0, 0, 40); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, c = Math.cos(a), s = Math.sin(a); F.beam('galv', [c * 1.4, 0.6, s * 1.4], [c * R * 0.94, 1.5 + R * R * 0.88 / 26, s * R * 0.94], 0.12, 0.5); } for (const r of [0.45, 0.75]) F.ring('galv', R * r, 0.08, 0, 1.4 + (R * r) ** 2 / 26, 0, PI / 2, 0, 32, 5); F.cyl('steel', 1.6, 1.6, 1.6, 24, 0, 0.7, 0); for (const a of [0.5, 2.6, 4.7]) F.tube('galv', [Math.cos(a) * R * 0.7, 1.6 + (R * 0.7) ** 2 / 26, Math.sin(a) * R * 0.7], [Math.cos(a) * 0.5, 8.0, Math.sin(a) * 0.5], 0.09, 6); F.cyl('paintWhite', 0.7, 0.5, 1.1, 18, 0, 8.2, 0); }); F.turned(0, 0, 0, 0, 0, PI / 2, () => F.cyl('castIron', 0.55, 0.55, 4.8, 18, 0, 0, 0)); }, { move: (o, t) => { o.rotation.y = 2.5 + Math.sin(t * 0.02) * 0.5; } }, { seed: 1443 });
  bowl.position.set(X, y + 9.8, Z); return [base, bowl];
}
export const FAR = [w => tower(w, -160, -186, 92, 1401, false), w => tower(w, -98, -214, 92, 1403, true), hall, power, wreck, dish];
