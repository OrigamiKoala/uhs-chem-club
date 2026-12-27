/**
 * bellows/parts.js — the sections and fittings the works is put together from: rolled beams and angles, tube, pipe with its elbows, bolted
 * flanges, dished heads, turned castings, handrail, ladders. Every builder in this folder draws from here, so a flange is a flange with bolts
 * in it wherever it is met.
 *
 * `bucketer()` collects them per material and `flush` turns each collection into meshes, one per material and per `CELL` metres of the works,
 * so what is behind the player is not drawn. Skins that are laid from the world (`materials/scan-skin.js`, `box: true`) need no uvs; a piece
 * whose skin has to run on round it (a drum's plates, a pipe's jacket, a bag's gores) carries its own, in metres.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { kit, round as coarse } from '../lib/lite.js';

const V = a => new THREE.Vector3(...a);
const UP = new THREE.Vector3(0, 1, 0), EAST = new THREE.Vector3(1, 0, 0);
const _m = new THREE.Matrix4();

/** A frame whose z runs from a to b, its y as near upright as it can be. */
function frame(a, b, up = null) {
  const z = b.clone().sub(a).normalize();
  const x = (up || (Math.abs(z.y) > 0.99 ? EAST : UP)).clone().cross(z).normalize();
  return _m.makeBasis(x, z.clone().cross(x), z).setPosition(a);
}

/** Segments round a body of radius `r`: as asked, or fewer in the light version (`lib/lite.js`). */
const cut = (seg, r) => (!kit.lite ? seg : r > 4 ? Math.min(seg, 32) : coarse(seg, r));

/* ---------------------------------------------------------------- shapes */

/** A box with every edge taken off by `r`, 44 triangles, flat faces: nothing made of plate or poured concrete has a knife edge. */
export function chamferBox(sx, sy, sz, r) {
  const h = [sx / 2, sy / 2, sz / 2], pos = [], nor = [], idx = [];
  const quad = (pts, n) => { const b = pos.length / 3; for (const p of pts) { pos.push(...p); nor.push(...n); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const S = Math.SQRT1_2;
  for (let a = 0; a < 3; a++) {
    const u = (a + 1) % 3, v = (a + 2) % 3;
    for (const s of [-1, 1]) {
      const at = (p, q) => { const o = [0, 0, 0]; o[a] = s * h[a]; o[u] = p * (h[u] - r); o[v] = q * (h[v] - r); return o; };
      const n = [0, 0, 0]; n[a] = s;
      quad(s > 0 ? [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)] : [at(-1, -1), at(-1, 1), at(1, 1), at(1, -1)], n);
      // The edge between this face and the next axis' face.
      for (const t of [-1, 1]) {
        const e = (p, q) => { const o = [0, 0, 0]; o[a] = s * (h[a] - (p ? r : 0)); o[u] = t * (h[u] - (p ? 0 : r)); o[v] = q * (h[v] - r); return o; };
        const m = [0, 0, 0]; m[a] = s * S; m[u] = t * S;
        const f = [e(0, -1), e(1, -1), e(1, 1), e(0, 1)];
        quad(s * t > 0 ? f : f.reverse(), m);
      }
    }
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) {
    const k = 1 / Math.sqrt(3), i = pos.length / 3;
    const p = [[a * h[0], b * (h[1] - r), c * (h[2] - r)], [a * (h[0] - r), b * h[1], c * (h[2] - r)], [a * (h[0] - r), b * (h[1] - r), c * h[2]]];
    if (a * b * c < 0) p.reverse();
    for (const q of p) { pos.push(...q); nor.push(a * k, b * k, c * k); }
    idx.push(i, i + 1, i + 2);
  }
  return geometry(pos, nor, null, idx);
}
/** The chamfer a built box takes: only slabs, walls and members big enough to show one. */
function chamferFor(sx, sy, sz) {
  const lo = Math.min(sx, sy, sz), hi = Math.max(sx, sy, sz);
  return lo < 0.18 || hi < 1.2 ? 0 : Math.min(0.045, lo * 0.14);
}

export function geometry(pos, nor, uv, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', uv ? new THREE.Float32BufferAttribute(uv, 2) : new THREE.BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  g.setIndex(idx);
  return g;
}

/** A flat section (points anticlockwise, seen looking back along the bar) drawn along z for `len`; `caps` closes its ends. */
function extrude(pts, len, caps = true) {
  const pos = [], nor = [], idx = [];
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
    const L = Math.hypot(x1 - x0, y1 - y0) || 1, n = [(y1 - y0) / L, -(x1 - x0) / L, 0], b = pos.length / 3;
    pos.push(x0, y0, 0, x1, y1, 0, x1, y1, len, x0, y0, len);
    nor.push(...n, ...n, ...n, ...n);
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  if (caps) {
    const tri = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(...p)), []);
    for (const [z, s] of [[0, -1], [len, 1]]) {
      const b = pos.length / 3;
      for (const [x, y] of pts) { pos.push(x, y, z); nor.push(0, 0, s); }
      for (const [i, j, k] of tri) idx.push(...(s > 0 ? [b + i, b + j, b + k] : [b + k, b + j, b + i]));
    }
  }
  return geometry(pos, nor, null, idx);
}
const iSection = (h, w) => {
  const t = Math.max(0.012, h * 0.055), q = Math.max(0.008, w * 0.035), a = w / 2, b = h / 2;
  return [[-a, -b], [a, -b], [a, -b + t], [q, -b + t], [q, b - t], [a, b - t], [a, b], [-a, b], [-a, b - t], [-q, b - t], [-q, -b + t], [-a, -b + t]];
};
const lSection = s => { const t = Math.max(0.008, s * 0.12); return [[0, 0], [s, 0], [s, t], [t, t], [t, s], [0, s]]; };
const cSection = (h, w) => { const t = Math.max(0.01, h * 0.05), b = h / 2; return [[0, -b], [w, -b], [w, -b + t], [t, -b + t], [t, b - t], [w, b - t], [w, b], [0, b]]; };

