/**
 * cinderhalo/stations.js — The six hosts: a shielded concrete cell in each small crater, each with its Learn bench built in.
 *
 * THE HOST FRAME. Origin on the ground under the middle of the plate; +z is the front (toward the player and the door), +x to the player's right. The cell is
 * `CELL` in `site-plan.js`: 12.4 by 12.4 m inside, its back wall 5.4 m behind the plate and its front wall 7 m in front, so there is air on both sides of the
 * lean-in camera and behind the player. Nothing stands in the bay envelope (`bayBoxes()`): machinery is behind the plate (z < -2.2), to the sides (|x| > 2.9)
 * and above 4.6 m.
 *
 * THE WAY IN IS A DOG-LEG. The inner door is in the front wall to one side (`mirror`); in front of it a roofed vestibule runs along the wall and opens at its
 * far end, so a player turns twice to reach the plate and no straight line runs from the crater floor to it. That is how a shielded room is entered: radiation
 * travels in straight lines, and the turns are thick concrete.
 *
 * NO TWO CELLS ARE ALIKE:
 *   1 drum store        a barrel vault on precast ribs; ore drums strapped on pallets in two tiers of racking; the weighing bay; an extract duct
 *   2 shield cell       a slab on steel beams; a wall of lead bricks with a yellow lead-glass window and two master-slave arms over a hot cell's tray
 *   3 target hall       a stepped roof, high at the back; a beamline on its magnets through the back wall to a target in its shielding, vacuum pumps beside it
 *   4 separation hall   the tallest, trussed; centrifuge columns in ranks down each side, their feed and product headers overhead, a gallery round the back
 *   5 cask vault        a low wide vault on deep beams; ranks of vented storage casks on a raised slab, a gantry hoist over them, louvred air slots
 *   6 pool hall         a monitor roof of old glazing; a tiled pool with fuel in its racks under the water, a bridge on rails over it
 *
 * TWO GROUPS. The shell and what stands outside it are always drawn; what is in the room is `inside`, drawn only when the eye is at the cell's door or through
 * it (`showRooms`), because the way in turns twice and nobody can see it from anywhere else. The bench is its own.
 *
 * ONLY LAMPS ARE LIT. A cell's lamps are marks pooled by the world; nothing here owns a light. Every cell and vestibule is inside one of the world's cover
 * boxes (`coverBoxes()`), so the sun and sky do not light it.
 *
 * @returns {{ group, inside, bench, benchLocal, colliders }} colliders in the host frame: `{ lx, lz, hw, hd }` boxes or `{ lx, lz, r }` discs
 */

import * as THREE from 'three';
import { buildBayBench } from '../bench-bay.js';
import { HOST_PLAN, CELL } from './site-plan.js';
import { Plant, Q, PI } from './build.js';

/** The work lamp over a plate: near-white, so a grey neutron reads grey and a rust proton rust (the amber lamps alone turned both rust). */
const WORK_LAMP = 0xfff1de, CELL_LAMP = 0xf2c48a;
const { inner: IN, wall: WT, door: DOOR, vest: V } = CELL;
const X0 = IN.x0 - WT, X1 = IN.x1 + WT, Z0 = IN.z0 - WT, Z1 = IN.z1 + WT;

/** The bench, with what sits on it before it is used: a counter in its case, its tube on a lead stand, a cable between them. */
function bench(ctx, { plate, skin }) {
  const { M } = ctx;
  return buildBayBench(ctx, {
    skin, plate, mats: { top: M.benchTop, dark: M.darkSteel, tray: M.tread }, tagStyle: { fg: '#1a1e24', bg: '#cfd4dc' },
    dormant(group, { height: y }) {
      const F = new Plant(ctx, 9);
      F.box('case', 1.1, 0.46, 0.42, -0.4, y + 0.26, -0.2, 0, 0, 0, 0.02); F.box('caseDark', 0.98, 0.34, 0.012, -0.4, y + 0.27, 0.014, 0, 0, 0, 0); for (const s of [-1, 1]) { F.box('darkSteel', 0.03, 0.42, 0.05, -0.4 + s * 0.53, y + 0.26, 0.03, 0, 0, 0, 0.006); F.tube('bright', [-0.4 + s * 0.53, y + 0.14, 0.09], [-0.4 + s * 0.53, y + 0.4, 0.09], 0.009, 6); }
      F.cyl('paintWhite', 0.1, 0.1, 0.02, 24, -0.66, y + 0.3, 0.026, PI / 2); F.ring('bright', 0.1, 0.009, -0.66, y + 0.3, 0.034, 0, 0, 24, 5); F.box('caseDark', 0.005, 0.075, 0.004, -0.64, y + 0.32, 0.04, 0, 0, -0.6, 0); for (let i = 0; i < 6; i++) F.box('glassDark', 0.058, 0.1, 0.01, -0.44 + i * 0.066, y + 0.36, 0.024, 0, 0, 0, 0); for (let i = 0; i < 4; i++) { F.cyl('castIron', 0.024, 0.028, 0.03, 14, -0.42 + i * 0.1, y + 0.2, 0.034, PI / 2); }
      F.box('lead', 0.34, 0.08, 0.34, 0.62, y + 0.07, 0.05, 0, 0, 0, 0.008); for (const s of [-1, 1]) F.box('leadPlain', 0.09, 0.16, 0.3, 0.62 + s * 0.12, y + 0.19, 0.05, 0, 0, 0, 0.008); F.tube('stainless', [0.4, y + 0.3, 0.05], [0.84, y + 0.3, 0.05], 0.05, 16); F.tube('brass', [0.84, y + 0.3, 0.05], [0.89, y + 0.3, 0.05], 0.036, 12);
      F.rope('cable', [0.4, y + 0.3, 0.05], [0.16, y + 0.12, 0.03], 0.09, 0.009); F.put('clip', 1.12, y + 0.005, 0.2, 0.5);
      F.finish(group, 'dormant');
    }
  });
}

/** A box collider over the host-frame rectangle x0..x1, z0..z1. */
const coll = (x0, x1, z0, z1) => ({ lx: (x0 + x1) / 2, lz: (z0 + z1) / 2, hw: Math.abs(x1 - x0) / 2, hd: Math.abs(z1 - z0) / 2 });

function start(w, siteId, name, seed) {
  const { ctx } = w, plan = HOST_PLAN[siteId], g = new THREE.Group(), inside = new THREE.Group(); g.name = name; inside.name = `${name}-room`; inside.userData.noMerge = inside.userData.room = true; g.add(inside);
  const F = new Plant(ctx, seed), I = new Plant(ctx, seed + 50); F.sink = new Plant(ctx, seed + 80); const b = bench(ctx, plan); g.add(b.group);
  return { ctx, F, I, g, inside, bench: b, plan, m: plan.mirror, colliders: [{ lx: 0, lz: 0, hw: 2.4, hd: 0.65 }] };
}
/** A lamp in the room: a caged lantern on a conduit drop, its feed along the soffit to the wall; `hood` a spun shade over it. */
function lamp(h, x, y, z, { intensity = 9, distance = 14, drop = 0.7, color = CELL_LAMP, forge = h.I, hood = true, feed = true } = {}) {
  forge.lamp(h.g, x, y, z, { intensity, distance, w: 0.13, h: 0.2 }); Object.assign(h.g.children.at(-1).userData.lamp, { color, decay: 1.7 });
  for (let i = 0; i < 6; i++) { const a = i * PI / 3, c = Math.cos(a), s = Math.sin(a); forge.tube('darkSteel', [x + c * 0.095, y + 0.13, z + s * 0.095], [x + c * 0.08, y - 0.15, z + s * 0.08], 0.005, 4); } forge.ring('darkSteel', 0.088, 0.006, x, y - 0.03, z, PI / 2, 0, 14, 4); forge.cyl('darkSteel', 0.08, 0.08, 0.01, 12, x, y - 0.155, z);
  if (hood) forge.lathe('paintGreen', [[0.03, 0.16], [0.11, 0.15], [0.262, 0.09], [0.27, 0.10], [0.12, 0.17], [0.08, 0.24], [0.03, 0.26]], x, y, z, 24); forge.cyl('castIron', 0.045, 0.06, 0.12, 12, x, y + 0.28, z);
  forge.tube('galv', [x, y + 0.3, z], [x, y + drop, z], 0.014, 6); if (!feed) return; const wx = x < 0 ? IN.x0 + 0.03 : IN.x1 - 0.03; forge.tube('galv', [x, y + drop, z], [wx, y + drop, z], 0.012, 6); forge.tube('galv', [wx, y + drop, z], [wx, 1.5, z], 0.012, 6);
}

