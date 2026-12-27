/** works/process.js — the plant between the halls and the evaporators: the main pipe rack with its fan coolers, the racks that feed it, the rotary dryer, the exchangers and the dosing house. */
import * as THREE from 'three';
import { Works, V, UP, X, Z, TAU, polar, patch } from './kit.js';
import { torispherical } from '../plant.js';

const Q = [0, 0, Math.PI / 2];

/** THE MAIN RACK: columns at each x of `xs`, two levels of pipe, a walk down one side, fan coolers over the middle. Its own frame is the world's, moved to z. */
export function buildMainRack(ctx, xs) {
  const rig = new Works(ctx, 'main-rack', 21), { g, M, K, P, rand } = rig, hz = 2.2, y1 = 6.2, y2 = 8.3, x0 = xs[0], x1 = xs.at(-1);
  xs.forEach((x, i) => {
    for (const e of [-1, 1]) rig.column(g, x, e * hz, y2 + 0.05, 0.3, M.plate, X);
    for (const y of [y1, y2]) rig.ibeam(g, [x, y - 0.16, -hz], [x, y - 0.16, hz], 0.32, 0.17, M.plate, UP);
    for (const e of [-1, 1]) rig.angle(g, [x, y1 - 1.0, e * hz], [x, y1 - 0.3, e * (hz - 0.8)], 0.09, M.dark, X);
    if (i % 4 === 1 && i < xs.length - 1) for (const e of [-1, 1]) rig.cross(g, [x + 0.2, 2.75, e * hz], [xs[i + 1] - 0.2, y1 - 0.4, e * hz], 0.09);
  });
  for (const e of [-1, 1]) for (const y of [y1 - 0.5, y2 - 0.16]) for (let i = 1; i < xs.length; i++) rig.ibeam(g, [xs[i - 1] + 0.15, y, e * hz], [xs[i] - 0.15, y, e * hz], 0.24, 0.14, M.plate, UP);
  // Pipes, big ones lagged, each on shoes; loops, tees, valves and one run that has come down at its end.
  const run = (z, r, y, mat, a = x0 - 0.8, b = x1 + 0.8) => { const c = y + 0.1 + r; rig.pipe(g, [[a, c, z], [b, c, z]], r, mat, { radial: r > 0.15 ? 18 : 10 }); for (const x of xs) if (x > a && x < b) rig.box(g, 0.26, 0.1, r * 1.1, M.dark, [x, y + 0.05, z]); for (const [x, s] of [[a, -1], [b, 1]]) { const f = rig.frame(g, [x, c, z], [s, 0, 0], UP); rig.flange(f, r, 0, { blind: true }); } for (let x = a + 3; x < b; x += 6 + rand() * 4) rig.flange(rig.frame(g, [x, c, z], [1, 0, 0], UP), r, 0); return c; };
  run(-1.55, 0.3, y1, K.clad); run(-0.8, 0.22, y1, M.pipe); run(-0.28, 0.13, y1, M.pipe, x0 - 0.8, 9.8); run(0.12, 0.16, y1, K.clad); run(0.55, 0.1, y1, M.pipe); run(0.86, 0.075, y1, M.pipe, -24, x1 + 0.8);
  run(-1.4, 0.26, y2, M.pipe, x0 - 0.8, -21); run(-0.7, 0.18, y2, K.clad, x0 - 0.8, -21); run(-1.4, 0.26, y2, M.pipe, 1.4, x1 + 0.8); run(-0.6, 0.2, y2, K.clad, 1.4, x1 + 0.8); run(0.1, 0.12, y2, M.pipe, 1.4, x1 + 0.8); run(0.6, 0.09, y2, M.pipe, x0 - 0.8, -21);
  // Expansion loops thrown up over the rack.
  for (const [x, z, r] of [[-34.9, -0.7, 0.18], [12.3, -0.6, 0.2]]) { const c = y2 + 0.1 + r; rig.pipe(g, [[x - 1.3, c, z], [x - 1.3, c + 1.7, z], [x + 1.3, c + 1.7, z], [x + 1.3, c, z]], r, K.clad, { bend: 0.5, radial: 16 }); }
  // The walk and its cable tray.
  rig.box(g, x1 - x0, 0.035, 0.8, K.grate, [(x0 + x1) / 2, y1 + 0.02, 1.7]); rig.rail(g, [[x0, 2.12], [x1, 2.12]], y1 + 0.03, { span: 1.7 });
  for (const e of [-0.2, 0.2]) rig.channel(g, [x0, y2 + 0.12, 1.55 + e], [x1, y2 + 0.12, 1.55 + e], 0.1, 0.03, M.pipe, UP); for (let x = x0; x < x1; x += 0.5) rig.box(g, 0.03, 0.02, 0.4, M.pipe, [x, y2 + 0.085, 1.55]); for (const [z, r] of [[1.44, 0.03], [1.52, 0.022], [1.6, 0.035], [1.68, 0.02]]) rig.pipe(g, [[x0 + 0.2, y2 + 0.13, z], [-20, y2 + 0.14, z + 0.02], [0, y2 + 0.13, z - 0.02], [x1 - 0.2, y2 + 0.13, z]], r, K.rubber, { bend: 0.4, radial: 6 });
  for (const x of [x0 + 0.3, x1 - 0.5]) rig.ladder(g, { base: [x, 0, hz + 0.2], a: 0, height: y1, ext: 1.0, standoff: 0.3 });
  // Drops off the rack to the ground, each with a valve at hand height.
  for (const [x, z, r] of [[-39.6, -1.55, 0.13], [-22, -0.8, 0.12], [-14, 0.12, 0.1], [4.6, -1.55, 0.15], [12, 0.55, 0.08], [19.6, -0.8, 0.12]]) { const zz = z < 0 ? -hz - 0.55 : hz + 0.5; rig.pipe(g, [[x, y1 - 0.02 + 0.3, z], [x, y1 - 0.5, z], [x, y1 - 0.5, zz], [x, -0.4, zz]], r, M.pipe, { bend: 0.28, radial: 12 }); rig.valve(rig.frame(g, [x, 1.2, zz], UP, Z), r, 0); rig.block(g, 0.5, 0.3, 0.5, P.concrete, [x, 0.05, zz], null, 0.02); }
  /* ---- the fan coolers: three bays of finned tube over a ring of louvre, two fans each ---- */
  const cy = 9.6;
  for (let b = 0; b < 3; b++) {
    const cx = -17.0 + b * 6.1, w = 5.7, d = 4.4; const f = new THREE.Group(); f.position.set(cx, 0, 0); g.add(f);
    for (const e of [-1, 1]) for (const s of [-1, 1]) { rig.ibeam(f, [e * (w / 2 - 0.15), y2 - 0.02, s * hz], [e * (w / 2 - 0.15), cy + 1.55, s * hz], 0.18, 0.16, M.plate, X); }
    for (const s of [-1, 1]) { rig.box(f, w, 0.75, 0.06, P.white, [0, cy + 1.2, s * (d / 2 + 0.06)]); rig.box(f, 0.06, 0.75, d, P.white, [s * w / 2, cy + 1.2, 0]); rig.box(f, 0.28, 0.4, d - 0.2, M.drum, [s * (w / 2 + 0.17), cy + 1.24, 0]); for (let k = 0; k < 14; k++) for (const yy of [1.14, 1.34]) rig.cyl(f, 0.032, 0.032, 0.05, 6, M.dark, [s * (w / 2 + 0.33), cy + yy, -1.9 + k * 0.29], Q); }
    for (let k = 0; k < 26; k++) rig.strut(f, [-w / 2 + 0.05, cy + 1.42, -2.05 + k * 0.164], [w / 2 - 0.05, cy + 1.42, -2.05 + k * 0.164], 0.055, P.bright, 6);
    rig.box(f, w - 0.1, 0.2, d - 0.1, K.hole, [0, cy + 1.2, 0]);
    for (const s of [-1, 1]) { const fx = s * 1.42; rig.cyl(f, 1.25, 1.25, 0.5, 36, P.white, [fx, cy + 0.55, 0], null, { open: true, inner: true }); rig.hoop(f, 1.27, cy + 0.32, 0.03, M.dark, 44, 5).position.x += fx; for (let k = 0; k < 4; k++) { const h = new THREE.Group(); h.position.set(fx, cy + 0.5, 0); h.rotation.y = k * TAU / 4 + s * 0.3; f.add(h); rig.box(h, 0.98, 0.02, 0.24, P.yellow, [0.66, 0, 0], [0.38, 0, 0]); } rig.cyl(f, 0.16, 0.16, 0.2, 14, M.dark, [fx, cy + 0.5, 0]); rig.strut(f, [fx, cy + 0.4, 0], [fx, cy - 0.55, 0], 0.04, P.bright, 8); rig.motor(f, [fx, cy - 0.45, 0], { L: 0.55, r: 0.16 }).rotation.z = -Math.PI / 2; rig.ibeam(f, [fx, cy - 0.85, -hz], [fx, cy - 0.85, hz], 0.14, 0.12, M.dark, UP); for (let k = 0; k < 3; k++) rig.hoop(f, 0.4 + k * 0.4, cy + 0.24, 0.008, K.wire, 36, 3).position.x += fx; }
  }
  rig.box(g, 18.6, 0.035, 0.8, K.grate, [-10.9, cy + 0.9, -2.9]); rig.rail(g, [[-20.2, -3.28], [-1.6, -3.28]], cy + 0.92, { span: 1.6 }); for (const x of xs) if (x > -20 && x < -1) rig.angle(g, [x, cy + 0.1, -hz], [x, cy + 0.85, -3.2], 0.08, M.dark, X);
  for (const [a, z] of [[-21.4, -0.9], [-21.8, 0.7]]) rig.pipe(g, [[a, y1 + 0.5, z], [a, cy + 1.24, z], [-19.9, cy + 1.24, z]], 0.16, M.drum, { bend: 0.45, radial: 14 });
  // Pumps in the shade of it.
  for (const [x, e] of [[-41.6, 1], [-34.8, 1], [-28.0, 1]]) { const p = rig.pump(g, [x, 0, 0.5], { ry: x < -35 ? Math.PI : 0, r: 0.11 }), d = rig.local(p.frame, p.discharge), s = rig.local(p.frame, p.suction), o = Math.sign(s.x - d.x); rig.pipe(g, [d, [d.x, 3.2, d.z], [d.x, 3.2, -1.4], [d.x, y1 + 0.2, -1.4]], 0.09, M.pipe, { bend: 0.25, radial: 12 }); rig.pipe(g, [s, [s.x + o * 0.5, s.y, s.z], [s.x + o * 0.5, -0.3, s.z]], 0.11, M.pipe, { bend: 0.25, radial: 12 }); rig.gauge(g, [d.x, 1.9, d.z + 0.1], [0, 0, 1]); }
  return rig;
}