/**
 * A body of revolution from a profile of `[r, y]` points, bottom to top. Each step is its own band, so a flange's face, its edge and the body
 * above it keep crisp corners; three points nearly in line share a smoothed normal. `uv` in metres: round it (a whole number of `tile`s), and up.
 */
export function turned(profile, seg = 32, { tile = 1, arc = Math.PI * 2, from = 0 } = {}) {
  seg = cut(seg, Math.max(...profile.map(p => p[0])));
  const pos = [], nor = [], uv = [], idx = [];
  const R = Math.max(...profile.map(p => p[0]));
  const round = arc >= Math.PI * 2 - 1e-6 ? Math.max(1, Math.round(arc * R / tile)) * tile : arc * R;
  const dirs = profile.slice(1).map((p, i) => { const dr = p[0] - profile[i][0], dy = p[1] - profile[i][1], L = Math.hypot(dr, dy) || 1; return [dy / L, -dr / L]; });
  let up = 0;
  for (let k = 0; k < dirs.length; k++) {
    const [r0, y0] = profile[k], [r1, y1] = profile[k + 1], L = Math.hypot(r1 - r0, y1 - y0);
    const soft = (a, b) => { if (!a || !b || a[0] * b[0] + a[1] * b[1] < 0.8) return null; const n = [a[0] + b[0], a[1] + b[1]], q = Math.hypot(...n); return [n[0] / q, n[1] / q]; };
    const n0 = soft(dirs[k - 1], dirs[k]) || dirs[k], n1 = soft(dirs[k], dirs[k + 1]) || dirs[k], b = pos.length / 3;
    for (let i = 0; i <= seg; i++) {
      const a = from + arc * i / seg, s = Math.sin(a), c = Math.cos(a);
      pos.push(r0 * s, y0, r0 * c, r1 * s, y1, r1 * c);
      nor.push(n0[0] * s, n0[1], n0[0] * c, n1[0] * s, n1[1], n1[0] * c);
      uv.push(round * i / seg, up, round * i / seg, up + L);
      if (i < seg) { const j = b + i * 2; idx.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); }
    }
    up += L;
  }
  return geometry(pos, nor, uv, idx);
}
/** A pressure vessel's profile standing on y0: a dished head (2:1), a barrel, a dished head. */
export function vesselProfile(r, y0, h, n = 7) {
  const out = [];
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 * (1 - i / n); out.push([Math.max(0.001, r * Math.cos(a)), y0 + r / 2 + Math.sin(a) * r / 2]); }
  for (let i = 0; i <= n; i++) { const a = Math.PI / 2 * i / n; out.push([Math.max(0.001, r * Math.cos(a)), y0 + h - r / 2 + Math.sin(a) * r / 2]); }
  return out;
}

