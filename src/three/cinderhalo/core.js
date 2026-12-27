/**
 * cinderhalo/core.js — The Transmutation Core: the Fifth's reactor, burst open. Its origin is the middle of the containment, on the great crater's floor; the
 * break faces +z, where the arena is.
 *
 *   the containment   a metre of concrete over a steel liner, thirteen metres of wall and a dome on it, torn from the floor to the crown on one side: the broken
 *                     edge is bare aggregate with the reinforcing bars standing out of it. Buttresses for the tendons, a hatch, an airlock, a ring of steel
 *                     round it that somebody has bolted on since to hold it together.
 *   what is inside    the reactor vessel in its pit with the lid blown off and lying on the floor, its rod drives splayed; two steam generators, two coolant
 *                     pumps and the pressurizer, joined by the pipes that carried the water round, one of them torn through; the crane that ran on the wall.
 *   the shoring       a steel portal jacked up under the torn edge, with the work lamps on it.
 *   the fallen dome   six pieces of it, lying where they came down.
 *
 * Nothing low stands outside the ring its colliders cover (9.4 m, and each fallen piece's own).
 */

import * as THREE from 'three';
import { Plant, Q, lerp3, PI } from './build.js';

const TAU = PI * 2;
const n2 = (u, v) => { const q = Math.sin(u * 91.7 + v * 47.3) * 43758.5453; return q - Math.floor(q); };
const wave = (x, s) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return n2(i, s) * (1 - k) + n2(i + 1, s) * k; };
const off = phi => Math.abs(Math.atan2(Math.sin(phi - PI / 2), Math.cos(phi - PI / 2)));

/**
 * A thick shell of revolution with a piece torn out of it. `prof` is its outer line from the ground up, [radius, height] points evenly spaced; `keep(phi, v)`
 * says what is left (v 0 at the foot, 1 at the crown). The torn line is ragged because the grid's points are strewn over the surface.
 * @returns {{ outer, inner, edge, tears }} three geometries, and where bars stand out: { p, d } a point in the thickness and the way out of the concrete
 */
export function tornShell(prof, t, keep, nPhi = 168) {
  const nV = prof.length - 1, N = prof.map((p, i) => { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(nV, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / L, -(b[0] - a[0]) / L]; });
  const at = (i, j, d) => {
    const I = ((i % nPhi) + nPhi) % nPhi, ends = j === 0 || j === nV, a = (I + (ends ? 0 : (n2(I, j) - 0.5) * 0.75)) / nPhi * TAU, f = ends ? 0 : (n2(j, I + 0.5) - 0.5) * 0.75;
    const k = f < 0 ? j - 1 : j + 1, w = Math.abs(f), r = prof[j][0] * (1 - w) + (prof[k]?.[0] ?? prof[j][0]) * w, y = prof[j][1] * (1 - w) + (prof[k]?.[1] ?? prof[j][1]) * w, nr = N[j][0] * (1 - w) + (N[k]?.[0] ?? N[j][0]) * w, ny = N[j][1] * (1 - w) + (N[k]?.[1] ?? N[j][1]) * w;
    const R = r - nr * d, c = Math.cos(a), s = Math.sin(a); return { p: [c * R, y - ny * d, s * R], n: [c * nr, ny, s * nr] };
  };
  const has = (i, j) => j >= 0 && j < nV && keep((((i % nPhi) + nPhi) % nPhi + 0.5) / nPhi * TAU, (j + 0.5) / nV);
  const out = { outer: [[], []], inner: [[], []], edge: [[], []] }, tears = [];
  const quad = (to, q, want, flat) => {
    const [a, b, c, d] = q.map(v => v.p), u = b.map((v, i) => v - a[i]), w = d.map((v, i) => v - a[i]), x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], L = Math.hypot(...x) || 1, s = x[0] * want[0] + x[1] * want[1] + x[2] * want[2] < 0 ? -1 : 1;
    const o = s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; for (const k of o) { to[0].push(...q[k].p); to[1].push(...(flat ? x.map(v => v / L * s) : q[k].n.map(v => v * flat0))); }
    void c;
  };
  let flat0 = 1;
  for (let i = 0; i < nPhi; i++) for (let j = 0; j < nV; j++) {
    if (!has(i, j)) continue;
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], O = c.map(([a, b]) => at(a, b, 0)), I = c.map(([a, b]) => at(a, b, t)), m = O[0].n;
    flat0 = 1; quad(out.outer, O, m, false); flat0 = -1; quad(out.inner, I, m.map(v => -v), false);
    for (const [di, dj, k0, k1] of [[-1, 0, 0, 3], [1, 0, 1, 2], [0, -1, 0, 1], [0, 1, 3, 2]]) {
      if (has(i + di, j + dj) || (dj === -1 && j === 0) || (dj === 1 && j === nV - 1)) continue;
      const mid = O.reduce((s, q) => s.map((v, z) => v + q.p[z] / 4), [0, 0, 0]), e = O[k0].p.map((v, z) => (v + O[k1].p[z]) / 2), d = e.map((v, z) => v - mid[z]), L = Math.hypot(...d) || 1;
      quad(out.edge, [O[k0], O[k1], I[k1], I[k0]], d, true); tears.push({ p: e.map((v, z) => v * 0.55 + (I[k0].p[z] + I[k1].p[z]) / 2 * 0.45), d: d.map(v => v / L) });
    }
  }
  const geo = ([p, n]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); return g; };
  return { outer: geo(out.outer), inner: geo(out.inner), edge: geo(out.edge), tears };
}

