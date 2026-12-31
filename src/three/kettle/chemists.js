/**
 * kettle/chemists.js — The three hosts where the works does its chemistry: the pickling hall's acid stand, the filter house, the laboratory. Built as
 * the rest of the hosts are (`stations.js` has the frame and the rules); the glass, the joinery and the small metalwork are `labware.js`'s.
 */

import * as THREE from 'three';
import { TINT } from './gear.js';
import { start, finish, tank, drum, vessel, rack, bottle, carboy } from './bay-parts.js';

const H = Math.PI / 2;

/** A chain of oval links from a to b, hanging. */
function chain(L, mat, a, b, { link = 0.034, r = 0.0045 } = {}) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), n = Math.max(2, Math.round(A.distanceTo(B) / link)), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  for (let i = 0; i < n; i++) { const g = new THREE.TorusGeometry(link * 0.42, r, 5, 10); g.scale(0.72, 1.55, 1); if (i % 2) g.rotateY(H); g.applyQuaternion(q); L.add(mat, g, ...A.clone().lerp(B, (i + 0.5) / n).toArray()); }
}
/** Lumps of a wet solid spread on a tray `w` by `d`: an uneven bed with its edge fallen in. */
function bed(L, mat, w, d, t, x, y, z, seed) {
  const N = 9, R = 11, g = new THREE.PlaneGeometry(w, d, N, R), p = g.attributes.position; g.rotateX(-H);
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w * 2, v = p.getZ(i) / d * 2, e = Math.max(Math.abs(u), Math.abs(v)); p.setXYZ(i, p.getX(i) * (e > 0.99 ? 0.985 + 0.02 * Math.sin(i * 2.7 + seed) : 1), e > 0.99 ? 0 : t * (0.62 + 0.3 * Math.sin(u * 5 + seed * 2) * Math.cos(v * 6 - seed) + 0.2 * Math.sin(u * 13 + v * 9 + seed)), p.getZ(i) * (e > 0.99 ? 0.985 + 0.02 * Math.cos(i * 1.9 + seed) : 1)); }
  g.computeVertexNormals(); L.add(mat, g, x, y, z);
}
/** The same bed dried: shrunk and cracked into plates that have curled at their edges. */
function cracked(L, mat, w, d, t, x, y, z, seed) {
  const nx = 4, nz = 5, at = (i, j) => { const e = i === 0 || j === 0 || i === nx || j === nz ? 0.25 : 1, a = Math.sin(i * 12.9 + j * 78.2 + seed * 3.1) * 43758.5, b = Math.sin(i * 39.3 + j * 11.1 + seed * 7.7) * 24634.6; return [(i / nx - 0.5 + (a - Math.floor(a) - 0.5) * 0.17 * e) * w, (j / nz - 0.5 + (b - Math.floor(b) - 0.5) * 0.14 * e) * d]; };
  const pos = [], idx = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    if ((i * 7 + j * 3 + seed) % 11 === 0) continue;
    const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)], cx = q.reduce((s, p) => s + p[0], 0) / 4, cz = q.reduce((s, p) => s + p[1], 0) / 4, b = pos.length / 3, lift = ((i * 5 + j * 2 + seed) % 4) * 0.0025;
    for (const [k, h] of [[0.95, 0], [0.93, t + 0.004 + lift], [0.6, t]]) q.forEach(([px, pz], n) => pos.push(cx + (px - cx) * k, h + (h ? (n % 2) * 0.002 : 0), cz + (pz - cz) * k));
    for (let r = 0; r < 2; r++) for (let n = 0; n < 4; n++) { const a = b + r * 4 + n, c = b + r * 4 + (n + 1) % 4; idx.push(a, c, a + 4, c, c + 4, a + 4); }
    idx.push(b + 8, b + 9, b + 10, b + 8, b + 10, b + 11);
  }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.setIndex([...Array(g.attributes.position.count).keys()]);
  L.add(mat, g, x, y, z);
}

/* ------------------------------------------------------------------------ 7 */

/**
 * THE ACID STAND, in the pickling hall. The hall's line of vats is behind the plate (`grand/interior.js`). To the left, on a stillage, what is waiting
 * to be emptied: carboys, jugs and the drums that were left. To the right, plates out of the bath hang from a trestle over a lead-lined tray: two
 * with their scale still on, two that went in as far as the line across them.
 */
export function buildAcidStand(w) {
  const h = start(w, 'site-7', 'acid-stand');
  const { k, G, L, M, S, g } = h;
  rack(h, -5.5, -3.1, -0.55, {
    depth: 0.7, top: 2.35, shelves: [0.32, 1.2, 2.0], bay: 1.2,
    load: (x, y, z, i, j) => {
      const rnd = G.rand(i * 17 + j * 5 + 3);
      if (j === 0) for (const dx of [-0.29, 0.3]) carboy(h, x + dx, y, z, 0.88);
      else if (j === 1) for (const [dx, t] of [[-0.4, 1], [-0.12, 2.2], [0.16, 0.3], [0.42, 1.7]]) G.piece(g, 'jug', x + dx, y, z + (rnd() - 0.5) * 0.16, { ry: t + i, tint: G.shade(rnd) });
      else for (let n = 0; n < 4; n++) bottle(h, x - 0.42 + n * 0.28, y, z + (rnd() - 0.5) * 0.2, 0.26 + rnd() * 0.1, n % 3 ? M.glassDark : M.paint2);
    }
  });
  // The drums on their dunnage: the ones the hauler wants emptied. One has wept down its side.
  for (const dz of [0.42, 0.86]) L.board(2.1, 0.1, 0.12, -4.35, 0.05, dz, { grain: 'x', c: 0.008 });
  for (const [x, t] of [[-5.05, TINT.green], [-4.35, TINT.rust], [-3.65, TINT.blue]]) drum(h, x, 0.64, t, 0.1);
  h.solid(-4.35, 0.64, 1.05, 0.32);
  G.piece(g, 'bucket', -2.98, 0, 0.75, { ry: 0.7, scale: 0.82 });
  L.at(-3.55, 0.007, 1.3, () => L.spill(M.spillDark, 0.34, 3, { long: 1.4 }));

  // THE TRESTLE: angle legs bolted to feet through gussets, a pipe across them, a hook in it for every plate.
  const z = -0.4, xs = [2.98, 4.52], top = 2.02;
  for (const x of xs) {
    for (const s of [-1, 1]) {
      const a = [x, 0.03, z + s * 0.46], b = [x, top - 0.09, z + s * 0.045];
      k.bar(g, a, b, 0.05, M.darkSteel); L.slab(M.darkSteel, 0.13, 0.014, 0.15, x, 0.007, z + s * 0.47, 0.003); for (const q of [-1, 1]) L.lathe(S.iron, [[0.011, 0], [0.011, 0.012], [0, 0.013]], x + q * 0.043, 0.014, z + s * 0.5, { n: 6 });
    }
    L.slab(M.darkSteel, 0.036, 0.05, 0.62, x, 0.62, z, 0.004); L.slab(M.darkSteel, 0.012, 0.17, 0.2, x + 0.034, top - 0.1, z, 0.003);
    for (const [y, q] of [[top - 0.05, 0], [top - 0.15, -0.05], [top - 0.15, 0.05]]) L.lathe(S.iron, [[0.012, 0], [0.012, 0.01], [0, 0.011]], x + 0.04, y, z + q, { n: 6, rot: [0, 0, -H] });
  }
  L.rod(M.steel, [xs[0] - 0.12, top, z], [xs[1] + 0.12, top, z], 0.034, 16); for (const q of [-1, 1]) L.lathe(M.darkSteel, L.soft([[0, 0], [0.041, 0], [0.041, 0.03], [0.03, 0.036]], 0.004), q < 0 ? xs[0] - 0.12 : xs[1] + 0.12, top, z, { n: 14, rot: [0, 0, -q * H] });
  [[3.28, 0.05, 0], [3.58, -0.07, 0], [3.9, 0.04, 1], [4.22, -0.05, 1]].forEach(([x, turn, clean], i) => {
    const y1 = 1.68 - (i % 2) * 0.06, W = 0.25, ht = 0.98;
    // Drawn over the pipe, down, and through the plate's own hole.
    L.bent(S.iron, [[x, top - 0.02, z + 0.04], [x, top + 0.028, z + 0.03], [x, top + 0.042, z], [x, top + 0.02, z - 0.038], [x, top - 0.07, z - 0.03], [x, y1 + 0.05, z - 0.004], [x, y1 - 0.04, z - 0.016], [x, y1 - 0.062, z], [x, y1 - 0.045, z + 0.018]], 0.0065, 7, 34);
    L.at(x, 0, z, { ry: turn }, () => {
      const cut = clean ? 0.3 : ht;
      L.slab(M.rusted, W, cut, 0.013, 0, y1 - cut / 2, 0, 0.0035);
      if (clean) { L.slab(M.ingot, W - 0.002, ht - cut, 0.0105, 0, y1 - cut - (ht - cut) / 2, 0, 0.003); for (let q = 0; q < 9; q++) L.slab(M.rusted, 0.032, 0.02 + ((q * 7) % 5) * 0.011, 0.0118, -W / 2 + 0.014 + q * 0.0277, y1 - cut - 0.01, 0, 0.003); }   // eaten back unevenly along the line
      L.lathe(S.ink, [[0.017, 0], [0, 0.0004]], 0, y1 - 0.045, 0.0068, { n: 14, rot: [H, 0, 0] });
    });
  });
  // The tray: sheet lead dressed over a timber frame, its rim folded, a tide mark of salts round the liquor and drips running to it.
  const tx = 3.75, tw = 1.2, td = 0.64, y0 = 0.15, y1 = 0.42;
  for (const q of [-0.42, 0.42]) L.board(0.09, 0.15, 0.6, tx + q, 0.075, z, { grain: 'z', c: 0.008 });
  L.slab(M.oldIron, tw - 0.12, 0.02, td - 0.12, tx, y0 + 0.01, z, 0.004);
  for (const s of [-1, 1]) {
    L.slab(M.oldIron, tw - 0.02, y1 - y0 + 0.02, 0.014, tx, (y0 + y1) / 2, z + s * (td / 2 - 0.035), 0.004, [s * 0.16, 0, 0]); L.slab(M.oldIron, 0.014, y1 - y0 + 0.02, td - 0.06, tx + s * (tw / 2 - 0.035), (y0 + y1) / 2, z, 0.004, [0, 0, -s * 0.16]);
    L.rod(M.oldIron, [tx - tw / 2 + 0.01, y1, z + s * (td / 2 - 0.012)], [tx + tw / 2 - 0.01, y1, z + s * (td / 2 - 0.012)], 0.015, 9); L.rod(M.oldIron, [tx + s * (tw / 2 - 0.012), y1, z - td / 2 + 0.012], [tx + s * (tw / 2 - 0.012), y1, z + td / 2 - 0.012], 0.015, 9);
    for (const e of [-1, 1]) { L.ball(M.oldIron, 0.02, tx + s * (tw / 2 - 0.012), y1, z + e * (td / 2 - 0.012)); L.bent(M.oldIron, [[tx + s * (tw / 2 - 0.008), y1 - 0.03, z + e * 0.07], [tx + s * (tw / 2 + 0.05), y1 - 0.02, z + e * 0.06], [tx + s * (tw / 2 + 0.055), y1 - 0.02, z]], 0.008, 7, 10); }
  }
  k.box(g, [tw - 0.13, 0.01, td - 0.13], M.acid, [tx, y0 + 0.13, z], null, false);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) if ((i * 5 + s) % 7) L.slab(M.lime, 0.09 + (i % 3) * 0.02, 0.007 + (i * 7 % 4) * 0.004, 0.006, tx - 0.47 + i * 0.118, y0 + 0.143 + (i % 2) * 0.004, z + s * (td / 2 - 0.063), 0.002, [s * 0.16, 0, 0]);
  L.at(tx - 0.5, 0.007, z + 0.62, () => L.spill(M.spillDark, 0.2, 8, { long: 1.7, drops: 12 })); L.at(tx + 0.45, 0.007, z + 0.5, () => L.spill(M.spillDark, 0.11, 5));
  h.solid(tx, z, 0.86, 0.5);
  // What the men use here: long tongs on the trestle's foot rail, a jug of soda to kill a splash, the rag.
  L.bent(S.iron, [[4.56, 0.02, z + 0.62], [4.6, 0.7, z + 0.3], [4.6, 1.24, z + 0.09]], 0.009, 7, 12); L.bent(S.iron, [[4.62, 0.02, z + 0.6], [4.61, 0.7, z + 0.32], [4.64, 1.22, z + 0.1]], 0.009, 7, 12);
  G.piece(g, 'jug', 2.86, 0, z + 0.72, { ry: 1.1 }); L.at(3.35, y1 + 0.012, z + td / 2 - 0.012, () => L.hung(M.cloth, 0.24, 0.2, 0.12, 3));
  return finish(h);
}

