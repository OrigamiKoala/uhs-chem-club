/**
 * Teeter's near hill after water has worked on it: a 1024 x 1024 grid of heights over the 860 m round the terraces, for prep_teeter_land.py.
 *
 *   node tools/scans/teeter-land-grid.mjs public/textures/teeter/real/far.bin <scratch>/land.f32
 *
 * It starts from the plan's own land (terrace-plan.js) with buttresses and bays laid on it, passes into the surveyed country from 270 m out (far.js), and is
 * cut by streams (the stream-power law, Braun and Willett's implicit scheme) and by slides where it stands steeper than its bed can hold. The beds are hard and
 * soft in turn, so harder ones stand out as ledges. Nothing within the terraces, or under a work that stands on the hill, is touched (`wild`).
 */
import fs from 'node:fs';
import { land } from '../../src/three/teeter/terrace-plan.js';
import { wild, gully } from '../../src/three/teeter/hill-plan.js';
import { farFrom } from '../../src/three/teeter/far-plan.js';

const [farBin, out] = process.argv.slice(2), N = 1024, W = 860, dx = W / N;
const b = fs.readFileSync(farBin), far = farFrom(new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)));
const smooth = (a, c, t) => { const x = Math.max(0, Math.min(1, (t - a) / (c - a))); return x * x * (3 - 2 * x); };
const hash = (i, j, s) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const val = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), c = v * v * (3 - 2 * v); return (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - c) + (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * c; };
const noise = (x, y, s, o = 4) => { let t = 0, a = 1, n = 0; for (let k = 0; k < o; k++) { t += a * val(x, y, s + k); n += a; a *= 0.5; x = x * 2.03 + 5.1; y = y * 2.03 - 3.7; } return t / n; };

const n = N * N, h0 = new Float64Array(n), free = new Float64Array(n), K = new Float64Array(n), tal = new Float64Array(n), f = new Float64Array(n);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const k = j * N + i, x = (i + 0.5) * dx - W / 2, z = (j + 0.5) * dx - W / 2, w = wild(x, z), r = Math.hypot(x, z), near = land(x, z) + gully(x, z);
  const e = smooth(235, 410, r + (noise(x / 80, z / 80, 71, 3) - 0.5) * 120) * smooth(232, 262, r); const e1 = Math.max(e, smooth(392, 408, r)); h0[k] = near + (far(x, z) - near) * e1; free[k] = Math.max(w, e1);
  const bumps = (noise(x / 95, z / 95, 11, 3) - 0.5) * 46 + (noise(x / 30, z / 30, 23, 3) - 0.5) * 11; f[k] = h0[k] + bumps * w * (1 - e1) + (noise(x / 9, z / 9, 31, 2) - 0.5) * 1.6 * free[k];
}
// Hard and soft beds, a few metres thick, tilted a little: read at the height each place starts from.
const bedAt = (h, x, z) => { const t = (h + x * 0.05 - z * 0.035 + (noise(x / 120, z / 120, 41, 3) - 0.5) * 22) / 4.6; return val(t, 0.5, 51); };
for (let k = 0; k < n; k++) { const x = (k % N + 0.5) * dx - W / 2, z = (Math.floor(k / N) + 0.5) * dx - W / 2, bed = bedAt(f[k], x, z); K[k] = 0.004 + 0.021 * (1 - bed) * (0.5 + noise(x / 60, z / 60, 61, 2)); tal[k] = 0.55 + 0.75 * smooth(0.55, 0.85, bed); }

const rec = new Int32Array(n), dist = new Float64Array(n), A = new Float64Array(n), m = 0.45, dt = 5, order = new Uint32Array(n), g0 = new Float64Array(n);
for (let s = 0; s < 30; s++) {
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const k = i * N + j; rec[k] = k; dist[k] = dx; let best = 0; if (!i || !j || i === N - 1 || j === N - 1) continue;
    for (let di = -1; di < 2; di++) for (let dj = -1; dj < 2; dj++) { if (!di && !dj) continue; const q = k + di * N + dj, L = di && dj ? dx * Math.SQRT2 : dx, g = (f[k] - f[q]) / L; if (g > best) { best = g; rec[k] = q; dist[k] = L; } }
  }
  for (let k = 0; k < n; k++) { order[k] = k; A[k] = dx * dx; }
  order.sort((a, c) => f[c] - f[a]);
  for (const o of order) if (rec[o] !== o) A[rec[o]] += A[o];
  for (let q = n - 1; q >= 0; q--) { const o = order[q], r = rec[o]; if (r !== o) { const e = K[o] * A[o] ** m * dt / dist[o] * free[o]; f[o] = (f[o] + e * f[r]) / (1 + e); } }
  // Creep rounds what is soft.
  g0.set(f); for (let i = 1; i < N - 1; i++) for (let j = 1; j < N - 1; j++) { const k = i * N + j; f[k] += (g0[k - 1] + g0[k + 1] + g0[k - N] + g0[k + N] - 4 * g0[k]) * 0.11 * free[k]; }
  for (let it = 0; it < 3; it++) for (let i = 1; i < N - 1; i++) for (let j = 1; j < N - 1; j++) {
    const k = i * N + j; let lo = k, L = dx, best = 0;
    for (let di = -1; di < 2; di++) for (let dj = -1; dj < 2; dj++) { const q = k + di * N + dj, l = di && dj ? dx * Math.SQRT2 : dx, g = (f[k] - f[q]) / l; if (g > best) { best = g; lo = q; L = l; } }
    if (best > tal[k]) { const mv = (best - tal[k]) * L * 0.22 * Math.min(free[k], free[lo]); f[k] -= mv; f[lo] += mv; }
  }
}
const o = new Float32Array(n * 3); let lo = 1e9, hi = -1e9, moved = 0;
for (let k = 0; k < n; k++) { const h = h0[k] + (f[k] - h0[k]) * free[k], x = (k % N + 0.5) * dx - W / 2, z = (Math.floor(k / N) + 0.5) * dx - W / 2; o[k] = h; o[n + k] = free[k]; o[2 * n + k] = bedAt(h, x, z); lo = Math.min(lo, h); hi = Math.max(hi, h); moved += Math.abs(h - h0[k]); }
fs.writeFileSync(out, Buffer.from(o.buffer)); console.log('height', lo.toFixed(1), 'to', hi.toFixed(1), 'moved', (moved / n).toFixed(2));
