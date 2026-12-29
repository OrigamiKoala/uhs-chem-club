/**
 * brinewire/land-grid.js — the weathered country round the barrage (`tools/scans/brinewire-land-grid.mjs`), as a grid of heights. Only what lies
 * beyond the walk is read from it; without the file (Node, or if it does not come) the plan's own land stands.
 */
import { unpacked } from '../../shared/packed-file.js';

/** The square the grid covers (metres about the origin), its cells a side, and the heights its 16 bits run between. */
const HALF = 900, N = 720, LO = -8, HI = 260;
let grid = null;

export function prepareLand(url) {
  return fetch(url).then(r => (r.ok ? unpacked(r) : null)).then(b => { if (b?.byteLength === N * N * 2) grid = new Uint16Array(b); }).catch(() => {});
}
export const hasLand = () => Boolean(grid);

/** The drawn ground at (x, z): `near` (the plan's height there) or, off the barrage, the weathered one. The grid itself runs into the plan's near the walls. */
export function weathered(x, z, near) {
  if (!grid) return near;
  const u = Math.max(0, Math.min(N - 1.001, (x + HALF) / (2 * HALF) * N - 0.5)), v = Math.max(0, Math.min(N - 1.001, (z + HALF) / (2 * HALF) * N - 0.5));
  const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i;
  const h = (grid[k] * (1 - a) + grid[k + 1] * a) * (1 - b) + (grid[k + N] * (1 - a) + grid[k + N + 1] * a) * b;
  return LO + h / 65535 * (HI - LO);
}
