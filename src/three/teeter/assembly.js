/**
 * teeter/assembly.js — The builder the big works share (the aqueduct, the thorn works, the incline, the mills, the cascade).
 *
 * A landmark is hundreds of parts and must cost a handful of draws. An `Assembly` takes parts one at a time, already in the
 * world's frame (or in a frame set by `at`), and `done()` hands back ONE group with one mesh per material per 40 m square.
 * It keeps every part's box in `userData.partBoxes`, which is what the overlap check reads, so a lattice viaduct is measured
 * by its members and not by the box round the whole of it.
 *
 * Stone and brick take their uvs from the finished part's WORLD position in metres (as `terrain.js` does), so courses run on
 * from one block to the next; everything else keeps the kit's metre uvs with a seeded offset. A material with
 * `vertexColors` gets a colour on every part (`tint`, white if none is given).
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { chamferBoxGeometry, turnedGeometry } from '../kettle/kit.js';
import { makeRng, hashStr } from '../materials/pbr-kit.js';
import { kit } from '../lib/lite.js';
import { heapGeometry, curtainGeometry } from './salt.js';

const UP = new THREE.Vector3(0, 1, 0);
const ONE = new THREE.Vector3(1, 1, 1);
const V = a => new THREE.Vector3(a[0], a[1], a[2]);
/** Materials laid in world metres: masonry that must course through from part to part. */
const COURSED = new Set(['masonry', 'coping', 'kerb', 'flags', 'vault', 'brick', 'lime']);

/** Facets round a rod or a drum of radius `r` seen from past thirty metres. */
const fewer = (seg, r) => Math.min(seg, r > 1.2 ? 20 : r > 0.4 ? 12 : r > 0.12 ? 7 : 4);

export class Assembly {
  constructor(w, name, { cell = 40, whole = false } = {}) {
    this.w = w;
    this.name = name;
    this.cell = cell;
    // `whole`: it moves, or is hidden as one: its parts are never sorted by distance.
    this.whole = whole;
    this.buckets = new Map();
    this.boxes = [];
    this.parts = [];
    this.frame = new THREE.Matrix4();
    this.rnd = makeRng(hashStr(`tt:${name}`));
  }

