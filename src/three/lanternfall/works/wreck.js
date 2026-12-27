/**
 * lanternfall/works/wreck.js — the mail airship that came down on the south plain: a rigid ship of eighty-odd metres, its back broken, the bow half
 * into the snow, the stern propped on its lower fin.
 *
 * The hull is the real thing's: polygonal rings of triangular lattice girder every few metres, girders running fore and aft through their
 * corners, wires crossed in each panel, doped cotton laced over it. `hull(t)` is its radius at `t` of its length. One `warp` bends every point, so
 * girder, wire and cloth are all buckled the same way; what lies under the snow is left out.
 */

import * as THREE from 'three';
import { Works, TAU, mix, mix3, rng, fbm2, dist3 } from './kit.js';

const LEN = 84, RAD = 8.4, SIDES = 16;
const hull = t => RAD * (t < 0.3 ? Math.pow(Math.max(0, 1 - ((0.3 - t) / 0.3) ** 2), 0.55) : Math.pow(Math.max(0, 1 - ((t - 0.3) / 0.72) ** 2.1), 0.95));

/** The bow and the stern: which stretch of the ship, and how it lies (its own +z runs aft from t0). */
export const PARTS = [
  { id: 'bow', t0: 0.0, t1: 0.47, at: [66, 7.7, 112], yaw: -Math.PI / 2 + 0.1, pitch: -0.045, roll: 0.24, seed: 5 },
  { id: 'stern', t0: 0.5, t1: 1.0, at: [21, 7.4, 119.5], yaw: -Math.PI / 2 - 0.16, pitch: -0.10, roll: -0.12, seed: 9 }
];

