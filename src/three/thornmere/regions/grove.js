/**
 * thornmere/regions/grove.js — The Tapped Grove, built from `grove-plan.js`: what the trunks wear (`grove-trunks.js`), the eight rooms
 * (`grove-rooms.js`, `later-rooms.js`), and the works on the ground between them.
 *
 *   sorting   casks in rows by the metal of their hoops, a tall beam balance, a board of tally pegs
 *   settling  three tubs stepped down from one another; a hollow half log on poles brings them what the Elder and the Watch tree give
 *   staves    split staves stacked crosswise to dry, a bench for shaving them, iron hoops leaning in a row
 *   cart      a hand cart with its load, shafts on the ground
 *   kegs      small kegs by the south track, waiting to go
 *
 * COORDINATES are the region's own, as in the plan; heights are the world's.
 */

import * as THREE from 'three';
import { ROOM, hostToWorld } from '../site-plan.js';
import { regionOf, REGION_HOSTS, trackAt } from '../map-plan.js';
import { buildLampPost } from '../plant.js';
import { worksKit, jit, TAU } from '../works/kit.js';
import { noise3 } from '../../ember/kit.js';
import { STATIONS, WORKS, TREES, WATCH, ELDER } from './grove-plan.js';
import { land, lerp, sheet, cord, slack, chain, buildTrunks, buildHeights } from './grove-trunks.js';
import { GROVE_ROOMS } from './grove-rooms.js';
import { LATER_ROOMS } from './later-rooms.js';

const R0 = regionOf('s3-groups');

/** A thing on the ground: its group at (u, v), turned by `yaw`, its foot at the lowest ground under it. `at` gives a point of it in the region. */
function piece(name, { u, v, yaw = 0 }) {
  const g = new THREE.Group(), c = Math.cos(yaw), s = Math.sin(yaw), y = land(u, v);
  g.name = name; g.position.set(u, y, v); g.rotation.y = yaw;
  const at = (x, z) => [u + x * c + z * s, v - x * s + z * c];
  return { g, at, low: (x, z) => land(...at(x, z)) - y };
}