  /** Build what `fn` adds in a frame moved to (x, y, z) and turned by `ry`. */
  at(x, y, z, ry, fn) {
    const old = this.frame;
    this.frame = old.clone().multiply(new THREE.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z));
    fn();
    this.frame = old;
  }

  /** Add a finished geometry in material `key`. `m` is its own matrix inside the current frame. */
  geo(key, g, m = null, { tint = null, solid = true, plain } = {}) {
    const mat = this.w.M[key], loose = this.w.loose && !this.whole, own = m;
    if (loose) g.computeBoundingBox();
    const size = loose ? g.boundingBox.getSize(new THREE.Vector3()).toArray().sort((a, b) => a - b) : null;
    if (!mat) throw new Error(`${this.name}: no material ${key}`);
    if (m) g.applyMatrix4(m);
    g.applyMatrix4(this.frame);
    const n = g.attributes.position.count;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (COURSED.has(key)) worldUV(g);
    else if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    if (mat.vertexColors) {
      if (!g.attributes.color || tint) {
        const c = new Float32Array(n * 3), t = tint || [1, 1, 1];
        for (let i = 0; i < n; i++) { c[i * 3] = t[0]; c[i * 3 + 1] = t[1]; c[i * 3 + 2] = t[2]; }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      }
    } else if (g.attributes.color) g.deleteAttribute('color');
    for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) g.deleteAttribute(a);
    if (!g.index) { const ix = new Uint32Array(n); for (let i = 0; i < n; i++) ix[i] = i; g.setIndex(new THREE.BufferAttribute(ix, 1)); }
    g.clearGroups();
    g.computeBoundingBox();
    const c = g.boundingBox.getCenter(new THREE.Vector3());
    // A part wholly under the hill is never seen: it is not built (`ground` is set by a work that runs into a slope).
    if (this.ground && g.boundingBox.max.y < this.ground(c.x, c.z) + 0.05) { g.dispose(); return this; }
    if (solid) this.boxes.push(g.boundingBox.clone());
    if (loose) {
      // Its plain copy is made when the works are laid out for drawing (`economy.js`), and only if it is wanted.
      const frame = this.frame, far = plain === undefined ? null : () => {
        const q = plain && plain(); if (!q) return null;
        const A = new Assembly({ M: this.w.M }, this.name, { cell: 1e6 }); A.frame = frame; A.geo(key, q, own, { tint }); return [...A.buckets.values()][0].list[0];
      };
      this.parts.push({ key, g, size, far }); return this;
    }
    // (a cell of 1000 m or more is one square: the world's middle is not a border)
    const at = v => (this.cell >= 1000 ? 0 : Math.floor(v / this.cell));
    const id = `${key}|${at(c.x)}|${at(c.z)}`;
    if (!this.buckets.has(id)) this.buckets.set(id, { key, list: [] });
    this.buckets.get(id).list.push(g);
    return this;
  }

  off() { return [this.rnd() * 7, this.rnd() * 7]; }

  /** A box. `c` is its chamfer (0 leaves a plain 12-triangle box). `taper` = [axis, r]: a stone of an arch, cut to close on its neighbours, its middle `r` from the arch's centre along y. */
  box(key, [sx, sy, sz], [x, y, z], { rot = null, c = 0, tint = null, solid = true, taper = null } = {}) {
    if (kit.lite) c = 0;
    const m = new THREE.Matrix4().compose(V([x, y, z]), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot || [0, 0, 0]))), ONE);
    const cut = g => { if (taper) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + p.getY(i) / taper[1]; if (taper[0] === 'x') p.setX(i, p.getX(i) * k); else p.setZ(i, p.getZ(i) * k); } } return g; };
    const g = cut(chamferBoxGeometry(sx, sy, sz, c, this.off()));
    return this.geo(key, g, m, { tint, solid, ...(c ? { plain: () => cut(chamferBoxGeometry(sx, sy, sz, 0)) } : {}) });
  }
  /** A box from corner to corner. */
  span(key, x0, x1, y0, y1, z0, z1, o) { return this.box(key, [x1 - x0, y1 - y0, z1 - z0], [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], o); }

  /** A squared timber or bar from `a` to `b`, `s` = [width, depth]. Its grain runs along it. */
  beam(key, a, b, s, { c = 0, tint = null, solid = true } = {}) {
    if (kit.lite) c = 0;
    const va = V(a), vb = V(b), len = va.distanceTo(vb);
    const q = new THREE.Quaternion().setFromUnitVectors(UP, vb.clone().sub(va).normalize());
    const m = new THREE.Matrix4().compose(va.add(vb).multiplyScalar(0.5), q, ONE);
    const [sx, sz] = Array.isArray(s) ? s : [s, s];
    return this.geo(key, chamferBoxGeometry(sx, len, sz, c, this.off()), m, { tint, solid, ...(c ? { plain: () => chamferBoxGeometry(sx, len, sz, 0) } : {}) });
  }
  /** A round bar from `a` to `b`. */
  rod(key, a, b, r, seg = 6, { r2 = r, tint = null, solid = true } = {}) {
    const va = V(a), vb = V(b), len = va.distanceTo(vb);
    const q = new THREE.Quaternion().setFromUnitVectors(UP, vb.clone().sub(va).normalize());
    return this.geo(key, turnedGeometry(r2, r, len, seg, { off: this.off() }), new THREE.Matrix4().compose(va.add(vb).multiplyScalar(0.5), q, ONE), { tint, solid, plain: () => turnedGeometry(r2, r, len, fewer(seg, r), { open: r < 0.12 }) });
  }
  /** A turned part standing on its centre. */
  cyl(key, rt, rb, h, seg, [x, y, z], { rot = null, bevel = 0, open = false, tint = null, solid = true } = {}) {
    const m = new THREE.Matrix4().compose(V([x, y, z]), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot || [0, 0, 0]))), ONE);
    return this.geo(key, turnedGeometry(rt, rb, h, seg, { bevel, open, off: this.off() }), m, { tint, solid, plain: () => turnedGeometry(rt, rb, h, fewer(seg, Math.max(rt, rb)), { open }) });
  }
  /** A lathe of a profile [[r, y], ...], bottom to top. */
  lathe(key, profile, seg, [x, y, z], { tint = null, solid = true } = {}) {
    const turn = seg => { const g = new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(Math.max(0.001, r), h)), seg);
    let R = 0, along = 0;
    for (const p of profile) R = Math.max(R, p[0]);
    const uv = g.attributes.uv, rows = profile.length;
    const run = [0];
    for (let i = 1; i < rows; i++) run.push(along += Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 * Math.PI * R, run[i % rows]);
    return g; };
    return this.geo(key, turn(seg), new THREE.Matrix4().makeTranslation(x, y, z), { tint, solid, plain: () => turn(Math.max(8, Math.round(seg * 0.6))) });
  }
  /** A flat outline [[x, y], ...] in the xy plane given a thickness along z, centred on z. `holes` are outlines too. */
  slab(key, outline, thick, [x, y, z], { ry = 0, holes = [], tint = null, curve = 1 } = {}) {
    const s = new THREE.Shape(outline.map(p => new THREE.Vector2(...p)));
    for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p))));
    const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: curve });
    g.translate(0, 0, -thick / 2);
    return this.geo(key, g, new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), { tint });
  }

  /** One group: a mesh per material per square, the parts' boxes kept. */
  done({ shadow = true, walkThrough = false, phys = null } = {}) {
    const g = new THREE.Group();
    g.name = this.name;
    for (const { key, list } of this.buckets.values()) {
      const geo = mergeGeometries(list, false);
      for (const p of list) p.dispose();
      if (!geo) throw new Error(`${this.name}: ${key} would not merge`);
      geo.setAttribute('uv1', geo.attributes.uv);
      geo.computeBoundingSphere();
      const m = new THREE.Mesh(this.w.own(geo), this.w.M[key]);
      m.name = `${this.name}:${key}`;
      m.castShadow = m.receiveShadow = this.w.t4 && shadow && !m.material.transparent;
      if (!m.material.transparent) m.userData.ownGeometry = geo;
      else m.userData.phys = 'ambient';
      g.add(m);
    }
    g.userData.partBoxes = this.boxes;
    g.userData.colliders = [];
    g.userData.movers = [];
    if (walkThrough) g.userData.walkThrough = true;
    if (phys) g.userData.phys = phys;
    if (this.parts.length) g.userData.loose = { parts: this.parts, cast: Boolean(this.w.t4 && shadow), phys, walkThrough };
    this.parts = [];
    this.buckets.clear();
    return g;
  }
  /** The same, as a part that moves: never merged into anything else, never baked. */
  mover(o = {}) {
    const g = this.done(o);
    if (g.userData.loose) throw new Error(`${this.name} moves: make it with { whole: true }`);
    g.userData.partBoxes = [];
    g.userData.noMerge = true;
    g.userData.mover = true;
    for (const m of g.children) delete m.userData.ownGeometry;
    return g;
  }
}

