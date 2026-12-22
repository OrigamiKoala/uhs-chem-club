/**
 * thornmere/works/kit.js — The parts the tar works is built from, on top of the rooms' own kit (`stations.js` `kitFor`): boards, spars,
 * pipe runs with their flanges, roofs on trusses, walls with real openings, tanks, barrels, rails, ladders, valves and gauges.
 *
 * Nothing here is a bare primitive. A board is bowed, twisted and worn at its edges with its grain along it (`grain.js`); steel is rolled
 * sections, not bars; brick is laid in arches over its openings and steps out under its eaves; plates carry their rivets. Uvs are in
 * metres everywhere, so a material shows at one scale on every part. (The ribs of the roof sheets are in their photographed normals, not
 * built: built ribs flicker from a few metres off, `materials/sheet-profile.js`.) A thing seen from across the lake is built of few faces; a
 * thing seen only from beside it goes into its piece's `d` (detail), which is drawn only near the player and casts no shadow.
 */

import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { chamferBoxGeometry, turnedGeometry } from '../../kettle/kit.js';
import { kitFor } from '../stations.js';
import { trunkGeometry } from '../trunk.js';
import { plankGeometry, sectionGeometry } from '../grain.js';
import { noise3 } from '../../ember/kit.js';

const UP = new THREE.Vector3(0, 1, 0);
export const TAU = Math.PI * 2;
/** A deterministic unevenness: 0 to 1 for any number. */
export const jit = (i, s = 1) => { const v = Math.sin(i * 12.9898 * s + 4.1) * 43758.5453; return v - Math.floor(v); };

