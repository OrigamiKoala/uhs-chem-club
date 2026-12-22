/**
 * path.js — Shortest walks on a baked place's grid. Pure: no DOM.
 *
 * A* over the walk cells, eight ways with no corner cutting, then pulled straight wherever a straight line
 * stays on walkable ground, so a walker heads for the next corner rather than stepping cell by cell.
 * `closed(k)` may close extra cells (the crew keep off the benches and the boss's arena).
 * A crew leg is searched once and kept; a tap is one search. Either is a few milliseconds on a 400 × 400 map.
 */

class Heap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  push(key, val) {
    const k = this.k, v = this.v;
    let i = k.length;
    k.push(key); v.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (v[p] <= v[i]) break;
      [k[p], k[i]] = [k[i], k[p]]; [v[p], v[i]] = [v[i], v[p]];
      i = p;
    }
  }
  pop() {
    const k = this.k, v = this.v;
    const top = k[0];
    const lk = k.pop(), lv = v.pop();
    if (k.length) {
      k[0] = lk; v[0] = lv;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1, r = l + 1;
        let m = i;
        if (l < k.length && v[l] < v[m]) m = l;
        if (r < k.length && v[r] < v[m]) m = r;
        if (m === i) break;
        [k[m], k[i]] = [k[i], k[m]]; [v[m], v[i]] = [v[i], v[m]];
        i = m;
      }
    }
    return top;
  }
}

/** True when the straight line from a to b stays on cells `open` allows (sampled every half cell). */
export function clearLine(place, open, ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az);
  const n = Math.max(1, Math.ceil(d / (place.cell * 0.5)));
  for (let s = 1; s < n; s++) {
    const t = s / n;
    const k = place.cellAt(ax + (bx - ax) * t, az + (bz - az) * t);
    if (k < 0 || !open(k)) return false;
  }
  return true;
}

/** A place's search arrays, kept between searches (a big map's are 13 MB): only the cells the last one touched are wiped. */
const boards = new WeakMap();
function boardOf(place) {
  let b = boards.get(place);
  if (!b) {
    const n = place.w * place.h;
    boards.set(place, b = { cost: new Float64Array(n).fill(Infinity), from: new Int32Array(n).fill(-1), done: new Uint8Array(n), touched: [] });
  }
  return b;
}

/**
 * The walk from (ax, az) to (bx, bz) as a list of [x, z] points (the start left out), or null.
 * `maxNodes` caps the search so one impossible request cannot stall a frame.
 */
export function findPath(place, ax, az, bx, bz, { closed = null, maxNodes = Infinity } = {}) {
  const { w, h, cell, bounds, walk } = place;
  const open = k => walk[k] === 1 && !(closed && closed(k));
  const s = place.cellAt(ax, az), g = place.cellAt(bx, bz);
  if (s < 0 || g < 0 || !open(g)) return null;
  if (s === g) return [[bx, bz]];
  const gi = g % w, gj = (g / w) | 0;
  // Float64: a float32 cost rounds up on storing, so an equal cost reads as an improvement and the search never settles.
  const { cost, from, done, touched } = boardOf(place);
  for (const k of touched) { cost[k] = Infinity; from[k] = -1; done[k] = 0; }
  touched.length = 0;
  touched.push(s);
  const heap = new Heap();
  cost[s] = 0;
  heap.push(s, 0);
  let seen = 0;
  const D = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
  while (heap.size) {
    const k = heap.pop();
    if (k === g) break;
    if (done[k]) continue;
    done[k] = 1;
    if (++seen > maxNodes) return null;
    const i = k % w, j = (k / w) | 0;
    for (const [di, dj, c] of D) {
      const ni = i + di, nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= w || nj >= h) continue;
      const nk = nj * w + ni;
      if (!open(nk)) continue;
      if (di && dj && (!open(j * w + ni) || !open(nj * w + i))) continue;
      const nc = cost[k] + c;
      if (nc >= cost[nk]) continue;
      if (cost[nk] === Infinity) touched.push(nk);
      cost[nk] = nc;
      from[nk] = k;
      // A little greedy (x 1.2): far fewer cells searched on a long walk, for a path at most a fifth longer.
      heap.push(nk, nc + 1.2 * Math.hypot(ni - gi, nj - gj));
    }
  }
  if (from[g] < 0) return null;
  const cells = [];
  for (let k = g; k !== s && k >= 0; k = from[k]) cells.push(k);
  cells.reverse();
  const pts = cells.map(k => [bounds.minX + ((k % w) + 0.5) * cell, bounds.minZ + (((k / w) | 0) + 0.5) * cell]);
  pts[pts.length - 1] = [bx, bz];
  // Pull the string: keep only the corners a straight line cannot cut.
  const out = [];
  let cx = ax, cz = az, i = 0;
  while (i < pts.length) {
    let j = i;
    while (j + 1 < pts.length && clearLine(place, open, cx, cz, pts[j + 1][0], pts[j + 1][1])) j++;
    out.push(pts[j]);
    [cx, cz] = pts[j];
    i = j + 1;
  }
  return out;
}