function section(A, p) {
  const r = rng(p.seed * 1013), step = 4.2, n = Math.round((p.t1 - p.t0) * LEN / step), T = i => mix(p.t0, p.t1, i / n), broken = p.id === 'bow' ? n : 0;
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(p.pitch, p.yaw, p.roll, 'YXZ')).setPosition(...p.at);
  const warp = (t, k) => {
    // `k` in sides round from the top; the hull sags on itself where nothing holds it, worst toward the break.
    const a = k / SIDES * TAU, R = Math.max(0.5, hull(t)), near = Math.exp(-Math.abs((t - T(broken)) * LEN) / 6), z = (t - p.t0) * LEN;
    const buck = (fbm2(k * 0.7 + p.seed, z * 0.16, 41, 2) - 0.5) * (0.5 + 3.4 * near), droop = Math.max(0, Math.cos(a)) * (0.35 + 2.2 * near);
    return [Math.sin(a) * (R + buck + droop * 0.35), Math.cos(a) * (R + buck * 0.7) - droop, z + (fbm2(k * 0.9, p.seed * 3 + z * 0.1, 43, 2) - 0.5) * (0.3 + 4.2 * near)];
  };
  A.within(m, () => {
    const girder = (a, b, w, bays) => { if (dist3(a, b) < 0.4) return; A.lattice('duralumin', a, b, w, w, { sides: 3, n: bays, chord: 0.042, brace: 0.013, batten: false, solid: false, seg: 3 }); A.boxes.push(...seg(A, a, b)); };
    for (let i = 0; i <= n; i++) for (let k = 0; k < SIDES; k++) {
      const t = T(i), near = i === broken;
      const R = hull(t);
      // A ring's side; at the break some are gone.
      if (R > 0.9 && !(near && r() < 0.35)) girder(warp(t, k), warp(t, k + 1), Math.min(0.42, R * 0.16), Math.max(2, Math.round(R * 0.7)));
      if (i < n && !(near && r() < 0.3)) {
        const a = warp(t, k), b = warp(T(i + 1), k), c = warp(T(i + 1), k + 1), d = warp(t, k + 1);
        if (Math.max(hull(t), hull(T(i + 1))) > 1.4 || k % 2 === 0) girder(a, b, Math.min(0.34, 0.1 + R * 0.05), 7);
        // Between two main rings a lighter hoop; wires across each panel, some parted.
        const t5 = (t + T(i + 1)) / 2; if (R > 1.5) A.bar('duralumin', warp(t5, k), warp(t5, k + 1), 0.028, 5);
        if (r() < 0.8) A.bar('steelOut', a, c, 0.007, 3); if (r() < 0.8) A.bar('steelOut', d, b, 0.007, 3);
        // The cloth: whole low down and to windward, in ribbons on top, gone at the break.
        const high = Math.cos((k + 0.5) / SIDES * TAU), world = A.world(a)[1], keep = 0.78 - 0.72 * Math.max(0, high + 0.35) - 0.8 * Math.exp(-Math.abs(i + 0.5 - broken) / 1.4) + (fbm2(i * 0.5, k * 0.5, p.seed + 70, 2) - 0.5) * 2.2;
        if (keep > 0.16 && world > -2) {
          const full = keep > 0.72, rip = full ? 1 : 0.35 + r() * 0.5, from = r() < 0.5, ax = r() * 9;
          const cen = warp(t5, k + 0.5), axis = [0, 0, cen[2]];
          A.skin('envelope', 7, 8, (u, v) => {
            const hem = full ? 1 : Math.min(1, rip + (fbm2(u * 5 + ax, k, 77, 3) - 0.5) * 1.1), q = Math.max(0.02, v * hem), w = from ? q : 1 - q;
            const pt = mix3(mix3(a, b, u), mix3(d, c, u), w), belly = 0.32 * Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, full ? w : q * 0.9)), loose = full ? 0 : 0.9 * q * q * (0.4 + fbm2(u * 3 + ax, v * 2, 79, 2));
            const out = 1.012, dx = pt[0] - axis[0], dy = pt[1] - axis[1], l = Math.hypot(dx, dy) || 1;
            return [dx * out - dx / l * (belly + loose), dy * out - dy / l * (belly + loose) - loose * 0.8, pt[2]];
          });
        }
      }
    }
    // The keel's walking way, along the bottom inside: planks on a light truss (seen through the ribs).
    for (let z = 1; z < (p.t1 - p.t0) * LEN * 0.8; z += 0.9) { const t = p.t0 + z / LEN, y = -hull(t) + 1.5; if (hull(t) > 3) { A.box('logOut', [0.5, 0.03, 0.8], [0, y, z], { solid: false }); A.bar('duralumin', [-0.4, y, z], [0, y - 1.1, z], 0.014, 4); A.bar('duralumin', [0.4, y, z], [0, y - 1.1, z], 0.014, 4); } }
    if (p.id === 'bow') {
      // The nose cap and its mooring cone.
      A.within([0, 0, 0.25], () => { A.lathe('duralumin', [[0.001, 1.25], [0.12, 1.2], [0.2, 0.85], [0.5, 0.55], [1.4, 0.2], [2.4, -0.35]], 24, [0, 0, 0], { solid: false }); A.ring('steelOut', 0, 0.55, 0, 0.52, 0.05, { n: 20 }); }, [-Math.PI / 2, 0, 0]);
      // An engine car still on its struts, on the side toward the camp.
      A.within(new THREE.Matrix4().makeRotationZ(0).setPosition(10.1, -0.4, 25), () => engineCar(A, true));
      for (const [y, z] of [[2.4, 23.6], [2.4, 27], [-3.4, 23.6], [-3.4, 27]]) A.rod('duralumin', [Math.sqrt(Math.max(1, RAD * RAD - y * y)) - 0.1, y, z], [9.5, -0.4 + Math.sign(y) * 0.6, mix(z, 25.2, 0.55)], 0.05, 8);
    } else tail(A, p, warp);
  });
}
/** The boxes of a slanted member, in short lengths so that a long one is not measured by the room it slants across. */
function seg(A, a, b) {
  const n = Math.max(1, Math.round(dist3(a, b) / 1.6)), out = [];
  for (let i = 0; i < n; i++) { const q = new THREE.Box3().setFromPoints([new THREE.Vector3(...A.world(mix3(a, b, i / n))), new THREE.Vector3(...A.world(mix3(a, b, (i + 1) / n)))]).expandByScalar(0.12); const c = q.getCenter(new THREE.Vector3()); if (q.max.y > A.w.plan.landHeight(c.x, c.z)) out.push(q); }
  return out;
}