const R = 8.4, T = 1.0, WALL = 13, V = [0, 0, -1.2];
/** How high the wall still stands at `phi` (metres), before it goes over into the dome; over WALL the dome is there too. */
const stands = phi => { const a = off(phi), s = Math.sign(Math.cos(phi)) || 1; return a < 0.30 ? 0 : a < 0.62 ? 0.7 + wave(phi * 9, 3) * 2.4 : 2.4 + (a - 0.62) / 0.62 * 11.5 * (s > 0 ? 1.12 : 0.88) + (wave(phi * 14, 7) - 0.5) * 3.2; };

export function buildCore(ctx) {
  const g = new THREE.Group(); g.name = 'transmutation-core';
  const F = new Plant(ctx, 77), lite = Boolean(ctx.lite);
  /* ------------------------------------------------ the containment */
  const prof = [], rows = lite ? 26 : 44, D = 6.4, len = WALL + 11.2;
  for (let i = 0; i <= rows; i++) { const s = i / rows * len; if (s < WALL) prof.push([R, s]); else { const a = (s - WALL) / 11.2 * PI / 2; prof.push([Math.max(0.02, R * Math.cos(a)), WALL + D * Math.sin(a)]); } }
  const keep = (phi, v) => {
    const y = v * len, a = off(phi), h = stands(phi); if (y < WALL) return y < h;
    // The dome: gone over the break, and a second hole punched through its back by something that went up.
    const up = (y - WALL) / 11.2, ragged = (wave(phi * 11 + up * 5, 5) - 0.5) * 0.5 + (wave(phi * 31, up * 40 | 0) - 0.5) * 0.16; if (a < 1.28 + up * 0.55 + ragged) return false;
    const x = Math.cos(phi) * (1 - up) + 0.20, z = Math.sin(phi) * (1 - up) + 0.42; return Math.hypot(x, z) > 0.20 + ragged * 0.12;
  };
  const S = tornShell(prof, T, keep, lite ? 108 : 176);
  F.add('concrete', S.outer); F.add('liner', S.inner); F.add('spall', S.edge);
  for (const { p, d } of S.tears) { if (F.r() < (lite ? 0.7 : 0.32)) continue; const n = F.r() < 0.4 ? 2 : 1; for (let i = 0; i < n; i++) { const L = 0.35 + F.r() ** 2 * 1.5, j = () => (F.r() - 0.5) * L * 0.8, a = p.map(v => v + (F.r() - 0.5) * 0.4), b = a.map((v, k) => v + d[k] * L * 0.5 + j() * 0.35), c = b.map((v, k) => v + d[k] * L * 0.5 + (k === 1 ? -L * 0.25 : 0) + j()); if (Math.min(b[1], c[1]) < 0.1 || Math.hypot(c[0], c[2]) > 9.3) continue; F.tube('rusted', a, b, 0.02, 5); F.tube('rusted', b, c, 0.018, 5); } }
  const round = (r, y0, y1, key, h, w, deep) => { const n = 60; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; if (stands(a) < y1 + 0.3 || stands(b) < y1 + 0.3) continue; F.beam(key, [Math.cos(a) * r, y0, Math.sin(a) * r], [Math.cos(b) * r, y0, Math.sin(b) * r], w, h); if (deep && i % 5 === 0) F.at(Math.cos(a) * r, y0, Math.sin(a) * r, -a, () => { F.box('darkSteel', 0.14, h + 0.24, 0.5, 0.06, 0, 0); for (const z of [-0.16, 0.16]) for (const y of [-0.12, 0.12]) F.cyl('bright', 0.03, 0.03, 0.1, 6, 0.16, y, z, 0, 0, PI / 2); }); } };
  // The hoops bolted on since, and the wall's own ledge under the dome.
  for (const y of [3.6, 6.9, 10.2]) round(R + 0.12, y, y, 'girder', 0.42, 0.2, true); round(R + 0.06, WALL - 0.1, WALL - 0.2, 'concreteDark', 0.55, 0.36, false);
  // Buttresses, where the tendons were anchored: a cap over each.
  for (const a of [-PI / 2, -0.12, PI + 0.12]) F.at(Math.cos(a) * (R + 0.32), 0, Math.sin(a) * (R + 0.32), -a + PI / 2, () => { F.box('concreteDark', 2.0, WALL + 0.4, 0.75, 0, (WALL + 0.4) / 2, 0); for (let y = 0.8; y < WALL; y += 0.92) for (const s of [-1, 1]) if (Math.abs(y - 3.6) > 0.4 && Math.abs(y - 6.9) > 0.4 && Math.abs(y - 10.2) > 0.4) { F.box('steel', 0.42, 0.42, 0.05, s * 0.6, y, 0.4); F.cyl('castIron', 0.13, 0.15, 0.2, 12, s * 0.6, y, 0.5, PI / 2); } });
  // The equipment hatch on the west side, the airlock on the east.
  const face = (phi, y, build) => F.at(Math.cos(phi) * (R - 0.02), y, Math.sin(phi) * (R - 0.02), -phi + PI / 2, build);
  face(PI + 0.62, 5.15, () => { F.cyl('steel', 1.75, 1.75, 0.3, 40, 0, 0, 0.12, PI / 2); F.cyl('paint', 1.5, 1.6, 0.26, 40, 0, 0, 0.32, PI / 2); F.turned(0, 0, 0.26, PI / 2, 0, 0, () => F.studs('darkSteel', 1.66, 28, 0, 0, 0, { s: 0.05, h: 0.12 })); for (const s of [-1, 1]) F.box('darkSteel', 0.14, 3.4, 0.12, s * 0.55, 0, 0.44); });
  face(-0.62, 1.5, () => { F.cyl('steel', 1.3, 1.3, 0.5, 32, 0, 0, 0.2, PI / 2); F.box('paintYellow', 0.95, 1.95, 0.1, 0, -0.05, 0.48); F.ring('bright', 0.2, 0.022, 0, 0.1, 0.62, 0, 0, 20, 6); F.cyl('bright', 0.03, 0.03, 0.12, 8, 0, 0.1, 0.57, PI / 2); for (const y of [-0.7, 0.75]) F.box('darkSteel', 0.12, 0.2, 0.1, -0.44, y, 0.54); });
  // A caged ladder and its landing up the back, to the dome's foot.
  F.at(Math.cos(-1.05) * R, 0, Math.sin(-1.05) * R, 1.05 + PI / 2, () => { Q.cagedLadder(F, 0, 0.1, 0.1, 0, 0.2, WALL - 0.4, { off: 0.34 }); });
  // A drain from the dome, and the stack's stub.
  for (const a of [-2.0, -0.95]) F.pipe('galv', [[Math.cos(a) * (R + 0.14), WALL - 0.4, Math.sin(a) * (R + 0.14)], [Math.cos(a) * (R + 0.14), 0.2, Math.sin(a) * (R + 0.14)]], 0.07, { every: 2.4 });

  /* ------------------------------------------------ inside */
  F.cyl('concreteFloor', R - T + 0.1, R - T + 0.1, 0.4, 56, 0, 0.12, 0);
  // The reactor pit: a ring of concrete, its near side blown out.
  const pit = []; for (let i = 0; i <= 14; i++) pit.push([3.15, 0.3 + i / 14 * 4.6]);
  const Pt = tornShell(pit, 0.85, (phi, v) => { const a = off(phi); return v * 4.6 < (a < 0.95 ? 0.7 + a * 1.5 + wave(phi * 13, 9) * 1.4 : 9); }, lite ? 60 : 84);
  F.at(...V, 0, () => { F.add('concreteDark', Pt.outer); F.add('concreteDark', Pt.inner); F.add('spall', Pt.edge); for (const { p, d } of Pt.tears) if (F.r() < 0.45 && p[1] < 4.7) { const L = 0.3 + F.r() * 0.7; F.tube('rusted', p, [p[0] + d[0] * L + (F.r() - 0.5) * 0.3, p[1] + d[1] * L, p[2] + d[2] * L + (F.r() - 0.5) * 0.3], 0.018, 5); } const n = 40; for (let i = 0; i < n; i++) { const a = i / n * TAU; if (off(a) < 1.05) continue; const p = [Math.cos(a) * 2.72, 4.88, Math.sin(a) * 2.72], q = [Math.cos(a + TAU / n) * 2.72, 4.88, Math.sin(a + TAU / n) * 2.72]; F.beam('spall', p, q, 0.84, 0.05); } });
  // The vessel, its flange and studs; the fuel in it, slumped.
  F.at(...V, 0, () => {
    Q.shell(F, 'vessel', [[0.02, 0.62], [0.9, 0.78], [1.5, 1.22], [1.78, 1.9], [1.80, 5.6], [1.92, 5.72], [1.92, 6.9], [1.80, 7.0], [1.80, 7.3], [2.16, 7.42], [2.16, 8.0], [1.62, 8.0], [1.62, 7.7], [1.55, 7.6], [1.55, 5.2]], 0, 0, 0, 44, { flat: true });
    F.studs('bright', 1.94, 32, 0, 8.0, 0, { s: 0.062, h: 0.62 }); F.ring('darkSteel', 1.82, 0.05, 0, 3.4, 0, PI / 2, 0, 44, 6);
    F.cyl('castIron', 1.54, 1.54, 0.2, 40, 0, 6.3, 0); for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { if (Math.hypot(i, j) > 3.4) continue; const h = 0.5 + n2(i, j) * 0.9; F.box(n2(i, j + 3) < 0.3 ? 'rusted' : 'darkSteel', 0.36, h, 0.36, i * 0.41, 6.3 + h / 2, j * 0.41, (n2(i, 7) - 0.5) * 0.12, 0, (n2(j, 9) - 0.5) * 0.12); }
    // Insulation panels, some gone.
    for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) if (n2(i, j + 20) > 0.34) { const a = (i + 0.5) / 16 * TAU; F.at(Math.cos(a) * 1.93, 2.6 + j * 1.5, Math.sin(a) * 1.93, -a + PI / 2, () => F.box('stainless', 0.7, 1.44, 0.06, 0, 0, 0)); }
  });
  const nozzleY = 6.3;
  // The lid, thrown off, and what is left of the rod drives on it.
  F.turned(3.55, 1.42, 4.35, 0.62, 0.5, -0.34, () => {
    Q.shell(F, 'vessel', [[1.62, 0], [2.16, 0], [2.16, 0.5], [1.84, 0.62], [1.55, 1.0], [1.05, 1.32], [0.5, 1.48], [0.02, 1.52]], 0, 0, 0, 44, { flat: true }); F.cyl('castIron', 1.6, 1.6, 0.06, 40, 0, 0.1, 0); for (let i = 0; i < 32; i++) { const a = (i + 0.5) / 32 * TAU; F.cyl('caseDark', 0.075, 0.075, 0.02, 8, Math.cos(a) * 1.94, 0.505, Math.sin(a) * 1.94); }
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const r = Math.hypot(i, j); if (r > 2.5) continue; const x = i * 0.46, z = j * 0.46, y = 1.5 - r * r * 0.085, L = 1.0 + n2(i, j + 5) * 1.0, b = [x + i * 0.12 + (n2(i, j) - 0.5) * 0.7, y + L, z + j * 0.12 + (n2(j, i) - 0.5) * 0.7]; F.tube('stainless', [x, y - 0.1, z], [x, y + 0.34, z], 0.07, 10); F.tube('stainless', [x, y + 0.34, z], b, 0.05, 8); F.tube('coil', lerp3([x, y + 0.34, z], b, 0.45), lerp3([x, y + 0.34, z], b, 0.8), 0.085, 10); }
    for (const a of [0.4, 2.5, 4.6]) { F.ring('darkSteel', 0.16, 0.05, Math.cos(a) * 1.5, 1.2, Math.sin(a) * 1.5, 0, -a, 14, 6); }
  });
  // Steam generators, pumps, pressurizer: the two loops.
  for (const s of [-1, 1]) {
    const X = s * 4.75, Z = -2.75;
    F.at(X, 0, Z, 0, () => {
      Q.shell(F, 'jacket', [[0.02, 2.2], [0.6, 2.3], [1.0, 2.62], [1.18, 3.1], [1.18, 8.4], [1.52, 9.5], [1.52, 13.2], [1.3, 13.8], [0.7, 14.15], [0.02, 14.25]], 0, 0, 0, 36); for (const y of [3.05, 4.6, 6.2, 7.8, 9.6, 11.3, 13.0]) Q.band(F, 'galv', 0, y, 0, y > 9 ? 1.52 : 1.18, 0.1, 0.02, 36);
      for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; F.iBeam('darkSteel', [Math.cos(a) * 1.0, 0.3, Math.sin(a) * 1.0], [Math.cos(a) * 1.0, 3.2, Math.sin(a) * 1.0], 0.3, 0.26); } F.ring('girder', 1.32, 0.1, 0, 7.9, 0, PI / 2, 0, 32, 6);
      Q.pipe(F, 'jacket', [[0, 14.2, 0], [0, 15.1, 0], [-s * 0.3, 15.5, -0.9], [-s * 0.9, 15.5, -2.4]], 0.26, { seg: 14 }); Q.nozzle(F, 'steel', [0, 10.4, 1.5], [0, 0, 1], 0.16, 0.25);
    });
    // Hot leg: out of the vessel, up to the foot of the generator. On the east side it is torn through.
    const vA = Math.atan2(Z - V[2], X - V[0]), a0 = [V[0] + Math.cos(vA) * 1.85, nozzleY, V[2] + Math.sin(vA) * 1.85];
    F.tube('steel', a0, lerp3(a0, [X, nozzleY, Z], 0.16), 0.5, 18);
    if (s < 0) { const m = lerp3(a0, [X, nozzleY, Z], 0.66); Q.pipe(F, 'jacket', [lerp3(a0, [X, nozzleY, Z], 0.1), m, [X - s * 0.72, 3.2, Z + 0.3], [X - s * 0.45, 2.9, Z + 0.2]], 0.4, { seg: 16, bend: 0.8 }); }
    else { const m = lerp3(a0, [X, nozzleY, Z], 0.42); F.tube('rusted', lerp3(a0, m, 0.2), m, 0.38, 18); F.ring('rusted', 0.38, 0.05, ...m, 0, -vA + PI / 2, 18, 5); F.tube('caseDark', lerp3(a0, m, 0.96), lerp3(a0, m, 1.003), 0.33, 16); Q.pipe(F, 'jacket', [[X - 0.45, 2.9, Z + 0.2], [X - 0.9, 3.1, Z + 0.5], [X - 1.1, 4.6, Z + 0.9]], 0.4, { seg: 16, bend: 0.7 }); }
    // The pump: its casing, its lantern, its motor over it.
    const px = s * 4.9, pz = 1.55; F.at(px, 0, pz, 0, () => {
      Q.shell(F, 'castIron', [[0.4, 2.6], [0.62, 2.7], [0.95, 3.2], [1.0, 3.6], [0.85, 4.1], [0.72, 4.3], [0.98, 4.35], [0.98, 4.62], [0.6, 4.66], [0.02, 4.66]], 0, 0, 0, 32, { flat: true }); F.studs('darkSteel', 0.88, 20, 0, 4.62, 0, { s: 0.045, h: 0.16 });
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; F.box('darkSteel', 0.16, 1.1, 0.05, Math.cos(a) * 0.6, 5.2, Math.sin(a) * 0.6, 0, -a, 0); } F.cyl('bright', 0.12, 0.12, 1.1, 14, 0, 5.2, 0); F.cyl('darkSteel', 0.86, 0.86, 0.14, 32, 0, 5.8, 0); F.cyl('motorGreen', 0.76, 0.76, 2.0, 32, 0, 6.9, 0); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; F.box('motorGreen', 0.1, 1.7, 0.03, Math.cos(a) * 0.8, 6.9, Math.sin(a) * 0.8, 0, -a, 0, 0); } F.lathe('motorGreen', [[0.8, 7.9], [0.84, 7.95], [0.84, 8.2], [0.5, 8.42], [0.02, 8.46]], 0, 0, 0, 32); F.box('paintGrey', 0.5, 0.6, 0.3, -s * 0.85, 6.6, 0.2);
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; F.iBeam('darkSteel', [Math.cos(a) * 1.15, 0.3, Math.sin(a) * 1.15], [Math.cos(a) * 0.9, 3.4, Math.sin(a) * 0.9], 0.24, 0.2); }
    });
    Q.pipe(F, 'jacket', [[X + s * 0.1, 2.7, Z + 0.55], [X + s * 0.2, 1.5, Z + 1.3], [px, 1.4, pz - 1.0], [px, 1.5, pz], [px, 2.6, pz]], 0.38, { seg: 16, bend: 0.8 });
    const cA = Math.atan2(pz - V[2], px - V[0]), c0 = [V[0] + Math.cos(cA) * 1.85, nozzleY - 0.6, V[2] + Math.sin(cA) * 1.85]; Q.pipe(F, 'jacket', [[px - s * 0.8, 3.6, pz - 0.2], [px - s * 1.5, 3.7, pz - 0.6], lerp3(c0, [px, nozzleY - 0.6, pz], 0.25), c0], 0.36, { seg: 16, bend: 0.8 });
  }
  F.at(0, 0, -6.05, 0, () => { Q.shell(F, 'jacket', [[0.02, 3.0], [0.55, 3.1], [0.85, 3.5], [0.88, 3.8], [0.88, 10.6], [0.8, 11.1], [0.45, 11.45], [0.02, 11.55]], 0, 0, 0, 30); for (const y of [4.6, 6.4, 8.2, 10]) Q.band(F, 'galv', 0, y, 0, 0.88, 0.1, 0.02, 30); F.lathe('darkSteel', [[1.0, 0.3], [1.0, 0.4], [0.9, 0.5], [0.86, 3.6]], 0, 0, 0, 30); Q.pipe(F, 'stainless', [[0, 11.5, 0], [0, 12.1, 0], [0.9, 12.1, 0.2], [1.6, 11.2, 0.4]], 0.09, { seg: 10 }); for (const x of [-0.3, 0.3]) Q.valve(F, [x, 11.75, 0.25], [0, 1, 0], 0.07); });
  // The crane that ran round the top of the wall: its rail where the wall still carries it, the bridge stopped over the pit, its hook down.
  round(R - T - 0.42, 11.6, 11.8, 'girder', 0.62, 0.3, false); { const n = 60; for (let i = 0; i < n; i += 2) { const a = i / n * TAU; if (stands(a) < 12.3) continue; const c = Math.cos(a), s = Math.sin(a); F.beam('girder', [c * (R - T + 0.05), 10.6, s * (R - T + 0.05)], [c * (R - T - 0.4), 11.3, s * (R - T - 0.4)], 0.24, 0.24); } }
  F.at(0, 0, 0.75, 0, () => { for (const z of [-0.85, 0.85]) F.truss('paintYellow', [-6.75, 12.0, z], [6.75, 12.0, z], 1.15, 12, { chord: 0.24, web: 0.11, gusset: false }); for (const s of [-1, 1]) F.box('paintYellow', 0.5, 0.5, 2.5, s * 6.72, 12.12, 0); F.at(-1.3, 0, 0, 0, () => { F.box('paintGrey', 1.7, 0.18, 2.1, 0, 13.36, 0); F.turned(0, 13.85, -0.2, 0, 0, PI / 2, () => { F.cyl('castIron', 0.34, 0.34, 1.1, 24, 0, 0, 0); for (const y of [-0.55, 0.55]) F.cyl('steel', 0.46, 0.46, 0.05, 24, 0, y, 0); }); Q.motor(F, -0.5, 13.72, 0.62, 0.2, 0.7); for (const x of [-0.12, 0.12]) F.tube('darkSteel', [x, 13.4, 0], [x, 10.2, 0], 0.018, 6); F.hook(0, 10.2, 0, 1.2); }); });
  // Grating round the vessel's shoulder with a rail, half of it fallen.
  F.at(0, 0, V[2], 0, () => Q.ringPlatform(F, 0, 5.05, 0, 2.05, 0.95, PI * 0.62, PI * 1.38, { lamp: false }));
  // What came down inside and at the break.
  F.rubble(0, 0.3, 5.3, 2.4, lite ? 16 : 44, { lo: 0.1, hi: 0.9 }); F.rubble(-5.4, 0.3, 5.0, 1.5, lite ? 10 : 24, { hi: 0.8 }); F.rubble(6.0, 0.3, 4.4, 1.3, lite ? 8 : 20, { hi: 0.7 }); F.rubble(0, 0.3, 2.6, 1.2, 14, { hi: 0.5 });
  for (let i = 0; i < 9; i++) { const a = PI / 2 + (F.r() - 0.5) * 1.6, r = 5 + F.r() * 2.6, x = Math.cos(a) * r, z = Math.sin(a) * r; F.turned(x, 0.5 + F.r() * 0.3, z, F.r() * 0.5, F.r() * 6, F.r() * 0.4, () => F.sheeting('liner', [-0.7, 0, 0], [0.7, 0, 0], 0.9, { loose: 0.3 })); }

  /* ------------------------------------------------ the shoring */
  const portal = 7.75, half = 3.9, top = 11.4;
  for (const s of [-1, 1]) {
    F.at(s * half, 0, portal - 0.75, 0, () => {
      for (const [x, z] of [[-0.55, -0.55], [0.55, -0.55], [0.55, 0.55], [-0.55, 0.55]]) { F.tube('paintYellow', [x, 0.3, z], [x, top, z], 0.075, 10); F.box('darkSteel', 0.34, 0.06, 0.34, x, 0.1, z); F.cyl('bright', 0.05, 0.05, 0.22, 10, x, 0.22, z); }
      const n = 7; for (let i = 0; i < n; i++) { const y0 = 0.5 + i * (top - 0.7) / n, y1 = 0.5 + (i + 1) * (top - 0.7) / n; for (const [a, b] of [[[-0.55, -0.55], [0.55, -0.55]], [[0.55, -0.55], [0.55, 0.55]], [[0.55, 0.55], [-0.55, 0.55]], [[-0.55, 0.55], [-0.55, -0.55]]]) { F.tube('paintYellow', [a[0], y0, a[1]], [b[0], y0, b[1]], 0.035, 7); F.tube('paintYellow', i % 2 ? [a[0], y0, a[1]] : [b[0], y0, b[1]], i % 2 ? [b[0], y1, b[1]] : [a[0], y1, a[1]], 0.03, 6); } }
      F.box('darkSteel', 1.5, 0.14, 1.5, 0, top + 0.05, 0); for (const [x, z] of [[-0.3, 0], [0.3, 0]]) { F.cyl('castIron', 0.16, 0.18, 0.32, 14, x, top + 0.28, z); F.cyl('bright', 0.09, 0.09, 0.24, 12, x, top + 0.54, z); }
    });
    F.beam('girder', [s * half, top + 0.4, portal - 1.4], [s * 6.2, 9.6, 4.4], 0.22, 0.22); F.beam('girder', [s * (half + 0.4), 6.2, portal - 1.4], [s * 6.5, 5.4, 4.2], 0.18, 0.18);
  }
  for (const z of [portal - 1.1, portal - 0.4]) F.iBeam('girder', [-half - 0.9, top + 0.92, z], [half + 0.9, top + 0.92, z], 0.55, 0.28); F.truss('girder', [-half + 0.7, top - 1.2, portal - 0.75], [half - 0.7, top - 1.2, portal - 0.75], 1.1, 7, { chord: 0.14, web: 0.07, gusset: false });
  F.swags([-half + 0.4, top - 0.1, portal - 0.05], [half - 0.4, top - 0.1, portal - 0.05], { every: 2, sag: 0.22, n: 2, r: 0.018 });
  for (const [x, y, z] of [[-2.4, top - 1.5, portal - 0.75], [2.4, top - 1.5, portal - 0.75]]) { F.box('darkSteel', 0.44, 0.34, 0.16, x, y, z, 0.5, 0, 0); F.turned(x, y - 0.02, z, 0.5, 0, 0, () => F.box('lantern', 0.36, 0.26, 0.02, 0, 0, -0.095)); F.lamp(g, x, y - 0.35, z - 0.3, { intensity: 26, distance: 18, glass: false }); }
  F.lamp(g, -0.9, 9.3, -4.4, { intensity: 14, distance: 13 }); F.tube('darkSteel', [-0.9, 9.45, -4.4], [-0.9, 11.2, -6.1], 0.012, 5);

  /* ------------------------------------------------ the fallen dome */
  const PIECES = [0.25, 0.65, 1.05, PI - 1.05, PI - 0.65, PI - 0.25]; g.userData.colliders = [{ x: 0, z: 0, r: R + 1.0 }];
  PIECES.forEach((a, i) => {
    const rr = 11.4 + (i % 2) * 0.8, x = Math.cos(a) * rr, z = Math.sin(a) * rr, sd = n => n2(i * 3.1 + n, i + 0.7);
    g.userData.colliders.push({ x, z, r: 1.9 });
    const m = 9, pts = Array.from({ length: m }, (_, k) => { const q = k / m * TAU, r = 1.1 + sd(k) * 0.55; return [Math.cos(q) * r * 1.12, Math.sin(q) * r * 0.95]; });
    F.turned(x, 0.42 + sd(20) * 0.3, z, PI / 2 + (sd(21) - 0.5) * 0.7, a * 2.1, (sd(22) - 0.5) * 0.6, () => {
      F.prism('spall', pts, 0.5); F.prism('concrete', pts.map(p => [p[0] * 0.95, p[1] * 0.95]), 0.05, q => q.translate(0, 0, 0.5)); F.prism('liner', pts.map(p => [p[0] * 1.03, p[1] * 1.03]), 0.03, q => q.translate(0, 0, -0.03));
      for (let k = 0; k < m; k++) if (sd(k + 30) > 0.25) for (const zz of [0.14, 0.36]) { const p = pts[k], q = pts[(k + 1) % m], t = sd(k + zz * 10), b = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], L = 0.12 + sd(k + 50 + zz) * 0.3, n = Math.hypot(...b); F.tube('rusted', [b[0] * 0.95, b[1] * 0.95, zz], [b[0] * (1 + L / n), b[1] * (1 + L / n), zz + (sd(k + 60) - 0.5) * 0.25], 0.017, 5); }
    });
    F.rubble(x, 0, z, 1.5, lite ? 5 : 12, { lo: 0.08, hi: 0.5 });
  });
  F.finish(g, 'transmutation-core');
  return g;
}