/** Uvs in world metres on each face's own plane. */
export function worldUV(g) {
  const p = g.attributes.position, n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const [u, v] = ay >= ax && ay >= az ? [x, z] : ax >= az ? [z, y] : [x, y];
    uv[i * 2] = u; uv[i * 2 + 1] = v;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** A mesh from rows of points (`grid[j][i]` = [x, y, z]), smooth, with uvs along it in metres; `color(j, i)` optional.
 *  `plan` lays the uvs flat from above instead (a heap, a pool: rows of different lengths would shear the grain into hair). */
export function sheet(grid, { color = null, flip = false, plan = false } = {}) {
  const nz = grid.length, nx = grid[0].length;
  const pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), col = color ? new Float32Array(nx * nz * 3) : null;
  const idx = [];
  for (let j = 0; j < nz; j++) {
    let along = 0;
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i, p = grid[j][i];
      pos.set(p, k * 3);
      if (i) { const q = grid[j][i - 1]; along += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }
      const up = j ? grid[j - 1][i] : p;
      uv[k * 2] = along;
      uv[k * 2 + 1] = j ? uv[(k - nx) * 2 + 1] + Math.hypot(p[0] - up[0], p[1] - up[1], p[2] - up[2]) : 0;
      if (plan) { uv[k * 2] = p[0]; uv[k * 2 + 1] = p[2]; }
      if (col) col.set(color(j, i, p), k * 3);
      if (i && j) { const a = k - nx - 1, b = k - nx, c = k - 1; if (flip) idx.push(a, c, b, b, c, k); else idx.push(a, b, c, b, k, c); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * SALT GROWN DOWN A FACE. Where brine weeps over a ledge it leaves a white curtain with a ragged hem and a few long
 * teeth. Runs from `a` to `b` along the ledge, standing off the wall along `n` (unit, level), `len` long at most.
 */
export function saltDrape(A, a, b, n, len, seed = 1, { step = 0.25, key = 'saltPile', out = 0.12, tail = false } = {}) {
  const seen = Math.abs(a[2]) < 62 && a[0] < 100;
  A.geo(key, curtainGeometry(a, b, n, len, seed, { step: seen ? (kit.lite ? 0.09 : 0.035) : Math.max(0.22, step), out: out * 1.25, tail }), null, { solid: false, plain: () => curtainGeometry(a, b, n, len, seed, { step: 0.2, out: out * 1.25, tail, rows: 4 }) });
}

/** Salt teeth hanging from a point, a few cones of different lengths. */
export function saltTeeth(A, x, y, z, n, spread, len, key = 'saltPile') {
  // They grow out of a boss of crust, not out of bare stone.
  A.geo(key, heapGeometry(Math.min(0.3, spread * 0.5), { seed: Math.round(x * 31 + z * 17), h: 0.10 + len * 0.08, seg: 14, rings: 4 }).rotateX(Math.PI), new THREE.Matrix4().makeTranslation(x, y + 0.07, z), { solid: false, plain: null });
  for (let i = 0; i < n; i++) {
    const h = len * (0.35 + A.rnd() * 0.65), r = 0.03 + h * 0.06;
    A.cyl(key, r, 0.004, h, 5, [x + (A.rnd() - 0.5) * spread, y - h / 2, z + (A.rnd() - 0.5) * spread * 0.4], { open: true, solid: false });
  }
}

/** A heap of salt at its angle of rest (about 32 degrees), raked into flutes, on (x, y, z). */
export function saltHeap(A, x, y, z, r, seed, { h = r * 0.62, seg = 16, rings = 5, key = 'saltPile', lx = 0, lz = 0 } = {}) {
  const fine = !kit.lite && seg > 10 && Math.abs(z) < 62 && x < 100;
  A.geo(key, heapGeometry(r, { seed, h, seg: fine ? Math.max(28, Math.round(seg * 1.5)) : seg, rings: fine ? Math.max(9, rings * 2) : rings, lx, lz }), new THREE.Matrix4().makeTranslation(x, y, z), { plain: () => heapGeometry(r, { seed, h, seg: r > 1.2 ? 14 : 9, rings: r > 1.2 ? 5 : 4, lx, lz }) });
}

/** A sack: a filled bag, not a box. Sized [w, h, d], lying flat. */
export function sackGeometry(w, h, d) {
  const g = new THREE.SphereGeometry(1, 10, 6);
  const p = g.attributes.position;
  const sq = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const ear = 1 + 0.12 * Math.pow(Math.abs(x) * Math.abs(z) * 2, 2);
    p.setXYZ(i, sq(x, 0.5) * w / 2 * ear, sq(y, 0.75) * h / 2, sq(z, 0.5) * d / 2 * ear);
  }
  g.computeVertexNormals();
  return g;
}

/** A barrel standing on (x, y, z): bulged staves and four hoops. */
export function barrel(A, x, y, z, { r = 0.3, h = 0.86, key = 'timber' } = {}) {
  A.lathe(key, [[0, 0.02], [r * 0.84, 0.02], [r * 0.95, h * 0.2], [r, h * 0.5], [r * 0.95, h * 0.8], [r * 0.84, h], [r * 0.78, h], [r * 0.78, h - 0.04], [0, h - 0.04]], 16, [x, y, z]);
  for (const [t, k] of [[0.1, 0.9], [0.3, 0.985], [0.7, 0.985], [0.9, 0.9]]) A.cyl('darkSteel', r * k + 0.012, r * k + 0.012, 0.045, 16, [x, y + h * t, z], { open: true, solid: false });
}

/** A roof of clay barrel tiles on a slope: from the eave line to the ridge line, tiles lapped in courses, some paler, some darker.
 *  `p(u, v)` gives the point at u along the eave (m) and v up the slope (m); `n` is the slope's normal. */
export function tiledSlope(A, { width, run, origin, along, up, n, pitch = 0.34, course = 0.5, lift = 0.07, clip = null }) {
  const cols = Math.max(1, Math.round(width / pitch)), rows = Math.max(1, Math.round(run / course));
  const pw = width / cols, ph = run / rows;
  // A roof looked at from far off (its tiles are set wide) has a plainer tile.
  const prof = pitch > 0.45 ? [[0, 0], [0.27, 0.9], [0.73, 0.9], [1, 0]] : [[0, 0], [0.18, 0.72], [0.5, 1], [0.82, 0.72], [1, 0]], np = prof.length;
  const pos = [], uv = [], col = [], idx = [];
  const P = (u, v, h) => [origin[0] + along[0] * u + up[0] * v + n[0] * h, origin[1] + along[1] * u + up[1] * v + n[1] * h, origin[2] + along[2] * u + up[2] * v + n[2] * h];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const u0 = i * pw, v0 = j * ph;
    if (clip && !clip(u0 + pw / 2, v0 + ph / 2)) continue;
    const r = A.rnd(), t = 0.72 + r * 0.42, warm = A.rnd() * 0.12, slip = (A.rnd() - 0.5) * 0.03;
    const c = r < 0.05 ? [0.95, 0.93, 0.86] : [t, t * (0.94 + warm), t * (0.9 + warm)];
    const b = pos.length / 3;
    for (const [v, h0] of [[v0 - 0.04 + slip, lift * 0.75], [v0 + ph + 0.04, 0.01]]) for (const [f, h] of prof) { pos.push(...P(u0 + f * pw, v, h0 + h * lift)); uv.push(u0 + f * pw, v); col.push(...c); }
    for (let k = 0; k < prof.length - 1; k++) idx.push(b + k, b + k + 1, b + np + k, b + k + 1, b + np + 1 + k, b + np + k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  // Wind to the slope's normal.
  const e1 = new THREE.Vector3(...along), e2 = new THREE.Vector3(...up);
  if (e1.cross(e2).dot(V(n)) < 0) for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]];
  g.setIndex(idx);
  g.computeVertexNormals();
  A.geo('tileRoof', g, null, { solid: false });
}

/**
 * A pitched, tiled roof over a rectangle, its ridge along `axis`, from the eaves at `y` to `y + rise`, overhanging by `over`:
 * a boarded deck, tiles both sides, ridge tiles, rafter tails under the eaves.
 */
export function gableRoof(A, x0, x1, z0, z1, y, rise, { axis = 'x', over = 0.5, deck = true, tails = true, pitch = 0.34, course = 0.5 } = {}) {
  const X = axis === 'x';
  const a0 = (X ? x0 : z0) - over, a1 = (X ? x1 : z1) + over;
  const mid = X ? (z0 + z1) / 2 : (x0 + x1) / 2, half = (X ? z1 - z0 : x1 - x0) / 2;
  const slope = rise / half, run = Math.hypot(half + over, (half + over) * slope);
  const cs = (half + over) / run, sn = ((half + over) * slope) / run;
  const T = (a, s, h) => (X ? [a, h, s] : [s, h, a]);
  for (const s of [-1, 1]) {
    const e = mid + s * (half + over), ye = y - over * slope;
    const up = T(0, -s * cs, sn), n = T(0, s * sn, cs);
    if (deck) {
      const o = [T(a0, e, ye), T(a1, e, ye), T(a1, mid, y + rise), T(a0, mid, y + rise)];
      const th = 0.09, pts = [];
      for (const p of o) pts.push([p[0], p[1] - th, p[2]]);
      for (const p of o) pts.push(p);
      const g = new THREE.BufferGeometry();
      const f = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [0, 3, 7, 4], [1, 2, 6, 5]];
      const pos = [], uv = [], idx = [];
      const cen = pts.reduce((m, p) => m.map((v, i) => v + p[i] / 8), [0, 0, 0]);
      for (const q of f) {
        const b = pos.length / 3, w = q.map(i => pts[i]);
        const nn = V(w[1]).sub(V(w[0])).cross(V(w[2]).sub(V(w[0])));
        const fc = w.reduce((m, p) => m.map((v, i) => v + p[i] / 4), [0, 0, 0]);
        const out = nn.dot(V(fc).sub(V(cen))) > 0;
        for (const p of w) { pos.push(...p); uv.push(X ? p[2] : p[0], X ? p[0] : p[2]); }
        idx.push(...(out ? [b, b + 1, b + 2, b, b + 2, b + 3] : [b, b + 2, b + 1, b, b + 3, b + 2]));
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      const flat = g.toNonIndexed(); flat.computeVertexNormals();
      A.geo('timberDark', flat, null, { solid: false });
    }
    tiledSlope(A, { width: a1 - a0, run, origin: T(a0, e, ye + 0.01), along: T(1, 0, 0), up, n, pitch, course });
    if (tails) for (let a = a0 + 0.35; a < a1; a += 0.8) A.beam('timberDark', T(a, e - s * 0.03, ye - 0.16), T(a, e - s * (over + 0.1), ye - 0.16 + (over + 0.07) * slope), [0.09, 0.12], { solid: false });
  }
  // The ridge: half-round tiles, each lapped on the next.
  for (let a = a0; a < a1 - 0.2; a += 0.45) {
    const t = 0.75 + A.rnd() * 0.35;
    A.rod('tileRoof', T(a, mid, y + rise + 0.05), T(Math.min(a1, a + 0.5), mid, y + rise + 0.075), 0.15, 8, { r2: 0.125, tint: [t, t * 0.97, t * 0.93], solid: false });
  }
}
