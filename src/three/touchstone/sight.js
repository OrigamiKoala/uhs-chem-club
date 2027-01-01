/**
 * touchstone/sight.js — Which laboratories can be seen from where the player stands: pure arithmetic on the plan, no three.
 *
 * WHY. What cannot be seen is put away. It used to be put away by distance (sixteen metres along the hall, twenty from the yard), and a doorway or a window
 * shows further than that: a laboratory came on, benches and all, while the player looked at it. Here a room is drawn when a straight line from the eye
 * reaches into it through the openings there really are, one behind another, and only then. So it is always there before it can be looked at.
 *
 * HOW. Seen from above, the house is ten cells (eight laboratories, the hall, out of doors) joined by openings in thick walls. From the eye, the wedge of
 * directions that gets through an opening is cut down by both faces of its wall, then by the next opening's, until nothing is left of it. Every opening is
 * taken a little wider than it is (`SLOP`), so a room comes on a step before its first corner shows.
 *
 * `verify:appear` shoots straight lines at every room from thousands of places and fails if one gets in where this says it cannot.
 */

import { HOUSE, INNER, OUTER, FACE, BACK, DOOR, WINDOW, BENCH_OFF, span } from './site-plan.js';

const { wall: W, hall: H, rooms: N } = HOUSE, HALL = N * 2, YARD = HALL + 1, SLOP = 0.3;
/** The tall windows either side of the front door, by x, and half their width (`house.js`). */
export const FRONT = Object.freeze([6.1, 9.9]), FRONT_HALF = 0.95;

/** Every opening: the two cells it joins, the axis its wall is crossed along, its wall's two faces, its span along the wall. */
export const OPENINGS = (() => {
  const out = [], put = (a, b, axis, p, q, mid, half) => out.push(Object.freeze({ a, b, axis, near: Math.min(p, q), far: Math.max(p, q), lo: mid - half, hi: mid + half }));
  for (let r = 0; r < N * 2; r++) {
    const s = r % 2 ? -1 : 1, [z0, z1] = span(r >> 1), m = (z0 + z1) / 2;
    put(r, HALL, 'x', s * H, s * INNER, m, DOOR.room);
    for (const k of [-1, 1]) put(r, YARD, 'x', s * OUTER, s * FACE, m + k * BENCH_OFF, WINDOW.half);
    if (r < 2) for (const x of FRONT) put(r, YARD, 'z', -W, 0, s * x, FRONT_HALF);
  }
  put(HALL, YARD, 'z', -W, 0, 0, 1.5);              // the front door, and the round-headed window over it, which is a little wider
  put(HALL, YARD, 'z', BACK, BACK + W, 0, 2.1);     // the window at the hall's far end
  return Object.freeze(out);
})();

/** The floor of each cell indoors: [x0, x1, z0, z1]. */
export const CELLS = (() => {
  const out = []; for (let r = 0; r < N * 2; r++) { const [z0, z1] = span(r >> 1); out.push(r % 2 ? [-OUTER, -INNER, z0, z1] : [INNER, OUTER, z0, z1]); }
  out.push([-H, H, BACK + W, -W]); return Object.freeze(out.map(Object.freeze));
})();

const turn = (ax, az, bx, bz) => ax * bz - az * bx;
/** The wedge [ax, az, bx, bz] (from a round to b, under half a turn) cut down to a stretch of wall seen from the eye; null when nothing is left. */
function narrow(w, px, pz, qx, qz) {
  if (turn(px, pz, qx, qz) < 0) [px, pz, qx, qz] = [qx, qz, px, pz];
  if (!w) return [px, pz, qx, qz];
  let [ax, az, bx, bz] = w;
  if (turn(ax, az, px, pz) > 0) { ax = px; az = pz; }
  if (turn(qx, qz, bx, bz) > 0) { bx = qx; bz = qz; }
  return turn(ax, az, bx, bz) > 0 ? [ax, az, bx, bz] : null;
}

/** Marks in `seen` every cell a straight line from (x, z) can reach, starting from `cell`, by openings not yet gone through. */
function spread(cell, x, z, wedge, seen, through) {
  seen[cell] = true;
  if (cell === YARD && through.length) return;      // the house has no corner to look round: what goes out does not come in again
  for (const o of OPENINGS) {
    if ((o.a !== cell && o.b !== cell) || through.includes(o)) continue;
    const e = o.axis === 'x' ? x : z, side = e < (o.near + o.far) / 2 ? 1 : -1, faces = side > 0 ? [o.near, o.far] : [o.far, o.near];
    // Is the cell it leads to on the other side of it from the eye?
    const to = o.a === cell ? o.b : o.a, beyond = to === YARD ? (o.near + o.far) / 2 > (o.axis === 'x' ? 0 : BACK / 2) : o.axis === 'x' ? (CELLS[to][0] + CELLS[to][1]) / 2 > o.near : (CELLS[to][2] + CELLS[to][3]) / 2 > o.near;
    if (beyond !== side > 0) continue;
    let w = wedge;
    for (const f of faces) {
      const d = f - e; if (d * side < 0.02) continue;  // standing in the thickness of this wall: its near face is behind
      w = o.axis === 'x' ? narrow(w, d, o.lo - SLOP - z, d, o.hi + SLOP - z) : narrow(w, o.lo - SLOP - x, d, o.hi + SLOP - x, d); if (!w) break;
    }
    if (w) spread(to, x, z, w, seen, [...through, o]);
  }
}

/** Which laboratories (0 to 7) can be seen from (x, z). Returns an array of ten: the eight, the hall, out of doors. */
export function roomsSeen(x, z, seen = []) {
  for (let i = 0; i <= YARD; i++) seen[i] = false;
  const within = ([x0, x1, z0, z1], m) => x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m; let inside = false;
  // Against a wall, or in a doorway, one stands in both the cells it parts.
  CELLS.forEach((c, i) => { if (within(c, W / 2 + 0.05)) { inside = true; spread(i, x, z, null, seen, []); } });
  if (!inside || !within([-FACE, FACE, BACK, 0], -W / 2)) spread(YARD, x, z, null, seen, []);
  return seen;
}
