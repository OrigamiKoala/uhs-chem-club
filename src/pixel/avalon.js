/**
 * avalon.js — The Avalon at 3D Off: the 3D ship, drawn small (`avalon.json`, written by `tools/gen-avalon-sprites.mjs`), and where it stands.
 *
 * On a world it is as big against the ground as in 3D (4 pixels a metre), on the spot and the heading the 3D voyage lands it, with its stair
 * down. What the picture covers, the walk goes round.
 */
import { paintGrid } from './paint-grid.js';
import ship from './avalon.json' with { type: 'json' };

export const AVALON = ship;
const PX_PER_M = 4;

/** A picture turned by quarter turns, as the ship turns: bow down the screen, right, up, left. Returns the rows and where the ship's origin lies. */
export function turnedRows({ rows, at }, turn) {
  let out = { rows, at };
  for (let n = ((turn % 4) + 4) % 4; n > 0; n--) {
    const { rows: r, at: [ox, oy] } = out, w = r[0].length;
    out = { rows: Array.from({ length: w }, (_, y) => r.map(row => row[w - 1 - y]).join('')), at: [oy, w - ox] };
  }
  return out;
}

const canvases = new Map();
function canvasOf(name, turn) {
  const k = `${name}${turn}`;
  if (!canvases.has(k)) canvases.set(k, paintGrid(turnedRows(ship[name], turn).rows, ship.pal));
  return canvases.get(k);
}

/** The Avalon turned to fly along (dx, dy) on the star map, to the nearest eighth of a turn. */
export function shipHeading(dx, dy) {
  const eighth = ((Math.round(Math.atan2(dx, dy) / (Math.PI / 4)) % 8) + 8) % 8;
  return canvasOf(eighth % 2 ? 'chartDiagonal' : 'chart', eighth >> 1);
}

/** Where the Avalon stands on the place `key`: its middle, the foot of its stair, and the ground it covers. Null where it never lands. */
export function shipOn(key) {
  const L = ship.landings[key];
  if (!L) return null;
  const { rows, at } = turnedRows(ship.top, L.turn);
  const x0 = L.at[0] - at[0] / PX_PER_M, z0 = L.at[1] - at[1] / PX_PER_M, w = rows[0].length / PX_PER_M, h = rows.length / PX_PER_M;
  const covers = (x, z) => { const c = rows[Math.floor((z - z0) * PX_PER_M)]?.[Math.floor((x - x0) * PX_PER_M)]; return c !== undefined && c !== '.'; };
  return { key, turn: L.turn, x: L.at[0], z: L.at[1], foot: L.foot, box: { minX: x0, maxX: x0 + w, minZ: z0, maxZ: z0 + h }, covers };
}

/** Take the ground under the ship off the walk. The ground is still painted as the ground it is (`place.floor`). */
export function standShip(place, s) {
  place.floor ||= place.walk.slice();
  const { w, h, cell, bounds } = place, i0 = Math.max(0, Math.floor((s.box.minX - bounds.minX) / cell)), i1 = Math.min(w - 1, Math.ceil((s.box.maxX - bounds.minX) / cell));
  for (let j = Math.max(0, Math.floor((s.box.minZ - bounds.minZ) / cell)); j <= Math.min(h - 1, Math.ceil((s.box.maxZ - bounds.minZ) / cell)); j++) for (let i = i0; i <= i1; i++) {
    const x = bounds.minX + i * cell, z = bounds.minZ + j * cell;
    if ([0.25, 0.75].some(a => [0.25, 0.75].some(b => s.covers(x + a * cell, z + b * cell)))) place.walk[j * w + i] = 0;
  }
}

/** The ship as the game draws it: on the ground, under whoever walks past. */
export function shipStanding(s) {
  const img = canvasOf('top', s.turn);
  return { x: (s.box.minX + s.box.maxX) / 2, z: s.box.maxZ, img, layer: -1 };
}
