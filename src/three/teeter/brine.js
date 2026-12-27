/** teeter/brine.js — how strong each pan's brine is, and the colour that goes with it. Pure numbers. */

/**
 * HOW RIPE A PAN IS, 0 to 1: brine is let in weak at the spring end and moved on as it strengthens. Pans near each other are
 * near in strength, with a jump where one has just been drawn off. From HARVEST up the salt is out and the pan is raked.
 */
export const HARVEST = 0.88;
export function ripeness(p) {
  if (p.ripe !== undefined) return p.ripe;
  const x = (p.minX + p.maxX) / 2, z = (p.minZ + p.maxZ) / 2;
  const s = Math.sin(p.minZ * 12.9898 + p.minX * 78.233) * 43758.5453, own = s - Math.floor(s);
  const slow = 0.5 + 0.5 * Math.sin(z * 0.052 + p.terrace * 1.9 + Math.sin(x * 0.11) * 0.8);
  return Math.max(0, Math.min(1, slow * 0.72 + own * 0.34 - 0.03));
}

/** Brine's colour by its strength: sea-green, then olive as the algae take it, amber, rose and red as the salt-lovers bloom, pale as it drops. */
const STRENGTH = [[0.20, 0.42, 0.42], [0.24, 0.50, 0.44], [0.40, 0.52, 0.32], [0.66, 0.50, 0.24], [0.57, 0.34, 0.24], [0.54, 0.33, 0.30], [0.78, 0.69, 0.63]];
export function brineColour(t) {
  const q = Math.max(0, Math.min(0.9999, t)) * (STRENGTH.length - 1), i = Math.floor(q), f = q - i;
  return STRENGTH[i].map((v, k) => v + (STRENGTH[i + 1][k] - v) * f);
}
