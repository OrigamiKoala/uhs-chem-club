/**
 * engine/structdata-solids.js — directions and points several structure benches build their models from. Pure.
 */

export const unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
const RAD = Math.PI / 180;

/** Two directions `angle` degrees apart, either side of straight down, in the plane of the page. */
export const pairOf = angle => [-1, 1].map(s => [Math.sin((angle / 2) * RAD) * s, -Math.cos((angle / 2) * RAD), 0]);
/** Three directions, each `angle` degrees from the others, opening downward from a point. */
export function tripod(angle) {
  const s = (2 / Math.sqrt(3)) * Math.sin((angle / 2) * RAD); const c = Math.sqrt(Math.max(0, 1 - s * s));
  return [0, 1, 2].map(i => { const t = Math.PI / 2 + (i * 2 * Math.PI) / 3; return [Math.cos(t) * s, -c, Math.sin(t) * s]; });
}
export const tetra = [[0, 1, 0], ...tripod(109.4712)];
export const octa = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, -1, 0]];
export const bipyramid = [[0, 1, 0], [0, -1, 0], ...[0, 1, 2].map(i => { const t = Math.PI / 2 + (i * 2 * Math.PI) / 3; return [Math.cos(t), 0, Math.sin(t)]; })];
export const trigonal = bipyramid.slice(2);
/** The twelve corners of an icosahedron, the first at the top, then the ring of five under it, the next ring, and the bottom. */
export const icosa = (() => {
  const y = 1 / Math.sqrt(5); const r = 2 / Math.sqrt(5); const ring = (s, off) => Array.from({ length: 5 }, (_, i) => { const t = Math.PI / 2 + ((i * 2 + off) * Math.PI) / 5; return [Math.cos(t) * r, s * y, Math.sin(t) * r]; });
  return [[0, 1, 0], ...ring(1, 0), ...ring(-1, 1), [0, -1, 0]];
})();
