/**
 * brinewire/dredger.js — THE BUCKET DREDGER lying off the foot in the tideway: it keeps the tail race clear of the silt the tide brings. A hull with
 * a well down its middle, the ladder of buckets lowered through it, the tumbler high on a frame, a chute over the side, a boiler house and stack.
 */

import * as THREE from 'three';
import { BASIN } from './barrage-plan.js';
import { bucketer, flush, wire, standPieces } from './build.js';

export function buildDredger(w) {
  const g = new THREE.Group(); g.name = 'dredger'; g.userData.noMerge = true;
  const B = bucketer(), WY = BASIN.water, z = -30, x0 = 20, x1 = 48, top = WY + 1.7, W = 4.6;
  const plan = (y, d, e) => [[x0 + d, y, z + W - d * 0.4], [x1 - e, y, z + W - d * 0.4], [x1 - e, y, z - W + d * 0.4], [x0 + d, y, z - W + d * 0.4]];
  B.hexa('hull', plan(WY - 1.2, 1.4, 1.0), plan(WY + 0.35, 0.3, 0.2)); B.hexa('hullDark', plan(WY + 0.35, 0.3, 0.2), plan(top, 0, 0)); B.span('tread', x0 + 0.1, x1 - 0.1, top, top + 0.03, z - W + 0.1, z + W - 0.1);
  for (const s of [-1, 1]) { B.span('timberDark', x0, x1, top - 0.35, top - 0.1, z + s * (W + 0.09) - 0.1, z + s * (W + 0.09) + 0.1); B.span('hullDark', x0, x1, top, top + 0.3, z + s * (W - 0.05) - 0.05, z + s * (W - 0.05) + 0.05); B.handrail([x0 + 0.4, top + 0.05, z + s * (W - 0.25)], [x1 - 0.4, top + 0.05, z + s * (W - 0.25)], { toe: false, feet: false }); }
  // The well, open forward, dark; the great frame over it; the tumbler.
  B.span('void', x0 + 0.5, 33, top + 0.031, top + 0.04, z - 1.15, z + 1.15); for (const s of [-1, 1]) B.span('hullDark', x0 + 0.5, 33, top, top + 0.35, z + s * 1.2 - 0.06, z + s * 1.2 + 0.06);
  const ty = top + 8.4, tx = 34;
  for (const s of [-1, 1]) {
    for (const [a, b] of [[tx - 3.6, tx - 0.5], [tx + 3.4, tx + 0.5]]) { B.ibeam('steel', [a, top, z + s * 2.3], [b, ty + 0.4, z + s * 1.5], 0.42, 0.3); }
    for (const t of [0.28, 0.55, 0.8]) { const q = 1 - t, y = top + (ty - top) * t; B.beam('steel', [tx - 0.5 - 3.1 * q, y, z + s * (1.5 + 0.8 * q)], [tx + 0.5 + 2.9 * q, y, z + s * (1.5 + 0.8 * q)], 0.2, 0.24); }
    B.beam('steel', [tx - 2.7, top + 2.3, z + s * 2.05], [tx + 1.8, top + 4.6, z + s * 1.85], 0.12, 0.16);
    // The gantry forward that lowers the ladder.
    B.beam('steel', [x0 + 1.2, top, z + s * 1.7], [x0 + 2.4, top + 5.4, z + s * 1.3], 0.26, 0.26); B.beam('steel', [x0 + 4.6, top, z + s * 1.7], [x0 + 2.6, top + 5.4, z + s * 1.3], 0.2, 0.2);
  }
  B.box('steel', 0.4, 0.4, 3.2, x0 + 2.5, top + 5.5, z); for (const s of [-0.8, 0.8]) { B.cyl('machined', 0.3, 0.3, 0.1, 18, x0 + 2.5, top + 5.1, z + s, Math.PI / 2, 0, 0); B.rod('darkSteel', [x0 + 2.4, top + 5.0, z + s], [x0 + 1.7, WY - 0.2, z + s], 0.03, 5); }
  // THE CHAIN: buckets up the ladder over the tumbler and back under it.
  const lo = [x0 + 0.6, WY - 1.7], hi = [tx, ty], dx = hi[0] - lo[0], dy = hi[1] - lo[1], L = Math.hypot(dx, dy), u = [dx / L, dy / L], n = [-u[1], u[0]], ang = Math.atan2(dy, dx);
  for (const s of [-0.75, 0.75]) B.beam('rusted', [lo[0], lo[1], z + s], [hi[0], hi[1], z + s], 0.16, 0.7); for (let t = 0.06; t < 1; t += 0.085) B.beam('rusted', [lo[0] + dx * t, lo[1] + dy * t, z - 0.75], [lo[0] + dx * t, lo[1] + dy * t, z + 0.75], 0.12, 0.3);
  B.cyl('castIron', 0.62, 0.62, 1.2, 6, hi[0], hi[1], z, Math.PI / 2, 0, 0); for (const s of [-1.35, 1.35]) B.cyl('castIron', 1.35, 1.35, 0.14, 40, hi[0] + 0.0, hi[1], z + s, Math.PI / 2, 0, 0);
  const bucket = (x, y, a) => {
    const g2 = new THREE.CylinderGeometry(0.62, 0.36, 0.85, 14, 1, true, 0, Math.PI * 2), rim = new THREE.TorusGeometry(0.62, 0.05, 6, 18).rotateX(Math.PI / 2).translate(0, 0.42, 0), back = new THREE.CylinderGeometry(0.36, 0.3, 0.06, 14).translate(0, -0.43, 0);
    for (const [k, q] of [['rusted', g2], ['machined', rim], ['rusted', back]]) { q.scale(1, 1, 0.92); B.geo(k, q.rotateZ(a).translate(x, y, z)); }
  };
  const N = 17; for (let i = 0; i < N; i++) { const t = (i + 0.4) / N, x = lo[0] + dx * t, y = lo[1] + dy * t; bucket(x + n[0] * 0.95, y + n[1] * 0.95, ang - Math.PI / 2); if (i % 2 === 0) bucket(x - n[0] * 1.05, y - n[1] * 1.05 - Math.sin(Math.PI * t) * 0.5, ang + Math.PI / 2); }
  for (let i = 0; i < 4; i++) { const a = ang + Math.PI / 2 - i * 0.72; bucket(hi[0] + Math.cos(a) * 1.05, hi[1] + Math.sin(a) * 1.05, a - Math.PI / 2); } for (const s of [-0.34, 0.34]) for (const q of [0.58, -0.62]) B.beam('castIron', [lo[0] + n[0] * q, lo[1] + n[1] * q, z + s], [hi[0] + n[0] * q, hi[1] + n[1] * q, z + s], 0.09, 0.14);
  // The chute over the side to where the hopper barge would lie; a lattice boom carries its end.
  B.hexa('rusted', [[tx + 1.2, ty - 3.0, z + 1.2], [tx + 2.6, ty - 3.0, z + 1.2], [tx + 2.6, ty - 2.4, z - 0.8], [tx + 1.2, ty - 2.4, z - 0.8]], [[tx + 1.1, ty - 2.0, z + 1.2], [tx + 2.7, ty - 2.0, z + 1.2], [tx + 2.7, ty - 1.4, z - 0.8], [tx + 1.1, ty - 1.4, z - 0.8]]);
  for (const s of [0, 1.4]) B.beam('rusted', [tx + 1.2 + s, ty - 2.5, z + 1], [tx + 1.2 + s, top + 1.2, z + W + 4.4], 0.08, 0.6); B.beam('rusted', [tx + 1.9, ty - 2.8, z + 1], [tx + 1.9, top + 0.9, z + W + 4.4], 1.4, 0.08); for (const s of [0, 1.4]) B.rod('darkSteel', [tx + 1.2 + s, top + 1.4, z + W + 4.2], [tx + 0.6, ty + 0.4, z + 1.5], 0.03, 5);
  // The house aft: boiler and engine under a boarded deckhouse, round lights, the stack, a wheelhouse over.
  B.span('enamelGrey', 38.6, 46.4, top, top + 2.6, z - 3.3, z + 3.3); for (let x = 39.4; x < 46.2; x += 1.35) for (const s of [-1, 1]) { B.cyl('brass', 0.27, 0.27, 0.05, 20, x, top + 1.6, z + s * 3.32, Math.PI / 2, 0, 0); B.cyl('glassDark', 0.21, 0.21, 0.06, 20, x, top + 1.6, z + s * 3.33, Math.PI / 2, 0, 0); } for (const s of [-1, 1]) B.box('timberDark', 0.9, 2.0, 0.06, 39.2 - 0.66 * 0, top + 1.05, z + s * 3.33);
  B.span('paintRed', 38.3, 46.7, top + 2.6, top + 2.74, z - 3.6, z + 3.6); B.span('enamelGrey', 39.2, 41.8, top + 2.74, top + 3.7, z - 1.6, z + 1.6); for (const [a, c] of [[39.25, -1.55], [41.75, -1.55], [41.75, 1.55], [39.25, 1.55], [39.25, 0], [40.5, -1.55], [40.5, 1.55]]) B.box('enamelGrey', 0.12, 1.2, 0.12, a, top + 4.3, z + c); B.span('glassDark', 39.24, 39.28, top + 3.7, top + 4.8, z - 1.5, z + 1.5); for (const s of [-1.54, 1.54]) B.span('glassDark', 39.3, 41.7, top + 3.7, top + 4.8, z + s - 0.02, z + s + 0.02); B.span('paintRed', 38.9, 42.1, top + 4.9, top + 5.02, z - 1.9, z + 1.9);
  B.turn('hullDark', [[0.62, 2.7], [0.55, 3.2], [0.5, 8.2], [0.58, 8.25], [0.58, 8.5], [0.4, 8.5], [0.4, 7.8]], 44, top, z, { seg: 26 }); B.cyl('paintRed', 0.515, 0.525, 0.9, 26, 44, top + 7.2, z); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; B.rod('darkSteel', [44 + Math.sin(a) * 0.5, top + 7.9, z + Math.cos(a) * 0.5], [44 + Math.sin(a) * 2.6, top + 2.75, z + Math.cos(a) * 2.9], 0.016, 5); } B.turn('copperBox', [[0.09, 2.7], [0.09, 5.4], [0.3, 5.7], [0.34, 6.1], [0.26, 6.1]], 45.6, top, z - 2, { seg: 16 });
  // Bitts, windlass, her moorings to the quay.
  for (const x of [x0 + 5.6, x1 - 0.9]) for (const s of [-1, 1]) for (const d of [-0.2, 0.2]) B.cyl('castIron', 0.12, 0.12, 0.6, 12, x + d, top + 0.3, z + s * (W - 0.7)); wire(B, 'rope', [x0 + 5.6, top + 0.5, z - W + 0.7], [21.5, 0.5, -45.4], 0.7, 0.04, 6); wire(B, 'rope', [x1 - 0.9, top + 0.5, z - W + 0.7], [42.5, 0.5, -45.4], 0.7, 0.04, 6);
  B.cyl('rope', 0.34, 0.34, 1.2, 20, x0 + 6.6, top + 0.75, z + 2.8, Math.PI / 2, 0, 0); for (const s of [-0.7, 0.7]) B.cyl('castIron', 0.55, 0.55, 0.08, 24, x0 + 6.6, top + 0.75, z + 2.8 + s, Math.PI / 2, 0, 0);
  flush(w.ctx, B.buckets, g, 'dredger', { cell: 200 });
  standPieces(w, g, [['tyre', 24, WY + 0.7, z - W - 0.32, 0], ['tyre', 31, WY + 0.7, z - W - 0.32, 0], ['tyre', 38, WY + 0.7, z - W - 0.32, 0], ['bellows:lifebuoy', 42.6, top + 0.9, z - 3.42, Math.PI], ['bellows:drum', 36.9, top, z - 3.2, 0.4], ['bellows:drum', 37.5, top, z - 3.3, 1.6], ['buoy', 16, WY - 0.7, -16, 0.4], ['buoy', 56, WY - 0.7, -14, 1.9], ['marker', 66, WY - 1.1, -44, 0.5]], { name: 'dredger-things', phys: 'ambient' });
  g.traverse(o => { if (o.isMesh) o.userData.phys = 'ambient'; });
  g.userData.colliders = [];
  return g;
}