/** A short rack that carries the blanked pipes of a pipe bridge on over the yard to the main one: origin at the bridge's south end, running +z by `L`. */
export function buildLinkRack(ctx, L, i) {
  const rig = new Works(ctx, `link-rack-${i}`, 30 + i), { g, M, K } = rig, y = 4.65;
  for (const z of [6.4, L - 6.0]) {
    for (const e of [-1, 1]) rig.column(g, e * 1.5, z, y - 0.02, 0.26, M.plate, X);
    rig.ibeam(g, [-1.6, y - 0.15, z], [1.6, y - 0.15, z], 0.3, 0.16, M.plate, UP);
    for (const e of [-1, 1]) rig.angle(g, [e * 1.5, y - 1.0, z], [e * 0.8, y - 0.3, z], 0.08, M.dark, X);
  }
  // Two shallow trusses carry the long middle span.
  for (const e of [-1, 1]) { rig.ibeam(g, [e * 1.38, y - 0.12, 0.3], [e * 1.38, y - 0.12, L - 0.4], 0.24, 0.14, M.plate, UP); rig.ibeam(g, [e * 1.38, y + 1.0, 6.4], [e * 1.38, y + 1.0, L - 6], 0.16, 0.1, M.plate, UP); const n = 6, d = (L - 12.4) / n; for (let k = 0; k <= n; k++) { rig.angle(g, [e * 1.38, y, 6.4 + k * d], [e * 1.38, y + 0.95, 6.4 + k * d], 0.07, M.dark, X); if (k < n) rig.angle(g, [e * 1.38, k % 2 ? y : y + 0.95, 6.4 + k * d], [e * 1.38, k % 2 ? y + 0.95 : y, 6.4 + (k + 1) * d], 0.06, M.dark, X); } }
  const yr = 6.2 + 0.32;
  for (const [x, r, lag] of [[-0.95, 0.3, 1], [-0.3, 0.2, 0], [0.62, 0.11, 0], [1.02, 0.085, 0]]) {
    const c = y + 0.1 + r; for (let z = 0.6; z < L; z += 3.1) rig.box(g, r * 1.2, 0.1, 0.2, M.dark, [x, y + 0.05, z]); for (let z = 0.6; z < L - 0.3; z += 3.1) rig.box(g, 2.7, 0.08, 0.1, M.dark, [0, y - 0.04, z]);
    rig.flange(rig.frame(g, [x, c, 0], [0, 0, 1], UP), r, 0); rig.pipe(g, [[x, c, 0.05], [x, c, L - 1.2 - (x + 1) * 0.25], [x, yr + 0.5, L - 1.2 - (x + 1) * 0.25], [x, yr + 0.5, L + 0.6]], r, lag ? K.clad : M.pipe, { bend: Math.max(0.35, r * 1.9), radial: r > 0.15 ? 18 : 10 });
    if (!lag) rig.valve(rig.frame(g, [x, c, 3 + x], [0, 0, 1], UP), r, 0);
  }
  return rig;
}

