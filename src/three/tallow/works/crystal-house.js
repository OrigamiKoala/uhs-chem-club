/**
 * works/crystal-house.js — THE CRYSTALLISER HOUSE: the works' tallest thing, an open steel building of five floors with its plant standing through them.
 * Four bays by two, thirty metres high: two crystalliser bodies with their conical bottoms and steam chests, a vapour main the width of a door looping over the top
 * to a barometric condenser, cyclones, a bridge crane on the top floor, and a stair tower that zigzags up the end facing the yard.
 */
import * as THREE from 'three';
import { Works, UP, X, Z, TAU, polar } from './kit.js';
import { torispherical } from '../plant.js';

const XS = [-12, -6, 0, 6, 12], ZS = [-6, 0, 6], FL = [5.4, 10.6, 15.8, 21.0, 26.2], TOP = 31;

export function buildCrystalHouse(ctx) {
  const rig = new Works(ctx, 'crystalliser-house', 88), { g, M, K, P, rand } = rig;
  const BODIES = [[-6, 0.0, 2.35], [6, 0.0, 2.35]];
  /* ---- frame ---- */
  for (const x of XS) for (const z of ZS) {
    if (z === 0 && Math.abs(x) === 6) continue;               // a crystalliser stands where the middle column would
    rig.column(g, x, z, z === 0 ? FL[4] : TOP, 0.42, M.plate, X);
    for (const y of [9.2, 19.6]) for (const e of [-1, 1]) rig.box(g, 0.02, 0.9, 0.3, M.dark, [x + e * 0.225, y, z]);
  }
  for (const y of [...FL, TOP]) {
    for (const z of ZS) { if (z === 0 && y === TOP) continue; for (let i = 0; i < 4; i++) { if (z === 0 && (i === 0 || i === 1 || i === 2 || i === 3)) { const a = XS[i], b = XS[i + 1], hole = [a, b].find(v => Math.abs(v) === 6); rig.ibeam(g, [a === hole ? a + Math.sign(b - a) * 2.75 : a, y - 0.25, z], [b === hole ? b - Math.sign(b - a) * 2.75 : b, y - 0.25, z], 0.4, 0.2, M.plate, UP); } else rig.ibeam(g, [XS[i] + 0.21, y - 0.25, z], [XS[i + 1] - 0.21, y - 0.25, z], 0.4, 0.2, M.plate, UP); } }
    for (const x of XS) for (let i = 0; i < 2; i++) { if (Math.abs(x) === 6) { rig.ibeam(g, [x, y - 0.25, i ? 2.75 : -5.8], [x, y - 0.25, i ? 5.8 : -2.75], 0.4, 0.2, M.plate, UP); continue; } rig.ibeam(g, [x, y - 0.25, ZS[i] + 0.21], [x, y - 0.25, ZS[i + 1] - 0.21], 0.4, 0.2, M.plate, UP); }
  }
  // Wind bracing: the end bays of the long sides, and both ends, never across a way in at the ground.
  const lev = [0.4, ...FL, TOP];
  for (let k = 1; k < 6; k++) { for (const z of [-6, 6]) for (const [a, b] of [[-12, -6], [6, 12]]) if (!(k > 1 && z === 6 && rand() < 0.12)) rig.cross(g, [a + 0.25, lev[k] + 0.1, z], [b - 0.25, lev[k + 1] - 0.5, z], 0.11); for (const x of [-12, 12]) rig.cross(g, [x, lev[k] + 0.1, -5.75], [x, lev[k + 1] - 0.5, -0.25], 0.11, X); }
  /* ---- floors: grating on joists, round the vessels; panels lost ---- */
  FL.forEach((y, f) => {
    for (const [x0, x1] of [[-12, -6], [-6, 0], [0, 6], [6, 12]]) for (const [z0, z1] of [[-6, -2.75], [2.75, 6]]) rig.deck(g, x0, x1, z0, z1, y, { panel: 1.5, gone: rand() < 0.22 ? [Math.floor(rand() * 4)] : [] });
    for (const [x0, x1] of [[-12, -8.75], [-3.25, 0], [0, 3.25], [8.75, 12]]) rig.deck(g, x0, x1, -2.75, 2.75, y, { panel: 1.65 });
    // Toe rings round the openings, handrail round the floor (open where the stair lands).
    for (const [bx, bz, r] of BODIES) if (y > 6) { for (let k = 0; k < 4; k++) { const c = [[-2.75, -2.75], [2.75, -2.75], [2.75, 2.75], [-2.75, 2.75]], a = c[k], b = c[(k + 1) % 4]; rig.bar(g, [bx + a[0], y + 0.07, bz + a[1]], [bx + b[0], y + 0.07, bz + b[1]], 0.14, 0.01, M.dark, UP); } }
    rig.rail(g, [[-12, 5.9], [-12, -5.95], [12, -5.95], [12, 5.95], [-12, 5.95]], y, { span: 1.5 });

  });
  /* ---- the crystallisers: draft-tube bodies hung on lugs, cone below, steam chest beside ---- */
  BODIES.forEach(([x, z, r], b) => {
    const y0 = 11.6, y1 = 24.4, head = torispherical(r), v = new THREE.Group(); v.position.set(x, 0, z); g.add(v);
    rig.cyl(v, r, r, y1 - y0, 56, M.drum, [0, (y0 + y1) / 2, 0], null, { open: true });
    rig.lathe(v, head.pts, 48, M.drum, [0, y1, 0], null, `toris${r}`);
    rig.cyl(v, r, 0.42, 4.6, 48, M.drum, [0, y0 - 2.3, 0], null, { open: true });
    for (let y = y0; y <= y1 + 0.01; y += (y1 - y0) / 6) rig.hoop(v, r + 0.003, y, 0.016, M.pipe, 80, 4);
    for (const y of [y0 - 1.4, y0 - 2.9]) rig.hoop(v, 0.42 + (r - 0.42) * (1 - (y0 - y) / 4.6) + 0.01, y, 0.018, M.pipe, 60, 4);
    // Insulation over the middle, a few sheets gone.
    rig.cladding(v, { R: r, ya: 16.6, yb: 20.4, tierH: 1.9, missing: [[0, 2 + b * 5], [1, 2 + b * 5], [1, 3 + b * 5], [0, 9]], hang: [0, 4 + b * 5, 0.45] });
    for (let k = 0; k < 4; k++) { const s = rig.site(v, r, k * TAU / 4 + TAU / 8, FL[2]); rig.box(s, 0.7, 0.05, 0.9, M.dark, [0, 0.12, 0.4]); for (const e of [-1, 1]) rig.plate(s, [[0, 0.1], [0.85, 0.1], [0, 1.1]], 0.03, M.dark, [e * 0.26, 0, 0], [0, -Math.PI / 2, 0]); rig.ibeam(s, [-1.6, -0.02, 0.72], [1.6, -0.02, 0.72], 0.24, 0.18, M.plate, UP); }
    // Salt leg: valve, elbow, slurry line away to the ground floor.
    const leg = rig.frame(v, [0, y0 - 4.6, 0], [0, -1, 0], X); let e = rig.flange(leg, 0.42, 0.12); e = rig.valve(leg, 0.36, e);
    rig.pipe(v, [[0, y0 - 4.6 - e, 0], [0, 3.0, 0], [0, 3.0, b ? 3.6 : -3.6], [b ? -3 : 3, 3.0, b ? 3.6 : -3.6]], 0.24, M.pipe, { bend: 0.55, radial: 14 });
    // The steam chest: a tall exchanger outside the body, joined to it top and bottom by great elbows.
    const sx = b ? 3.95 : -3.95, sz = -1.5; rig.cyl(v, 0.85, 0.85, 8.2, 32, K.clad, [sx, 14.6, sz]); for (const yy of [10.4, 18.8]) { const f = rig.frame(v, [sx, yy, sz], [0, 1, 0], X); rig.flange(f, 0.72, 0, {}); }
    for (let yy = 11.3; yy < 18.6; yy += 1.2) rig.hoop(rig.site(v, 0, 0, 0), 0.86, yy, 0.012, M.pipe, 40, 3).position.set(sx, yy, sz);
    rig.pipe(v, [[sx, 18.8, sz], [sx, 20.9, sz], [Math.sign(sx) * (r - 0.3), 20.9, sz * 0.3]], 0.5, M.drum, { bend: 0.95, radial: 20 }); rig.pipe(v, [[sx, 10.4, sz], [sx, 9.0, sz], [Math.sign(sx) * 1.2, 9.0, sz * 0.3]], 0.42, M.drum, { bend: 0.8, radial: 18 });
    // Sight glasses in a line, a manway with its davit, gauges, a nameplate.
    const s = rig.site(v, r, 0.35, 0); for (let i = 0; i < 4; i++) { const f = rig.frame(s, [0, 22.0 - i * 0.9 + (i > 1 ? -5.6 : 0), 0], [0, 0, 1], UP); rig.cyl(f, 0.19, 0.19, 0.12, 20, M.dark, [0, 0.06, 0]); rig.cyl(f, 0.12, 0.12, 0.02, 18, P.glass, [0, 0.125, 0]); }
    rig.nozzle(v, polar(r, -0.55, FL[3] + 1.0), polar(1, -0.55), 0.3, 0.3, { blind: true });
    for (const a of [-0.15, 0.8]) rig.gauge(v, polar(r, a, FL[3] + 1.5), polar(1, a), { r: 0.11 });
    rig.sign(rig.site(v, r + 0.09, 0.05, 0), `C-${b + 1}`, [0, 17.6, 0.01], { w: 0.9, h: 0.42 });
  });
  /* ---- the vapour main: from both domes, over the roof, down to the condenser ---- */
  const yV = 28.6;
  for (const [x] of BODIES) { rig.pipe(g, [[x, 24.4 + 0.8, 0], [x, yV, 0], [x + 3, yV, 0]], 0.72, M.drum, { bend: 1.25, radial: 26 }); const f = rig.frame(g, [x, 26.9, 0], [0, 1, 0], X); rig.flange(f, 0.72, 0); }
  rig.pipe(g, [[-3.2, yV, 0], [14.6, yV, 0], [14.6, 24.6, 0]], 0.73, M.drum, { bend: 1.4, radial: 28 });
  for (const x of [-1, 3, 10.4]) { const f = rig.frame(g, [x, yV, 0], [1, 0, 0], UP); rig.flange(f, 0.73, 0); rig.hoop(rig.site(g, 0, 0, 0), 0.75, 0, 0.03, M.dark, 40, 4).position.set(0, 0, 0); g.children[g.children.length - 1].position.set(x + 0.8, yV, 0); g.children[g.children.length - 1].rotation.z = Math.PI / 2; }
  for (const x of [0.4, 9]) { for (const e of [-1, 1]) rig.angle(g, [x, FL[4], e * 0.9], [x, yV - 0.2, e * 0.82], 0.12, M.dark, X); rig.ibeam(g, [x, yV - 0.85, -1.1], [x, yV - 0.85, 1.1], 0.18, 0.14, M.dark, UP); }
  // The condenser stands off the east end on brackets, its tail pipe running down to a hot well.
  rig.lathe(g, [[0.35, -2.6], [1.25, -0.9], [1.25, 3.2], [0.74, 4.0]].map(a => new THREE.Vector2(...a)), 40, M.drum, [14.6, 21.0, 0], null, 'condenser'); for (const y of [20.1, 22.0, 24.2]) rig.hoop(rig.site(g, 0, 0, 0), 1.26, 0, 0.02, M.pipe, 60, 4).parent.position.set(14.6, y, 0);
  rig.pipe(g, [[14.6, 18.5, 0], [14.6, 1.2, 0]], 0.34, M.pipe, { radial: 18 }); for (const y of [6, 11.2, 16.4]) { rig.ibeam(g, [12.2, y, 0], [15.0, y, 0], 0.2, 0.14, M.plate, UP); rig.strut(g, [12.2, y - 1.6, 0], [14.2, y - 0.1, 0], 0.05, M.dark, 8); rig.hoop(rig.site(g, 0, 0, 0), 0.37, 0, 0.03, M.dark, 24, 4).parent.position.set(14.6, y + 0.15, 0); }
  rig.block(g, 2.2, 1.35, 2.2, P.concrete, [14.6, 0.5, 0], null, 0.05); rig.box(g, 1.7, 0.04, 1.7, K.grate, [14.6, 1.2, 0]);
  /* ---- hydrocyclones in a ring on the fourth floor, and the feed header ---- */
  { const c = new THREE.Group(); c.position.set(0, FL[2], 0); g.add(c); rig.cyl(c, 0.55, 0.55, 0.7, 24, M.plate, [0, 3.1, 0]); for (let k = 0; k < 8; k++) { const s = rig.site(c, 0.98, k / 8 * TAU, 0); rig.cyl(s, 0.14, 0.14, 0.4, 14, P.red, [0, 3.0, 0]); rig.cyl(s, 0.14, 0.035, 1.3, 14, P.red, [0, 2.15, 0]); rig.strut(s, [0, 3.05, 0], [0, 3.05, -0.5], 0.05, M.pipe, 8); } rig.lathe(c, [[1.35, 1.7], [1.35, 1.1], [0.2, 0.3], [0.2, -0.3]].map(a => new THREE.Vector2(...a)), 28, M.plate, [0, 0, 0], null, 'cyctub'); for (let k = 0; k < 4; k++) { const p = polar(1.38, k * TAU / 4 + 0.4); rig.angle(c, [p.x, 0, p.z], [p.x, 1.7, p.z], 0.08, M.dark, UP); } rig.pipe(c, [[0, 3.4, 0], [0, 4.2, 0], [0, 4.2, -5.2], [0, -8, -5.2]], 0.16, M.pipe, { bend: 0.4 }); }
  /* ---- ground floor: slurry pumps in a row, two thickeners ---- */
  for (const x of [-9.3, -4.2, 1.2, 6.6]) { const p = rig.pump(g, [x, 0, -4.0], { ry: Math.PI / 2, r: 0.12 }), d = rig.local(p.frame, p.discharge), s = rig.local(p.frame, p.suction); rig.pipe(g, [d, [d.x, 4.4, d.z], [d.x, 4.4, -5.4], [d.x + 2, 4.4, -5.4]], 0.1, M.pipe, { bend: 0.25 }); rig.pipe(g, [s, [s.x, s.y, s.z + 0.8], [s.x, 4.3, s.z + 0.8]], 0.12, M.pipe, { bend: 0.3 }); }
  for (const x of [-9, 9]) { rig.cyl(g, 1.7, 1.7, 2.6, 40, M.drum, [x, 1.55, 2.6], null, { open: true, inner: true }); rig.block(g, 3.9, 0.4, 3.9, P.concrete, [x, 0.08, 2.6]); rig.hoop(rig.site(g, 0, 0, 0), 1.72, 0, 0.05, M.dark, 60, 4).parent.position.set(x, 2.84, 2.6); rig.cyl(g, 1.66, 1.66, 0.02, 36, P.salt, [x, 2.5, 2.6]); rig.ibeam(g, [x - 1.9, 3.0, 2.6], [x + 1.9, 3.0, 2.6], 0.2, 0.14, M.dark, UP); rig.block(g, 0.5, 0.5, 0.5, P.green, [x, 3.35, 2.6]); rig.motor(g, [x, 3.62, 2.6], { L: 0.5, r: 0.14 }).rotation.z = Math.PI / 2; }
  /* ---- the stair tower on the yard side, floor to floor ---- */
  {
    const xs = -4.6, w = 0.9; let y = 0.05; const run = 4.2;
    for (let f = 0; f < 5; f++) {
      const y1 = FL[f], half = (y + y1) / 2;
      rig.flight(g, [xs, y, 7.0], 'x', half - y, { w, going: run / Math.round((half - y) / 0.19) });
      rig.deck(g, xs + run, xs + run + 1.1, 6.5, 8.5, half, { panel: 1.1, joist: 0.12 }); rig.rail(g, [[xs + run, 8.48], [xs + run + 1.08, 8.48], [xs + run + 1.08, 6.52], [xs + run, 6.52]], half);
      rig.flight(g, [xs + run, half, 8.0], '-x', y1 - half, { w, going: run / Math.round((y1 - half) / 0.19) });
      rig.deck(g, xs - 1.2, xs, 6.1, 8.5, y1, { panel: 1.2, joist: 0.12 }); rig.rail(g, [[xs, 8.48], [xs - 1.18, 8.48], [xs - 1.18, 6.1]], y1);
      y = y1;
    }
    for (const x of [xs - 1.15, xs + run + 1.05]) for (const z of [8.5]) { rig.footing(g, x, z, 0.16, 0.6); rig.ibeam(g, [x, 0.17, z], [x, FL[4] + 1.0, z], 0.22, 0.2, M.plate, X); for (const yy of FL) rig.angle(g, [x, yy - 0.5, 6], [x, yy - 0.5, 8.4], 0.1, M.dark, UP); }
    for (let k = 1; k < 5; k++) rig.cross(g, [xs - 1.05, FL[k - 1] + 0.1, 8.62], [xs + run + 0.95, FL[k] - 0.1, 8.62], 0.08);
  }
  /* ---- the top: crane rails, the bridge, its hook, a roof with holes in it ---- */
  for (const z of [-5.6, 5.6]) { rig.ibeam(g, [-12, TOP - 1.3, z], [12, TOP - 1.3, z], 0.4, 0.22, P.yellow, UP); rig.box(g, 24, 0.07, 0.07, P.bright, [0, TOP - 1.07, z]); }
  { const bx = -9.6; for (const e of [-0.5, 0.5]) rig.ibeam(g, [bx + e, TOP - 0.82, -5.6], [bx + e, TOP - 0.82, 5.6], 0.4, 0.2, P.yellow, UP); for (const z of [-5.6, 5.6]) rig.block(g, 2.0, 0.26, 0.3, P.yellow, [bx, TOP - 0.94, z]); rig.block(g, 1.2, 0.5, 1.2, P.yellow, [bx, TOP - 0.4, 3.6]); rig.cyl(g, 0.24, 0.24, 0.9, 18, M.dark, [bx, TOP - 0.45, 3.6], [0, 0, Math.PI / 2]); for (const e of [-0.12, 0.12]) rig.strut(g, [bx + e, TOP - 0.6, 3.6], [bx + e, FL[4] + 1.6, 3.6], 0.012, K.wire, 5); rig.block(g, 0.3, 0.45, 0.22, P.yellow, [bx, FL[4] + 1.4, 3.6]); rig.mesh(g, rig.geo('hook', () => new THREE.TorusGeometry(0.13, 0.035, 8, 18, 4.4)), M.dark, [bx, FL[4] + 1.02, 3.6], [0, 0, 2.2]); }
  for (let i = 0; i < 16; i++) for (const e of [-1, 1]) { if ([3, 9, 10].includes(i) && e > 0 || i === 12 && e < 0) continue; rig.box(g, 1.52, 0.03, 6.75, P.roof, [-11.4 + i * 1.52, TOP + 0.62, e * 3.32], [e * 0.13, 0, (rand() - 0.5) * 0.01]); }
  for (const x of XS) for (const e of [-1, 1]) rig.ibeam(g, [x, TOP + 0.02, e * 6.5], [x, TOP + 0.9, 0], 0.24, 0.14, M.plate, UP); for (const z of [-5, -3.2, -1.4, 1.4, 3.2, 5]) rig.channel(g, [-12.2, TOP + 0.9 - Math.abs(z) * 0.135 - 0.08, z], [12.2, TOP + 0.9 - Math.abs(z) * 0.135 - 0.08, z], 0.12, 0.05, M.dark, UP);
  /* ---- sheeting left on the north and part of the west: windbreaks, streaked ---- */
  for (let i = 0; i < 16; i++) for (let k = 2; k < 5; k++) if (!((i * 7 + k * 5) % 6 === 0 || (k === 4 && i > 9))) rig.box(g, 1.48, FL[k] - FL[k - 1] - 0.1, 0.03, rand() < 0.2 ? P.rustSheet : P.sheet, [-11.25 + i * 1.5, (FL[k] + FL[k - 1]) / 2, -6.32]);
  for (let i = 0; i < 5; i++) if (i !== 2) rig.box(g, 0.03, 5.1, 1.18, P.sheet, [-12.3, (FL[3] + FL[4]) / 2, -5.4 + i * 1.2]);
  /* ---- the riser: seven pipes up the front in a rack, elbows at every floor ---- */
  for (let i = 0; i < 6; i++) { const x = 3.6 + i * 0.42, r = [0.16, 0.11, 0.13, 0.08, 0.1, 0.06][i], y = FL[1 + (i % 4)] + 1.4; rig.pipe(g, [[x, 0.4, 6.75], [x, y, 6.75], [x, y, 4.2]], r, i % 3 === 1 ? K.clad : M.pipe, { bend: r * 3, radial: 12 }); const f = rig.frame(g, [x, 1.1, 6.75], [0, 1, 0], Z); rig.valve(f, r, 0); }
  for (const y of FL) { rig.channel(g, [3.3, y - 0.3, 6.5], [6.1, y - 0.3, 6.5], 0.14, 0.06, M.dark, UP); }
  rig.block(g, 3.0, 0.5, 0.6, P.concrete, [4.7, 0.12, 6.75]);
  // Lamps under each floor's edge.
  FL.forEach(y => { for (const x of [-9, 0, 9]) { rig.strut(g, [x, y - 0.45, 5.9], [x, y - 0.75, 6.3], 0.016, M.dark, 5); rig.block(g, 0.34, 0.12, 0.2, P.white, [x, y - 0.8, 6.35], [0.3, 0, 0], 0.02); } });
  rig.sign(g, 'CRYSTALLISER HOUSE', [9, 3.6, 6.24], { w: 3.4, h: 0.5 }); rig.box(g, 3.5, 0.6, 0.03, M.dark, [9, 3.6, 6.21]);
  return rig;
}
