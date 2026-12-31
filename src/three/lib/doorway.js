/**
 * doorway.js — what an eye in a closed room can see of the world outside it: what lies in the wedge its doorway opens.
 *
 * A world that hides everything else while the player is under a roof brings it all back in one frame as they step out, in the open doorway in front of
 * them. Asked for each thing instead, what comes back was behind the wall beside the door when it came.
 */

/** A doorway in a wall of `rect`: its middle, the way out, half its width. `side` is minX, maxX, minZ or maxZ; `lo` to `hi` the opening along it. */
export function doorOf(rect, side, lo, hi) {
  const out = side.startsWith('min') ? -1 : 1, mid = (lo + hi) / 2, half = (hi - lo) / 2;
  return side.endsWith('X') ? { x: rect[side], z: mid, nx: out, nz: 0, half } : { x: mid, z: rect[side], nx: 0, nz: out, half };
}

/** The same doorway from the walk in front of it: its outer face, `deep` metres out from the wall's inner one, looking in. */
export const facedDoor = (door, deep = 0) => ({ x: door.x + door.nx * deep, z: door.z + door.nz * deep, nx: -door.nx, nz: -door.nz, half: door.half });

/** Can an eye at `p`, on the inner side of `door`, see anything of `r` (minX ... maxZ) through it? `spare`: metres added to each jamb. */
export function seenThrough(p, door, r, spare = 0.5) {
  const deep = (door.x - p.x) * door.nx + (door.z - p.z) * door.nz;
  if (deep < 0.3) return true;
  // The corners of `r` as (how far beyond the door, how far to its side); the wedge's edges are straight in both.
  const side = (p.x - door.x) * -door.nz + (p.z - door.z) * door.nx, half = door.half + spare;
  let shape = [[r.minX, r.minZ], [r.maxX, r.minZ], [r.maxX, r.maxZ], [r.minX, r.maxZ]].map(([x, z]) => [(x - door.x) * door.nx + (z - door.z) * door.nz, (x - door.x) * -door.nz + (z - door.z) * door.nx]);
  const edge = s => q => side + (s * half - side) * (q[0] + deep) / deep;
  for (const inside of [q => q[0], q => edge(1)(q) - q[1], q => q[1] - edge(-1)(q)]) {
    const cut = [];
    shape.forEach((a, i) => {
      const b = shape[(i + 1) % shape.length], u = inside(a), v = inside(b);
      if (u >= 0) cut.push(a);
      if (u >= 0 !== v >= 0) { const k = u / (u - v); cut.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
    });
    shape = cut; if (!shape.length) return false;
  }
  return true;
}
