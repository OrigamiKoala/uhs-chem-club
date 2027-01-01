/**
 * kettle/grand/ore.js — the ore side: the bridge that strides over the stock with its grab, the hopper house it feeds, the conveyors from there up to
 * the stockhouse and into the charge bank, the lime kilns by the road.
 */

import * as THREE from 'three';
import { Rig, TAU, polar, mix, mix3 } from './kit.js';

export const BRIDGE = { z: -28, legs: [55, 90], west: 43.6, east: 97, y: 19.4, depth: 3.4, half: 1.9 };

/** THE ORE BRIDGE: a portal leg and a hinged one, fifty metres of lattice girder, the drivers' way along it. */
export function buildOreBridge(w) {
  const A = new Rig(w, 'ore-bridge'), B = BRIDGE, g = (x, z) => w.getTerrainHeight(x, z), H = B.half;
  for (const s of [-1, 1]) {
    A.truss('steel', [B.west, B.y, B.z + s * H], [B.east, B.y, B.z + s * H], B.depth, 26, { chord: 0.3, post: 0.15, brace: 0.13 });
    A.box('steel', [B.east - B.west, 0.09, 0.09], [(B.east + B.west) / 2, B.y + 0.2, B.z + s * H], { solid: false });
  }
  const n = 26;
  for (let i = 0; i <= n; i++) { const x = mix(B.west, B.east, i / n); A.beam('steel', [x, B.y + B.depth, B.z - H], [x, B.y + B.depth, B.z + H], [0.14, 0.2], {}); if (i < n) { const x1 = mix(B.west, B.east, (i + 1) / n); A.beam('steel', [x, B.y + B.depth, B.z + (i % 2 ? H : -H)], [x1, B.y + B.depth, B.z + (i % 2 ? -H : H)], [0.09, 0.09], { solid: false, tier: 0 }); } if (i % 2 === 0) for (const s of [-1, 1]) A.beam('steel', [x, B.y + B.depth - 0.1, B.z + s * (H - 0.7)], [x, B.y + B.depth - 0.9, B.z + s * (H - 0.05)], 0.08, { solid: false, tier: 0 }); }
  // A walk down one side, on brackets.
  A.span('deckPlate', B.west, B.east, B.y - 0.05, B.y, B.z + H + 0.15, B.z + H + 1.0, {}); A.rail('paintYellow', [[B.west, B.y, B.z + H + 0.95], [B.east, B.y, B.z + H + 0.95]], { step: 2 }); for (let i = 0; i <= n; i++) A.beam('steel', [mix(B.west, B.east, i / n), B.y - 0.12, B.z + H], [mix(B.west, B.east, i / n), B.y - 0.12, B.z + H + 1.0], [0.07, 0.14], { solid: false, tier: 0 });
  // The legs: each a tapering A of two lattice posts on a sill with its four bogies on the rail.
  for (const [i, x] of B.legs.entries()) {
    const y0 = Math.max(g(x, B.z - 5), g(x, B.z + 5)) + 0.25, top = B.y - 0.15;
    for (const s of [-1, 1]) A.lattice('steel', [x, y0 + 1.1, B.z + s * 5.2], [x, top, B.z + s * H], i ? 0.7 : 1.5, i ? 0.55 : 1.2, { h0: 0.8, h1: 0.7, n: 16, chord: 0.16, brace: 0.08, ref: [1, 0, 0] });
    for (const t of [0.34, 0.68]) { const y = mix(y0 + 1.1, top, t), q = mix(5.2, H, t); A.lattice('steel', [x, y, B.z - q], [x, y, B.z + q], 0.6, 0.6, { chord: 0.1, brace: 0.06 }); }
    for (const [t0, t1] of [[0.02, 0.34], [0.34, 0.68], [0.68, 0.98]]) for (const s of [-1, 1]) { const p = t => [x, mix(y0 + 1.1, top, t), s * mix(5.2, H, t)]; const a = p(t0), b = p(t1); A.beam('steel', [a[0], a[1], B.z + a[2]], [b[0], b[1], B.z - b[2]], [0.12, 0.14], { solid: false, tier: 0 }); }
    A.joist('steel', [x, y0 + 0.85, B.z - 6.6], [x, y0 + 0.85, B.z + 6.6], 0.7, 0.5); for (const s of [-1, 1]) for (const d of [4.6, 5.9]) { A.box('oldIron', [0.7, 0.6, 1.1], [x, y0 + 0.35, B.z + s * d], { c: 0.04 }); for (const e of [-0.3, 0.3]) A.drum('steel', 0.32, 0.14, 20, [x, y0 + 0.22, B.z + s * d + e * 0.9], 'x', { tier: 0, solid: false }); }
    A.ladder('steel', x + 0.95, y0 + 1.2, B.y, B.z + 3.3, Math.PI / 2, { hoops: 2.2, off: 0.2 });
    for (const dz of [-9, 0, 9]) void dz;
  }
  // Its rails across the foot of the heap, on beds that follow the ground.
  for (const x of B.legs) { const z0 = B.z - 7.2, z1 = B.z + 7.2; for (let z = z0; z <= z1; z += 0.72) A.box('timber', [1.5, 0.16, 0.26], [x, g(x, z) + 0.06, z], { solid: false }); A.box('rusted', [0.09, 0.16, z1 - z0], [x, Math.max(g(x, z0), g(x, z1)) + 0.16, B.z], { solid: false }); }
  // Lamps under it, a hooter, the end stops.
  for (const x of [48, 62, 76, 88]) A.lamp(x, B.y - 0.6, B.z - H - 0.3, { s: 2, arm: [x, B.y, B.z - H] }); for (const x of [B.west + 0.3, B.east - 0.3]) for (const s of [-1, 1]) A.box('paintRed', [0.3, 0.6, 0.3], [x, B.y + 0.55, B.z + s * H * 0.86], {});
  return A.done();
}
/** The trolley with its cab, and the grab under it, going out over the stock and back to the hopper. */
export function buildGrab(w) {
  const B = BRIDGE, c = new Rig(w, 'ore-trolley', { whole: true });
  for (const s of [-1, 1]) { c.box('mvYellow', [4.2, 0.4, 0.26], [0, 0.55, s * 1.5], { c: 0.03 }); for (const x of [-1.6, 1.6]) c.drum('mvIron', 0.26, 0.16, 18, [x, 0.52 - 0.02, s * 1.75], 'z'); } for (const x of [-1.9, 0, 1.9]) c.box('mvYellow', [0.24, 0.34, 3.0], [x, 0.55, 0]); c.box('deckPlate', [4.0, 0.05, 2.8], [0, 0.76, 0]);
  for (const s of [-0.7, 0.7]) { c.drum('mvIron', 0.42, 1.1, 22, [-0.9, 1.3, s], 'z', { bevel: 0.03 }); for (let i = 0; i < 9; i++) c.drum('mvSteel', 0.445, 0.03, 20, [-0.9, 1.3, s - 0.45 + i * 0.11], 'z'); } c.box('mvIron', [1.0, 0.8, 0.9], [0.9, 1.2, 0.5], { c: 0.05 }); c.drum('mvGreen', 0.36, 0.95, 18, [0.9, 1.35, -0.55], 'z'); c.within([-0.9, 1.3, 1.36], () => c.gear('mvIron', 0.62, 40, 0.1), [0, 0, 0]); c.within([-0.12, 1.3, 1.36], () => c.gear('mvIron', 0.19, 12, 0.12, { holes: 0 }));
  // The cab hangs off one end, all window.
  c.box('mvYellow', [1.7, 0.1, 1.7], [2.4, -1.9, 0]); c.box('mvYellow', [1.8, 0.1, 1.8], [2.4, 0.3, 0]); c.box('mvYellow', [1.7, 0.8, 0.05], [2.4, -1.5, 0.85]); c.box('mvYellow', [1.7, 0.8, 0.05], [2.4, -1.5, -0.85]); c.box('mvYellow', [0.05, 0.8, 1.7], [3.25, -1.5, 0]); c.box('mvYellow', [0.05, 2.2, 1.7], [1.55, -0.8, 0]); for (const a of [1.55, 3.25]) for (const b of [-0.85, 0.85]) c.box('mvYellow', [0.08, 2.2, 0.08], [a, -0.8, b]); c.box('glassDark', [1.6, 1.3, 0.02], [2.4, -0.42, 0.85]); c.box('glassDark', [1.6, 1.3, 0.02], [2.4, -0.42, -0.85]); c.box('glassDark', [0.02, 1.3, 1.6], [3.25, -0.42, 0]);
  const trolley = c.mover();
  // The grab: two shells hinged on a head, four links, teeth. Drawn shut; the shells are movers of their own so it can open.
  const head = new Rig(w, 'grab-head', { whole: true }); head.box('mvIron', [1.0, 0.5, 0.7], [0, 0, 0], { c: 0.05 }); head.box('mvIron', [0.6, 0.4, 0.5], [0, -1.3, 0], { c: 0.05 }); for (const s of [-0.28, 0.28]) for (const e of [-0.12, 0.12]) head.rod('mvSteel', [s, 0, e], [s, -1.3, e], 0.02, 6); for (const s of [-1, 1]) head.drum('mvSteel', 0.22, 0.12, 16, [s * 0.22, 0.05, 0.4], 'z');
  const hg = head.mover(), jaws = [-1, 1].map(s => {
    const j = new Rig(w, `grab-jaw-${s}`, { whole: true }), pr = [[0, 0.0], [s * 1.05, 0.25], [s * 1.3, -0.2], [s * 1.12, -0.85], [s * 0.6, -1.22], [0.0, -1.32]]; if (s > 0) pr.reverse();
    for (const e of [-0.85, 0.85]) j.slab('mvRust', pr, 0.05, [0, 0, e]); const o = [[s * 1.05, 0.25], [s * 1.3, -0.2], [s * 1.12, -0.85], [s * 0.6, -1.22], [0, -1.32]]; for (let i = 1; i < o.length; i++) j.beam('mvRust', [...o[i - 1], 0], [...o[i], 0], [0.05, 1.7]); for (const e of [-0.7, -0.35, 0, 0.35, 0.7]) j.box('mvIron', [0.12, 0.3, 0.12], [s * 0.05, -1.42, e], { rot: [0, 0, s * 0.3] }); j.beam('mvIron', [s * 1.0, 0.2, 0.6], [s * 0.4, 1.35, 0.3], [0.09, 0.12]); j.beam('mvIron', [s * 1.0, 0.2, -0.6], [s * 0.4, 1.35, -0.3], [0.09, 0.12]);
    return j.mover();
  });
  const rope = new Rig(w, 'grab-ropes', { whole: true }); for (const s of [-0.3, 0.3]) for (const e of [-0.12, 0.12]) rope.rod('mvSteel', [s, 0, e], [s, -1, e], 0.02, 5); const rg = rope.mover();
  const ease = k => k * k * (3 - 2 * k), y0 = B.y + 0.25;
  const advance = t => {
    // Out, down, bite, up, back, let go over the hopper.
    const p = (t / 52) % 1, leg = (a, b) => ease(Math.min(1, Math.max(0, (p - a) / (b - a)))), x = 47.2 + 22 * (leg(0.02, 0.27) - leg(0.6, 0.88)), low = leg(0.27, 0.42) - leg(0.48, 0.6), open = leg(0.92, 0.95) - leg(0.42, 0.47) + (p < 0.42 ? 1 : 0);
    const floor = w.getTerrainHeight(69.2, B.z) + 2.0, high = B.y - 4.4, y = mix(high, floor, low), o = Math.min(1, Math.max(0, open));
    trolley.position.set(x, y0, B.z); hg.position.set(x - 0.9 + 0.9, y + 1.45, B.z); jaws.forEach((j, i) => { j.position.set(x, y, B.z); j.rotation.z = (i ? 1 : -1) * o * 0.62; }); rg.position.set(x, y0 + 0.8, B.z); rg.scale.y = y0 + 0.8 - y - 1.5;
  };
  advance(10); return { nodes: [trolley, hg, ...jaws, rg], advance };
}

