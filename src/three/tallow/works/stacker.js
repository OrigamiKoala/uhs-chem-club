/**
 * works/stacker.js — THE STACKER and the ridge it lays: a slewing, luffing belt boom on a rail-borne portal, thirty metres from boom tip to ballast box. A mast
 * and stays carry the boom, a counterweight arm balances it, the driver's cab hangs under the slewing deck, and the long ridge of harvested salt under the boom
 * is the thing it is for.
 */
import * as THREE from 'three';
import { Works, V, UP, X, TAU, patch } from './kit.js';
import { fbm2 } from '../../erebus/noise.js';

export function buildStacker(ctx) {
  const rig = new Works(ctx, 'stacker', 51), { g, M, K, P, rand } = rig;
  const G = 3.0;                       // half the rail gauge: rails at z = ±G
  /* ---- the track: rails on sleepers, spiked, with stops at the ends ---- */
  const xa = -21.5, xb = 19.5;
  for (const e of [-1, 1]) {
    for (const [w, h, y] of [[0.15, 0.022, 0.151], [0.022, 0.13, 0.225], [0.078, 0.045, 0.305]]) rig.box(g, xb - xa, h, w, h === 0.045 ? P.bright : M.dark, [(xa + xb) / 2, y, e * G]);
    for (let x = xa + 0.4; x < xb; x += 0.82) {
      rig.block(g, 0.24, 0.2, 1.5, P.sleeper, [x + (rand() - 0.5) * 0.06, 0.04, e * G], [0, (rand() - 0.5) * 0.05, 0], 0.02);
      for (const q of [-1, 1]) rig.box(g, 0.1, 0.03, 0.06, M.dark, [x, 0.165, e * G + q * 0.095]);
    }
    for (const x of [xa + 0.3, xb - 0.3]) { rig.block(g, 0.5, 1.3, 0.8, P.concrete, [x, 0.45, e * G], null, 0.04); rig.cyl(g, 0.12, 0.12, 0.2, 14, K.rubber, [x + Math.sign(-x) * 0.33, 0.78, e * G], [0, 0, Math.PI / 2]); }
  }
  /* ---- bogies: eight wheels in balance beams, two of them driven ---- */
  const cx = -2, base = 3.6;
  for (const e of [-1, 1]) for (const s of [-1, 1]) {
    const x = cx + s * base, z = e * G;
    for (const q of [-1, 1]) {
      const wx = x + q * 0.62;
      rig.cyl(g, 0.3, 0.3, 0.1, 28, P.bright, [wx, 0.63, z], [Math.PI / 2, 0, 0]);
      rig.cyl(g, 0.35, 0.35, 0.025, 28, M.dark, [wx, 0.63, z - e * 0.07], [Math.PI / 2, 0, 0]);
      rig.cyl(g, 0.08, 0.08, 0.42, 12, M.dark, [wx, 0.63, z], [Math.PI / 2, 0, 0]);
      for (const f of [-1, 1]) rig.block(g, 0.26, 0.26, 0.05, M.dark, [wx, 0.63, z + f * 0.2], null, 0.02);
    }
    for (const f of [-1, 1]) rig.plate(g, [[-0.95, 0.5], [0.95, 0.5], [0.95, 0.8], [0.35, 1.25], [-0.35, 1.25], [-0.95, 0.8]], 0.04, P.yellow, [x, 0, z + f * 0.17]);
    rig.cyl(g, 0.13, 0.13, 0.5, 16, M.dark, [x, 1.1, z], [Math.PI / 2, 0, 0]);
    if (s > 0) { rig.motor(g, [x + 0.62, 0.63, z + e * 0.62], { ry: -e * Math.PI / 2, L: 0.5, r: 0.13 }); rig.block(g, 0.34, 0.4, 0.32, P.yellow, [x + 0.62, 0.66, z + e * 0.4], null, 0.03); }
    // Rail clamps, screwed down for the wind.
    for (const f of [-1, 1]) rig.box(g, 0.12, 0.4, 0.04, M.dark, [x - s * 1.2, 0.4, z + f * 0.08]); rig.strut(g, [x - s * 1.2, 0.6, z], [x - s * 1.2, 1.15, z], 0.03, P.bright, 8);
  }
  /* ---- the portal: box legs to a ring girder ---- */
  const yR = 5.0;
  for (const e of [-1, 1]) for (const s of [-1, 1]) {
    const a = V(cx + s * base, 1.2, e * G), b = V(cx + s * 1.5, yR - 0.25, e * 1.5);
    rig.bar(g, a, b, 0.46, 0.46, P.yellow, X); rig.bar(g, a, b, 0.5, 0.1, M.dark, X);
    rig.block(g, 0.7, 0.24, 0.7, M.dark, [a.x, 1.28, a.z]);
  }
  for (const e of [-1, 1]) { rig.bar(g, [cx - base, 1.55, e * G], [cx + base, 1.55, e * G], 0.36, 0.3, P.yellow, UP); rig.angle(g, [cx - base * 0.8, 2.3, e * (G - 0.25)], [cx + base * 0.72, 2.6, e * (G - 0.3)], 0.1, M.dark, UP); }
  rig.cyl(g, 2.15, 2.15, 0.55, 44, P.yellow, [cx, yR, 0], null, { open: true, inner: true });
  rig.cyl(g, 2.3, 2.3, 0.05, 44, P.yellow, [cx, yR - 0.27, 0]); rig.cyl(g, 2.3, 2.3, 0.05, 44, P.yellow, [cx, yR + 0.27, 0]);
  { const web = new THREE.Group(); web.position.set(cx, yR, 0); g.add(web); for (let k = 0; k < 28; k++) rig.box(rig.site(web, 2.22, k / 28 * TAU, 0), 0.02, 0.5, 0.14, P.yellow, [0, 0, 0]); }
  // The slewing ring: rack teeth outside, rollers over it.
  rig.cyl(g, 1.95, 1.95, 0.2, 44, M.dark, [cx, yR + 0.4, 0]);
  { const ring = new THREE.Group(); ring.position.set(cx, yR + 0.4, 0); g.add(ring); for (let k = 0; k < 72; k++) rig.box(rig.site(ring, 1.99, k / 72 * TAU, 0), 0.085, 0.18, 0.08, M.dark, [0, 0, 0]); }
  // The way up the portal.
  rig.flight(g, [cx + base + 1.75, 0.1, 3.0 - 0.02 + 1.2], '-x', yR - 0.1, { w: 0.8 });
  rig.deck(g, cx - 2.6, cx + 0.5, 2.5, 4.7, yR + 0.02, { panel: 1.5 }); rig.rail(g, [[cx - 2.6, 4.65], [cx - 2.6, 2.6]], yR + 0.02); rig.rail(g, [[cx - 2.6, 4.68], [cx + 0.4, 4.68]], yR + 0.02);

  /* ---- everything above the ring turns with it ---- */
  const top = new THREE.Group(); top.position.set(cx, yR + 0.5, 0); top.rotation.y = 2.02; g.add(top);   // +x of `top` is the boom
  rig.deck(top, -4.2, 2.6, -2.0, 2.0, 0.42, { panel: 1.13, joist: 0.3 });
  rig.rail(top, [[2.6, 1.95], [-4.2, 1.95], [-4.2, -1.95], [2.6, -1.95]], 0.42);
  for (const e of [-1, 1]) rig.ibeam(top, [-4.2, 0.18, e * 1.1], [2.8, 0.18, e * 1.1], 0.36, 0.2, P.yellow, UP);
  // Machinery house: chamfered, louvred, a door, its roof handrailed by nothing at all.
  rig.block(top, 2.6, 2.1, 2.5, P.yellow, [-2.7, 1.5, 0], null, 0.08); rig.block(top, 2.8, 0.1, 2.7, P.roof, [-2.7, 2.6, 0], null, 0.03);
  for (let i = 0; i < 8; i++) for (const e of [-1, 1]) rig.box(top, 1.0, 0.02, 0.07, M.dark, [-3.1, 1.1 + i * 0.12, e * 1.27], [e * 0.6, 0, 0]);
  rig.box(top, 0.7, 1.7, 0.04, M.plate, [-1.95, 1.32, 1.26]); rig.cyl(top, 0.02, 0.02, 0.16, 6, P.bright, [-1.7, 1.3, 1.31]); rig.cyl(top, 0.09, 0.09, 0.9, 12, M.dark, [-3.4, 3.05, 0.6]);
  // The mast, a braced A over the boom's hinge.
  const head = V(-0.4, 10.6, 0);
  for (const e of [-1, 1]) {
    rig.bar(top, [0.9, 0.4, e * 1.25], [head.x + 0.2, head.y, e * 0.45], 0.34, 0.3, P.yellow, X); rig.bar(top, [-1.2, 0.4, e * 1.25], [head.x - 0.2, head.y, e * 0.45], 0.3, 0.26, P.yellow, X);
    for (let i = 1; i < 5; i++) { const u = i / 5, y = 0.4 + (head.y - 0.4) * u, w = 1.25 + (0.45 - 1.25) * u; rig.angle(top, [0.9 - 1.1 * u, y, e * w], [-1.2 + 0.6 * u, y, e * w], 0.09, M.dark, UP); }
  }
  for (let i = 1; i <= 5; i++) { const u = i / 5, y = 0.4 + (head.y - 0.4) * u, w = 1.25 + (0.45 - 1.25) * u, u0 = (i - 1) / 5, y0 = 0.4 + (head.y - 0.4) * u0, w0 = 1.25 - 0.8 * u0; rig.angle(top, [0.9 - 1.1 * u, y, -w], [0.9 - 1.1 * u, y, w], 0.09, M.dark, UP); if (i > 1) rig.angle(top, [0.9 - 1.1 * u0, y0, -w0], [0.9 - 1.1 * u, y, w], 0.08, M.dark, X); }
  rig.ladder(top, { base: [-1.75, 2.65, 0], a: -Math.PI / 2, height: 7.4, ext: 0.5, standoff: 0.4 });
  for (const e of [-1, 1]) { rig.cyl(top, 0.36, 0.36, 0.08, 24, M.dark, [head.x, head.y, e * 0.3], [Math.PI / 2, 0, 0]); rig.cyl(top, 0.26, 0.26, 0.1, 24, P.bright, [head.x, head.y, e * 0.3], [Math.PI / 2, 0, 0]); }
  rig.strut(top, [head.x, head.y, -0.7], [head.x, head.y, 0.7], 0.07, M.dark, 10); rig.strut(top, [head.x, head.y, 0], [head.x, head.y + 1.8, 0], 0.03, M.pipe, 6);

  /* ---- the boom: an open truss with the belt down its middle ---- */
  const L = 19.5, lift = 0.23, hinge = V(1.7, 1.0, 0), tip = V(hinge.x + L * Math.cos(lift), hinge.y + L * Math.sin(lift), 0);
  const boom = rig.gallery(top, hinge, tip, { w: 1.7, h: 1.25, panel: 1.5 });
  for (const e of [-1, 1]) rig.box(boom, 0.03, 0.12, L, P.yellow, [e * 0.98, 0, L / 2]);
  for (const e of [-1, 1]) rig.cyl(top, 0.17, 0.17, 0.26, 16, M.dark, [hinge.x, hinge.y, e * 1.0], [Math.PI / 2, 0, 0]);
  // A walk and rail down the boom's side, stays to the mast, the tip's pulley, hood and skirt.
  rig.box(boom, 0.6, 0.03, L - 1, K.grate, [-1.25, 0.05, L / 2]);
  for (let i = 0; i <= 12; i++) rig.strut(boom, [-1.52, 0.05, 0.5 + i * (L - 1) / 12], [-1.52, 1.1, 0.5 + i * (L - 1) / 12], 0.02, K.rail, 5);
  for (const y of [0.58, 1.1]) rig.strut(boom, [-1.52, y, 0.5], [-1.52, y, L - 0.5], 0.02, K.rail, 6);
  for (const e of [-1, 1]) for (const u of [0.42, 0.9]) {
    const q = hinge.clone().lerp(tip, u); q.y += 1.35; q.z = e * 0.85;
    rig.strut(top, [head.x, head.y, e * 0.42], q, 0.034, M.pipe, 7);
    const f = rig.frame(top, q, V(head.x, head.y, e * 0.42).sub(q), UP); rig.cyl(f, 0.06, 0.06, 0.5, 8, M.dark, [0, 0.5, 0]); rig.box(f, 0.03, 0.3, 0.16, M.dark, [0, 0.1, 0]);
  }
  rig.cyl(boom, 0.3, 0.3, 1.1, 22, K.rubber, [0.27, 0.6, L + 0.1], [0, 0, Math.PI / 2]);
  rig.cyl(boom, 0.62, 0.62, 1.2, 18, P.yellow, [0.27, 0.62, L + 0.12], [0, 0, Math.PI / 2], { open: true, t0: -0.35, tl: 2.5, inner: true });
  for (const e of [-1, 1]) rig.cyl(boom, 0.62, 0.62, 0.025, 18, P.yellow, [0.27 + e * 0.6, 0.62, L + 0.12], [0, 0, Math.PI / 2], { t0: -0.35, tl: 2.5 });
  rig.motor(boom, [0.95, 0.6, L + 0.1], { L: 0.55, r: 0.15 });
  { const e = rig.local(boom, [0.27, 0.2, L + 0.6]); rig.cyl(g, 0.42, 0.34, 1.7, 14, K.rubber, [e.x, e.y - 0.75, e.z], null, { open: true }); g.userData.spout = e.toArray(); }
  /* ---- the counterweight arm ---- */
  rig.lattice(top, [-3.6, 0.9, -0.9], [-10.8, 2.2, -0.9], { w: 0.5, h: 0.9, bays: 6, chord: 0.05 }); rig.lattice(top, [-3.6, 0.9, 0.9], [-10.8, 2.2, 0.9], { w: 0.5, h: 0.9, bays: 6, chord: 0.05 });
  for (let i = 0; i < 5; i++) rig.block(top, 0.42, 1.5, 2.1, P.concrete, [-8.9 - i * 0.45, 1.25 + i * 0.075, 0], [0, 0, -0.18], 0.04);
  for (const z of [-1.2, 1.2]) rig.bar(top, [-8.5, 0.1, z], [-11.1, 0.55, z], 0.14, 0.1, P.yellow, UP);
  for (const e of [-1, 1]) rig.strut(top, [head.x, head.y, e * 0.42], [-10.4, 2.75, e * 0.9], 0.04, M.pipe, 7);
  /* ---- the driver's cab, hung out where the pile can be seen ---- */
  {
    const c = new THREE.Group(); c.position.set(2.4, -0.75, -2.35); top.add(c);
    for (const [x, z] of [[-0.75, -0.7], [0.75, -0.7], [-0.75, 0.7], [0.75, 0.7]]) rig.bar(c, [x, -0.95, z], [x + (x > 0 ? -0.12 : 0), 1.05, z], 0.08, 0.08, P.yellow, X);
    rig.block(c, 1.62, 0.6, 1.5, P.yellow, [0, -0.7, 0], null, 0.05); rig.block(c, 1.75, 0.12, 1.66, P.yellow, [-0.05, 1.08, 0], null, 0.04);
    rig.box(c, 0.02, 1.4, 1.32, P.glass, [0.7, 0.33, 0], [0, 0, 0.06]); for (const e of [-1, 1]) rig.box(c, 1.36, 1.4, 0.02, P.glass, [-0.03, 0.33, e * 0.7]);
    rig.box(c, 0.04, 1.42, 1.4, P.yellow, [-0.76, 0.32, 0]);
    for (const z of [-0.6, 0.6]) rig.ibeam(c, [-1.2, 1.32, z], [0.8, 1.32, z], 0.16, 0.1, M.dark, UP); rig.ibeam(c, [-0.4, 1.4, -0.6], [-0.4, 1.4, 2.0], 0.16, 0.1, M.dark, UP); rig.ibeam(c, [0.4, 1.4, -0.6], [0.4, 1.4, 2.0], 0.16, 0.1, M.dark, UP);
  }
  // The trailing cable in its drum, and the cable laid beside the rail.
  rig.cyl(g, 0.85, 0.85, 0.05, 30, P.red, [cx - base - 0.4, 2.6, G + 0.15], [Math.PI / 2, 0, 0]); rig.cyl(g, 0.85, 0.85, 0.05, 30, P.red, [cx - base - 0.4, 2.6, G + 0.6], [Math.PI / 2, 0, 0]); rig.cyl(g, 0.62, 0.62, 0.42, 30, K.rubber, [cx - base - 0.4, 2.6, G + 0.375], [Math.PI / 2, 0, 0]);
  rig.bar(g, [cx - base - 0.4, 1.4, G + 0.05], [cx - base - 0.4, 2.7, G + 0.05], 0.14, 0.1, P.yellow, X);
  rig.pipe(g, [[cx - base - 1.02, 2.6, G + 0.375], [cx - base - 1.05, 0.1, G + 0.4], [cx - base - 4, 0.06, G + 0.7], [xa + 1, 0.06, G + 0.6]], 0.035, K.rubber, { bend: 0.5, radial: 6 });
  rig.sign(top, 'ST-1', [-2.7, 1.9, 1.262], { w: 0.9, h: 0.4 });
  return rig;
}