/** Poured concrete over x0..x1, y0..y1, z0..z1 in lifts, a shallow joint between them and a row of tie holes in each: how a wall this thick is made. `ties` lists the faces that show: 'x-', 'x+', 'z-', 'z+'. */
function poured(F, key, x0, x1, y0, y1, z0, z1, ties = '', lift = 1.55) {
  const n = Math.max(1, Math.round((y1 - y0) / lift)), d = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const a = y0 + i * d, b = a + d; F.span(key, x0, x1, a, b, z0, z1, 0.016);
    for (const f of ties.match(/[xz][+-]/g) || []) { const ax = f[0], s = f[1] === '+' ? 1 : -1, lo = ax === 'x' ? z0 : x0, hi = ax === 'x' ? z1 : x1, k = Math.round((hi - lo) / 1.5); if (hi - lo < 1.4) continue; for (let j = 0; j < k; j++) for (const y of [a + d * 0.24, a + d * 0.76]) { const u = lo + (j + 0.5) * (hi - lo) / k, at = (ax === 'x' ? (s > 0 ? x1 : x0) : (s > 0 ? z1 : z0)) + s * 0.001; if (ax === 'x') F.cyl('caseDark', 0.026, 0.026, 0.006, 8, at, y, u, 0, 0, PI / 2); else F.cyl('caseDark', 0.026, 0.026, 0.006, 8, u, y, at, PI / 2); } }
  }
}
/** A steel-framed louvre in a wall whose face is at z (looking along `s`), or at x when `ax` is 'x'. */
function louvre(F, x, y, z, w, hh, turn, key = 'galv') { F.at(x, y, z, turn, () => { F.box('caseDark', w, hh, 0.02, 0, 0, 0.012, 0, 0, 0, 0); for (const s of [-1, 1]) { F.box(key, 0.06, hh + 0.12, 0.08, s * (w / 2 + 0.03), 0, 0.04, 0, 0, 0, 0.005); F.box(key, w + 0.12, 0.06, 0.08, 0, s * (hh / 2 + 0.03), 0.04, 0, 0, 0, 0.005); } const n = Math.round(hh / 0.09); for (let i = 0; i < n; i++) F.box(key, w, 0.08, 0.008, 0, -hh / 2 + (i + 0.5) * hh / n, 0.045, 0.7, 0, 0, 0); }); }
/** A rectangular duct through axis-aligned points, `a` by `b` across, flanged every 1.2 m. */
function duct(F, pts, a = 0.5, b = 0.4, key = 'galv') { for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1], L = Math.hypot(...p.map((v, k) => q[k] - v)); F.along(p, q, () => { F.box(key, a, b, L + (i ? b * 0.98 : 0), 0, 0, L / 2 - (i ? b * 0.24 : 0), 0, 0, 0, 0.01); const n = Math.max(1, Math.round(L / 1.2)); for (let k = 0; k <= n; k++) F.box(key, a + 0.07, b + 0.07, 0.03, 0, 0, Math.min(L - 0.02, Math.max(0.02, k * L / n)), 0, 0, 0, 0.004); }); } }
/** A cable tray along x at (y, z) against a wall, its brackets and the cables lying in it. */
function cables(F, x0, x1, y, z, wall, n = 5) { Q.tray(F, x0, x1, y, z, 0.36); for (let i = 0; i < n; i++) F.tube(i % 3 ? 'cable' : 'rubber', [x0, y - 0.01 + (i % 2) * 0.014, z - 0.13 + i * 0.06], [x1, y - 0.01 + (i % 2) * 0.014, z - 0.12 + i * 0.058], 0.017, 6); for (let x = x0 + 0.4; x < x1; x += 1.6) F.tube('galv', [x, y - 0.05, z], [x, y - 0.05, wall], 0.018, 5); }
/** The same along z, at (x, y). */
const cablesZ = (F, z0, z1, x, y, wall, n = 5) => F.at(0, 0, 0, -PI / 2, () => cables(F, z0, z1, y, -x, -wall, n));
/** A control cubicle against the wall behind it, `turn` facing into the room: doors, meters, switches, a plinth, a vent. */
function cubicle(F, x, z, turn, { w = 0.8, hh = 2.05, d = 0.55, n = 1, key = 'paintGrey' } = {}) {
  F.at(x, 0, z, turn, () => { for (let i = 0; i < n; i++) { const cx = (i - (n - 1) / 2) * w; F.box('darkSteel', w - 0.02, 0.1, d - 0.06, cx, 0.07, 0, 0, 0, 0, 0); F.box(key, w - 0.008, hh - 0.12, d, cx, 0.12 + (hh - 0.12) / 2, 0, 0, 0, 0, 0.012); F.box(key, w - 0.07, hh - 0.24, 0.018, cx, 0.12 + (hh - 0.12) / 2, d / 2 + 0.006, 0, 0, 0, 0.006); F.box('bright', 0.02, 0.16, 0.035, cx + w * 0.38, 1.06, d / 2 + 0.03, 0, 0, 0, 0.005);
    for (let k = 0; k < 2; k++) { F.box('caseDark', 0.17, 0.15, 0.03, cx - 0.12 + k * 0.23, hh - 0.36, d / 2 + 0.02, 0, 0, 0, 0.006); F.box('paintWhite', 0.13, 0.085, 0.004, cx - 0.12 + k * 0.23, hh - 0.345, d / 2 + 0.037, 0, 0, 0, 0); F.box('caseDark', 0.003, 0.07, 0.003, cx - 0.12 + k * 0.23, hh - 0.35, d / 2 + 0.041, 0, 0, 0.5 - k * 0.9, 0); } for (let k = 0; k < 4; k++) F.cyl(['paintRed', 'paintGreen', 'castIron', 'castIron'][k], 0.021, 0.024, 0.035, 12, cx - 0.17 + k * 0.1, hh - 0.62, d / 2 + 0.03, PI / 2); for (let k = 0; k < 6; k++) F.box('caseDark', w * 0.55, 0.012, 0.006, cx, 0.3 + k * 0.035, d / 2 + 0.016, 0, 0, 0, 0); } });
}

/**
 * The cell's shell: floor, back, sides, the front wall with its inner door, and the vestibule with its opening at its far end, all of poured concrete `WT`
 * thick. `roofY` is the height of the walls (the roof is each cell's own). Pushes the walls' colliders.
 */
function shell(h, { roofY = CELL.roof, key = 'concrete', vest = 'concreteDark', door = 'paintYellow' } = {}) {
  const { F, I, m } = h, d0 = Math.min(DOOR.x0 * m, DOOR.x1 * m), d1 = Math.max(DOOR.x0 * m, DOOR.x1 * m), VR = CELL.vestRoof, out = m > 0 ? 'x+' : 'x-';
  F.sunk('span', 'concreteFloor', X0 + 0.02, X1 - 0.02, -0.3, 0.02, Z0 + 0.02, V.z1 + WT - 0.02, 0); for (const s of [-1, 1]) F.sunk('span', 'concreteDark', s * (X1 - 0.02), s * (X1 + 0.16), -0.5, 0.16, Z0 - 0.16, Z1 - 0.02, 0.02); F.sunk('span', 'concreteDark', X0 - 0.02, X1 + 0.02, -0.5, 0.16, Z0 - 0.16, Z0 + 0.02, 0.02);
  poured(F, key, X0, X1, 0, roofY, Z0, IN.z0, 'z-z+'); poured(F, key, X0, IN.x0, 0, roofY, IN.z0, IN.z1, 'x-x+'); poured(F, key, IN.x1, X1, 0, roofY, IN.z0, IN.z1, 'x-x+');
  poured(F, key, X0, d0, 0, roofY, IN.z1, Z1, 'z-z+'); poured(F, key, d1, X1, 0, roofY, IN.z1, Z1, 'z-z+'); F.span(key, d0, d1, 2.9, roofY, IN.z1, Z1, 0.016);
  h.colliders.push(coll(X0, X1, Z0, IN.z0 + 0.05), coll(X0, IN.x0 + 0.05, IN.z0, IN.z1), coll(IN.x1 - 0.05, X1, IN.z0, IN.z1), coll(X0, d0, IN.z1 - 0.05, Z1), coll(d1, X1, IN.z1 - 0.05, Z1));
  // The vestibule: its far wall along the front, its closed end by the room, its roof; open at its far end.
  const near = m * (V.x0 - WT), far = m * V.x1, lo = Math.min(near, far), hi = Math.max(near, far), n0 = Math.min(m * V.x0, near), n1 = Math.max(m * V.x0, near);
  poured(F, vest, lo, hi, 0, VR, V.z1, V.z1 + WT, `z-z+${out}`); poured(F, vest, n0, n1, 0, VR, Z1, V.z1, 'x-x+'); F.span(vest, lo, hi, VR, VR + 0.45, Z1, V.z1 + WT, 0.03); F.span(vest, lo - 0.06, hi + 0.06, VR + 0.45, VR + 0.6, V.z1 + WT - 0.24, V.z1 + WT + 0.06, 0.02); F.span(vest, far - 0.24 * m, far + 0.06 * m, VR + 0.45, VR + 0.6, Z1, V.z1 + WT - 0.24, 0.02);
  h.colliders.push(coll(lo, hi, V.z1 - 0.05, V.z1 + WT), coll(n0, n1, Z1, V.z1));
  lamp(h, (V.x0 + V.x1) / 2 * m, VR - 0.75, (V.z0 + V.z1) / 2, { intensity: 6, distance: 9, drop: 0.7, forge: F, feed: false });
  // Steel: angles round the opening and the inner door, the threshold plates, the slot the shield door ran in and the door itself, parked beside it.
  const fx = far - m * 0.04; for (const z of [Z1 + 0.05, V.z1 - 0.05]) F.span('darkSteel', fx - 0.06, fx + 0.06, 0, VR, z - 0.05, z + 0.05, 0.004); F.span('darkSteel', fx - 0.06, fx + 0.06, VR - 0.1, VR, Z1, V.z1, 0.004); F.span('tread', fx - 0.3, fx + 0.3, 0, 0.03, Z1 + 0.1, V.z1 - 0.1, 0);
  for (const x of [d0 + 0.03, d1 - 0.03]) F.span('darkSteel', x - 0.03, x + 0.03, 0, 2.9, IN.z1 - 0.02, Z1 + 0.02, 0.004); F.span('darkSteel', d0, d1, 2.84, 2.9, IN.z1 - 0.02, Z1 + 0.02, 0.004); F.span('tread', d0, d1, 0, 0.03, IN.z1, Z1, 0);
  const p0 = m < 0 ? d1 + 0.12 : d0 - 3.12, p1 = p0 + 3.0, zc = IN.z1 - 0.24; I.span(door, p0, p1, 0.08, 2.95, zc - 0.16, zc + 0.16, 0.02); for (const y of [0.55, 1.5, 2.45]) I.span(door, p0 + 0.04, p1 - 0.04, y - 0.06, y + 0.06, zc - 0.24, zc - 0.15, 0.008); for (const x of [p0 + 0.35, (p0 + p1) / 2, p1 - 0.35]) I.span(door, x - 0.05, x + 0.05, 0.12, 2.9, zc - 0.22, zc - 0.15, 0.008);
  for (let i = 0; i < 11; i++) I.box('caseDark', 0.11, 0.24, 0.004, p0 + 0.2 + i * 0.26, 0.24, zc - 0.163, 0, 0, 0.6, 0); I.ring('bright', 0.17, 0.02, (p0 + p1) / 2 + 0.55, 1.28, zc - 0.32, 0, 0, 22, 6); I.tube('bright', [(p0 + p1) / 2 + 0.55, 1.28, zc - 0.16], [(p0 + p1) / 2 + 0.55, 1.28, zc - 0.32], 0.025, 8); for (const a of [0, PI / 2]) I.box('bright', 0.32, 0.022, 0.022, (p0 + p1) / 2 + 0.55, 1.28, zc - 0.32, 0, 0, a, 0.004);
  const r0 = Math.min(p0, d0) - 0.1, r1 = Math.max(p1, d1) + 0.1; I.iBeam('girder', [r0, 3.24, zc], [r1, 3.24, zc], 0.24, 0.16); for (const x of [p0 + 0.5, p1 - 0.5]) { I.box('darkSteel', 0.34, 0.3, 0.08, x, 3.0, zc - 0.13, 0, 0, 0, 0.01); for (const s of [-1, 1]) I.cyl('castIron', 0.08, 0.08, 0.06, 16, x + s * 0.1, 3.14, zc - 0.1, PI / 2); } for (let x = r0 + 0.4; x < r1; x += 1.3) I.box('darkSteel', 0.12, 0.2, 0.34, x, 3.36, IN.z1 - 0.14, 0, 0, 0, 0.01);
  h.colliders.push(coll(p0 - 0.05, p1 + 0.05, zc - 0.34, IN.z1));
  // Over the opening: a hood, a lamp on a bracket, a horn; and by it a frame of contamination monitors.
  F.span('sheet', far - m * 0.1, far + m * 0.9, VR + 0.2, VR + 0.24, Z1 - 0.1, V.z1 + 0.2, 0); for (const z of [Z1 + 0.1, V.z1 - 0.1]) F.tube('darkSteel', [far, VR + 0.62, z], [far + m * 0.85, VR + 0.23, z], 0.02, 6);
  I.put('cabinet', near + m * 0.0 + m * 1.34, 0.02, V.z1 - 0.3, PI); I.put('mask', near + m * 1.9, 0.5, V.z1 - 0.18, PI); I.put('boots', near + m * 2.3, 0.02, V.z1 - 0.24, PI + 0.3); I.put('extinguisher', far - m * 0.7, 0.55, V.z1 - 0.2, PI);
  // Painted lines worn into the floor, a drain, a kick of dark paint round the room and its wiring.
  for (const [a, b, c, d] of [[-2.8, 2.8, 1.32, 1.4], [-2.8, -2.72, -1.2, 1.32], [2.72, 2.8, -1.2, 1.32]]) I.span('paintYellow', a, b, 0.02, 0.024, c, d, 0); I.span('darkSteel', -0.28, 0.28, 0.02, 0.026, 3.8, 4.36, 0); for (let i = 0; i < 6; i++) I.span('caseDark', -0.22, 0.22, 0.026, 0.028, 3.86 + i * 0.08, 3.9 + i * 0.08, 0);
  I.at(0, 0, 0, 0, () => { for (const x of [IN.x0 + 0.02, IN.x1 - 0.02]) for (const y of [2.62, 2.68, 2.74]) I.tube('galv', [x, y, IN.z0 + 0.1], [x, y, IN.z1 - 0.7], 0.014, 5); });
}
/** A slab over the whole cell at `y`, `t` thick, and a coping round it. */
const slab = (h, y, t, key = 'concreteDark') => h.F.span(key, X0, X1, y, y + t, Z0, Z1, 0.03);
function coping(h, y, key = 'concrete') { const run = (a, b, ax, z0, z1) => { const n = Math.max(1, Math.round((b - a) / 2.4)); for (let i = 0; i < n; i++) { const s = a + (b - a) * i / n + 0.006, e = a + (b - a) * (i + 1) / n - 0.006; if (ax) h.F.span(key, s, e, y, y + 0.22, z0, z1, 0.02); else h.F.span(key, z0, z1, y, y + 0.22, s, e, 0.02); } }; run(X0 - 0.05, X1 + 0.05, 1, Z0 - 0.05, Z0 + 0.31); run(X0 - 0.05, X1 + 0.05, 1, Z1 - 0.31, Z1 + 0.05); run(Z0 + 0.31, Z1 - 0.31, 0, X0 - 0.05, X0 + 0.31); run(Z0 + 0.31, Z1 - 0.31, 0, X1 - 0.31, X1 + 0.05); }
/** A round filter housing on legs on a roof at y: the air out of a room like this goes through it before it goes anywhere. */
function filter(F, x, y, z, turn = 0) { F.at(x, y, z, turn, () => { Q.hvessel(F, 'cladding', 0, 1.1, 0, 0.55, 1.8, { seg: 26 }); for (const s of [-1, 1]) { F.box('darkSteel', 0.12, 0.62, 0.8, s * 0.6, 0.32, 0, 0, 0, 0, 0.01); Q.band(F, 'galv', s * 0.62, 0, 0, 0.01, 0.01, 0.01, 6); F.turned(s * 0.92, 1.1, 0, 0, 0, PI / 2, () => F.ring('darkSteel', 0.58, 0.03, 0, 0, 0, PI / 2, 0, 28, 5)); } Q.gauge(F, [0, 1.63, 0], [0, 0, 1], 0.14); F.cyl('cladding', 0.2, 0.2, 0.5, 18, 0.35, 1.85, 0); Q.flange(F, [0.35, 2.08, 0], [0, 1, 0], 0.2); }); }
/** A fan and its stack on a roof at y, ducted from (dx, dz). */
function fan(F, x, y, z, hh = 3.2) { F.box('darkSteel', 1.2, 0.14, 0.9, x, y + 0.07, z, 0, 0, 0, 0.01); F.cyl('paintGrey', 0.44, 0.44, 0.42, 26, x, y + 0.62, z, PI / 2); F.box('paintGrey', 0.4, 0.4, 0.4, x - 0.24, y + 0.94, z, 0, 0, 0, 0.01); Q.motor(F, x + 0.05, y + 0.62, z + 0.5, 0.17, 0.5); F.cyl('galv', 0.2, 0.2, hh, 20, x - 0.24, y + 1.1 + hh / 2, z); for (let k = 1; k <= hh / 1.1; k++) F.ring('galv', 0.205, 0.018, x - 0.24, y + 1.1 + k * 1.1, z, PI / 2, 0, 20, 5); F.lathe('galv', [[0.2, 0], [0.34, 0.12], [0.34, 0.2], [0.2, 0.06]], x - 0.24, y + 1.1 + hh, z, 20); F.lathe('galv', [[0.02, 0.46], [0.4, 0.33], [0.42, 0.34], [0.02, 0.5]], x - 0.24, y + 1.1 + hh, z, 20); for (const a of [0.5, 2.6, 4.7]) F.tube('darkSteel', [x - 0.24, y + 1.1 + hh * 0.75, z], [x - 0.24 + Math.cos(a) * 1.4, y, z + Math.sin(a) * 1.4], 0.008, 4); }
/** A guard rail round a flat roof, and the ladder up to it on the side away from the way in. */
function roofRail(h, y) { const i = 0.2; h.F.railing('rail', [[X0 + i, y, Z0 + i], [X1 - i, y, Z0 + i], [X1 - i, y, Z1 - i], [X0 + i, y, Z1 - i], [X0 + i, y, Z0 + i]], { h: 1.05, step: 1.7, toe: true }); }
function roofLadder(h, y, z = 3.6) { const s = -h.m; h.F.at(s * X1, 0, z, s * PI / 2, () => { h.F.ladder('rail', [0, 2.45, 0.24], [0, y + 1.1, 0.24], 0.46, 0.022); for (let k = 0; k < 4; k++) for (const q of [-1, 1]) h.F.tube('rail', [q * 0.23, 2.8 + k * (y - 3) / 3, 0], [q * 0.23, 2.8 + k * (y - 3) / 3, 0.24], 0.016, 5); for (let k = 0; k < (y - 2.4) / 0.8; k++) { const Y = 3.1 + k * 0.8; if (Y > y + 1.1) break; let p = null; for (let i = 0; i <= 8; i++) { const a = i / 8 * PI, q = [Math.cos(a) * 0.36, Y, 0.24 + Math.sin(a) * 0.62]; if (p) h.F.beam('rail', p, q, 0.006, 0.05); p = q; } } }); }
/** A warning plate on a wall: a yellow square with the three blades of the radiation sign on it. */
export function trefoil(F, x, y, z, turn, s = 0.6) {
  F.at(x, y, z, turn, () => { F.box('darkSteel', s + 0.05, s + 0.05, 0.02, 0, 0, 0.012, 0, 0, 0, 0.004); F.box('paintYellow', s, s, 0.008, 0, 0, 0.026, 0, 0, 0, 0); F.cyl('caseDark', s * 0.07, s * 0.07, 0.006, 20, 0, 0, 0.032, PI / 2); for (let k = 0; k < 3; k++) { const a = PI / 2 + k * PI * 2 / 3 + PI, r0 = s * 0.11, r1 = s * 0.40, P = []; for (let i = 0; i <= 8; i++) P.push([Math.cos(a - PI / 6 + i / 8 * PI / 3) * r1, Math.sin(a - PI / 6 + i / 8 * PI / 3) * r1]); for (let i = 8; i >= 0; i--) P.push([Math.cos(a - PI / 6 + i / 8 * PI / 3) * r0, Math.sin(a - PI / 6 + i / 8 * PI / 3) * r0]); F.prism('caseDark', P, 0.004, g => g.translate(0, 0, 0.03)); } });
}
/**
 * What is bolted to the outside: services along the vestibule's front, a worn band of the cell's own colour, warning plates, floodlights on brackets, a hose reel,
 * ducts from the front wall down to the vestibule's roof and what has been left lying there; and on the side away from the way in either a stair to the roof or a
 * rack of pipes. `band` a paint; `stair` the roof it climbs to.
 */
