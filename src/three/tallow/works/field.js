/** works/field.js — what stands out on the pan: the harvester that scraped it, the wind pumps that filled its ponds, the substation, and the poles that carried the power across. */
import * as THREE from 'three';
import { Works, V, UP, X, TAU, polar, patch } from './kit.js';
import { fbm2 } from '../../erebus/noise.js';

/** THE PAN HARVESTER, driving toward +x: a scraper drum in front, a belt up its spine, a stacking boom behind, on four tyres as tall as a man. */
export function buildHarvester(ctx) {
  const rig = new Works(ctx, 'pan-harvester', 55), { g, M, K, P } = rig, R = 0.95;
  for (const [x, z] of [[3.0, 1.75], [3.0, -1.75], [-3.2, 1.75], [-3.2, -1.75]]) { const f = new THREE.Group(); f.position.set(x, R - 0.06, z); f.rotation.y = Math.PI / 2 + (x > 0 ? 0.22 : 0); g.add(f); rig.tyre(f, [0, 0, 0], R, 0.72, { rim: P.white }); }
  for (const x of [3.0, -3.2]) { rig.block(g, 0.5, 0.5, 2.9, M.dark, [x, R, 0], null, 0.06); rig.cyl(g, 0.34, 0.34, 0.6, 20, M.dark, [x, R, 0], Q0); }
  // Main frame: two deep box beams, stepped, with cross members.
  for (const e of [-1, 1]) { rig.plate(g, [[-5.4, 1.5], [-4.6, 1.2], [4.4, 1.2], [5.0, 1.45], [5.0, 1.95], [-5.4, 1.95]], 0.26, P.yellow, [0, 0, e * 0.95], null, 0.02); rig.box(g, 10.4, 0.03, 0.36, P.yellow, [-0.2, 1.965, e * 0.95]); }
  for (const x of [-5, -1.6, 1.4, 4.6]) rig.block(g, 0.24, 0.5, 1.7, P.yellow, [x, 1.65, 0], null, 0.02);
  // Engine house at the tail, louvred, with its radiator, stacks and tank.
  rig.block(g, 3.4, 1.5, 2.3, P.yellow, [-3.3, 2.78, 0], null, 0.12); rig.block(g, 3.2, 0.1, 2.1, P.yellow, [-3.3, 3.57, 0], null, 0.03);
  for (const e of [-1, 1]) for (let k = 0; k < 3; k++) { rig.box(g, 0.95, 1.1, 0.03, P.yellow, [-4.35 + k * 1.05, 2.75, e * 1.16]); for (let i = 0; i < 7; i++) rig.box(g, 0.75, 0.014, 0.07, M.dark, [-4.35 + k * 1.05, 2.4 + i * 0.11, e * 1.18], [e * 0.6, 0, 0]); rig.cyl(g, 0.02, 0.02, 0.12, 6, P.bright, [-3.95 + k * 1.05, 2.8, e * 1.2]); }
  rig.box(g, 0.05, 1.2, 1.8, K.hole, [-5.01, 2.75, 0]); for (let i = 0; i < 15; i++) rig.box(g, 0.06, 0.02, 1.8, M.dark, [-5.04, 2.2 + i * 0.08, 0]);
  for (const z of [-0.5, 0.5]) { rig.cyl(g, 0.09, 0.09, 1.2, 14, M.dark, [-2.6, 4.2, z]); rig.cyl(g, 0.15, 0.15, 0.7, 14, M.plate, [-2.6, 4.05, z]); rig.cyl(g, 0.09, 0.09, 0.26, 14, M.dark, [-2.66, 4.86, z], [0, 0, 0.6], { open: true, inner: true }); } rig.cyl(g, 0.3, 0.3, 0.5, 20, P.white, [-3.8, 3.88, 0.4]); rig.cyl(g, 0.4, 0.4, 1.7, 26, P.white, [-0.6, 2.4, 1.25], Q0); for (const x of [-1.2, 0]) rig.hoop(g, 0.41, 0, 0.02, M.dark, 30, 4).position.set(x, 2.4, 1.25), g.children.at(-1).rotation.set(Math.PI / 2, Math.PI / 2, 0);
  // The cab, high at the front left, with its steps.
  { const c = new THREE.Group(); c.position.set(3.6, 2.0, 1.15); g.add(c); const w = 0.85, d = 0.8, h = 2.0; rig.block(c, 2 * w, 0.6, 2 * d, P.yellow, [0, 0.35, 0], null, 0.06);
    for (const x of [-w + 0.05, w - 0.05]) for (const z of [-d + 0.05, d - 0.05]) rig.bar(c, [x, 0.6, z], [x + (x > 0 ? -0.1 : 0), h, z], 0.09, 0.09, P.yellow, X); rig.block(c, 2 * w + 0.4, 0.14, 2 * d + 0.3, P.yellow, [0.05, h + 0.05, 0], null, 0.05); rig.box(c, 0.015, 1.35, 2 * d - 0.15, P.glass, [w - 0.09, 1.3, 0], [0, 0, 0.07]); for (const e of [-1, 1]) rig.box(c, 2 * w - 0.2, 1.35, 0.015, P.glass, [-0.03, 1.3, e * (d - 0.05)]); rig.box(c, 0.015, 1.35, 2 * d - 0.15, P.glass, [-w + 0.05, 1.3, 0]);
    for (const e of [-0.45, 0.45]) { rig.block(c, 0.14, 0.18, 0.26, M.dark, [w + 0.05, h - 0.05 + 0.24, e], null, 0.03); rig.cyl(c, 0.07, 0.07, 0.02, 16, P.glass, [w + 0.125, h + 0.19, e], Q0); } rig.strut(c, [w - 0.2, h - 0.1, d + 0.05], [w + 0.35, h - 0.35, d + 0.45], 0.015, M.dark, 6); rig.block(c, 0.05, 0.36, 0.22, M.dark, [w + 0.36, h - 0.55, d + 0.45], null, 0.01); rig.block(c, 0.5, 0.12, 0.5, K.rubber, [-0.2, 0.75, 0]); rig.block(c, 0.14, 0.7, 0.5, K.rubber, [-0.45, 1.1, 0], [0, 0, 0.12], 0.04);
    for (let k = 0; k < 6; k++) rig.box(g, 0.24, 0.03, 0.5, K.grate, [2.35 - 0.0, 0.5 + k * 0.3, 2.35 - k * 0.12]); for (const e of [-1, 1]) rig.bar(g, [2.35 + e * 0.13, 0.4, 2.4], [2.35 + e * 0.13, 2.05, 1.72], 0.03, 0.1, P.yellow, X); }
  rig.box(g, 4.2, 0.04, 1.0, K.grate, [0.4, 2.0, -1.45]); rig.rail(g, [[-1.6, -1.92], [2.5, -1.92]], 2.0, { toe: false, span: 1.3 });
  // The gathering head: side plates, a cutting edge, a drum with a spiral of teeth, held on arms and rams.
  { const h = new THREE.Group(); h.position.set(7.2, 0.62, 0); g.add(h); const W = 2.9;
    for (const e of [-1, 1]) { rig.plate(h, [[-1.1, -0.55], [0.9, -0.55], [1.1, -0.1], [0.6, 0.7], [-0.6, 0.95], [-1.1, 0.8]], 0.07, P.yellow, [0, 0, e * W], null, 0.012); rig.bar(g, [5.0, 1.55, e * 1.15], [6.3, 0.9, e * 2.0], 0.28, 0.22, P.yellow, UP); rig.ram(g, [4.6, 1.9, e * 1.35], [6.4, 1.25, e * 1.9], 0.09, 0.4); }
    rig.mesh(h, rig.own(patch((u, v) => { const a = -0.5 + v * 2.0; return [-0.15 - Math.sin(a) * 0.85, 0.05 - Math.cos(a) * 0.62, (u - 0.5) * 2 * W]; }, 1, 12, 5.8, 1.7)), P.yellow).material = P.sheet; h.children.at(-1).material = M.plate;
    rig.cyl(h, 0.3, 0.3, 2 * W - 0.1, 28, M.dark, [0.3, 0.05, 0], [Math.PI / 2, 0, 0]); for (const e of [-1, 1]) for (let k = 0; k < 46; k++) { const z = e * (0.12 + k / 46 * (W - 0.2)), a = k * 0.42; rig.box(h, 0.24, 0.2, 0.05, M.plate, [0.3 + Math.cos(a) * 0.38, 0.05 + Math.sin(a) * 0.38, z], [0, e * 0.35, a]); } rig.box(h, 0.4, 0.04, 2 * W, P.bright, [0.72, -0.53, 0], [0, 0, 0.1]); for (let k = 0; k < 15; k++) rig.box(h, 0.22, 0.05, 0.1, P.bright, [0.98, -0.54, -2.66 + k * 0.38], [0, 0, 0.1]);
    rig.motor(h, [0.3, 0.05, W + 0.12], { ry: -Math.PI / 2, L: 0.45, r: 0.16 }); rig.block(h, 0.5, 0.2, 2 * W, P.yellow, [-0.75, 0.95, 0], null, 0.03); }
  // The belt up the spine and out over the tail on its boom, held from a gantry.
  rig.gallery(g, [6.2, 0.75, 0], [0.2, 3.0, 0], { w: 1.15, h: 0.75, panel: 1.0, walk: false }); rig.gallery(g, [0.6, 3.45, 0], [-9.6, 6.0, 0], { w: 1.15, h: 0.75, panel: 1.1, walk: false }); rig.hopper(g, [0.35, 3.75, 0], [1.3, 1.3], [0.8, 0.8], 0.5, P.yellow, 0);
  for (const e of [-1, 1]) { rig.bar(g, [-1.5, 1.95, e * 1.0], [-1.7, 6.7, e * 0.65], 0.2, 0.18, P.yellow, X); rig.strut(g, [-1.7, 6.7, e * 0.6], [-9.0, 6.7, e * 0.6], 0.028, M.pipe, 6); rig.strut(g, [-1.7, 6.7, e * 0.6], [4.0, 1.95, e * 0.95], 0.028, M.pipe, 6); rig.ram(g, [-3.4, 3.6, e * 0.75], [-4.4, 4.7, e * 0.62], 0.08, 0.45); } rig.bar(g, [-1.7, 6.7, -0.8], [-1.7, 6.7, 0.8], 0.22, 0.2, P.yellow, UP);
  rig.cyl(g, 0.2, 0.2, 0.9, 18, K.rubber, [-9.7, 6.6, 0], [Math.PI / 2, 0, 0]); rig.sign(g, 'PH-2', [-3.3, 3.3, 1.185], { w: 0.8, h: 0.28, bg: '#c89a4a', fg: '#241f18' });
  return rig;
}
const Q0 = [0, 0, Math.PI / 2];
/** Windrows: long low ridges the harvester left, `n` side by side, along x. */
export function buildWindrows(ctx, L, n, gap = 2.6) {
  const rig = new Works(ctx, 'windrows', 56), { g, P } = rig;
  for (let i = 0; i < n; i++) rig.mesh(g, rig.own(patch((u, v) => { const x = (u - 0.5) * L, q = (v - 0.5) * 2, e = Math.min(1, (0.5 - Math.abs(u - 0.5)) * 12), w = 0.85 + 0.2 * fbm2(x * 0.4, i * 9, 2); return [x, Math.max(0, 1 - Math.abs(q) ** 1.5) * 0.46 * e * (0.65 + 0.6 * fbm2(x * 1.3 + i * 31, q * 1.4, 3)) - 0.03, (i - (n - 1) / 2) * gap + q * w + Math.sin(x * 0.16 + i) * 0.16]; }, 120, 9, L, 2, true)), P.salt);
  rig.lumps(g, 40, () => [(rig.rand() - 0.5) * L, (rig.rand() - 0.5) * n * gap], 0.04, 0.16); return rig;
}

