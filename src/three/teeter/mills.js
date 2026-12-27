/**
 * teeter/mills.js — The sail mills that lift brine from terrace to terrace: limewashed round towers under clay-tiled caps, eight
 * spars and eight canvas sails each, facing the sea wind (and the evening sun). Each drives a screw in a timber trough.
 *
 * `MILLS` is where they stand; `terrace-plan.js` cuts the pans round their piers (`millPier`).
 */

import * as THREE from 'three';
import { LEVEL, PAN, MILLS } from './terrace-plan.js';
import { Assembly, saltDrape, saltHeap, sheet } from './assembly.js';
import { cone } from './aqueduct.js';

const CANVAS = [[1.0, 0.94, 0.82], [0.86, 0.42, 0.24], [0.96, 0.78, 0.46], [0.72, 0.62, 0.5]];

/** The tower, its door, windows, gallery and cap, at the origin, facing -x. */
function tower(A, s, seed) {
  const H = 9.4 * s, R0 = 3.3 * s, R1 = 2.45 * s;
  A.box('masonry', [8.4 * s, 0.9, 8.4 * s], [0, 0.35, 0], { c: 0.06 });
  A.box('coping', [8.7 * s, 0.16, 8.7 * s], [0, 0.86, 0], { c: 0.04 });
  A.lathe('lime', [[R0 + 0.28, 0.9], [R0 + 0.28, 1.5], [R0 + 0.06, 1.62], [R0, 1.7], [(R0 * 2 + R1) / 3, H * 0.4], [(R0 + R1 * 2) / 3, H * 0.72], [R1, H]], 40, [0, 0, 0]);
  A.lathe('coping', [[R1, H - 0.1], [R1 + 0.3, H + 0.02], [R1 + 0.34, H + 0.26], [R1 + 0.1, H + 0.34]], 40, [0, 0, 0], { solid: false });
  // A timber cap ring the head turns on, then the tiled cone.
  A.cyl('timberDark', R1 + 0.05, R1 + 0.05, 0.7, 32, [0, H + 0.6, 0]);
  cone(A, 0, H + 0.95, 0, R1 + 0.55, 2.5 * s, { seg: 34 });
  // Door with a dressed surround, on the lee side; windows up the tower, their shutters open.
  const opening = (a, y, w, h, door) => A.at(0, 0, 0, a, () => {
    // Set out to the tower's widest behind it: the wall leans away above.
    const r = door ? R0 + 0.36 : R0 + (R1 - R0) * y / H + 0.08;
    A.box('glassDark', [w, h, 0.2], [0, y + h / 2, r - 0.06], { solid: false });
    for (const e of [-1, 1]) A.box('coping', [0.22, h + 0.1, 0.42], [e * (w / 2 + 0.1), y + h / 2, r - 0.08], { c: 0.03 });
    A.box('coping', [w + 0.6, 0.26, 0.46], [0, y + h + 0.12, r - 0.08], { c: 0.03 });
    if (door) { A.box('paintBlue', [w - 0.06, h - 0.04, 0.08], [0, y + h / 2, r + 0.06], { c: 0.01 }); for (const yy of [0.35, h - 0.45]) A.box('darkSteel', [w - 0.2, 0.08, 0.03], [0, y + yy, r + 0.12], { solid: false }); } else {
      A.box('coping', [w + 0.4, 0.14, 0.5], [0, y - 0.05, r], { c: 0.02 });
      for (const e of [-1, 1]) A.box('paintBlue', [w / 2, h, 0.05], [e * (w * 0.75 + 0.22), y + h / 2, r + 0.1], { rot: [0, e * 0.35, 0] });
    }
  });
  opening(Math.PI / 2, 0.95, 1.3, 2.3, true);
  opening(Math.PI, 3.6 * s, 0.7, 1.1); opening(0, 5.8 * s, 0.7, 1.0); opening(-Math.PI / 2, 5.0 * s, 0.7, 1.1); opening(Math.PI / 2, 6.2 * s, 0.7, 1.0);
  // The tail pole that turns the head to the wind, braced, its foot chained to a post.
  A.beam('timber', [R1, H + 0.7, 0], [6.4 * s, 1.2, 0], 0.2);
  for (const e of [-1, 1]) A.beam('timber', [1.0, H + 0.6, e * (R1 - 0.3)], [5.4 * s, 2.6, 0], 0.13);
  A.span('timberDark', 6.4 * s - 0.12, 6.4 * s + 0.12, 0, 1.4, -0.12, 0.12);
  // Lime runs and salt at the foot.
  for (let i = 0; i < 5; i++) { const a = 0.6 + i * 1.23 + seed; saltDrape(A, [Math.sin(a) * (R0 + 0.3), 1.45, Math.cos(a) * (R0 + 0.3)], [Math.sin(a + 0.35) * (R0 + 0.3), 1.45, Math.cos(a + 0.35) * (R0 + 0.3)], [Math.sin(a + 0.17), 0, Math.cos(a + 0.17)], 0.5, seed * 9 + i); }
  A.cyl('darkSteel', 0.16, 0.16, 2.6, 12, [-R1 - 0.35, H + 0.45, 0], { rot: [0, 0, Math.PI / 2 + 0.05] });
  return { H, R1 };
}