function outside(h, roofY, { band = 'paintYellow', stair = 0, ducts = true } = {}) {
  const { F, m } = h, VR = CELL.vestRoof + 0.45, zf = V.z1 + WT, lo = Math.min(m * (V.x0 - WT), m * V.x1), hi = Math.max(m * (V.x0 - WT), m * V.x1), s = -m, X = x => m * x;
  F.span(band, lo + 0.02, hi - 0.02, 1.02, 1.34, zf, zf + 0.004, 0); F.span(band, Math.min(s * 0.5, s * (X1 - 0.02)), Math.max(s * 0.5, s * (X1 - 0.02)), 1.02, 1.34, Z1, Z1 + 0.004, 0); for (const z of [[Z0 + 0.1, Z1 - 0.05]]) for (const k of [-1, 1]) F.span(band, k * X1, k * (X1 + 0.004), 1.02, 1.34, z[0], z[1], 0);
  trefoil(F, X(V.x1 - 0.75), 2.05, zf, 0, 0.62); trefoil(F, s * 3.4, 2.6, Z1, 0, 0.8);
  // Conduits along the front, a junction box where each comes down, the switch cabinet they start at.
  for (let i = 0; i < 4; i++) { const y = 2.86 + i * 0.075; F.tube('galv', [lo + 0.1, y, zf + 0.045], [hi - 0.1, y, zf + 0.045], 0.022, 7); } for (let x = lo + 0.5; x < hi; x += 1.15) F.box('galv', 0.05, 0.36, 0.03, x, 2.97, zf + 0.012, 0, 0, 0, 0);
  for (const [u, key] of [[1.4, 'paintGrey'], [3.6, 'case']]) { const x = X(u); F.box(key, 0.62, 0.86, 0.22, x, 1.62, zf + 0.115, 0, 0, 0, 0.012); F.box(key, 0.54, 0.78, 0.014, x, 1.62, zf + 0.232, 0, 0, 0, 0.004); F.box('bright', 0.02, 0.12, 0.03, x + 0.2, 1.6, zf + 0.25, 0, 0, 0, 0.004); for (const k of [-0.12, 0.12]) F.tube('galv', [x + k, 2.05, zf + 0.06], [x + k, 2.86, zf + 0.06], 0.02, 7); F.put('fuses', x + 0.62, 1.35, zf + 0.21, 0); }
  { const x = X(5.2); F.box('paintRed', 0.74, 0.82, 0.24, x, 1.5, zf + 0.125, 0, 0, 0, 0.012); F.cyl('paintRed', 0.31, 0.31, 0.03, 28, x, 1.5, zf + 0.262, PI / 2); F.ring('rubber', 0.22, 0.035, x, 1.5, zf + 0.285, 0, 0, 26, 8); F.cyl('brass', 0.03, 0.045, 0.16, 12, x + 0.2, 1.16, zf + 0.29); F.pipe('paintRed', [[x - 0.26, 1.92, zf + 0.07], [x - 0.26, VR - 0.1, zf + 0.07]], 0.04, { every: 1.2 }); }
  // Two floodlights leaning out over the front, a lamp over the way in, a wall of louvre above the vestibule.
  for (const u of [1.0, 6.4]) { const x = X(u); F.tube('darkSteel', [x, VR + 0.1, zf - 0.1], [x, VR + 0.55, zf + 0.5], 0.028, 7); F.turned(x, VR + 0.55, zf + 0.56, 0.7, 0, 0, () => { F.box('darkSteel', 0.42, 0.3, 0.16, 0, 0, 0, 0, 0, 0, 0.02); F.box('pane', 0.36, 0.24, 0.01, 0, 0, 0.083, 0, 0, 0, 0); for (let i = 0; i < 6; i++) F.box('darkSteel', 0.4, 0.02, 0.05, 0, -0.12 + i * 0.048, -0.1, 0, 0, 0, 0); }); }
  if (ducts) { const x0 = X(2.4), x1 = X(4.0), y = Math.min(roofY - 0.45, 4.9); if (y > VR + 0.4) { louvre(F, X(5.8), (VR + roofY) / 2, Z1, 1.3, Math.min(0.8, roofY - VR - 0.4), 0); duct(F, [[x0, roofY + 0.5, Z1 + 0.32], [x0, VR + 0.05, Z1 + 0.32]], 0.5, 0.42); F.box('galv', 0.74, 0.16, 0.66, x0, VR + 0.08, Z1 + 0.32, 0, 0, 0, 0.01); duct(F, [[x1, roofY + 0.3, Z1 + 0.28], [x1, VR + 0.05, Z1 + 0.28]], 0.34, 0.34); } }
  F.put('sack', X(6.3), VR, 10.4, 0.4); F.put('sack', X(6.2), VR + 0.16, 10.5, 1.2); F.put('sack', X(5.8), VR, 10.7, 0.9); F.put('tyre', X(1.3), VR, 9.6, 0.3); F.put('box', X(1.1), VR, 10.8, 1.3);
  // The far side.
  if (stair) {
    const x = s * (X1 + 0.62), run = 9.2, z0 = Z0 + 0.4, mid = z0 + run / 2, W = 0.95; F.stair([x, 0, z0], [x, stair / 2, mid - 0.55], W, { rails: 'lr' }); F.grating('steel', [x, stair / 2, mid - 0.6], [x, stair / 2, mid + 0.6], W + 0.1); F.stair([x, stair / 2, mid + 0.55], [x, stair, z0 + run], W, { rails: 'lr' }); F.grating('steel', [x, stair, z0 + run - 0.05], [x, stair, z0 + run + 1.3], W + 0.1); F.railing('rail', [[x + s * 0.5, stair / 2, mid - 0.6], [x + s * 0.5, stair / 2, mid + 0.6]], { step: 1.2 }); F.railing('rail', [[x + s * 0.5, stair, z0 + run], [x + s * 0.5, stair, z0 + run + 1.3], [x - s * 0.5, stair, z0 + run + 1.3]], { step: 1.3 });
    for (const [z, y] of [[mid - 0.5, stair / 2], [mid + 0.5, stair / 2], [z0 + run + 0.1, stair], [z0 + run + 1.2, stair]]) { F.iBeam('girder', [x + s * 0.5, 0, z], [x + s * 0.5, y - 0.1, z], 0.14, 0.14); F.iBeam('girder', [x + s * 0.55, y - 0.14, z], [s * X1, y - 0.14, z], 0.14, 0.1); F.foot('concreteDark', 0.4, 0.4, 0.4, x + s * 0.5, -0.12, z); }
    h.colliders.push(coll(s * X1, s * (X1 + 1.24), z0 - 0.1, z0 + run + 1.4));
  } else {
    // Pipes on brackets above a head, dropping into the wall: steam, water, drain, cable.
    const top = Math.min(roofY - 0.5, 4.6); [[0.16, 'jacket', 0.3, 2.9], [0.09, 'pipeGrey', 0.24, 3.34], [0.09, 'paintRed', 0.24, 3.62], [0.12, 'rusted', 0.28, 3.98]].forEach(([r, k, d, y], i) => { if (y > top + 0.2) return; const x = s * (X1 + d); if (k === 'jacket') F.lagged([[x, y, Z0 + 0.3], [x, y, Z1 - 0.8 - i * 0.7]], r); else F.pipe(k, [[x, y, Z0 + 0.3], [x, y, Z1 - 0.8 - i * 0.7]], r, { every: 2.6 }); F.pipe(k === 'jacket' ? 'galv' : k, [[x, y, Z1 - 0.8 - i * 0.7], [s * (X1 - 0.1), y, Z1 - 0.8 - i * 0.7]], r * 0.9, { every: 9 }); });
    for (let z = Z0 + 0.8; z < Z1 - 1; z += 2.1) { F.beam('darkSteel', [s * X1, 2.66, z], [s * (X1 + 0.5), 2.66, z], 0.07, 0.07); F.beam('darkSteel', [s * (X1 + 0.46), 2.66, z], [s * (X1 + 0.46), top - 0.3, z], 0.06, 0.06); F.beam('darkSteel', [s * X1, top - 0.32, z], [s * (X1 + 0.5), top - 0.32, z], 0.07, 0.07); }
    for (const z of [-3.4, 3.0]) { F.box('paintGrey', 0.2, 0.7, 0.5, s * (X1 + 0.1), 1.6, z, 0, 0, 0, 0.012); F.tube('galv', [s * (X1 + 0.05), 1.95, z], [s * (X1 + 0.05), 2.66, z], 0.022, 7); }
  }
}
const done = h => {
  lamp(h, 1.55, 3.5, 1.2, { color: WORK_LAMP, intensity: 20, distance: 9, drop: 0.8 });
  h.F.finish(h.g, h.g.name); h.F.sink.finish(h.g, `${h.g.name}-base`, { phys: 'ground' }); h.I.finish(h.inside, h.inside.name);
  return { group: h.g, inside: h.inside, bench: h.bench, benchLocal: [0, 0, 0], colliders: h.colliders };
};

