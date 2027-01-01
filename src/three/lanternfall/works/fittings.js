/**
 * lanternfall/works/fittings.js — what is built into the rooms themselves, in each host's own frame (`stations.js`): the observatory's slit, its
 * shutters and its telescope, the crawler's derrick and deck gear, and one big piece of kit in every other room.
 *
 * `Fitting` is the works' assembly with one difference: it pours its parts into the host's shell buckets, so they are drawn, hidden and lit with
 * the room they stand in.
 */

import * as THREE from 'three';
import { Works, solid, wheel, TAU, mix, mix3, rng, fbm2 } from './kit.js';
import { fresnelLens } from './lighthouse.js';

class Fitting extends Works {
  constructor(w, name) { super(w, name, { cell: 1000, sink: false }); }
  pour(b) { for (const { key, list } of this.buckets.values()) for (const g of list) b.add(key, g); return this; }
}
/** Fit out a host `h` with what `fn(A)` builds. */
export function fit(w, h, fn) { const A = new Fitting(w, `fit-${h.rm.id}`); fn(A); A.pour(h.b); }
const block = (h, lx, lz, hw, hd) => h.colliders.push(hd === undefined ? { lx, lz, r: hw } : { lx, lz, hw, hd });
/** Icicles from a cave's roof, clear of the bench and the ways to it. */
function drips(A, F, n, seed, key = 'carved') {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = mix(F.x0 + 0.5, F.x1 - 0.5, r()), z = mix(F.z0 + 0.4, F.z1 - 0.4, r()), out = Math.abs(x) / 7, l = (0.25 + r() * r() * 1.3) * (0.45 + 0.8 * out);
    if (Math.abs(x) < 2.8 && z > -2.1 && z < 5.2) continue;
    for (let k = 0; k < 3; k++) { const s = k ? 0.35 + r() * 0.3 : 1; A.cyl(key, (0.05 + l * 0.05) * s + 0.01, 0.004, l * s + 0.6, 7, [x + (k ? (r() - 0.5) * 0.4 : 0), F.T + 0.45 - (l * s + 0.6) / 2, z + (k ? (r() - 0.5) * 0.4 : 0)], { open: true }); }
  }
}

/* ====================================================================== the observatory */

/** The slit: a slot `hw` either side of the dome's middle line, from `el` over the zenith, looking along `az` (host frame, 0 = +z, toward +x). */
export const SLIT = { az: -1.1, hw: 0.95, y0: 5.0, back: 1.5 };
const sN = [Math.cos(SLIT.az), 0, -Math.sin(SLIT.az)], sD = [Math.sin(SLIT.az), 0, Math.cos(SLIT.az)];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** The planes round the slot, positive inside it (points measured from the dome's centre). */
const PLANES = [p => SLIT.hw - dot(p, sN), p => SLIT.hw + dot(p, sN), p => p[1] - SLIT.y0, p => dot(p, sD) + SLIT.back];
/** A panel with the slot cut from it: the triangles left. */
export function cutPanel(tri) {
  let left = [tri]; const out = [];
  for (const f of PLANES) {
    const next = [];
    for (const poly of left) {
      const a = [], b = [];
      poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], fp = f(p), fq = f(q); (fp >= 0 ? a : b).push(p); if ((fp >= 0) !== (fq >= 0)) { const m = mix3(p, q, fp / (fp - fq)); a.push(m); b.push(m); } });
      if (b.length > 2) out.push(b); if (a.length > 2) next.push(a);
    }
    left = next;
  }
  return out.flatMap(p => p.slice(2).map((q, i) => [p[0], p[i + 1], q]));
}
/** A strut with the slot cut from it: the lengths left. */
export function cutStrut(a, b) {
  let t0 = 0, t1 = 1;
  for (const f of PLANES) { const fa = f(a), fb = f(b); if (fa < 0 && fb < 0) return [[a, b]]; if (fa < 0) t0 = Math.max(t0, fa / (fa - fb)); if (fb < 0) t1 = Math.min(t1, fa / (fa - fb)); }
  if (t0 >= t1) return [[a, b]];
  return [[a, mix3(a, b, t0)], [mix3(a, b, t1), b]].filter(([p, q]) => Math.hypot(...p.map((v, i) => v - q[i])) > 0.06);
}