/** A tube of radius `r` along a list of points, each corner turned on an elbow of radius `bend` (times r). uv in metres: along it, and round it. */
export function tube(pts, r, { seg = 12, bend = 2.2, caps = false, closed = false } = {}) {
  seg = Math.min(seg, cut(seg, r * 2));
  const P = pts.map(V), path = [];
  const add = (p, t) => path.push([p, t]);
  if (closed) for (let i = 0; i < P.length; i++) add(P[i], P[(i + 1) % P.length].clone().sub(P[(i + P.length - 1) % P.length]).normalize());
  if (closed) path.push([P[0].clone(), path[0][1].clone()]);
  if (!closed) {
    add(P[0], P[1].clone().sub(P[0]).normalize());
    for (let i = 1; i < P.length - 1; i++) {
      const u = P[i].clone().sub(P[i - 1]), w = P[i + 1].clone().sub(P[i]), lu = u.length(), lw = w.length();
      u.divideScalar(lu); w.divideScalar(lw);
      const turn = Math.acos(THREE.MathUtils.clamp(u.dot(w), -1, 1));
      if (turn < 0.02) { add(P[i], u); continue; }
      const cut = Math.min(bend * r * Math.tan(turn / 2), lu * 0.49, lw * 0.49), R = cut / Math.tan(turn / 2);
      const start = P[i].clone().addScaledVector(u, -cut), side = w.clone().addScaledVector(u, -u.dot(w)).normalize();
      const n = Math.max(2, Math.ceil(turn / 0.26));
      for (let k = 0; k <= n; k++) {
        const a = turn * k / n;
        add(start.clone().addScaledVector(u, Math.sin(a) * R).addScaledVector(side, (1 - Math.cos(a)) * R), u.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a)));
      }
    }
    add(P[P.length - 1], P[P.length - 1].clone().sub(P[P.length - 2]).normalize());
  }
  const pos = [], nor = [], uv = [], idx = [], q = new THREE.Quaternion();
  const n = (Math.abs(path[0][1].y) > 0.9 ? EAST : UP).clone().cross(path[0][1]).normalize();
  let along = 0;
  path.forEach(([p, t], k) => {
    if (k) { q.setFromUnitVectors(path[k - 1][1], t); n.applyQuaternion(q).addScaledVector(t, -n.dot(t)).normalize(); along += p.distanceTo(path[k - 1][0]); }
    const b = t.clone().cross(n);
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), x = n.x * c + b.x * s, y = n.y * c + b.y * s, z = n.z * c + b.z * s;
      pos.push(p.x + x * r, p.y + y * r, p.z + z * r); nor.push(x, y, z); uv.push(along, a * r);
      if (k && i < seg) { const j = (k - 1) * (seg + 1) + i, l = j + seg + 1; idx.push(j, j + 1, l, l, j + 1, l + 1); }
    }
  });
  if (caps) for (const [k, s] of [[0, -1], [path.length - 1, 1]]) {
    const [p, t] = path[k], b = pos.length / 3, ring = k * (seg + 1);
    pos.push(p.x, p.y, p.z); nor.push(t.x * s, t.y * s, t.z * s); uv.push(0, 0);
    for (let i = 0; i <= seg; i++) { pos.push(...pos.slice((ring + i) * 3, (ring + i) * 3 + 3)); nor.push(t.x * s, t.y * s, t.z * s); uv.push(0, 0); }
    for (let i = 0; i < seg; i++) idx.push(...(s > 0 ? [b, b + 1 + i, b + 2 + i] : [b, b + 2 + i, b + 1 + i]));
  }
  return geometry(pos, nor, uv, idx);
}