/* ------------------------------------------------------------------------ 1: the drum store */
export function buildDrumStore(w) {
  const h = start(w, 'site-1', 'drum-store', 201), { F, I } = h; shell(h, { roofY: 4.6, door: 'paintYellow' });
  // The barrel vault: an arc of concrete, a roof of old sheet laid over it on battens, precast ribs under it, its gable ends filled.
  const R = 12, rise = R - Math.sqrt(R * R - 7.2 * 7.2), cy = 4.6 - (R - rise), half = Math.asin(7.2 / R), n = 18, at = (a, r) => [Math.sin(a) * r, cy + Math.cos(a) * r], arc = (ra, rb, k) => { const o = [], q = []; for (let i = 0; i <= n; i++) { const a = -k + i / n * 2 * k; o.push(at(a, ra)); q.unshift(at(a, rb)); } return [...o, ...q]; };
  for (let k = 0; k < n; k += 3) { const A = i => -half + i / n * 2 * half, I4 = [0, 1, 2, 3].map(i => A(k + i)); F.prism('concrete', [...I4.map(a => at(a, R)), ...I4.reverse().map(a => at(a, R - 0.28))], Z1 - Z0 - 0.1, g => g.translate(0, 0, Z0 + 0.05)); } for (const z of [Z0, IN.z1]) F.prism('concrete', [[-7.2, 4.6], ...Array.from({ length: n + 1 }, (_, i) => at(-half + i / n * 2 * half, R - 0.02)), [7.2, 4.6]], WT, g => g.translate(0, 0, z));
  for (const z of [Z0 - 0.08, Z1 - 0.22]) F.prism('concreteDark', arc(R + 0.16, R - 0.3, half + 0.01), 0.3, g => g.translate(0, 0, z));
  for (let i = 0; i < 22; i++) { const a0 = -half + 0.02 + i / 22 * (2 * half - 0.04), a1 = a0 + (2 * half - 0.04) / 22; for (let j = 0; j < 5; j++) { if (F.r() < 0.05) continue; const z0 = Z0 + 0.32 + j * (Z1 - Z0 - 0.7) / 5, L = (Z1 - Z0 - 0.7) / 5 + 0.08, p = at((a0 + a1) / 2, R + 0.05); F.box(F.r() < 0.28 ? 'sheetRust' : 'sheet', 0.72, 0.03, L, p[0], p[1] + j * 0.004, z0 + L / 2, 0, 0, -(a0 + a1) / 2 + (F.r() - 0.5) * 0.01, 0); } }
  for (let z = -5.0; z < IN.z1 - 0.3; z += 2.7) I.prism('concreteDark', arc(R - 0.27, R - 0.62, Math.asin(6.22 / (R - 0.3))), 0.36, g => g.translate(0, 0, z - 0.18));
  // Vents along the crown, an extract fan and its filter on the vestibule's roof, a downpipe each side.
  for (const z of [-3.6, 0.4, 4.4]) { F.cyl('galv', 0.3, 0.34, 0.5, 20, 0, cy + R + 0.24, z); F.ball('galv', 0.42, 0, cy + R + 0.62, z, 0.8, 20); for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; F.box('galv', 0.02, 0.4, 0.09, Math.cos(a) * 0.42, cy + R + 0.62, z + Math.sin(a) * 0.42, 0, -a + 0.6, 0, 0); } }
  filter(F, -4.4, CELL.vestRoof + 0.45, 9.4); fan(F, -1.7, CELL.vestRoof + 0.45, 9.3, 3.6); duct(F, [[-3.4, 4.75, 9.4], [-2.2, 4.75, 9.4]], 0.34, 0.34);
  for (const z of [Z0 + 0.4, Z1 - 0.5]) for (const s of [-1, 1]) F.pipe('galv', [[s * (X1 + 0.08), 4.5, z], [s * (X1 + 0.08), 2.45, z]], 0.055, { every: 1.5 }); for (const s of [-1, 1]) F.span('galv', s * X1, s * (X1 + 0.16), 4.52, 4.64, Z0, Z1, 0.01);
  for (const x of [-3, 3]) louvre(F, x, 3.6, Z0, 1.4, 0.7, PI);
  // The racking: uprights, beams, pallets, drums strapped in fours.
  const drum = (x, y, z) => { const k = F.r(); if (k < 0.4) I.put(k < 0.2 ? 'drum' : 'drumb', x, y, z, F.r() * 6.3, { scale: k < 0.2 ? 0.94 : [1.16, 1, 1.16] }); else Q.shell(I, k < 0.75 ? 'drum' : k < 0.9 ? 'drumYellow' : 'drumBlue', [[0.02, 0.02], [0.27, 0.02], [0.292, 0], [0.292, 0.03], [0.284, 0.04], [0.284, 0.27], [0.298, 0.29], [0.284, 0.31], [0.284, 0.56], [0.298, 0.58], [0.284, 0.6], [0.284, 0.84], [0.294, 0.85], [0.294, 0.88], [0.27, 0.88], [0.265, 0.855], [0.02, 0.855]], x, y, z, 20, { flat: true }); };
  const bay = (x0, x1, z0, z1, along) => { const L = along === 'x' ? x1 - x0 : z1 - z0, N = Math.round(L / 1.4); for (let i = 0; i <= N; i++) { const u = (along === 'x' ? x0 : z0) + i * L / N; for (const v of along === 'x' ? [z0, z1] : [x0, x1]) { const p = along === 'x' ? [u, v] : [v, u]; I.box('sheetBlue', 0.09, 2.7, 0.07, p[0], 1.37, p[1], 0, 0, 0, 0.004); I.box('darkSteel', 0.17, 0.012, 0.17, p[0], 0.026, p[1], 0, 0, 0, 0); } const a = along === 'x' ? [u, 0.4, z0] : [x0, 0.4, u], b = along === 'x' ? [u, 1.3, z1] : [x1, 1.3, u]; I.tube('sheetBlue', a, b, 0.014, 5); I.tube('sheetBlue', [b[0], 1.3, b[2]], [a[0], 2.4, a[2]], 0.014, 5); }
    for (const y of [1.22, 2.66]) for (const v of along === 'x' ? [z0, z1] : [x0, x1]) I.beam(y < 2 ? 'paintYellow' : 'sheetBlue', along === 'x' ? [x0, y, v] : [v, y, z0], along === 'x' ? [x1, y, v] : [v, y, z1], 0.05, 0.12); };
  const pallet = (x, y, z, turn) => I.at(x, y, z, turn, () => { for (const s of [-1, 0, 1]) I.box('timberDark', 0.09, 0.09, 1.02, s * 0.5, 0.045, 0, 0, 0, 0, 0); for (let i = 0; i < 6; i++) I.box('timber', 1.24, 0.02, 0.13, 0, 0.1, -0.44 + i * 0.176, 0, 0, 0, 0); });
  bay(-5.6, 5.6, -5.3, -4.15, 'x'); for (let i = 0; i < 8; i++) for (const y of [0.02, 1.28]) { const x = -4.9 + i * 1.4; if (F.r() < 0.08) continue; pallet(x, y, -4.72, 0); for (const a of [-0.31, 0.31]) for (const b of [-0.3, 0.3]) if (F.r() > 0.07) drum(x + a, y + 0.11, -4.72 + b); I.ring('steel', 0.01, 0.006, x, y + 0.7, -4.14, 0, 0, 4, 3); } h.colliders.push(coll(-6.2, 6.2, -5.4, -4.0));
  bay(-6.14, -5.1, -3.0, 5.4, 'z'); for (let i = 0; i < 6; i++) for (const y of [0.02, 1.28]) { const z = -2.3 + i * 1.4; pallet(-5.63, y, z, PI / 2); for (const a of [-0.31, 0.31]) for (const b of [-0.3, 0.3]) if (F.r() > 0.1) drum(-5.63 + a * 0.8, y + 0.11, z + b); } h.colliders.push(coll(-6.2, -4.85, -3.0, 5.4));
  // The weighing bay on the right wall: a platform scale let into the floor, its head, a cabinet, a hand truck.
  cubicle(I, 5.88, 0.15, -PI / 2, { w: 0.82, n: 2, key: 'case' }); h.colliders.push(coll(5.2, 6.2, -0.7, 1.0)); I.put('truck', 5.75, 0.02, 2.0, -PI / 2, { tilt: null }); I.put('rack', 5.86, 0.02, 3.6, -PI / 2); I.put('chest', 5.9, 0.02, 4.5, -PI / 2); h.colliders.push(coll(5.45, 6.2, 1.5, 4.9)); I.span('tread', 4.0, 5.2, 0.02, 0.05, -2.9, -1.7, 0.006); I.tube('steel', [5.35, 0.02, -2.3], [5.35, 1.3, -2.3], 0.03, 8); I.box('paintWhite', 0.12, 0.34, 0.42, 5.35, 1.42, -2.3, 0, 0, 0, 0.02); I.box('caseDark', 0.004, 0.16, 0.3, 5.286, 1.46, -2.3, 0, 0, 0, 0); drum(4.6, 0.05, -2.3); h.colliders.push({ lx: 4.7, lz: -2.3, r: 0.75 });
  duct(I, [[5.6, 3.7, 6.6], [5.6, 3.7, -5.1]], 0.55, 0.42); for (const z of [-3, 1, 5]) louvre(I, 5.31, 3.7, z, 0.6, 0.26, -PI / 2); cablesZ(I, -5.2, 6.5, -5.95, 3.35, -6.2);
  lamp(h, -3.2, 3.9, -1.2); lamp(h, 3.2, 3.9, 2.4); outside(h, 4.6, { band: 'paintYellow', ducts: false }); return done(h);
}

