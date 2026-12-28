/**
 * ship/controls.js — what hands are on: keyboards, switch decks and rack equipment, as parts.
 *
 * Each is one merged shape a material, made once a size: a keyboard of eighty caps is one piece to the build and to the light bake.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { boxGeo, cylGeo, makeRng } from './kit.js';

const made = new Map();
const once = (key, make) => { if (!made.has(key)) made.set(key, make()); return made.get(key); };

/** A keycap: a frustum with a dished-looking narrow top, standing on y = 0. */
function cap(w, d, h) {
  const t = 0.72, a = w / 2, b = d / 2, A = a * t, B = b * t, lean = d * 0.05;
  const P = [[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b], [-A, h, -B - lean], [A, h, -B - lean], [A, h * 0.9, B - lean], [-A, h * 0.9, B - lean]];
  const F = [[7, 6, 5, 4], [3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4]], pos = [], edge = [];
  F.forEach(([i, j, k, l], f) => { for (const q of [i, j, k, i, k, l]) { pos.push(...P[q]); edge.push(f && q > 3 ? 0.4 : 0); } });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('edge', new THREE.Float32BufferAttribute(edge, 1));
  g.computeVertexNormals();
  return g;
}

/** The same attributes on every part, no index, so any may be merged with any. */
function plain(g0, x, y, z, rx = 0) {
  const g = g0.index ? g0.toNonIndexed() : g0.clone();
  if (!g.attributes.edge) g.setAttribute('edge', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'edge'].includes(k)) g.deleteAttribute(k);
  if (rx) g.rotateX(rx);
  return g.translate(x, y, z);
}
const join = parts => mergeGeometries(parts, false);
function put(parent, sets) {
  for (const [mat, g] of sets) if (g) parent.add(new THREE.Mesh(g, mat));
}
const frame = (parent, x, y, z, rx, ry, rz) => {
  const g = new THREE.Group();
  g.position.set(x, y, z); g.rotation.set(rx, ry, rz);
  parent.add(g);
  return g;
};

/** The rows of a keyboard in key widths; negative is a gap, `true` a darker key. */
const ROWS = [
  [1, -0.5, [1, 1], [1, 1], [1, 1], [1, 1], -0.5, [1, 1], [1, 1], [1, 1], [1, 1], -0.5, [1, 1], [1, 1], [1, 1], [1, 1]],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, [2, 1]],
  [[1.5, 1], 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, [1.5, 1]],
  [[1.75, 1], 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, [2.25, 1]],
  [[2.25, 1], 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, [2.75, 1]],
  [[1.5, 1], [1.5, 1], -0.5, 7.5, -0.5, [1.5, 1], [1.5, 1], -0.5]
];

/** A keyboard `w` across and `d` deep lying in the xz plane, the operator on +z: a tray and its caps. */
export function keyboard(parent, M, w, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const [tray, light, dark] = once(`k${w}_${d}`, () => {
    const L = [], D = [], pw = (w - 0.024) / 15, pd = (d - 0.02) / 6;
    ROWS.forEach((row, r) => {
      let at = -7.5;
      for (const k of row) {
        const dk = Array.isArray(k), n = Math.abs(dk ? k[0] : k);
        if (dk || k > 0) (dk ? D : L).push(plain(once(`c${n}_${pw}_${pd}`, () => cap(n * pw - 0.0022, pd - 0.0022, 0.0085)), (at + n / 2) * pw, 0.009 + (5 - r) * 0.0012, (r - 2.5) * pd));
        at += n;
      }
    });
    return [boxGeo(w, 0.012, d), join(L), join(D)];
  });
  const g = frame(parent, x, y, z, rx, ry, rz);
  put(g, [[M.gunmetalMat, tray], [M.keyMat, light], [M.keyDarkMat, dark]]);
  return g;
}

/**
 * A deck of switchgear `w` × `d` in the xz plane, the operator on +z: engraved plates let into it, each with one kind of control on it, in
 * the order a watch would want them.
 */