/** The ridge: a long pile laid by a moving spout, so its crest is a row of low peaks and its flanks are cut by slides. Origin on the ground at its middle. */
export function buildRidge(ctx) {
  const rig = new Works(ctx, 'salt-ridge', 5), { g, P } = rig, L = 39, W = 17.4;
  const nx = ctx.t4 ? 150 : 70, nz = ctx.t4 ? 58 : 28;
  const geo = patch((u, v) => {
    const x = (u - 0.5) * L, z = (v - 0.5) * W, end = Math.max(0, Math.abs(x) - (L / 2 - W / 2)), d = Math.hypot(end, z) / (W / 2);
    const peak = 0.86 + 0.1 * Math.abs(Math.sin(x * 0.62)) + 0.08 * fbm2(x * 0.2 + 4, 3.3, 3), cut = 1.25 * Math.exp(-(((x - 12 + z * 0.12) / 2.6) ** 2)) * Math.max(0, z / (W / 2)) ** 1.5;
    const slide = Math.pow(Math.abs(Math.sin(x * 1.25 + 2.4 * fbm2(x * 0.35, z * 0.22 + 9, 3) + Math.sin(z) * 0.3)), 5) * 0.045 * (0.4 + fbm2(x * 0.3 + 7, 2, 2)) * Math.sin(Math.PI * Math.min(1, d)), foot = Math.exp(-(((d - 0.97) / 0.09) ** 2)) * 0.03;
    const h = 6.0 * peak * Math.max(0, 1 - d - slide * 1.6 + (fbm2(x * 0.9, z * 0.9, 3) - 0.5) * 0.05) + foot * 6 - cut * 2.2;
    return [x, d >= 1 ? -0.3 : Math.max(-0.02, h), z];
  }, nx, nz, L, W, true);
  // Beyond the pile's own outline the grid folds under the pan, out of sight.
  rig.mesh(g, rig.own(geo), P.salt);
  rig.lumps(g, 70, () => { const a = rig.rand() * TAU; return [Math.sin(a) * (L / 2 - 1.2) * (0.5 + rig.rand() * 0.5), Math.sign(Math.cos(a)) * (W / 2 - 0.5 + rig.rand() * 0.9)]; }, 0.05, 0.5);
  return rig;
}
