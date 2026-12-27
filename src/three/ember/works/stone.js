/**
 * ember/works/stone.js — what the land built itself: cooling columns, a plug of them standing in the lake, a lava arch, spatter chimneys, the river that
 * runs from the cone to the lake; and out on the caldera floor, the far wells.
 *
 * COLUMNS. Thick lava loses its heat through its top and bottom, shrinks, and cracks; the cracks run in at right angles to the cold face and meet
 * at a hundred and twenty degrees, so what is left between them is six-sided. They stand across the way the heat went.
 */

import * as THREE from 'three';
import { EmberWorks, solid, noise3, rng, sheet, TAU, mix, kit } from './kit.js';
import { tree } from './gather.js';

const RIVER = [[108, -341], [97, -331], [85, -317], [76, -300], [66, -283], [56, -267], [47, -252], [39, -240], [31, -229], [22, -221]];

function columns(W) {
  const land = W.plan.landHeight, n = (x, z, s) => noise3(x * s, 3.3, z * s, 5);
  // The east bench's riser: a colonnade the terrace has weathered back to.
  const a = new EmberWorks(W, 'works-colonnade', { cell: 1000, sink: false });
  a.columns('basalt', [111.5, 143], [41.6, 49.6], 0.72, (x, z) => { const front = 43.6 + (n(x, 0, 0.16) - 0.5) * 3.4; return z > front && z < front + 5.2 && x > 112 + n(z, 9, 0.4) * 2 && x < 142; },
    (x, z) => { const front = 43.6 + (n(x, 0, 0.16) - 0.5) * 3.4, d = z - front, end = Math.min(1, (x - 111) / 4, (143 - x) / 6); return 18 + end * (d < 1.1 ? 1.4 + n(x, z, 0.9) * 3.4 : d < 2.4 ? 4.4 + n(x, z, 0.7) * 2.2 : 6.6 + n(x, z, 0.3) * 4.4); }, (x, z) => Math.min(17, land(x, z) - 1), { seed: 3, drum: 1.7 });
  const r = rng(77);
  for (let i = 0; i < 46; i++) { const x = 113 + r() * 28, z = 42.4 - r() * r() * 2.4, s = 0.4 + r() * 0.8; a.within([x, land(x, z) + s * 0.24, z], () => a.cyl('basalt', s * 0.62, s * 0.62, 0.7 + r() * 1.3, 6, [0, 0, 0], { solid: false }), [Math.PI / 2 + (r() - 0.5) * 0.4, r() * TAU, (r() - 0.5) * 0.4]); }
  // The plug in the lake: a neck of the old volcano, its columns splayed, highest at the back.
  const p = new EmberWorks(W, 'works-plug', { cell: 1000, sink: false }), PX = -58, PZ = -172;
  p.columns('basalt', [PX - 19, PX + 19], [PZ - 16, PZ + 16], 0.95, (x, z) => Math.hypot((x - PX) / 18, (z - PZ) / 14.5) < 0.86 + n(x, z, 0.12) * 0.32,
    (x, z) => { const d = Math.hypot((x - PX) / 18, (z - PZ) / 14.5) + (n(x, z, 0.09) - 0.5) * 0.7, top = 21 + (x - PX) * 0.22 + (n(x, z, 0.07) - 0.5) * 7 + n(x, z, 0.9) * 0.9;
      // A neck: flat-topped and sheer, the fallen edge of it standing at half height, stumps at its foot.
      return -19 + (d < 0.56 ? top : d < 0.76 ? top * (0.42 + n(x, z, 0.35) * 0.5) : 0.8 + Math.max(0, 1.05 - d) * 16 * n(x, z, 0.5)); }, -23, { seed: 9, drum: 2.6, lean: 0.02 });
  for (let i = 0; i < 26; i++) { const q = r() * TAU, d = 0.95 + r() * 0.22; p.within([PX + Math.cos(q) * 18 * d, -20.4 + r() * 0.5, PZ + Math.sin(q) * 14.5 * d], () => p.cyl('basalt', 1.2, 1.25, 2 + r() * 3.5, 6, [0, 0, 0], { solid: false }), [Math.PI / 2 + (r() - 0.5) * 0.7, r() * TAU, 0]); }
  return [a.done(), p.done({ phys: 'ambient' })];
}