export function worksKit(w) {
  const base = kitFor(w); const { M } = w;
  // three lays one picture once round a ring or a ball, whatever its size; here it is laid in metres, like everything else.
  const inMetres = geo => {
    const q = geo.parameters, uv = geo.attributes?.uv, [a, b] = geo.type === 'TorusGeometry' ? [q.arc * q.radius, TAU * q.tube] : geo.type === 'SphereGeometry' ? [q.phiLength * q.radius, q.thetaLength * q.radius] : [0, 0];
    if (a) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b);
    return geo;
  };
  const k = { ...base, add: (g, geo, ...rest) => base.add(g, inMetres(geo), ...rest) };
  const off = p => { const s = jit(p[0] * 1.7 + p[1] * 3.1 + p[2] * 5.3); return [s * 7.3, s * 3.1]; };
  const wooden = new Set([M.timber, M.timberDark]), rolled = new Set([M.steel, M.darkSteel, M.rusted]);
  const seedAt = p => Math.floor(jit(p[0] * 1.7 + p[1] * 3.1 + p[2] * 5.3) * 9973);
  /** A sawn board, or a sheet or bar of anything else: old wood is bowed and twisted, iron is flat. */
  const board = (g, size, mat, p, rot = null, cast = true, warp = null) => k.add(g, plankGeometry(size, { seed: seedAt(p), wood: wooden.has(mat), warp: warp ?? (wooden.has(mat) ? 1 : 0) }), mat, p, rot, cast);
  /** A block: squared timber keeps its grain, a long bar of steel is a rolled section, anything else a chamfered box. */
  const box = (g, size, mat, p, rot = null, cast = true) => {
    if (wooden.has(mat)) return k.add(g, plankGeometry(size, { seed: seedAt(p), warp: 0.35, edge: Math.min(0.022, Math.min(...size) * 0.14) }), mat, p, rot, cast);
    return k.box(g, size, mat, p, rot, cast);
  };
  const lay = (m, a, b) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    m.position.copy(va).add(vb).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(UP, vb.sub(va).normalize());
    return m;
  };
  const span = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  /** A round bar or pipe from `a` to `b`, open at its ends. */
  const bar = (g, a, b, r, mat, { seg = 7, cast = false } = {}) => lay(k.add(g, turnedGeometry(r, r, span(a, b), seg, { open: true, off: [a[0] * 0.13, a[2] * 0.11] }), mat, a, null, cast), a, b);
  /** A squared timber or a rolled section from `a` to `b`. */
  const spar = (g, a, b, [sx, sz], mat, cast = true) => {
    const L = span(a, b);
    const geo = wooden.has(mat) ? plankGeometry([sx, L, sz], { seed: seedAt(a), warp: 0.3, edge: Math.min(0.02, Math.min(sx, sz) * 0.14) })
      : rolled.has(mat) && Math.min(sx, sz) >= 0.05 ? sectionGeometry(L, sx, sz, { angle: Math.min(sx, sz) < 0.13, off: off(a) })
        : chamferBoxGeometry(sx, L, sz, 0.012, off(a));
    return lay(k.add(g, geo, mat, a, null, cast), a, b);
  };
  const disc = (g, [rt, rb, h, seg = 14], mat, p, rot = null, cast = false) => k.add(g, turnedGeometry(rt, rb, h, seg, { off: off(p) }), mat, p, rot, cast);
  const collar = (g, p, dir, r, mat) => { const m = disc(g, [r * 1.55, r * 1.55, Math.max(0.05, r * 0.45), 12], mat, p); m.quaternion.setFromUnitVectors(UP, new THREE.Vector3(...dir).normalize()); return m; };

  /** A pipe run through `pts`: an elbow at each turn, a flanged joint every `every` metres. */
  const run = (g, pts, r, mat, { every = 3.6, joint = M.darkSteel, seg = 14, cast = true } = {}) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]]; const L = span(a, b); const dir = b.map((v, q) => (v - a[q]) / L);
      const n = Math.floor(L / every);
      // In lengths, each ending at a joint, as pipe comes.
      for (let j = 0; j <= n; j++) bar(g, a.map((v, q) => v + dir[q] * (L * j) / (n + 1)), a.map((v, q) => v + dir[q] * (L * (j + 1)) / (n + 1)), r, mat, { seg, cast });
      for (let j = 1; j <= n; j++) collar(g, a.map((v, q) => v + dir[q] * (L * j) / (n + 1)), dir, r, joint);
      if (i) k.add(g, new THREE.SphereGeometry(r * 1.03, 14, 9), mat, a, null, false);
    }
  };

  /**
   * A profile ([radius, y], bottom to top) turned about y. Each band's uvs are laid at its own girth, so bricks do not narrow toward the top of a
   * dome; bends of less than 40 degrees are shaded smooth. `rough`: how far, in metres, the hand that laid it wandered.
   */
  const turned = (g, pts, mat, p, seg = 28, cast = true, rough = 0) => {
    const pos = [], nor = [], uv = [], idx = [], N = pts.slice(1).map(([r, y], i) => { const dr = r - pts[i][0], dy = y - pts[i][1], L = Math.hypot(dr, dy) || 1; return [dy / L, -dr / L, L]; });
    const soft = (i, j) => (N[j] && N[i][0] * N[j][0] + N[i][1] * N[j][1] > 0.766 ? [(N[i][0] + N[j][0]) / 2, (N[i][1] + N[j][1]) / 2] : N[i]); let along = 0; const o = off(p), sd = seedAt(p) % 97;
    for (let i = 0; i < N.length; i++) {
      const b = pos.length / 3, rm = Math.max(0.05, (pts[i][0] + pts[i + 1][0]) / 2), ends = [[pts[i], soft(i, i - 1), along], [pts[i + 1], soft(i, i + 1), along + N[i][2]]]; along += N[i][2];
      for (const [[r, y], n, v] of ends) for (let q = 0; q <= seg; q++) { const a = (q / seg) * TAU, s = Math.sin(a), c = Math.cos(a), w = rough && r > 0.05 ? r + (noise3(s * 1.7 + sd, y * 1.1, c * 1.7, 3) - 0.5) * 2 * rough : r; pos.push(w * s, y, w * c); nor.push(n[0] * s, n[1], n[0] * c); uv.push((q / seg) * TAU * rm + o[0], v + o[1]); }
      for (let q = 0; q < seg; q++) { const e = b + q, f = e + seg + 1; if (pts[i][0] > 1e-4) idx.push(e, e + 1, f + 1); if (pts[i + 1][0] > 1e-4) idx.push(e, f + 1, f); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    return k.add(g, geo, mat, p, null, cast);
  };
  /** Rivet heads at `pts` ([x, y, z]), each a low dome facing `dir(point)`. One mesh. */
  const DOME = [[1, 0], [0.8, 0.5], [0.3, 0.82]];
  const rivets = (g, pts, dir, r, mat) => {
    const pos = [], nor = [], uv = [], idx = [], u = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
    for (const p of pts) {
      u.set(...dir(p)).normalize(); t.set(Math.abs(u.y) > 0.9 ? 1 : 0, Math.abs(u.y) > 0.9 ? 0 : 1, 0).cross(u).normalize(); b.crossVectors(u, t); const base = pos.length / 3;
      for (const [rr, h] of DOME) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; n.copy(t).multiplyScalar(Math.cos(a) * rr).addScaledVector(b, Math.sin(a) * rr); pos.push(p[0] + (n.x + u.x * h) * r, p[1] + (n.y + u.y * h) * r, p[2] + (n.z + u.z * h) * r); n.addScaledVector(u, h * 0.9 + 0.15).normalize(); nor.push(n.x, n.y, n.z); uv.push(p[0] + a * r, p[1] + p[2] + h * r); }
      for (let q = 0; q < 2; q++) for (let i = 0; i < 6; i++) { const e = base + q * 6 + i, f = base + q * 6 + ((i + 1) % 6); idx.push(e, f, f + 6, e, f + 6, e + 6); }
      for (let i = 1; i < 5; i++) idx.push(base + 12, base + 12 + i, base + 13 + i);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    return k.add(g, geo, mat, [0, 0, 0], null, false);
  };
  /** Rivets round a ring of radius `r` at `y`, `n` of them. */
  const rivetRing = (g, [x, y, z], r, n, size, mat) => rivets(g, Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [x + Math.sin(a) * r, y, z + Math.cos(a) * r]; }), q => [q[0] - x, 0, q[2] - z], size, mat);

  /**
   * A wall `t` thick standing on y 0 in its own x-y plane, with a gable `rise` high, a doorway cut from its foot (`door`: [x0, x1, height])
   * and windows cut through it (`holes`: [x0, x1, y0, y1], arched at the head). Real openings: light and sight go through them.
   */
  const wall = (g, { w: W, h, rise = 0, t = 0.5, door = null, holes = [], arch = 0.3 }, mat, p, yaw = 0) => {
    const s = new THREE.Shape(); s.moveTo(-W / 2, 0);
    if (door) { s.lineTo(door[0], 0); s.lineTo(door[0], door[2]); s.lineTo(door[1], door[2]); s.lineTo(door[1], 0); }
    s.lineTo(W / 2, 0); s.lineTo(W / 2, h); if (rise) s.lineTo(0, h + rise); s.lineTo(-W / 2, h); s.closePath();
    for (const [x0, x1, y0, y1] of holes) { const q = new THREE.Path(); q.moveTo(x0, y0); q.lineTo(x1, y0); q.lineTo(x1, y1 - arch); q.quadraticCurveTo((x0 + x1) / 2, y1 + arch, x0, y1 - arch); q.closePath(); s.holes.push(q); }
    const raw = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 5 }); raw.translate(0, 0, -t / 2);
    const geo = mergeVertices(raw); raw.dispose();
    const b = new THREE.Group(); b.position.set(...p); b.rotation.y = yaw; g.add(b);
    k.add(b, geo, mat, [0, 0, 0]);
    // A ring of bricks on end over each window, standing a little proud, and courses that step out under the eaves.
    for (const [x0, x1, , y1] of holes) for (const e of [-1, 1]) { const n = Math.max(7, Math.round((x1 - x0) / 0.19)); for (let i = 0; i < n; i++) { const q = (i + 0.5) / n, u = 1 - q, x = x0 * u * u + (x0 + x1) * u * q + x1 * q * q, y = (y1 - arch) * (u * u + q * q) + 2 * u * q * (y1 + arch), a = Math.atan2(4 * arch * (1 - 2 * q), x1 - x0); k.add(b, chamferBoxGeometry(((x1 - x0) / n) * 0.93, 0.3, 0.12, 0.01, off([x, y, e])), mat, [x - Math.sin(a) * 0.17, y + Math.cos(a) * 0.17, e * (t / 2 + 0.005)], [0, 0, a], false); } }
    if (!rise) for (let i = 0; i < 3; i++) k.add(b, chamferBoxGeometry(W, 0.09, t + 0.07 * (i + 1), 0.008, off([i, h, W])), mat, [0, h - 0.28 + i * 0.092, 0], null, false);
    return b;
  };

  /**
   * A pitched roof over a span `w` from z0 to z1, its underside passing through the eaves (y `eave`) and the ridge (`rise` higher): boards or
   * sheets laid down the slope, each a little out of line, a few slipped or gone.
   */
  const roof = (g, { w: W, z0, z1, eave, rise, over = 0.5, pitch = 0.5, thick = 0.05, seed = 1, gone = 0, cx = 0, cap = null }, mats) => {
    const a = Math.atan2(rise, W / 2), L = Math.hypot(rise, W / 2) + over; const n = Math.max(1, Math.round((z1 - z0) / pitch)); const dz = (z1 - z0) / n;
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const j = jit(i + 0.5, seed + s * 0.37); if (j < gone) continue;
      const slip = jit(i, seed * 1.9 + s) > 0.93 ? 0.35 : 0; const len = L - 0.16 * jit(i, seed + 2.3 + s); const mid = len / 2 - 0.02 + slip; const up = thick / 2 + 0.012 * (i % 2) + 0.012;
      board(g, [len, thick, dz - 0.012], mats[Math.floor(jit(i, seed + 5 + s) * mats.length)], [cx + s * (Math.cos(a) * mid + Math.sin(a) * up), eave + rise - Math.sin(a) * mid + Math.cos(a) * up, z0 + dz * (i + 0.5)], [(jit(i, seed + 8 + s) - 0.5) * 0.02, (jit(i, seed + 9 + s) - 0.5) * 0.012, -s * a], true, 0.55);
    }
    if (cap) for (const s of [-1, 1]) for (let z = z0; z < z1 - 0.1; z += 2.2) board(g, [0.34, 0.03, Math.min(2.26, z1 - z + 0.05)], cap, [cx + s * 0.15, eave + rise + 0.1 - Math.tan(a) * 0.12, z + Math.min(2.2, z1 - z) / 2], [0, 0, -s * a], true, 0.4);
  };

  /** A king-post truss across x at `z`: tie, two rafters, post and two struts. */
  const truss = (g, z, W, eave, rise, mat, s = 0.2, cx = 0) => {
    const H = W / 2; const q = (x, y) => [cx + x, y, z];
    spar(g, q(-H, eave), q(H, eave), [s, s], mat);
    for (const e of [-1, 1]) { spar(g, q(e * (H - 0.1), eave + 0.08), q(0, eave + rise - 0.16), [s, s * 0.9], mat); spar(g, q(0, eave + 0.2), q(e * H * 0.52, eave + rise * 0.42), [s * 0.7, s * 0.7], mat, false); }
    spar(g, q(0, eave), q(0, eave + rise - 0.2), [s, s], mat);
  };

  /** Upright boards along a line from (x0, z0) to (x1, z1): `cut(t)` gives the pieces [y0, y1] of the board at t metres along. */
  const planking = (g, [x0, z0], [x1, z1], cut, mats, { wide = 0.42, thick = 0.05, seed = 1 } = {}) => {
    const L = Math.hypot(x1 - x0, z1 - z0); const n = Math.round(L / wide); const yaw = Math.atan2(-(z1 - z0), x1 - x0);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; for (const [y0, y1] of cut(t * L, i)) if (y1 > y0 + 0.02) board(g, [L / n - 0.016, y1 - y0, thick], mats[Math.floor(jit(i, seed) * mats.length)], [x0 + (x1 - x0) * t, (y0 + y1) / 2, z0 + (z1 - z0) * t], [0, yaw + (jit(i, seed + 3) - 0.5) * 0.03, 0]); }
  };

  /** A riveted tank standing at `p`: its shell in courses lapped one over the next, straps with their rivets, a low cone for a lid with a manhole. */
  const tank = (g, d, p, { r, h, mat = M.steel, band = M.darkSteel, courses = 3, seg = 40, lid = true }) => {
    const [x, y, z] = p, hc = h / courses;
    turned(g, Array.from({ length: courses }, (_, i) => [[r + (i % 2 ? 0 : 0.022), i * hc], [r + (i % 2 ? 0 : 0.022), (i + 1) * hc]]).flat(), mat, p, seg, true, 0.012);
    for (let i = 0; i <= courses; i++) { bar(g, [x, y + Math.min(h - 0.13, Math.max(0, i * hc - 0.065)), z], [x, y + Math.min(h, Math.max(0.13, i * hc + 0.065)), z], r + 0.04, band, { seg }); for (const e of [-0.035, 0.035]) rivetRing(d, [x, y + Math.min(h - 0.065, Math.max(0.065, i * hc)) + e, z], r + 0.038, Math.round(r * 10), 0.024, band); }
    if (lid) { turned(g, [[r + 0.1, h], [r + 0.1, h + 0.05], [r * 0.5, h + r * 0.17], [0.34, h + r * 0.27], [0.34, h + r * 0.27 + 0.16], [0.4, h + r * 0.27 + 0.16], [0.4, h + r * 0.27 + 0.22], [0, h + r * 0.27 + 0.25]], band, p, seg); rivetRing(d, [x, y + h + r * 0.27 + 0.19, z], 0.4, 12, 0.02, mat); }
  };
  /** A tank cut from a hollow trunk and hooped with iron. */
  const tun = (g, p, { r, h, seed = 1, hoops = 4, cols = 30, rows = 7 }) => {
    k.add(g, trunkGeometry(r, r * 1.04, h, { seed, flare: 0, depth: 0.12, cols, rows }), M.barkV, [p[0], p[1] + h / 2, p[2]]);
    for (let i = 0; i < hoops; i++) { disc(g, [r * 1.05 + 0.05, r * 1.05 + 0.05, 0.13, cols], M.rusted, [p[0], p[1] + h * ((i + 0.6) / hoops), p[2]]); box(g, [0.24, 0.2, 0.12], M.rusted, [p[0], p[1] + h * ((i + 0.6) / hoops), p[2] + r * 1.05 + 0.09], null, false); }
    for (let i = -3; i <= 3; i++) { const x = (i / 3.5) * r; board(g, [r * 0.28, 0.1, 2 * Math.sqrt(Math.max(0.05, r * r - x * x)) + 0.24], i % 2 ? M.timber : M.timberDark, [p[0] + x, p[1] + h + 0.06, p[2]]); }
  };
  /** A cask: bellied staves, two hoops, a head let in at each end. */
  const CASK = [0, 0.22, 0.5, 0.78, 1].map(t => [t, 1 - 0.14 * (2 * t - 1) ** 2]);
  const cask = (g, p, { r = 0.38, h = 0.98, rot = null, mat = M.timber, cast = true } = {}) => {
    const b = new THREE.Group(); b.position.set(...p); if (rot) b.rotation.set(...rot); g.add(b);
    turned(b, [[0, -h / 2 + 0.05], [r * 0.8, -h / 2 + 0.05], ...CASK.map(([t, f]) => [r * f, (t - 0.5) * h]), [r * 0.8, h / 2 - 0.05], [0, h / 2 - 0.05]], mat, [0, 0, 0], 16, cast);
    for (const t of [0.1, 0.3, 0.7, 0.9]) bar(b, [0, (t - 0.5) * h - 0.035, 0], [0, (t - 0.5) * h + 0.035, 0], r * (1 - 0.14 * (2 * t - 1) ** 2) + 0.012, M.rusted, { seg: 16 });
    return b;
  };
  const crate = (g, [sx, sy, sz], p, yaw = 0) => {
    const b = new THREE.Group(); b.position.set(...p); b.rotation.y = yaw; g.add(b);
    board(b, [sx - 0.06, sy - 0.04, sz - 0.06], M.timberDark, [0, sy / 2, 0]);
    for (const x of [-1, 1]) for (const z of [-1, 1]) board(b, [0.09, sy, 0.09], M.timber, [x * (sx / 2 - 0.045), sy / 2, z * (sz / 2 - 0.045)], null, false);
    for (const y of [0.05, sy - 0.05]) for (const e of [-1, 1]) { board(b, [sx - 0.18, 0.09, 0.04], M.timber, [0, y, e * (sz / 2 - 0.02)], null, false); board(b, [0.04, 0.09, sz - 0.18], M.timber, [e * (sx / 2 - 0.02), y, 0], null, false); }
    return b;
  };
  /** Split logs stacked end on: `n` along, `m` high, their ends toward z. */
  const logs = (g, [x, y, z], n, m, L = 1.2, r = 0.15, seed = 1) => { for (let j = 0; j < m; j++) for (let i = 0; i < n - (j % 2); i++) { const rr = r * (0.82 + 0.2 * jit(i + j * 17, seed)); disc(g, [rr, rr, L * (0.93 + 0.1 * jit(i * 3 + j, seed + 1)), 7], (i + j) % 3 ? M.bark : M.timber, [x + (i - (n - 1) / 2 + (j % 2) * 0.5) * r * 2.04, y + r + j * r * 1.76, z + (jit(i + j * 7, seed + 2) - 0.5) * 0.08], [Math.PI / 2, 0, 0], true); } };

  /** A handrail through `pts` ([x, y, z] of the floor). */
  const rail = (g, pts, { h = 1.0, every = 1.8, mat = M.darkSteel, r = 0.024 } = {}) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]]; const n = Math.max(1, Math.round(span(a, b) / every)); const at = (t, y) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + y, a[2] + (b[2] - a[2]) * t];
      for (let j = i ? 1 : 0; j <= n; j++) bar(g, at(j / n, 0), at(j / n, h), r, mat, { seg: 5 });
      for (const y of [h * 0.52, h]) bar(g, at(0, y), at(1, y), r, mat, { seg: 5 });
    }
  };
  /** A ladder up the outside of something: foot at `p`, `h` high, facing `yaw`. */
  const ladder = (g, p, h, yaw = 0, mat = M.darkSteel) => {
    const b = new THREE.Group(); b.position.set(...p); b.rotation.y = yaw; g.add(b);
    for (const s of [-0.22, 0.22]) board(b, [0.05, h, 0.035], mat, [s, h / 2, 0], null, false);
    for (let y = 0.3; y < h; y += 0.34) bar(b, [-0.21, y, 0], [0.21, y, 0], 0.013, mat, { seg: 5 });
  };
  /** A ring of grating round a column, with its rail. */
  const gallery = (g, d, [x, y, z], r0, r1, { rails = true, mat = M.darkSteel } = {}) => {
    turned(g, [[r0, y], [r1, y], [r1, y + 0.08], [r0, y + 0.08]], mat, [x, 0, z], 20);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; bar(g, [x + Math.sin(a) * r0, y - 0.55, z + Math.cos(a) * r0], [x + Math.sin(a) * (r1 - 0.1), y, z + Math.cos(a) * (r1 - 0.1)], 0.035, mat, { seg: 5 }); }
    if (rails) rail(d, Array.from({ length: 13 }, (_, i) => [x + Math.sin((i / 12) * TAU) * (r1 - 0.05), y + 0.08, z + Math.cos((i / 12) * TAU) * (r1 - 0.05)]), { every: 9 });
  };
  /** A gate valve on a pipe: body, bonnet, stem and hand wheel, its stem along `dir`. */
  const valve = (g, p, r, dir = [0, 1, 0], mat = M.rusted) => {
    const b = new THREE.Group(); b.position.set(...p); b.quaternion.setFromUnitVectors(UP, new THREE.Vector3(...dir).normalize()); g.add(b);
    k.add(b, new THREE.SphereGeometry(r * 1.7, 10, 7), mat, [0, 0, 0], null, false); disc(b, [r * 0.8, r * 1.1, r * 1.8, 10], mat, [0, r * 1.9, 0]); bar(b, [0, r * 2.4, 0], [0, r * 4.6, 0], 0.02, M.steel, { seg: 5 });
    const R = Math.max(0.13, r * 1.7); k.add(b, new THREE.TorusGeometry(R, 0.018, 5, 16), mat, [0, r * 4.4, 0], [Math.PI / 2, 0, 0], false); for (const a of [0, Math.PI / 2]) board(b, [R * 2, 0.02, 0.025], mat, [0, r * 4.4, 0], [0, a, 0], false);
  };
  /** A dial facing +z of its own frame. */
  const gauge = (g, p, yaw = 0, r = 0.12) => {
    const b = new THREE.Group(); b.position.set(...p); b.rotation.y = yaw; g.add(b); const face = [Math.PI / 2, 0, 0];
    disc(b, [r, r, 0.07, 16], M.brass, [0, 0, 0.035], face); disc(b, [r * 0.84, r * 0.84, 0.012, 16], M.case, [0, 0, 0.074], face); const turn = -1.5 + 2.1 * jit(p[0] * 3.1 + p[1] * 5.7, 4); board(b, [0.012, r * 0.72, 0.006], M.pitch, [-Math.sin(turn) * r * 0.22, Math.cos(turn) * r * 0.22, 0.084], [0, 0, turn], false);
  };
  /** A lantern that only glows; the ones that light the ground are `k.lamp`. */
  const lantern = (g, [x, y, z], hang = 0.3) => {
    disc(g, [0.028, 0.042, 0.12, 10], M.lantern, [x, y - 0.02, z]); disc(g, [0.075, 0.085, 0.05, 14], M.darkSteel, [x, y - 0.105, z]);
    turned(g, [[0.125, 0], [0.125, 0.012], [0.06, 0.07], [0.045, 0.075], [0.045, 0.12], [0.02, 0.13], [0, 0.13]], M.darkSteel, [x, y + 0.09, z], 14, false);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; bar(g, [x + Math.sin(a) * 0.076, y - 0.09, z + Math.cos(a) * 0.076], [x + Math.sin(a) * 0.07, y + 0.1, z + Math.cos(a) * 0.07], 0.006, M.darkSteel, { seg: 4 }); }
    for (const h of [-0.04, 0.03]) k.add(g, new THREE.TorusGeometry(0.075, 0.004, 4, 14), M.darkSteel, [x, y + h, z], [Math.PI / 2, 0, 0], false);
    k.add(g, new THREE.TorusGeometry(0.05, 0.005, 4, 10, Math.PI), M.darkSteel, [x, y + 0.21, z], null, false);
    if (hang) bar(g, [x, y + 0.25, z], [x, y + 0.25 + hang, z], 0.009, M.darkSteel, { seg: 5 });
  };
  /** A coil of rope lying on the ground. */
  const coil = (g, [x, y, z], r = 0.3) => { for (let i = 0; i < 3; i++) k.add(g, new THREE.TorusGeometry(r - i * 0.012, 0.035, 5, 16), M.sack, [x + 0.01 * i, y + 0.035 + i * 0.062, z], [Math.PI / 2, 0, 0], false); };
  /** Two iron rails on sleepers let into the ground, from `a` to `b` ([x, z]). */
  const track = (g, d, [ax, az], [bx, bz], gauge0 = 0.5) => {
    const L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az), c = Math.cos(yaw), s = Math.sin(yaw), mid = [(ax + bx) / 2, (az + bz) / 2];
    for (const e of [-1, 1]) board(g, [0.06, 0.09, L], M.rusted, [mid[0] + e * gauge0 * c, 0.055, mid[1] - e * gauge0 * s], [0, yaw, 0], false);
    for (let t = 0.3; t < L; t += 0.75) board(d, [gauge0 * 2 + 0.5, 0.05, 0.2], M.timberDark, [ax + s * t, 0.0, az + c * t], [0, yaw, 0], false);
  };
  /** A piled deck in the lake, `W` by `D`, its boards' top at `y` over the piece's own floor. */
  const deck = (g, d, W, D, y, { step = 3, foot = -2.2 } = {}) => {
    const nx = Math.max(1, Math.round((W - 0.8) / step)), nz = Math.max(1, Math.round((D - 0.8) / step));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = -W / 2 + 0.4 + ((W - 0.8) * i) / nx, z = -D / 2 + 0.4 + ((D - 0.8) * j) / nz; disc(g, [0.19, 0.24, y - foot - 0.4, 9], M.timberDark, [x, (y + foot - 0.4) / 2, z], [(jit(i + j * 9) - 0.5) * 0.04, 0, (jit(i * 5 + j) - 0.5) * 0.04], true); }
    for (let j = 0; j <= nz; j++) board(g, [W, 0.3, 0.26], M.timberDark, [0, y - 0.28, -D / 2 + 0.4 + ((D - 0.8) * j) / nz]);
    const n = Math.round(W / 0.44); for (let i = 0; i < n; i++) board(g, [W / n - 0.018, 0.1, D + (jit(i, 3) - 0.5) * 0.24], i % 3 ? M.timber : M.timberDark, [-W / 2 + (W * (i + 0.5)) / n, y - 0.06 - 0.012 * jit(i, 7), 0]);
    void d;
  };
  /** One brick, or any laid block, `size` metres. */
  const brick = ([x, y, z], i = 0) => chamferBoxGeometry(x, y, z, 0.012, [jit(i) * 3, jit(i, 2) * 3]);
  /** A floor laid over the ground from (x0, z0) to (x1, z1): boards along x with their joints staggered, a finger proud of the pitch. */
  const boards = (g, [x0, x1, z0, z1], mats, { wide = 0.34, y = 0.012, thick = 0.045 } = {}) => {
    const n = Math.round((z1 - z0) / wide), dz = (z1 - z0) / n;
    for (let i = 0; i < n; i++) { const cut = x0 + (x1 - x0) * (0.3 + 0.4 * jit(i, 3)); for (const [a, b] of [[x0, cut], [cut, x1]]) board(g, [b - a - 0.008, thick, dz - 0.01], mats[Math.floor(jit(i + a, 5) * mats.length)], [(a + b) / 2, y + 0.006 * jit(i + b, 6), z0 + dz * (i + 0.5)], null, false, 0.15); }
  };
  return { ...k, M, boards, brick, board, box, rivets, rivetRing, bar, spar, disc, collar, run, turned, wall, roof, truss, planking, tank, tun, cask, crate, logs, rail, ladder, gallery, valve, gauge, lantern, coil, track, deck };
}