/* ------------------------------------------------------------------------ 8 */

/**
 * THE FILTER HOUSE. The washings of the works are made to drop their metal here: a settling vessel, its slurry pumped to a filter press that keeps
 * the blue solid and lets the liquid through its cocks into a trough and a tank; the solid is dried in trays. A tall glass beside the press shows a
 * sample settled: solid at the foot, liquid over it.
 */
export function buildFilterHouse(w) {
  const h = start(w, 'site-11', 'filter-house');
  const { k, G, L, M, S, g, room } = h;
  vessel(h, -4.25, -2.35, { r: 1.2, y0: 1.75, body: 1.7, mat: M.shell, cone: 1.1 });
  L.at(-4.3, 0.007, -1.2, () => L.spill(M.spillBlue, 0.42, 4, { long: 1.5, drops: 14 }));

  // THE PRESS: two ribbed iron heads on spread feet, two bars between them, forty-odd plates and frames hung on the bars by their lugs with the cloths
  // hanging out between them, and the screw that closes them.
  const pz = -2.75, py = 1.2, xa = -1.55, xb = 2.35;
  const head = (x, d, face) => {
    L.slab(M.oldIron, d, 1.12, 1.0, x, py, pz, 0.03); for (const y of [-0.36, 0, 0.36]) L.slab(M.oldIron, 0.07, 0.07, 0.92, x + face * (d / 2 + 0.03), py + y, pz, 0.016); for (const q of [-0.3, 0.3]) L.slab(M.oldIron, 0.06, 1.0, 0.06, x + face * (d / 2 + 0.025), py, pz + q, 0.014);
    L.lathe(M.oldIron, L.soft([[0.2, 0], [0.2, 0.05], [0.13, 0.075], [0.13, 0.11], [0, 0.11]], 0.014), x + face * d / 2, py, pz, { n: 24, rot: [0, 0, -face * H] });
    for (const s of [-1, 1]) {
      L.bent(M.oldIron, [[x, 0.72, pz + s * 0.36], [x, 0.4, pz + s * 0.38], [x, 0.16, pz + s * 0.44], [x, 0.04, pz + s * 0.5]], 0.085, 10, 14); L.slab(M.oldIron, d + 0.16, 0.05, 0.3, x, 0.025, pz + s * 0.46, 0.01); for (const q of [-1, 1]) L.lathe(S.iron, [[0.022, 0], [0.022, 0.024], [0, 0.026]], x + q * (d / 2 + 0.03), 0.05, pz + s * 0.52, { n: 6 });
      L.slab(M.oldIron, d + 0.02, 0.19, 0.16, x, py + 0.12, pz + s * 0.55, 0.03); L.lathe(M.darkSteel, L.soft([[0.045, 0], [0.085, 0], [0.085, 0.045], [0.055, 0.05]], 0.006), x + face * (d / 2 + 0.01), py + 0.12, pz + s * 0.56, { n: 6, rot: [0, 0, -face * H] });
    }
  };
  head(xa, 0.2, -1); head(xb + 0.2, 0.16, 1); head(xb + 1.15, 0.18, 1);
  for (const s of [-1, 1]) L.rod(M.steel, [xa - 0.13, py + 0.12, pz + s * 0.56], [xb + 1.28, py + 0.12, pz + s * 0.56], 0.042, 16);
  const N = 26, step = (xb - xa - 0.2) / N;
  for (let i = 0; i < N; i++) {
    const x = xa + 0.12 + (i + 0.5) * step, frame = i % 2, sag = Math.sin(i * 5.3) * 0.006, t = step * 0.84;
    if (frame) { for (const s of [-1, 1]) { L.board(t, 0.09, 0.9, x, py - 0.02 + sag + s * 0.41, pz, { grain: 'z', c: 0.008 }); L.board(t, 0.74, 0.09, x, py - 0.02 + sag, pz + s * 0.405, { grain: 'y', c: 0.008 }); } L.slab(M.cake, t * 0.96, 0.72, 0.7, x, py - 0.02 + sag, pz, 0.004); } else L.slab(i % 6 ? M.paintGreen : M.oldIron, t, 0.93, 0.92, x, py - 0.02 + sag, pz, 0.012);
    for (const s of [-1, 1]) { L.slab(M.darkSteel, t * 0.7, 0.055, 0.17, x, py + 0.185 + sag, pz + s * 0.525, 0.008); L.slab(M.darkSteel, t * 0.7, 0.12, 0.035, x, py + 0.13 + sag, pz + s * 0.475, 0.006); }
    if (i % 4 === 0) L.bent(S.iron, [[x, py + 0.2 + sag, pz + 0.6], [x, py + 0.27 + sag, pz + 0.64], [x, py + 0.2 + sag, pz + 0.68], [x, py + 0.13 + sag, pz + 0.64]], 0.006, 5, 10);
    // The cloth's edge hanging out of the joint, stiff with dried solid.
    if (i % 2) { const q = new THREE.PlaneGeometry(0.88, 0.13 + (i % 5) * 0.02, 12, 3), p = q.attributes.position; for (let n = 0; n < p.count; n++) p.setZ(n, Math.sin(p.getX(n) * 21 + i) * 0.006 * (0.5 - p.getY(n) * 5)); q.computeVertexNormals(); q.rotateY(H); L.add(M.cloth, q, x + step * 0.46, py - 0.52 - (i % 5) * 0.01, pz); continue; }
    L.rod(S.brass, [x, 0.84, pz + 0.45], [x, 0.84, pz + 0.56], 0.013, 10); L.lathe(S.brass, L.soft([[0, 0], [0.018, 0], [0.018, 0.034], [0.008, 0.04], [0.008, 0.052]], 0.002), x, 0.822, pz + 0.555, { n: 10 }); L.bent(S.brass, [[x, 0.84, pz + 0.56], [x, 0.838, pz + 0.6], [x, 0.79, pz + 0.61]], 0.01, 8, 8); L.slab(S.brass, i % 6 ? 0.007 : 0.05, 0.006, i % 6 ? 0.05 : 0.007, x, 0.877, pz + 0.555, 0.0015);   // each plate's own cock, over the trough
    if (i % 3 === 0) L.slab(M.cake, 0.012, 0.12 + (i % 4) * 0.05, 0.004, x + 0.01, 0.76 + (i % 4) * 0.02, pz + 0.463, 0.0015);
  }
  L.rod(M.steel, [xb + 0.3, py, pz], [xb + 1.74, py, pz], 0.052, 18); for (let i = 0; i < 26; i++) L.ring(M.steel, 0.052, 0.0085, xb + 0.42 + i * 0.024, py, pz, [0, H, 0.05]);
  L.lathe(S.brass, L.soft([[0.06, -0.13], [0.12, -0.13], [0.12, -0.09], [0.1, -0.08], [0.1, 0.08], [0.12, 0.09], [0.12, 0.13], [0.06, 0.13]], 0.008), xb + 1.38, py, pz, { n: 24, rot: [0, 0, H] });
  // The capstan that turns the screw: a cast rim on five curved spokes.
  L.at(xb + 1.74, py, pz, { rot: [0, H, 0] }, () => { L.ring(M.oldIron, 0.42, 0.026, 0, 0, 0, [0, 0, 0], Math.PI * 2, 40); L.lathe(M.oldIron, L.soft([[0, -0.07], [0.075, -0.07], [0.075, 0.07], [0.04, 0.085], [0, 0.085]], 0.01), 0, 0, 0, { n: 20, rot: [H, 0, 0] }); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4; L.bent(M.oldIron, [[Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0], [Math.cos(a + 0.2) * 0.22, Math.sin(a + 0.2) * 0.22, 0], [Math.cos(a) * 0.41, Math.sin(a) * 0.41, 0]], 0.019, 8, 10); } L.rod(M.steel, [0.3, 0.3, 0.02], [0.3, 0.3, 0.17], 0.016, 10); });
  // The trough under the cocks and its fall into the tank: riveted iron, a film of blue left where the level has stood.
  const tz = pz + 0.62;
  L.lathe(M.oldIron, [[0.001, 0], [0.001, 0.0001]], 0, 0.6, tz);
  { const n = 10, pos = [], idx = [], nor = [], uv = []; for (const inn of [0, 1]) for (const x of [-1.52, 2.5]) for (let i = 0; i <= n; i++) { const a = Math.PI * (1 + i / n), r = inn ? 0.128 : 0.14; pos.push(x, 0.74 + Math.sin(a) * r, tz + Math.cos(a) * r); nor.push(0, Math.sin(a) * (inn ? -1 : 1), Math.cos(a) * (inn ? -1 : 1)); uv.push(x, a * r); } for (const inn of [0, 1]) for (let i = 0; i < n; i++) { const a = inn * 2 * (n + 1) + i, b = a + n + 1; if (inn) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(idx); L.add(M.oldIron, q); }
  for (const s of [-1, 1]) L.rod(M.oldIron, [-1.53, 0.742, tz + s * 0.137], [2.51, 0.742, tz + s * 0.137], 0.011, 8);
  for (const x of [-1.52, 2.5]) L.lathe(M.oldIron, [[0.139, -0.004], [0.139, 0.004], [0, 0.004]], x, 0.74, tz, { n: 20, rot: [0, 0, H] });
  k.box(g, [3.98, 0.006, 0.19], M.rinse, [0.49, 0.655, tz], null, false); for (const s of [-1, 1]) L.slab(M.cake, 3.9, 0.014, 0.004, 0.49, 0.668, tz + s * 0.104, 0.001, [s * 0.62, 0, 0]);
  for (const x of [-1.25, 0.5, 2.25]) { for (const s of [-1, 1]) k.bar(g, [x, 0.012, tz + s * 0.17], [x, 0.66, tz + s * 0.13], 0.035, M.darkSteel); L.slab(M.darkSteel, 0.035, 0.008, 0.42, x, 0.006, tz, 0.002); L.slab(M.darkSteel, 0.03, 0.03, 0.26, x, 0.585, tz, 0.003); }
  G.run(g, [[2.5, 0.66, tz], [4.75, 0.62, tz], [4.75, 0.62, -2.6], [5.1, 0.62, -2.6]], 0.05, M.oldIron);
  for (const [x, dz, r, s] of [[-0.8, 0.34, 0.2, 2], [0.7, 0.3, 0.3, 6], [1.9, 0.42, 0.16, 9]]) L.at(x, 0.007, tz + dz, () => L.spill(M.spillBlue, r, s, { long: 1.8, drops: 10 }));
  h.solid(0.9, pz + 0.1, 3.3, 0.75);
  tank(h, 5.05, room.x1 - 0.15, room.z0 + 0.15, -1.75, { mat: M.concrete, liquid: M.rinse, rim: 1.05, level: 0.72 });
  // Where the tank's level has stood, and where it has slopped down its face.
  for (const [x, t, q] of [[5.75, 0.09, 3], [6.05, 0.06, 5], [6.95, 0.1, 9]]) L.at(x, 1.0 - t * 3.6, -1.742, { rot: [H, H, 0] }, () => L.spill(M.spillBlue, t, q, { long: 3.4, drops: 0 }));

  // Slurry from the settler's foot through a pump to the fixed head: a volute on its bed, bolted to the motor through a guarded coupling.
  G.run(g, [[-4.25, 0.5, -2.35], [-4.25, 0.32, -2.35], [-2.75, 0.32, -2.35], [-2.75, 0.32, -2.75]], 0.06, M.rusted);
  L.slab(M.concrete, 0.82, 0.12, 0.56, -2.42, 0.06, -2.95, 0.012); L.slab(M.oldIron, 0.74, 0.03, 0.4, -2.4, 0.135, -2.95, 0.006);
  L.at(-2.6, 0.38, -2.95, { rot: [0, 0, H] }, () => { L.lathe(M.paintGreen, L.soft([[0, -0.09], [0.13, -0.09], [0.2, -0.07], [0.225, 0], [0.2, 0.07], [0.12, 0.09], [0.07, 0.13], [0, 0.13]], 0.03), 0, 0, 0, { n: 30 }); L.lathe(M.oldIron, L.soft([[0.15, -0.1], [0.24, -0.1], [0.24, -0.08], [0.15, -0.08]], 0.004), 0, 0.09, 0, { n: 28 }); for (let i = 0; i < 8; i++) L.lathe(S.iron, [[0.012, 0], [0.012, 0.012], [0, 0.013]], Math.cos(i * Math.PI / 4) * 0.215, 0.01, Math.sin(i * Math.PI / 4) * 0.215, { n: 6 }); });
  for (const s of [-1, 1]) L.slab(M.oldIron, 0.12, 0.22, 0.03, -2.6, 0.24, -2.95 + s * 0.12, 0.008);
  L.lathe(M.oldIron, L.soft([[0, -0.2], [0.1, -0.2], [0.13, -0.16], [0.135, 0.14], [0.11, 0.18], [0, 0.18]], 0.02), -2.18, 0.36, -2.95, { n: 26, rot: [0, 0, H] }); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; L.slab(M.oldIron, 0.28, 0.022, 0.007, -2.18, 0.36 + Math.sin(a) * 0.142, -2.95 + Math.cos(a) * 0.142, 0.002, [-a + H, 0, 0]); } L.slab(M.oldIron, 0.24, 0.1, 0.24, -2.18, 0.2, -2.95, 0.012);
  G.run(g, [[-2.6, 0.56, -2.95], [-2.6, py, -2.95], [xa - 0.1, py, -2.95]], 0.05, M.rusted);
  L.rod(S.brass, [-2.6, py + 0.04, -2.95], [-2.6, py + 0.13, -2.92], 0.009); L.at(-2.6, py + 0.19, -2.9, () => L.dial(0.068, { needle: 0.4 }));

  // The sample glass on its stand: solid at the foot, liquid over it.
  const sx = 3.35, sz = -1.72;
  L.board(0.44, 0.035, 0.44, sx, 0.95, sz, { grain: 'x', c: 0.007 }); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { k.bar(g, [sx + a * 0.2, 0, sz + b * 0.2], [sx + a * 0.17, 0.935, sz + b * 0.17], 0.036, M.timber); } for (const s of [-1, 1]) { L.board(0.36, 0.05, 0.02, sx, 0.4, sz + s * 0.19, { grain: 'x' }); L.board(0.02, 0.05, 0.36, sx + s * 0.19, 0.46, sz, { grain: 'z' }); }
  L.at(sx, 0.968, sz, () => {
    L.lathe(S.glass, L.soft([[0.001, 0], [0.165, 0], [0.17, 0.014], [0.11, 0.03], [0.122, 0.06], [0.122, 0.84], [0.142, 0.865], [0.142, 0.875]], 0.014), 0, 0, 0, { n: 34 }); L.ring(S.glass, 0.14, 0.006, 0, 0.875, 0, [H, 0, 0], Math.PI * 2, 34);
    L.lathe(M.cake, [[0, 0.036], [0.1, 0.036], [0.117, 0.06], [0.117, 0.235], [0.09, 0.246], [0.045, 0.24], [0, 0.25]], 0, 0, 0, { n: 30 }); L.lathe(M.liquor, [[0.117, 0.238], [0.117, 0.74], [0, 0.741]], 0, 0, 0, { n: 30 }); L.scale(0.122, 0.1, 0.78, 34, { t: 0.0018 }); L.label(0.122, 0.62, 0.07, { wide: 0.8, ry: 0.9 });
  });
  h.solid(sx, sz, 0.24, 0.24);

  // The drying trolleys down the left wall: trays of the solid, still damp low down and cracked dry at the top.
  for (const [n, z] of [1.3, 2.95, 4.6].entries()) {
    const x = room.x0 + 0.62;
    for (const a of [-0.43, 0.43]) for (const b of [-0.62, 0.62]) {
      L.slab(M.steel, 0.038, 1.72, 0.005, x + a, 1.02, z + b, 0.001); L.slab(M.steel, 0.005, 1.72, 0.038, x + a + Math.sign(a) * 0.017, 1.02, z + b - Math.sign(b) * 0.017, 0.001);
      L.lathe(M.rubber, L.soft([[0, -0.018], [0.05, -0.018], [0.062, -0.01], [0.062, 0.01], [0.05, 0.018], [0, 0.018]], 0.006), x + a, 0.062, z + b, { n: 18, rot: [0, 0, H] }); for (const s of [-1, 1]) L.slab(M.steel, 0.004, 0.11, 0.034, x + a + s * 0.026, 0.1, z + b, 0.001); L.slab(M.steel, 0.066, 0.006, 0.06, x + a, 0.157, z + b, 0.001);
    }
    for (const b of [-1, 1]) L.slab(M.steel, 0.86, 0.03, 0.005, x, 1.86, z + b * 0.62, 0.001);
    L.bent(M.steel, [[x - 0.4, 1.5, z + 0.625], [x - 0.4, 1.5, z + 0.72], [x + 0.4, 1.5, z + 0.72], [x + 0.4, 1.5, z + 0.625]], 0.013, 8, 26);
    for (let i = 0; i < 7; i++) {
      const y = 0.26 + i * 0.235, out = (i * 7 + n * 5) % 6 === 2 ? 0.07 : 0;
      for (const b of [-1, 1]) L.slab(M.steel, 0.86, 0.024, 0.02, x, y - 0.014, z + b * 0.603, 0.002);
      L.slab(M.steel, 0.84, 0.004, 1.17, x + out, y + 0.002, z, 0.001); for (const s of [-1, 1]) { L.slab(M.steel, 0.84, 0.04, 0.004, x + out, y + 0.02, z + s * 0.588, 0.001, [s * 0.12, 0, 0]); L.slab(M.steel, 0.004, 0.04, 1.17, x + out + s * 0.421, y + 0.02, z, 0.001, [0, 0, -s * 0.12]); }
      if ((i + n) % 5 === 3) { L.at(x + out, y + 0.006, z + 0.2, () => L.spill(M.spillBlue, 0.17, i + n, { drops: 9 })); continue; }
      if (i < 4) bed(L, M.cake, 0.8, 1.13, 0.03, x + out, y + 0.005, z, i + n * 3); else cracked(L, M.cakeDry, 0.8, 1.13, 0.02, x + out, y + 0.005, z, i + n * 3);
    }
    if (n !== 1) L.at(x + 0.15, 0.007, z + 0.8, () => L.spill(M.spillBlue, 0.13, n + 11, { drops: 11 }));
    h.solid(x, z, 0.46, 0.66);
  }
  // The steam-heated drying cabinet against the front wall: sheet on an angle frame, two doors on strap hinges, louvres, a thermometer; its coil's pipe down beside it.
  const cz = room.z1 - 0.58, cx = 2.1, fz = cz - 0.5;
  L.slab(M.clad, 2.56, 2.08, 0.98, cx, 1.17, cz, 0.016); L.slab(M.darkSteel, 2.68, 0.12, 1.06, cx, 0.06, cz, 0.012); L.slab(M.darkSteel, 2.68, 0.06, 1.06, cx, 2.24, cz, 0.012); for (const s of [-1, 1]) L.slab(M.darkSteel, 0.06, 2.1, 0.06, cx + s * 1.27, 1.17, fz + 0.01, 0.006); L.slab(M.darkSteel, 0.05, 2.08, 0.03, cx, 1.17, fz - 0.002, 0.005);
  for (const s of [-1, 1]) {
    const dx = cx + s * 0.63;
    L.slab(M.paintGreen, 1.17, 1.88, 0.035, dx, 1.165, fz - 0.018, 0.008); for (const [ww, hh, ox, oy] of [[1.17, 0.07, 0, 0.9], [1.17, 0.07, 0, -0.9], [0.07, 1.74, 0.55, 0], [0.07, 1.74, -0.55, 0]]) L.slab(M.paintGreen, ww, hh, 0.014, dx + ox, 1.165 + oy, fz - 0.04, 0.004);
    for (let i = 0; i < 6; i++) L.slab(M.paintGreen, 0.62, 0.03, 0.02, dx, 0.42 + i * 0.045, fz - 0.045, 0.004, [0.6, 0, 0]);
    for (const y of [0.62, 1.78]) { L.slab(M.darkSteel, 0.72, 0.06, 0.01, dx + s * 0.22, y, fz - 0.052, 0.003); L.lathe(M.darkSteel, L.soft([[0, 0], [0.024, 0], [0.024, 0.13], [0, 0.13]], 0.004), dx + s * 0.6, y - 0.065, fz - 0.045, { n: 12 }); for (const q of [-0.1, 0.1, 0.3]) L.screw(S.iron, 0.012, dx + s * 0.22 + q * s, y, fz - 0.057, [-H, 0, 0]); }
    L.at(dx - s * 0.47, 1.16, fz - 0.05, { ry: Math.PI }, () => { L.slab(M.darkSteel, 0.05, 0.2, 0.008, 0, 0, 0.004, 0.002); L.bent(S.iron, [[0, 0.08, 0.008], [0, 0.07, 0.045], [0, -0.07, 0.045], [0, -0.08, 0.008]], 0.009, 8, 16); });
  }
  L.at(cx + 0.42, 1.86, fz - 0.05, { ry: Math.PI }, () => L.dial(0.075, { needle: 0.7 }));
  G.run(g, [[cx + 1.6, room.top - 0.9, room.z1 + 0.02], [cx + 1.6, room.top - 0.9, cz + 0.3], [cx + 1.6, 1.5, cz + 0.3], [cx + 1.3, 1.5, cz + 0.3]], 0.045, M.lag);
  G.wheel(g, cx + 1.6, 1.8, cz + 0.18, 0.1, 'z');
  h.solid(cx + 0.15, cz, 1.6, 0.6);
  // The washed cloths hung to dry along a pipe on the left wall, past the trolleys; by them the tub they were rinsed in.
  L.at(room.x0, 0, 7.35, { ry: H }, () => {
    for (const x of [-1.5, 1.5]) { L.slab(M.darkSteel, 0.05, 0.05, 0.34, x, 1.86, 0.17, 0.006); L.bent(M.darkSteel, [[x, 1.5, 0.012], [x, 1.66, 0.12], [x, 1.84, 0.31]], 0.012, 7, 8); } L.rod(M.steel, [-1.64, 1.9, 0.33], [1.64, 1.9, 0.33], 0.017, 12);
    for (const [i, x] of [-1.12, -0.32, 0.42, 1.14].entries()) L.at(x, 1.9, 0.33, () => L.hung(M.cloth, 0.62 + (i % 2) * 0.1, 0.95 + (i % 3) * 0.12, 0.62 + (i % 2) * 0.2, i + 2));
  });
  h.solid(room.x0 + 0.3, 7.35, 0.32, 1.65);
  const ux = room.x0 + 1.12, uz = 7.9;
  L.at(ux, 0, uz, () => { L.lathe(M.steel, L.soft([[0, 0.02], [0.33, 0.02], [0.35, 0], [0.4, 0.4], [0.42, 0.41], [0.41, 0.42], [0.385, 0.4], [0.33, 0.04], [0, 0.04]], 0.01), 0, 0, 0, { n: 34 }); L.lathe(M.rinse, [[0.365, 0.27], [0, 0.271]], 0, 0, 0, { n: 30 }); for (const s of [-1, 1]) L.bent(S.iron, [[s * 0.395, 0.34, -0.08], [s * 0.45, 0.35, -0.06], [s * 0.45, 0.35, 0.06], [s * 0.395, 0.34, 0.08]], 0.009, 7, 14); L.at(0, 0.418, 0.4, () => L.hung(M.cloth, 0.3, 0.2, 0.14, 9)); });
  h.round(ux, uz, 0.44); L.at(ux + 0.1, 0.007, uz - 0.75, () => L.spill(M.spillDark, 0.24, 13, { long: 1.5 }));
  // Dried solid goes away in casks, weighed on the platform scale by the door.
  for (const [x, z, t] of [[6.9, 8.3, 0.4], [6.05, 8.5, 2.0], [6.95, 7.45, 1.1]]) { G.piece(g, 'cask', x, 0, z, { ry: t, scale: 0.92 }); h.round(x, z, 0.36); }
  L.at(5.0, 0, 8.3, () => {
    L.slab(M.oldIron, 0.8, 0.13, 0.8, 0, 0.075, 0, 0.018); for (const a of [-1, 1]) for (const b of [-1, 1]) L.lathe(M.oldIron, L.soft([[0, -0.02], [0.05, -0.02], [0.05, 0.02], [0, 0.02]], 0.004), a * 0.41, 0.05, b * 0.28, { n: 16, rot: [0, 0, H] });
    L.slab(M.oldIron, 0.1, 1.18, 0.07, 0, 0.72, 0.43, 0.014); L.slab(M.oldIron, 0.16, 0.05, 0.12, 0, 1.33, 0.43, 0.01); L.slab(S.brass, 0.74, 0.026, 0.008, 0.06, 1.42, 0.43, 0.002); for (let i = 0; i < 24; i++) L.slab(S.ink, 0.0016, i % 4 ? 0.007 : 0.013, 0.0006, -0.24 + i * 0.026, 1.422, 0.4255, 0);
    L.lathe(S.brass, L.soft([[0, -0.03], [0.034, -0.03], [0.034, 0.03], [0, 0.03]], 0.004), -0.12, 1.415, 0.43, { n: 16, rot: [0, 0, H] }); L.rod(S.iron, [0.4, 1.42, 0.43], [0.4, 1.2, 0.43], 0.005); for (let i = 0; i < 3; i++) L.lathe(M.oldIron, L.soft([[0, 0], [0.055, 0], [0.055, 0.026], [0, 0.026]], 0.005), 0.4, 1.13 + i * 0.027, 0.43, { n: 18 });
  });
  k.box(g, [0.72, 0.02, 0.72], M.deckPlate, [5.0, 0.15, 8.3]);
  G.piece(g, 'bucket', 5.0, 0.16, 8.26, { ry: 0.6 }); L.lathe(M.cakeDry, [[0.22, 0.36], [0.16, 0.41], [0.07, 0.45], [0, 0.46]], 5.0, 0, 8.26, { n: 15 });
  h.solid(5.0, 8.4, 0.45, 0.5); L.at(5.7, 0.007, 7.5, () => L.spill(M.spillBlue, 0.12, 17, { drops: 15 }));
  // The washings come in along the roof and drop into the settler.
  G.run(g, [[room.x0 - 0.02, 4.95, -2.9], [-4.25, 4.95, -2.9], [-4.25, 4.95, -2.35], [-4.25, 3.78, -2.35]], 0.09, M.lag);
  h.hang(-3.4, 3.4, 4.3);
  h.hang(4.9, 5.6, 4.3);
  return finish(h);
}

