/**
 * scans/brinewire-land-grid.mjs — Brinewire's country, shaped and weathered once, offline, on a height grid.
 *
 *   node tools/scans/brinewire-land-grid.mjs <scratch dir>
 *
 * Writes land.f32 (heights), creek.f32 (0 marsh, 1 the middle of a creek) and gain.f32 (rock fallen or silt laid), N x N floats over 1800 m, for
 * prep_brinewire_land.py. Two headlands run in to the barrage's ends, the hills behind them drained by streams (the stream-power law, Braun and
 * Willett's implicit scheme) and too-steep ground slid; east of the basin a saltmarsh lies a hand over the tideway, and its creeks are
 * where the ebb would run off it. Within a few metres of the walk the plan's own land stands (`barrage-plan.js`).
 */
import fs from 'node:fs';
import { land, fbm, YARD_N, YARD_S, APRON, WALL } from '../../src/three/brinewire/barrage-plan.js';
const out = process.argv[2], N = 720, W = 1800, dx = W / N, n = N * N;
const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;
const ridge = (x, z) => 1 - Math.abs(2 * fbm(x, z, 4) / 0.9375 - 1);
const RECTS = [[YARD_N.minX - 0.6, 4.6, -96, -66], [-49, 4.6, -96, 79], [WALL.west, 10.6, 62, 78.6], [4, APRON.maxX + 0.6, APRON.minZ - 0.6, APRON.maxZ], [4, 11, -46, 62]];
const away = (x, z) => Math.min(...RECTS.map(([a, b, c, d]) => Math.hypot(Math.max(a - x, 0, x - b), Math.max(c - z, 0, z - d))));

/** Metres inside the coast: the mainland north and south comes in to a point at each end of the wall; hills close the lagoon in the west. */
function inland(x, z) {
  const w = (fbm(x * 0.011 + 3, z * 0.011, 4) - 0.47) * 90, u = Math.abs(x + 12);
  const nor = (-z - 97) - Math.max(0, u - 44) * (x < -12 ? 1.25 : 0.95) - smooth(30, 120, u) * w;
  const sou = (z - 79) - Math.max(0, u - 36) * (x < -12 ? 1.15 : 1.05) - smooth(30, 120, u) * w * 1.1;
  const wes = -x - 520 - w * 1.6;
  const k = 0.02, s = Math.log(Math.exp(k * nor) + Math.exp(k * sou) + Math.exp(k * wes)) / k;   // coves where two coasts meet
  return Math.max(nor, sou, mix(-1e3, wes, x < -200 ? 1 : 0), x < -300 ? s - 10 : -1e9);
}
const channel = x => 14 + 46 * Math.sin((x - 72) / 118) * smooth(72, 220, x) + 0.10 * Math.max(0, x - 260);