/** One thing of the works: its body `g`, its detail `d` (inside `g` until the world is baked), and the discs that stop a walker, in its own frame. */
export class Piece {
  constructor(w, name, { x, z, yaw = 0, y = null }) {
    this.w = w; this.name = name; this.discs = []; this.movers = [];
    this.g = new THREE.Group(); this.g.name = name; this.g.position.set(x, y ?? w.getTerrainHeight(x, z), z); this.g.rotation.y = yaw; this.g.userData.works = true;
    this.d = new THREE.Group(); this.d.name = `${name}-detail`; this.g.add(this.d);
    this.c = Math.cos(yaw); this.s = Math.sin(yaw);
  }
  world(lx, lz) { return [this.g.position.x + lx * this.c + lz * this.s, this.g.position.z - lx * this.s + lz * this.c]; }
  /** The ground at a point of this frame, over the frame's own floor. */
  ground(lx, lz) { return this.w.getTerrainHeight(...this.world(lx, lz)) - this.g.position.y; }
  stop(lx, lz, r) { this.discs.push([lx, lz, r]); return this; }
  /** A line nobody walks through. */
  bar([x0, z0], [x1, z1], r = 0.4) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / (r * 1.25))); for (let i = 0; i <= n; i++) this.stop(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, r); return this; }
  /** A box nobody walks through: its edge, and its middle. */
  block(x0, x1, z0, z1, r = 0.35) { const [a, b, c, e] = [x0 + r, x1 - r, z0 + r, z1 - r]; if (b <= a || e <= c) { const q = Math.min(x1 - x0, z1 - z0) / 2; return x1 - x0 > z1 - z0 ? this.bar([x0 + q, (z0 + z1) / 2], [x1 - q, (z0 + z1) / 2], q) : this.bar([(x0 + x1) / 2, z0 + q], [(x0 + x1) / 2, z1 - q], q); } this.bar([a, c], [b, c], r).bar([b, c], [b, e], r).bar([b, e], [a, e], r).bar([a, e], [a, c], r); return this; }
  /** A part that moves: its own group, never merged with what stands still. */
  mover(name, p) { const m = new THREE.Group(); m.name = name; m.position.set(...p); m.userData.mover = true; m.userData.noMerge = true; this.g.add(m); this.movers.push(m); return m; }
  colliders() { return this.discs.map(([x, z, r]) => { const [wx, wz] = this.world(x, z); return { x: wx, z: wz, radius: r }; }); }
}