/** The four fins, their ribs showing, a rudder and an elevator hanging off their hinges. */
function tail(A, p, warp) {
  const t0 = 0.76, t1 = 0.955, z0 = (t0 - p.t0) * LEN, z1 = (t1 - p.t0) * LEN, r = rng(515), H = 6.6;
  for (let f = 0; f < 4; f++) A.within(new THREE.Matrix4().makeRotationZ(f * Math.PI / 2), () => {
    const at = (u, v) => { const z = mix(z0, z1, u), R = hull(mix(t0, t1, u)); const top = R + H * Math.min(1, Math.pow(u * 1.25, 0.8)); return [0, mix(R, top, v), z]; }, thick = (u, v) => 0.42 * (1 - 0.75 * v) * (1 - 0.45 * u);
    const n = 6, low = f === 2;
    for (let i = 0; i <= n; i++) { const u = i / n; for (const s of [-1, 1]) { const a = at(u, 0), b = at(u, 1); a[0] = s * thick(u, 0); b[0] = s * thick(u, 1); A.rod('duralumin', a, b, 0.045, 6, { solid: true }); } for (let k = 0; k < 5; k++) { const a = at(u, k / 5), b = at(u, (k + 1) / 5), q = k % 2 ? 1 : -1; a[0] = q * thick(u, k / 5); b[0] = -q * thick(u, (k + 1) / 5); A.bar('duralumin', a, b, 0.02, 4); } }
    for (const v of [0.33, 0.66, 1]) for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= n; i++) { const q = at(i / n, v); q[0] = s * thick(i / n, v); pts.push(q); } A.run('duralumin', pts, 0.038, 5); }
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
      if (r() < (low ? 0.15 : 0.36)) continue;
      const rip = r() < 0.6 ? 1 : 0.4 + r() * 0.4, q = r() * 9;
      A.skin('envelope', 5, 5, (u, v) => { const hem = rip === 1 ? 1 : Math.min(1, rip + (fbm2(u * 4 + q, 3, 81, 2) - 0.5) * 0.9), U = (i + u) / n, V = (k + v * hem) / 3, pt = at(U, V); pt[0] = s * (thick(U, V) + 0.02 - 0.09 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v)); return pt; }, { flip: s < 0 });
    }
    // The moving surface behind it, knocked aside.
    const hinge = at(1, 0.06), swing = [0.35, -0.5, 0.15, 0.7][f];
    A.within(new THREE.Matrix4().makeRotationY(swing).setPosition(0, hinge[1], z1 + 0.15), () => {
      const hh = H * 0.86, c = 2.1; for (let i = 0; i <= 5; i++) A.bar('duralumin', [0, hh * i / 5, 0], [0, hh * i / 5, c * (1 - 0.3 * Math.abs(i / 2.5 - 1))], 0.03, 5);
      A.rod('duralumin', [0, 0, 0], [0, hh, 0], 0.055, 8); A.run('duralumin', Array.from({ length: 6 }, (_, i) => [0, hh * i / 5, c * (1 - 0.3 * Math.abs(i / 2.5 - 1))]), 0.03, 5);
      for (let i = 0; i < 5; i++) if (r() > 0.25) for (const s of [-1, 1]) A.skin(f % 2 ? 'envelope' : 'flagCloth', 4, 3, (u, v) => { const y = hh * (i + u) / 5, w = c * (1 - 0.3 * Math.abs((i + u) / 2.5 - 1)); return [s * (0.05 * (1 - v) + 0.005), y, w * v]; }, { flip: s > 0 });
    });
  });
  A.within([0, 0, (1 - p.t0) * LEN - 0.9], () => A.lathe('duralumin', [[1.3, -1.4], [0.9, -0.4], [0.35, 0.7], [0.001, 1.3]], 16, [0, 0, 0], { solid: false }), [Math.PI / 2, 0, 0]);
}