/* ---------------------------------------------------------------- the buckets */

/** How much of the works one mesh holds, metres a side. */
const CELL = 84;

export function bucketer() {
  const buckets = new Map();
  const push = (key, g) => { let a = buckets.get(key); if (!a) { a = []; buckets.set(key, a); } a.push(g); return g; };
  const place = (g, x, y, z, rx, ry, rz) => { if (rx || ry || rz) g.rotateX(rx).rotateY(ry).rotateZ(rz); return g.translate(x, y, z); };
  const box = (key, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0) => {
    if (sx <= 0.001 || sy <= 0.001 || sz <= 0.001) return;
    const r = key === 'glass' || key === 'lantern' ? 0 : chamferFor(sx, sy, sz);
    push(key, place(r > 0 ? chamferBox(sx, sy, sz, r) : new THREE.BoxGeometry(sx, sy, sz), x, y, z, rx, ry, rz));
  };
  /** A box spanning [x0, x1] x [y0, y1] x [z0, z1]. */
  const span = (key, x0, x1, y0, y1, z0, z1) => box(key, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const cyl = (key, rt, rb, h, seg, x, y, z, rx = 0, ry = 0, rz = 0) => push(key, place(new THREE.CylinderGeometry(rt, rb, h, cut(seg, Math.max(rt, rb))), x, y, z, rx, ry, rz));
  const along = (key, g, a, b, up) => push(key, g.applyMatrix4(frame(V(a), V(b), up)));
  const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  /** A bar of section w x h from point a to point b. */
  const beam = (key, a, b, w, h) => { const L = len(a, b); if (L > 0.01) along(key, new THREE.BoxGeometry(w, h, L).translate(0, 0, L / 2), a, b); };
  /** A rolled beam: I section `h` deep and `w` across the flanges. */
  const ibeam = (key, a, b, h, w, up = null) => { const L = len(a, b); if (L > 0.01) along(key, extrude(iSection(h, w), L), a, b, up); };
  /** An angle, its heel on the line. */
  const angle = (key, a, b, s, up = null) => { const L = len(a, b); if (L > 0.01) along(key, extrude(lSection(s), L), a, b, up); };
  /** A channel, its back on the line. */
  const channel = (key, a, b, h, w, up = null) => { const L = len(a, b); if (L > 0.01) along(key, extrude(cSection(h, w), L), a, b, up); };
  /** A round bar from a to b. */
  const rod = (key, a, b, r, seg = 8) => { if (len(a, b) > 0.01) push(key, tube([a, b], r, { seg, caps: r > 0.02 })); };
  /** Pipe through a list of points, on elbows. */
  const pipe = (key, pts, r, o = {}) => {
    const g = push(key, tube(pts, r, { seg: r > 0.3 ? 20 : r > 0.1 ? 14 : 8, caps: true, ...o }));
    // A bent pipe is measured leg by leg: one box round all of it would claim the empty corner it turns.
    g.userData.legs = pts.slice(1).map((p, i) => new THREE.Box3().setFromPoints([V(pts[i]), V(p)]).expandByScalar(r));
    return g;
  };
  /** A bolted pair of flanges on a pipe of radius `r` at `p`, facing along `d`. */
  const flange = (key, p, d, r, { t = 0.05, bolts = Math.max(6, Math.round(r * 34)), out = 1.5, bolt = 'bolt' } = {}) => {
    const dir = V(d).normalize(), at = V(p), R = Math.max(r + 0.05, r * out);
    const g = turned([[0.001, -t], [R, -t], [R, -t * 0.08], [R * 0.985, 0], [R, t * 0.08], [R, t], [0.001, t]], Math.max(14, Math.round(R * 46)));
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir)).translate(at.x, at.y, at.z);
    push(key, g);
    const x = (Math.abs(dir.y) > 0.9 ? EAST : UP).clone().cross(dir).normalize(), y = dir.clone().cross(x), c = (R + r) / 2, b = Math.max(0.012, Math.min(0.04, (R - r) * 0.26));
    for (let i = 0; i < bolts; i++) {
      const a = (i + 0.5) / bolts * Math.PI * 2, q = at.clone().addScaledVector(x, Math.cos(a) * c).addScaledVector(y, Math.sin(a) * c);
      const h = new THREE.CylinderGeometry(b, b, t * 2 + b * 2.6, 6);
      push(bolt, h.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir)).translate(q.x, q.y, q.z));
    }
  };
  const geo = (key, g) => push(key, g);
  /** A turned body stood at (x, y, z), or lying along `axis` ('x' or 'z'). */
  const turn = (key, profile, x, y, z, { seg = 32, axis = 'y', tile = 1 } = {}) => {
    const g = turned(profile, seg, { tile });
    if (axis === 'z') g.rotateX(Math.PI / 2); else if (axis === 'x') g.rotateZ(-Math.PI / 2);
    return push(key, g.translate(x, y, z));
  };
  const ring = (key, R, r, x, y, z, { axis = 'y', seg = 64, tubeSeg = 8 } = {}) => {
    const g = new THREE.TorusGeometry(R, r, kit.lite ? 4 : tubeSeg, cut(seg, R * 2));
    if (axis === 'y') g.rotateX(Math.PI / 2); else if (axis === 'x') g.rotateY(Math.PI / 2);
    return push(key, g.translate(x, y, z));
  };
  /** A hexahedron from its underside and its top, each four corners the same way round (anticlockwise from above). */
  const hexa = (key, lo, hi) => {
    const pos = [], nor = [], idx = [];
    const quad = (a, b, c, d) => {
      const n = V(b).sub(V(a)).cross(V(d).sub(V(a))).normalize(), i = pos.length / 3;
      for (const p of [a, b, c, d]) { pos.push(...p); nor.push(n.x, n.y, n.z); }
      idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    };
    quad(...hi); quad(lo[3], lo[2], lo[1], lo[0]);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(lo[i], lo[j], hi[j], hi[i]); }
    push(key, geometry(pos, nor, null, idx));
  };
  /** Hex heads in a row or anywhere: `[x, y, z]`, standing out along `d`. */
  const bolts = (pts, d, r = 0.022, h = 0.03, key = 'bolt') => {
    const q = new THREE.Quaternion().setFromUnitVectors(UP, V(d).normalize());
    for (const p of pts) push(key, new THREE.CylinderGeometry(r, r, h, 6).applyQuaternion(q).translate(...p));
  };
  /**
   * Handrail from a to b (points on the floor): two tubes on posts at most 1.6 m apart, each on a bolted foot, and a toe board. `out` points to
   * the side it stands on.
   */
  const handrail = (a, b, { H = 1.1, toe = true, key = 'rail', feet = true, seg = 6 } = {}) => {
    const L = len(a, b), n = Math.max(1, Math.ceil(L / 1.6)), up = (p, h) => [p[0], p[1] + h, p[2]], at = t => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);
    rod(key, up(a, H), up(b, H), 0.024, seg);
    rod(key, up(a, H * 0.53), up(b, H * 0.53), 0.019, seg);
    if (toe) beam(key, up(a, 0.085), up(b, 0.085), 0.008, 0.15);
    for (let i = 0; i <= n; i++) {
      const p = at(i / n);
      rod(key, p, up(p, H), 0.022, seg);
      if (feet) box(key, 0.13, 0.014, 0.13, p[0], p[1] + 0.012, p[2]);
    }
  };
  /** A ladder up a wall from `a` (its foot, middle of the rungs), `h` high, its rungs across `w` ('x' or 'z'), caged from 2.4 m on the side `d`. */
  const ladder = (a, h, w, d, { cage = true, key = 'rail', half = 0.23 } = {}) => {
    const [x, y, z] = a, off = s => (w === 'x' ? [x + s, z] : [x, z + s]);
    for (const s of [-half, half]) { const [px, pz] = off(s); box(key, w === 'x' ? 0.012 : 0.06, h, w === 'x' ? 0.06 : 0.012, px, y + h / 2, pz); }
    for (let r = 0.3; r < h - 0.05; r += 0.3) { const p = off(-half), q = off(half); rod(key, [p[0], y + r, p[1]], [q[0], y + r, q[1]], 0.012, 6); }
    if (!cage || h < 4) return;
    const hoop = yy => Array.from({ length: 9 }, (_, i) => { const t = Math.PI * i / 8, s = -Math.cos(t) * 0.36, o = 0.06 + Math.sin(t) * 0.66; return w === 'x' ? [x + s, yy, z + d * o] : [x + d * o, yy, z + s]; });
    for (let r = 2.4; r < h + 0.9; r += 1.1) { const p = hoop(y + r); for (let i = 0; i < 8; i++) beam(key, p[i], p[i + 1], 0.008, 0.05); }
    const lo = hoop(y + 2.4), hi = hoop(y + 2.4 + Math.floor((h - 1.5) / 1.1) * 1.1);
    for (const i of [1, 2, 4, 6, 7]) beam(key, lo[i], hi[i], 0.04, 0.008);
  };
  return { buckets, box, span, cyl, beam, ibeam, angle, channel, rod, pipe, flange, geo, turn, ring, hexa, bolts, handrail, ladder };
}