/* ------------------------------------------------------------------------ 9 */

/**
 * THE LABORATORY. What a powder is made of is found here: it is burned or stripped in a tube over a row of burners, what comes off is caught in weighed
 * glass bulbs, and everything is weighed on the balance in its case. A muffle furnace and a fume cupboard stand in the back corners, a sink and its
 * draining board down the right wall, the chemist's desk by the front.
 */
export function buildLaboratory(w) {
  const h = start(w, 'site-10', 'works-laboratory');
  const { k, G, L, M, S, g, room } = h;
  const zb = room.z0 + 0.02, T = 0.93, x0 = -3.55, x1 = 3.1, bz = zb + 0.33;

  // The long bench: a stone top on a run of cupboards and drawers, a tiled back, two shelves of reagents over it on the piers, clear of the windows.
  L.cupboards(x0, x1, zb, { d: 0.64, bays: 10, stone: M.stone });
  L.slab(S.bisque, x1 - x0, 0.36, 0.008, (x0 + x1) / 2, T + 0.18, zb - 0.012, 0); L.tiles(M.tile, x0, x1, T, T + 0.3, zb - 0.008, { seed: 5 }); L.board(x1 - x0, 0.03, 0.03, (x0 + x1) / 2, T + 0.317, zb + 0.004, { grain: 'x' });
  for (const [a, b] of [[-3.0, -0.98], [0.98, 3.0]]) for (const [y, s] of [[1.72, 0.3], [2.16, 0.26]]) {
    L.shelf(a, b, y, zb - 0.01, 0.23);
    const rnd = G.rand(y * 100 + a * 10);
    for (let x = a + 0.12; x < b - 0.08; x += 0.15 + rnd() * 0.06) if (rnd() > 0.13) bottle(h, x, y, zb + 0.09 + rnd() * 0.05, s * (0.72 + rnd() * 0.3), rnd() < 0.42 ? M.glassDark : rnd() < 0.66 ? M.glass : M.paint2);
  }
  // THE TUBE FURNACE: cast end frames, two iron rails, firebrick covers leaning over the tube, a gas main under it with a cock to each burner.
  const ty = T + 0.27, tz = bz + 0.02, ta = -1.9, tb = 0.9, tm = (ta + tb) / 2;
  for (const x of [ta + 0.08, tm, tb - 0.08]) {
    for (const s of [-1, 1]) L.bent(S.iron, [[x, T + 0.008, tz + s * 0.135], [x, T + 0.09, tz + s * 0.1], [x, ty - 0.05, tz + s * 0.075], [x, ty + 0.05, tz + s * 0.095]], 0.009, 7, 14); L.slab(S.iron, 0.03, 0.012, 0.31, x, T + 0.006, tz, 0.003); L.bent(S.iron, [[x, ty - 0.045, tz - 0.075], [x, ty - 0.028, tz], [x, ty - 0.045, tz + 0.075]], 0.008, 7, 8);
  }
  for (const s of [-1, 1]) { L.slab(S.iron, tb - ta, 0.026, 0.004, tm, ty - 0.035, tz + s * 0.082, 0.001); L.slab(S.iron, tb - ta, 0.004, 0.022, tm, ty - 0.047, tz + s * 0.072, 0.001); }
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { if (s > 0 && (i === 3 || i === 4 || i === 6)) continue; L.slab(M.fireclay, 0.284, 0.11, 0.016, ta + 0.16 + i * 0.31, ty + 0.018 + (i % 3) * 0.002, tz + s * 0.062, 0.004, [s * -0.42, 0, 0]); }
  L.rod(S.glass, [ta - 0.35, ty, tz], [tb + 0.3, ty, tz], 0.0125, 18); L.rod(S.black, [-0.35, ty - 0.001, tz], [0.65, ty - 0.001, tz], 0.0105, 12); for (const x of [-0.37, 0.67]) L.rod(S.sheet, [x - 0.018, ty, tz], [x + 0.018, ty, tz], 0.0108, 10);
  L.at(-1.1, ty - 0.0095, tz, () => { L.slab(S.china, 0.09, 0.004, 0.012, 0, 0.002, 0, 0.001); for (const s of [-1, 1]) L.slab(S.china, 0.09, 0.008, 0.0015, 0, 0.005, s * 0.0062, 0.0005); L.slab(M.ore, 0.075, 0.004, 0.0095, 0, 0.0055, 0, 0.0015); });   // the powder in its boat
  L.rod(S.brass, [ta - 0.02, T + 0.03, tz], [tb + 0.05, T + 0.03, tz], 0.0115, 12); L.lathe(S.brass, L.soft([[0, 0], [0.016, 0], [0.016, 0.02], [0, 0.022]], 0.003), tb + 0.05, T + 0.03, tz, { n: 12, rot: [0, 0, -H] }); for (const x of [ta + 0.2, tm + 0.1, tb - 0.2]) L.slab(S.iron, 0.022, 0.022, 0.05, x, T + 0.011, tz, 0.003);
  for (let i = 0; i < 16; i++) { const x = ta + 0.17 + i * 0.165; L.lathe(S.brass, [[0.0055, 0.008], [0.0055, 0.04], [0.0085, 0.046], [0.0085, 0.075], [0.0062, 0.08], [0.0062, 0.142], [0.0082, 0.147], [0.0082, 0.15], [0.0055, 0.15]], x, T + 0.03, tz, { n: 12 }); L.slab(S.brass, i > 5 && i < 13 ? 0.004 : 0.026, 0.0035, 0.006, x, T + 0.03, tz + 0.03, 0.001); L.rod(S.brass, [x, T + 0.03, tz + 0.006], [x, T + 0.03, tz + 0.034], 0.0035, 7); }
  for (const x of [ta - 0.35, tb + 0.3]) L.lathe(S.cork, [[0.0115, -0.012], [0.0145, 0.016], [0, 0.017]], x, ty, tz, { n: 14, rot: [0, 0, x > 0 ? -H : H] });
  L.at(-2.32, T, bz - 0.17, () => L.gasTap({ open: true })); L.bent(S.gum, [[-2.245, T + 0.06, bz - 0.17], [-2.16, T + 0.035, bz - 0.16], [-2.12, T + 0.012, bz - 0.06], [-2.02, T + 0.012, tz + 0.01], [ta - 0.02, T + 0.03, tz]], 0.0085, 9, 34);
  // The bulbs, hung on a stand: white grains in one, brown in the other, joined glass to glass; the last tube bubbles through a wash bottle.
  L.at(1.45, T, tz - 0.05, () => L.stand(0.46, { w: 0.12, d: 0.16 })); L.at(2.05, T, tz - 0.05, () => L.stand(0.46, { w: 0.12, d: 0.16 })); L.rod(S.nickel, [1.4, T + 0.4, tz - 0.05], [2.1, T + 0.4, tz - 0.05], 0.0045, 8);
  for (const [x, of] of [[1.6, S.white], [1.9, S.rust]]) { L.at(x, T + 0.13, tz, () => L.uTube(0.19, { of, r: 0.014, gap: 0.042 })); L.bent(S.nickel, [[x - 0.042, T + 0.3, tz], [x - 0.03, T + 0.37, tz - 0.02], [x, T + 0.405, tz - 0.05], [x + 0.03, T + 0.37, tz - 0.02], [x + 0.042, T + 0.3, tz]], 0.0014, 5, 18); }
  L.bent(S.glass, [[tb + 0.31, ty, tz], [1.36, ty, tz], [1.46, ty + 0.03, tz], [1.525, T + 0.286, tz]], 0.0042, 8, 26); L.bent(S.gum, [[1.672, T + 0.286, tz], [1.75, T + 0.3, tz], [1.828, T + 0.286, tz]], 0.0052, 8, 12); L.bent(S.glass, [[1.972, T + 0.286, tz], [2.12, T + 0.29, tz], [2.3, T + 0.33, tz], [2.42, T + 0.3, tz], [2.44, T + 0.22, tz], [2.44, T + 0.05, tz]], 0.0042, 8, 34);
  L.at(2.45, T, tz, () => { L.open('conical', 0.2, { of: S.water, level: 0.45, marks: false }); L.lathe(S.gum, [[0.022, 0.188], [0.027, 0.212], [0, 0.213]], 0, 0, 0, { n: 14 }); });
  // What the morning's work has left out.
  L.at(-2.72, T, bz + 0.05, () => { L.tripod(0.18); L.bunsen({ h: 0.14, hose: [[0.03, 0.014, -0.12], [0.12, 0.01, -0.17], [0.3, 0.012, -0.2], [0.33, 0.045, -0.215]] }); L.at(0, 0.183, 0, () => L.basin(0.055, { of: S.blueSalt })); });
  L.at(-3.25, T, bz + 0.12, { ry: 0.4 }, () => L.tubeRack(7, [{ of: S.pale, level: 0.4 }, { of: S.rust, level: 0.2, powder: true }, {}, { of: S.straw, level: 0.35 }, null, {}, { of: S.blue, level: 0.3 }])); L.at(-3.3, T, bz - 0.14, () => L.washBottle()); L.at(-3.06, T, bz - 0.17, () => L.cylinder(0.27, { of: S.water, level: 0.3 }));
  L.at(-2.42, T, bz + 0.24, { ry: 0.5 }, () => L.tongs()); L.at(0.35, T, bz + 0.24, { ry: -0.1 }, () => L.notebook()); L.at(-0.45, T, bz + 0.25, () => { for (const [x, of] of [[0, S.rust], [0.09, S.black], [0.18, null]]) L.at(x, 0, x * 0.1, () => L.crucible(0.042, { of, lid: !of })); });
  L.at(2.82, T, bz + 0.03, () => { L.open('beaker', 0.13, { of: S.pale, level: 0.5 }); L.rod(S.glass, [-0.03, 0.01, 0.01], [0.075, 0.2, -0.02], 0.0028, 7); }); L.at(2.72, T, bz + 0.2, { ry: 0.6 }, () => L.cloth(M.cloth, 0.2)); L.at(1.18, T, bz + 0.21, () => L.mortar(0.055, S.rust));
  for (const [x, z, r, s] of [[-2.55, 0.22, 0.05, 3], [0.05, 0.27, 0.035, 5], [2.3, 0.23, 0.06, 7], [-0.9, 0.26, 0.045, 12]]) L.at(x, T + 0.0012, bz + z, () => L.spill(s % 2 ? M.spillDark : M.spillBlue, r, s));
  // The oxygen's cylinders stand at the left end, chained to the bench; a hose from one to the tube.
  const gx = [-3.32, -3.04], gz = zb + 0.64 + 0.17;
  L.at(gx[0], 0, gz, { ry: 0.5 }, () => L.gasCylinder(M.paintBlack, { h: 1.18, band: S.china })); L.at(gx[1], 0, gz, { ry: 0.2 }, () => L.gasCylinder(M.paintGreen, { h: 1.18, reg: true, band: S.china }));
  { const y = 0.82, f = gz + 0.112; chain(L, S.iron, [-3.52, y + 0.02, gz - 0.12], [gx[0] - 0.08, y - 0.02, f - 0.02]); chain(L, S.iron, [gx[0] - 0.08, y - 0.02, f - 0.02], [gx[1] + 0.08, y - 0.03, f - 0.01]); chain(L, S.iron, [gx[1] + 0.08, y - 0.03, f - 0.01], [-2.86, y + 0.02, gz - 0.12]); }
  L.bent(S.gum, [[gx[1] + 0.074, 1.13, gz - 0.015], [-2.94, 1.02, gz - 0.02], [-2.8, T + 0.03, bz + 0.27], [-2.5, T + 0.012, bz + 0.18], [-2.42, T + 0.05, tz + 0.04], [ta - 0.45, ty, tz], [ta - 0.36, ty, tz]], 0.0068, 8, 52);
  h.solid((x0 + x1) / 2, bz + 0.08, (x1 - x0) / 2 + 0.03, 0.7);

  // THE MUFFLE in the right corner: brick in an iron corset drawn up by tie rods, an arched mouth, the door run half up on its chain and counterweight.
  const mx = room.x1 - 0.95, mz = room.z0 + 0.95, mf = mz + 0.75;
  k.box(g, [1.56, 1.95, 1.5], M.firebrickWall, [mx, 0.975, mz]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { L.slab(M.oldIron, 0.1, 2.04, 0.014, mx + a * 0.74, 1.02, mz + b * 0.757, 0.003); L.slab(M.oldIron, 0.014, 2.04, 0.1, mx + a * 0.787, 1.02, mz + b * 0.714, 0.003); }
  for (const y of [0.62, 1.93]) { L.slab(M.oldIron, 1.6, 0.08, 0.014, mx, y, mf + 0.02, 0.003); L.slab(M.oldIron, 0.014, 0.08, 1.5, mx - 0.8, y, mz, 0.003); for (const a of [-0.74, 0.74]) L.lathe(S.iron, L.soft([[0, 0], [0.026, 0], [0.026, 0.02], [0.012, 0.022], [0.012, 0.05], [0, 0.05]], 0.002), mx + a, y, mf + 0.026, { n: 6, rot: [H, 0, 0] }); }
  { // The mouth: dark inside, its brick jambs and an arch of wedge bricks, soot licked up over it.
    L.slab(S.ink, 0.5, 0.42, 0.01, mx, 1.12, mf + 0.004, 0); L.slab(S.iron, 0.44, 0.02, 0.05, mx, 0.94, mf + 0.012, 0.002);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) L.slab(M.fireclay, 0.1, 0.086, 0.05, mx + s * 0.29, 0.96 + i * 0.091, mf + 0.022, 0.006);
    for (let i = 0; i < 9; i++) { const a = -1.12 + i * 0.28; L.slab(M.fireclay, 0.084, 0.12, 0.05, mx + Math.sin(a) * 0.335, 1.155 + Math.cos(a) * 0.335 - 0.12, mf + 0.022, 0.006, [0, 0, -a]); }
    L.at(mx, 1.66, mf + 0.0065, { rot: [H, 0, 0] }, () => L.spill(M.spillDark, 0.2, 21, { long: 1.35, drops: 0 }));
    const dy = 1.44; L.slab(M.oldIron, 0.6, 0.44, 0.03, mx, dy, mf + 0.075, 0.008); for (const q of [-0.17, 0.17]) L.slab(M.oldIron, 0.56, 0.035, 0.016, mx, dy + q, mf + 0.097, 0.004); L.lathe(M.oldIron, L.soft([[0.03, 0], [0.05, 0], [0.05, 0.016], [0.03, 0.018]], 0.002), mx, dy + 0.02, mf + 0.09, { n: 18, rot: [H, 0, 0] }); L.lathe(S.ink, [[0.03, 0], [0, 0.0004]], mx, dy + 0.02, mf + 0.092, { n: 14, rot: [H, 0, 0] });
    L.bent(S.iron, [[mx - 0.1, dy - 0.1, mf + 0.09], [mx - 0.09, dy - 0.1, mf + 0.14], [mx + 0.09, dy - 0.1, mf + 0.14], [mx + 0.1, dy - 0.1, mf + 0.09]], 0.009, 8, 16);
    for (const s of [-1, 1]) { L.slab(M.oldIron, 0.04, 1.36, 0.05, mx + s * 0.335, 1.6, mf + 0.065, 0.005); chain(L, S.iron, [mx + s * 0.22, dy + 0.22, mf + 0.075], [mx + s * 0.22, 2.31, mf + 0.075]); L.lathe(S.iron, L.soft([[0.012, -0.018], [0.05, -0.018], [0.04, 0], [0.05, 0.018], [0.012, 0.018]], 0.003), mx + s * 0.22, 2.33, mf + 0.04, { n: 18, rot: [0, 0, H] }); }
    L.slab(M.oldIron, 0.76, 0.05, 0.06, mx, 2.29, mf + 0.03, 0.006); L.rod(S.iron, [mx - 0.3, 2.33, mf + 0.04], [mx + 0.3, 2.33, mf + 0.04], 0.012, 10); L.lathe(M.oldIron, L.soft([[0, 0], [0.075, 0], [0.075, 0.2], [0.02, 0.22], [0, 0.22]], 0.012), mx + 0.52, 1.5, mf + 0.09, { n: 18 }); chain(L, S.iron, [mx + 0.52, 1.72, mf + 0.09], [mx + 0.3, 2.35, mf + 0.06]);
    L.slab(M.oldIron, 0.86, 0.04, 0.3, mx, 0.88, mf + 0.15, 0.008); for (const s of [-1, 1]) L.bent(S.iron, [[mx + s * 0.34, 0.86, mf + 0.26], [mx + s * 0.34, 0.74, mf + 0.16], [mx + s * 0.34, 0.62, mf + 0.03]], 0.014, 7, 8);
    L.slab(M.oldIron, 0.46, 0.34, 0.026, mx, 0.32, mf + 0.018, 0.006); for (let i = 0; i < 4; i++) L.slab(S.ink, 0.24, 0.02, 0.004, mx, 0.25 + i * 0.045, mf + 0.032, 0); for (const y of [0.22, 0.42]) L.slab(S.iron, 0.16, 0.028, 0.01, mx - 0.18, y, mf + 0.034, 0.002); L.lathe(S.iron, [[0.008, 0], [0.008, 0.03], [0.018, 0.034], [0, 0.044]], mx + 0.18, 0.33, mf + 0.03, { n: 10, rot: [H, 0, 0] });
    for (const [q, of, lid] of [[-0.28, S.rust, 0], [-0.14, S.white, 0], [0.02, null, 1], [0.15, S.black, 0]]) L.at(mx + q, 0.9, mf + 0.17 + (q * 7 % 1) * 0.02, () => L.crucible(0.06, { of, lid: Boolean(lid) }));
    L.at(mx + 0.32, 0.902, mf + 0.18, { ry: 1.35 }, () => L.tongs());
  }
  L.slab(M.oldIron, 1.68, 0.07, 1.62, mx, 2.0, mz, 0.012); L.lathe(M.rusted, [[0.2, 0], [0.19, room.top - 2.03]], mx + 0.2, 2.035, mz - 0.3, { n: 26 });
  for (const y of [2.09, 3.0, 4.1]) { L.lathe(M.darkSteel, L.soft([[0.19, 0], [0.235, 0], [0.235, 0.045], [0.19, 0.045]], 0.004), mx + 0.2, y, mz - 0.3, { n: 26 }); G.bolts(g, mx + 0.2, y + 0.045, mz - 0.3, 0.217, 10, M.darkSteel, 0.009); }
  L.rod(S.iron, [mx - 0.02, 2.6, mz - 0.3], [mx - 0.16, 2.6, mz - 0.3], 0.008); L.slab(S.iron, 0.02, 0.1, 0.03, mx - 0.16, 2.56, mz - 0.3, 0.004);   // the damper's handle
  L.bent(S.iron, [[mx - 0.86, 0.01, mz + 0.96], [mx - 0.85, 0.7, mz + 0.87], [mx - 0.845, 1.32, mz + 0.8]], 0.0085, 7, 10); L.ring(S.iron, 0.032, 0.007, mx - 0.845, 1.35, mz + 0.8, [0, 0.4, 0]); G.piece(g, 'bucket', mx - 0.55, 0, mz + 1.2, { ry: 0.5, scale: 0.78 }); G.heap(g, 0.17, 0.08, M.coal, mx - 0.55, 0.2, mz + 1.2, { lumps: 5, spill: -0.3 });
  h.solid(mx, mz + 0.1, 0.86, 0.95); h.round(mx - 0.55, mz + 1.2, 0.26);

  // THE FUME CUPBOARD in the left corner: a sashed timber case on a cupboard, tiled at the back, its duct to the roof in flanged lengths.
  const fx = room.x0 + 0.85, fz = room.z0 + 0.47, fd = 0.88, front = room.z0 + 0.02 + fd;
  L.cupboards(fx - 0.76, fx + 0.76, room.z0 + 0.02, { d: fd, bays: 3, stone: M.stone });
  for (const a of [-1, 1]) for (const z of [room.z0 + 0.07, front - 0.05]) L.board(0.07, 1.42, 0.07, fx + a * 0.72, 0.93 + 0.71, z, { grain: 'y', c: 0.006 });
  L.slab(S.bisque, 1.38, 1.4, 0.012, fx, 1.64, room.z0 + 0.032, 0); L.tiles(M.tile, fx - 0.685, fx + 0.685, 0.935, 2.285, room.z0 + 0.038, { seed: 11, missing: 0.03 });
  for (const a of [-1, 1]) { L.slab(S.glass, 0.004, 1.34, fd - 0.19, fx + a * 0.72, 1.63, (room.z0 + front) / 2 + 0.02, 0); L.board(0.05, 0.05, fd - 0.18, fx + a * 0.72, 0.96, (room.z0 + front) / 2 + 0.02, { grain: 'z' }); }
  L.board(1.56, 0.09, fd + 0.05, fx, 2.385, (room.z0 + front) / 2 + 0.02, { grain: 'x', c: 0.012 }); L.board(1.5, 0.05, 0.03, fx, 2.45, front + 0.02, { grain: 'x', c: 0.01 }); L.board(1.37, 0.12, 0.05, fx, 2.28, front - 0.05, { grain: 'x' });
  { const y = 1.44, hh = 0.8, z = front - 0.045; for (const q of [0, 1]) L.board(1.36, 0.055, 0.032, fx, y + q * hh, z, { grain: 'x' }); for (const a of [-1, 0, 1]) L.board(a ? 0.05 : 0.026, hh - 0.055, 0.032, fx + a * 0.655, y + hh / 2, z, { grain: 'y' }); L.slab(S.glass, 1.28, hh - 0.04, 0.003, fx, y + hh / 2, z, 0); for (const a of [-1, 1]) { L.at(fx + a * 0.4, y, z + 0.016, () => L.bent(S.brass, [[-0.04, 0, 0], [-0.034, 0, 0.026], [0.034, 0, 0.026], [0.04, 0, 0]], 0.005, 7, 12)); L.rod(S.sheet, [fx + a * 0.672, y + 0.03, z + 0.02], [fx + a * 0.672, 2.23, z + 0.02], 0.003, 6); } }
  L.lathe(M.lag, [[0.24, 0], [0.24, 0.1], [0.16, 0.24], [0.16, room.top - 2.42]], fx, 2.43, fz - 0.08, { n: 24, r: 0.02 }); for (const y of [2.68, 3.6, 4.6]) L.lathe(M.darkSteel, L.soft([[0.158, 0], [0.2, 0], [0.2, 0.04], [0.158, 0.04]], 0.004), fx, y, fz - 0.08, { n: 24 });
  for (const [a, y] of [[-0.55, 0.8], [0.55, 0.8]]) L.at(fx + a, y + 0.06, front + 0.03, () => { L.lathe(S.brass, L.soft([[0, 0], [0.02, 0], [0.02, 0.006], [0.009, 0.01], [0.009, 0.03], [0, 0.031]], 0.002), 0, 0, 0, { n: 14, rot: [H, 0, 0] }); L.slab(S.brass, 0.045, 0.012, 0.007, 0, 0, 0.032, 0.002); });
  L.at(fx - 0.42, T, fz + 0.02, () => L.bottle({ h: 0.28, kind: 'amber' })); L.at(fx - 0.2, T, fz - 0.1, () => L.bottle({ h: 0.25, kind: 'amber' })); L.at(fx + 0.46, T, fz - 0.05, () => L.bottle({ h: 0.3, of: S.straw }));
  L.at(fx + 0.13, T, fz + 0.06, () => { L.tripod(0.17); L.bunsen({ h: 0.13 }); L.at(0, 0.173, 0, () => L.open('beaker', 0.15, { of: S.blue, level: 0.45 })); }); L.at(fx + 0.02, T + 0.0012, fz + 0.22, () => L.spill(M.spillDark, 0.07, 15));
  h.solid(fx, fz, 0.8, 0.5);

  // THE BALANCE on its own stone, against the right wall: nothing that shakes the bench shakes this. Its weights, a covered dish, two samples waiting.
  const wx = room.x1 - 0.52, wz = 1.75;
  for (const s of [-1, 1]) k.box(g, [0.58, 0.8, 0.28], M.firebrickWall, [wx, 0.4, wz + s * 0.56]); L.slab(M.stone, 0.74, 0.08, 1.66, wx, 0.84, wz, 0.014);
  L.at(wx + 0.06, 0.88, wz - 0.32, { ry: -H }, () => L.balance({ w: 0.56, tilt: 0.02, left: () => L.crucible(0.034, { of: S.rust }), right: () => { L.weight(0.0095); L.at(0.024, 0, 0.012, () => L.weight(0.006)); } }));
  L.at(wx - 0.24, 0.88, wz - 0.3, { ry: -H }, () => L.weights([1, 5])); for (const [dz, of] of [[0.24, S.rust], [0.48, S.black]]) L.at(wx - 0.14, 0.88, wz + dz, () => L.basin(0.075, { of, level: 0.7 }));
  L.at(wx + 0.16, 0.88, wz + 0.42, () => { L.lathe(S.glass, L.soft([[0, 0], [0.075, 0], [0.1, 0.02], [0.105, 0.07], [0.085, 0.09], [0.115, 0.12], [0.12, 0.19], [0.135, 0.195], [0.135, 0.205], [0.11, 0.23], [0.04, 0.27], [0.016, 0.275], [0.014, 0.29], [0.026, 0.305], [0, 0.318]], 0.012), 0, 0, 0, { n: 30 }); L.lathe(S.blueSalt, [[0, 0.01], [0.085, 0.012], [0.095, 0.05], [0.04, 0.06], [0, 0.058]], 0, 0, 0, { n: 20 }); L.lathe(S.china, [[0, 0.094], [0.1, 0.094], [0.1, 0.1], [0, 0.1]], 0, 0, 0, { n: 22 }); L.at(0.02, 0.1, 0, () => L.crucible(0.04, { of: S.white })); });   // dried over blue crystals
  L.at(wx - 0.2, 0.881, wz + 0.68, { ry: 1.2 }, () => L.papers(2));
  h.solid(wx, wz, 0.42, 0.86);

  // THE SINK, further down the same wall: a stoneware trough in its own bench under a swan-necked tap, a peg board of draining glass over it, carboys beside.
  const sk = 4.95, back = room.x1 - 0.02;
  L.at(back, 0, sk, { ry: -H }, () => {
    const X = 1.15, d = 0.62; L.cupboards(-X, X, 0, { d, bays: 4, hollow: 0.22 });
    for (const [a, b] of [[-X - 0.03, -0.62], [0.06, X + 0.03]]) L.slab(M.stone, b - a, 0.04, d + 0.045, (a + b) / 2, 0.91, (d + 0.045) / 2, 0.009); L.slab(M.stone, 0.68, 0.04, 0.13, -0.28, 0.91, 0.065, 0.006); L.slab(M.stone, 0.68, 0.04, 0.09, -0.28, 0.91, d, 0.009);
    L.at(-0.28, 0.915, 0.354, () => L.sink(0.68, 0.46, 0.2)); L.at(-0.28, 0.93, 0.065, () => L.swanTap(0.36, { reach: 0.24 }));
    L.slab(S.bisque, X * 2, 0.6, 0.008, 0, 1.23, 0.002, 0); L.tiles(M.tile, -X, X, 0.93, 1.53, 0.006, { seed: 23 });
    L.board(1.0, 0.62, 0.025, 0.56, 1.27, 0.03, { grain: 'x' }); for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const x = 0.15 + c * 0.165, y = 1.04 + r * 0.19; L.rod(M.joinery, [x, y, 0.04], [x, y + 0.045, 0.15], 0.0065, 8); const n = (r * 5 + c * 3) % 7; if (n > 4) continue; L.at(x, y + 0.03 + (n % 2 ? 0.105 : 0.12), 0.125, { rot: [Math.PI - 0.32, 0, 0] }, () => (n === 0 ? L.open('conical', 0.13) : n === 1 ? L.open('beaker', 0.1) : n === 2 ? L.tube(0.15) : n === 3 ? L.open('round', 0.11) : L.funnel(0.04))); }
    for (let i = 0; i < 8; i++) L.slab(M.joinery, 0.022, 0.008, 0.46, 0.16 + i * 0.045, 0.936, 0.32, 0.002); for (const z of [0.12, 0.52]) L.slab(M.joinery, 0.37, 0.007, 0.024, 0.318, 0.9335, z, 0.001); L.at(0.24, 0.94, 0.3, { rot: [Math.PI, 0, 0] }, () => L.at(0, -0.12, 0, () => L.open('beaker', 0.12))); L.at(0.4, 1.06, 0.24, { rot: [Math.PI, 0, 0] }, () => L.open('beaker', 0.12));
    L.at(0.92, 0.93, 0.32, () => L.bottle({ h: 0.3, kind: 'green', stop: 'cork' })); L.at(0.74, 0.93, 0.42, () => L.cylinder(0.25)); L.at(-0.92, 0.93, 0.34, () => { L.slab(S.yellow, 0.095, 0.03, 0.06, 0, 0.015, 0, 0.011); L.rod(M.joinery, [-0.04, 0.012, 0.13], [0.09, 0.012, 0.16], 0.006, 8); L.rod(S.sheet, [0.09, 0.012, 0.16], [0.17, 0.012, 0.178], 0.013, 10, 0.016); }); L.at(-0.6, 0.86, d + 0.024, () => { L.rod(S.brass, [-0.18, 0, 0.02], [0.18, 0, 0.02], 0.005, 8); L.at(0, 0, 0.02, () => L.hung(M.cloth, 0.26, 0.42, 0.3, 4)); });
  });
  G.run(g, [[room.x1 - 0.1, room.top, sk - 0.55], [room.x1 - 0.1, 1.72, sk - 0.55], [room.x1 - 0.1, 1.72, sk - 0.31], [room.x1 - 0.1, 1.5, sk - 0.31]], 0.018, M.lag, { flanges: false });
  h.solid(room.x1 - 0.36, sk, 0.38, 1.2);
  for (const [dz, s] of [[-1.62, 0.95], [1.6, 1]]) if (dz > 0) carboy(h, room.x1 - 0.42, 0, sk + dz, s); h.round(room.x1 - 0.42, sk + 1.6, 0.34);

  // The chemist's desk by the front wall: the day's sheets, a lamp, the stool pushed back; a chest of sample drawers with what would not fit in it on top.
  const dz = room.z1 - 0.62;
  G.piece(g, 'desk', 2.6, 0, dz, { ry: Math.PI }); G.piece(g, 'stool', 2.35, 0, dz - 0.95, { ry: 0.5 });
  L.at(2.55, 0.788, dz - 0.12, { ry: Math.PI + 0.1 }, () => L.notebook()); L.at(3.05, 0.788, dz + 0.02, { ry: Math.PI - 0.2 }, () => L.papers(5)); L.at(1.95, 0.788, dz + 0.1, () => L.bottle({ h: 0.09, r: 0.034, kind: 'clear', of: S.black, full: 0.7, stop: 'cork', tag: false })); L.at(2.15, 0.788, dz + 0.16, { ry: 2.8 }, () => L.tubeRack(5, [{ of: S.blue, level: 0.3 }, {}, { of: S.rust, level: 0.3, powder: true }, {}, null])); G.piece(g, 'jug', 3.35, 0.788, dz + 0.2, { ry: 0.9, scale: 0.8 });
  h.solid(2.6, dz, 1.0, 0.5); h.round(2.35, dz - 0.95, 0.25);
  { const cx = -0.4, W = 1.5, zf = room.z1 - 0.52; L.slab(S.iron, W - 0.06, 0.08, 0.44, cx, 0.04, room.z1 - 0.26, 0.004); L.board(W, 1.56, 0.47, cx, 0.86, room.z1 - 0.255, { grain: 'y' }); L.board(W + 0.05, 0.035, 0.55, cx, 1.657, room.z1 - 0.285, { grain: 'x', c: 0.01 });
    L.at(cx, 0, zf, { ry: Math.PI }, () => { for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) L.drawer(0.345, 0.198, -0.54 + c * 0.36, 0.2 + r * 0.213, 0.018 + ((r * 4 + c * 7) % 13 === 5 ? 0.06 : 0)); });
    G.piece(g, 'crate', cx - 0.3, 1.675, room.z1 - 0.28, { ry: 0.06, scale: 0.85 }); for (const [x, s, m] of [[0.18, 0.34, M.glassDark], [0.36, 0.3, M.glassDark], [0.55, 0.32, M.glass]]) bottle(h, cx + x, 1.675, room.z1 - 0.28, s, m); }
  h.solid(-0.4, room.z1 - 0.32, 0.8, 0.32);
  // Stores under the left wall, past the door: what comes in, what goes out.
  G.crates(g, room.x0 + 0.42, 0, room.z1 - 0.55, 2, { ry: H, seed: 4, scale: 0.8 }); h.solid(room.x0 + 0.42, room.z1 - 0.55, 0.3, 0.55); G.piece(g, 'cabinet', -2.2, 0, room.z1 - 0.26, { ry: Math.PI }); h.solid(-2.2, room.z1 - 0.26, 0.28, 0.24); G.piece(g, 'toolbox', -2.2, 1.12, room.z1 - 0.27, { ry: 3.0 });
  h.hang(-3.2, 4.6, 4.0);
  h.hang(4.1, 4.4, 4.0);
  return finish(h);
}