/** An inclined conveyor in its sheeted gallery from `a` to `b` (its floor's ends), on trestles that stand at `legs` (fractions along it). */
export function conveyor(A, a, b, legs, { width = 2.3, high = 2.35, open = false } = {}) {
  const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), L = d.length(), yaw = Math.atan2(d.x, d.z), pitch = Math.asin(d.y / L), W = width / 2;
  A.within(new THREE.Matrix4().compose(new THREE.Vector3(...a), new THREE.Quaternion().setFromEuler(new THREE.Euler(-pitch, yaw, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)), () => {
    const n = Math.max(4, Math.round(L / 2.1));
    for (const s of [-1, 1]) A.truss('steel', [s * (W + 0.1), -1.15, 0], [s * (W + 0.1), -1.15, L], 1.1, n, { chord: 0.14, post: 0.08, brace: 0.07 });
    A.box('timber', [width + 0.3, 0.07, L], [0, 0, L / 2], {}); for (let i = 0; i <= n; i++) { const z = L * i / n; A.beam('steel', [-W - 0.1, -0.1, z], [W + 0.1, -0.1, z], [0.1, 0.14], { solid: false, tier: 0 }); if (i < n) A.beam('steel', [i % 2 ? W : -W, -1.15, z], [i % 2 ? -W : W, -1.15, L * (i + 1) / n], [0.06, 0.06], { solid: false, tier: 0 }); for (const s of [-1, 1]) A.beam('steel', [s * W, 0, z], [s * W, high, z], 0.09, { solid: false, tier: 0 }); for (const s of [-1, 1]) A.beam('steel', [s * W, high, z], [0, high + 0.6, z], 0.08, { solid: false, tier: 0 }); }
    // The sheeting: ribbed iron to waist height, a strip of glass, iron again to the eaves.
    for (const s of [-1, 1]) {
      const sheetUp = (y0, y1) => A.corrugated('sheet', [s * (W + 0.07), y0, s > 0 ? 0 : L], [s * (W + 0.07), y0, s > 0 ? L : 0], [0, y1 - y0, 0.0001], { pitch: 0.3, courses: 1 });
      if (!open) { sheetUp(-0.08, 1.05); sheetUp(1.8, high + 0.05); for (let i = 0; i < n; i++) if (i % 5 !== 3) A.box('window', [0.02, 0.74, L / n - 0.1], [s * (W + 0.03), 1.42, L * (i + 0.5) / n], { solid: false }); else A.corrugated('sheet', [s * (W + 0.05), 1.03, L * i / n], [s * (W + 0.05), 1.03, L * (i + 1) / n], [0, 0.8, 0.0001], { pitch: 0.3, courses: 1, solid: false }); for (const y of [1.05, 1.8]) A.box('darkSteel', [0.06, 0.06, L], [s * (W + 0.09), y, L / 2], { solid: false }); }
      A.corrugated('roofSheet', [s * (W + 0.35), high - 0.08, 0], [s * (W + 0.35), high - 0.08, L], [-s * (W + 0.35), 0.78, 0], { pitch: 0.28, courses: 1 });
    }
    A.box('roofSheet', [0.4, 0.05, L], [0, high + 0.72, L / 2], { solid: false });
    // The belt on its idlers, ore on it, the return under.
    for (const s of [-0.4, 0.4]) A.box('steel', [0.07, 0.14, L], [s - 0.35, 0.72, L / 2], { solid: false }); A.box('rubber', [0.7, 0.02, L], [-0.35, 0.84, L / 2], { solid: false }); A.skin('ore', 4, Math.round(L / 0.5), (u, v) => [-0.35 + (u - 0.5) * 0.52, 0.85 + Math.sin(u * Math.PI) * (0.11 + 0.05 * Math.sin(v * L * 4.1)), v * L], { flip: true, tier: 1, solid: false }); for (let z = 0.6; z < L; z += 1.2) { A.drum('oldIron', 0.05, 0.72, 7, [-0.35, 0.78, z], 'x', { solid: false, tier: 1 }); for (const s of [-0.4, 0.4]) A.beam('steel', [s - 0.35, 0.03, z], [s - 0.35, 0.68, z], 0.04, { solid: false, tier: 1 }); }
  });
  for (const t of legs) { const p = mix3(a, b, t), y = w0(A, p[0], p[2]), top = p[1] - 1.25 / Math.cos(pitch), sp = 0.9 + (top - y) * 0.11, cx = Math.cos(yaw), cz = -Math.sin(yaw); for (const s of [-1, 1]) { const f = [p[0] + cx * s * sp, y, p[2] + cz * s * sp], h = [p[0] + cx * s * (W + 0.05), top, p[2] + cz * s * (W + 0.05)]; A.span('wallConcrete', f[0] - 0.5, f[0] + 0.5, y - 0.1, y + 0.35, f[2] - 0.5, f[2] + 0.5, { c: 0.04 }); A.lattice('steel', [f[0], y + 0.35, f[2]], h, 0.42, 0.36, { n: Math.max(3, Math.round(top / 0.6)), chord: 0.08, brace: 0.045 }); }
    A.at(p[0], 0, p[2], yaw, () => { A.joist('steel', [-W - 0.4, top, 0], [W + 0.4, top, 0], 0.26, 0.18); const m = Math.max(1, Math.round((top - y) / 3)); for (let i = 0; i < m; i++) { const q = y2 => mix(sp, W + 0.05, (y2 - y) / (top - y)), y0 = mix(y + 0.5, top - 0.2, i / m), y1 = mix(y + 0.5, top - 0.2, (i + 1) / m); if (y0 < 2.3 && m > 1) { A.beam('steel', [-q(y1), y1, 0], [q(y1), y1, 0], [0.1, 0.12], { solid: false, tier: 0 }); continue; } A.beam('steel', [-q(y0), y0, 0], [q(y1), y1, 0], [0.06, 0.09], { solid: false, tier: 0 }); A.beam('steel', [q(y0), y0, 0], [-q(y1), y1, 0], [0.06, 0.09], { solid: false, tier: 0 }); } }); }
}
const w0 = (A, x, z) => A.w.getTerrainHeight(x, z);

