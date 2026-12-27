/** works/tanks.js — THE TANK FARM north of the road: a roofed brine tank with its stair wound round it, an open one with a floating roof, and a pressure sphere on ten legs. */
import * as THREE from 'three';
import { Works, V, UP, X, TAU, polar, patch } from './kit.js';
import { mulberry32 } from '../plant.js';

/** Treads hung on a tank's side from `a0`, climbing `rise` metres, with the string and handrail outside. */
function spiral(rig, g, R, a0, y0, rise, w = 0.78) {
  const { M, K } = rig, n = Math.round(rise / 0.2), da = 0.29 / (R + w / 2), pts = (r, dy, step = 2) => { const o = []; for (let i = 0; i <= n; i += step) o.push(polar(r, a0 + i * da, y0 + i * rise / n + dy)); return o; };
  for (let i = 1; i <= n; i++) { const s = rig.site(g, R + w / 2 + 0.06, a0 + (i - 0.5) * da, y0 + i * rise / n); rig.box(s, 0.3, 0.035, w, K.grate, [0, -0.02, 0]); }
  for (const r of [R + 0.05, R + w + 0.09]) { const p = pts(r, -0.1, 3); for (let i = 1; i < p.length; i++) rig.bar(g, p[i - 1], p[i], 0.2, 0.012, M.dark, UP); }
  for (const [dy, r] of [[1.02, 0.022], [0.55, 0.016]]) { const p = pts(R + w + 0.1, dy); for (let i = 1; i < p.length; i++) rig.strut(g, p[i - 1], p[i], r, K.rail, 6); }
  for (let i = 0; i <= n; i += 5) { const p = polar(R + w + 0.1, a0 + i * da, y0 + i * rise / n); rig.strut(g, p, [p.x, p.y + 1.02, p.z], 0.021, K.rail, 6); if (i > 6 && i % 10 === 0) { const q = polar(R, a0 + i * da, p.y - 0.9), t = polar(R + w, a0 + i * da, p.y - 0.12); rig.angle(g, q, t, 0.07, M.dark, UP); } }
  return a0 + n * da;
}
const nuts = (rig, s, r, n, z) => { for (let k = 0; k < n; k++) rig.cyl(s, 0.022, 0.022, 0.04, 6, rig.M.dark, [Math.sin(k / n * TAU) * r, Math.cos(k / n * TAU) * r, z], [Math.PI / 2, 0, 0]); };

