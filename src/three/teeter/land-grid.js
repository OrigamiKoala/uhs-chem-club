/**
 * teeter/land-grid.js — the hill round the terraces after water has worked on it (`tools/scans/teeter-land-grid.mjs`), as a grid of heights. Without the file
 * (the Node checks, or if it does not come) the plan's own land stands, its gully carved.
 */
import { land } from './terrace-plan.js';
import { wild, gully } from './hill-plan.js';
import { unpacked } from '../../shared/packed-file.js';

/** The square the grid covers (metres about the origin), its cells a side, and the heights its 16 bits run between. */
export const HALF = 430;
const N = 600, LO = -64, HI = 128;
let grid = null;

export function prepareLand(url) {
  return fetch(url).then(r => (r.ok ? unpacked(r) : null)).then(b => { if (b?.byteLength === N * N * 2) grid = new Uint16Array(b); }).catch(() => {});
}

function gridHeight(x, z) {
  const u = Math.max(0, Math.min(N - 1.001, (x + HALF) / (2 * HALF) * N - 0.5)), v = Math.max(0, Math.min(N - 1.001, (z + HALF) / (2 * HALF) * N - 0.5));
  const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i;
  return LO + ((grid[k] * (1 - a) + grid[k + 1] * a) * (1 - b) + (grid[k + N] * (1 - a) + grid[k + N + 1] * a) * b) / 65535 * (HI - LO);
}

/** What the drawn land stands above the plan's at (x, z): nothing on the terraces and under the works. */
export function relief(x, z) {
  const g = gully(x, z);
  if (!grid) return g;
  const near = land(x, z), w = Math.max(wild(x, z), Math.min(1, Math.max(0, (Math.hypot(x, z) - 215) / 30)));
  return w <= 0 ? g : g + (gridHeight(x, z) - near - g) * w;
}