/** THE HOPPER HOUSE under the bridge's west end, and the two conveyors that leave it. */
export function buildConveyors(w) {
  const A = new Rig(w, 'ore-conveyors'), x = 47.0, z = -28;
  // A frame of steel with sheeted sides from the first floor up, the receiving hopper open in its roof.
  const x0 = 44.6, x1 = 49.4, z0 = -31, z1 = -25, H = 8.6;
  for (const a of [x0, x1]) for (const b of [z0, z1]) A.column('steel', a, b, 0, H, { d: 0.36, f: 0.3 });
  for (const y of [3.4, H]) for (const s of [0, 1]) { A.joist('steel', [x0, y, s ? z1 : z0], [x1, y, s ? z1 : z0], 0.36, 0.2); A.joist('steel', [s ? x1 : x0, y, z0], [s ? x1 : x0, y, z1], 0.36, 0.2); }
  A.span('deckPlate', x0, x1, 3.56, 3.62, z0, z1, {});
  for (const [a, b, u] of [[[x0 - 0.2, z1], [x0 - 0.2, z0], 0], [[x1 + 0.2, z0], [x1 + 0.2, z1], 0]]) A.corrugated('sheet', [a[0], 3.5, a[1]], [b[0], 3.5, b[1]], [0, H - 3.4, 0.0001], { pitch: 0.3, courses: 2 });
  for (const s of [-1, 1]) { const zz = s > 0 ? z1 + 0.2 : z0 - 0.2; A.corrugated('sheet', [s > 0 ? x0 : x1, 6.6, zz], [s > 0 ? x1 : x0, 6.6, zz], [0, H - 6.5, 0.0001], { pitch: 0.3, courses: 1 }); }
  const h = [[-1.9, -1.9], [1.9, -1.9], [1.9, 1.9], [-1.9, 1.9]], l = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]; for (let k = 0; k < 4; k++) { for (const f of [true, false]) { A.skin('rusted', 1, 1, (u, v) => { const p = h[k], q = h[(k + 1) % 4], m = l[k], n = l[(k + 1) % 4]; return [x + mix(mix(p[0], q[0], u), mix(m[0], n[0], u), v), mix(H + 1.5, H - 1.8, v), z + mix(mix(p[1], q[1], u), mix(m[1], n[1], u), v)]; }, { flip: f, tier: 0 }); } A.beam('oldIron', [x + h[k][0], H + 1.5, z + h[k][1]], [x + h[(k + 1) % 4][0], H + 1.5, z + h[(k + 1) % 4][1]], 0.16, {}); A.beam('oldIron', [x + h[k][0], H + 1.5, z + h[k][1]], [x + l[k][0], H - 1.8, z + l[k][1]], 0.12, {}); A.beam('steel', [x + h[k][0], H + 1.4, z + h[k][1]], [x + Math.sign(h[k][0]) * 2.4, H, z + Math.sign(h[k][1]) * 3.0], 0.14, {}); }
  A.heap('ore', x, H + 0.35, z, 1.5, 1.5, 0.9, { seed: 5 }); A.span('deckPlate', x0, x1, H + 0.1, H + 0.15, z1 - 1.0, z1 + 0.2, {}); A.stair('steel', [x1 + 0.75, 0.05, z0 + 0.4], [x1 + 0.75, 3.6, z1 - 0.6], 0.8);
  // Up to the stockhouse, and in through the charge bank's wall.
  conveyor(A, [x - 0.6, 4.2, z0 + 0.8], [43.0, 13.1, -63.7], [0.24, 0.5, 0.76]);
  conveyor(A, [x0 + 0.6, 4.2, z1 - 1.2], [33.5, 8.7, -14.0], [0.42, 0.76]);
  // Where it meets the wall: a sheeted box the belt drops through.
  A.span('sheet', 32.04, 34.0, 7.3, 11.9, -16.2, -11.9, {}); for (const zz of [-16.2, -14.05, -11.9]) A.beam('steel', [34.02, 7.3, zz], [34.02, 11.9, zz], 0.14, { solid: false }); for (const y of [7.3, 9.6, 11.9]) A.beam('steel', [34.02, y, -16.2], [34.02, y, -11.9], 0.12, { solid: false }); for (const zz of [-15.9, -12.2]) A.beam('steel', [32.06, 5.9, zz], [33.9, 7.3, zz], 0.13, {}); A.corrugated('roofSheet', [34.3, 11.9, -11.6], [34.3, 11.9, -16.5], [-2.2, 0.7, 0]);
  A.lamp(46.4, 5.4, -24.4, { intensity: 18, distance: 16, s: 1.5, arm: [46.4, 6.0, z1 + 0.1] });
  return A.done();
}