function tankBody(rig, R, H, { courses = 5, seed = 1, sign, ways = [0.4, 2.2], open = false }) {
  const { g, M, P } = rig, rand = mulberry32(seed), ch = H / courses;
  rig.cyl(g, R + 0.75, R + 0.85, 0.5, 64, P.concrete, [0, 0.05, 0]);
  rig.cyl(g, R + 0.1, R + 0.1, 0.03, 72, M.dark, [0, 0.315, 0]);
  // Shell plates: every course lapped over the one below, every plate its own butt weld.
  for (let c = 0; c < courses; c++) {
    const off = rand() * TAU, n = Math.round(TAU * R / 6), r = R - c * 0.012, y = 0.33 + c * ch, w = TAU * r / n;
    rig.hoop(g, r + 0.004, y + ch, 0.011, M.pipe, 96, 4);
    if (open) rig.cyl(g, r - 0.01, r - 0.01, ch + 0.02, 72, M.drum, [0, y + ch / 2, 0], null, { open: true, inner: true });
    for (let k = 0; k < n; k++) {
      // The bottom course has stood in brine: rusted through its paint in most plates.
      const mat = c === 0 && rand() < 0.6 ? M.drum : P.shell, a0 = off + k / n * TAU;
      rig.sheet(g, patch((u, v) => { const q = polar(r, a0 + (u) * TAU / n, y + v * (ch + 0.01)); return [q.x, q.y, q.z]; }, 9, 1, w, ch), mat);
      rig.box(rig.site(g, r, a0, y + ch / 2), 0.02, ch, 0.012, M.pipe, [0, 0, 0.002]);
    }
  }
  for (let k = 0; k < 28; k++) { const s = rig.site(g, R + 0.1, k / 28 * TAU, 0.33); rig.box(s, 0.16, 0.02, 0.22, M.dark, [0, 0.24, 0.02]); for (const e of [-0.06, 0.06]) rig.box(s, 0.014, 0.23, 0.2, M.dark, [e, 0.12, 0.01]); rig.cyl(s, 0.02, 0.02, 0.36, 6, M.pipe, [0, 0.14, 0.05]); }
  for (const a of ways) { const s = rig.site(g, R, a, 1.15); rig.cyl(s, 0.36, 0.36, 0.26, 30, P.white, [0, 0, 0.12], [Math.PI / 2, 0, 0], { open: true }); rig.cyl(s, 0.47, 0.47, 0.03, 30, M.dark, [0, 0, 0.25], [Math.PI / 2, 0, 0]); rig.cyl(s, 0.47, 0.47, 0.03, 30, P.white, [0, 0, 0.285], [Math.PI / 2, 0, 0]); nuts(rig, s, 0.41, 20, 0.31); rig.strut(s, [0.5, -0.3, 0.1], [0.5, 0.62, 0.1], 0.03, M.dark, 8); rig.strut(s, [0.5, 0.62, 0.1], [0, 0.62, 0.32], 0.025, M.dark, 8); rig.strut(s, [0, 0.62, 0.32], [0, 0.42, 0.32], 0.014, M.dark, 6); rig.cyl(s, 0.62, 0.62, 0.012, 32, P.white, [0, 0, 0.012], [Math.PI / 2, 0, 0]); }
  if (sign) for (const a of [0.05, Math.PI]) rig.sign(rig.site(g, R + 0.01, a, 0), sign, [0, H * 0.66, 0.05], { w: 2.6, h: 1.0, bg: '#dcd8cc', fg: '#2a2b2c' });
  // Level board: a wire, a target, a painted scale.
  { const s = rig.site(g, R, ways[0] + 0.55, 0); rig.box(s, 0.2, H - 1.2, 0.02, P.yellow, [0, H / 2 + 0.3, 0.16]); for (let y = 1; y < H; y += 0.5) rig.box(s, 0.16, 0.02, 0.01, M.dark, [0, y, 0.175]); rig.box(s, 0.3, 0.1, 0.03, P.red, [0, H * 0.42, 0.19]); for (const y of [1.2, H * 0.5, H - 0.6]) rig.box(s, 0.05, 0.05, 0.16, M.dark, [0, y, 0.08]); }
}
/** A line from a tank's foot with a gate valve in it, ending in a riser that ducks underground. */
function outlet(rig, R, a, r, len = 2.2) { const { g, M } = rig, s = rig.site(g, R, a, 0.8), f = rig.frame(s, [0, 0, 0], [0, 0, 1], UP); rig.cyl(f, r, r, 0.4, 16, M.pipe, [0, 0.2, 0]); let e = rig.flange(f, r, 0.4); e = rig.valve(f, r, e); rig.pipe(s, [[0, 0, e], [0, 0, len], [0, -1.1, len]], r, M.pipe, { bend: r * 2.5, radial: 16 }); rig.block(s, 0.5, 0.5, 0.35, rig.P.concrete, [0, -0.62, (e + 0.4) / 2 + 0.2], null, 0.02); }

