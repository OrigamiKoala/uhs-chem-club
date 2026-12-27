/**
 * lib/quad-ground.js — THE CELLS OF A GROUND THAT IS FINE WHERE ONE WALKS AND COARSE FAR OFF: squares split and split again until each is as small as
 * `want(x, z, s)` asks (its corner, its side), no cell more than twice its neighbour. A cell beside smaller ones is a fan through their corners, so there
 * is no crack.
 */

/** @returns {{ pts: number[][], index: Uint32Array }} points [x, z] and triangles, over the square of half side `R` about (cx, cz); `least` the smallest cell. */
export function quadGround({ cx = 0, cz = 0, R = 1024, least = 1, want }) {
  const leaves = new Map(), id = (x, z, s) => `${x},${z},${s}`, x0 = cx - R, z0 = cz - R;
  const split = (x, z, s) => { if (s > least && s > want(x, z, s)) { const h = s / 2; split(x, z, h); split(x + h, z, h); split(x, z + h, h); split(x + h, z + h, h); } else leaves.set(id(x, z, s), [x, z, s]); };
  split(x0, z0, R * 2);
  const has = (x, z, s) => leaves.has(id(x0 + Math.floor((x - x0) / s) * s, z0 + Math.floor((z - z0) / s) * s, s)), e0 = least / 4;
  // No neighbour more than twice as big: such a one is split, and looked at again.
  let look = [...leaves.values()];
  while (look.length) {
    const next = [];
    for (const [x, z, s] of look) {
      if (!leaves.has(id(x, z, s))) continue;
      for (const [px, pz] of [[x - e0, z], [x + s + e0, z], [x, z - e0], [x, z + s + e0]]) for (let b = s * 4; b <= 64; b *= 2) {
        const bx = x0 + Math.floor((px - x0) / b) * b, bz = z0 + Math.floor((pz - z0) / b) * b, k = id(bx, bz, b); if (!leaves.has(k)) continue;
        leaves.delete(k); const h = b / 2; for (const c of [[bx, bz, h], [bx + h, bz, h], [bx, bz + h, h], [bx + h, bz + h, h]]) { leaves.set(id(...c), c); next.push(c); } next.push([x, z, s]);
      }
    }
    look = next;
  }
  const pts = [], at = new Map(), index = [], P = (x, z) => { const k = `${x},${z}`; let i = at.get(k); if (i === undefined) { at.set(k, i = pts.length); pts.push([x, z]); } return i; };
  for (const [x, z, s] of leaves.values()) {
    const h = s / 2, e = s + e0, w = [P(x, z)];
    if (s > least && has(x - e0, z, h)) w.push(P(x, z + h)); w.push(P(x, z + s)); if (s > least && has(x, z + e, h)) w.push(P(x + h, z + s)); w.push(P(x + s, z + s));
    if (s > least && has(x + e, z, h)) w.push(P(x + s, z + h)); w.push(P(x + s, z)); if (s > least && has(x, z - e0, h)) w.push(P(x + h, z));
    if (w.length === 4) index.push(w[0], w[1], w[3], w[3], w[1], w[2]); else { const c = P(x + h, z + h); w.forEach((v, i) => index.push(c, v, w[(i + 1) % w.length])); }
  }
  return { pts, index: new Uint32Array(index) };
}