/** THE LIME KILNS: two brick bottles where stone is burnt to the lime the furnace is charged with; a loading bank between them.
 * They stand between the scrap yard and the landing pad; the numbers below are in the kilns' own frame, `KILNS_AT` from the yard's. */
const KILNS_AT = [28.6, 0, 27];
export function buildKilns(w) {
  const A = new Rig(w, 'lime-kilns');
  A.within(KILNS_AT, () => {
  for (const [i, z] of [19.6, 31.2].entries()) {
    const x = 41.4, R = 4.0, H = 14.5 - i * 1.4;
    A.lathe('wallConcrete', [[R + 0.35, -0.05], [R + 0.35, 0.5], [R + 0.05, 0.62]], 40, [x, 0, z]);
    const prof = []; for (const t of [0, 0.18, 0.36, 0.45, 0.54, 0.63, 0.72, 0.81, 0.9, 0.95, 1]) { prof.push([t < 0.36 ? R + 0.05 - t * 0.4 : mix(R - 0.1, 1.15, Math.pow(Math.sin((t - 0.36) / 0.64 * Math.PI / 2), 1.25)), 0.6 + t * (H - 0.6)]); } prof.push([1.4, H + 0.05], [1.45, H + 0.35], [1.25, H + 0.5], [0.95, H + 0.5], [0.9, H - 0.8]);
    A.lathe('brick', prof, 40, [x, 0, z]);
    for (const y of [1.4, 2.8, 4.2]) A.hoop('darkSteel', x, y, z, R - 0.0 - (y - 1.4) * 0.03 + 0.04, 0.12, 0.03, 40); for (const t of [0.5, 0.62, 0.74, 0.86]) { const y = 0.6 + t * (H - 0.6), r = mix(R - 0.1, 1.15, Math.pow(Math.sin((t - 0.36) / 0.64 * Math.PI / 2), 1.25)); A.hoop('darkSteel', x, y, z, r + 0.03, 0.1, 0.04, 34); }
    // Draw arches round its foot, ringed in firebrick, the burnt lime raked out of them; iron doors in two.
    for (let k = 0; k < 6; k++) A.at(x, 0, z, k / 6 * TAU + 0.26 - Math.PI / 2, () => { const f = R + 0.02; for (let q = 0; q < 9; q++) { const a = Math.PI * (q + 0.5) / 9; A.box('firebrickWall', [0.34, 0.34, 0.5], [Math.cos(a) * 0.86, 1.35 + Math.sin(a) * 0.86, f - 0.02], { rot: [0, 0, a - Math.PI / 2], c: 0.015, solid: false }); } for (const s of [-1, 1]) A.box('firebrickWall', [0.34, 1.3, 0.5], [s * 0.86, 0.72, f - 0.02], { c: 0.015, solid: false }); const o = [[-0.7, 0.1], [0.7, 0.1]]; for (let q = 0; q <= 8; q++) o.push([Math.cos(q / 8 * Math.PI) * 0.7, 1.35 + Math.sin(q / 8 * Math.PI) * 0.7]); if (k % 3 === 1) { A.slab('oldIron', o, 0.08, [0, 0, f + 0.1]); for (const y of [0.6, 1.4]) A.box('darkSteel', [1.3, 0.07, 0.04], [0, y, f + 0.16], { solid: false, tier: 0 }); } else { A.slab('glassDark', o, 0.04, [0, 0, f + 0.08]); if (k % 2 === 0) A.heap('lime', 0, 0.02, f + 0.55, 0.85, 0.75, 0.5, { n: 18, m: 5, seed: k }); } });
    A.at(x, 0, z, Math.PI / 2, () => { const r = y => { const t = (y - 0.6) / (H - 0.6); return (t < 0.36 ? R + 0.05 - t * 0.4 : mix(R - 0.1, 1.15, Math.pow(Math.sin((t - 0.36) / 0.64 * Math.PI / 2), 1.25))) + 0.16; }; for (const s of [-0.22, 0.22]) A.tube('steel', Array.from({ length: 16 }, (_, k) => { const y = mix(0.7, H - 1.6, k / 15); return [s, y, r(y)]; }), 0.024, 5, 40, { tier: 0 }); for (let y = 1; y < H - 1.7; y += 0.3) A.bar('steel', [-0.22, y, r(y)], [0.22, y, r(y)], 0.012, 5, { tier: 1 }); });
    A.gallery(x, H - 1.6, z, 1.25, 2.3, { n: 24, brackets: 8 });
  }
  // The bank between: a stone ramp of baskets and trucks, limestone waiting, a crusher under a lean-to.
  A.heap('lime', 45.0, 0, 25.4, 2.2, 1.9, 1.7, { seed: 9 }); A.lumps('lime', 43.6, 0.05, 25.2, 2.0, 40, 0.2);
  for (const [px, pz] of [[38.2, 24.2], [42.2, 24.2], [38.2, 26.8], [42.2, 26.8]]) A.beam('timber', [px, 0, pz], [px, pz < 25 ? 3.2 : 2.7, pz], 0.2, { c: 0.02 }); A.corrugated('roofSheet', [42.7, 2.75, 27.3], [37.7, 2.75, 27.3], [0, 0.62, -3.6]); for (const pz of [24.2, 26.8]) A.beam('timber', [37.9, pz < 25 ? 3.2 : 2.7, pz], [42.5, pz < 25 ? 3.2 : 2.7, pz], [0.14, 0.2], {});
  A.box('oldIron', [1.4, 0.9, 1.2], [39.6, 0.75, 25.5], { c: 0.05 }); A.slab('rusted', [[-0.4, 1.2], [0.4, 1.2], [0.9, 2.0], [-0.9, 2.0]], 1.0, [39.6, 0, 25.5]); for (const s of [-1, 1]) A.within([39.6, 0.95, 25.5 + s * 0.82], () => A.wheel('oldIron', 0.62, { rim: 0.12, thick: 0.18, spokes: 6, n: 28 })); A.span('timber', 38.7, 40.5, 0, 0.3, 24.8, 26.2, { c: 0.02 });
  });
  return A.done();
}
