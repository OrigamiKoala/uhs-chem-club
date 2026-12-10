/**
 * kits/heat-links.js — the attractions between neighbouring particles in the heating-curve chamber, as links both tiers draw.
 *
 * WHY THE FLAT. While a sample melts or boils its temperature holds, because the burner's energy goes into pulling particles away from
 * their neighbours, not into making them move faster. So the chamber draws each attraction as a link: every neighbour in the solid is
 * joined; in the liquid the links break and re-form as the particles slide past one another, with a fixed share present at any moment;
 * in the gas there are none.
 *
 * THE LIQUID'S SHARE is the part of all the attractions that boiling still has to break: Lv ÷ (Lf + Lv), 0.87 for water. Melting breaks the
 * other 0.13, so melting's flat is short and boiling's is long, as the curve beside it shows.
 *
 * A solid link breaks when either of its particles has gone to the liquid; a link whose particle is just about to go is drawn breaking,
 * worked out from the burner's position alone (no memory), so dragging the burner back mends it.
 *
 * Pure: no DOM, no THREE.
 */

/** How close (as a share of the sample's change) to its moment a link is drawn breaking. */
export const SNAP_SPAN = 0.05;

/** The share of the solid's attractions present in the liquid. */
export const liquidShare = (Lf = 334, Lv = 2260) => Lv / (Lf + Lv);

/**
 * Greedy nearest pairs among `pts` (each { x, y, z? }), at most `count` links, none longer than `maxD`, each particle in at most `maxPer`
 * links. Returns [i, j] index pairs into `pts`.
 */
export function nearLinks(pts, count, maxD, maxPer = 3) {
  const pairs = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const a = pts[i]; const b = pts[j];
    const d = Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
    if (d <= maxD) pairs.push([d, i, j]);
  }
  pairs.sort((p, q) => p[0] - q[0]);
  const deg = new Array(pts.length).fill(0);
  const out = [];
  for (const [, i, j] of pairs) {
    if (out.length >= count) break;
    if (deg[i] >= maxPer || deg[j] >= maxPer) continue;
    deg[i]++; deg[j]++;
    out.push([i, j]);
  }
  return out;
}

/**
 * The links to draw. `mode[i]` is each particle's phase ('solid' | 'liquid' | 'gas'), `thresh[i]` the share of the change at which it goes,
 * `mix` how far the change has gone, `kind` the curve piece ('melt', 'boil' or a single phase), `grid` the solid's neighbour pairs, `pos[i]`
 * where each particle is now. Returns [{ i, j, k }] with `k` how whole the link is (1 whole, below 1 breaking).
 */
export function chamberLinks({ mode, thresh, mix, kind, grid, pos, liq, maxD }) {
  const out = [];
  for (const [i, j] of grid) {
    if (mode[i] !== 'solid' || mode[j] !== 'solid') continue;
    // In a melt, a link is about to break when one of its particles is about to go.
    let k = 1;
    if (kind === 'melt') k = Math.min(1, (Math.min(thresh[i], thresh[j]) - mix) / SNAP_SPAN);
    out.push({ i, j, k: Math.max(0.15, k) });
  }
  const liquid = mode.map((m, i) => (m === 'liquid' ? i : -1)).filter(i => i >= 0);
  if (liquid.length > 1) {
    const share = liquid.length / mode.length;
    const want = Math.round(grid.length * liq * share);
    const links = nearLinks(liquid.map(i => pos[i]), want, maxD);
    for (const [a, b] of links) {
      const i = liquid[a]; const j = liquid[b];
      let k = 1;
      if (kind === 'boil') k = Math.min(1, (Math.min(thresh[i], thresh[j]) - mix) / SNAP_SPAN);
      out.push({ i, j, k: Math.max(0.15, k) });
    }
  }
  return out;
}

/** The neighbour pairs of a grid of `cols` × `rows` (× `layers`) particles numbered along x, then z (rows), then y (layers). */
export function gridPairs(cols, rows, layers = 1) {
  const id = (x, z, y) => x + z * cols + y * cols * rows;
  const out = [];
  for (let y = 0; y < layers; y++) for (let z = 0; z < rows; z++) for (let x = 0; x < cols; x++) {
    if (x + 1 < cols) out.push([id(x, z, y), id(x + 1, z, y)]);
    if (z + 1 < rows) out.push([id(x, z, y), id(x, z + 1, y)]);
    if (y + 1 < layers) out.push([id(x, z, y), id(x, z, y + 1)]);
  }
  return out;
}