/** THE ROTARY DRYER: a fifteen-metre drum on two riding rings, its girth gear and drive, the burner at one end, the hood, fan and cyclones at the other. Along +x. */
export function buildDryer(ctx) {
  const rig = new Works(ctx, 'rotary-dryer', 41), { g, M, K, P } = rig, R = 1.3, L = 13.2, d = new THREE.Group();
  d.position.set(0, 3.15, 0); d.rotation.z = -0.035; g.add(d);
  for (let k = 0; k < 6; k++) { const w = L / 6, a = 0.4 + k * 1.3; for (const [t0, tl] of [[0, Math.PI], [Math.PI, Math.PI]]) rig.sheet(d, patch((u, v) => { const q = a + t0 + u * tl; return [-L / 2 + (k + v) * w, Math.sin(q) * R, Math.cos(q) * R]; }, 24, 1, Math.PI * R, w, true), k === 2 || k === 5 ? M.plate : M.drum); rig.hoop(d, R + 0.004, 0, 0.012, M.pipe, 60, 4).position.set(-L / 2 + k * w, 0, 0); d.children.at(-1).rotation.set(Math.PI / 2, Math.PI / 2, 0); }
  // Knockers bolted round it, a manway, riding rings on their pads.
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; for (const x of [-1.2, 3.2]) { const s = new THREE.Group(); s.position.x = x; s.rotation.x = a; d.add(s); rig.block(s, 0.3, 0.12, 0.2, M.dark, [0, R + 0.06, 0], null, 0.02); rig.cyl(s, 0.05, 0.05, 0.3, 10, P.bright, [0, R + 0.24, 0]); rig.cyl(s, 0.09, 0.09, 0.1, 12, M.dark, [0, R + 0.4, 0]); } }
  for (const x of [-4.4, 4.4]) { rig.cyl(d, R + 0.17, R + 0.17, 0.38, 64, P.bright, [x, 0, 0], Q, { open: true }); for (const e of [-1, 1]) { rig.mesh(d, rig.geo('ringface', () => new THREE.RingGeometry(R + 0.02, R + 0.17, 64)), P.bright, [x + e * 0.19, 0, 0], [0, e * Math.PI / 2, 0]); } for (let k = 0; k < 16; k++) { const s = new THREE.Group(); s.position.x = x; s.rotation.x = k / 16 * TAU; d.add(s); rig.box(s, 0.7, 0.03, 0.26, M.dark, [0, R + 0.015, 0]); } }
  // Girth gear in half a guard, its pinion, gearbox and motor.
  { const x = 1.0; rig.cyl(d, R + 0.24, R + 0.24, 0.22, 60, M.dark, [x, 0, 0], Q, { open: true }); for (const e of [-1, 1]) rig.mesh(d, rig.geo('gearface', () => new THREE.RingGeometry(R + 0.01, R + 0.24, 60)), M.dark, [x + e * 0.11, 0, 0], [0, e * Math.PI / 2, 0]); for (let k = 0; k < 84; k++) { const s = new THREE.Group(); s.position.x = x; s.rotation.x = k / 84 * TAU; d.add(s); rig.box(s, 0.22, 0.09, 0.055, M.dark, [0, R + 0.27, 0]); }
    rig.cyl(d, R + 0.42, R + 0.42, 0.42, 40, P.yellow, [x, 0, 0], Q, { open: true, t0: 1.3, tl: 2.3, inner: true });
    rig.cyl(g, 0.3, 0.3, 0.3, 24, P.bright, [x, 2.0, 1.55], Q); rig.strut(g, [x - 0.4, 2.0, 1.55], [x + 1.0, 2.0, 1.55], 0.07, M.dark, 10); rig.block(g, 1.2, 1.75, 1.2, P.concrete, [x + 1.2, 0.72, 1.7], null, 0.04); rig.block(g, 0.8, 0.8, 0.7, P.green, [x + 1.2, 2.0, 1.6], null, 0.06); rig.motor(g, [x + 1.8, 2.0, 1.6], { L: 0.8, r: 0.24 }); rig.block(g, 1.1, 1.6, 0.8, P.concrete, [x + 2.35, 0.75, 1.6], null, 0.04); }
  // Two piers with their trunnion rollers.
  for (const x of [-4.4, 4.4]) { rig.block(g, 1.5, 1.5, 3.4, P.concrete, [x, 0.55, 0], null, 0.05); rig.box(g, 1.3, 0.05, 3.1, M.dark, [x, 1.32, 0]); for (const e of [-1, 1]) { rig.cyl(g, 0.34, 0.34, 0.44, 30, P.bright, [x, 1.78, e * 0.96], Q); rig.cyl(g, 0.1, 0.1, 1.1, 14, M.dark, [x, 1.78, e * 0.96], Q); for (const s of [-1, 1]) { rig.block(g, 0.2, 0.44, 0.44, P.green, [x + s * 0.42, 1.56, e * 0.96], null, 0.03); } } }
  // Hot end: the furnace box, brick lined, its burner and gas train.
  { const x = -L / 2 - 1.1; rig.block(g, 2.1, 3.5, 3.2, M.drum, [x, 3.0, 0], null, 0.05); for (const e of [-1, 0, 1]) { rig.channel(g, [x + e * 0.95, 1.3, 1.66], [x + e * 0.95, 4.7, 1.66], 0.14, 0.07, M.dark, X); rig.channel(g, [x + e * 0.95, 1.3, -1.66], [x + e * 0.95, 4.7, -1.66], 0.14, 0.07, M.dark, X); } for (const y of [2.2, 3.8]) rig.channel(g, [x - 1, y, 1.68], [x + 1, y, 1.68], 0.12, 0.06, M.dark, UP); for (const e of [-0.8, 0.8]) for (const z of [-1.3, 1.3]) { rig.footing(g, x + e, z, 0.16, 0.6); rig.ibeam(g, [x + e, 0.17, z], [x + e, 1.28, z], 0.22, 0.2, M.plate, X); }
    const f = rig.frame(g, [x - 1.05, 3.15, 0], [-1, 0, 0], UP); rig.cyl(f, 0.5, 0.62, 0.7, 26, P.red, [0, 0.35, 0]); rig.cyl(f, 0.3, 0.3, 0.5, 20, M.dark, [0, 0.9, 0]); rig.cyl(f, 0.6, 0.6, 0.32, 26, P.blue, [0.95, 0.65, 0], [Math.PI / 2, 0, 0]); rig.pipe(g, [[x - 2.1, 3.15, 0], [x - 2.1, 0.9, 0], [x - 2.1, 0.9, 2.2], [x - 2.1, -0.3, 2.2]], 0.09, P.yellow, { bend: 0.25, radial: 12 }); rig.valve(rig.frame(g, [x - 2.1, 0.9, 1.1], [0, 0, 1], UP), 0.09, 0); rig.valve(rig.frame(g, [x - 2.1, 1.9, 0], [0, 1, 0], Z), 0.09, 0);
    rig.cyl(g, 0.42, 0.42, 3.4, 24, M.drum, [x, 6.3, 0]); rig.lathe(g, [[0.75, 0], [0.75, 0.1], [0.05, 0.45]].map(a => new THREE.Vector2(...a)), 22, M.drum, [x, 8.15, 0], null, 'raincap'); for (let k = 0; k < 3; k++) rig.strut(g, polar(0.42, k * 2.1, 7.9).add(V(x, 0, 0)), polar(0.6, k * 2.1, 8.2).add(V(x, 0, 0)), 0.02, M.dark, 5); rig.cyl(g, 0.2, 0.2, 0.04, 18, P.glass, [x + 0.3, 3.2, 1.62], [Math.PI / 2, 0, 0]); rig.cyl(g, 0.28, 0.28, 0.05, 18, M.dark, [x + 0.3, 3.2, 1.6], [Math.PI / 2, 0, 0]); }
  // Cold end: the breeching, two cyclones on a frame, the fan and its stack.
  { const x = L / 2 + 0.8; rig.block(g, 1.6, 3.7, 3.0, P.white, [x, 3.0, 0], null, 0.05); for (const y of [1.6, 2.8, 4.0]) for (const e of [-1, 1]) rig.channel(g, [x - 0.8, y, e * 1.54], [x + 0.8, y, e * 1.54], 0.12, 0.06, M.dark, UP); rig.hopper(g, [x, 0.55, 0], [1.6, 2.9], [0.7, 0.7], 0.7, M.drum, 0); for (const e of [-0.7, 0.7]) for (const z of [-1.3, 1.3]) { rig.footing(g, x + e, z, 0.14, 0.5); rig.ibeam(g, [x + e, 0.15, z], [x + e, 1.25, z], 0.18, 0.16, M.plate, X); }
    rig.mesh(g, rig.own(patch((u, v) => { const q = u * TAU, r = 0.95 * v; return [x + Math.sin(q) * r, 0.42 * (1 - v), Math.cos(q) * r]; }, 24, 5, 3, 1, true)), P.salt);
    for (const z of [-0.95, 0.95]) { const cx = x + 0.1; rig.cyl(g, 0.72, 0.72, 1.7, 32, M.plate, [cx, 8.0, z]); rig.cyl(g, 0.72, 0.16, 2.1, 32, M.plate, [cx, 6.1, z]); rig.hoop(g, 0.73, 8.8, 0.025, M.dark, 36, 4).position.set(cx, 8.8, z); rig.cyl(g, 0.34, 0.34, 0.9, 20, M.plate, [cx, 9.2, z]); }
    rig.pipe(g, [[x, 4.8, 0], [x, 5.5, 0], [x - 1.5, 5.5, 0], [x - 1.5, 8.4, 0], [x - 0.4, 8.4, 0]], 0.36, M.drum, { bend: 0.6, radial: 20 }); rig.pipe(g, [[x + 0.1, 9.6, -0.95], [x + 0.1, 10.3, -0.95], [x + 0.1, 10.3, 0.95], [x + 0.1, 9.6, 0.95]], 0.3, M.drum, { bend: 0.45, radial: 18 });
    for (const e of [-1, 1]) for (const z of [-1.85, 1.85]) { rig.ibeam(g, [x + e * 0.95, e < 0 ? 4.9 : 0.15, z], [x + e * 0.95, 8.1, z], 0.18, 0.16, M.plate, X); if (e > 0) rig.footing(g, x + e * 0.95, z, 0.14, 0.5); } for (const y of [5.0, 7.2]) { for (const z of [-1.85, 1.85]) rig.ibeam(g, [x - 0.95, y, z], [x + 0.95, y, z], 0.18, 0.12, M.plate, UP); for (const e of [-1, 1]) rig.ibeam(g, [x + e * 0.95, y, -1.85], [x + e * 0.95, y, 1.85], 0.18, 0.12, M.plate, UP); } }
  rig.sign(rig.site(g, 1.67, 0, 0), 'DRYER', [-L / 2 - 1.1, 4.2, 0], { w: 1.1, h: 0.36 });
  return rig;
}