export function buildTankA(ctx) {
  const rig = new Works(ctx, 'brine-tank-1', 61), { g, M, K, P } = rig, R = 7.7, H = 11.4, top = H + 0.33;
  tankBody(rig, R, H, { courses: 6, seed: 4, sign: 'BRINE 1', ways: [0.75, 2.9] });
  // Cone roof on its curb angle, radial seams, vents, a gauge hatch.
  rig.lathe(g, [[R + 0.12, 0], [R + 0.12, 0.1], [0.45, 1.25], [0.45, 1.4], [0.0001, 1.45]].map(a => new THREE.Vector2(...a)), 72, P.white, [0, top, 0], null, 'coneA');
  for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; rig.bar(g, polar(R, a, top + 0.12), polar(0.5, a, top + 1.24), 0.03, 0.05, P.white, UP); }
  const end = spiral(rig, g, R, 0.35, 0.35, top - 0.3); rig.ringPlatform(g, { R: R + 0.05, y: top + 0.04, a0: end, a1: end + 0.7, width: 0.9, openStart: true, brackets: true });
  { const p = []; for (let i = 0; i <= 44; i++) { const q = polar(R - 0.02, end + 0.75 + i / 44 * (TAU - 0.95)); p.push([q.x, q.z]); } rig.rail(g, p, top + 0.1, { span: 1.1, toe: false }); }
  for (const [r, a] of [[0, 0], [4.4, 1.2], [4.4, 3.3], [4.6, 5.0]]) { const q = polar(r, a, top + 1.4 - r * 0.15); rig.cyl(g, 0.22, 0.22, 0.6, 16, M.plate, [q.x, q.y + 0.2, q.z]); rig.lathe(g, [[0.4, 0], [0.4, 0.12], [0.12, 0.3], [0.001, 0.32]].map(b => new THREE.Vector2(...b)), 20, M.plate, [q.x, q.y + 0.52, q.z], null, 'ventcap'); }
  outlet(rig, R, 2.45, 0.2); outlet(rig, R, 3.35, 0.14); outlet(rig, R, 0.05, 0.12, 1.8);
  rig.pipe(g, [polar(R + 0.35, 4.4, 0.3), polar(R + 0.35, 4.4, top + 0.9), polar(R - 1.4, 4.4, top + 0.9), polar(R - 1.4, 4.4, top + 0.2)], 0.11, M.pipe, { bend: 0.3 }); for (const y of [2.5, 5.5, 8.5]) rig.box(rig.site(g, R + 0.17, 4.4, y), 0.3, 0.06, 0.34, M.dark, [0, 0, 0]);
  return rig;
}
export function buildTankB(ctx) {
  const rig = new Works(ctx, 'brine-tank-2', 62), { g, M, K, P } = rig, R = 8.8, H = 9.4, top = H + 0.33, yF = 5.6;
  tankBody(rig, R, H, { courses: 5, seed: 9, sign: 'BRINE 2', ways: [0.9, 3.4], open: true });
  // The wind girder that keeps an open tank round, and a walk on it.
  rig.ringPlatform(g, { R: R + 0.02, y: top - 0.75, a0: 0, a1: TAU * 0.9995, width: 0.95, openStart: true, openEnd: true });
  rig.hoop(g, R + 0.03, top, 0.06, M.dark, 90, 5); rig.hoop(g, R + 0.03, top - 2.4, 0.05, M.dark, 90, 5);
  spiral(rig, g, R, 1.4, 0.35, top - 1.08);
  // The floating roof: pontoon ring, deck plates sagging between, legs pinned, its rolling ladder.
  rig.cyl(g, R - 0.18, R - 0.18, 0.5, 72, P.white, [0, yF, 0], null, { open: true }); rig.lathe(g, [[0.001, -0.18], [2, -0.2], [5.2, -0.08], [6.8, 0.02], [6.82, 0.26], [R - 0.18, 0.26]].map(a => new THREE.Vector2(...a)), 72, M.drum, [0, yF, 0], null, 'floatdeck');
  rig.hoop(g, R - 0.1, yF + 0.27, 0.07, K.rubber, 90, 5); for (let k = 0; k < 14; k++) { const q = polar(k % 2 ? 7.8 : 4.4, k / 14 * TAU, yF); rig.cyl(g, 0.06, 0.06, 1.1, 10, M.pipe, [q.x, q.y + 0.6, q.z]); rig.cyl(g, 0.13, 0.13, 0.05, 12, M.dark, [q.x, q.y + 0.3, q.z]); }
  { const a = polar(R - 0.1, 1.4 + 2.2, top - 0.6), b = polar(-3.0, 1.4 + 2.2, yF + 0.2); const f = rig.frame(g, a, b.clone().sub(a), UP), L = a.distanceTo(b); for (const e of [-0.32, 0.32]) { rig.strut(f, [e, 0, 0], [e, L, 0], 0.035, K.rail, 6); } for (let y = 0.3; y < L; y += 0.32) rig.box(f, 0.62, 0.03, 0.16, K.grate, [0, y, 0]); }
  outlet(rig, R, 5.0, 0.2); outlet(rig, R, 5.5, 0.16);
  return rig;
}
export function buildSphere(ctx) {
  const rig = new Works(ctx, 'pressure-sphere', 63), { g, M, K, P } = rig, R = 6.2, yc = 8.6, n = 10;
  for (const [l0, l1, n, off] of [[-1.5707, -1.05, 5, 0], [-1.05, -0.42, 20, 0.5], [-0.42, 0.42, 20, 0], [0.42, 1.05, 20, 0.5], [1.05, 1.5707, 5, 0]]) for (let k = 0; k < n; k++) {
    const w = TAU / n, m = Math.cos((l0 + l1) / 2);
    const m2 = rig.sheet(g, patch((u, v) => { const l = l0 + (l1 - l0) * v, a = (k + off + u) * w; return [R * Math.cos(l) * Math.sin(a), yc + R * Math.sin(l), R * Math.cos(l) * Math.cos(a)]; }, n === 5 ? 16 : 5, 8, w * R * m, (l1 - l0) * R), l0 < -0.5 && k % 3 === 1 ? M.plate : P.shell);
    // True normals: the plates meet without a crease.
    const p = m2.geometry.attributes.position, q = m2.geometry.attributes.normal; for (let i = 0; i < p.count; i++) q.setXYZ(i, p.getX(i) / R, (p.getY(i) - yc) / R, p.getZ(i) / R);
  }
  // Weld lines of the petals: meridians between two caps, and the caps' own edges.
  const on = (lat, a, o = 0) => polar((R + o) * Math.cos(lat), a, yc + (R + o) * Math.sin(lat));
  for (let k = 0; k < 20; k++) for (const [l0, l1, off] of [[-0.42, 0.42, 0], [0.42, 1.05, 0.5], [-1.05, -0.42, 0.5]]) for (let i = 0; i < 6; i++) { const a = (k + off) / 20 * TAU; rig.strut(g, on(l0 + (l1 - l0) * i / 6, a), on(l0 + (l1 - l0) * (i + 1) / 6, a), 0.012, M.pipe, 4); }
  for (const l of [-1.05, -0.42, 0.42, 1.05]) rig.hoop(g, R * Math.cos(l) + 0.002, yc + R * Math.sin(l), 0.013, M.pipe, 96, 4);
  for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * TAU, s = rig.site(g, R, a, 0), b = rig.site(g, R, a + TAU / n, 0); rig.block(s, 1.1, 0.6, 1.1, P.concrete, [0, 0.12, 0], null, 0.03); rig.cyl(s, 0.3, 0.3, yc + 0.3, 22, P.white, [0, yc / 2 + 0.5, 0.05]); rig.cyl(s, 0.42, 0.42, 0.04, 22, M.dark, [0, 0.436, 0.05]); rig.cyl(s, 0.36, 0.36, 2.4, 22, P.concrete, [0, 1.62, 0.05]); rig.mesh(s, rig.geo('legcap', () => new THREE.SphereGeometry(0.3, 18, 8, 0, TAU, 0, Math.PI / 2)), P.white, [0, yc + 0.65, 0.05]);
    const p = (q, y) => { const v = rig.local(q, [0, y, 0.05]); return v; }; if (k !== 0) { rig.strut(g, p(s, 3.0), p(b, yc - 1.4), 0.035, M.dark, 7); rig.strut(g, p(b, 3.0), p(s, yc - 1.4), 0.035, M.dark, 7); } }
  // The stair: a straight flight pair to an equator walk, then over the crown on the shell's own curve.
  rig.ringPlatform(g, { R: R + 0.32, y: yc - 0.1, a0: 0.2, a1: 2.6, width: 0.95, openStart: true, brackets: true });
  { const w = 0.8, x = 1.6, z = R + 0.95; rig.flight(g, [x - 8.4, 0.1, z + 0.35], 'x', 4.1, { w, going: 0.27 }); rig.deck(g, x - 2.5, x - 1.2, z - 0.1, z + 0.8, 4.2, { panel: 1.3, joist: 0.12 }); rig.flight(g, [x - 1.25, 4.2, z + 0.35], 'x', yc - 0.1 - 4.2, { w, going: 0.16 }); for (const q of [x - 2.5, x - 1.2]) { rig.footing(g, q, z + 0.75, 0.15, 0.5); rig.angle(g, [q, 0.16, z + 0.75], [q, 4.1, z + 0.75], 0.12, M.dark, X); } }
  { const a = 1.7; let q = null, h = null; for (let i = 0; i <= 26; i++) { const l = 0.05 + i / 26 * 1.42, m = on(l, a, 0.14), t = V(Math.cos(a), 0, -Math.sin(a)); rig.bar(g, m.clone().addScaledVector(t, -0.38), m.clone().addScaledVector(t, 0.38), 0.03, 0.24, K.grate, UP); for (const e of [-1, 1]) { const u = m.clone().addScaledVector(t, e * 0.42), v = on(l, a, 1.1).addScaledVector(t, e * 0.42); if (i % 3 === 0) rig.strut(g, u, v, 0.018, K.rail, 5); if (q) rig.strut(g, (e < 0 ? h : q), v, 0.02, K.rail, 6); if (e < 0) h = v; else q = v; } } }
  rig.cyl(g, 1.7, 1.7, 0.05, 32, K.grate, [0, yc + R + 0.22, 0]); { const p = []; for (let i = 0; i <= 14; i++) { const q = polar(1.65, 2.1 + i / 14 * 5.5); p.push([q.x, q.z]); } rig.rail(g, p, yc + R + 0.24, { span: 0.9 }); }
  for (const [x, z, h] of [[0.5, 0.2, 1.4], [-0.5, 0.4, 1.4], [0, -0.7, 0.8]]) { rig.cyl(g, 0.12, 0.12, h, 14, M.pipe, [x, yc + R + h / 2, z]); const f = rig.frame(g, [x, yc + R + 0.4, z], UP, X); rig.flange(f, 0.12, 0); rig.cyl(g, 0.17, 0.13, 0.4, 12, P.red, [x, yc + R + h, z]); }
  // The bottom outlet, its valve, and the line away.
  { const f = rig.frame(g, [0, yc - R, 0], [0, -1, 0], X); rig.cyl(f, 0.22, 0.22, 0.3, 16, M.pipe, [0, 0.1, 0]); let e = rig.flange(f, 0.22, 0.25); e = rig.valve(f, 0.2, e); rig.pipe(g, [[0, yc - R - e, 0], [0, 0.75, 0], [-7.6, 0.75, 0], [-7.6, -0.4, 0]], 0.2, K.clad, { bend: 0.45, radial: 16 }); for (const x of [-2.4, -5.4]) rig.block(g, 0.4, 0.75, 0.6, P.concrete, [x, 0.2, 0], null, 0.02); }
  rig.sign(rig.site(g, R + 0.02, 0.0, 0), 'B-7', [0, yc + 0.4, 0.05], { w: 1.8, h: 0.9, bg: '#dcd8cc', fg: '#2a2b2c' });
  return rig;
}