/** The head: a hub, eight spars, the ring of stays and eight canvas sails, turning about x. */
function rotor(w, s, seed) {
  const A = new Assembly(w, `mill-sails-${seed}`, { cell: 1e6, whole: true });
  const L = 6.7 * s, n = 8;
  A.cyl('timberDark', 0.32, 0.36, 0.9, 14, [0, 0, 0], { rot: [0, 0, Math.PI / 2], bevel: 0.04 });
  A.cyl('timberDark', 0.05, 0.13, 2.3, 8, [-1.5, 0, 0], { rot: [0, 0, Math.PI / 2] });
  const at = (a, r, x = 0) => [x, Math.cos(a) * r, Math.sin(a) * r];
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.28318, b = a + 6.28318 / n;
    A.rod('timberDark', at(a, 0.2), at(a, L), 0.075, 7, { r2: 0.04 });
    A.rod('timberDark', [-2.6, 0, 0], at(a, L * 0.97), 0.014, 4);
    A.rod('timberDark', at(a, L * 0.97), at(b, L * 0.97), 0.014, 4);
    // The sail: laced to its spar, its sheet made fast to the next one, bellied by the wind.
    const c = CANVAS[(seed + (i % 2) * (1 + seed % 3)) % CANVAS.length];
    const grid = [];
    for (let j = 0; j <= 7; j++) {
      const r = L * (0.17 + 0.78 * j / 7), row = [], reach = 0.6 * (1 - Math.pow(j / 7, 1.15));
      for (let q = 0; q <= 5; q++) { const f = q / 5, da = (b - a) * reach * f, belly = Math.sin(f * Math.PI * 0.8) * Math.sin((j / 7) * Math.PI) * 0.5 * s; row.push(at(a + da, r * (1 - f * 0.05), 0.05 + belly + f * 0.22)); }
      grid.push(row);
    }
    A.geo('canvas', sheet(grid, { color: (j, q) => { const k = 0.9 + 0.1 * Math.sin(j * 2.1 + q) - (j % 2 ? 0.05 : 0); return c.map(v => v * k); } }), null, { solid: false });
  }
  return A.mover();
}

/** The screw in its trough, from the pan's brine up over the bund to a launder. */
function screw(w, s, seed) {
  const len = 5.6, r = 0.42, turns = 11, A = new Assembly(w, `mill-screw-${seed}`, { cell: 1e6, whole: true });
  A.cyl('timber', 0.1, 0.1, len, 8, [0, 0, 0]);
  const grid = [[], []];
  for (let i = 0; i <= turns * 12; i++) { const a = i / 12 * 6.28318, y = -len / 2 + len * i / (turns * 12); for (const [j, rr] of [[0, 0.09], [1, r]]) grid[j].push([Math.cos(a) * rr, y, Math.sin(a) * rr]); }
  A.geo('timber', sheet(grid), null, { solid: false });
  void s;
  return A.mover();
}

export function buildMills(w) {
  const group = new THREE.Group();
  group.name = 'sail-mills';
  const A = new Assembly(w, 'sail-mills', { cell: 1000 });
  const moving = [], movers = [];
  MILLS.forEach((m, i) => {
    const y = LEVEL[m.terrace] + PAN.floor, s = m.s;
    let head;
    A.at(m.x, y, m.z, 0, () => {
      head = tower(A, s, i + 1);
      saltHeap(A, 5.4 * s, 0, 3.0 * s, 1.3, 60 + i, { seg: 16, rings: 5 });
      // The screw's trough: half a drum of staves on a slope, a box at its head, a spout.
      const a = [-3.6 * s, 0.25, 4.6 * s], b = [1.4, 2.7, 4.6 * s];
      for (let q = 0; q < 6; q++) { const t = Math.PI * (q + 0.5) / 6, o = [0, -Math.sin(t) * 0.52, Math.cos(t) * 0.52]; A.beam('timber', a.map((v, k) => v + o[k]), b.map((v, k) => v + o[k]), [0.05, 0.26]); }
      for (const t of [0.12, 0.88]) { const c = a.map((v, k) => v + (b[k] - v) * t); for (const e of [-1, 1]) A.beam('timberDark', [c[0], -0.1, c[2] + e * 0.75], [c[0], c[1] + 0.45, c[2] + e * 0.6], 0.13); }
      A.box('timber', [1.1, 0.7, 1.2], [b[0] + 0.7, b[1] - 0.1, b[2]], { c: 0.02 });
      A.rod('darkSteel', [b[0], b[1], b[2]], [0.4, 3.1, 3.0 * s], 0.05, 8);
    });
    const ro = rotor(w, s, i + 1);
    ro.position.set(m.x - head.R1 - 1.75, y + head.H + 0.52, m.z);
    moving.push(ro);
    const sc = screw(w, s, i + 1);
    const p = new THREE.Vector3(-3.6 * s, 0.25, 4.6 * s), q = new THREE.Vector3(1.4, 2.7, 4.6 * s);
    const holder = new THREE.Group();
    holder.position.set(m.x + (p.x + q.x) / 2, y + (p.y + q.y) / 2, m.z + p.z);
    holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize());
    holder.userData.noMerge = holder.userData.mover = true;
    holder.add(sc);
    moving.push(holder);
    const speed = 0.42 + (i % 3) * 0.07;
    movers.push({ update(t) { ro.rotation.x = t * speed + i; sc.rotation.y = -t * speed * 3.2; } });
  });
  const g = A.done({ walkThrough: true });
  g.name = 'sail-mills';
  for (const m of moving) g.add(m);
  g.userData.movers = movers;
  return g;
}