/** The bark-free half of a hollow log, carried on forked poles, falling from one point of `line` ([u, y, v]) to the next, resin in it. */
function* launder(k, line, name, solids, spout, keep = []) {
  const { M } = k, g = new THREE.Group(); g.name = name; const e0 = line[0];
  // An iron spout let into the trunk, its lip over the head of the trough.
  k.bar(g, spout, [lerp(spout[0], e0[0], 1.3), e0[1] + 0.06, lerp(spout[2], e0[2], 1.3)], 0.045, M.rusted, { seg: 10 }); k.bar(g, [lerp(spout[0], e0[0], 1.28), e0[1] + 0.05, lerp(spout[2], e0[2], 1.28)], [lerp(spout[0], e0[0], 1.36), e0[1] - 0.12, lerp(spout[2], e0[2], 1.36)], 0.02, M.resin, { seg: 6 });
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]), d = [(b[0] - a[0]) / L, (b[2] - a[2]) / L], s = [-d[1], d[0]], n = Math.max(3, Math.round(L / 0.9));
    const P = (t, q, y) => [lerp(a[0], b[0], t) + s[0] * q, lerp(a[1], b[1], t) + y, lerp(a[2], b[2], t) + s[1] * q];
    for (const [r, f, mat] of [[0.17, true, M.barkShellV], [0.225, false, M.barkV]]) k.add(g, sheet(9, n, (x, j) => { const q = Math.PI * x / 9, w = r * (1 + 0.1 * (noise3(j * 0.8 + i * 9, q * 2, r, 3) - 0.5)), c = f ? 0.62 : 0.9; return [...P(j / n, -Math.cos(q) * w, -Math.sin(q) * w), q * r, j / n * L, c]; }, f), mat, [0, 0, 0]);
    for (const e of [-1, 1]) k.add(g, sheet(1, n, (x, j) => [...P(j / n, e * lerp(0.165, 0.225, x) * (1 + 0.1 * (noise3(j * 0.8 + i * 9, e > 0 ? 6.28 : 0, 0.17, 3) - 0.5)), 0), x * 0.06, j / n * L, 0.8], e > 0), M.barkShellV, [0, 0, 0], null, false);
    k.add(g, sheet(2, n, (x, j) => [...P(j / n, (x - 1) * 0.125, -0.115 + (x === 1 ? 0.004 : 0)), x * 0.1, j / n * L], true), M.resin, [0, 0, 0], null, false);
    // Two poles crossed under each end of a length, tied where they cross.
    // Where they stand is chosen clear of what is already on the ground (`keep`): the last place along the length that is.
    const free = t => keep.every(q => Math.hypot(lerp(a[0], b[0], t) - q.x, lerp(a[2], b[2], t) - q.z) > q.radius + 0.95), last = [0.92, 0.84, 0.76, 0.68, 0.6, 0.52, 0.44, 0.36, 0.28, 0.2].find(free);
    for (const t of i ? [last, L > 7 && last > 0.6 ? 0.25 : undefined].filter(q => q !== undefined) : [0.55]) {
      const p = P(t, 0, -0.24), G = land(p[0], p[2]); if (p[1] - G < 0.5) continue;
      for (const e of [-1, 1]) { const foot = [p[0] + s[0] * e * 0.55 + d[0] * e * 0.05, G - 0.15, p[2] + s[1] * e * 0.55 + d[1] * e * 0.05], head = [p[0] - s[0] * e * 0.3 + d[0] * e * 0.05, p[1] + 0.34, p[2] - s[1] * e * 0.3 + d[1] * e * 0.05]; cord(k, g, [foot, [(foot[0] + head[0]) / 2 + 0.02, (foot[1] + head[1]) / 2, (foot[2] + head[2]) / 2], head], q => 0.055 - 0.018 * q, M.barkShell, 7); }
      k.add(g, new THREE.TorusGeometry(0.07, 0.02, 5, 10), M.sack, [p[0], p[1] + 0.02, p[2]], [Math.PI / 2, 0, 0], false);
      solids.push({ x: p[0], z: p[2], radius: 0.55 });
    }
    yield;
  }
  yield { node: g };
}

const marks = M => [M.rusted, M.copper, M.brass];

