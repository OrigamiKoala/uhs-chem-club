/**
 * ember/works/ropeway.js — THE ROPEWAY: sulphur from the works in the east to the railhead in the west, over the whole terrace, bucket after bucket.
 *
 * A bicable line. Each bucket hangs by four wheels from a fixed track rope, thick and tight, and is pulled by a thin hauling rope that never stops and
 * runs in a loop from one bullwheel to the other. Full ones go west on the north side; the empty ones come home on the south.
 */

import * as THREE from 'three';
import { EmberWorks, TAU, mix, wheel, kit } from './kit.js';

const Z = 22, R = 1.9, XA = 104.5, XB = -62.5;
/** [x, height of the rope there]: the stations' ends and the towers between them. */
const STOPS = [[XA, 25.4], [70, 38], [24, 42], [-20, 41], [-49, 35], [XB, 25.4]];
const V = 2.0;

/** The rope's height over x: a shallow parabola between each pair of supports. */
export function ropeY(x) {
  for (let i = 1; i < STOPS.length; i++) {
    const [x0, y0] = STOPS[i - 1], [x1, y1] = STOPS[i];
    if (x <= x0 && x >= x1) { const t = (x0 - x) / (x0 - x1), L = x0 - x1; return mix(y0, y1, t) - 4 * t * (1 - t) * L * L / 1500; }
  }
  return STOPS[0][1];
}