/** A WIND PUMP: a four-legged braced tower, a many-bladed wheel that still turns, its tail, the rod down the middle to the pump head and the trough it fills. */
export function buildWindPump(ctx, H, R, still, i) {
  const rig = new Works(ctx, `wind-pump-${i}`, 60 + i), { g, M, K, P } = rig, w = H * 0.14, tw = 0.2, at = (u, k) => { const s = w + (tw - w) * u; return V((k === 0 || k === 3 ? -1 : 1) * s, H * u, (k < 2 ? -1 : 1) * s); };
  for (let k = 0; k < 4; k++) { const a = at(0, k); rig.block(g, 0.5, 0.4, 0.5, P.concrete, [a.x, 0.04, a.z], null, 0.03); rig.angle(g, a, at(1, k), 0.09, M.pipe, X); }
  const n = 6; for (let j = 0; j < n; j++) for (let k = 0; k < 4; k++) { const u0 = 1 - (1 - j / n) ** 1.15, u1 = 1 - (1 - (j + 1) / n) ** 1.15, b = (k + 1) % 4; if (j) rig.angle(g, at(u0, k), at(u0, b), 0.05, M.pipe, UP); if (j || k === 1) { rig.strut(g, at(u0, k), at(u1, b), 0.012, M.dark, 4); rig.strut(g, at(u0, b), at(u1, k), 0.012, M.dark, 4); } }
  for (const e of [-0.16, 0.16]) rig.strut(g, at(0.02, 1).add(V(0.05, 0, e + 0.2)), at(0.93, 1).add(V(0.05, 0, e + 0.2)), 0.014, K.rail, 5); for (let k = 1; k < H * 0.9 / 0.32; k++) { const u = k * 0.32 / H, p = at(u, 1); rig.strut(g, [p.x + 0.05, p.y, p.z + 0.04], [p.x + 0.05, p.y, p.z + 0.36], 0.01, K.rail, 5); }
  rig.cyl(g, 0.75, 0.75, 0.04, 20, P.timber, [0, H * 0.9, 0], null, {});
  const h = new THREE.Group(); h.position.set(0, H + 0.25, 0); h.rotation.y = -0.62 + (still ? 0.9 : 0); g.add(h);
  rig.block(h, 0.36, 0.5, 0.7, M.dark, [0, 0, 0.1], null, 0.07); rig.cyl(h, 0.12, 0.14, 0.5, 14, M.dark, [0, -0.35, 0]); rig.strut(h, [0, 0.05, 0.2], [0, 0.05, 0.75], 0.05, P.bright, 10);
  // The tail: a boom of two rods, a braced vane with a bent corner.
  for (const e of [-0.12, 0.12]) rig.strut(h, [e, 0, -0.2], [0, 0.05, -R * 1.05], 0.02, M.pipe, 6); rig.mesh(h, rig.own(patch((u, v) => { const l = u * R * 0.75; return [Math.max(0, u - 0.7) * v * 0.8, (v - 0.5) * (0.75 + u * 0.75) + 0.05, -R * 0.95 - l]; }, 8, 6, 2, 1.4)), P.sheet); for (const s of [-1, 1]) rig.strut(h, [0.015, 0.05 + s * 0.34, -R * 0.96], [0.015, 0.05 + s * 0.62, -R * 1.62], 0.014, M.dark, 5);
  const wheel = still ? (() => { const s = new THREE.Group(), p = new THREE.Group(); p.position.set(0, 0.05, 0.72); p.rotation.z = 0.4; h.add(p); p.add(s); return s; })() : rig.mover(h, [0, 0.05, 0.72], 'z', 1.15 - i * 0.13);
  rig.cyl(wheel, 0.13, 0.13, 0.22, 16, M.dark, [0, 0, 0], [Math.PI / 2, 0, 0]);
  const B = 18; for (const r of [R * 0.46, R * 0.93]) { rig.mesh(wheel, rig.own(new THREE.TorusGeometry(r, 0.014, 5, 48)), M.pipe, [0, 0, -0.04]); }
  for (let k = 0; k < B; k++) { const a = k / B * TAU; if (k % 3 === 0) rig.strut(wheel, [0, 0, 0.05], [Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95, -0.05], 0.013, M.dark, 5); if (still && [2, 3, 4, 9, 13].includes(k)) continue; const s = new THREE.Group(); s.rotation.z = a; wheel.add(s); rig.mesh(s, rig.geo(`vane${R}`, () => patch((u, v) => { const r = R * (0.36 + 0.64 * u), c = (0.13 + 0.17 * u) * R * 0.52, q = (v - 0.5) * 2; return [r, q * c * 0.8, q * c * 0.45 + (1 - q * q) * 0.05]; }, 3, 5, R * 0.64, 0.4)), P.sheet); }
  // Pump rod, head, delivery pipe, and the trough.
  rig.strut(g, [0, 1.4, 0], [0, H, 0], 0.018, P.timber, 5); rig.block(g, 0.9, 0.35, 0.9, P.concrete, [0, 0.06, 0], null, 0.03); rig.cyl(g, 0.11, 0.13, 0.9, 16, P.green, [0, 0.65, 0]); rig.cyl(g, 0.05, 0.05, 0.4, 12, P.bright, [0, 1.25, 0]); rig.flange(rig.frame(g, [0, 1.1, 0], UP, X), 0.1, 0); rig.pipe(g, [[0.1, 0.8, 0], [w + 1.2, 0.8, 0], [w + 1.2, 0.5, 0]], 0.05, M.pipe, { bend: 0.15, radial: 10 });
  { const t = new THREE.Group(); t.position.set(w + 1.9, 0, 0); g.add(t); for (const e of [-1, 1]) { rig.block(t, 0.1, 0.55, 1.6, P.concrete, [e * 0.5, 0.2, 0], null, 0.015); rig.block(t, 1.1, 0.55, 0.1, P.concrete, [0, 0.2, e * 0.8], null, 0.015); } rig.box(t, 0.95, 0.02, 1.55, P.salt, [0, 0.36, 0]); }
  return rig;
}