function arch(W) {
  // A fin of welded lava the lake has eaten through: a field, meshed.
  const w = new EmberWorks(W, 'works-arch', { cell: 1000, sink: false }), cx = -80, cz = -113, turn = 0.72, c = Math.cos(turn), s = Math.sin(turn), cell = kit.lite ? 1.5 : 0.85;
  const f = (x, y, z) => {
    const X = x - cx, Z = z - cz, u = X * c - Z * s, v = X * s + Z * c, h = y + 22, wob = (noise3(x * 0.16, y * 0.16, z * 0.16, 3) - 0.5) * 3.6 + (noise3(x * 0.5, y * 0.42, z * 0.5, 4) - 0.5) * 1.5 + (noise3(x * 0.05, y * 1.1, z * 0.05, 6) - 0.5) * 1.1;
    const top = 21 - Math.pow(Math.abs(u + 3) / 21, 2.4) * 17, thick = 4.4 - h * 0.075 + Math.max(0, 5 - h) * 0.5, body = Math.max(Math.abs(v) - thick, h - top, Math.abs(u) - 23);
    const hole = Math.hypot((u - 1) / 0.86, Math.max(0, h - 1) / 1.0) - 11.6, hole2 = Math.hypot(u + 15.5, (h - 4) * 0.8) - 2.8;
    return Math.max(body, -hole, -hole2) + wob;
  };
  w.geo('basaltR', solid([cx - 26, -24, cz - 26], [cx + 26, 3, cz + 26], cell, f), null, { solid: false });
  // Spatter chimneys along the shore, still smoking.
  const vents = [];
  for (const [x, z, h, r, k] of [[-101, -132, 8.5, 3.6, 1], [-96, -124, 4.6, 2.4, 2], [-107, -139, 5.6, 2.8, 3], [58, -128, 6.4, 3.0, 4], [63, -134, 3.8, 2.2, 5]]) {
    const y = W.plan.landHeight(x, z) - 0.8;
    w.skin('slag', 30, 22, (u, v) => { const a = -u * TAU, n = noise3(Math.cos(a) * 2.4 + k * 4, v * 7, Math.sin(a) * 2.4, 11), t = v, rr = mix(r, r * 0.22, Math.pow(t, 0.62)) * (0.82 + n * 0.45) + Math.sin(t * 40 + n * 6) * 0.06; return [x + Math.cos(a) * rr, y + t * h * (0.95 + 0.08 * Math.sin(a * 2 + k)), z + Math.sin(a) * rr]; }, { flip: true });
    vents.push({ x, y: y + h, z, size: 0.8, rise: 24, life: 15, rate: 0.5, tint: 0.35, alpha: 0.3 });
  }
  return { g: w.done({ phys: 'ambient' }), vents };
}