export function buildRopeway(W) {
  const w = new EmberWorks(W, 'works-ropeway', { cell: 90 }), land = W.plan.landHeight;
  // Ropes.
  const n = kit.lite ? 40 : 96;
  for (const s of [-1, 1]) { const line = dy => Array.from({ length: n + 1 }, (_, i) => { const x = mix(XA, XB, i / n); return [x, ropeY(x) + dy, Z + s * R]; }); w.tube('steel', line(0), 0.036, 6, n * 2); w.tube('cable', line(-0.62), 0.018, 5, n * 2); }
  // Towers.
  for (const [x, y] of STOPS.slice(1, -1)) {
    const g = Math.min(...[-1.8, 1.8].flatMap(a => [-1.8, 1.8].map(b => land(x + a, Z + b)))), H = y - g;
    w.at(x, g, Z, 0, () => {
      for (const a of [-1.5, 1.5]) for (const b of [-1.5, 1.5]) { const h = land(x + a, Z + b) - g; w.span('concrete', a - 0.55, a + 0.55, -1.2, h + 0.4, b - 0.55, b + 0.55, { c: 0.04 }); }
      w.lattice('greenP', [0, 0.3, 0], [0, H - 1.0, 0], 3.0, 1.1, { n: Math.round(H / 2.6), chord: 0.11, brace: 0.036, cross: true });
      // The head: a cross-arm, its knees, the saddles the track ropes lie in and the sheaves under them.
      w.joist('greenP', [0, H - 0.95, -R - 0.7], [0, H - 0.95, R + 0.7], 0.34, 0.26); for (const s of [-1, 1]) { w.beam('greenP', [0, H - 2.4, s * 0.5], [0, H - 1.1, s * (R - 0.1)], [0.14, 0.14], { solid: false });
        w.beam('greenP', [0, H - 0.9, s * (R + 0.42)], [0, H - 0.1, s * (R + 0.42)], [0.14, 0.18], { solid: false }); w.beam('greenP', [0, H - 0.12, s * (R + 0.46)], [0, H - 0.12, s * R], [0.12, 0.12], { solid: false });
        w.tube('darkSteel', Array.from({ length: 9 }, (_, k) => { const u = k / 8 * 2 - 1; return [u * 1.1, H - 0.075 - u * u * 0.09, s * R]; }), 0.05, 7, 16); w.beam('greenP', [-0.75, H - 0.78, s * R], [0.75, H - 0.78, s * R], [0.05, 0.1], { solid: false }); for (const a of [-0.6, 0.6]) w.cyl('gearDark', 0.15, 0.15, 0.07, 16, [a, H - 0.78, s * R], { rot: [Math.PI / 2, 0, 0], solid: false }); }
      w.deck(-0.8, 0.8, -1.4, 1.4, H - 2.45, { t: 0.04 }); w.rail('yellowP', [[-0.78, H - 2.43, -1.38], [0.78, H - 2.43, -1.38], [0.78, H - 2.43, 1.38], [-0.78, H - 2.43, 1.38]], { close: true, step: 1.4 });
      w.run('galv', [[-1.52, 0.6, -0.22], [-0.62, H - 1.4, -0.22]], 0.026, 5); w.run('galv', [[-1.52, 0.6, 0.22], [-0.62, H - 1.4, 0.22]], 0.026, 5); for (let q = 0.03; q < 1; q += (kit.lite ? 1.2 : 0.34) / H) w.bar('galv', [mix(-1.52, -0.62, q), mix(0.6, H - 1.4, q), -0.22], [mix(-1.52, -0.62, q), mix(0.6, H - 1.4, q), 0.22], 0.013, 4);
    });
  }
  // The two stations: a braced bent frame under a sheet roof, the turn rail inside it.
  for (const [x, s, load] of [[XA, 1, true], [XB, -1, false]]) {
    const y = STOPS[0][1], cx = x + s * 1.2, F = Math.min(land(cx - 3, Z), land(cx + 3, Z), land(cx, Z - 3), land(cx, Z + 3)), D = 21.4;
    w.at(cx, 0, Z, 0, () => {
      for (const a of [-3.6, 0, 3.6]) for (const b of [-3.1, 3.1]) { const g = land(cx + a, Z + b); w.column('greenP', a, b, g, y + 1.9, { d: 0.28, b: 0.26 }); w.span('concrete', a - 0.5, a + 0.5, g - 1, g + 0.14, b - 0.5, b + 0.5, { c: 0.03, solid: false }); }
      for (const b of [-3.1, 3.1]) { w.joist('greenP', [-4.2, y + 1.7, b], [4.2, y + 1.7, b], 0.34, 0.2); w.joist('greenP', [-3.6, D, b], [3.6, D, b], 0.3, 0.2); for (const [a0, a1] of [[-3.6, 0], [0, 3.6]]) w.cross('greenP', [a0, F + 0.6, b], [a0, D - 0.3, b], [a1, F + 0.6, b], [a1, D - 0.3, b], 0.032); }
      for (const a of [-3.6, 0, 3.6]) { w.joist('greenP', [a, y + 1.95, -3.7], [a, y + 1.95, 3.7], 0.3, 0.18); w.joist('greenP', [a, D, -3.1], [a, D, 3.1], 0.3, 0.2); w.beam('greenP', [a, y + 2.1, -3.7], [a, y + 3.3, 0], [0.14, 0.2], { solid: false }); w.beam('greenP', [a, y + 2.1, 3.7], [a, y + 3.3, 0], [0.14, 0.2], { solid: false }); }
      for (const b of [-1, 1]) w.box('sheetR', [9, 0.05, 4.2], [0, y + 2.78, b * 1.98], { rot: [b * 0.312, 0, 0] }); w.box('galv', [9.05, 0.06, 0.5], [0, y + 3.44, 0], { solid: false });
      w.deck(-4.0, 4.0, -3.4, 3.4, D + 0.16); w.rail('yellowP', [[s * -4.0, D + 0.16, -3.36], [s * 4.0, D + 0.16, -3.36], [s * 4.0, D + 0.16, 3.36], [s * -4.0, D + 0.16, 3.36]], { toe: 'yellowP' });
      // The rail the buckets ride round the end, hung from the roof beams.
      const rail = [[-s * 3.8, -R], ...Array.from({ length: 17 }, (_, k) => { const a = -Math.PI / 2 + k / 16 * Math.PI; return [-s * 1.2 + s * Math.cos(a) * R, Math.sin(a) * R]; }), [-s * 3.8, R]]; w.tube('steel', rail.map(([a, b]) => [a, y, b]), 0.05, 7, 60); for (const [a, b] of [[-s * 3.4, -R], [-s * 3.4, R], [s * 0.7, 0]]) w.bar('darkSteel', [a, y + 0.05, b], [a, y + 1.8, b], 0.04, 6);
      w.cyl('darkSteel', 0.14, 0.18, 2.5, 14, [-s * 1.2, y + 0.55, 0], {}); w.box('greenP', [0.9, 0.5, 0.9], [-s * 1.2, y + 1.55, 0], { c: 0.04 });
      if (load) { // Chutes from the hopper over the full line, the hopper's legs, and the winding house.
        w.box('blueP', [1.7, 1.2, 1.6], [2.4, y - 0.1, -2.1], { c: 0.03, solid: false }); w.cyl('gearRed', 0.32, 0.32, 0.8, 18, [2.9, D + 0.7, 1.9], { rot: [0, 0, Math.PI / 2] }); w.box('greyP', [1.2, 0.9, 0.9], [2.0, D + 0.65, 1.9], { c: 0.04 });
      } else { w.slab('rusted', [[-0.7, 0.5], [0.7, 0.5], [1.5, 2.3], [-1.5, 2.3]], 1.6, [0.6, D - 2.2, -2.0]); w.beam('rusted', [0.6, D - 1.7, -2.0], [0.6, land(cx, Z - 5.4) + 2.3, -5.2], [0.8, 0.5]); for (let k = 0; k < 9; k++) { const lx = 0.6 + (k % 3 - 1) * 0.9, lz = -6.0 - (k % 4) * 0.4; w.lump('sulphur', [lx, land(cx + lx, Z + lz) + 0.35, lz], 0.9 + (k % 3) * 0.3, k); } }
      w.stair('darkSteel', [s * 4.3, land(cx + s * 4.3, Z + 7.6) + 0.04, 7.4], [s * 4.3, D + 0.16, 2.9], 0.9, { rail: 'yellowP', tread: 'perf' }); w.sign('sulphur', 2.6, [0, D + 1.0, 3.44], 0); w.bulkhead(0, D + 1.9, 3.25, Math.PI);
    });
  }
  // Bullwheels.
  const movers = [];
  for (const x of [XA, XB]) { const b = new EmberWorks(W, 'works-bullwheel', { cell: 1e4, sink: false }); b.within([0, 0, 0], () => wheel(b, 'gearDark', R, { spokes: 8, rim: 0.12, hub: 0.24, thick: 0.14 }), [Math.PI / 2, 0, 0]); const g = b.mover(); g.position.set(x, STOPS[0][1] - 0.62, Z); movers.push(g); }
  // The buckets: one shape, drawn sixteen times.
  const b = new EmberWorks(W, 'works-bucket', { cell: 1e4, sink: false });
  b.beam('gearDark', [-0.42, 0.07, 0], [0.42, 0.07, 0], [0.05, 0.12]); for (const a of [-0.32, 0.32]) b.cyl('gearDark', 0.11, 0.11, 0.05, 14, [a, 0.12, 0], { rot: [Math.PI / 2, 0, 0], solid: false });
  b.tube('gearDark', [[0, 0.07, 0.03], [0, -0.1, 0.24], [0, -0.7, 0.3], [0, -1.25, 0.22], [0, -1.45, 0]], 0.04, 6, 16); b.box('gearDark', [0.3, 0.12, 0.12], [0, -0.62, 0.04], {});
  for (const s of [-1, 1]) { b.beam('gearDark', [s * 0.86, -1.45, 0], [s * 0.86, -2.35, 0], [0.05, 0.09]); } b.beam('gearDark', [-0.88, -1.45, 0], [0.88, -1.45, 0], [0.06, 0.1]);
  { const o = [[-0.52, 0], [0.52, 0], [0.8, 0.5], [0.8, 1.02], [-0.8, 1.02], [-0.8, 0.5]]; b.slab('gearYellow', o, 1.0, [0, -2.95, 0]); b.box('gearDark', [1.68, 0.07, 1.1], [0, -1.94, 0], { solid: false }); for (const a of [-0.4, 0.4]) b.box('gearDark', [0.05, 0.9, 1.04], [a, -2.44, 0], { solid: false }); }
  b.lump('sulphur', [0, -1.9, 0], 1.25, 4, { squash: 0.55 });
  const proto = b.mover(), N = kit.lite ? 10 : 16, all = [], cars = new THREE.Group(); cars.name = 'works-ropeway-buckets'; cars.userData = { phys: 'ambient', noMerge: true, noWeather: true, partBoxes: [] };
  proto.traverse(m => { if (!m.isMesh) return; const full = m.material === W.M.sulphur, i = new THREE.InstancedMesh(m.geometry, m.material, N); i.name = m.name; i.frustumCulled = false; i.castShadow = false; i.receiveShadow = false; i.userData = { phys: 'ambient', full }; cars.add(i); all.push(i); });
  const S = XA - XB, C = Math.PI * R, T = 2 * (S + C), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), none = new THREE.Vector3(0.001, 0.001, 0.001), E = new THREE.Euler();
  const place = t => {
    for (let k = 0; k < N; k++) {
      const s = (t * V + k * T / N) % T; let x, z, yaw = 0, full = true;
      if (s < S) { x = XA - s; z = Z - R; } else if (s < S + C) { const a = (s - S) / R; x = XB - Math.sin(a) * R; z = Z - Math.cos(a) * R; yaw = a; full = false; } else if (s < 2 * S + C) { x = XB + (s - S - C); z = Z + R; yaw = Math.PI; full = false; } else { const a = (s - 2 * S - C) / R; x = XA + Math.sin(a) * R; z = Z + Math.cos(a) * R; yaw = Math.PI + a; full = a > 1.8; }
      E.set(0, yaw, 0); Q.setFromEuler(E); P.set(x, x > XA ? STOPS[0][1] : x < XB ? STOPS[0][1] : ropeY(x), z);
      for (const i of all) i.setMatrixAt(k, M.compose(P, Q, i.userData.full && !full ? none : one));
    }
    for (const i of all) i.instanceMatrix.needsUpdate = true;
  };
  place(3);
  return { groups: [w.done(), ...movers, cars], update(t) { place(t); for (const m of movers) m.rotation.y = -t * V / R; } };
}