export function fitDome(w, h, { ox, oz, R }) {
  fit(w, h, A => {
    const at = (s, a, k = 1) => { const q = R * k, rr = Math.sqrt(q * q - s * s); return [ox + sN[0] * s + sD[0] * Math.cos(a) * rr, Math.sin(a) * rr, oz + sN[2] * s + sD[2] * Math.cos(a) * rr]; };
    const a0 = Math.asin(SLIT.y0 / R) - 0.012, a1 = Math.PI / 2 + Math.asin(SLIT.back / R) + 0.012, N = 26, arc = (s, k, f0 = a0, f1 = a1) => Array.from({ length: N + 1 }, (_, i) => at(s, mix(f0, f1, i / N), k));
    // The slot's two ribs, deep plate girders bent to the dome, and the frames that close it top and bottom.
    for (const s of [-1, 1]) {
      const e = s * SLIT.hw;
      A.skin('ironWhite', 1, N, (u, v) => at(e, mix(a0, a1, v), mix(0.955, 1.075, u)), { flip: s > 0 }); A.skin('ironWhite', 1, N, (u, v) => at(e + s * 0.12, mix(a0, a1, v), mix(0.955, 1.075, u)), { flip: s < 0 });
      for (const k of [0.955, 1.075]) A.skin('ironWhite', 1, N, (u, v) => at(e + s * (u * 0.2 - 0.04), mix(a0, a1, v), k), { flip: (s > 0) === (k < 1) });
      for (let i = 1; i < N; i += 1) { const f = mix(a0, a1, i / N); A.cyl('ironWhite', 0.022, 0.026, 0.02, 6, at(e + s * 0.05, f, 1.078)); }
    }
    for (const [f, d] of [[a0, -1], [a1, 1]]) for (const k of [0.965, 1.02, 1.065]) A.beam('ironWhite', at(-SLIT.hw - 0.1, f + d * 0.006, k), at(SLIT.hw + 0.1, f + d * 0.006, k), [0.12, 0.14]);
    // The shutters, run back either side on their rails: curved leaves, ribbed, a skirt round each.
    const b0 = a0 - 0.03, b1 = a1 + 0.02, W = 1.12;
    for (const s of [-1, 1]) {
      const near = SLIT.hw + 0.16, far = near + W, m = 26;
      A.skin('ironRed', 6, m, (u, v) => at(s * mix(near, far, u), mix(b0, b1, v), 1.082), { flip: s > 0 }); A.skin('ironRed', 6, m, (u, v) => at(s * mix(near, far, u), mix(b0, b1, v), 1.066), { flip: s < 0 });
      for (const e of [near, far]) A.skin('ironRed', 1, m, (u, v) => at(s * e, mix(b0, b1, v), mix(1.05, 1.086, u)), { flip: (s > 0) === (e === near) }); for (const f of [b0, b1]) A.skin('ironRed', 8, 1, (u, v) => at(s * mix(near, far, u), f, mix(1.05, 1.086, v)), { flip: (s > 0) === (f === b1) });
      for (let i = 0; i <= 9; i++) { const f = mix(b0 + 0.02, b1 - 0.02, i / 9); A.run('ironRed', Array.from({ length: 7 }, (_, j) => at(s * mix(near, far, j / 6), f, 1.092)), 0.028, 5); }
      A.tube('ironGrey', [at(s * (near + 0.12), a0 + 0.12, 1.09), at(s * (near + 0.12), a0 + 0.13, 1.115), at(s * (near + 0.12), a0 + 0.24, 1.115), at(s * (near + 0.12), a0 + 0.25, 1.09)], 0.018, 6, 14);
      A.skin('snow', 6, 14, (u, v) => { const rim = u === 0 || u === 1 || v === 0 || v === 1; return at(s * mix(near + 0.05, far + 0.5, u), mix(1.12, a1 + 0.02, v), rim ? 1.08 : 1.088 + 0.016 * Math.sqrt(Math.min(1, 5 * Math.min(u, 1 - u, v, 1 - v))) * (0.5 + fbm2(u * 5, v * 9, 90 + s, 2))); }, { flip: s > 0 });
    }
    // Rails across at the slot's foot, its head and its middle, that the leaves run on.
    for (const f of [a0 - 0.045, a1 + 0.03]) for (const k of [1.05, 1.098]) A.run('ironGrey', Array.from({ length: 25 }, (_, i) => at(mix(-2.45, 2.45, i / 24), f, k)), 0.035, 6);
    for (const f of [a0 - 0.045, a1 + 0.03]) for (const s of [-2.35, -1.6, -0.6, 0.6, 1.6, 2.35]) A.bar('ironGrey', at(s, f, 1.0), at(s, f, 1.098), 0.03, 6);
    for (const s of [-1, 1]) for (const f of [a0 - 0.045, a1 + 0.03]) for (const q of [1.25, 1.9]) A.within(new THREE.Matrix4().compose(new THREE.Vector3(...at(s * q, f, 1.1)), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...sD)), new THREE.Vector3(1, 1, 1)), () => A.cyl('ironBlack', 0.075, 0.075, 0.07, 14, [0, 0, 0], { bevel: 0.01 }));
    // A platform under the slot, reached by a ladder that follows the dome.
    const py = SLIT.y0 - 0.62, foot = Math.asin(py / R), dist = R * Math.cos(foot), P = (s, o, y) => [ox + sN[0] * s + sD[0] * (dist + o), y, oz + sN[2] * s + sD[2] * (dist + o)];
    for (let i = 0; i <= 14; i++) A.bar('ironGrey', P(-1.5, 0.12 + i * 0.075, py), P(1.5, 0.12 + i * 0.075, py), 0.014, 4); for (const s of [-1.5, -0.75, 0, 0.75, 1.5]) A.beam('ironGrey', P(s, -0.15, py - 0.03), P(s, 1.2, py - 0.03), [0.05, 0.08]);
    for (const s of [-1.35, 0, 1.35]) A.beam('ironGrey', P(s, 1.12, py - 0.05), P(s, 0.98, py - 1.55), [0.06, 0.06]); A.beam('ironGrey', P(-1.5, 1.2, py), P(1.5, 1.2, py), [0.05, 0.1]);
    A.rail('ironGrey', [P(-1.5, 0.2, py), P(-1.5, 1.18, py), P(1.5, 1.18, py), P(1.5, 0.72, py)], { h: 1.0, step: 0.9 }); A.icicles(P(-1.5, 1.2, py - 0.05), P(1.5, 1.2, py - 0.05), { len: 0.7, per: 6, seed: 71 });
    for (const q of [1.62, 2.02]) A.run('ironGrey', Array.from({ length: 15 }, (_, i) => at(q, mix(0.03, foot + 0.16, i / 14), 1.05)), 0.024, 6); for (let i = 0; i < 17; i++) A.bar('ironGrey', at(1.62, mix(0.06, foot + 0.12, i / 16), 1.05), at(2.02, mix(0.06, foot + 0.12, i / 16), 1.05), 0.016, 5);
    for (const f of [0.08, 0.3, 0.5]) for (const q of [1.62, 2.02]) A.bar('ironGrey', at(q, f, 1.0), at(q, f, 1.05), 0.016, 5);
    // Louvred vents round the foot, a weather vane and a rod at the crown, a lamp on a bracket over the porch.
    for (let i = 0; i < 10; i++) {
      const t = 0.75 + i * 0.53, c = Math.sin(t), d = Math.cos(t), q = R * 1.03; if (Math.cos(t - SLIT.az) > 0.93) continue;
      A.at(ox + c * q, 1.55, oz + d * q, t, () => A.within([0, 0, 0], () => { A.box('ironWhite', [0.95, 0.7, 0.18], [0, 0, 0], { c: 0.02 }); for (let k = 0; k < 6; k++) A.box('ironWhite', [0.8, 0.09, 0.02], [0, -0.24 + k * 0.1, 0.11], { rot: [0.7, 0, 0] }); A.box('ironWhite', [1.05, 0.05, 0.34], [0, 0.39, 0.05], { rot: [0.2, 0, 0] }); A.snow(-0.5, 0.5, -0.12, 0.2, 0.42, 0.12, { step: 0.12, seed: i }); }, [-0.16, 0, 0]));
    }
    const top = at(-3.2, 1.75, 1.0); A.bar('ironGrey', top, [top[0], top[1] + 2.3, top[2]], 0.03, 6); for (let i = 0; i < 3; i++) A.bar('ironGrey', [top[0] + Math.cos(i * 2.1) * 0.6, top[1] - 0.16, top[2] + Math.sin(i * 2.1) * 0.6], [top[0], top[1] + 1.1, top[2]], 0.012, 4); A.bar('ironGrey', [top[0] - 0.5, top[1] + 1.9, top[2]], [top[0] + 0.5, top[1] + 1.9, top[2]], 0.014, 5); A.slab('brassOut', [[-0.55, -0.12], [-0.2, 0], [0.3, 0], [0.3, -0.07], [0.55, 0.02], [0.3, 0.11], [0.3, 0.04], [-0.2, 0.04], [-0.55, 0.16]], 0.012, [top[0], top[1] + 2.15, top[2]], { ry: 0.6 });
    telescope(A, h, ox, oz);
  });
}