/* ------------------------------------------------------------------------ 2: the shield cell */
export function buildShieldCell(w) {
  const h = start(w, 'site-2', 'shield-cell', 311), { F, I } = h; shell(h, { roofY: 5.2, door: 'paintRed' }); slab(h, 5.2, 0.6); coping(h, 5.8); roofRail(h, 6.02); roofLadder(h, 5.8);
  for (let z = IN.z0 + 1.2; z < IN.z1; z += 2.6) I.iBeam('girder', [IN.x0, 4.98, z], [IN.x1, 4.98, z], 0.42, 0.26);
  // On the roof: two filters in parallel, the fan between them, a water chiller, a crate somebody left.
  filter(F, -3.4, 5.8, -3.0); filter(F, -3.4, 5.8, -0.9); fan(F, 0.6, 5.8, -2.0, 4.4); duct(F, [[-2.2, 6.9, -3.0], [-0.2, 6.9, -3.0]], 0.36, 0.36); duct(F, [[-2.2, 6.9, -0.9], [-0.2, 6.9, -0.9]], 0.36, 0.36); duct(F, [[-0.2, 6.9, -3.2], [-0.2, 6.9, -0.7]], 0.4, 0.4); for (const x of [3.6, 5.5]) F.put('aircon', x, 6.0, -3.4, 0.0); F.box('darkSteel', 4.2, 0.12, 0.5, 4.5, 5.9, -3.4); F.put('crate', 4.2, 5.8, 3.6, 0.5); F.pipe('jacket', [[3.4, 6.3, -3.1], [3.4, 6.1, -1.2], [X1 + 0.3, 6.1, -1.2], [X1 + 0.3, 2.6, -1.2], [X1 - 0.2, 2.6, -1.2]], 0.09);
  // The outside of a hot cell: raking steel buttresses, bolted plates, a service panel with its pipes going in.
  for (const z of [-3.2, 0.4, 4.0]) { F.at(-h.m * X1, 0, z, -h.m * PI / 2, () => { F.box('concreteDark', 0.7, 3.6, 0.36, 0, 3.4, 0.16, 0, 0, 0, 0.03); for (const y of [2.6, 3.6, 4.6]) for (const s of [-0.2, 0.2]) { F.box('steel', 0.24, 0.24, 0.03, s, y, 0.35, 0, 0, 0, 0.004); F.cyl('castIron', 0.05, 0.055, 0.08, 10, s, y, 0.4, PI / 2); } }); }
  // The lead wall behind the plate: coursed bricks, the window in its cast frame, the glass yellow with lead, the lamp behind it.
  const face = -4.3; const brick = (x0, x1, y0, y1) => { const n = Math.round((y1 - y0) / 0.1); for (let j = 0; j < n; j++) { const o = (j % 2) * 0.1; for (let x = x0 - o; x < x1 - 0.01; x += 0.2) { const a = Math.max(x0, x), b = Math.min(x1, x + 0.2); if (b - a < 0.03) continue; I.box('leadPlain', b - a - 0.004, 0.096, 0.1, (a + b) / 2, y0 + (j + 0.5) * 0.1, face - 0.05 + (I.r() - 0.5) * 0.008, 0, (I.r() - 0.5) * 0.012, 0, 0.006); } } };
  I.span('lead', -6.2, -1.42, 0, 4.2, -5.4, face - 0.1, 0); I.span('lead', 1.42, 6.2, 0, 4.2, -5.4, face - 0.1, 0); I.span('lead', -1.42, 1.42, 0, 1.2, -5.4, face - 0.1, 0); I.span('lead', -1.42, 1.42, 2.6, 4.2, -5.4, face - 0.1, 0);
  brick(-4.6, -1.62, 0, 4.2); brick(1.62, 4.6, 0, 4.2); brick(-1.62, 1.62, 0, 1.0); brick(-1.62, 1.62, 2.8, 4.2); for (const s of [-1, 1]) { I.span('steel', s * 4.6, s * 4.75, 0, 4.3, -5.38, face + 0.04, 0.01); for (let y = 0.4; y < 4.2; y += 0.6) I.cyl('bright', 0.03, 0.03, 0.03, 6, s * 4.675, y, face + 0.05, PI / 2); I.span('paintGrey', s * 4.75, s * 6.2, 0, 4.2, -5.38, face - 0.2, 0.01); }
  I.span('steel', -4.75, 4.75, 4.2, 4.34, -5.38, face + 0.04, 0.01); for (const [a, b, c, d] of [[-1.62, 1.62, 1.0, 1.2], [-1.62, 1.62, 2.6, 2.8], [-1.62, -1.42, 1.2, 2.6], [1.42, 1.62, 1.2, 2.6]]) I.span('castIron', a, b, c, d, face - 0.14, face + 0.07, 0.02); for (let i = 0; i < 9; i++) for (const y of [1.1, 2.7]) I.cyl('bright', 0.035, 0.035, 0.04, 6, -1.44 + i * 0.36, y, face + 0.085, PI / 2);
  I.box('leadGlass', 2.84, 1.4, 0.04, 0, 1.9, face - 0.02, 0, 0, 0, 0); I.span('stainless', -1.42, 1.42, 1.2, 1.24, -5.35, face - 0.06, 0); I.span('stainless', -1.42, 1.42, 1.2, 2.6, -5.39, -5.35, 0); for (const [x, s] of [[-0.8, 0.8], [0.1, 1], [0.85, 0.7]]) { I.cyl('steel', 0.09 * s, 0.09 * s, 0.24 * s, 16, x, 1.24 + 0.12 * s, -4.95); I.cyl('brass', 0.05 * s, 0.05 * s, 0.05, 14, x, 1.265 + 0.24 * s, -4.95); }
  I.lamp(h.g, 0, 2.46, -4.9, { intensity: 3, distance: 5, w: 0.05, h: 0.05 }); I.box('lantern', 1.6, 0.05, 0.07, 0, 2.55, -4.95, 0, 0, 0, 0);
  // Two master-slave arms: through the wall in a sleeve, over, down, their grips hanging at a hand's height.
  for (const s of [-1, 1]) { const x = s * 1.95; I.cyl('steel', 0.19, 0.19, 0.16, 20, x, 3.3, face + 0.06, PI / 2); I.cyl('stainless', 0.13, 0.13, 0.7, 18, x, 3.3, face + 0.35, PI / 2); I.box('paintGrey', 0.34, 0.3, 0.3, x, 3.3, face + 0.78, 0, 0, 0, 0.03); I.cyl('castIron', 0.15, 0.15, 0.4, 18, x, 3.3, face + 0.78, 0, 0, PI / 2); const e = [x - s * 0.14, 2.35, face + 1.0]; I.tube('stainless', [x, 3.2, face + 0.8], e, 0.055, 12); for (const o of [-0.05, 0.05]) I.tube('bright', [x + o, 3.22, face + 0.88], [e[0] + o, e[1], e[2] + 0.08], 0.008, 5); I.ball('castIron', 0.09, ...e, 1, 14); const q = [e[0] - s * 0.05, 1.75, face + 1.12]; I.tube('stainless', e, q, 0.04, 10); I.box('rubber', 0.07, 0.17, 0.08, q[0], q[1] - 0.06, q[2] + 0.03, 0.3, 0, 0, 0.02); for (const o of [-0.035, 0.035]) I.box('castIron', 0.02, 0.15, 0.03, q[0] + o, q[1] - 0.16, q[2] + 0.02, 0.2, 0, 0, 0.005); }
  I.put('desk', 0, 0.02, -3.3, 0, { scale: [1.4, 1, 0.9] }); I.put('meter', -0.9, 0.81, -3.35, 0.1); I.put('scope', 0.95, 0.81, -3.4, -0.3); I.put('clip', 0.2, 0.81, -3.2, 0.3); h.colliders.push(coll(-6.2, 6.2, -5.4, -4.25), coll(-2.3, 2.3, -4.25, -2.35));
  // Shielding slabs of three thicknesses, racked on edge by the right wall in a steel frame.
  I.span('darkSteel', 5.1, 6.15, 0.02, 0.1, 1.9, 6.0, 0.006); for (const z of [1.95, 3.3, 4.65, 5.95]) { for (const x of [5.14, 6.1]) I.tube('paintYellow', [x, 0.06, z], [x, 1.35, z], 0.03, 7); I.tube('paintYellow', [5.14, 1.35, z], [6.1, 1.35, z], 0.03, 7); } [[0.02, 'paper'], [0.09, 'stainless'], [0.2, 'leadPlain']].forEach(([t, key], i) => { for (let n = 0; n < 4; n++) I.box(key, t, 1.45 - i * 0.12, 1.05, 5.28 + n * (t + 0.05), 0.86 - i * 0.06, 2.62 + i * 1.34, 0, 0, 0, 0.004); }); h.colliders.push(coll(5.0, 6.2, 1.9, 6.0));
  cubicle(I, -5.88, 1.4, PI / 2, { n: 3, w: 0.78 }); h.colliders.push(coll(-6.2, -5.45, 0.1, 2.7)); I.put('gas', -5.85, 0.02, 3.4); I.put('gas', -5.85, 0.02, 3.9, 1); I.put('geiger', -5.5, 0.02, 4.8, 1.2); h.colliders.push(coll(-6.2, -5.4, 3.1, 5.3)); cables(I, -6, 6, 4.5, -4.02, -5.3); duct(I, [[-5.6, 3.95, 6.5], [-5.6, 3.95, -4.0]], 0.5, 0.4); for (const z of [-2, 2, 5.6]) louvre(I, -5.34, 3.95, z, 0.6, 0.24, PI / 2);
  lamp(h, -3.4, 4.0, -1.5); lamp(h, 3.6, 4.0, 3.0); outside(h, 5.2, { band: 'paintRed' }); return done(h);
}