function river(W) {
  const land = W.plan.landHeight, curve = new THREE.CatmullRomCurve3(RIVER.map(([x, z]) => new THREE.Vector3(x, 0, z))), L = curve.getLength(), n = kit.lite ? 60 : 130, out = [];
  const half = t => mix(3.2, 6.2, t) * (1 + 0.16 * Math.sin(t * 17)) + Math.max(0, t - 0.88) * 38, run = [];
  let y = 1e9;
  for (let i = 0; i <= n; i++) { const t = i / n, p = curve.getPoint(t), d = curve.getTangent(t), N = [-d.z, d.x], g = land(p.x, p.z); y = Math.min(y - 0.02, g + 1.0); run.push({ t, p, N, h: half(t), y: Math.max(y, -20.15), g }); }
  const M = 12, grid = run.map(({ p, N, h, y, t }) => Array.from({ length: M + 1 }, (_, k) => { const s = (k / M * 2 - 1) * (h + 0.5); return [p.x + N[0] * s, y + (1 - (s / h) ** 2) * 0.35 * (1 - t), p.z + N[1] * s]; }));
  const g = sheet(grid, { color: (j, i) => [Math.abs(i / M * 2 - 1), j / n, 0] });
  const uv = g.attributes.uv; for (let j = 0; j <= n; j++) for (let i = 0; i <= M; i++) uv.setXY(j * (M + 1) + i, (i / M - 0.5) * 2 * run[j].h, j / n * L);
  g.computeVertexNormals(); g.computeBoundingSphere();
  const m = new THREE.Mesh(W.own(g), W.M.lavaRun); m.name = 'works-lava-river'; m.userData.phys = 'ambient'; m.userData.noMerge = true;
  const group = new THREE.Group(); group.name = 'works-lava-river'; group.userData = { phys: 'ambient', noMerge: true, partBoxes: [] }; group.add(m); out.push(group);
  // Its levees: what it has thrown out and frozen along both sides.
  const w = new EmberWorks(W, 'works-levees', { cell: 1000, sink: false }), K = 9;
  for (const s of [-1, 1]) {
    w.skin('slag', K, n * 2, (u, v) => {
      const f = v * n, i = Math.min(n - 1, Math.floor(f)), q = f - i, A = run[i], B = run[i + 1], x0 = mix(A.p.x, B.p.x, q), z0 = mix(A.p.z, B.p.z, q), h = mix(A.h, B.h, q), yy = mix(A.y, B.y, q), nx = mix(A.N[0], B.N[0], q), nz = mix(A.N[1], B.N[1], q), rough = noise3(x0 * 0.5 + u * 3, u * 5, z0 * 0.5, 21 + s), wide = 5.4, o = h - 0.5 + u * wide * (0.8 + rough * 0.5), x = x0 + nx * s * o, z = z0 + nz * s * o, G = land(x, z), crest = Math.sin(Math.min(1, u * 1.35 + 0.06) * Math.PI);
      const end = Math.min(1, v * 9, (1.02 - v) * 9);
      return [x, u < 0.02 ? yy - 0.7 : Math.max(G - 0.6, mix(yy - 0.2, G - 0.6, Math.min(1, u * 1.15)) + crest * (1.5 + rough * 2.4) * end), z];
    }, { flip: s < 0 });
  }
  const r = rng(5); for (let i = 0; i < (kit.lite ? 30 : 90); i++) { const t = r(), A = run[Math.floor(t * n)], s = r() < 0.5 ? -1 : 1, o = A.h + 0.8 + r() * 5, x = A.p.x + A.N[0] * s * o, z = A.p.z + A.N[1] * s * o, k = 0.8 + r() * 1.9; w.lump('slag', [x, Math.max(land(x, z), A.y - o * 0.2) + 0.5, z], k, i); }
  out.push(w.done({ phys: 'ambient' }));
  const vents = [0.03, 0.22, 0.5, 0.78, 0.97].map((t, i) => { const A = run[Math.round(t * n)]; return { x: A.p.x, y: A.y + 1.5, z: A.p.z, size: i ? 5 : 8, rise: i ? 50 : 90, life: 26, rate: 0.7, tint: 0.5, alpha: 0.2, lean: 0.9 }; });
  return { groups: out, vents };
}