/** Turn what was collected into meshes: one per material and per cell. */
export function flush(ctx, buckets, group, prefix, { phys = 'ground', shadow = true, cell = CELL } = {}) {
  const c = new THREE.Vector3();
  for (const [key, geos] of buckets) {
    if (key === 'bolt' && !ctx.t4) continue;      // a phone's screen cannot show a bolt head
    const cells = new Map();
    for (const g of geos) {
      g.computeBoundingBox();
      const s = g.boundingBox.getSize(c), big = Math.max(s.x, s.z) > cell * 1.5;
      g.boundingBox.getCenter(c);
      const k = big ? 'big' : `${Math.floor(c.x / cell)},${Math.floor(c.z / cell)}`;
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(g);
    }
    for (const list of cells.values()) {
      for (const g of list) if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
      const boxes = phys === 'ground' ? null : list.flatMap(g => g.userData.legs || g.boundingBox.clone());
      const merged = mergeGeometries(list, false);
      for (const g of list) g.dispose();
      if (!merged) throw new Error(`bellows parts: ${prefix}:${key} would not merge`);
      ctx.own(merged);
      const mesh = new THREE.Mesh(merged, ctx.M[key] || ctx.M.steel);
      mesh.name = `${prefix}:${key}`;
      mesh.castShadow = ctx.t4 && shadow && !['glass', 'lantern', 'bolt', 'leg', 'dial', 'glassShade'].includes(key);
      mesh.receiveShadow = ctx.t4;
      if (phys) mesh.userData.phys = phys;
      if (boxes) mesh.userData.partBoxes = boxes;    // what it was made of, for the overlap and bench checks (tools/lib/overlap.mjs)
      mesh.userData.noWeather = true;
      group.add(mesh);
    }
  }
}