function* buildYards(k, solids) {
  const { M } = k, stop = (q, x, z, r) => { const [u, v] = q.at(x, z); solids.push({ x: u, z: v, radius: r }); };
  /* sorting */
  {
    const q = piece('sorting-yard', WORKS.sorting), { g } = q;
    for (const [j, mark] of marks(M).entries()) {
      const z = -2.4 + j * 1.75, r = [0.44, 0.36, 0.29][j], h = [1.1, 0.92, 0.74][j], n = [5, 6, 7][j], step = r * 2.12;
      for (const e of [-h * 0.3, h * 0.3]) { const w = n * step / 2 + 0.2; cord(k, g, [[-w, q.low(-w, z + e) + 0.05, z + e], [0, Math.max(q.low(0, z + e), 0) + 0.075, z + e], [w, q.low(w, z + e) + 0.05, z + e]], 0.075, M.barkShell, 8); }
      const rows = j === 1 ? 2 : 1;
      for (let l = 0; l < rows; l++) for (let i = 0; i < n - l; i++) { const x = (i - (n - 1 - l) / 2) * step, y = 0.14 + r + l * r * 1.75 + Math.max(0, q.low(x, z)), b = new THREE.Group(); b.position.set(x, y, z + (jit(i, j + 2) - 0.5) * 0.06); g.add(b); const c = k.cask(b, [0, 0, 0], { r, h, rot: [Math.PI / 2, jit(i, 5) * 6, 0], mat: (i + j) % 3 ? M.timber : M.timberDark }); void c; for (const t of [0.1, 0.9]) k.bar(b, [0, 0, (t - 0.5) * h - 0.028], [0, 0, (t - 0.5) * h + 0.028], r * 0.914 + 0.022, mark, { seg: 16 }); }
      for (let i = 0; i < 4; i++) stop(q, (i - 1.5) * n * step / 4, z, 0.55);
    }
    yield;
    // The balance: a post, a beam on a knife edge, a pan of weights on one side and a cask slung from the other.
    const X = 0.2, Z = 3.15, B = 3.05; k.box(g, [0.24, B + 0.15, 0.24], M.timberDark, [X, B / 2, Z]); for (const a of [0, 1, 2, 3]) { const c = Math.cos(a * Math.PI / 2), s = Math.sin(a * Math.PI / 2); k.spar(g, [X + c * 0.72, 0.04, Z + s * 0.72], [X + c * 0.1, 0.86, Z + s * 0.1], [0.12, 0.12], M.timberDark); }
    const beam = new THREE.Group(); beam.position.set(X, B + 0.2, Z); beam.rotation.z = 0.05; g.add(beam);
    k.board(beam, [2.9, 0.15, 0.09], M.timber, [0, 0, 0], null, true, 0.3); k.disc(beam, [0.09, 0.09, 0.2, 14], M.brass, [0, 0, 0], [Math.PI / 2, 0, 0]); for (const e of [-1, 1]) k.board(beam, [0.12, 0.2, 0.11], M.rusted, [e * 1.4, 0, 0], null, false);
    for (const e of [-1, 1]) { const x = X + e * 1.4, y = B + 0.12 + e * 0.07; if (e > 0) { for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; k.bar(g, [x, y, Z], [x + Math.sin(a) * 0.36, 1.26, Z + Math.cos(a) * 0.36], 0.009, M.darkSteel, { seg: 4 }); } k.turned(g, [[0, 1.2], [0.34, 1.21], [0.41, 1.29], [0.4, 1.3], [0.33, 1.24], [0, 1.23]], M.copper, [x, 0, Z], 20); for (const [dx, dz, r] of [[-0.13, 0, 0.1], [0.1, 0.09, 0.085], [0.09, -0.12, 0.07]]) { k.turned(g, [[0, 0], [r, 0], [r, r * 1.5], [r * 0.3, r * 1.8], [r * 0.4, r * 2.3], [0, r * 2.4]], M.darkSteel, [x + dx, 1.24, Z + dz], 12, false); } } else { chain(k, g, [x, 1.95, Z], [x, y, Z], { link: 0.13, r: 0.012 }); k.cask(g, [x, 1.4, Z], { r: 0.34, h: 0.86 }); for (const s of [-1, 1]) cord(k, g, [[x + s * 0.32, 1.62, Z], [x + s * 0.24, 1.86, Z], [x, 1.97, Z]], 0.013, M.sack, 5, false); } stop(q, x, Z, 0.48); }
    stop(q, X, Z, 0.75);
    // The tally: a board on two posts, a row of pegs for each kind.
    for (const e of [-1, 1]) k.box(g, [0.11, 1.9, 0.11], M.timberDark, [-3.25 + e * 0.62, 0.86, 2.9]); for (let i = 0; i < 4; i++) k.board(g, [1.34, 0.24, 0.035], i % 2 ? M.timberDark : M.timber, [-3.25, 1.0 + i * 0.25, 2.98]);
    for (let j = 0; j < 3; j++) { k.disc(g, [0.05, 0.05, 0.02, 12], marks(M)[j], [-3.78, 1.12 + j * 0.25, 3.0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 9; i++) if (jit(i, j + 1) < 0.72) k.bar(g, [-3.6 + i * 0.105, 1.12 + j * 0.25, 2.97], [-3.6 + i * 0.105, 1.135 + j * 0.25, 3.07], 0.012, M.sapwood, { seg: 6 }); }
    stop(q, -3.7, 2.95, 0.4); stop(q, -2.8, 2.95, 0.4);
    yield { node: g };
  }
  /* staves */
  {
    const q = piece('stave-yard', WORKS.staves), { g } = q;
    for (const [s, x, z, rows] of [[0, -1.5, -0.9, 13], [1, 0.1, -1.0, 10], [2, -0.7, 0.85, 7]]) { for (let j = 0; j < rows; j++) for (let i = 0; i < 5; i++) { const o = (i - 2) * 0.265, y = 0.07 + j * 0.068, turn = j % 2, w = 0.15 + 0.06 * jit(i + j * 5, s); k.board(g, turn ? [w, 0.034, 1.36] : [1.36, 0.034, w], jit(i * 3 + j, s + 4) < 0.7 ? M.timber : M.timberDark, [x + (turn ? o : 0.03 * (jit(j, 7) - 0.5)), y, z + (turn ? 0.03 * (jit(j, 8) - 0.5) : o)], [0, (jit(i + j * 9, 2) - 0.5) * 0.04, 0], j > rows - 3 || j % 3 === 0, 0.8); } stop(q, x, z, 0.88); yield; }
    // The shaving bench: a split log on four legs, a treadle clamp, a stave half done, curls under it.
    const bx = 1.75, bz = 0.95; k.board(g, [0.3, 0.1, 1.7], M.timber, [bx, 0.55, bz]); for (const a of [-1, 1]) for (const b of [-1, 1]) k.bar(g, [bx + a * 0.1, 0.54, bz + b * 0.66], [bx + a * 0.27, 0, bz + b * 0.78], 0.032, M.timberDark, { seg: 7, cast: true });
    k.board(g, [0.2, 0.05, 0.86], M.timberDark, [bx, 0.74, bz - 0.4], [-0.24, 0, 0]); k.board(g, [0.14, 0.024, 1.25], M.sapwood, [bx, 0.8, bz - 0.34], [-0.24, 0.02, 0]); for (const e of [-1, 1]) k.board(g, [0.035, 0.82, 0.07], M.timberDark, [bx + e * 0.18, 0.56, bz - 0.52]); k.board(g, [0.42, 0.09, 0.1], M.timberDark, [bx, 0.95, bz - 0.52]);
    k.bar(g, [bx - 0.2, 0.93, bz - 0.02], [bx + 0.2, 0.93, bz - 0.02], 0.008, M.steel, { seg: 6 });
    for (let i = 0; i < 26; i++) { const a = jit(i, 3) * TAU, r = 0.9 * Math.sqrt(jit(i, 4)), x = bx + Math.sin(a) * r, z = bz - 0.3 + Math.cos(a) * r; k.add(g, new THREE.TorusGeometry(0.028 + 0.025 * jit(i, 5), 0.006, 3, 9, 4.5), M.sapwood, [x, q.low(x, z) + 0.03, z], [jit(i, 6) * 3, jit(i, 7) * 6, 0], false); }
    for (const z of [bz - 0.6, bz + 0.1, bz + 0.6]) stop(q, bx, z, 0.4);
    for (let i = 0; i < 7; i++) k.add(g, new THREE.TorusGeometry(0.42 - 0.02 * (i % 3), 0.014, 4, 28), M.rusted, [-2.55 + i * 0.045, 0.4 + q.low(-2.5, 0.7), 0.95], [0, Math.PI / 2 - 0.05, 0.02 * i + 0.16], false); k.bar(g, [-2.1, -0.1, 0.95], [-2.1, 1.0, 0.95], 0.04, M.timberDark, { seg: 7, cast: true }); stop(q, -2.4, 0.95, 0.5);
    yield { node: g };
  }
  /* settling */
  {
    const q = piece('settling-tubs', WORKS.settling), { g } = q;
    const tubs = [[-2.05, 1.75, 1.15], [0.15, 1.1, 1.05], [2.2, 0.52, 0.95]];
    for (const [i, [x, y, r]] of tubs.entries()) {
      // A crib of logs lifts each a step above the next.
      const n = Math.round((y + 0.1) / 0.3); for (let j = 0; j < n; j++) for (const e of [-1, 1]) { const yy = y - 0.15 - j * 0.3, a = [[-r * 1.02, yy, e * r * 0.66], [r * 1.02, yy, e * r * 0.66]].map(p => (j % 2 ? [x + p[2], p[1], p[0]] : [x + p[0], p[1], p[2]])); cord(k, g, [a[0], [(a[0][0] + a[1][0]) / 2, yy + 0.01, (a[0][2] + a[1][2]) / 2], a[1]], 0.15, j % 2 ? M.barkShell : M.bark, 9); for (const p of a) k.disc(g, [0.148, 0.148, 0.02, 9], M.sapwood, p, j % 2 ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2]); }
      const h = 0.92; k.turned(g, [[0, y], [r * 0.93, y], [r, y + h], [r - 0.075, y + h], [r * 0.9 - 0.07, y + 0.1], [0, y + 0.1]], M.timber, [x, 0, 0], 30); for (const t of [0.14, 0.8]) k.turned(g, [[r * lerp(0.93, 1, t - 0.04), y + h * t - 0.045], [r * lerp(0.93, 1, t - 0.04) + 0.028, y + h * t - 0.045], [r * lerp(0.93, 1, t + 0.04) + 0.028, y + h * t + 0.045], [r * lerp(0.93, 1, t + 0.04), y + h * t + 0.045]], M.rusted, [x, 0, 0], 30);
      k.disc(g, [r - 0.09, r - 0.09, 0.02, 30], M.resin, [x, y + h - 0.13 - 0.03 * i, 0]);
      const to = tubs[i + 1]; if (to) { const sx = x + r - 0.12, sy = y + h - 0.1; k.board(g, [0.66, 0.035, 0.24], M.timber, [sx + 0.28, sy, 0], [0, 0, -0.32]); for (const e of [-1, 1]) k.board(g, [0.66, 0.1, 0.03], M.timber, [sx + 0.28, sy + 0.06, e * 0.12], [0, 0, -0.32], false); k.board(g, [0.64, 0.012, 0.18], M.resin, [sx + 0.29, sy + 0.028, 0], [0, 0, -0.32], false); k.bar(g, [sx + 0.6, sy - 0.08, 0], [sx + 0.62, to[1] + h - 0.16, 0], 0.03, M.resin, { seg: 7 }); }
      stop(q, x, 0, r + 0.12); yield;
    }
    k.ladder(g, [-2.05, q.low(-2.05, 1.5), 1.42], 1.9 - q.low(-2.05, 1.5), 0, M.timberDark); stop(q, -2.05, 1.4, 0.35);
    for (const [x, z, r] of [[1.3, 1.75, 0.38], [2.2, 1.7, 0.38], [0.45, 1.85, 0.32]]) { k.cask(g, [x, q.low(x, z) + r * 1.26, z], { r, h: r * 2.6 }); stop(q, x, z, r + 0.06); }
    yield { node: g };
  }
  /* cart */
  {
    const q = piece('hand-cart', WORKS.cart), { g } = q, y0 = q.low(0, 0), body = new THREE.Group(); body.position.set(0, y0 + 0.62, 0); body.rotation.x = 0.1; g.add(body);
    for (let i = 0; i < 5; i++) k.board(body, [0.23, 0.045, 1.9], i % 2 ? M.timber : M.timberDark, [(i - 2) * 0.235, 0.14, 0]); for (const z of [-0.8, 0, 0.8]) k.box(body, [1.24, 0.09, 0.09], M.timberDark, [0, 0.07, z]); for (const e of [-1, 1]) { k.board(body, [0.035, 0.34, 1.86], M.timber, [e * 0.6, 0.36, 0]); for (const z of [-0.75, 0.75]) k.board(body, [0.07, 0.48, 0.07], M.timberDark, [e * 0.64, 0.3, z], null, false); k.spar(body, [e * 0.44, 0.02, -0.95], [e * 0.36, -0.06, 2.55], [0.075, 0.085], M.timberDark); }
    k.board(body, [1.16, 0.34, 0.035], M.timber, [0, 0.36, -0.93]); k.bar(body, [-0.78, -0.02, 0], [0.78, -0.02, 0], 0.035, M.darkSteel, { seg: 9, cast: true });
    for (const e of [-1, 1]) { const w = new THREE.Group(); w.position.set(e * 0.76, y0 + 0.6, 0); w.rotation.set(0.35, 0, 0); g.add(w); k.add(w, new THREE.TorusGeometry(0.55, 0.045, 7, 30), M.timberDark, [0, 0, 0], [0, Math.PI / 2, 0]); k.bar(w, [-0.036, 0, 0], [0.036, 0, 0], 0.602, M.rusted, { seg: 30 }); k.bar(w, [0.036, 0, 0], [-0.036, 0, 0], 0.594, M.rusted, { seg: 30 }); k.disc(w, [0.1, 0.1, 0.2, 14], M.timberDark, [0, 0, 0], [0, 0, Math.PI / 2]); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; k.bar(w, [0, Math.cos(a) * 0.08, Math.sin(a) * 0.08], [0, Math.cos(a) * 0.53, Math.sin(a) * 0.53], 0.021, M.timber, { seg: 6 }); } }
    for (const [x, z, m] of [[-0.29, -0.5, 0], [0.29, -0.48, 1], [-0.28, 0.16, 2], [0.3, 0.14, 0]]) { k.cask(body, [x, 0.56, z], { r: 0.27, h: 0.72 }); k.disc(body, [0.08, 0.08, 0.02, 12], marks(M)[m], [x, 0.875, z]); }
    cord(k, body, [[-0.6, 0.5, -0.2], [-0.5, 0.86, -0.18], [0, 0.95, -0.17], [0.5, 0.86, -0.18], [0.6, 0.5, -0.2]], 0.014, M.sack, 5, false);
    for (const z of [-0.6, 0.2, 1.0, 1.8, 2.4]) stop(q, 0, z, z < 0.6 ? 0.88 : 0.48);
    yield { node: g };
  }
  /* kegs */
  {
    const q = piece('kegs', WORKS.kegs), { g } = q, r = 0.3, h = 0.76;
    for (const [i, [x, z]] of [[-0.95, 0], [-0.32, 0.05], [0.31, -0.02], [0.94, 0.03], [-0.62, -0.62], [0.02, -0.6], [0.65, -0.63]].entries()) { k.cask(g, [x, q.low(x, z) + h / 2, z], { r, h }); k.disc(g, [0.08, 0.08, 0.02, 12], marks(M)[i % 3], [x, q.low(x, z) + h - 0.035, z]); }
    k.cask(g, [1.62, Math.min(q.low(1.4, 0.76), q.low(1.84, 0.24)) + r, 0.5], { r, h, rot: [Math.PI / 2, 0, 0.7] }); k.crate(g, [0.8, 0.5, 0.6], [-1.75, q.low(-1.75, 0.3), 0.3], 0.3); k.coil(g, [-1.75, q.low(-1.75, 0.3) + 0.5, 0.3], 0.22);
    for (const [x, z, rr] of [[-0.95, -0.2, 0.55], [-0.2, -0.25, 0.65], [0.6, -0.25, 0.6], [1.0, 0, 0.45], [1.62, 0.5, 0.45], [-1.75, 0.3, 0.5]]) stop(q, x, z, rr);
    yield { node: g };
  }
}