/** The refractor: a 5 m tube on a German mounting, its pier a fluted iron column, pointed out through the slit. */
function telescope(A, h, ox, oz) {
  const q = 4.75, px = ox + sD[0] * q, pz = oz + sD[2] * q, top = 3.15, el = 0.92, m = Math.sign(SLIT.az);
  A.at(px, 0, pz, SLIT.az, () => {
    A.lathe('gearDark', [[0.001, 0], [0.62, 0], [0.62, 0.08], [0.54, 0.12], [0.52, 0.24], [0.36, 0.34], [0.3, 0.6], [0.24, 1.4], [0.22, 2.1], [0.3, 2.24], [0.34, 2.3], [0.34, 2.42], [0.001, 2.42]], 28, [0, 0, 0]); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; A.rod('gearDark', [Math.cos(a) * 0.3, 0.6, Math.sin(a) * 0.3], [Math.cos(a) * 0.225, 2.1, Math.sin(a) * 0.225], 0.028, 5); A.cyl('brass', 0.03, 0.03, 0.05, 6, [Math.cos(a) * 0.56, 0.1, Math.sin(a) * 0.56]); }
    // The polar axis in its housing, the clock drive under it with its sector and weights.
    A.box('gearDark', [0.42, 0.34, 0.62], [0, 2.56, 0], { c: 0.05 }); const pa = [0, top, 0]; A.rod('gearDark', [0, 2.62, 0.52], [0, top + 0.12, -0.2], 0.16, 18); A.within([0, 2.68, 0.43], () => { wheel(A, 'brass', 0.36, { rim: 0.05, spokes: 8, hub: 0.07, thick: 0.05 }); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; A.box('brass', [0.02, 0.03, 0.05], [Math.cos(a) * 0.375, Math.sin(a) * 0.375, 0], { rot: [0, 0, a - Math.PI / 2] }); } }, [-0.72, 0, 0]);
    A.box('gearRed', [0.34, 0.42, 0.3], [0, 1.75, 0.33], { c: 0.03 }); A.cyl('brass', 0.11, 0.11, 0.03, 20, [0, 1.78, 0.49], { rot: [Math.PI / 2, 0, 0] }); A.cyl('paper', 0.095, 0.095, 0.034, 20, [0, 1.78, 0.49], { rot: [Math.PI / 2, 0, 0] }); A.bar('steel', [0.08, 1.54, 0.33], [0.08, 0.75, 0.38], 0.008, 4); A.cyl('gearDark', 0.07, 0.07, 0.2, 12, [0.08, 0.68, 0.38]);
    // The declination axis across, its weights one side, the tube in its cradle the other.
    A.rod('gearDark', [-0.62 * m, top, 0], [0.42 * m, top, 0], 0.11, 16); A.rod('steel', [-1.35 * m, top, 0], [-0.6 * m, top, 0], 0.045, 10); for (const [x, r] of [[-0.86, 0.26], [-1.06, 0.26], [-1.25, 0.2]]) A.cyl('gearDark', r, r, 0.16, 24, [x * m, top, 0], { rot: [0, 0, Math.PI / 2], bevel: 0.02 }); A.cyl('brass', 0.24, 0.24, 0.03, 36, [0.3 * m, top, 0], { rot: [0, 0, Math.PI / 2] });
    A.within([0.72 * m, top, 0], () => {
      // Along +y here: the tube, from its eye end up to the glass.
      A.box('gearDark', [0.5, 0.9, 0.1], [-0.02 * m, 0, -0.27], { c: 0.02 }); for (const y of [-0.36, 0.36]) { A.lathe('gearDark', [[0.262, y - 0.05], [0.3, y - 0.05], [0.3, y + 0.05], [0.262, y + 0.05]], 32, [0, 0, 0]); }
      A.lathe('gearWhite', [[0.2, -1.55], [0.235, -1.5], [0.235, -0.2], [0.262, 0.1], [0.262, 2.1], [0.29, 2.14], [0.29, 2.75], [0.275, 2.75], [0.275, 2.2]], 36, [0, 0, 0]); for (const y of [-1.5, -0.2, 0.9, 2.12, 2.74]) A.ring('brass', 0, y, 0, y > 2 ? 0.292 : y < 0 ? 0.238 : 0.265, 0.016, { n: 36 });
      A.cyl('glassDark', 0.255, 0.255, 0.03, 32, [0, 2.24, 0]); A.lathe('brass', [[0.001, -1.95], [0.055, -1.95], [0.06, -1.86], [0.075, -1.85], [0.075, -1.7], [0.13, -1.68], [0.14, -1.58], [0.2, -1.55]], 24, [0, 0, 0]); A.cyl('brass', 0.034, 0.042, 0.13, 16, [0, -2.02, 0]);
      for (const s of [-1, 1]) A.within([s * 0.17, -1.75, 0], () => { A.cyl('brass', 0.055, 0.055, 0.02, 16, [0, 0, 0], { rot: [0, 0, Math.PI / 2] }); A.bar('brass', [-s * 0.13, 0, 0], [0, 0, 0], 0.01, 5); });
      // Two finders, slow-motion rods and their hand wheels.
      for (const [x, z, r, l] of [[0.24, 0.24, 0.045, 1.0], [-0.22, 0.27, 0.03, 0.7]]) { A.lathe('brass', [[r * 0.7, -1.5], [r * 0.8, -1.42], [r * 0.8, -1.5 + l * 0.7], [r, -1.5 + l * 0.75], [r, -1.5 + l]], 18, [x, 0, z]); for (const y of [-1.3, -1.5 + l * 0.65]) A.ring('gearDark', x, y, z, r * 1.15, 0.012, { n: 14 }); }
      for (const s of [-0.12, 0.12]) { A.bar('steel', [s, -1.45, -0.32], [s, -0.3, -0.33], 0.012, 5); A.within([s, -1.5, -0.32], () => A.ring('brass', 0, 0, 0, 0.07, 0.011, { n: 16 })); }
    }, [Math.PI / 2 - el, 0, 0]);
    // The observing steps, on wheels, up to the eye end.
    A.at(0.75 * m, 0, -1.75, 0, () => { for (const s of [-1, 1]) { A.beam('timber', [s * 0.36, 0.1, -0.75], [s * 0.36, 1.35, 0.25], [0.05, 0.16]); A.beam('timber', [s * 0.36, 0.1, 0.42], [s * 0.36, 1.35, 0.3], [0.06, 0.06]); A.beam('timber', [s * 0.36, 0.14, -0.75], [s * 0.36, 0.14, 0.42], [0.05, 0.08]); for (const z of [-0.7, 0.4]) A.cyl('gearDark', 0.07, 0.07, 0.04, 14, [s * 0.42, 0.07, z], { rot: [0, 0, Math.PI / 2] }); A.bar('brass', [s * 0.36, 0.9, -0.62], [s * 0.36, 2.15, 0.28], 0.016, 6); A.bar('brass', [s * 0.36, 1.35, 0.28], [s * 0.36, 2.15, 0.28], 0.016, 6); } for (let i = 0; i < 5; i++) A.box('timber', [0.7, 0.035, 0.22], [0, 0.3 + i * 0.25, -0.58 + i * 0.2]); });
  });
  block(h, px, pz, 0.7);
  const c = Math.cos(SLIT.az), s = Math.sin(SLIT.az); block(h, px + 0.75 * m * c - 1.9 * s, pz - 0.75 * m * s - 1.9 * c, 0.6);
}

/* ====================================================================== the crawler */