/** Shell-and-tube exchangers on saddles, stacked two high; and one with its bundle drawn out on a trolley for a cleaning it never had. */
export function buildExchangers(ctx) {
  const rig = new Works(ctx, 'exchangers', 44), { g, M, K, P } = rig, R = 0.52;
  const shell = (f, L, mat, open) => {
    rig.cyl(f, R, R, L, 36, mat, [0, 0, 0], [Math.PI / 2, 0, 0], { open: true, inner: true });
    const e1 = rig.frame(f, [0, 0, L / 2], [0, 0, 1], UP); rig.cyl(e1, R + 0.12, R + 0.12, 0.07, 36, M.dark, [0, 0.035, 0], null, open ? { open: true, inner: true } : {}); if (!open) { rig.cyl(e1, R + 0.12, R + 0.12, 0.07, 36, M.dark, [0, 0.12, 0]); rig.cyl(e1, R, R, 0.5, 36, mat, [0, 0.4, 0]); rig.cyl(e1, R + 0.12, R + 0.12, 0.08, 36, M.dark, [0, 0.7, 0]); for (let k = 0; k < 20; k++) { const a = k / 20 * TAU; rig.cyl(e1, 0.022, 0.022, 0.24, 6, M.pipe, [Math.sin(a) * (R + 0.075), 0.08, Math.cos(a) * (R + 0.075)]); rig.cyl(e1, 0.024, 0.024, 0.05, 6, M.pipe, [Math.sin(a) * (R + 0.075), 0.76, Math.cos(a) * (R + 0.075)]); } }
    else rig.cyl(e1, R - 0.02, R - 0.02, 0.02, 30, K.hole, [0, -0.6, 0]);
    const e2 = rig.frame(f, [0, 0, -L / 2], [0, 0, -1], UP), h = torispherical(R); rig.lathe(e2, h.pts, 30, mat, [0, 0, 0], null, `toris${R}`); rig.cyl(e2, R + 0.1, R + 0.1, 0.06, 36, M.dark, [0, -0.25, 0]);
  };
  const saddle = (f, z, y) => { rig.plate(f, [[-0.5, y], [0.5, y], [0.46, -0.24], [0.3, -0.42], [0, -0.5], [-0.3, -0.42], [-0.46, -0.24]], 0.2, M.dark, [0, 0, z]); };
  const at = (x, y, z) => { const f = new THREE.Group(); f.position.set(x, y, z); g.add(f); return f; };
  for (const x of [-4.6, -2.9]) {
    for (const z of [-1.3, 1.1]) rig.block(g, 1.3, 1.0, 0.5, P.concrete, [x, 0.3, z], null, 0.03);
    const a = at(x, 1.45, 0), b = at(x, 2.95, 0); shell(a, 4.0, K.clad, false); shell(b, 4.0, x < -4 ? M.plate : K.clad, false); for (const z of [-1.3, 1.1]) { saddle(a, z, -0.66); saddle(b, z, -0.98); }
    for (const [z, y] of [[-1.5, 2.2]]) { rig.cyl(g, 0.16, 0.16, 0.55, 16, M.pipe, [x, y, z + 0.45]); rig.flange(rig.frame(g, [x, 2.2, z + 0.45], UP, X), 0.16, 0); } rig.nozzle(g, [x, 3.47, 0.4], UP, 0.17, 0.35, {}); rig.pipe(g, [[x, 3.9, 0.4], [x, 5.3, 0.4], [x, 5.3, 4.1]], 0.16, M.pipe, { bend: 0.4, radial: 14 }); rig.gauge(g, [x + 0.35, 3.5, -0.6], [0.4, 1, 0]);
  }
  // The opened one: shell with its channel head off, the bundle half out on its trolley rails, the head on the ground beside.
  { const x = 0.6; for (const z of [-1.9, 0.0]) rig.block(g, 1.3, 0.8, 0.5, P.concrete, [x, 0.22, z], null, 0.03); const a = at(x, 1.28, -0.7); shell(a, 3.6, M.drum, true); for (const z of [-1.2, 0.7]) saddle(a, z, -0.66);
    const b = at(x + 3.4, 1.05, 0.1); for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const px = i * 0.078 + (j % 2 ? 0.039 : 0), py = j * 0.068; if (Math.hypot(px, py) < 0.41) rig.strut(b, [px, py, -2.1], [px, py, 2.1], 0.024, (i * 7 + j * 3) % 5 ? P.copper : M.pipe, 6); } for (const z of [-2.1, 2.1]) rig.cyl(b, z > 0 ? 0.6 : 0.46, z > 0 ? 0.6 : 0.46, 0.07, 36, M.dark, [0, 0, z], [Math.PI / 2, 0, 0]); for (let k = 0; k < 7; k++) rig.cyl(b, 0.45, 0.45, 0.014, 30, M.plate, [0, k % 2 ? 0.05 : -0.05, -1.6 + k * 0.54], [Math.PI / 2, 0, 0], { t0: k % 2 ? 0 : Math.PI, tl: Math.PI * 1.3 }); for (let k = 0; k < 6; k++) { const q = k / 6 * TAU; rig.strut(b, [Math.sin(q) * 0.43, Math.cos(q) * 0.43, -2.1], [Math.sin(q) * 0.43, Math.cos(q) * 0.43, 2.1], 0.016, M.dark, 6); }
    for (const z of [-1.4, 1.4]) { rig.block(b, 1.1, 0.2, 0.18, P.sleeper, [0, -0.54, z], null, 0.02); rig.block(b, 0.18, 0.38, 0.9, P.sleeper, [-0.36, -0.83, z], null, 0.02); rig.block(b, 0.18, 0.38, 0.9, P.sleeper, [0.36, -0.83, z], null, 0.02); }
    const h = at(x + 1.75, 0.34, 1.5); h.rotation.set(0, 0.5, 0); rig.cyl(h, R, R, 0.5, 34, M.drum, [0, 0, 0], null, { open: true, inner: true }); rig.cyl(h, R + 0.12, R + 0.12, 0.07, 34, M.dark, [0, -0.27, 0], null, {}); rig.cyl(h, R + 0.12, R + 0.12, 0.07, 34, M.dark, [0, 0.26, 0], null, { open: true, inner: true }); rig.box(h, 1.0, 0.44, 0.03, M.drum, [0, 0, 0]); }
  return rig;
}

