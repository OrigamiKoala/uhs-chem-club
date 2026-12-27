/**
 * verdigris/works/works-plan.js — Where Verdigris's great works stand. Pure numbers, no THREE.
 *
 * Every plot lies OFF the walk: between the boardwalks, over the moat, out in the swamp. Nothing the player walks on, bumps into or works at was
 * moved for them. Reeds, drift and trees keep off a plot (`onWorks`), and `verify:verdigris` holds every work to its own plot and the ship's berth clear.
 * Why each stands where it does: `docs/plans/verdigris-grand-works.md`.
 */

/** `[minX, maxX, minZ, maxZ]` of what stands on the ground (roofs, sails and jibs reach further, above the walk). */
export const PLOTS = {
  'gate-west': [-1.6, 9.2, 40, 47.6], 'gate-east': [14.8, 25.6, 40, 47.6],
  noria: [-56, -41, -19.5, 0.4], copperworks: [-35, 1, -20.6, -10.4],
  limeworks: [-50.4, -26.6, 6.6, 26.4], glasshouse: [25.6, 41.4, -26.8, -12.6],
  vats: [16.4, 31, 3.2, 11.4], cloister: [-14.4, 0.6, -44, -30.8],
  engine: [1.6, 21.6, -62.6, -48.8], belfry: [-25.4, -16.2, -62.6, -49.4],
  conduit: [-30, -19.8, -43.6, -26.6], windmill: [-56.6, -46, -48, -24],
  'bastion-ne': [40, 57, -77, -61], 'bastion-nw': [-71, -56, -77, -61],
  colossus: [62, 90, -28, 8], dredger: [12, 50, 60.5, 82],
  quay: [37.8, 57.2, 47.4, 76], huts: [37.4, 57, 29.4, 42.6],
  'south-moat': [-58, -4, 33.5, 50], wreck: [-34, 6, 52, 74]
};

/** Is (x, z) within `d` of a plot? */
export function onWorks(x, z, d = 0) {
  for (const k in PLOTS) { const [a, b, c, e] = PLOTS[k]; if (x > a - d && x < b + d && z > c - d && z < e + d) return true; }
  return false;
}