/** An insulator string or post from a to b: porcelain sheds on a rod. */
function insulator(rig, parent, a, b, r = 0.07, n = 6) { const f = rig.frame(parent, a, b.clone().sub(a), X), L = a.distanceTo(b); rig.cyl(f, r * 0.35, r * 0.35, L, 8, rig.P.porcelain, [0, L / 2, 0]); for (let k = 0; k < n; k++) rig.lathe(f, [[r * 0.3, 0.03], [r, 0], [r * 0.92, -0.012], [r * 0.3, -0.004]].map(q => new THREE.Vector2(...q)), 12, rig.P.porcelain, [0, L * (k + 0.6) / n, 0], null, `shed${r}`); }
/** A cable hung from a to b, sagging `s`. */
function wire(rig, a, b, s, r = 0.016) { const p = [], n = 9; for (let i = 0; i <= n; i++) { const u = i / n; p.push(a.clone().lerp(b, u).add(V(0, -4 * s * u * (1 - u), 0))); } for (let i = 1; i <= n; i++) rig.strut(rig.g, p[i - 1], p[i], r, rig.K.wire, 4); }

/** THE SUBSTATION: two finned transformers under a gantry, breakers, busbars, a kiosk, and a fence with its gate off. Origin at its middle, 14 by 12. */
export function buildSubstation(ctx) {
  const rig = new Works(ctx, 'substation', 66), { g, M, K, P } = rig, hx = 7.4, hz = 6.3;
  rig.block(g, 13.4, 0.3, 11.2, P.concrete, [0, -0.08, 0], null, 0.03);
  for (const [x, i] of [[-3.0, 0], [2.6, 1]]) {
    const t = new THREE.Group(); t.position.set(x, 0.07, 1.6); g.add(t); rig.block(t, 3.0, 0.4, 2.2, P.concrete, [0, 0.15, 0], null, 0.03); rig.block(t, 2.3, 1.9, 1.3, P.blue, [0, 1.35, 0], null, 0.06); rig.block(t, 2.5, 0.09, 1.5, P.blue, [0, 2.32, 0], null, 0.02); for (let k = 0; k < 16; k++) for (const e of [-1, 1]) rig.cyl(t, 0.02, 0.02, 0.14, 6, M.dark, [-1.17 + k * 0.156, 2.32, e * 0.69]);
    for (const e of [-1, 1]) { for (let k = 0; k < 13; k++) rig.block(t, 0.03, 1.45, 0.42, P.blue, [-0.96 + k * 0.16, 1.32, e * 0.98], null, 0.008); for (const y of [0.72, 1.95]) rig.strut(t, [-1.02, y, e * 0.95], [1.02, y, e * 0.95], 0.05, P.blue, 10); }
    rig.cyl(t, 0.28, 0.28, 1.6, 22, P.blue, [0.3, 3.05, -0.55], Q0); rig.strut(t, [-0.3, 2.35, -0.55], [-0.3, 2.85, -0.55], 0.05, P.blue, 8); rig.strut(t, [0.85, 2.35, -0.55], [0.85, 2.85, -0.55], 0.05, P.blue, 8); rig.cyl(t, 0.11, 0.11, 0.02, 16, P.glass, [1.11, 3.05, -0.55], Q0); rig.pipe(t, [[1.0, 2.9, -0.5], [1.3, 2.7, -0.5], [1.3, 1.6, -0.5]], 0.03, M.pipe, { bend: 0.1, radial: 8 }); rig.cyl(t, 0.09, 0.09, 0.3, 14, P.glass, [1.3, 1.45, -0.5]);
    for (const e of [-0.7, 0, 0.7]) { insulator(rig, t, V(e, 2.36, 0.3), V(e, 3.25, 0.42), 0.1, 8); rig.cyl(t, 0.02, 0.02, 0.16, 8, P.copper, [e, 3.32, 0.43]); wire(rig, V(x + e, 3.45, 2.03), V(x + e, 5.75, 0.1), 0.12); } for (const e of [-0.8, -0.4, 0.0]) insulator(rig, t, V(e - 0.1, 2.36, -0.1), V(e - 0.1, 2.75, -0.1), 0.06, 4);
    rig.block(t, 0.5, 0.8, 0.22, P.white, [0.8, 1.2, 1.35], null, 0.02); rig.sign(t, `T${i + 1}`, [-0.6, 1.9, 1.215], { w: 0.36, h: 0.24 });
  }
  // The gantry: two lattice posts and a lattice beam, strings hung from it, busbars on posts behind.
  for (const x of [-6, 6]) { rig.block(g, 0.9, 0.5, 0.9, P.concrete, [x, 0.1, -0.2], null, 0.03); rig.lattice(g, [x, 0.3, -0.2], [x, 7.2, -0.2], { w: 0.5, h: 0.5, w1: 0.36, h1: 0.36, bays: 9, chord: 0.03, lace: 0.014, up: X }); } rig.lattice(g, [-6.3, 6.6, -0.2], [6.3, 6.6, -0.2], { w: 0.4, h: 0.45, bays: 14, chord: 0.028, lace: 0.013 });
  for (const x of [-3.7, -3, -2.3, 1.9, 2.6, 3.3]) insulator(rig, g, V(x, 6.35, 0.05), V(x, 5.75, 0.1), 0.08, 5);
  for (const z of [-2.4, -3.4, -4.4]) { for (const x of [-4.5, 0, 4.5]) { rig.ibeam(g, [x, 0.06, z], [x, 2.7, z], 0.12, 0.12, M.plate, X); insulator(rig, g, V(x, 2.7, z), V(x, 3.35, z), 0.09, 6); } rig.strut(g, [-5.2, 3.38, z], [5.2, 3.38, z], 0.035, P.bright, 8); }
  for (const x of [-2.3, 2.3]) for (const z of [-2.4, -3.4, -4.4]) { rig.ibeam(g, [x, 0.06, z], [x, 1.5, z], 0.14, 0.14, M.plate, X); rig.block(g, 0.4, 0.4, 0.4, M.plate, [x, 1.7, z]); insulator(rig, g, V(x, 1.9, z), V(x - 0.3, 2.7, z), 0.09, 6); insulator(rig, g, V(x, 1.9, z), V(x + 0.3, 2.7, z), 0.09, 6); }
  // The kiosk.
  { const c = new THREE.Group(); c.position.set(5.6, 0.07, 3.9); g.add(c); rig.block(c, 1.9, 2.3, 2.6, P.green, [0, 1.2, 0], null, 0.03); rig.block(c, 2.2, 0.12, 2.9, P.roof, [0, 2.42, 0], [0, 0, 0.04], 0.03); for (const z of [-0.6, 0.6]) { rig.box(c, 0.03, 1.9, 1.05, P.green, [-0.96, 1.15, z]); rig.cyl(c, 0.018, 0.018, 0.14, 6, P.bright, [-1.0, 1.15, z * 0.3]); for (let i = 0; i < 5; i++) rig.box(c, 0.05, 0.014, 0.6, M.dark, [-0.98, 1.75 + i * 0.07, z], [0, 0, 0.6]); } rig.sign(c, 'DANGER 11 kV', [-0.985, 1.35, 0.6], { w: 0.5, h: 0.24, ry: -Math.PI / 2, bg: '#c99c2e', fg: '#1a1814' }); }
  // The fence: posts, rails, mesh of stretched wire, three strands of barb; the gate leans.
  const side = (a, b, skip) => { const A = V(...a), B = V(...b), L = A.distanceTo(B), n = Math.round(L / 2.3), t = B.clone().sub(A).normalize(); for (let i = 0; i <= n; i++) { const p = A.clone().lerp(B, i / n); rig.cyl(g, 0.035, 0.035, 2.5, 8, M.pipe, [p.x, 1.05, p.z]); const o = V(-t.z, 0, t.x); rig.strut(g, [p.x, 2.28, p.z], [p.x + o.x * 0.3, 2.62, p.z + o.z * 0.3], 0.02, M.pipe, 5); if (i < n && i !== skip) { const q = A.clone().lerp(B, (i + 1) / n); for (const y of [0.12, 2.2]) rig.strut(g, [p.x, y, p.z], [q.x, y, q.z], 0.02, M.pipe, 5); const w = p.distanceTo(q), m = 11; for (let k = -m; k <= m; k++) for (const d of [-1, 1]) { const s0 = k / m * w * 1.0, u0 = Math.max(0, d > 0 ? s0 : -s0 + 0), H = 2.05; let xa = s0, ya = 0, xb = s0 + H, yb = H; if (xa < 0) { ya = -xa; xa = 0; } if (xb > w) { yb = H - (xb - w); xb = w; } if (xb - xa < 0.05) continue; const pa = d > 0 ? xa : w - xa, pb = d > 0 ? xb : w - xb; rig.strut(g, [p.x + t.x * pa, 0.13 + ya, p.z + t.z * pa], [p.x + t.x * pb, 0.13 + yb, p.z + t.z * pb], 0.0045, K.wire, 3); } for (let k = 0; k < 3; k++) rig.strut(g, [p.x + o.x * (0.08 + k * 0.1), 2.36 + k * 0.11, p.z + o.z * (0.08 + k * 0.1)], [q.x + o.x * (0.08 + k * 0.1), 2.33 + k * 0.11, q.z + o.z * (0.08 + k * 0.1)], 0.006, K.wire, 3); } } };
  side([-hx, 0, -hz], [hx, 0, -hz], 4); side([hx, 0, -hz], [hx, 0, hz], -1); side([hx, 0, hz], [-2.0, 0, hz], -1); side([-4.6, 0, hz], [-hx, 0, hz], -1); side([-hx, 0, hz], [-hx, 0, -hz], 2);
  { const q = new THREE.Group(); q.position.set(-4.5, 0.05, hz + 0.1); q.rotation.set(-0.1, -0.75, 0); g.add(q); for (const y of [0.1, 1.1, 2.1]) rig.strut(q, [0, y, 0], [2.4, y, 0], 0.022, M.pipe, 6); for (const x of [0, 2.4]) rig.strut(q, [x, 0.1, 0], [x, 2.1, 0], 0.022, M.pipe, 6); rig.strut(q, [0, 0.1, 0], [2.4, 2.1, 0], 0.016, M.pipe, 5); for (let k = 1; k < 12; k++) rig.strut(q, [k * 0.2, 0.1, 0], [k * 0.2, 2.1, 0], 0.005, K.wire, 3); }
  return rig;
}