export function fitCrawler(w, h, { F, W, L, cx, cz, DECK, cz0, cw }) {
  fit(w, h, A => {
    const roof = F.T + 0.6, tz = F.z0 + 1.1, top = 15.6, r = rng(404);
    // THE DERRICK: four chords leaning in, both diagonals in each bay; red paint indoors, the weather's own above the roof.
    const w0 = 1.5, wr = 1.36, w1 = 0.78; A.lattice('paintRed', [0, 0, tz], [0, F.T + 0.3, tz], w0, wr, { n: 4, chord: 0.11, brace: 0.03, cross: true }); A.lattice('ironRed', [0, F.T + 0.3, tz], [0, top, tz], wr, w1, { n: 9, chord: 0.11, brace: 0.03, cross: true });
    // Crown: the platform, its rails, the crown block's sheaves, a gin pole over them.
    A.box('ironRed', [1.9, 0.09, 1.9], [0, top, tz]); A.rail('ironGrey', [[-0.92, top + 0.05, tz - 0.92], [0.92, top + 0.05, tz - 0.92], [0.92, top + 0.05, tz + 0.92], [-0.92, top + 0.05, tz + 0.92], [-0.92, top + 0.05, tz - 0.92]], { h: 0.95, step: 0.95 });
    for (const x of [-0.24, -0.08, 0.08, 0.24]) A.within([x, top + 0.42, tz], () => wheel(A, 'ironBlack', 0.34, { rim: 0.05, spokes: 6, hub: 0.07, thick: 0.05 }), [0, Math.PI / 2, 0]); for (const s of [-0.38, 0.38]) A.box('ironRed', [0.05, 0.7, 0.5], [s, top + 0.38, tz], { c: 0.02 });
    for (const s of [-1, 1]) A.beam('ironRed', [s * 0.75, top, tz], [0, top + 2.0, tz], [0.07, 0.07]); A.bar('ironGrey', [0, top + 2, tz], [0, top + 3.2, tz], 0.02, 5); A.snow(-0.9, 0.9, tz + 0.4, tz + 0.9, top + 0.05, 0.2, { step: 0.2 }); A.icicles([-0.95, top - 0.04, tz + 0.95], [0.95, top - 0.04, tz + 0.95], { len: 0.8, per: 7, seed: 12 });
    // The travelling block, hook and swivel hung inside; the racking board out over the roof with drill rods stood in it.
    for (const x of [-0.24, -0.08, 0.08, 0.24]) A.bar('steelOut', [x, top + 0.3, tz], [x * 0.7, 7.75, tz], 0.012, 4); A.box('ironRed', [0.42, 0.62, 0.24], [0, 7.5, tz], { c: 0.05 }); A.tube('ironBlack', [[0, 7.2, tz], [0, 6.95, tz], [0.16, 6.8, tz], [0.1, 6.6, tz], [-0.1, 6.62, tz]], 0.045, 8, 20); A.bar('steel', [0, 6.7, tz], [0, 0.35, tz], 0.055, 12); A.cyl('ironBlack', 0.13, 0.13, 0.5, 16, [0, 6.35, tz], { bevel: 0.03 }); A.cyl('steel', 0.5, 0.5, 0.18, 28, [0, 0.12, tz], { bevel: 0.03 }); A.cyl('ironBlack', 0.28, 0.32, 0.22, 20, [0, 0.3, tz], { bevel: 0.03 });
    A.box('ironGrey', [1.5, 0.07, 0.9], [0, 10.6, tz + 1.0]); A.rail('ironGrey', [[-0.75, 10.65, tz + 0.55], [-0.75, 10.65, tz + 1.42], [0.75, 10.65, tz + 1.42], [0.75, 10.65, tz + 0.55]], { h: 0.95, step: 0.8 }); for (let i = 0; i < 9; i++) A.bar('steelOut', [-0.6 + i * 0.15, roof, tz + 1.55 + (i % 2) * 0.1], [-0.5 + i * 0.125, 11.3, tz + 1.3], 0.034, 7);
    A.ladder('ironGrey', 0, roof, top + 0.9, tz - 0.86, Math.PI, { off: 0.1 });
    for (const [x, y, z, ry] of [[-0.72, 9.4, tz + 0.7, 0], [0.72, 9.4, tz + 0.7, 0], [0.75, 12.4, tz - 0.6, 2.2], [-0.75, 12.4, tz - 0.6, -2.2]]) A.at(x, y, z, ry, () => A.within([0, 0, 0.12], () => { A.lathe('ironBlack', [[0.001, -0.1], [0.1, -0.08], [0.17, 0.06], [0.18, 0.1], [0.16, 0.1]], 18, [0, 0, 0]); A.cyl('paneOut', 0.155, 0.155, 0.02, 18, [0, 0.08, 0]); }, [2.0, 0, 0]));
    A.lamp(0.72, 9.05, tz + 0.95, { s: 1.5, intensity: 16, distance: 20 });
    // The boot where it goes through the roof, and the walk round the roof's edge.
    for (const [dx, dz, sx, sz] of [[0, -0.85, 1.9, 0.14], [0, 0.85, 1.9, 0.14], [-0.88, 0, 0.14, 1.6], [0.88, 0, 0.14, 1.6]]) A.box('ironGrey', [sx, 0.4, sz], [dx, roof + 0.18, tz + dz], { c: 0.02 });
    const X = W / 2 - 0.05, Z0 = cz - L / 2 + 0.05, Z1 = cz + L / 2 - 0.05; A.rail('ironGrey', [[cx - X, roof, Z0], [cx + X, roof, Z0], [cx + X, roof, Z1], [cx - X, roof, Z1], [cx - X, roof, Z0]], { h: 1.0, step: 1.5 });
    // The engine house: louvres, two stacks with their shields and flaps, an air cleaner, the radiator's fan in its cowl.
    A.at(cx + 3.6, roof, cz + 1.2, 0, () => {
      A.box('hull', [2.9, 1.5, 4.2], [0, 0.75, 0], { c: 0.08 }); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) for (const q of [-1.2, 0.2]) A.box('ironBlack', [0.03, 0.05, 1.15], [s * 1.46, 0.35 + i * 0.11, q], { rot: [0, 0, -s * 0.5] });
      for (const z of [-1.3, -0.7]) { A.tube('rustOut', [[0.7, 1.45, z], [0.7, 2.3, z], [0.7, 3.1, z], [0.7, 3.4, z - 0.12], [0.7, 3.55, z - 0.35]], 0.12, 12, 22); A.cyl('ironGrey', 0.18, 0.18, 1.0, 16, [0.7, 2.25, z], { open: true }); for (let i = 0; i < 5; i++) A.ring('ironBlack', 0.7, 1.85 + i * 0.2, z, 0.185, 0.012, { n: 18 }); }
      A.lathe('ironBlack', [[0.12, 1.5], [0.12, 1.75], [0.34, 1.8], [0.36, 2.05], [0.3, 2.2], [0.05, 2.26], [0.001, 2.26]], 24, [-0.7, 0, -1.2]); A.lathe('ironGrey', [[0.72, 1.48], [0.72, 1.72], [0.69, 1.72], [0.69, 1.5]], 32, [-0.2, 0, 0.9]); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; A.box('ironBlack', [0.6, 0.015, 0.16], [-0.2 + Math.cos(a) * 0.34, 1.58, 0.9 - Math.sin(a) * 0.34], { rot: [0.35, a, 0] }); } for (let i = 1; i < 6; i++) A.ring('ironGrey', -0.2, 1.72, 0.9, i * 0.115, 0.007, { n: 24, seg: 4 });
      A.snow(-1.4, 0.35, -2.0, -0.1, 1.5, 0.16, { seed: 4 }); A.icicles([-1.45, 1.48, -2.1], [-1.45, 1.48, 2.1], { len: 0.5, per: 4, seed: 6 });
    });
    // A slewing crane at the back corner, its load slung.
    A.at(cx - 4.4, roof, cz + 3.2, -0.65, () => {
      A.cyl('ironRed', 0.3, 0.36, 1.1, 20, [0, 0.55, 0], { bevel: 0.03 }); A.cyl('ironBlack', 0.44, 0.44, 0.12, 24, [0, 1.12, 0]); A.box('ironRed', [0.5, 0.8, 0.6], [0, 1.55, 0], { c: 0.05 });
      const e = [0, 4.3, -4.6]; A.lattice('ironRed', [0, 1.8, -0.2], e, 0.42, 0.24, { n: 11, chord: 0.05, brace: 0.016 }); A.rod('steelOut', [0, 1.35, -0.42], [0, 2.9, -2.35], 0.055, 10); A.rod('ironBlack', [0, 1.3, -0.4], [0, 2.1, -1.35], 0.09, 12); A.within(e, () => wheel(A, 'ironBlack', 0.17, { rim: 0.04, spokes: 5, hub: 0.04, thick: 0.05 }), [0, Math.PI / 2, 0]);
      A.bar('steelOut', [0, 4.2, -4.77], [0, 2.7, -4.77], 0.012, 4); A.tube('ironBlack', [[0, 2.7, -4.77], [0, 2.5, -4.77], [0, 2.38, -4.66], [0, 2.44, -4.58]], 0.028, 6, 14); for (const s of [-1, 1]) for (const q of [-1, 1]) A.bar('rope', [0, 2.42, -4.72], [s * 0.42, 1.55, -4.72 + q * 0.3], 0.012, 4); A.piece('crate', [0, 0.95, -4.72], 0, 1.15); A.box('ironBlack', [0.7, 0.5, 0.4], [0, 1.5, 0.5], { c: 0.05 });
    });
    // Coils of hose, drums, a tarpaulined stack; snow on what of the roof is not walked.
    for (let i = 0; i < 4; i++) A.ring('rubberOut', cx - 4.2, roof + 0.07 + i * 0.09, cz - 1.8, 0.62 - i * 0.02, 0.05, { n: 26, seg: 6 }); for (let i = 0; i < 4; i++) A.piece(i % 2 ? 'drum' : 'drumb', [cx - 6.2 + (i % 2) * 0.66, roof, cz - 0.6 + (i >> 1) * 0.68], i * 1.3); A.snow(cx - X + 0.1, cx + 1.4, cz + 3.8, Z1 - 0.1, roof, 0.34, { seed: 11 }); A.snow(cx + 1.0, cx + X - 0.1, Z0 + 0.1, cz - 2.2, roof, 0.3, { seed: 12 });
    A.icicles([cx - X - 0.1, F.T + 0.32, Z0], [cx - X - 0.1, F.T + 0.32, Z1], { len: 1.0, per: 3, seed: 21 }); A.icicles([cx + X + 0.1, F.T + 0.32, Z0], [cx + X + 0.1, F.T + 0.32, Z1], { len: 1.0, per: 3, seed: 22 }); for (const s of [-1, 1]) A.icicles([cx + s * 2.6, F.T + 0.32, Z1 + 0.12], [cx + s * X, F.T + 0.32, Z1 + 0.12], { len: 1.1, per: 4, seed: 23 + s });
    // Down the sides: tanks on straps, a ladder, lockers, spare track plates hung up; jacks at the corners with their pads on the ground.
    for (const s of [-1, 1]) {
      const sx = cx + s * (W / 2 + 0.62); A.within([sx, 0.62, cz - 2.2], () => { A.lathe('ironWhite', [[0.001, -1.2], [0.34, -1.12], [0.42, -1.0], [0.42, 1.0], [0.34, 1.12], [0.001, 1.2]], 24, [0, 0, 0]); for (const q of [-0.7, 0.7]) A.ring('ironBlack', 0, q, 0, 0.43, 0.022, { n: 24 }); }, [Math.PI / 2, 0, 0]); A.box('ironBlack', [0.7, 0.16, 2.0], [sx, 0.16, cz - 2.2]);
      A.box('hull', [0.8, 0.9, 1.6], [sx, 0.55, cz + 1.2], { c: 0.04 }); A.box('ironBlack', [0.02, 0.05, 0.4], [sx + s * 0.41, 0.6, cz + 1.2]); A.snow(sx - 0.38, sx + 0.38, cz + 0.45, cz + 1.95, 1.0, 0.18, { step: 0.18 });
      for (let i = 0; i < 5; i++) { A.box('rubberOut', [0.07, 1.2, 0.26], [cx + s * (W / 2 + 0.28), 2.3, cz + 0.2 + i * 0.36]); A.box('ironBlack', [0.05, 1.2, 0.05], [cx + s * (W / 2 + 0.33), 2.3, cz + 0.2 + i * 0.36]); } A.box('ironBlack', [0.1, 0.08, 2.1], [cx + s * (W / 2 + 0.27), 2.95, cz + 0.92]);
      A.ladder('ironGrey', cx + s * (W / 2 + 0.3), 0.1, roof + 1.0, cz + 3.2, s * Math.PI / 2, { off: 0.12 });
      for (const y of [1.4, 1.75]) A.tube('ironBlack', [[cx + s * (W / 2 + 0.24), y, cz - 4.6], [cx + s * (W / 2 + 0.24), y, cz - 0.4], [cx + s * (W / 2 + 0.24), y + 1.8, cz - 0.1], [cx + s * (W / 2 + 0.24), F.T + 0.2, cz - 0.1]], 0.03, 6, 30);
    }
    for (const s of [-1, 1]) { const jx = cx + s * (W / 2 - 1.0), jz = F.z1 + WALL + 0.35; A.cyl('ironBlack', 0.15, 0.15, 1.0, 16, [jx, -0.35, jz]); A.cyl('steelOut', 0.09, 0.09, 0.8, 14, [jx, -0.95, jz]); A.cyl('ironBlack', 0.32, 0.42, 0.12, 18, [jx, -DECK + 0.05, jz]); A.box('hull', [0.5, 0.3, 0.6], [jx, 0.02, jz - 0.05], { c: 0.04 }); }
    // The cab: mirrors on arms, wipers, grab rails, a lamp bar, two aerials, snow on its brow.
    for (const s of [-1, 1]) { const e = cx + s * cw / 2; A.tube('ironBlack', [[e, 2.7, cz0 + 0.3], [e + s * 0.45, 2.75, cz0 + 0.05], [e + s * 0.5, 2.5, cz0 - 0.02]], 0.018, 6, 12); A.box('ironBlack', [0.22, 0.42, 0.05], [e + s * 0.5, 2.3, cz0 - 0.02], { c: 0.02 }); A.bar('steelOut', [e + s * 0.07, 1.2, cz0 + 1.0], [e + s * 0.07, 2.5, cz0 + 1.0], 0.018, 6); A.bar('ironGrey', [e - s * 0.4, 3.3, cz0 + 1.8], [e - s * 0.3, 6.4, cz0 + 2.0], 0.01, 4); }
    for (let i = 0; i < 6; i++) { const x = cx - cw / 2 + 0.06 + (i + 0.5) * (cw - 0.12) / 6; A.bar('ironBlack', [x - 0.25, 1.78, cz0 + 0.0], [x + 0.15, 2.5, cz0 + 0.04], 0.012, 4); } A.bar('ironGrey', [cx - cw / 2 + 0.5, 3.66, cz0 + 0.45], [cx + cw / 2 - 0.5, 3.66, cz0 + 0.45], 0.028, 6); for (let i = 0; i < 4; i++) { const x = cx - 1.8 + i * 1.2; A.bar('ironGrey', [x, 3.27, cz0 + 0.45], [x, 3.66, cz0 + 0.45], 0.018, 5); A.within([x, 3.82, cz0 + 0.42], () => { A.lathe('ironBlack', [[0.001, -0.1], [0.1, -0.07], [0.15, 0.05], [0.16, 0.09], [0.14, 0.09]], 18, [0, 0, 0]); A.cyl('paneOut', 0.14, 0.14, 0.02, 18, [0, 0.07, 0]); }, [-Math.PI / 2 - 0.15, 0, 0]); }
    A.snow(cx - cw / 2 + 0.15, cx + cw / 2 - 0.15, cz0 + 0.7, cz0 + 2.3, 3.28, 0.3, { seed: 15 }); A.icicles([cx - cw / 2, 2.94, cz0 - 0.12], [cx + cw / 2, 2.94, cz0 - 0.12], { len: 0.35, per: 4, seed: 27 }); for (const s of [-1, 1]) A.tube('ironBlack', [[cx + s * 2, -0.9, cz0 - 0.25], [cx + s * 2, -0.9, cz0 - 0.6], [cx + s * 2, -1.05, cz0 - 0.7], [cx + s * 2, -1.12, cz0 - 0.5]], 0.06, 8, 14);
    // Indoors, the draw-works beside the derrick: a drum wound with wire, its brake wheels, its motor.
    A.at(3.1, 0, tz - 0.05, 0, () => { A.box('caseDark', [2.3, 0.16, 1.05], [0, 0.08, 0], { c: 0.02 }); for (const s of [-1, 1]) { A.slab('paintRed', [[-0.42, 0], [0.42, 0], [0.2, 0.85], [-0.2, 0.85]], 0.07, [-0.35 + s * 0.68, 0.16, 0], { ry: Math.PI / 2 }); A.cyl('steel', 0.46, 0.46, 0.06, 28, [-0.35 + s * 0.5, 0.82, 0], { rot: [0, 0, Math.PI / 2], bevel: 0.01 }); } for (let i = 0; i < 17; i++) A.within([-0.35 - 0.42 + i * 0.0525, 0.82, 0], () => A.ring('steel', 0, 0, 0, 0.32, 0.026, { n: 26, seg: 5 }), [0, 0, Math.PI / 2]); A.cyl('caseDark', 0.3, 0.3, 0.9, 20, [-0.35, 0.82, 0], { rot: [0, 0, Math.PI / 2] }); A.cyl('paintRed', 0.27, 0.27, 0.7, 20, [0.72, 0.5, 0], { rot: [0, 0, Math.PI / 2], bevel: 0.03 }); A.tube('caseDark', [[0.45, 0.9, 0.38], [0.45, 1.25, 0.55], [0.45, 1.55, 0.6]], 0.02, 6, 10); A.geo('paintRed', new THREE.SphereGeometry(0.05, 12, 8), new THREE.Matrix4().makeTranslation(0.45, 1.58, 0.6)); });
    block(h, 3.1, tz, 1.2, 0.6);
  });
}
const WALL = 0.3;