const h0 = new Float64Array(n), free = new Float64Array(n), marsh = new Float64Array(n), K = new Float64Array(n), talus = new Float64Array(n);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const x = (i + 0.5) * dx - W / 2, z = (j + 0.5) * dx - W / 2, k = j * N + i, m = inland(x, z), lagoon = x < WALL.west, plan = land(x, z);
  const far = Math.max(0, Math.abs(z) - 330);
  const back = 150 * (1 - Math.exp(-Math.max(0, m) / 420));
  const hills = 17 + back * (0.45 + 0.55 * ridge(x * 0.006, z * 0.006)) + ridge(x * 0.0042 + 5, z * 0.0042) * 44 * smooth(20, 300, m) + far * 0.02;
  let y = lagoon ? 3.6 - smooth(0, 60, WALL.west - x) * 2 + (fbm(x * 0.02, z * 0.02) - 0.5) * 2 : -3.5;
  if (!lagoon) {
    // The tideway, the marsh platform either side of it, and the channel it runs out by.
    const c = Math.abs(z - channel(x)), half = 30 + 0.05 * Math.max(0, x - 72), rim = smooth(half - 8, half + 26, c) * smooth(66, 100, x) + (z < -48 && x > 47 ? smooth(50, 74, x) : 0) + smooth(92, 120, z) * smooth(12, 40, x);
    marsh[k] = Math.min(1, rim);
    const plat = -0.95 + 0.62 * smooth(half, half + 120, c) + (fbm(x * 0.025, z * 0.025) - 0.47) * 0.8;
    y = mix(-3.6 - 1.2 * smooth(20, 0, c), plat, marsh[k]);
  }
  const cliff = lagoon ? 13 : 9;
  y = mix(y, hills + (fbm(x * 0.03, z * 0.03) - 0.5) * 12 * smooth(4, 40, m), smooth(-1, cliff, m + (fbm(x * 0.06, z * 0.06, 3) - 0.44) * 10));
  if (m > -2) marsh[k] *= 1 - smooth(-2, 6, m);
  const f = smooth(2, 26, away(x, z));
  free[k] = f; h0[k] = mix(plan, y, f);
  const hard = fbm(x * 0.008 + 11, z * 0.008);
  const bed = 0.5 + 0.5 * Math.sin((y + x * 0.05 + 14 * fbm(x * 0.004, z * 0.004)) * 2 * Math.PI / 9);
  K[k] = (0.004 + 0.020 * hard) * (0.4 + 1.2 * bed); talus[k] = 0.75 + 1.7 * smooth(0.45, 0.8, bed);
}
const D = [[-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1], [-1, -1, 1.41421], [1, -1, 1.41421], [-1, 1, 1.41421], [1, 1, 1.41421]].map(([a, b, l]) => [b * N + a, l * dx]);
const rec = new Int32Array(n), dist = new Float64Array(n), A = new Float64Array(n), order = new Uint32Array(n);
function route(h) {
  for (let k = 0; k < n; k++) { rec[k] = k; dist[k] = dx; const i = k % N, j = (k / N) | 0; if (!i || !j || i === N - 1 || j === N - 1) continue; let best = 0; for (const [o, l] of D) { const g = (h[k] - h[k + o]) / l; if (g > best) { best = g; rec[k] = k + o; dist[k] = l; } } }
  for (let k = 0; k < n; k++) order[k] = k;
  order.sort((a, b) => h[b] - h[a]); A.fill(dx * dx);
  for (const o of order) if (rec[o] !== o) A[rec[o]] += A[o];
}
const h = Float64Array.from(h0);
for (let k = 0; k < n; k++) h[k] += (fbm((k % N) * 0.45, ((k / N) | 0) * 0.45, 2) - 0.37) * 1.6 * free[k] * (1 - marsh[k]) * smooth(0, 4, h0[k]);
for (let s = 0; s < 20; s++) {
  route(h);
  for (let q = n - 1; q >= 0; q--) { const o = order[q], r = rec[o]; if (r === o || h[o] < (o % N * dx - W / 2 < WALL.west ? 9.4 : -0.2)) continue; const e = K[o] * Math.pow(A[o], 0.45) * 5.5 / dist[o] * free[o] * (1 - marsh[o]); h[o] = (h[o] + e * h[r]) / (1 + e); }
  // Soil creeps down the slopes, which rounds the spurs and spaces the valleys apart.
  for (let it = 0; it < 6; it++) { const p = Float64Array.from(h); for (let k = N + 1; k < n - N - 1; k++) if (h0[k] > 14) h[k] += ((p[k - 1] + p[k + 1] + p[k - N] + p[k + N]) / 4 - p[k]) * 0.7 * free[k]; }
  for (let it = 0; it < 3; it++) for (let k = N + 1; k < n - N - 1; k++) { let best = 0, lo = k, L = dx; for (const [o, l] of D) { const g = (h[k] - h[k + o]) / l; if (g > best) { best = g; lo = k + o; L = l; } } if (best > talus[k]) { const mv = (best - talus[k]) * L * 0.12 * Math.min(free[k], free[lo]); h[k] -= mv; h[lo] += mv; } }
}
// The marsh's creeks: the ebb run off its platform, its hollows let through so every pool finds the channel.
const s = new Float64Array(n);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const k = j * N + i, x = (i + 0.5) * dx - W / 2, z = (j + 0.5) * dx - W / 2, c = Math.abs(z - channel(x));
  s[k] = marsh[k] > 0.02 || h[k] > 0 ? Math.max(0, c - 30) * 0.02 + fbm(x * 0.03 + 2, z * 0.03, 5) * 6 + (h[k] > 1 ? h[k] : 0) : -20;
}
// Flooded from the channel upward (Barnes' priority flood): every cell drains to the one it was reached from, so no creek ends in a field.
{
  const heap = [], up = (a, b) => s[a] < s[b];
  const push = v => { let i = heap.push(v) - 1; while (i && up(heap[i], heap[(i - 1) >> 1])) { const p = (i - 1) >> 1; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; } };
  const pop = () => { const t = heap[0], v = heap.pop(); if (heap.length) { heap[0] = v; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && up(heap[c + 1], heap[c])) c++; if (!up(heap[c], heap[i])) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return t; };
  const seen = new Uint8Array(n), run = [];
  for (let k = 0; k < n; k++) { const i = k % N, j = (k / N) | 0; if (!i || !j || i === N - 1 || j === N - 1 || s[k] < -10) { seen[k] = 1; rec[k] = k; if (i && j && i < N - 1 && j < N - 1) push(k); } }
  while (heap.length) { const k = pop(); run.push(k); for (const [o] of D) { const q = k + o; if (seen[q]) continue; seen[q] = 1; rec[q] = k; s[q] = Math.max(s[q], s[k] + 1e-6); push(q); } }
  A.fill(dx * dx);
  for (let q = run.length - 1; q >= 0; q--) if (rec[run[q]] !== run[q]) A[rec[run[q]]] += A[run[q]];
}
const creek = new Float64Array(n);
for (let k = 0; k < n; k++) if (marsh[k] > 0.25 && h[k] < 1.2) creek[k] = smooth(4.6, 8.4, Math.log(A[k] / 6));
// A creek is as wide as what it drains: the big ones spread over their neighbours.
const wide = Float64Array.from(creek);
for (let r = 0; r < 3; r++) { const p = Float64Array.from(wide); for (let k = N + 1; k < n - N - 1; k++) for (const [o, l] of D) wide[k] = Math.max(wide[k], p[k + o] - (l / dx) * (0.30 + 0.10 * r)); }
const gain = new Float32Array(n);
for (let k = 0; k < n; k++) { h[k] -= wide[k] * 2.3 * marsh[k]; gain[k] = h[k] - h0[k]; }
for (const [name, a] of [['land', h], ['creek', wide], ['gain', gain], ['marsh', marsh], ['area', A]]) fs.writeFileSync(`${out}/${name}.f32`, Buffer.from(Float32Array.from(a).buffer));
let lo = 1e9, hi = -1e9; for (const v of h) { lo = Math.min(lo, v); hi = Math.max(hi, v); } console.log('height', lo.toFixed(1), hi.toFixed(1));