/** A pole line through world points `pts`: tarred poles with their arms across the run, insulators, stays at the ends, three wires from each to the next. */
export function buildPoleLine(ctx, pts, ground, i) {
  const rig = new Works(ctx, `pole-line-${i}`, 70 + i), { g, M, K, P, rand } = rig, tops = [];
  pts.forEach(([x, z], k) => {
    const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), y = ground(x, z), H = 9.2 + rand() * 0.5, f = new THREE.Group();
    f.position.set(x, y, z); f.rotation.set((rand() - 0.5) * 0.05, yaw, (rand() - 0.5) * 0.06); g.add(f);
    rig.cyl(f, 0.11, 0.17, H + 0.6, 14, P.sleeper, [0, H / 2 - 0.3, 0]); rig.lathe(f, [[0.13, 0], [0.12, 0.03], [0.001, 0.09]].map(q => new THREE.Vector2(...q)), 12, M.dark, [0, H, 0], null, 'polecap');
    const row = [];
    for (const [yy, w] of [[H - 0.45, 1.15], [H - 1.5, 0.95]]) { if (yy < H - 1 && k % 2) continue; rig.block(f, w * 2, 0.13, 0.1, P.sleeper, [0, yy, 0.13], null, 0.015); for (const e of [-1, 1]) rig.bar(f, [e * w * 0.7, yy, 0.17], [0, yy - 0.62, 0.15], 0.03, 0.008, M.dark, UP); for (const e of [-1, 0, 1]) { const q = e * w * 0.88; if (e === 0 && yy > H - 1) { insulator(rig, f, V(0, H + 0.06, 0), V(0, H + 0.36, 0), 0.075, 3); row.push([0, H + 0.36, 0]); } else if (e) { insulator(rig, f, V(q, yy + 0.05, 0.13), V(q, yy + 0.32, 0.13), 0.075, 3); if (yy > H - 1) row.push([q, yy + 0.33, 0.13]); } } }
    if (k % 3 === 1) { rig.cyl(f, 0.34, 0.34, 0.95, 24, P.blue, [0.62, H - 2.9, 0.0]); rig.cyl(f, 0.36, 0.36, 0.05, 24, P.blue, [0.62, H - 2.4, 0]); for (let q = 0; q < 10; q++) { const s = new THREE.Group(); s.position.set(0.62, H - 2.9, 0); s.rotation.y = q / 10 * TAU; f.add(s); rig.box(s, 0.012, 0.7, 0.1, P.blue, [0, 0, 0.38]); } rig.box(f, 0.5, 0.06, 0.12, M.dark, [0.25, H - 2.65, 0]); rig.box(f, 0.5, 0.06, 0.12, M.dark, [0.25, H - 3.15, 0]); for (const e of [-0.14, 0.14]) insulator(rig, f, V(0.62 + e, H - 2.37, 0), V(0.62 + e, H - 2.05, 0), 0.05, 4); }
    for (let q = 0; q < 14; q++) rig.strut(f, [q % 2 ? 0.14 : -0.14, 2.7 + q * 0.38, 0], [q % 2 ? 0.32 : -0.32, 2.7 + q * 0.38, 0], 0.011, M.dark, 5);
    if (k === 0 || k === pts.length - 1) { const s = k === 0 ? -1 : 1; rig.strut(f, [0, H - 0.8, 0], [0, 0, s * 4.2], 0.012, K.wire, 5); rig.strut(f, [0, 0.0, s * 4.2], [0, 1.6, s * 3.35], 0.035, P.yellow, 8); rig.block(f, 0.4, 0.2, 0.4, P.concrete, [0, 0.02, s * 4.2], null, 0.02); }
    f.updateMatrixWorld(true); tops.push(row.map(q => rig.local(f, q)));
  });
  for (let k = 1; k < tops.length; k++) { const L = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); for (let q = 0; q < 3; q++) if (!(i === 1 && k === 5 && q === 2)) wire(rig, tops[k - 1][q], tops[k][q], L * 0.028 + q * 0.06, 0.017); }
  return rig;
}