export function switchDeck(parent, M, w, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, seed = 7) {
  const sets = once(`d${w}_${d}_${seed}`, () => {
    const rng = makeRng(seed), base = [], pale = [], black = [], steel = [], amber = [], green = [], red = [];
    const n = Math.max(2, Math.round(w / 0.2)), pw = w / n;
    for (let i = 0; i < n; i++) {
      const cx = -w / 2 + (i + 0.5) * pw, W = pw - 0.012, D = d - 0.02, kind = (i + seed) % 4;
      base.push(plain(boxGeo(W, 0.006, D), cx, 0.003, 0));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) steel.push(plain(cylGeo(0.0045, 0.0045, 0.003, 6), cx + sx * (W / 2 - 0.009), 0.0075, sz * (D / 2 - 0.009)));
      // A strip of lamps along the top of every plate.
      const m = Math.floor((W - 0.03) / 0.024);
      for (let k = 0; k < m; k++) {
        const v = rng();
        (v < 0.22 ? amber : v < 0.34 ? green : v < 0.37 ? red : black).push(plain(boxGeo(0.015, 0.005, 0.008), cx - ((m - 1) / 2 - k) * 0.024, 0.0085, -D / 2 + 0.024));
      }
      const z0 = -D / 2 + 0.045, z1 = D / 2 - 0.014, H = z1 - z0;
      if (kind === 0) {          // square push keys
        const r = Math.max(2, Math.floor(H / 0.029)), c = Math.floor((W - 0.016) / 0.03);
        for (let a = 0; a < r; a++) for (let b = 0; b < c; b++) (rng() < 0.16 ? black : pale).push(plain(cap(0.024, 0.023, 0.009), cx - ((c - 1) / 2 - b) * 0.03, 0.006, z0 + (a + 0.5) * (H / r)));
      } else if (kind === 1) {   // rotary knobs, a skirt and a pointer each
        const r = Math.max(1, Math.floor(H / 0.062)), c = Math.floor((W - 0.01) / 0.056);
        for (let a = 0; a < r; a++) for (let b = 0; b < c; b++) {
          const kx = cx - ((c - 1) / 2 - b) * 0.056, kz = z0 + (a + 0.5) * (H / r);
          steel.push(plain(cylGeo(0.021, 0.021, 0.004, 16), kx, 0.008, kz)); black.push(plain(cylGeo(0.013, 0.016, 0.018, 14), kx, 0.019, kz));
          pale.push(plain(boxGeo(0.0025, 0.002, 0.012), kx + (rng() - 0.5) * 0.008, 0.029, kz - 0.006));
        }
      } else if (kind === 2) {   // toggles
        const r = Math.max(1, Math.floor(H / 0.05)), c = Math.floor((W - 0.012) / 0.032);
        for (let a = 0; a < r; a++) for (let b = 0; b < c; b++) {
          const kx = cx - ((c - 1) / 2 - b) * 0.032, kz = z0 + (a + 0.5) * (H / r);
          steel.push(plain(cylGeo(0.0075, 0.0085, 0.007, 8), kx, 0.0095, kz)); steel.push(plain(cylGeo(0.0042, 0.0026, 0.024, 6), kx, 0.022, kz, rng() < 0.7 ? -0.45 : 0.45));
        }
      } else {                   // slide faders in their slots
        const c = Math.floor((W - 0.016) / 0.027);
        for (let b = 0; b < c; b++) {
          const kx = cx - ((c - 1) / 2 - b) * 0.027;
          black.push(plain(boxGeo(0.004, 0.002, H - 0.01), kx, 0.0068, (z0 + z1) / 2)); pale.push(plain(boxGeo(0.017, 0.013, 0.02), kx, 0.0135, z0 + H * (0.2 + 0.6 * rng())));
        }
      }
    }
    return { base, pale, black, steel, amber, green, red };
  });
  const g = frame(parent, x, y, z, rx, ry, rz);
  put(g, once(`dj${w}_${d}_${seed}`, () => Object.fromEntries(Object.entries(sets).map(([k, v]) => [k, v.length ? join(v) : null]))) && [
    ['base', M.panelDarkMat], ['pale', M.keyMat], ['black', M.keyDarkMat], ['steel', M.steelMat], ['amber', M.amberLampMat], ['green', M.greenLampMat], ['red', M.redLampMat]
  ].map(([k, m]) => [m, made.get(`dj${w}_${d}_${seed}`)[k]]));
  return g;
}