/** An engine car: a riveted egg with a window for the mechanic, radiators, and a two-bladed wooden propeller. */
function engineCar(A, whole) {
  A.within([0, 0, 0], () => {
    A.lathe('duralumin', [[0.001, -2.3], [0.35, -2.2], [0.75, -1.6], [0.98, -0.7], [1.0, 0.3], [0.86, 1.2], [0.5, 1.9], [0.22, 2.2], [0.2, 2.35]], 24, [0, 0, 0], { solid: true });
    for (const [y, q] of [[-1.6, 0.765], [-0.7, 0.99], [0.3, 1.01], [1.2, 0.87]]) A.ring('duralumin', 0, y, 0, q, 0.022, { n: 24 });
  }, [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) { A.box('glassDark', [0.04, 0.42, 0.7], [s * 0.97, 0.28, -0.35], { solid: false }); for (let i = 0; i < 6; i++) A.box('ironBlack', [0.05, 0.03, 0.8], [s * 0.93, -0.55 + i * 0.07, 0.6], { rot: [0, s * 0.12, 0], solid: false }); }
  A.cyl('ironBlack', 0.07, 0.07, 1.1, 10, [0.35, 1.15, 0.3], { rot: [0.3, 0, 0], solid: false });
  A.within([0, 0, 2.42], () => { A.lathe('brassOut', [[0.001, 0.28], [0.12, 0.22], [0.19, 0], [0.19, -0.1]], 16, [0, 0, 0], { solid: false }); }, [Math.PI / 2, 0, 0]);
  A.within(new THREE.Matrix4().makeRotationZ(whole ? 0.5 : 1.3).setPosition(0, 0, 2.42), () => { for (const s of [-1, 1]) { if (!whole && s < 0) { A.box('logOut', [0.3, 0.7, 0.09], [0, -0.4, 0], { rot: [0, 0.4, 0.05], solid: false }); continue; }
    A.skin('logOut', 8, 10, (u, v) => { const y = mix(0.1, 2.0, v), c = 0.34 * Math.sin(Math.PI * Math.min(1, 0.22 + v * 0.74)) ** 0.7, tw = mix(1.1, 0.25, v), a = u * TAU, x = Math.cos(a) * c / 2, z = Math.sin(a) * 0.05 * (1 - v * 0.6); return [(x * Math.cos(tw) + z * Math.sin(tw)) * s, y * s, -x * Math.sin(tw) + z * Math.cos(tw)]; }, { solid: false }); } });
}

/** The control car, torn off and lying by itself: a long glazed cabin with a wheelhouse at its front end. */
function controlCar(A) {
  const L = 9.4, prof = [[-L / 2, 0.45], [-L / 2 + 0.5, 0.95], [-L / 2 + 1.5, 1.2], [L / 2 - 2.5, 1.2], [L / 2 - 0.9, 0.85], [L / 2, 0.25]];
  const half = z => { for (let i = 1; i < prof.length; i++) if (z <= prof[i][0]) return mix(prof[i - 1][1], prof[i][1], (z - prof[i - 1][0]) / (prof[i][0] - prof[i - 1][0])); return 0.25; };
  const band = (key, y0, y1, k0, k1, solid) => { for (const s of [-1, 1]) A.skin(key, 26, 1, (u, v) => { const z = mix(-L / 2, L / 2, u); return [s * half(z) * mix(k0, k1, v), mix(y0, y1, v), z]; }, { flip: s > 0, solid }); };
  band('duralumin', -1.25, -0.95, 0.55, 0.88); band('duralumin', -0.95, 0.12, 0.88, 1, true); band('glassDark', 0.12, 0.88, 0.985, 0.965); band('duralumin', 0.88, 1.18, 0.98, 0.9);
  for (const [y, k, f] of [[-1.25, 0.55, false], [1.18, 0.9, true]]) A.skin('duralumin', 26, 2, (u, v) => { const z = mix(-L / 2, L / 2, u); return [(v * 2 - 1) * half(z) * k, y + (f ? 0.08 * (1 - (v * 2 - 1) ** 2) : 0), z]; }, { flip: f, solid: true });
  A.box('duralumin', [0.9, 2.3, 0.05], [0, 0, -L / 2 + 0.02], { solid: false });
  // Window bars, belts of rivets, a rail under the floor.
  for (let i = 0; i <= 16; i++) { const z = mix(-L / 2 + 0.05, L / 2 - 0.05, i / 16); for (const s of [-1, 1]) A.beam('duralumin', [s * half(z) * 1.0, 0.1, z], [s * half(z) * 0.98, 0.9, z], [0.05, 0.05], { solid: false }); }
  for (const [y, k] of [[0.12, 1.012], [0.88, 0.99], [-0.95, 0.9]]) for (const s of [-1, 1]) A.run('duralumin', Array.from({ length: 27 }, (_, i) => { const z = mix(-L / 2, L / 2, i / 26); return [s * half(z) * k, y, z]; }), 0.022, 5);
  for (const z of [-3.2, -0.6, 2.2]) for (const s of [-1, 1]) A.bar('duralumin', [s * 0.9, 1.15, z], [s * (1.25 + z * 0.06), 2.2 + 0.3 * s, z + 0.3], 0.05, 7, { solid: true });
  A.door(1.23, -0.92, -1.5, Math.PI / 2 + 0.0, 0.75, 1.85, { key: 'duralumin', frame: 'duralumin' });
  A.cyl('rubber', 0.42, 0.42, 0.3, 20, [0, -1.45, 1.2], { rot: [0, 0, Math.PI / 2] }); A.snow(-0.95, 0.95, -3.4, 2.4, 1.24, 0.26, { seed: 5 });
}

export function buildWreck(w) {
  const A = new Works(w, 'lanternfall-airship', { cell: 60 });
  for (const p of PARTS) section(A, p);
  const g = (x, z) => w.plan.landHeight(x, z);
  A.within(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.05, 1.05, 0.2, 'YXZ')).setPosition(45, g(45, 99) + 1.0, 99), () => controlCar(A));
  A.within(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.35, 2.4, 0.5, 'YXZ')).setPosition(3, g(3, 103) + 0.55, 103), () => engineCar(A, false));
  // Snow run up against the wreck on the side the wind comes from and drifted out behind it.
  A.bank([60, 0, 104.5], [26, 0, 109], 5.5, 2.3, 1, 3); A.bank([26, 0, 122], [62, 0, 119], 7, 2.6, 1, 6); A.bank([18, 0, 112.4], [-8, 0, 118], 4.5, 1.5, 1, 9);
  A.drift(45, 99, 1.2, 6.2, 0.9, 2, 28); A.drift(3, 103, 0.6, 3.2, 0.6, 7, 20);
  // What it carried: mail sacks, crates, a trail of them between the car and the hull; broken girders; lengths of cloth on the snow.
  const r = rng(808);
  for (let i = 0; i < 34; i++) {
    const t = r(), x = mix(46, 8, t) + (r() - 0.5) * 9, z = mix(101, 105, t) + (r() - 0.5) * 6, y = g(x, z);
    if (i % 3 === 0) A.piece(['crate', 'box', 'case'][i % 9 / 3 | 0], [x, y - 0.12, z], r() * 6, 1, { tip: (r() - 0.5) * 0.7 });
    else { const s = new THREE.SphereGeometry(1, 12, 8), q = s.attributes.position, sq = (v, e) => Math.sign(v) * Math.abs(v) ** e; for (let k = 0; k < q.count; k++) { const a = q.getX(k), b = q.getY(k), c = q.getZ(k); q.setXYZ(k, sq(a, 0.6) * 0.42 * (1 + 0.1 * Math.sin(c * 5 + i)), sq(b, 0.8) * 0.17 * (1 - 0.3 * a), sq(c, 0.6) * 0.27); } s.computeVertexNormals(); A.geo('sackOut', s, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5)).setPosition(x, y + 0.09, z), { solid: false }); }
  }
  for (let i = 0; i < 9; i++) { const x = mix(20, 27, r()), z = mix(107, 124, r()), a = r() * TAU, l = 1.6 + r() * 2.6, y = g(x, z); A.lattice('duralumin', [x, y + 0.1, z], [x + Math.cos(a) * l, y + 0.15 + r() * 1.3, z + Math.sin(a) * l], 0.34, 0.3, { sides: 3, chord: 0.042, brace: 0.013, solid: false }); }
  for (let i = 0; i < 6; i++) { const x = mix(10, 56, r()), z = mix(101, 107, r()), a = r() * 6, W = 1.5 + r() * 2, H = 1.2 + r() * 1.6; A.skin('envelope', 10, 8, (u, v) => { const lx = (u - 0.5) * W, lz = (v - 0.5) * H * (0.7 + 0.5 * fbm2(u * 3, i, 5, 2)), px = x + Math.cos(a) * lx - Math.sin(a) * lz, pz = z + Math.sin(a) * lx + Math.cos(a) * lz; return [px, g(px, pz) + 0.03 + 0.28 * fbm2(px * 1.4, pz * 1.4, 88, 3) * Math.min(1, 5 * Math.min(u, 1 - u, v, 1 - v)), pz]; }, { flip: true }); }
  return { groups: [A.done()] };
}