/* ------------------------------------------------------------------------ 3: the beam target hall */
/** A bending or focusing magnet on its stand round a beam along z at (x, y, z). */
export function magnet(F, x, y, z, s = 1, key = 'magnet', floor = 0) { F.at(x, y, z, 0, () => { F.box(key, 1.0 * s, 0.26 * s, 0.72 * s, 0, 0.34 * s, 0, 0, 0, 0, 0.02); F.box(key, 1.0 * s, 0.26 * s, 0.72 * s, 0, -0.34 * s, 0, 0, 0, 0, 0.02); for (const k of [-1, 1]) { F.box(key, 0.2 * s, 0.5 * s, 0.72 * s, k * 0.4 * s, 0, 0, 0, 0, 0, 0.02); for (const q of [-1, 1]) { F.box('coil', 0.56 * s, 0.13 * s, 0.09 * s, 0, k * 0.15 * s, q * 0.40 * s, 0, 0, 0, 0.03); F.box('coil', 0.56 * s, 0.03 * s, 0.09 * s, 0, k * 0.24 * s, q * 0.42 * s, 0, 0, 0, 0.01); } F.tube('copper', [k * 0.2 * s, 0.5 * s, 0.3 * s], [k * 0.2 * s, 0.78 * s, 0.3 * s], 0.025 * s, 8); F.box('case', 0.11 * s, 0.09 * s, 0.09 * s, k * 0.2 * s, 0.52 * s, 0.3 * s, 0, 0, 0, 0.01); } for (const k of [-1, 1]) { F.ring('bright', 0.04 * s, 0.012 * s, k * 0.36 * s, 0.5 * s, 0, 0, 0, 14, 5); } });
  const top = y - 0.47 * s; if (top - floor > 0.2) { for (const a of [-1, 1]) for (const b of [-1, 1]) { F.beam('girder', [x + a * 0.34 * s, floor + 0.02, z + b * 0.26 * s], [x + a * 0.34 * s, top - 0.06, z + b * 0.26 * s], 0.1 * s, 0.1 * s); F.cyl('bright', 0.022, 0.022, 0.12, 8, x + a * 0.34 * s, top - 0.03, z + b * 0.26 * s); } F.box('girder', 0.9 * s, 0.06, 0.7 * s, x, top - 0.09, z, 0, 0, 0, 0.006); F.beam('girder', [x - 0.34 * s, floor + 0.2, z + 0.26 * s], [x + 0.34 * s, top - 0.14, z + 0.26 * s], 0.04, 0.04); } }
export function buildTargetHall(w) {
  const h = start(w, 'site-3', 'target-hall', 421), { F, I } = h; shell(h, { roofY: 5.0, door: 'paintGreen' });
  // A stepped roof: high over the back third, where the magnets stand, low over the front; a strip of louvres in the step.
  F.span('concreteDark', X0, X1, 6.6, 7.2, Z0, -1.6, 0.03); F.span('concreteDark', X0, X1, 5.0, 5.6, -1.6, Z1, 0.03); F.span('concrete', X0, IN.x0, 5.0, 6.6, Z0, -1.6, 0.02); F.span('concrete', IN.x1, X1, 5.0, 6.6, Z0, -1.6, 0.02); F.span('concrete', X0, X1, 5.0, 6.6, Z0, IN.z0, 0.02); F.span('concrete', IN.x0, IN.x1, 5.6, 6.6, -1.9, -1.6, 0.02);
  for (const x of [-4.4, 0, 4.4]) louvre(F, x, 6.12, -1.6, 2.6, 0.6, 0); F.span('concrete', X0 - 0.05, X1 + 0.05, 7.2, 7.4, -1.92, -1.55, 0.02); F.span('concrete', X0 - 0.05, X1 + 0.05, 7.2, 7.4, Z0 - 0.05, Z0 + 0.3, 0.02); F.railing('rail', [[X0 + 0.2, 5.6, -1.4], [X0 + 0.2, 5.6, Z1 - 0.2], [X1 - 0.2, 5.6, Z1 - 0.2], [X1 - 0.2, 5.6, 4.6]], { step: 1.7, toe: true }); F.railing('rail', [[X1 - 0.2, 5.6, 3.1], [X1 - 0.2, 5.6, -1.4]], { step: 1.7, toe: true });
  // The beam comes in from the generator outside, through the high back wall, in its own shielding.
  for (const s of [-1, 1]) F.span('concreteDark', -1.4 + s * 0.42, -1.4 + s * 0.8, 0, 2.6, Z0 - 0.9, Z0, 0.03); F.span('concreteDark', -2.2, -0.6, 1.95, 2.6, Z0 - 0.9, Z0 + 0.0, 0.03); F.tube('stainless', [-1.4, 1.5, Z0 - 1.2], [-1.4, 1.5, IN.z0 - 0.02], 0.12, 18); h.colliders.push(coll(-2.3, -0.5, Z0 - 1.25, Z0));
  filter(F, 4.2, 5.6, 3.6); fan(F, 1.2, 5.6, 3.6, 4.0); duct(F, [[3.1, 6.7, 3.6], [1.2, 6.7, 3.6]], 0.34, 0.34); for (const x of [-5.4, -3.4]) { F.box('paintGrey', 1.4, 1.5, 1.1, x, 6.42, 2.6, 0, 0, 0, 0.03); for (let i = 0; i < 9; i++) F.box('paintGrey', 1.2, 0.03, 0.06, x, 5.85 + i * 0.13, 3.19, 0.5, 0, 0, 0); F.cyl('caseDark', 0.4, 0.4, 0.05, 24, x, 7.18, 2.6); F.ring('darkSteel', 0.42, 0.025, x, 7.21, 2.6, PI / 2, 0, 24, 5); } F.pipe('jacket', [[-4.4, 6.0, 2.0], [-4.4, 6.0, -0.9], [-4.4, 8.0, -2.4]], 0.1); 
  I.tube('stainless', [-1.4, 1.5, IN.z0], [-1.4, 1.5, -2.95], 0.085, 18); for (const z of [-5.3, -4.42, -3.32]) Q.flange(I, [-1.4, 1.5, z], [0, 0, 1], 0.085, { pair: true }); magnet(I, -1.4, 1.5, -4.86, 0.9); magnet(I, -1.4, 1.5, -3.86, 0.9, 'pumpBlue');
  // The bend: the pipe turns to the target, in a block of lead and borated blocks with its port open to the room.
  I.path('stainless', [[-1.4, 1.5, -3.2], [-1.3, 1.5, -2.95], [-0.9, 1.5, -2.9], [-0.1, 1.5, -2.9]], 0.085, 14); Q.flange(I, [-0.16, 1.5, -2.9], [1, 0, 0], 0.085, { pair: true });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 3; k++) { if (j === 3 && k === 2) continue; if (i === 1 && k === 2 && j === 2) continue; I.box((i + j + k) % 4 ? 'lead' : 'paintWhite', 0.49, 0.44, 0.38, 0.18 + i * 0.5, 0.24 + j * 0.45, -3.42 + k * 0.4, 0, 0, 0, 0.01); } I.cyl('brass', 0.16, 0.16, 0.36, 24, 0.68, 1.36, -2.62, PI / 2); I.ring('brass', 0.16, 0.022, 0.68, 1.36, -2.44, 0, 0, 24, 6); I.cyl('caseDark', 0.11, 0.11, 0.02, 20, 0.68, 1.36, -2.44, PI / 2); h.colliders.push(coll(-2.0, 1.5, -5.4, -2.3));
  // Vacuum pumps on the line, supplies along the walls, trays overhead, a gantry hoist on the high side.
  I.cyl('stainless', 0.16, 0.16, 0.5, 18, -1.4, 1.02, -4.36); I.cyl('castIron', 0.2, 0.2, 0.34, 18, -1.4, 0.6, -4.36); I.put('weld', 2.6, 0.02, -4.7, 0.2); I.put('gas', 3.4, 0.02, -5.0); I.put('gas', 3.8, 0.02, -4.95, 1.2); I.put('compressor', -3.3, 0.02, -4.4, PI / 2); h.colliders.push(coll(2.0, 4.1, -5.4, -4.1), coll(-4.3, -2.3, -5.4, -3.9)); cubicle(I, 5.88, -3.3, -PI / 2, { n: 4, w: 0.78, hh: 2.2 }); h.colliders.push(coll(5.3, 6.2, -4.95, -1.65)); cubicle(I, -5.88, 2.4, PI / 2, { n: 3, w: 0.8, key: 'case' }); h.colliders.push(coll(-6.2, -5.4, 1.1, 3.7));
  cablesZ(I, -5.3, 6.5, -5.86, 3.3, -6.2, 6); cablesZ(I, -5.3, 6.5, 5.86, 3.3, 6.2, 6); cables(I, -5.6, 5.6, 4.3, -5.12, -5.4, 6); I.swags([-1.4, 2.1, -4.86], [-1.4, 4.2, -5.1], { every: 3, sag: 0.2, n: 3, r: 0.022 });
  I.iBeam('paintYellow', [IN.x0, 5.9, -3.7], [IN.x1, 5.9, -3.7], 0.44, 0.24); I.box('paintGrey', 0.8, 0.4, 0.5, -0.4, 5.52, -3.7, 0, 0, 0, 0.03); Q.motor(I, -0.4, 5.48, -3.35, 0.13, 0.5); I.chain('darkSteel', [-0.4, 5.3, -3.7], [-0.4, 3.5, -3.7], 0.02); I.hook(-0.4, 3.52, -3.7, 0.6);
  I.put('desk', 5.3, 0.02, 3.2, -PI / 2); I.put('monitor', 5.45, 0.81, 2.9, -PI / 2 + 0.3); I.put('scope', 5.5, 0.81, 3.7, -PI / 2); I.put('meter', 5.35, 0.81, 2.4, -PI / 2); h.colliders.push(coll(4.75, 6.2, 2.0, 4.4));
  lamp(h, -3.6, 4.0, 0.4); lamp(h, 3.4, 5.6, -3.4, { drop: 0.5 }); outside(h, 5.0, { band: 'paintGreen', stair: 5.6 }); return done(h);
}

