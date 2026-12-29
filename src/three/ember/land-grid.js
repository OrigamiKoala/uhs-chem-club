/**
 * ember/land-grid.js — the weathered far country (`tools/scans/prep_ember_land.py`): the plan's own hillside after streams and rockfall have
 * worked on it, as a grid of heights. Only what lies beyond the walk is read from it; without the file (Node, or if it does not come) the
 * plan's height stands.
 */
import { unpacked } from '../../shared/packed-file.js';

/** The square the grid covers (metres about the origin), its cells a side, and the heights its 16 bits run between. */
const HALF = 900, N = 600, LO = -24, HI = 330;
let grid = null;

export function prepareLand(url) {
  return fetch(url).then(r => (r.ok ? unpacked(r) : null)).then(b => { if (b?.byteLength === N * N * 2) grid = new Uint16Array(b); }).catch(() => {});
}

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

/** 0 on the walk and the benches in sight of it, 1 in the country beyond (as prep_ember_land.py `free`). */
export const beyond = (x, z) => smooth(4, 34, Math.max(Math.abs(x) - 104, z - 98, -84 - z));

/** The drawn ground at (x, z): `near` (the plan's height there) or the weathered one. */
export function farHeight(x, z, near) {
  if (!grid) return near;
  const w = beyond(x, z);
  if (w <= 0) return near;
  const u = Math.max(0, Math.min(N - 1.001, (x + HALF) / (2 * HALF) * N - 0.5)), v = Math.max(0, Math.min(N - 1.001, (z + HALF) / (2 * HALF) * N - 0.5));
  const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i;
  const h = (grid[k] * (1 - a) + grid[k + 1] * a) * (1 - b) + (grid[k + N] * (1 - a) + grid[k + N + 1] * a) * b;
  return near + (LO + h / 65535 * (HI - LO) - near) * w;
}