/** Out on the floor: three pads of wells with their plumes, the line that brings them in, an old derrick; and the relay mast on the south rim. */
function farWells(W) {
  const land = W.plan.landHeight, w = new EmberWorks(W, 'works-far', { cell: 1000 }), vents = [], was = kit.lite;
  // None of it is ever nearer than fifty metres: built as for a phone.
  kit.lite = true;
  for (const [x, z, a] of [[126, -112, 0.4], [168, -150, 1.4], [-150, -128, 2.6]]) {
    const y = land(x, z);
    w.at(x, y, z, a, () => {
      w.span('concrete', -9, 9, -1.4, 0.2, -7, 7, {}); for (const k of [-4.5, 0, 4.5]) w.at(k, 0.2, -3, 0, () => tree(w, { r: 0.24 }));
      w.at(3.5, 0.2, 3, 0, () => w.drum('whiteP', 2.2, 1.3, 7, { foot: 0 })); w.vessel('lagging', -5.5, 3.2, 3, 1.3, 6.4, { skirt: 2.6, bands: 3 }); w.pipe('lagging', [[-8, 1.2, -1.2], [8.6, 1.2, -1.2], [8.6, 1.2, 6.4]], 0.4, { every: 4 }); w.span('sheetR', 6.4, 8.8, 0.2, 3, -6.6, -4, {});
      w.lathe('tower', [[1.7, 0], [1.7, 5.2], [1.5, 5.2], [1.5, 0.4]], 20, [-8.4, 0.2, -4.6]);
    });
    const c = Math.cos(a), s = Math.sin(a); vents.push({ x: x + -8.4 * c + -4.6 * s, y: y + 6, z: z + 8.4 * s - 4.6 * c, size: 2.6, rise: 70, life: 28, rate: 1.0, alpha: 0.32, lean: 0.9 });
  }
  // The line in: on low sleepers across the floor, and up the terrace to the separators.
  const P = [[168, -146], [150, -128], [134, -108], [134, -92], [129, -80]], pts = P.map(([x, z]) => [x, land(x, z) + 1.6, z]);
  pts.push([126.6, land(126.6, -73) + 1.8, -73], [126.6, 1.9, -66], [126.6, 1.9, -33], [126.6, 6.9, -25], [122.6, 6.9, -20.5]);
  w.pipe('lagging', pts, 0.5, { every: 7, bend: 2 });
  for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7); for (let k = 0; k < n; k++) { const x = mix(a[0], b[0], k / n), z = mix(a[1], b[1], k / n); w.shoe([x, mix(land(...a), land(...b), k / n) + 1.6, z], 0.5, Math.atan2(b[0] - a[0], b[1] - a[1])); } }
  for (let z = -64; z < -34; z += 6) w.shoe([126.6, 1.9, z], 0.5, 0);
  // The first derrick ever stood here, timber and long dead.
  { const x = 196, z = -86, y = land(x, z) - 0.6; w.at(x, y, z, 0.5, () => { w.lattice('timber', [0, 0, 0], [0, 30, 0], 8.4, 2.2, { n: 9, chord: 0.34, brace: 0.09, cross: true }); w.span('timber', -5, 5, 0.3, 0.9, -5, 5, {}); w.span('rusted', -1.6, 1.6, 30, 30.6, -1.6, 1.6, {}); w.span('sheetR', 5.4, 12, 0, 4, -3, 3, {}); w.within([7.2, 6.4, 0], () => w.beam('timber', [-6, 1.6, 0], [5, -1.6, 0], [0.4, 0.8])); }); }
  // The relay on the south rim.
  { const x = 8, z = 205, y = land(x, z); w.at(x, y, z, 0.3, () => { w.span('concrete', -5, 5, -4, 1, -4, 4, {}); w.span('creamP', -3.6, 3.6, 1, 4.2, -2.6, 2.6, {}); w.lattice('redP', [0, 1, 6], [0, 15, 6], 4.4, 3, { n: 5, chord: 0.24, brace: 0.07, cross: true }); w.lattice('whiteP', [0, 15, 6], [0, 29, 6], 3, 1.7, { n: 6, chord: 0.2, brace: 0.06, cross: true }); w.lattice('redP', [0, 29, 6], [0, 44, 6], 1.7, 0.7, { n: 9, chord: 0.14, brace: 0.045, cross: true }); w.span('concrete', -3, 3, -6, 1.2, 3.2, 8.8, {});
    for (const [h, a, R] of [[19, 2.9, 1.9], [24, -2.7, 1.5], [32, 3.4, 1.2]]) w.within([Math.sin(a) * 1.9, h, 6 + Math.cos(a) * 1.9], () => w.within([0, 0, 0], () => { const pr = [0, 0.25, 0.5, 0.75, 1].map(t => [t * R, 0.4 * R * t * t]); w.lathe('gearWhite', pr, 24, [0, 0, 0], { solid: false }); w.lathe('gearWhite', pr.map(([q, v]) => [q, v - 0.03]).reverse(), 24, [0, 0, 0], { solid: false }); w.cyl('gearWhite', 0.3, 0.3, 0.8, 10, [0, -0.35, 0], { solid: false }); }, [Math.PI / 2, 0, 0]), [0, a, 0]); }); }
  kit.lite = was;
  return { g: w.done({ phys: 'ambient' }), vents };
}

export function buildStone(W) {
  const a = arch(W), r = river(W), f = farWells(W);
  return { groups: [...columns(W), a.g, ...r.groups, f.g], vents: [...a.vents, ...r.vents, ...f.vents], update(t) { W.M.lavaRun.userData.time.value = t; } };
}