/* ------------------------------------------------------------------------ 4: the separation hall */
/** A centrifuge in its casing, `h` high on y at (x, z): foot, waisted case, bands, its top cap with three thin lines out of it. */
export function centrifuge(F, x, y, z, hh = 4.4, r = 0.29, key = 'stainless') { F.cyl('darkSteel', r * 1.5, r * 1.6, 0.12, 20, x, y + 0.06, z); F.studs('bright', r * 1.36, 8, x, y + 0.12, z, { s: 0.03, h: 0.06 }); Q.shell(F, key, [[r * 1.05, 0.12], [r * 1.05, 0.3], [r, 0.36], [r, hh - 0.36], [r * 1.05, hh - 0.3], [r * 1.05, hh - 0.12], [r * 0.7, hh], [0.02, hh + 0.02]], x, y, z, 24, { flat: true }); for (const k of [0.25, 0.5, 0.75]) F.ring('darkSteel', r + 0.004, 0.014, x, y + hh * k, z, PI / 2, 0, 24, 5); F.cyl('steel', r * 0.4, r * 0.5, 0.16, 16, x, y + hh + 0.08, z); }
export function buildSeparationHall(w) {
  const h = start(w, 'site-4', 'separation-hall', 531), { F, I } = h; shell(h, { roofY: 7.0, door: 'paintYellow' }); slab(h, 7.0, 0.5); coping(h, 7.5); roofRail(h, 7.72); roofLadder(h, 7.5);
  // Pilasters down the tall walls, a band of glazing high in each side that nobody has cleaned, plant on the roof.
  for (const s of [-1, 1]) for (const z of [-5.4, -2.2, 1.0, 4.2, 7.0]) { if (s === h.m && z > 5) continue; F.span('concreteDark', s * X1, s * (X1 + 0.2), 2.5, 7.0, z - 0.3, z + 0.3, 0.03); } for (const s of [-1, 1]) for (const z of [-3.8, -0.6, 2.6]) F.at(s * X1, 5.9, z, s * PI / 2, () => { F.box('sash', 2.2, 1.1, 0.06, 0, 0, 0.0); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) F.box((i + j * 3 + (z > 0 ? 1 : 0)) % 5 ? 'pane' : 'caseDark', 0.5, 0.48, 0.02, -0.81 + i * 0.54, -0.26 + j * 0.52, 0.035, 0, 0, 0, 0); });
  for (const [x, z] of [[-4.4, -3.6], [-4.4, -1.2], [-4.4, 1.2]]) filter(F, x, 7.5, z); fan(F, -1.2, 7.5, -1.2, 5.0); duct(F, [[-3.2, 8.6, -3.8], [-3.2, 8.6, 1.4]], 0.42, 0.42); duct(F, [[-3.2, 8.6, -1.2], [-1.4, 8.6, -1.2]], 0.42, 0.42); F.at(3.4, 7.5, -1.8, 0, () => { F.drumTank('tank', 1.35, 2.5, 0, 0.4, 0, { rows: 2, roof: true }); for (const a of [-1, 1]) F.box('girder', 0.24, 0.4, 2.8, a * 0.8, 0.2, 0); }); F.pipe('pipeGrey', [[3.4, 7.9, -0.4], [3.4, 7.9, 1.8], [X1 + 0.36, 7.9, 1.8], [X1 + 0.36, 2.6, 1.8]], 0.11);
  for (let z = IN.z0 + 1.4; z < IN.z1; z += 3.0) I.truss('girder', [IN.x0, 6.42, z], [IN.x1, 6.42, z], 0.9, 12, { chord: 0.14, web: 0.07 });
  // The cascade: twelve down the sides, seven behind the plate, each with three lines up to the headers; a gallery over the back rank.
  const three = (x, y, z, Y, sx, sz) => { [['copper', -0.09], ['stainless', 0], ['brass', 0.09]].forEach(([k, o], i) => { const p = [x + o * sz, y, z + o * sx], q = [x + o * sz + sx * (0.12 + i * 0.16), Y + i * 0.02, z + o * sx + sz * (0.12 + i * 0.16)]; I.path(k, [p, [p[0], y + 0.5, p[2]], [q[0], Y - 0.18, q[2]], q], 0.012, 5); }); };
  for (const s of [-1, 1]) { for (const z of [-3.8, -2.5, -1.2, 2.4, 3.7, 5.0]) { centrifuge(I, s * 5.6, 0.02, z); three(s * 5.6, 4.6, z, 5.3, -s, 0); } [['copper', 0.12], ['stainless', 0.28], ['brass', 0.44]].forEach(([k, o]) => { I.tube(k, [s * (5.6 - o), 5.3, -4.4], [s * (5.6 - o), 5.3, 6.0], 0.045, 12); }); for (let z = -4; z < 6; z += 2.4) { I.box('galv', 0.62, 0.05, 0.05, s * 5.32, 5.23, z, 0, 0, 0, 0); I.tube('galv', [s * 5.32, 5.25, z], [s * 5.32, 5.98, z], 0.012, 5); } I.span('concreteDark', s * 5.1, s * 6.15, 0.02, 0.08, -4.3, -0.7, 0.01); I.span('concreteDark', s * 5.1, s * 6.15, 0.02, 0.08, 1.9, 5.5, 0.01); I.railing('paintYellow', [[s * 5.12, 0.08, -4.2], [s * 5.12, 0.08, -0.75]], { h: 0.9, step: 1.2 }); I.railing('paintYellow', [[s * 5.12, 0.08, 1.95], [s * 5.12, 0.08, 5.45]], { h: 0.9, step: 1.2 }); h.colliders.push(coll(s > 0 ? 5.0 : -6.2, s > 0 ? 6.2 : -5.0, -4.3, -0.7), coll(s > 0 ? 5.0 : -6.2, s > 0 ? 6.2 : -5.0, 1.9, 5.5)); }
  I.span('concreteDark', -4.4, 4.4, 0.02, 0.1, -5.3, -4.05, 0.01); for (let x = -3.9; x <= 3.91; x += 1.3) { centrifuge(I, x, 0.08, -4.62); three(x, 4.66, -4.62, 5.3, 0, 1); } [['copper', 0.12], ['stainless', 0.28], ['brass', 0.44]].forEach(([k, o]) => I.tube(k, [-4.4, 5.3, -4.62 + o], [4.4, 5.3, -4.62 + o], 0.045, 12)); h.colliders.push(coll(-4.4, 4.4, -5.4, -4.0));
  for (const s of [-1, 1]) { Q.valve(I, [s * 4.2, 5.35, -4.5], [1, 0, 0], 0.045); I.put('cabinetb', s * 4.55 * 1.14, 0.02, -5.12, 0, { scale: [0.8, 1.5, 1] }); } cubicle(I, 5.9, 0.6, -PI / 2, { n: 2, w: 0.8, key: 'case' }); h.colliders.push(coll(5.4, 6.2, -0.3, 1.5));
  lamp(h, -3.6, 4.6, 0.6, { drop: 1.35 }); lamp(h, 3.6, 4.6, 3.6, { drop: 1.35 }); outside(h, 7.0, { band: 'paintYellow' }); return done(h);
}

/* ------------------------------------------------------------------------ 5: the cask vault */
export function buildCaskVault(w) {
  const h = start(w, 'site-5', 'cask-vault', 641), { F, I } = h; shell(h, { roofY: 5.6, door: 'paintGrey' }); slab(h, 5.6, 0.7); coping(h, 6.3);
  for (let x = IN.x0 + 1.0; x < IN.x1; x += 2.4) I.span('concrete', x - 0.25, x + 0.25, 4.65, 5.6, IN.z0, IN.z1, 0.02);
  // Air goes in low and out by four squat concrete chimneys: nothing but the heat of what is stored moves it.
  for (const x of [-4.8, -1.6, 1.6, 4.8]) { F.span('concrete', x - 0.75, x + 0.75, 6.3, 9.4, -5.9, -4.4, 0.03); F.span('concreteDark', x - 0.95, x + 0.95, 9.9, 10.15, -6.1, -4.2, 0.03); for (const a of [-0.66, 0.66]) for (const b of [-5.8, -4.5]) F.span('concrete', x + a - 0.09, x + a + 0.09, 9.4, 9.9, b - 0.09, b + 0.09, 0.01); F.span('caseDark', x - 0.55, x + 0.55, 9.38, 9.42, -5.7, -4.6, 0); louvre(F, x, 3.4, Z0, 1.5, 0.7, PI, 'darkSteel'); louvre(I, x, 3.8, IN.z0, 1.5, 0.5, 0, 'darkSteel'); }
  for (const s of [-1, 1]) for (const z of [-3.6, 0.8, 5.2]) if (!(s === h.m && z > 4)) F.prism('concreteDark', [[0, 2.5], [0.12, 2.5], [0.42, 5.4], [0.42, 6.3], [0, 6.3]].map(p => [p[0] * s, p[1]]), 0.6, g => g.translate(s * X1, 0, z - 0.3)); F.railing('rail', [[X0 + 0.2, 6.52, -4.0], [X0 + 0.2, 6.52, Z1 - 0.2], [X1 - 0.2, 6.52, Z1 - 0.2], [X1 - 0.2, 6.52, -4.0]], { step: 1.7, toe: true }); roofLadder(h, 6.3); for (const [x, z] of [[-3, 1], [0, 1], [3, 1], [-3, 4], [0, 4], [3, 4]]) { F.cyl('concreteDark', 0.72, 0.76, 0.3, 30, x, 6.44, z); F.cyl('steel', 0.6, 0.6, 0.06, 30, x, 6.62, z); F.studs('darkSteel', 0.52, 10, x, 6.65, z, { s: 0.035, h: 0.06 }); F.tube('darkSteel', [x - 0.14, 6.72, z], [x + 0.14, 6.72, z], 0.02, 6); }
  // The casks: ranks on a raised slab behind the plate and down the left wall.
  I.span('slab', -3.95, 3.95, 0.02, 0.12, -5.35, -2.42, 0.015); for (let x = -3.2; x <= 3.21; x += 1.6) I.cask(x, 0.12, -4.55, 0.66, 3.1, x); for (let x = -2.4; x <= 2.41; x += 1.6) I.cask(x, 0.12, -3.12, 0.58, 2.9, x * 2); h.colliders.push(coll(-3.9, 3.9, -5.4, -2.4));
  I.span('slab', -6.18, -4.62, 0.02, 0.12, -1.7, 5.9, 0.015); for (let z = -0.95; z <= 5.3; z += 1.5) I.cask(-5.42, 0.12, z, 0.6, 2.9, z); h.colliders.push(coll(-6.2, -4.6, -1.7, 5.9)); for (const [a, b] of [[[-4.6, -1.6], [-4.6, 5.9]]]) I.span('paintYellow', a[0] + 0.02, b[0] + 0.1, 0.02, 0.024, a[1], b[1], 0);
  // A monorail hoist over the back rank with a lid's lifting yoke, temperature leads from every cask to a scanner on the right wall.
  I.iBeam('paintYellow', [-5.9, 4.4, -3.8], [5.9, 4.4, -3.8], 0.36, 0.2); I.box('paintGrey', 0.6, 0.36, 0.4, 2.4, 4.08, -3.8, 0, 0, 0, 0.03); for (const s of [-1, 1]) I.tube('darkSteel', [2.4, 3.92, -3.8], [2.4 + s * 0.3, 3.62, -3.8], 0.012, 5); I.box('paintYellow', 0.76, 0.08, 0.1, 2.4, 3.6, -3.8, 0, 0, 0, 0.01);
  cubicle(I, 5.88, 0.4, -PI / 2, { n: 3, w: 0.8, key: 'case' }); h.colliders.push(coll(5.4, 6.2, -0.9, 1.7)); cables(I, -5.9, 5.9, 4.1, -5.14, -5.4, 6); cablesZ(I, -5.0, 6.4, 5.9, 3.5, 6.2, 6); for (let x = -3.2; x <= 3.21; x += 1.6) I.path('cable', [[x, 3.35, -4.6], [x + 0.1, 3.7, -4.9], [x + 0.06, 4.06, -5.1]], 0.012, 5); for (const z of [2.6, 3.4]) { I.put('barrier', 5.8, 0.02, z + 0.6, PI / 2, { scale: 0.7 }); } h.colliders.push(coll(5.35, 6.2, 2.5, 4.7));
  lamp(h, -3.6, 4.0, 0.2, { drop: 0.6 }); lamp(h, 3.6, 4.0, 2.6, { drop: 0.6 }); outside(h, 5.6, { band: 'paintGrey' }); return done(h);
}