/** Lamp posts: one by each door, and along the tracks. [u, v, yaw] */
export function lampSpots() {
  const out = [];
  for (const s of STATIONS) { const [x, z] = hostToWorld(REGION_HOSTS[s.id], -3.3, 12.6); out.push([x - R0.x, z - R0.z, Math.atan2(s.face[0], s.face[1])]); }
  for (const [u, v, side] of [[48, 0, 1], [21, 1, -1], [7, -19, -1], [17, -44, 1], [7, 19, 1], [17, 45, -1]]) {
    const t = trackAt(R0.x + u, R0.z + v), off = 4.6 * side, p = t.track.line.reduce((b, q) => (Math.abs(q.s - t.s) < Math.abs(b.s - t.s) ? q : b)), x = p.x - p.tz * off, z = p.z + p.tx * off;
    out.push([x - R0.x, z - R0.z, Math.atan2(-(p.z - z), p.x - x)]);
  }
  return out;
}

/** Build the region in its own frame. The same bargain with `country.js` as `buildChannels`: yields `{ node }` and bare; returns { hosts, solids }. */
export function* buildGrove(shop) {
  const k = worksKit(shop), solids = [], stems = [], forest = shop.world.forest, hosts = [];
  yield* buildTrunks(k, forest, solids, stems);
  for (const site of STATIONS) {
    const host = yield* (GROVE_ROOMS[site.structure] || LATER_ROOMS[site.structure])(shop, site, stems), plan = REGION_HOSTS[site.id];
    host.group.position.set(plan.pos[0] - R0.x, land(plan.pos[0] - R0.x, plan.pos[1] - R0.z), plan.pos[1] - R0.z); host.group.rotation.y = Math.atan2(plan.face[0], plan.face[1]);
    const at = (lx, lz) => { const [x, z] = hostToWorld(plan, lx, lz); return [x - R0.x, z - R0.z]; };
    for (const c of host.colliders) {
      if (c.r !== undefined) { const [x, z] = at(c.lx, c.lz); solids.push({ x, z, radius: c.r }); continue; }
      const long = Math.max(c.hw, c.hd), short = Math.min(c.hw, c.hd), n = Math.max(1, Math.ceil(long * 2 / (short * 1.3))), step = n > 1 ? (long * 2 - short * 2) / (n - 1) : 0;
      for (let i = 0; i < n; i++) { const o = n > 1 ? -long + short + i * step : 0, [x, z] = c.hw >= c.hd ? at(c.lx + o, c.lz) : at(c.lx, c.lz + o); solids.push({ x, z, radius: short }); }
    }
    // The sailcloth hangs from the band on its own trunk.
    if (site.structure === 'canvas-house') host.group.userData.joins = `trunk-iron-${TREES.find(t => t.tap === 'mast').id}`;
    hosts.push({ site: plan, host });
    yield { node: host.group, host };
  }
  const { ladder } = yield* buildHeights(k, stems); solids.push({ x: ladder[0], z: ladder[1], radius: 0.4 });
  yield* buildYards(k, solids);
  // From the Elder's spouts over the path and down to the first tub, and a shorter run from the Watch tree.
  const by = q => stems[TREES.find(t => t.u === q.u && t.v === q.v).id], tub = WORKS.settling, c = Math.cos(tub.yaw), s = Math.sin(tub.yaw), head = (x, z) => [tub.u + x * c + z * s, land(tub.u, tub.v) + 2.97, tub.v - x * s + z * c];
  for (const [i, [q, to]] of [[ELDER, head(-2.25, 0.35)], [WATCH, head(-1.75, 0.0)]].entries()) { const stem = by(q), a = Math.atan2(to[2] - q.v, to[0] - q.u), from = stem.skin(a, stem.ground + (i ? 3.77 : 3.6), 0.66), mid = [0, 1, 2].map(j => lerp(from[j], to[j], 0.5)); yield* launder(k, [from, mid, to], `launder-${i}`, solids, stem.skin(a, from[1] + 0.14, -0.06), solids.filter(q => Math.hypot(q.x - tub.u, q.z - tub.v) < 4.6)); }
  const nodes = lampSpots().map(([u, v, yaw], i) => { const g = buildLampPost(shop.stock, 0); g.position.set(u, land(u, v) - 0.05, v); g.rotation.y = yaw; g.name = `region-lamp-${i}`; solids.push({ x: u, z: v, radius: 0.3 }); return g; });
  yield { nodes };
  return { hosts, solids, animate() {} };
}
void ROOM; void slack;