/** THE DOSING HOUSE: an open shed over four agitated tanks and a filter press, its bund, its drums and its safety shower. */
export function buildDosingHouse(ctx) {
  const rig = new Works(ctx, 'dosing-house', 47), { g, M, K, P } = rig, hx = 4.8, hz = 4.9;
  for (const x of [-hx, 0, hx]) for (const z of [-hz, hz]) rig.column(g, x, z, z < 0 ? 6.4 : 5.3, 0.22, M.plate, X);
  for (const z of [-hz, hz]) rig.ibeam(g, [-hx, z < 0 ? 6.3 : 5.2, z], [hx, z < 0 ? 6.3 : 5.2, z], 0.26, 0.14, M.plate, UP); for (const x of [-hx, 0, hx]) rig.ibeam(g, [x, 6.55, -hz - 0.5], [x, 5.35, hz + 0.5], 0.24, 0.14, M.plate, UP);
  for (const z of [-4, -2, 0, 2, 4]) rig.channel(g, [-hx - 0.4, 6.05 - z * 0.12, z], [hx + 0.4, 6.05 - z * 0.12, z], 0.12, 0.05, M.dark, UP); for (let i = 0; i < 9; i++) if (i !== 6) rig.box(g, 1.15, 0.03, 11.2, P.roof, [-4.7 + i * 1.175, 6.16, 0], [0.12, 0, 0]);
  for (let i = 0; i < 8; i++) if (i !== 3) rig.box(g, 1.18, 3.4, 0.03, P.sheet, [-4.15 + i * 1.19, 4.4, -hz - 0.16]);
  // Bund and four tanks on it: dished bottoms on legs, a walk between them, agitators through the lids.
  for (const [w, d, x, z] of [[9, 0.2, 0, -4.35], [6.0, 0.2, 1.5, -0.65], [0.2, 3.9, 4.4, -2.5], [0.2, 3.9, -4.4, -2.5]]) rig.block(g, w, 0.62, d, P.concrete, [x, 0.12, z], null, 0.02);
  [-3.3, -1.1, 1.1, 3.3].forEach((x, i) => { const R = 0.92, m = [M.plate, P.plastic, M.drum, P.plastic][i], h = torispherical(R); rig.cyl(g, R, R, 2.0, 36, m, [x, 1.95, -2.5]); rig.lathe(g, h.pts, 30, m, [x, 0.95, -2.5], [Math.PI, 0, 0], `toris${R}`); for (let k = 0; k < 4; k++) { const p = polar(R - 0.08, k * TAU / 4 + 0.78); rig.angle(g, [x + p.x, -0.05, -2.5 + p.z], [x + p.x, 1.5, -2.5 + p.z], 0.1, M.dark, X); } rig.cyl(g, R + 0.05, R + 0.05, 0.05, 36, M.dark, [x, 2.97, -2.5]); rig.block(g, 0.4, 0.4, 0.34, P.green, [x, 3.3, -2.5], null, 0.04); rig.motor(g, [x, 3.5, -2.5], { L: 0.5, r: 0.13 }).rotation.z = Math.PI / 2; for (const e of [-1, 1]) rig.channel(g, [x - R, 3.06, -2.5 + e * 0.2], [x + R, 3.06, -2.5 + e * 0.2], 0.12, 0.05, M.dark, UP); for (const y of [1.3, 2.1, 2.8]) rig.hoop(g, R + 0.004, y, 0.012, M.dark, 40, 4).position.set(x, y, -2.5); rig.pipe(g, [[x + 0.3, 3.0, -3.0], [x + 0.3, 4.3, -3.0], [x + 0.3, 4.3, -4.2]], 0.05, M.pipe, { bend: 0.15, radial: 8 }); rig.sign(g, ['LIME', 'SODA', 'ACID', 'ALUM'][i], [x, 2.35, -2.5 + R + 0.012], { w: 0.5, h: 0.2 }); });
  rig.pipe(g, [[-4.2, 4.3, -4.2], [6.4, 4.3, -4.2]], 0.07, M.pipe, {});
  // The filter press: thirty plates hung between two bars, the end block and its ram.
  { const f = new THREE.Group(); f.position.set(0.2, 0, 2.2); g.add(f); for (const e of [-1, 1]) rig.strut(f, [-2.6, 1.25, e * 0.62], [2.4, 1.25, e * 0.62], 0.055, P.bright, 10); for (const x of [-2.6, 1.6]) { rig.block(f, 0.26, 1.5, 1.4, P.blue, [x, 1.15, 0], null, 0.05); for (const e of [-0.5, 0.5]) rig.block(f, 0.3, 0.5, 0.2, P.concrete, [x, 0.2, e]); } rig.ram(f, [2.5, 1.15, 0], [1.6, 1.15, 0], 0.16, 0.3); for (let k = 0; k < 28; k++) { const x = -2.4 + k * 0.105 + (k > 17 ? 0.75 + (k - 18) * 0.03 : 0); rig.block(f, 0.075, 1.02, 1.0, k % 2 ? P.white : P.plastic, [x, 1.12, 0], null, 0.012); for (const e of [-1, 1]) rig.box(f, 0.06, 0.07, 0.22, M.dark, [x, 1.32, e * 0.6]); rig.cyl(f, 0.022, 0.022, 0.12, 8, M.pipe, [x, 0.68, 0.55], [Math.PI / 2, 0, 0]); } rig.box(f, 3.6, 0.04, 0.3, M.plate, [-0.7, 0.5, 0.72], [0.3, 0, 0]); }
  // The safety shower at the corner.
  { const x = -4.1, z = 3.6; rig.pipe(g, [[x, -0.1, z], [x, 2.25, z], [x + 0.5, 2.25, z]], 0.03, P.green, { bend: 0.12, radial: 8 }); rig.lathe(g, [[0.03, 0.1], [0.16, 0.0], [0.15, -0.01], [0.001, -0.01]].map(a => new THREE.Vector2(...a)), 18, P.green, [x + 0.5, 2.15, z], null, 'rose'); rig.lathe(g, [[0.16, 0.06], [0.1, -0.02], [0.001, -0.03]].map(a => new THREE.Vector2(...a)), 18, P.bright, [x + 0.22, 1.05, z], null, 'eyebowl'); rig.strut(g, [x, 1.0, z], [x + 0.2, 1.0, z], 0.02, P.green, 6); rig.sign(g, 'SAFETY SHOWER', [x, 1.75, z + 0.035], { w: 0.42, h: 0.2, bg: '#3f6b52', fg: '#ece8da' }); }
  return rig;
}