/* ------------------------------------------------------------------------ 6: the pool hall */
export function buildPoolHall(w) {
  const h = start(w, 'site-6', 'pool-hall', 751), { F, I } = h; shell(h, { roofY: 5.4, door: 'paintGreen' });
  // A monitor roof: a raised strip along the middle, its sides old glazing in steel bars, sheet over the top.
  F.span('concreteDark', X0, -2.2, 5.4, 6.0, Z0, Z1, 0.03); F.span('concreteDark', 2.2, X1, 5.4, 6.0, Z0, Z1, 0.03); F.span('concrete', -2.4, 2.4, 5.4, 7.0, Z0, IN.z0, 0.02); F.span('concrete', -2.4, 2.4, 5.4, 7.0, IN.z1, Z1, 0.02);
  for (const s of [-1, 1]) { F.prism('sheet', [[0, 7.62], [s * 2.75, 7.0], [s * 2.75, 6.93], [0, 7.55]], Z1 - Z0 + 0.3, g => g.translate(0, 0, Z0 - 0.15)); for (let i = 0; i < 40; i++) F.box(F.r() < 0.2 ? 'sheetRust' : 'sheet', 2.82, 0.03, 0.06, s * 1.375, 7.33, Z0 + i * (Z1 - Z0) / 40 + 0.18, 0, 0, -s * 0.222, 0); F.span('girder', s * 2.1, s * 2.3, 6.0, 6.12, Z0, Z1, 0.01); F.span('girder', s * 2.1, s * 2.3, 6.86, 6.98, Z0, Z1, 0.01); const n = 18; for (let i = 0; i <= n; i++) { const z = Z0 + 0.05 + i * (Z1 - Z0 - 0.1) / n; F.box('sash', 0.09, 0.76, i % 3 ? 0.035 : 0.09, s * 2.2, 6.49, z, 0, 0, 0, 0); if (i < n && F.r() > 0.14) F.box('pane', 0.012, 0.74, (Z1 - Z0 - 0.1) / n - 0.04, s * 2.2, 6.49, z + (Z1 - Z0 - 0.1) / n / 2, 0, 0, 0, 0); } }
  F.span('sheet', -0.2, 0.2, 7.6, 7.66, Z0 - 0.2, Z1 + 0.2, 0.01); F.railing('rail', [[0.2 - X1, 6.0, Z0 + 0.2], [0.2 - X1, 6.0, Z1 - 0.2]], { step: 1.7, toe: true }); F.railing('rail', [[X1 - 0.2, 6.0, Z0 + 0.2], [X1 - 0.2, 6.0, 3.1]], { step: 1.7, toe: true }); F.railing('rail', [[X1 - 0.2, 6.0, 4.6], [X1 - 0.2, 6.0, Z1 - 0.2]], { step: 1.7, toe: true }); filter(F, 4.9, 6.0, -3.6, PI / 2); fan(F, 4.8, 6.0, 0.4, 3.8); duct(F, [[4.9, 7.1, -2.6], [4.9, 7.1, 0.3]], 0.34, 0.34); for (const z of [2.6, 4.2]) Q.exchanger(F, -4.9, 6.9, z, 0.36, 2.6, { floor: 6.0 });
  for (const z of [2.6, 4.2]) F.pipe('jacket', [[-6.2, 6.9, z], [-6.75, 6.9, z], [-6.75, 6.2, z - 0.4], [-6.75, 6.2, -5.6]], 0.09);
  // White tile to a hand over a head, a green line at its top, half of it lost over the pool.
  for (const s of [-1, 1]) { I.span('tiles', s * 6.17, s * 6.2, 0.02, 2.4, IN.z0, IN.z1 - 0.62, 0); I.span('paintGreen', s * 6.16, s * 6.2, 2.4, 2.48, IN.z0, IN.z1 - 0.62, 0); } I.span('tiles', IN.x0, IN.x1, 0.02, 3.4, IN.z0, IN.z0 + 0.03, 0); I.span('paintGreen', IN.x0, IN.x1, 3.4, 3.48, IN.z0, IN.z0 + 0.04, 0);
  // The pool: its rim, tile inside, racks and fuel in the water, two lamps under it.
  for (const [a, b, c, d] of [[-5.6, 5.6, -5.37, -5.1], [-5.6, 5.6, -2.7, -2.4], [-5.6, -5.3, -5.1, -2.7], [5.3, 5.6, -5.1, -2.7]]) { I.span('tiles', a, b, 0.02, 1.14, c, d, 0.004); I.span('concrete', a - 0.03, b + 0.03, 1.14, 1.22, c - 0.03, d + 0.03, 0.02); } I.span('tiles', -5.3, 5.3, 0.02, 0.05, -5.1, -2.7, 0);
  for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) { const x = -4.55 + i * 0.7, z = -4.75 + j * 0.56; I.box('darkSteel', 0.44, 0.52, 0.44, x, 0.31, z, 0, 0, 0, 0.004); if (I.r() < 0.72) { I.box('stainless', 0.3, 0.12, 0.3, x, 0.6, z, 0, 0, 0, 0.006); for (const k of [-1, 1]) I.box('stainless', 0.03, 0.09, 0.3, x + k * 0.12, 0.7, z, 0, 0, 0, 0); } }
  I.span('pool', -5.3, 5.3, 0.98, 1.0, -5.1, -2.7, 0); for (const x of [-3, 3]) { I.lamp(h.g, x, 0.86, -3.9, { intensity: 5, distance: 6, glass: false }); h.g.children.at(-1).userData.lamp.color = 0x9cc4e6; }
  for (const s of [-1, 1]) I.railing('paintYellow', [[s * 5.46, 1.22, -5.2], [s * 5.46, 1.22, -2.55]], { h: 0.95, step: 1.2 }); h.colliders.push(coll(-5.7, 5.7, -5.4, -2.3));
  // The bridge over it on its rails: a trussed beam, a platform, a mast with its grapple let down into the water.
  for (const s of [-1, 1]) { I.iBeam('girder', [s * 5.92, 4.5, IN.z0], [s * 5.92, 4.5, IN.z1], 0.34, 0.2); I.span('bright', s * 5.88, s * 5.96, 4.67, 4.72, IN.z0, IN.z1, 0.004); for (let z = -4.6; z < 7; z += 2.8) I.box('girder', 0.3, 0.3, 0.2, s * 6.06, 4.24, z, 0, 0, 0, 0.01); I.box('paintYellow', 0.3, 0.3, 1.5, s * 5.86, 4.88, -3.9, 0, 0, 0, 0.02); for (const z of [-4.4, -3.4]) I.cyl('castIron', 0.13, 0.13, 0.1, 18, s * 5.92, 4.8, z, 0, 0, PI / 2); } for (const z of [-4.4, -3.4]) I.iBeam('paintYellow', [-5.8, 4.98, z], [5.8, 4.98, z], 0.36, 0.16); I.at(1.5, 0, -3.9, 0, () => { I.box('paintGrey', 1.0, 0.2, 1.2, 0, 5.05, 0, 0, 0, 0, 0.02); I.tube('stainless', [0, 5.1, 0], [0, 1.6, 0], 0.09, 16); I.tube('stainless', [0, 1.6, 0], [0, 0.85, 0], 0.06, 14); for (const y of [2.2, 3.1, 4.0]) I.ring('darkSteel', 0.092, 0.018, 0, y, 0, PI / 2, 0, 18, 5); Q.motor(I, -0.3, 4.72, 0.2, 0.13, 0.4); for (const s of [-1, 1]) I.tube('paintYellow', [s * 0.45, 4.95, 0.5], [0, 3.6, 0.05], 0.025, 6); });
  // Pumps and a filter that keep the water clear, on the left wall; tools for the pool hung on the right.
  I.at(-5.55, 0, 0.9, PI / 2, () => { Q.vessel(I, 'stainless', -1.0, 0.35, 0, 0.34, 1.2, { seg: 22 }); for (const a of [0.6, 2.7, 4.8]) I.tube('darkSteel', [-1.0 + Math.cos(a) * 0.3, 0.02, Math.sin(a) * 0.3], [-1.0 + Math.cos(a) * 0.3, 0.6, Math.sin(a) * 0.3], 0.025, 6); Q.pumpSet(I, 0.6, 0, 0, 0, 0.55); Q.pipe(I, 'pipeGrey', [[-1.0, 1.85, 0], [-1.0, 2.2, 0], [0.4, 2.2, -0.2], [2.9, 2.2, -0.3], [2.9, 1.0, -0.3]], 0.055); }); h.colliders.push(coll(-6.2, -5.0, -0.6, 2.6));
  for (let i = 0; i < 4; i++) { const z = 0.2 + i * 0.32; I.tube('stainless', [6.08, 0.4, z], [6.08, 3.3, z], 0.018, 7); I.ring('bright', 0.05, 0.01, 6.08, 0.36, z, 0, PI / 2, 12, 5); } I.box('darkSteel', 0.05, 0.08, 1.4, 6.13, 2.3, 0.7, 0, 0, 0, 0); I.ring('paintRed', 0.32, 0.065, 6.06, 1.7, 2.4, 0, PI / 2, 26, 10); cubicle(I, 5.9, 4.0, -PI / 2, { n: 2, w: 0.8, key: 'paintWhite' }); h.colliders.push(coll(5.4, 6.2, 3.1, 4.9));
  lamp(h, -3.2, 4.2, 0.4, { drop: 1.2 }); lamp(h, 3.2, 4.2, 3.2, { drop: 1.2 }); outside(h, 5.4, { band: 'pumpBlue', stair: 6.0 }); return done(h);
}

export const HOST_BUILDERS = { 'site-1': buildDrumStore, 'site-2': buildShieldCell, 'site-3': buildTargetHall, 'site-4': buildSeparationHall, 'site-5': buildCaskVault, 'site-6': buildPoolHall };