/* ====================================================================== the other rooms: one piece each */

export const FIT = {
  /** A wave machine: rods on a taut ribbon, stopped in the middle of a swing. */
  'room-1': (A, h) => {
    const F = h.F, z = F.z1 - 0.95; drips(A, F, 46, 11);
    A.at(1.6, 0, z, 0, () => { const L = 5.6, n = 58; for (const s of [-1, 1]) { A.beam('darkSteel', [s * L / 2, 0, -0.35], [s * L / 2, 1.15, 0], [0.08, 0.08]); A.beam('darkSteel', [s * L / 2, 0, 0.35], [s * L / 2, 1.15, 0], [0.08, 0.08]); A.box('timber', [0.3, 0.07, 0.95], [s * L / 2, 0.035, 0]); } A.beam('darkSteel', [-L / 2, 0.35, 0], [L / 2, 0.35, 0], [0.07, 0.1]); A.bar('steel', [-L / 2, 1.1, 0], [L / 2, 1.1, 0], 0.012, 6); for (let i = 0; i < n; i++) { const x = -L / 2 + 0.12 + i / (n - 1) * (L - 0.24), a = 0.62 * Math.sin(i / n * TAU * 2.4) * (0.35 + 0.65 * i / n), c = Math.cos(a) * 0.42, s = Math.sin(a) * 0.42; A.bar('steel', [x, 1.1 - s, -c], [x, 1.1 + s, c], 0.009, 5); for (const q of [-1, 1]) A.geo('brass', new THREE.SphereGeometry(0.026, 8, 6), new THREE.Matrix4().makeTranslation(x, 1.1 + q * s, q * c)); } A.cyl('caseDark', 0.2, 0.2, 0.3, 18, [L / 2 + 0.22, 1.1, 0], { rot: [0, 0, Math.PI / 2], bevel: 0.02 }); });
    block(h, 1.6, z, 3.1, 0.5);
  },
  /** A spare lens for the light, crated for the winter with one side of its crate off. */
  'room-2': (A, h) => {
    const x = 5.0, z = 7.9; A.at(x, 0, z, -0.5, () => { for (const s of [-1, 1]) for (const q of [-1, 1]) A.box('timber', [0.1, 2.5, 0.1], [s * 0.92, 1.25, q * 0.92]); for (const y of [0.09, 2.46]) for (const s of [-1, 1]) { A.box('timber', [1.95, 0.12, 0.05], [0, y, s * 0.95]); A.box('timber', [0.05, 0.12, 1.95], [s * 0.95, y, 0]); } A.box('timber', [1.9, 0.08, 1.9], [0, 0.12, 0]); for (let i = 0; i < 9; i++) if (i !== 4) A.box('timber', [1.9, 0.19, 0.03], [0, 0.3 + i * 0.24, -0.93], { rot: [0, 0, (i % 3 - 1) * 0.01] }); A.cyl('caseDark', 0.42, 0.5, 0.35, 24, [0, 0.33, 0], { bevel: 0.03 }); A.within([0, 1.42, 0], () => fresnelLens(A, { R: 0.66, H: 1.85, glass: 'glass', metal: 'brass', seg: 40, core: 'caseDark' })); });
    block(h, x, z, 1.15);
  },
  /** Meltwater frozen where it runs in at the cave's front wall: a fall of ice from the roof to the floor. */
  'room-3': (A, h) => {
    const F = h.F, H = 4.6, r = rng(313), cols = Array.from({ length: 9 }, (_, i) => [-1.9 + i * 0.48 + (r() - 0.5) * 0.2, (r() - 0.5) * 0.3, 0.17 + r() * 0.24]);
    const g = solid([-3.3, -0.3, -1.6], [3.3, H + 0.5, 1.2], 0.15, (x, y, z) => { const t = y / H, run = -0.75 * Math.pow(Math.max(0, 1 - t), 1.6); let d = 9; for (const [cx, cz, cr] of cols) d = Math.min(d, 9) === 9 ? Math.hypot(x - cx, z - run - 0.25 - cz) - cr * (1.35 - 0.5 * t) : (() => { const e = Math.hypot(x - cx * (1.25 - 0.3 * t), z - run - 0.25 - cz) - cr * (1.35 - 0.5 * t) - 0.05 * Math.sin(y * 5 + cx * 9), k = Math.max(0, 0.32 - Math.abs(d - e)) / 0.32; return Math.min(d, e) - k * k * 0.08; })(); const pool = Math.max(Math.hypot(x / 3.0, (z + 0.1) / 1.4) - 1 + y * 2.2, -y - 0.2); const k = Math.max(0, 0.4 - Math.abs(d - pool)) / 0.4; return Math.min(d, pool) - k * k * 0.1 + 0.06 * (fbm2(x * 3, y * 0.9 + z, 317, 2) - 0.5); });
    A.geo('carved', g, new THREE.Matrix4().makeTranslation(-1.6, 0, F.z1 - 0.35)); for (let i = 0; i < 40; i++) { const l = 0.3 + r() * r() * 1.7; A.cyl('carved', 0.02 + l * 0.035, 0.004, l, 6, [-4.2 + r() * 5.4, 4.9 - l / 2 - r() * 0.5, F.z1 - 0.6 - r() * 0.9], { open: true }); }
    block(h, -1.6, F.z1 - 0.7, 2.9, 1.0);
  },
  /** Two bunks, made up. */
  'room-5': (A, h) => {
    A.at(4.55, 0, 6.6, 0, () => { for (const s of [-1, 1]) for (const q of [-1, 1]) A.box('timber', [0.08, 1.95, 0.08], [s * 0.42, 0.97, q * 1.02]); for (const y of [0.42, 1.32]) { for (const s of [-1, 1]) A.box('timber', [0.05, 0.16, 2.1], [s * 0.44, y, 0]); for (const q of [-1, 1]) A.box('timber', [0.9, 0.16, 0.05], [0, y, q * 1.04]); A.skin('canvas', 10, 18, (u, v) => { const a = u * 2 - 1, b = v * 2 - 1; return [a * 0.4, y + 0.2 - 0.05 * Math.pow(Math.abs(a), 5) - 0.05 * Math.pow(Math.abs(b), 9), b * 1.0]; }, { flip: true }); A.skin('tarp', 14, 20, (u, v) => { const a = u * 2 - 1, d = Math.max(0, Math.abs(a) - 0.86) / 0.14; return [Math.sign(a) * Math.min(0.455, Math.abs(a) * 0.52), y + 0.225 + 0.045 * fbm2(u * 6, v * 9, 37 + y, 3) - d * 0.2, mix(-0.55, 1.02, v)]; }, { flip: true }); A.skin('paper', 10, 8, (u, v) => { const a = u * 2 - 1, b = v * 2 - 1; return [a * 0.3, y + 0.2 + 0.11 * Math.pow(Math.max(0, (1 - a ** 4) * (1 - b ** 4)), 0.5), -0.8 + b * 0.18]; }, { flip: true }); } for (let i = 0; i < 4; i++) A.box('timber', [0.03, 0.05, 0.4], [-0.47, 0.3 + i * 0.3, 0.55]); for (const q of [0.36, 0.74]) A.box('timber', [0.04, 1.5, 0.05], [-0.47, 0.75, q]); });
    block(h, 4.55, 6.6, 0.55, 1.15);
  },
  /** The index: a hundred and twenty drawers of cards, each with its brass pull, and the steps to reach them. */
  'room-6': (A, h) => {
    const F = h.F, z = F.z1 - 0.45, x0 = -3.2; A.at(x0, 0, z, Math.PI, () => { const nx = 14, ny = 8, dx = 0.31, dy = 0.225, W = nx * dx + 0.1, H = ny * dy; A.box('timber', [W, 0.42, 0.6], [0, 0.21, 0], { c: 0.01 }); A.box('timber', [W, H + 0.05, 0.5], [0, 0.42 + H / 2, 0]); A.box('timber', [W + 0.12, 0.07, 0.68], [0, 0.42 + H + 0.07, 0], { c: 0.02 }); A.box('timber', [W + 0.08, 0.05, 0.64], [0, 0.44, 0], { c: 0.01 }); const r = rng(66); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = -W / 2 + 0.05 + (i + 0.5) * dx, y = 0.47 + (j + 0.5) * dy, out = r() < 0.05 ? 0.28 : 0; if (out) { A.box('timber', [dx - 0.05, dy - 0.07, out], [x, y - 0.01, 0.26 + out / 2]); A.box('paper', [dx - 0.08, 0.02, out - 0.03], [x, y + dy / 2 - 0.04, 0.26 + out / 2]); } A.box('timber', [dx - 0.02, dy - 0.02, 0.03], [x, y, 0.265 + out]); A.box('brass', [0.1, 0.05, 0.008], [x, y + 0.045, 0.284 + out]); A.box('paper', [0.084, 0.036, 0.01], [x, y + 0.045, 0.285 + out]); A.lathe('brass', [[0.001, 0], [0.012, 0], [0.01, 0.015], [0.02, 0.028], [0.001, 0.034]], 6, [x, y - 0.045, 0.28 + out]); } A.at(1.1, 0, 0.72, 0, () => { for (let i = 0; i < 3; i++) A.box('timber', [0.55, 0.04, 0.24], [0, 0.24 + i * 0.24, 0.3 - i * 0.2]); for (const s of [-1, 1]) { A.beam('timber', [s * 0.27, 0, 0.45], [s * 0.27, 0.78, -0.18], [0.03, 0.1]); A.beam('timber', [s * 0.27, 0, -0.3], [s * 0.27, 0.74, -0.16], [0.03, 0.06]); } }); });
    block(h, x0, z - 0.1, 2.3, 0.45); block(h, x0 - 1.1, z - 0.75, 0.4, 0.45);
  },
  /** An electron analyser: two hemispheres in a bolted flange, the lens column up into them, pumps and ports round the chamber below. */
  'room-7': (A, h) => {
    const x = 3.3, z = h.F.z1 - 1.75; A.at(x, 0, z, Math.PI + 0.35, () => {
      const y = 2.25, R = 0.82; for (const s of [-1, 1]) for (const q of [-1, 1]) A.beam('caseDark', [s * 0.75, 0, q * 0.55], [s * 0.6, 1.5, q * 0.42], [0.09, 0.09]); for (const s of [-1, 1]) A.beam('caseDark', [s * 0.62, 1.45, -0.45], [s * 0.62, 1.45, 0.45], [0.08, 0.1]); A.box('caseDark', [1.5, 0.08, 1.0], [0, 1.52, 0]);
      A.lathe('steel', Array.from({ length: 17 }, (_, i) => { const a = i / 16 * Math.PI / 2; return [Math.cos(a) * R, y + 0.12 + Math.sin(a) * R]; }), 48, [0, 0, 0]); A.lathe('steel', [[0.001, y - 0.16], [R * 0.95, y - 0.16], [R + 0.13, y - 0.1], [R + 0.13, y - 0.012], [R + 0.13, y - 0.012]], 48, [0, 0, 0]); A.lathe('steel', [[R + 0.13, y + 0.012], [R + 0.13, y + 0.1], [R, y + 0.13]], 48, [0, 0, 0]); A.lathe('brass', [[R + 0.115, y - 0.014], [R + 0.115, y + 0.014]], 48, [0, 0, 0]); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; for (const s of [-1, 1]) A.cyl('caseDark', 0.022, 0.022, 0.03, 6, [Math.cos(a) * (R + 0.075), y + s * 0.112, Math.sin(a) * (R + 0.075)]); }
      A.tube('steel', [[0, y + R + 0.1, 0], [0, y + R + 0.3, 0]], 0.09, 14, 4); A.cyl('steel', 0.15, 0.15, 0.05, 20, [0, y + R + 0.3, 0], { bevel: 0.01 });
      // The lens column, off to one side, and the chamber it stands on.
      const port = (p, d, r, l) => A.within(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize()), new THREE.Vector3(1, 1, 1)), () => { A.cyl('steel', r, r, l, 20, [0, l / 2, 0]); for (const e of [l - 0.035, l + 0.008]) A.cyl('steel', r * 1.45, r * 1.45, 0.034, 24, [0, e, 0], { bevel: 0.005 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; A.cyl('caseDark', 0.012, 0.012, 0.1, 6, [Math.cos(a) * r * 1.25, l - 0.012, Math.sin(a) * r * 1.25]); } });
      A.geo('steel', new THREE.SphereGeometry(0.44, 32, 22), new THREE.Matrix4().makeTranslation(-0.48, 0.92, 0)); A.cyl('steel', 0.14, 0.14, 1.0, 22, [-0.48, 1.6, 0]); for (const q of [1.42, 1.78]) A.cyl('steel', 0.21, 0.21, 0.04, 24, [-0.48, q, 0], { bevel: 0.006 });
      for (const [d, r, l] of [[[0, 0.1, 1], 0.12, 0.56], [[-1, 0.1, 0.3], 0.13, 0.6], [[-0.6, 0.5, 0.8], 0.06, 0.62], [[0.5, 0.3, 0.9], 0.06, 0.6], [[0.2, -1, 0], 0.17, 0.5], [[-0.6, 0.4, -0.8], 0.08, 0.6]]) port([-0.48, 0.92, 0], d, r, l); A.cyl('glassDark', 0.1, 0.1, 0.01, 20, [-0.48, 0.977, 0.585], { rot: [Math.PI / 2 - 0.1, 0, 0] });
      A.cyl('caseDark', 0.2, 0.2, 0.4, 22, [0.42, 0.7, 0], { bevel: 0.02 }); for (let i = 0; i < 6; i++) A.cyl('steel', 0.225, 0.225, 0.015, 22, [0.42, 0.55 + i * 0.05, 0]); A.tube('steel', [[-0.04, 0.92, 0], [0.2, 0.95, 0], [0.42, 1.1, 0], [0.42, 0.9, 0]], 0.09, 12, 14); A.tube('rubber', [[0.42, 0.5, 0], [0.42, 0.2, 0.1], [0.75, 0.06, 0.4], [1.1, 0.06, 0.55]], 0.03, 7, 20);
      for (let i = 0; i < 5; i++) A.tube('rubber', [[-0.5 + i * 0.25, y + 0.05, -R - 0.1], [-0.5 + i * 0.25, 1.9, -R - 0.35], [-0.3 + i * 0.15, 0.8, -R - 0.2], [0.1 + i * 0.05, 0.04, -R - 0.1]], 0.012, 5, 16); A.skin('case', 12, 8, (u, v) => { const a = -0.6 + u * 1.2; return [-0.48 + Math.sin(a) * 0.46 * Math.cos(-0.7 + v * 0.7), 0.92 + 0.46 * Math.sin(-0.7 + v * 0.7), -Math.cos(a) * 0.46 * Math.cos(-0.7 + v * 0.7)]; });
    });
    block(h, x, z, 1.2);
  },
  /** An assay furnace with its hood and flue, and a chain hoist on a rail over the metal stock. */
  'room-8': (A, h) => {
    const F = h.F, z = F.z1 - 1.25; A.at(-5.0, 0, z, Math.PI, () => { for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) for (const q of [0, 1, 2, 3]) { if (q === 0 && j > 2 && j < 7 && i > 1 && i < 4) continue; const o = (j % 2) * 0.12 - 0.06 + (i - 2.5) * 0.25, y = 0.075 + j * 0.15; A.box('footing', [0.235, 0.135, 0.12], q === 0 ? [o, y, 0.62] : q === 1 ? [o, y, -0.62] : q === 2 ? [0.76, y, o * 0.83] : [-0.76, y, o * 0.83], { rot: [0, q > 1 ? Math.PI / 2 : 0, 0], c: 0.012 }); } A.box('footing', [1.4, 1.34, 1.12], [0, 0.67, 0]); A.box('footing', [1.75, 0.1, 1.45], [0, 1.4, 0], { c: 0.02 }); A.box('caseDark', [0.66, 0.66, 0.1], [0, 0.75, 0.62]); A.box('caseDark', [0.56, 0.5, 0.07], [0, 0.75, 0.7], { c: 0.02 }); for (const s of [-0.12, 0.12]) A.bar('steel', [s, 0.6, 0.76], [s, 0.9, 0.76], 0.014, 6); A.lathe('caseDark', [[0.88, 1.75], [0.88, 1.82], [0.2, 2.55], [0.16, 2.6], [0.16, F.T + 0.4]], 4, [0, 0, 0]); for (const s of [-1, 1]) for (const q of [-1, 1]) A.bar('caseDark', [s * 0.58, 1.42, q * 0.58], [s * 0.6, 1.78, q * 0.6], 0.018, 5); for (let i = 0; i < 5; i++) { const s = 0.75 + (i % 2) * 0.2; A.lathe('caseDark', [[0.001, 0], [0.05 * s, 0], [0.085 * s, 0.17 * s], [0.075 * s, 0.17 * s], [0.045 * s, 0.02], [0.001, 0.02]], 18, [-0.6 + i * 0.28, 1.45, 0.45]); } });
    block(h, -5.0, z, 0.95, 0.85);
    // The rail on its brackets, the trolley, the block and its chain, an ingot in the tongs.
    const x = 5.35, y = 4.15; A.joist('paintRed', [x, y, 0.2], [x, y, 9.2], 0.26, 0.14); for (const q of [0.6, 4.7, 8.8]) { A.bar('darkSteel', [x, y + 0.13, q], [x, F.T + 0.4, q], 0.03, 6); A.beam('darkSteel', [x, y + 0.16, q], [F.x1 - 0.1, y + 0.16, q], [0.09, 0.12]); }
    for (const s of [-1, 1]) for (const q of [-0.14, 0.14]) A.cyl('steel', 0.06, 0.06, 0.03, 14, [x + s * 0.035, y - 0.06, 7.9 + q], { rot: [0, 0, Math.PI / 2] }); A.box('caseDark', [0.2, 0.26, 0.42], [x, y - 0.3, 7.9], { c: 0.03 }); A.cyl('paintRed', 0.16, 0.16, 0.2, 20, [x, y - 0.55, 7.9], { rot: [0, 0, Math.PI / 2], bevel: 0.03 }); for (const s of [-0.05, 0.05]) for (let i = 0; i < 26; i++) A.within([x + s, y - 0.7 - i * 0.05, 7.9], () => A.ring('steel', 0, 0, 0, 0.022, 0.006, { n: 8, seg: 4 }), [Math.PI / 2, 0, i % 2 ? Math.PI / 2 : 0]); A.box('paintRed', [0.12, 0.2, 0.1], [x, y - 2.0, 7.9], { c: 0.03 }); A.tube('caseDark', [[x, y - 2.1, 7.9], [x, y - 2.22, 7.9], [x + 0.07, y - 2.3, 7.9], [x, y - 2.37, 7.9], [x - 0.06, y - 2.31, 7.9]], 0.02, 7, 18); for (const s of [-1, 1]) A.bar('steel', [x, y - 2.33, 7.9], [x, y - 2.72, 7.9 + s * 0.4], 0.01, 5); A.slab('steel', [[-0.55, 0], [0.55, 0], [0.46, 0.17], [-0.46, 0.17]], 0.2, [x, y - 2.88, 7.9], { ry: Math.PI / 2 });
    block(h, x, 7.9, 0.45, 0.65);
  },
  /** The diving bell, hung in its frame over the skids, and a helmet on its stand. */
  'room-9': (A, h) => {
    const x = 1.9, z = h.F.z1 - 1.75; drips(A, h.F, 40, 91);
    A.at(x, 0, z, Math.PI + 0.3, () => {
      for (const s of [-1, 1]) { A.box('timber', [0.16, 0.16, 2.6], [s * 1.0, 0.08, 0]); for (const q of [-1, 1]) A.beam('darkSteel', [s * 1.05, 0.12, q * 1.05], [s * 0.35, 3.5, 0], [0.09, 0.09]); } A.beam('darkSteel', [-0.5, 3.5, 0], [0.5, 3.5, 0], [0.14, 0.16]); for (let i = 0; i < 9; i++) A.within([0, 3.4 - i * 0.075, 0], () => A.ring('steel', 0, 0, 0, 0.038, 0.012, { n: 10, seg: 5 }), [Math.PI / 2, 0, i % 2 ? Math.PI / 2 : 0]);
      A.lathe('brass', [[0.8, 0.32], [0.92, 0.32], [0.92, 0.42], [0.85, 0.46], [0.83, 0.6], [0.8, 1.5], [0.72, 1.95], [0.55, 2.28], [0.3, 2.47], [0.12, 2.52], [0.12, 2.62], [0.001, 2.62]], 44, [0, 0, 0]); for (const [y, r] of [[0.75, 0.832], [1.62, 0.8]]) { A.ring('brass', 0, y, 0, r, 0.028, { n: 44 }); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; A.geo('brass', new THREE.SphereGeometry(0.02, 7, 5), new THREE.Matrix4().makeTranslation(Math.cos(a) * (r + 0.02), y + 0.07, Math.sin(a) * (r + 0.02))); } } A.tube('steel', [[-0.12, 2.6, 0], [-0.1, 2.74, 0], [0, 2.8, 0], [0.1, 2.74, 0], [0.12, 2.6, 0]], 0.035, 8, 18);
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.31; A.within(new THREE.Matrix4().makeRotationY(a), () => A.within([0, 1.28, 0.8], () => { A.lathe('brass', [[0.13, -0.05], [0.21, -0.03], [0.21, 0.04], [0.14, 0.06], [0.13, 0.03]], 26, [0, 0, 0]); A.cyl('glassDark', 0.135, 0.135, 0.02, 22, [0, 0.03, 0]); for (let k = 0; k < 8; k++) { const q = k / 8 * TAU; A.cyl('caseDark', 0.016, 0.016, 0.03, 6, [Math.cos(q) * 0.18, 0.05, Math.sin(q) * 0.18]); } for (const s of [-0.05, 0.05]) A.bar('brass', [s, 0.07, -0.16], [s, 0.07, 0.16], 0.008, 5); }, [Math.PI / 2 - 0.07, 0, 0])); }
      A.tube('rubber', [[0.25, 2.45, 0.2], [0.4, 2.75, 0.4], [0.9, 2.3, 0.9], [1.25, 0.6, 1.0], [1.35, 0.08, 0.5], [1.4, 0.06, -0.4]], 0.035, 8, 34); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; A.chunk('caseDark', [0.3, 0.22, 0.16], [Math.cos(a) * 0.95, 0.24, Math.sin(a) * 0.95], { rot: [0, -a + Math.PI / 2, 0], seed: i, round: 0.2, wear: 0.02 }); }
    });
    block(h, x, z, 1.3, 1.35);
    A.at(-1.6, 0, h.F.z1 - 0.75, Math.PI, () => { A.lathe('timber', [[0.001, 0], [0.26, 0], [0.26, 0.05], [0.05, 0.1], [0.045, 1.0], [0.2, 1.04], [0.2, 1.08], [0.001, 1.08]], 20, [0, 0, 0]); A.lathe('brass', [[0.3, 1.1], [0.32, 1.13], [0.24, 1.26], [0.16, 1.32], [0.16, 1.38]], 30, [0, 0, 0]); A.geo('brass', new THREE.SphereGeometry(0.19, 30, 20), new THREE.Matrix4().makeTranslation(0, 1.53, 0)); for (const a of [0, 1.4, -1.4]) A.within(new THREE.Matrix4().makeRotationY(a), () => A.within([0, 1.53, 0.16], () => { A.lathe('brass', [[0.07, 0], [0.1, 0], [0.1, 0.06], [0.075, 0.07], [0.07, 0.05]], 20, [0, 0, 0]); A.cyl('glassDark', 0.072, 0.072, 0.01, 18, [0, 0.04, 0]); for (const s of [-0.03, 0.03]) A.bar('brass', [s, 0.075, -0.075], [s, 0.075, 0.075], 0.005, 4); }, [Math.PI / 2, 0, 0])); }); block(h, -1.6, h.F.z1 - 0.75, 0.35);
  }
};
/** Where each room's piece has its own lamp: x, height, z, and what it hangs from. */
const LAMPS = { 'room-2': [4.2, 3.2, 6.6], 'room-3': [-1.6, 3.3, 8.0], 'room-5': [3.0, 2.9, 7.2], 'room-6': [-3.0, 3.2, 6.4], 'room-7': [3.0, 3.5, 6.9], 'room-8': [-3.6, 3.2, 7.4], 'room-9': [0.6, 3.6, 6.9], 'room-11': [5.0, 3.0, 2.6], 'room-12': [5.0, 3.0, 2.6] };
export function fitRoom(w, h) {
  const f = FIT[h.rm.id]; if (f) fit(w, h, A => f(A, h));
  const l = LAMPS[h.rm.id]; if (l) h.k.pendant(h.g, l[0], l[1], l[2], h.F.T, { intensity: 11, distance: 12 });
}