/** Rack equipment `w` × `h` in the xy plane, facing +z: drawers, jack fields, vents and meter strips on ears, each on its screws. */
export function rackUnits(parent, M, w, h, x = 0, y = 0, z = 0, seed = 3) {
  const key = `r${w}_${h}_${seed}`;
  const sets = once(key, () => {
    const rng = makeRng(seed * 131 + 7), S = { panelDarkMat: [], greebleMat: [], keyDarkMat: [], steelMat: [], keyMat: [], amberLampMat: [], greenLampMat: [] };
    const U = 0.0445;
    let at = -h / 2, last = -1;
    while (at < h / 2 - U * 0.9) {
      const left = Math.floor((h / 2 - at) / U + 0.05);
      let kind; do kind = Math.floor(rng() * 4); while (kind === last); last = kind;
      const n = Math.min(left, [2, 1, 3, 2][kind]), H = n * U - 0.003, cy = at + n * U / 2;
      (kind === 2 ? S.greebleMat : S.panelDarkMat).push(plain(boxGeo(w, H, 0.012), 0, cy, 0.006));
      for (const sx of [-1, 1]) for (const sy of n > 1 ? [-1, 1] : [0]) S.steelMat.push(plain(cylGeo(0.0055, 0.0055, 0.003, 6), sx * (w / 2 - 0.013), cy + sy * (H / 2 - 0.013), 0.0135, Math.PI / 2));
      const in0 = w / 2 - 0.035;
      if (kind === 0) {          // a jack field
        for (let r = 0; r < 2; r++) for (let q = 0; q * 0.024 < in0 * 2 - 0.02; q++) {
          const jx = -in0 + 0.014 + q * 0.024, jy = cy + (r - 0.5) * H * 0.42;
          S.steelMat.push(plain(cylGeo(0.0068, 0.0068, 0.004, 8), jx, jy, 0.014, Math.PI / 2)); S.keyDarkMat.push(plain(cylGeo(0.004, 0.004, 0.0052, 6), jx, jy, 0.0145, Math.PI / 2));
        }
      } else if (kind === 1) {   // a strip of keys and lamps
        for (let q = 0; q * 0.034 < in0 * 2 - 0.03; q++) {
          const jx = -in0 + 0.018 + q * 0.034, v = rng();
          S.keyMat.push(plain(boxGeo(0.022, 0.013, 0.006), jx, cy - 0.005, 0.014));
          (v < 0.3 ? S.amberLampMat : v < 0.5 ? S.greenLampMat : S.keyDarkMat).push(plain(boxGeo(0.012, 0.005, 0.004), jx, cy + 0.012, 0.0135));
        }
      } else if (kind === 2) {   // a drawer with two handles and its vents
        for (const sx of [-1, 1]) {
          const hx = sx * (in0 - 0.012);
          S.steelMat.push(plain(boxGeo(0.009, H * 0.72, 0.009), hx, cy, 0.041));
          for (const sy of [-1, 1]) S.steelMat.push(plain(boxGeo(0.009, 0.009, 0.03), hx, cy + sy * H * 0.32, 0.027));
        }
        for (let q = 0; q < 6; q++) S.keyDarkMat.push(plain(boxGeo(in0 * 0.8, 0.005, 0.002), -in0 * 0.25, cy - H * 0.32 + q * H * 0.12, 0.0128));
        S.keyMat.push(plain(boxGeo(0.075, 0.016, 0.002), in0 * 0.52, cy + H * 0.26, 0.0128));
      } else {                   // knobs under their scale plates
        const c = Math.floor(in0 * 2 / 0.075);
        for (let q = 0; q < c; q++) {
          const jx = -in0 + (q + 0.5) * (in0 * 2 / c);
          S.steelMat.push(plain(cylGeo(0.026, 0.026, 0.003, 18), jx, cy, 0.0135, Math.PI / 2)); S.keyDarkMat.push(plain(cylGeo(0.013, 0.016, 0.02, 14), jx, cy, 0.025, Math.PI / 2));
          S.keyMat.push(plain(boxGeo(0.0025, 0.012, 0.002), jx, cy + 0.006, 0.0358));
        }
      }
      at += n * U;
    }
    return Object.entries(S).filter(([, v]) => v.length).map(([k, v]) => [k, join(v)]);
  });
  const g = frame(parent, x, y, z, 0, 0, 0);
  put(g, sets.map(([k, geo]) => [M[k], geo]));
  return g;
}