/** A floodlight mast: tapered pole, a cradle of six lamps, its ladder rungs and box. */
export function buildFlood(ctx, i) {
  const rig = new Works(ctx, `flood-${i}`, 75 + i), { g, M, P } = rig, H = 13.5;
  rig.block(g, 1.0, 0.6, 1.0, P.concrete, [0, 0.12, 0], null, 0.03); rig.cyl(g, 0.3, 0.3, 0.04, 20, M.dark, [0, 0.44, 0]); for (let k = 0; k < 8; k++) { const p = polar(0.25, k / 8 * TAU); rig.cyl(g, 0.02, 0.02, 0.14, 6, M.pipe, [p.x, 0.5, p.z]); } rig.cyl(g, 0.09, 0.2, H, 16, M.plate, [0, H / 2 + 0.4, 0]); rig.block(g, 0.3, 0.5, 0.2, P.green, [0, 1.5, 0.24], null, 0.02);
  for (const y of [H, H + 0.75]) rig.channel(g, [-1.2, y, 0.12], [1.2, y, 0.12], 0.1, 0.06, M.dark, UP); rig.cyl(g, 0.5, 0.5, 0.03, 18, rig.K.grate, [0, H - 1.0, 0]); rig.hoop(g, 0.5, H - 0.05, 0.016, rig.K.rail, 26, 5); for (let k = 0; k < 6; k++) { const p = polar(0.5, k / 6 * TAU); rig.strut(g, [p.x, H - 1, p.z], [p.x, H - 0.05, p.z], 0.014, rig.K.rail, 5); }
  for (const y of [H, H + 0.75]) for (const x of [-0.95, 0, 0.95]) { const f = new THREE.Group(); f.position.set(x, y + 0.24, 0.3); f.rotation.set(0.62, x * 0.2, 0); g.add(f); rig.block(f, 0.55, 0.42, 0.18, M.dark, [0, 0, 0], null, 0.05); rig.box(f, 0.47, 0.34, 0.012, P.glass, [0, 0, 0.092]); for (let q = 0; q < 5; q++) rig.box(f, 0.4, 0.012, 0.06, M.dark, [0, -0.14 + q * 0.07, -0.11]); for (const e of [-1, 1]) rig.box(f, 0.02, 0.3, 0.05, M.dark, [e * 0.3, -0.12, 0]); }
  return rig;
}
