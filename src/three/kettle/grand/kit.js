/**
 * kettle/grand/kit.js — the parts Kettle's great works are put together from: rolled sections, lattice girders, riveted plate, pipe with its flanges
 * and valves, stairs, rails, ladders, brick with real arches in it, corrugated roofs, wheels, gears, chain.
 *
 * `Rig` is Teeter's `Assembly` (parts taken one at a time, one mesh a material a square, every solid part's box kept for the overlap check) with
 * three things added: any frame (`within`), TIERS, and the makers below. Lengths are metres; a frame is the world's unless one is set.
 *
 * TIERS. A part is `bold` (always drawn), `thin` (a rail, a lacing bar: drawn from within `THIN_FAR`) or `fine` (a rivet, a bolt, a chain's link:
 * within `FINE_FAR`), told from its own size as it is made. `index.js` pools the thin and the fine by patch of ground.
 */

import * as THREE from 'three';
import { Assembly, sheet } from '../../teeter/assembly.js';
import { turnedGeometry, chamferBoxGeometry } from '../kit.js';
import { kit as build } from '../../lib/lite.js';

export { sheet };
export const TAU = Math.PI * 2;
export const FINE = 0.3, FINE_FAR = 27, THIN = 0.075, THIN_FAR = 66;
/** How much sooner than that it stands, as a share of the distance: its edge (ring.js) lies there, where the change is smaller. */
export const TIER_BAND = 0.2;
export const mix = (a, b, t) => a + (b - a) * t;
export const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const dist3 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
export const polar = (r, a) => [Math.sin(a) * r, Math.cos(a) * r];
const V3 = a => new THREE.Vector3(a[0], a[1], a[2]);
const UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
/** Turned parts have fewer sides on a phone. */
const seg = n => (build.lite ? Math.max(4, Math.round(n * 0.6)) : n);

export class Rig extends Assembly {
  constructor(w, name, { cell = 40, whole = false } = {}) {
    super(w, name, { cell: whole ? 1e6 : cell, whole });   // (what moves is drawn about its own middle, which must not be a border)
    this.thinBoxes = [];
    this.tierOf = new Map();
    this.forced = null;
  }

  /* ------------------------------------------------------------- parts in */

  geo(key, g, m = null, o = {}) {
    if (!this.w.M[key]) throw new Error(`${this.name}: no material ${key}`);
    g.computeBoundingBox();
    const s = g.boundingBox.getSize(new THREE.Vector3()).toArray().sort((a, b) => a - b);
    const tier = this.whole ? 0 : o.tier ?? this.forced ?? (s[2] < FINE ? 2 : s[1] < THIN ? 1 : 0);
    if (build.lite && tier === 2) { g.dispose(); return this; }
    // The parent files parts by `key|cell`; a tier is a key of its own while it does.
    const n = this.boxes.length, mark = this.buckets;
    if (!this.lots) this.lots = [new Map(), new Map(), new Map()];
    this.buckets = this.lots[tier];
    const solid = o.solid ?? tier < 2;
    if (solid && !o.boxes && !this.whole && s[2] > 3 && s[2] > 3 * s[1]) o = { ...o, boxes: this.slices(g.boundingBox, m) };
    super.geo(key, g, m, { ...o, solid });
    // A part that blocks nothing still holds others up: with no renderer (the checks) its box is kept, so they can see what hangs on what.
    if (!solid && !this.w.renderer) { g.computeBoundingBox(); (this.links ||= []).push(g.boundingBox.clone()); }
    this.buckets = mark;
    if (o.boxes && this.boxes.length > n) { this.boxes.length = n; for (const b of o.boxes) this.boxes.push(b.applyMatrix4(this.frame)); }
    return this;
  }
  /** A long part lying askew in the world, boxed in slices: one box round the whole of it would fill the room it crosses. */
  slices(box, m) {
    const M = m ? this.frame.clone().multiply(m) : this.frame, e = M.elements, k = ['x', 'y', 'z'].reduce((p, q) => (box.max[q] - box.min[q] > box.max[p] - box.min[p] ? q : p)), c = { x: 0, y: 4, z: 8 }[k];
    if ([0, 1, 2].filter(i => Math.abs(e[c + i]) > 0.06).length < 2) return undefined;
    const L = box.max[k] - box.min[k], n = Math.min(24, Math.ceil(L / 0.8)), out = [];
    for (let i = 0; i < n; i++) { const b = box.clone(); b.min[k] = box.min[k] + L * i / n; b.max[k] = box.min[k] + L * (i + 1) / n; out.push(m ? b.applyMatrix4(m) : b); }
    return out;
  }
  /** Build what `fn` adds with every part put in one tier. */
  tier(t, fn) { const old = this.forced; this.forced = t; fn(); this.forced = old; return this; }

  /** Build what `fn` adds in a frame of its own (a Matrix4, or a position and an Euler). */
  within(m, fn, rot = null) {
    const old = this.frame, f = m.isMatrix4 ? m : new THREE.Matrix4().compose(V3(m), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot || [0, 0, 0]))), ONE);
    this.frame = old.clone().multiply(f); fn(); this.frame = old;
    return this;
  }
  /** A frame whose y runs from `a` to `b` (its origin at `a`): what is made standing is laid along it. */
  /** `fn(L)` in a frame whose z runs from a to b, x level across it, y square off it; its origin half way. */
  way(a, b, fn) {
    const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), L = d.length();
    return this.within(new THREE.Matrix4().compose(new THREE.Vector3(...mix3(a, b, 0.5)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.asin(d.y / L), Math.atan2(d.x, d.z), 0, 'YXZ')), new THREE.Vector3(1, 1, 1)), () => fn(L));
  }
  along(a, b, fn, twist = 0) {
    const d = V3(b).sub(V3(a)), L = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize());
    if (twist) q.multiply(new THREE.Quaternion().setFromAxisAngle(UP, twist));
    return this.within(new THREE.Matrix4().compose(V3(a), q, ONE), () => fn(L));
  }
  world(p) { return V3(p).applyMatrix4(this.frame).toArray(); }

  /** The boxes of a long member that leans, a piece at a time, so its box is not the room it crosses. */
  pieces(a, b, r) {
    // It is how it lies in the WORLD that makes one box of it too loose: a level girder in a tilted frame is a slanting one.
    const p = V3(a).applyMatrix4(this.frame), q = V3(b).applyMatrix4(this.frame), flat = ['x', 'y', 'z'].filter(k => Math.abs(q[k] - p[k]) > 0.5).length;
    if (flat < 2) return undefined;
    const L = dist3(a, b), n = Math.min(24, Math.ceil(L / 0.7)), out = [];
    for (let i = 0; i < n; i++) out.push(new THREE.Box3().setFromPoints([V3(mix3(a, b, i / n)), V3(mix3(a, b, (i + 1) / n))]).expandByScalar(r));
    return out;
  }
  beam(key, a, b, s, o = {}) {
    if (build.lite) o = { ...o, c: 0 };
    const [sx, sz] = Array.isArray(s) ? s : [s, s], va = V3(a), vb = V3(b), len = va.distanceTo(vb);
    if (len < 0.005) return this;
    const q = new THREE.Quaternion().setFromUnitVectors(UP, vb.clone().sub(va).normalize());
    return this.geo(key, chamferBoxGeometry(sx, len, sz, o.c || 0, this.off()), new THREE.Matrix4().compose(va.add(vb).multiplyScalar(0.5), q, ONE), { ...o, boxes: this.pieces(a, b, Math.min(sx, sz) / 2) });
  }
  rod(key, a, b, r, n = 8, o = {}) {
    const va = V3(a), vb = V3(b), len = va.distanceTo(vb);
    if (len < 0.005) return this;
    const q = new THREE.Quaternion().setFromUnitVectors(UP, vb.clone().sub(va).normalize());
    return this.geo(key, turnedGeometry(o.r2 ?? r, r, len, seg(n), { open: o.open, bevel: o.bevel || 0, off: this.off() }), new THREE.Matrix4().compose(va.add(vb).multiplyScalar(0.5), q, ONE), { ...o, boxes: this.pieces(a, b, r * 0.8) });
  }
  /** A thin round bar with no ends: a brace, a stay, a rail. */
  bar(key, a, b, r, n = 5, o = {}) { return this.rod(key, a, b, r, n, { open: true, solid: false, ...o }); }
  run(key, pts, r, n = 5, o) { for (let i = 1; i < pts.length; i++) this.bar(key, pts[i - 1], pts[i], r, n, o); return this; }
  cyl(key, rt, rb, h, n, p, o = {}) { return super.cyl(key, rt, rb, h, seg(n), p, o); }
  /** A drum lying along an axis: `ax` 'x' or 'z'. */
  drum(key, r, h, n, p, ax = 'x', o = {}) { return this.cyl(key, r, r, h, n, p, { rot: ax === 'x' ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0], ...o }); }
  lathe(key, profile, n, p, o = {}) { return super.lathe(key, profile, seg(n), p, o); }
  /** A lathe turned about the line from `a` along `d` (its profile's y runs along `d`). */
  turn(key, profile, n, a, d, o = {}) { const b = [a[0] + d[0], a[1] + d[1], a[2] + d[2]]; return this.along(a, b, () => this.lathe(key, profile, n, [0, 0, 0], o)); }

  /** A round tube bent smoothly through points. */
  tube(key, pts, r, n = 8, m = pts.length * 4, { closed = false, solid = false, tier } = {}) {
    const c = new THREE.CatmullRomCurve3(pts.map(V3), closed, 'catmullrom', 0.5);
    const g = new THREE.TubeGeometry(c, seg(m), r, seg(n), closed), uv = g.attributes.uv, L = c.getLength();
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * TAU * r, uv.getX(i) * L);
    return this.geo(key, g, null, { solid, tier: tier ?? (r < THIN / 2 ? 1 : undefined) });
  }
  /** A cable hanging between two points, `sag` metres low in its middle. */
  cable(key, a, b, sag, r = 0.02, n = 12, sides = 4, o = {}) {
    const pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n, p = mix3(a, b, t); p[1] -= 4 * sag * t * (1 - t); pts.push(p); }
    return this.run(key, pts, r, sides, { tier: 1, ...o });
  }
  /** A flat ring bar (a rail, a hoop) round a vertical axis. */
  ring(key, x, y, z, R, r, { n = 32, sides = 6, a0 = 0, a1 = TAU, tier, solid = false } = {}) {
    const g = new THREE.TorusGeometry(R, r, seg(sides), seg(n), a1 - a0), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * TAU * r, uv.getX(i) * (a1 - a0) * R);
    return this.geo(key, g.rotateX(Math.PI / 2).rotateY(-a0), new THREE.Matrix4().makeTranslation(x, y, z), { solid, tier: tier ?? (r < THIN / 2 ? 1 : undefined) });
  }
  /** A flat hoop: a band `h` high and `t` thick round a shell of radius `r`. */
  hoop(key, x, y, z, r, h = 0.12, t = 0.03, n = 36, o = {}) { return this.lathe(key, [[r - 0.01, 0], [r + t, 0], [r + t, h], [r - 0.01, h]], n, [x, y, z], { solid: false, ...o }); }
  /** A surface from `fn(u, v)`, u and v in 0..1. */
  skin(key, nu, nv, fn, { solid = false, flip = false, tier } = {}) {
    const grid = [];
    for (let j = 0; j <= nv; j++) { const row = []; for (let i = 0; i <= nu; i++) row.push(fn(i / nu, j / nv)); grid.push(row); }
    return this.geo(key, sheet(grid, { flip }), null, { solid, tier });
  }
  /** A flat outline [[x, z], ...] seen from above, given a thickness downward from `y`. */
  plate(key, outline, y, thick, o = {}) {
    const s = new THREE.Shape(outline.map(p => new THREE.Vector2(p[0], -p[1])));
    for (const h of o.holes || []) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], -p[1]))));
    const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 1 });
    return this.geo(key, g.rotateX(-Math.PI / 2).translate(0, y - thick, 0), null, { solid: o.solid ?? true, tier: o.tier });
  }
  /** An outline [[x, y], ...] in the xy plane given a thickness along z, any curve in it already in its points. */
  cut(key, outline, thick, p, o = {}) { return this.slab(key, outline, thick, p, o); }

  /* ------------------------------------------------------------- rolled sections and lattice */

  /** An I-section from `a` to `b`: `h` deep (kept upright), flanges `f` wide. */
  joist(key, a, b, h, f, t = 0.03, { solid = true, turn = 0 } = {}) {
    const va = V3(a), vb = V3(b), d = vb.clone().sub(va), L = d.length(), m = va.add(vb).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.asin(d.y / L), Math.atan2(d.x, d.z), turn, 'YXZ'));
    return this.within(new THREE.Matrix4().compose(m, q, ONE), () => {
      this.box(key, [t, h - 2 * t, L], [0, 0, 0], { solid });
      this.box(key, [f, t, L], [0, h / 2 - t / 2, 0], { solid }); this.box(key, [f, t, L], [0, -h / 2 + t / 2, 0], { solid });
    });
  }
  /** A standing column of I-section on a base plate with its bolts and gussets. `yaw` turns its web. */
  column(key, x, z, y0, y1, { d = 0.36, f = 0.3, yaw = 0, base = true, cap = true } = {}) {
    return this.at(x, 0, z, yaw, () => {
      this.box(key, [0.028, y1 - y0, d - 0.05], [0, (y0 + y1) / 2, 0], {});
      for (const s of [-1, 1]) this.box(key, [f, y1 - y0, 0.026], [0, (y0 + y1) / 2, s * (d / 2 - 0.013)], {});
      if (base) {
        this.box('concrete', [f + 0.5, 0.22, d + 0.5], [0, y0 + 0.08, 0], { c: 0.03 });
        this.box(key, [f + 0.24, 0.035, d + 0.24], [0, y0 + 0.21, 0], {});
        for (const s of [-1, 1]) this.slab(key, [[-d / 2 - 0.09, 0], [d / 2 + 0.09, 0], [d / 2, 0.34], [-d / 2, 0.34]], 0.02, [s * f * 0.32, y0 + 0.22, 0], { ry: Math.PI / 2 });
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.bolt('darkSteel', [x * 0 + sx * (f / 2 + 0.06), y0 + 0.225, sz * (d / 2 + 0.06)], 0.026);
      }
      if (cap) this.box(key, [f + 0.1, 0.03, d + 0.1], [0, y1 - 0.015, 0], {});
    });
  }
  /**
   * A lattice girder or mast from `a` to `b`: chords (`chord` wide) in a square `w0` across at `a` and `w1` at `b`, battens and diagonals between.
   * `h0`, `h1`: its depth where it is not square. `sides` 3 gives a triangular one. `cross`: both diagonals of each bay. `plates`: a gusset at every joint.
   */
  lattice(key, a, b, w0, w1 = w0, { n = 0, h0 = w0, h1 = w1, chord = 0.1, brace = 0.05, cross = false, batten = true, braceKey = key, plates = false, solid = true, skip = [], ref = null } = {}) {
    const A = V3(a), d = V3(b).sub(A), L = d.length(); d.normalize();
    const r = ref ? V3(ref) : Math.abs(d.y) > 0.9 ? new THREE.Vector3(0, 0, 1) : UP;
    const u = new THREE.Vector3().crossVectors(r, d).normalize(), v = new THREE.Vector3().crossVectors(d, u).normalize();
    const bays = n || Math.max(1, Math.round(L / ((w0 + w1 + h0 + h1) / 4 * 1.05)));
    const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const at = (k, t) => { const [p, q] = C[((k % 4) + 4) % 4]; return A.clone().addScaledVector(d, L * t).addScaledVector(u, p * mix(w0, w1, t) / 2).addScaledVector(v, q * mix(h0, h1, t) / 2).toArray(); };
    const flat = (x, y) => this.beam(braceKey, x, y, [brace, brace * 0.45], { solid: false, tier: brace > THIN ? 0 : 1 });
    for (let k = 0; k < 4; k++) {
      this.beam(key, at(k, 0), at(k, 1), chord, { solid, c: chord > 0.14 ? 0.012 : 0 });
      if (skip.includes(k)) continue;
      for (let i = 0; i < bays; i++) {
        const t0 = i / bays, t1 = (i + 1) / bays, odd = (i + k) % 2;
        flat(at(k + (odd ? 1 : 0), t0), at(k + (odd ? 0 : 1), t1));
        if (cross) flat(at(k + (odd ? 0 : 1), t0), at(k + (odd ? 1 : 0), t1));
        if (batten) flat(at(k, t0), at(k + 1, t0));
        if (plates) this.plateAt(key, at(k, t0), at(k + 1, t0), at(k, Math.min(1, t0 + 0.01)), chord * 3.2);
      }
      if (batten) flat(at(k, 1), at(k + 1, 1));
    }
    return this;
  }
  /** A small gusset lying in the face of a lattice at `p` (toward `q` across it, `r` along it). */
  plateAt(key, p, q, r, s) {
    const x = V3(q).sub(V3(p)).normalize(), y = V3(r).sub(V3(p)).normalize(), z = new THREE.Vector3().crossVectors(x, y).normalize();
    if (z.lengthSq() < 0.5) return this;
    const m = new THREE.Matrix4().makeBasis(x, new THREE.Vector3().crossVectors(z, x), z).setPosition(...V3(p).addScaledVector(x, s * 0.3).toArray());
    return this.geo(key, chamferBoxGeometry(s, s * 0.9, 0.02, 0), m, { solid: false, tier: 1 });
  }
  /** A flat truss in a vertical plane from `a` to `b` (its bottom chord), `h` deep: chords, posts, N-braces, gussets. `rise` crowns its top chord. */
  truss(key, a, b, h, n, { chord = 0.16, post = 0.09, brace = 0.07, rise = 0, braceKey = key, solid = true, plates = true } = {}) {
    const top = t => { const p = mix3(a, b, t); p[1] += h + rise * Math.sin(Math.PI * t); return p; }, bot = t => mix3(a, b, t);
    this.beam(key, a, b, chord, { solid });
    for (let i = 0; i < n; i++) this.beam(key, top(i / n), top((i + 1) / n), chord, { solid });
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      this.beam(braceKey, bot(t), top(t), post, { solid: false, tier: 0 });
      if (i < n) { if (i < n / 2) this.beam(braceKey, top(t), bot((i + 1) / n), [brace, brace * 0.6], { solid: false, tier: 0 }); else this.beam(braceKey, bot(t), top((i + 1) / n), [brace, brace * 0.6], { solid: false, tier: 0 }); }
      if (plates) for (const p of [bot(t), top(t)]) this.along(p, [p[0] + (b[0] - a[0]), p[1], p[2] + (b[2] - a[2])], () => this.box(key, [chord * 1.25, chord * 2.6, chord * 1.7], [0, 0, 0], { solid: false, tier: 1 }));
    }
    return this;
  }

  /* ------------------------------------------------------------- bolts, rivets, chain */

  bolt(key, p, r = 0.025, d = [0, 1, 0]) { return this.along(p, [p[0] + d[0], p[1] + d[1], p[2] + d[2]], () => this.cyl(key, r, r, r * 1.1, 6, [0, r * 0.55, 0], { tier: 2 })); }
  /** Rivet heads along a line, standing off along `d`. */
  rivets(key, a, b, d, pitch = 0.16, r = 0.022) {
    const L = dist3(a, b), n = Math.max(1, Math.round(L / pitch));
    for (let i = 0; i <= n; i++) this.head(key, mix3(a, b, i / n), d, r);
    return this;
  }
  /** One rivet head: a low dome of five sides. */
  head(key, p, d, r = 0.022) {
    const q = new THREE.Quaternion().setFromUnitVectors(UP, V3(d).normalize());
    return this.geo(key, new THREE.ConeGeometry(r, r * 0.75, 5, 1, true), new THREE.Matrix4().compose(V3(p).addScaledVector(V3(d).normalize(), r * 0.36), q, ONE), { tier: 2, solid: false });
  }
  /** Rivets round a shell, at height `y` on radius `r`. */
  rivetRing(key, x, y, z, r, n, s = 0.03) { for (let i = 0; i < n; i++) { const a = i / n * TAU, [dx, dz] = polar(1, a); this.head(key, [x + dx * r, y, z + dz * r], [dx, 0, dz], s); } return this; }
  /** A chain: links turned one across the next, hanging from `a` to `b` with `sag`. */
  chain(key, a, b, sag = 0, s = 0.09) {
    const L = dist3(a, b) + sag * 1.4, n = Math.max(2, Math.round(L / (s * 1.35))), at = t => { const p = mix3(a, b, t); p[1] -= 4 * sag * t * (1 - t); return p; };
    for (let i = 0; i < n; i++) this.along(at(i / n), at((i + 1) / n), l => {
      const g = new THREE.TorusGeometry(s * 0.42, s * 0.12, 4, 7); g.scale(0.78, 1.55, 1);
      this.geo(key, g, new THREE.Matrix4().makeRotationY(i % 2 ? Math.PI / 2 : 0).setPosition(0, l / 2, 0), { tier: s > 0.16 ? 1 : 2, solid: false });
    });
    return this;
  }
  /** A crane's hook under its block, the block's top at `p`. */
  hook(key, [x, y, z], s = 1) {
    this.box('paintYellow', [0.44 * s, 0.5 * s, 0.2 * s], [x, y - 0.28 * s, z], { c: 0.05 * s });
    for (const e of [-1, 1]) this.drum('darkSteel', 0.21 * s, 0.03 * s, 14, [x, y - 0.26 * s, z + e * 0.115 * s], 'z', { solid: false });
    this.cyl(key, 0.05 * s, 0.05 * s, 0.24 * s, 8, [x, y - 0.62 * s, z]);
    const pts = []; for (let i = 0; i <= 10; i++) { const a = -0.4 + i / 10 * 4.1; pts.push([x + Math.cos(a - Math.PI / 2 + 0.4) * 0.17 * s * (i > 8 ? 1.12 : 1), y - 0.93 * s + Math.sin(a - Math.PI / 2 + 0.4 + Math.PI) * 0.17 * s, z]); }
    return this.tube(key, pts, 0.05 * s, 7, 14, { tier: 0 });
  }

  /* ------------------------------------------------------------- pipe */

  /** A flange with its bolts at `p`, its face looking along `d`. */
  flange(key, p, d, r, { bolts = 8, t = 0.05, out = 0.35 } = {}) {
    const R = r * (1 + out) + 0.02;
    return this.along([p[0], p[1], p[2]], [p[0] + d[0], p[1] + d[1], p[2] + d[2]], () => {
      this.cyl(key, R, R, t, Math.max(10, Math.min(28, Math.round(r * 30 + 8))), [0, 0, 0], { solid: false, bevel: 0.006 });
      if (r > 0.07) for (let i = 0; i < bolts; i++) { const [x, z] = polar((r + R) / 2 + 0.005, i / bolts * TAU); this.cyl('darkSteel', 0.016 + r * 0.02, 0.016 + r * 0.02, t + 0.05, 6, [x, 0, z], { tier: 2 }); }
    });
  }
  /** A pipe through `pts`, its corners bent to `bend` metres, a flange every `every` metres (0: none). */
  pipe(key, pts, r, { bend = r * 2.4, n = r > 0.5 ? 24 : r > 0.18 ? 16 : r > 0.07 ? 10 : 7, every = 4, flange = null, ends = true, solid = true, hoops = false } = {}) {
    n = seg(n);
    // The way of its middle: straights and quarter bends.
    const way = [], P = pts.map(V3);
    way.push(P[0]);
    for (let i = 1; i < P.length - 1; i++) {
      const u = P[i - 1].clone().sub(P[i]), v = P[i + 1].clone().sub(P[i]), c = Math.min(bend, u.length() * 0.48, v.length() * 0.48);
      u.normalize(); v.normalize();
      if (u.dot(v) < -0.999) { way.push(P[i]); continue; }
      const m = r > 0.25 ? 8 : r > 0.1 ? 6 : 4, a = P[i].clone().addScaledVector(u, c), b = P[i].clone().addScaledVector(v, c);
      for (let k = 0; k <= m; k++) { const t = k / m; way.push(a.clone().multiplyScalar((1 - t) * (1 - t)).addScaledVector(P[i], 2 * t * (1 - t)).addScaledVector(b, t * t)); }
    }
    way.push(P[P.length - 1]);
    const pos = [], nor = [], uv = [], idx = [], N = way.length;
    let x = null, along = this.rnd() * 5;
    for (let i = 0; i < N; i++) {
      const d = (i === 0 ? way[1].clone().sub(way[0]) : i === N - 1 ? way[i].clone().sub(way[i - 1]) : way[i + 1].clone().sub(way[i]).normalize().add(way[i].clone().sub(way[i - 1]).normalize())).normalize();
      if (!x) x = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3().crossVectors(UP, d);
      x.addScaledVector(d, -x.dot(d)).normalize();
      const y = new THREE.Vector3().crossVectors(d, x);
      if (i) along += way[i].distanceTo(way[i - 1]);
      for (let j = 0; j <= n; j++) {
        const a = j / n * TAU, c = Math.cos(a), s = Math.sin(a), nn = x.clone().multiplyScalar(c).addScaledVector(y, s);
        pos.push(way[i].x + nn.x * r, way[i].y + nn.y * r, way[i].z + nn.z * r); nor.push(nn.x, nn.y, nn.z); uv.push(a * r, along);
        if (i && j) { const k = i * (n + 1) + j; idx.push(k - n - 2, k - n - 1, k - 1, k - n - 1, k, k - 1); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const boxes = [];
    for (let i = 1; i < N; i++) { const a = way[i - 1].toArray(), b = way[i].toArray(); boxes.push(...(this.pieces(a, b, r * 0.8) || [new THREE.Box3().setFromPoints([way[i - 1], way[i]]).expandByScalar(r * 0.8)])); }
    this.geo(key, g, null, { solid, boxes: solid ? boxes : undefined, tier: r < THIN / 2 ? 1 : 0 });
    const fk = flange || key;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], L = dist3(a, b), d = [0, 1, 2].map(k => (b[k] - a[k]) / L);
      if (every) { const lo = i === 1 ? 0 : bend, hi = i === pts.length - 1 ? L : L - bend, m = Math.floor((hi - lo) / every); for (let k = 1; k <= m; k++) { const p = mix3(a, b, (lo + (hi - lo) * k / (m + 1)) / L); if (hoops) this.along(p, [p[0] + d[0], p[1] + d[1], p[2] + d[2]], () => this.hoop(fk, 0, -0.06, 0, r, 0.12, 0.02, 24)); else this.flange(fk, p, d, r, { out: r > 0.4 ? 0.14 : 0.35 }); } }
      if (ends && i === 1) this.flange(fk, a, d, r, { out: r > 0.4 ? 0.14 : 0.35 });
      if (ends && i === pts.length - 1) this.flange(fk, b, d, r, { out: r > 0.4 ? 0.14 : 0.35 });
    }
    return this;
  }
  /** A spoked handwheel at `p`, its axle along `d`. */
  handwheel(key, p, d, R = 0.2, { spokes = 5, r = R * 0.075 } = {}) {
    return this.along(p, [p[0] + d[0], p[1] + d[1], p[2] + d[2]], () => {
      this.ring(key, 0, 0, 0, R, r, { n: 20, sides: 6, tier: R > 0.35 ? 0 : R > 0.14 ? 1 : 2 });
      this.cyl(key, R * 0.17, R * 0.17, R * 0.2, 8, [0, 0, 0], { solid: false, tier: 1 });
      for (let i = 0; i < spokes; i++) { const [x, z] = polar(R, i / spokes * TAU); this.bar(key, [0, 0, 0], [x, 0, z], r * 0.8, 4, { tier: 1 }); }
    });
  }
  /** A gate valve in a line at `p` running along `d`, its spindle up along `up`. */
  valve(key, p, d, r, { up = [0, 1, 0], wheel = 'paintRed', h = r * 4.2 } = {}) {
    const q = (o, t) => [0, 1, 2].map(i => p[i] + o[i] * t);
    for (const s of [-1, 1]) this.flange(key, q(d, s * r * 1.5), d, r);
    this.rod(key, q(d, -r * 1.5), q(d, r * 1.5), r * 1.12, 14, { solid: false });
    this.along(p, q(up, 1), () => {
      this.lathe(key, [[r * 1.05, 0], [r * 1.05, r * 1.3], [r * 1.5, r * 1.35], [r * 1.5, r * 1.6], [r * 0.8, r * 1.7], [r * 0.42, r * 2.4], [r * 0.42, r * 2.7]], 14, [0, 0, 0], { solid: false });
      this.cyl('steel', r * 0.13 + 0.004, r * 0.13 + 0.004, h - r * 2, 6, [0, r * 2 + (h - r * 2) / 2, 0], { solid: false });
      for (const s of [-1, 1]) this.bar(key, [s * r * 0.5, r * 2, 0], [s * r * 0.36, h - r * 0.4, 0], r * 0.12, 5);
      this.box(key, [r * 1.1, r * 0.25, r * 0.4], [0, h - r * 0.4, 0], { solid: false });
      this.handwheel(wheel, [0, h, 0], [0, 1, 0], Math.max(0.1, r * 1.35));
    });
    return this;
  }
  /** A pressure gauge on a stub, its face looking along `yaw`. */
  gauge(x, y, z, yaw = 0, R = 0.12) {
    return this.at(x, y, z, yaw, () => {
      this.drum('brass', R, 0.07, 18, [0, 0, 0], 'z', { solid: false, tier: 1 });
      this.drum('paint2', R * 0.86, 0.01, 18, [0, 0, 0.036], 'z', { solid: false, tier: 2 });
      for (let i = 0; i < 9; i++) { const a = -2.2 + i * 0.55; this.box('caseDark', [0.006, R * 0.16, 0.004], [Math.sin(a) * R * 0.7, Math.cos(a) * R * 0.7, 0.043], { rot: [0, 0, -a], tier: 2 }); }
      this.box('caseDark', [0.008, R * 0.75, 0.004], [R * 0.2, R * 0.24, 0.046], { rot: [0, 0, -0.7], tier: 2 });
      this.bar('brass', [0, -R, 0], [0, -R - 0.12, 0], 0.012, 6);
    });
  }

  /* ------------------------------------------------------------- stairs, rails, decks */

  /** A handrail along points: stanchions, a top rail, a knee rail, a toe board. */
  rail(key, pts, { h = 1.05, step = 1.5, r = 0.022, knee = true, toe = 'darkSteel', close = false } = {}) {
    const P = close ? [...pts, pts[0]] : pts, up = (p, y) => [p[0], p[1] + y, p[2]];
    return this.tier(1, () => {
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1], b = P[i], n = Math.max(1, Math.round(dist3(a, b) / step));
        this.bar(key, up(a, h), up(b, h), r, 6);
        if (knee) this.bar(key, up(a, h * 0.52), up(b, h * 0.52), r * 0.75, 5);
        if (toe) this.beam(toe, up(a, 0.07), up(b, 0.07), [0.018, 0.13], { solid: false });
        for (let k = i === 1 && !close ? 0 : 1; k <= n; k++) { const p = mix3(a, b, k / n); this.bar('darkSteel', p, up(p, h), r, 6); this.tier(2, () => this.cyl(key, r * 1.8, r * 1.8, r * 2, 6, up(p, h), { solid: false })); }
      }
    });
  }
  /** A straight stair from its foot to its head, `w` wide: strings, open treads, rails. */
  stair(key, foot, head, w, { tread = 'deckPlate', rails = 'both', rise = 0.2, rail = 'paintYellow' } = {}) {
    const dx = head[0] - foot[0], dz = head[2] - foot[2], L = Math.hypot(dx, dz), H = head[1] - foot[1], n = Math.max(2, Math.round(H / rise)), yaw = Math.atan2(dx, dz);
    return this.at(foot[0], foot[1], foot[2], yaw, () => {
      for (const s of [-1, 1]) this.beam(key, [s * w / 2, 0, 0], [s * w / 2, H, L], [0.05, 0.26], {});
      for (let i = 1; i <= n; i++) this.box(tread, [w - 0.04, 0.035, L / n + 0.03], [0, H * i / n - 0.02, L * (i - 0.5) / n], { solid: false, tier: 0 });
      for (const s of [-1, 1]) if (rails === 'both' || rails === (s < 0 ? 'left' : 'right')) this.rail(rail, [[s * w / 2, 0.05, 0], [s * w / 2, H + 0.05, L]], { step: 1.3, toe: null });
    });
  }
  /** A ladder up a face, with hoops round the climber from `hoops` metres up. `yaw`: which way its climber's back is turned. */
  ladder(key, x, y0, y1, z, yaw = 0, { w = 0.42, hoops = 2.2, off = 0.18 } = {}) {
    return this.at(x, 0, z, yaw, () => this.tier(1, () => {
      for (const s of [-1, 1]) this.beam(key, [s * w / 2, y0, 0], [s * w / 2, y1 + 0.9, 0], [0.018, 0.06], {});
      for (let y = y0 + 0.28; y < y1; y += 0.3) this.bar(key, [-w / 2, y, 0], [w / 2, y, 0], 0.012, 4);
      for (let y = y0 + 0.8; y < y1; y += 2.4) for (const s of [-1, 1]) this.bar(key, [s * w / 2, y, 0], [s * w / 2, y, -off], 0.014, 4);
      if (hoops && y1 - y0 > hoops + 1) {
        const R = 0.36;
        for (let y = y0 + hoops; y <= y1 + 0.8; y += 0.9) this.ring(key, 0, y, R * 0.82, R, 0.013, { n: 12, sides: 4, a0: -0.75, a1: Math.PI + 0.75 });
        for (const a of [0.2, 0.9, Math.PI / 2, Math.PI - 0.9, Math.PI - 0.2]) { const px = Math.cos(a) * R, pz = Math.sin(a) * R + R * 0.82; this.bar(key, [px, y0 + hoops, pz], [px, y1 + 0.8, pz], 0.01, 4); }
      }
    }));
  }
  /** A round gallery on brackets: a ring of deck from r0 to r1 at `y`, its rail, its brackets back to the shell. */
  gallery(x, y, z, r0, r1, { n = 28, rail = 'paintYellow', deck = 'deckPlate', a0 = 0, a1 = TAU, brackets = 12 } = {}) {
    const full = a1 - a0 > TAU - 0.01, m = Math.max(4, Math.round(seg(n) * (a1 - a0) / TAU)), pts = [];
    this.lathe(deck, [[r0, 0], [r1, 0], [r1, 0.05], [r0, 0.05]], m, [x, y - 0.05, z], {});
    for (let i = 0; i <= m; i++) { const [px, pz] = polar(r1 - 0.05, a0 + (a1 - a0) * i / m); pts.push([x + px, y, z + pz]); }
    if (full) pts.pop();
    this.rail(rail, pts, { step: 2, close: full });
    for (let i = 0; i < brackets; i++) {
      const [px, pz] = polar(1, a0 + (a1 - a0) * (i + 0.5) / brackets);
      this.beam('darkSteel', [x + px * r0, y - 0.1, z + pz * r0], [x + px * (r1 - 0.06), y - 0.1, z + pz * (r1 - 0.06)], [0.07, 0.1], { solid: false, tier: 1 });
      this.beam('darkSteel', [x + px * r0, y - (r1 - r0) * 0.9, z + pz * r0], [x + px * (r1 - 0.12), y - 0.12, z + pz * (r1 - 0.12)], [0.05, 0.05], { solid: false, tier: 1 });
    }
    return this;
  }
  /** A plated deck [x0, x1] by [z0, z1] on joists, railed on the sides asked for ('n' -z, 's' +z, 'e' +x, 'w' -x). */
  deck(x0, x1, z0, z1, y, { sides = 'nsew', rail = 'paintYellow', deck = 'deckPlate', frame = 'steel', d = 0.22 } = {}) {
    this.span(deck, x0, x1, y - 0.04, y, z0, z1, {});
    const lx = x1 - x0, lz = z1 - z0, long = lx >= lz;
    for (const s of [0, 1]) { this.joist(frame, [x0, y - 0.04 - d / 2, s ? z1 - 0.05 : z0 + 0.05], [x1, y - 0.04 - d / 2, s ? z1 - 0.05 : z0 + 0.05], d, 0.12, 0.016); this.joist(frame, [s ? x1 - 0.05 : x0 + 0.05, y - 0.04 - d / 2, z0], [s ? x1 - 0.05 : x0 + 0.05, y - 0.04 - d / 2, z1], d, 0.12, 0.016); }
    const n = Math.round((long ? lx : lz) / 1.4);
    for (let i = 1; i < n; i++) { const t = i / n; if (long) this.beam(frame, [x0 + lx * t, y - 0.12, z0], [x0 + lx * t, y - 0.12, z1], [0.06, 0.14], { solid: false }); else this.beam(frame, [x0, y - 0.12, z0 + lz * t], [x1, y - 0.12, z0 + lz * t], [0.06, 0.14], { solid: false }); }
    const e = 0.05, R = { n: [[x0, y, z0 + e], [x1, y, z0 + e]], s: [[x0, y, z1 - e], [x1, y, z1 - e]], e: [[x1 - e, y, z0], [x1 - e, y, z1]], w: [[x0 + e, y, z0], [x0 + e, y, z1]] };
    for (const c of sides) this.rail(rail, R[c]);
    return this;
  }

  /* ------------------------------------------------------------- brick, roofs, joinery */

  /**
   * A brick wall in the plane z = `z` of the current frame, from x0 to x1 and y0 to y1, `t` thick, with arched openings cut through it:
   * `holes` = [{ x, w, y0, y1 }] (y1 the crown). Every arch gets its ring of voussoirs and its stone sill.
   */
  wall(key, x0, x1, y0, y1, z, t, holes = [], { top = null, ring = true, sill = 'wallConcrete', ringKey = key } = {}) {
    const outline = top ? [[x0, y0], [x1, y0], ...top] : [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const arcs = holes.map(h => {
      const r = h.rise ?? h.w / 2, sp = h.y1 - r, n = 10, R = (h.w * h.w / 4 + r * r) / (2 * r), cy = h.y1 - R, a = Math.asin(Math.min(1, h.w / 2 / R));
      const pts = [[h.x - h.w / 2, h.y0], [h.x + h.w / 2, h.y0]];
      for (let i = 0; i <= n; i++) { const q = a - 2 * a * i / n; pts.push([h.x + Math.sin(q) * R, cy + Math.cos(q) * R]); }
      return { pts, R, cy, a, sp };
    });
    this.slab(key, outline, t, [0, 0, z], { holes: arcs.map(q => q.pts) });
    if (ring) holes.forEach((h, i) => {
      const { R, cy, a } = arcs[i], n = Math.max(7, Math.round(2 * a * R / 0.2) | 1);
      for (let k = 0; k < n; k++) { const q = a - 2 * a * (k + 0.5) / n, key2 = k === (n - 1) / 2 ? sill : ringKey, s = k === (n - 1) / 2 ? 0.06 : 0; this.box(key2, [2 * a * R / n * 1.06, 0.3 + s, t + 0.1 + s], [h.x + Math.sin(q) * (R + 0.15 + s / 2), cy + Math.cos(q) * (R + 0.15 + s / 2), z], { rot: [0, 0, -q], c: 0.012, solid: false }); }
      if (h.y0 > y0 + 0.3) this.box(sill, [h.w + 0.3, 0.14, t + 0.24], [h.x, h.y0 - 0.06, z], { c: 0.02, solid: false });
    });
    return this;
  }
  /** Iron glazing for an arched hole of `wall`: bars and dark glass, set back in it. */
  glaze({ x, w, y0, y1, rise = w / 2 }, z, { nx = 3, step = 0.55, key = 'darkSteel', glass = 'window' } = {}) {
    const R = (w * w / 4 + rise * rise) / (2 * rise), cy = y1 - R, topAt = u => cy + Math.sqrt(Math.max(0, R * R - (u - x) * (u - x)));
    const pts = [[x - w / 2, y0], [x + w / 2, y0]], n = 10, a = Math.asin(Math.min(1, w / 2 / R));
    for (let i = 0; i <= n; i++) { const q = a - 2 * a * i / n; pts.push([x + Math.sin(q) * R, cy + Math.cos(q) * R]); }
    const s = new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p)))), uv = s.attributes.uv, P = s.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (P.getX(i) - x + w / 2) / (w / nx), (P.getY(i) - y0) / step);
    this.geo(glass, s, new THREE.Matrix4().makeTranslation(0, 0, z), { solid: false, tier: 0 });
    for (let i = 0; i <= nx; i++) { const u = x - w / 2 + w * i / nx; this.beam(key, [u, y0, z + 0.03], [u, topAt(Math.min(x + w / 2 - 0.01, Math.max(x - w / 2 + 0.01, u))), z + 0.03], [0.05, 0.05], { solid: false }); }
    for (let y = y0; y < y1 - 0.1; y += step) { const h = y <= cy + (R - rise) * 0 + y1 - rise ? w / 2 : Math.sqrt(Math.max(0, R * R - (y - cy) * (y - cy))); this.beam(key, [x - h, y, z + 0.03], [x + h, y, z + 0.03], [0.035, 0.035], { solid: false }); }
    for (let i = 0; i < n; i++) this.beam(key, [...pts[2 + i], z + 0.03], [...pts[3 + i], z + 0.03], [0.05, 0.05], { solid: false });
    return this;
  }
  /** Stepped-out courses along the head of a wall: each `[y, h, out]`, from x0 to x1 in front of the plane z. */
  corbel(key, x0, x1, z, courses, s = 1) { for (const [y, h, out] of courses) this.span(key, x0 - (out > 0 ? out : 0), x1 + (out > 0 ? out : 0), y, y + h, s > 0 ? z : z - out, s > 0 ? z + out : z, { solid: false }); return this; }

  /** Corrugated sheet on a slope: from the eave line a->b up along `up` (a vector), its waves `pitch` apart, in courses that lap. */
  corrugated(key, a, b, up, { pitch = 0.2, deep = 0.035, courses = 0, solid = true } = {}) {
    if (build.lite) pitch *= 2.4;
    const A = V3(a), d = V3(b).sub(A), W = d.length(); d.normalize();
    const U = V3(up), H = U.length(); U.normalize();
    const n = new THREE.Vector3().crossVectors(d, U).normalize(); if (n.y < 0 || (Math.abs(n.y) < 0.01 && false)) n.negate();
    const cols = Math.max(2, Math.round(W / pitch)) * (build.lite ? 2 : 4), rows = courses || Math.max(1, Math.round(H / 2.4));
    const c = mix3(a, b, 0.5), lo = up.map((v, i) => a[i] + v / 2), hi = up.map((v, i) => b[i] + v / 2);
    const boxes = W > H * 1.5 ? this.pieces(lo, hi, H / 2) || this.pieces(c, c.map((v, i) => v + up[i]), 0.02) : this.pieces(c, c.map((v, i) => v + up[i]), 0.02);
    for (let r = 0; r < rows; r++) {
      const y0 = H * r / rows - (r ? 0.12 : 0), y1 = H * (r + 1) / rows, lift = 0.012, grid = [];
      for (const [y, h] of [[y0, lift], [y1, 0]]) { const row = []; for (let i = 0; i <= cols; i++) { const u = i / cols * W, q = Math.sin(u / pitch * TAU) * deep / 2 + h; row.push(A.clone().addScaledVector(d, u).addScaledVector(U, y).addScaledVector(n, q).toArray()); } grid.push(row); }
      const flip = new THREE.Vector3().crossVectors(d, U).dot(n) > 0;
      const g = sheet(grid, { flip: !flip }), uv = g.attributes.uv, m = cols + 1;
      for (let i = 0; i < m; i++) { uv.setXY(i, i / cols * W, y0); uv.setXY(m + i, i / cols * W, y1); }
      // Both faces: the sheet is seen from under as well.
      const back = g.clone(); back.index.array.reverse?.(); const N = back.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i));
      this.geo(key, g, null, { solid: solid && r === 0, tier: 0, boxes: r === 0 ? boxes || undefined : undefined });
      this.geo(key, back, new THREE.Matrix4().makeTranslation(-n.x * 0.006, -n.y * 0.006, -n.z * 0.006), { solid: false, tier: 0 });
    }
    return this;
  }
  /**
   * A pitched roof of corrugated sheet over a rectangle, ridge along `axis`, eaves at `y`, `rise` high, on purlins and rafters; trusses at `frames`
   * (positions along the ridge). `vent`: a raised ridge ventilator the middle part of its length.
   */
  gable(x0, x1, z0, z1, y, rise, { axis = 'x', over = 0.45, key = 'roofSheet', frames = [], frameKey = 'darkSteel', vent = 0, tie = true, pitch } = {}) {
    const X = axis === 'x', a0 = (X ? x0 : z0) - over, a1 = (X ? x1 : z1) + over, c0 = X ? z0 : x0, c1 = X ? z1 : x1, mid = (c0 + c1) / 2, half = (c1 - c0) / 2, k = rise / half;
    const T = (a, c, h) => (X ? [a, h, c] : [c, h, a]);
    for (const s of [-1, 1]) {
      const e = mid + s * (half + over), ye = y - over * k;
      this.corrugated(key, T(a0, e, ye + 0.16), T(a1, e, ye + 0.16), T(0, -s * (half + over), rise + over * k).map((v, i) => v), { pitch });
      const n = Math.max(2, Math.round(Math.hypot(half, rise) / 1.3));
      for (let i = 0; i <= n; i++) { const t = i / n, c = e - s * (half + over) * t * 0.985, h = ye + (rise + over * k) * t * 0.985; this.beam(frameKey, T(a0 + 0.1, c, h + 0.07), T(a1 - 0.1, c, h + 0.07), [0.08, 0.12], { solid: false, tier: 0 }); }
    }
    // The ridge: a capping bent over both slopes
    this.rod(key, T(a0, mid, y + rise + 0.16), T(a1, mid, y + rise + 0.16), 0.13, 8, { solid: false, tier: 0 });
    for (const f of frames) {
      for (const s of [-1, 1]) {
        this.beam(frameKey, T(f, mid + s * half, y - 0.02), T(f, mid, y + rise - 0.02), [0.1, 0.16], { tier: 0 });
        if (tie) {
          this.beam(frameKey, T(f, mid + s * half * 0.5, y), T(f, mid + s * half * 0.5, y + rise * 0.5), 0.07, { solid: false, tier: 0 });
          this.beam(frameKey, T(f, mid, y), T(f, mid + s * half * 0.5, y + rise * 0.5), 0.06, { solid: false, tier: 0 });
        }
      }
      if (tie) { this.beam(frameKey, T(f, c0, y - 0.02), T(f, c1, y - 0.02), [0.12, 0.12], { tier: 0 }); this.beam(frameKey, T(f, mid, y), T(f, mid, y + rise), 0.07, { solid: false, tier: 0 }); }
    }
    if (vent) {
      const am = (a0 + a1) / 2, L = (a1 - a0) * vent / 2, hw = half * 0.24, yb = y + rise - hw * k + 0.1, h = 0.75;
      for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++) this.beam(key === 'roofSheet' ? 'sheet' : key, T(am - L, mid + s * (hw + 0.05), yb + 0.12 + i * 0.18), T(am + L, mid + s * (hw + 0.05), yb + 0.12 + i * 0.18), X ? [0.02, 0.2] : [0.2, 0.02], { solid: false, tier: 0 });
        const n = Math.round(L * 2 / 1.6); for (let i = 0; i <= n; i++) this.beam(frameKey, T(am - L + 2 * L * i / n, mid + s * hw, yb - 0.1), T(am - L + 2 * L * i / n, mid + s * hw, yb + h), 0.07, { solid: false, tier: 0 });
        this.corrugated(key, T(am - L - 0.2, mid + s * (hw + 0.35), yb + h), T(am + L + 0.2, mid + s * (hw + 0.35), yb + h), T(0, -s * (hw + 0.35), (hw + 0.35) * k), { pitch, solid: false });
      }
      this.rod(key, T(am - L - 0.2, mid, yb + h + (hw + 0.35) * k), T(am + L + 0.2, mid, yb + h + (hw + 0.35) * k), 0.1, 8, { solid: false, tier: 0 });
    }
    return this;
  }
  /** A round-headed cowl on a sheet-iron flue: a roof ventilator. */
  cowl(x, y, z, r = 0.32, h = 1.1, key = 'rusted') {
    this.lathe(key, [[r * 1.5, 0], [r, 0.12], [r, h], [r * 1.55, h + 0.06], [r * 1.55, h + r * 1.15], [r * 1.45, h + r * 1.2], [r * 1.45, h + r * 0.3], [r * 0.9, h + r * 0.3]], 18, [x, y, z], { solid: false });
    this.lathe(key, [[r * 1.25, h + r * 1.3], [r * 1.3, h + r * 1.36], [0.01, h + r * 2.0]], 18, [x, y, z], { solid: false });
    for (let i = 0; i < 4; i++) { const [a, b] = polar(r * 1.2, i / 4 * TAU + 0.4); this.bar(key, [x + a, y + h + r * 0.9, z + b], [x + a, y + h + r * 1.4, z + b], 0.012, 4); }
    return this;
  }
  /**
   * A brick chimney on a panelled plinth: `sides` 8 for the old eight-sided kind, 24 for a round one. The shaft tapers, is hooped with iron, and steps
   * out in courses to its crown.
   */
  chimney(x, z, h, r0, r1, { sides = 8, key = 'brick', plinth = 0.18, hoops = 7, y = 0 } = {}) {
    const ph = h * plinth, w = r0 * 1.22, turnBy = sides < 12 ? Math.PI / sides : 0;
    this.span('wallConcrete', x - w - 0.25, x + w + 0.25, y - 0.1, y + 0.45, z - w - 0.25, z + w + 0.25, { c: 0.04 });
    this.span(key, x - w, x + w, y + 0.45, y + ph, z - w, z + w, {});
    for (const s of [-1, 1]) for (const [p, q] of [[1, 0], [0, 1]]) {
      // A sunk panel is a frame of brick standing proud round it.
      for (const e of [-1, 1]) this.box(key, p ? [0.09, ph - 0.7, 0.42] : [0.42, ph - 0.7, 0.09], [x + (p ? s * (w + 0.04) : e * (w - 0.17)), y + ph / 2 + 0.2, z + (q ? s * (w + 0.04) : e * (w - 0.17))], { solid: false });
      this.box(key, p ? [0.09, 0.4, 2 * w + 0.09] : [2 * w + 0.09, 0.4, 0.09], [x + p * s * (w + 0.04), y + ph - 0.25, z + q * s * (w + 0.04)], { solid: false });
    }
    for (const [dy, o] of [[0, 0.12], [0.14, 0.2], [0.28, 0.1]]) this.span(key, x - w - o, x + w + o, y + ph + dy, y + ph + dy + 0.14, z - w - o, z + w + o, { solid: false });
    this.span('wallConcrete', x - w - 0.02, x + w + 0.02, y + ph + 0.42, y + ph + 0.52, z - w - 0.02, z + w + 0.02, { solid: false });
    const yb = y + ph + 0.5, H = h - ph - 0.5, r = t => mix(r0, r1, t), shaft = [[r(0) + 0.14, 0], [r(0) + 0.14, 0.3], [r(0), 0.42], [r(0.86), H * 0.86], [r(0.86) + 0.07, H * 0.86 + 0.02], [r(0.86) + 0.07, H * 0.86 + 0.3], [r(0.88), H * 0.885], [r(0.93), H * 0.93], [r(0.93) + 0.1, H * 0.935], [r(0.93) + 0.1, H * 0.945], [r(0.93) + 0.2, H * 0.95], [r(0.93) + 0.2, H * 0.965], [r(0.93) + 0.32, H * 0.97], [r(0.93) + 0.32, H * 0.985], [r(0.95) + 0.16, H * 0.99], [r(0.95) + 0.1, H], [r1 * 0.72, H], [r1 * 0.7, H - 0.9]];
    this.within([x, yb, z], () => this.faceted(key, shaft, sides), [0, turnBy, 0]);
    for (let i = 1; i <= hoops; i++) { const t = i / (hoops + 1) * 0.86, R = r(t); this.within([x, yb + H * t, z], () => this.faceted('darkSteel', [[R - 0.01, 0], [R + 0.025, 0], [R + 0.025, 0.09], [R - 0.01, 0.09]], sides), [0, turnBy, 0]); }
    return this;
  }
  /** A lathe of a few flat sides (`sides` < 12), else a round one. */
  faceted(key, profile, sides, o = {}) {
    if (sides >= 12) return this.lathe(key, profile, sides, [0, 0, 0], o);
    const pos = [], uv = []; let run = 0;
    for (let i = 1; i < profile.length; i++) {
      const [r0, y0] = profile[i - 1], [r1, y1] = profile[i], L = Math.hypot(r1 - r0, y1 - y0);
      for (let k = 0; k < sides; k++) {
        const a = k / sides * TAU, b = (k + 1) / sides * TAU, P = (r, y, q) => [Math.sin(q) * r, y, Math.cos(q) * r];
        const A = P(r0, y0, a), B = P(r0, y0, b), C = P(r1, y1, b), D = P(r1, y1, a), w = r0 * TAU / sides;
        pos.push(...A, ...B, ...C, ...A, ...C, ...D); uv.push(k * w, run, (k + 1) * w, run, (k + 1) * w, run + L, k * w, run, (k + 1) * w, run + L, k * w, run + L);
      }
      run += L;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    return this.geo(key, g, null, { tier: 0, ...o });
  }

  /** A boarded leaf (a door, a shutter) in the xy plane, its foot at the origin of its frame: planks, ledges, a brace, straps, both faces. */
  leaf(w, h, { key = 'timber', strap = 'darkSteel', t = 0.07, brace = 1 } = {}) {
    const n = Math.max(3, Math.round(w / 0.24));
    for (let i = 0; i < n; i++) this.box(key, [w / n - 0.008, h, t], [w * ((i + 0.5) / n), h / 2, (i % 2) * 0.006], { c: 0.008, solid: i === 0 || i === n - 1, tier: 0 });
    for (const s of [-1, 1]) {
      const z = s * (t / 2 + 0.035);
      for (const e of [0.08, 0.5, 0.92]) this.box(key, [w - 0.06, 0.24, 0.07], [w / 2, h * e, z], { c: 0.01, solid: false, tier: 0 });
      for (const [e, f] of [[0.1, 0.48], [0.52, 0.9]]) this.beam(key, brace > 0 ? [0.12, h * e, z] : [w - 0.12, h * e, z], brace > 0 ? [w - 0.12, h * f, z] : [0.12, h * f, z], [0.2, 0.06], { solid: false, tier: 0 });
      for (const e of [0.08, 0.92]) { this.box(strap, [w * 0.86, 0.09, 0.014], [w * 0.43, h * e, z + s * 0.04], { solid: false, tier: 0 }); this.rivets(strap, [0.15, h * e, z + s * 0.047], [w * 0.8, h * e, z + s * 0.047], [0, 0, s], 0.3, 0.025); }
    }
    return this;
  }
  /** A lamp on a wall bracket or a pole's arm: a shade, its glass, and (with `intensity`) the mark the light pool reads. */
  lamp(x, y, z, { intensity = 0, distance = 16, color = 0xffdfbe, s = 1, arm = null } = {}) {
    this.lathe('darkSteel', [[0.05 * s, 0.2 * s], [0.07 * s, 0.1 * s], [0.24 * s, 0], [0.25 * s, -0.02 * s], [0.06 * s, 0.07 * s]], 16, [x, y, z], { solid: false, tier: 1 });
    this.lathe('lantern', [[0.001, -0.13 * s], [0.05 * s, -0.115 * s], [0.07 * s, -0.06 * s], [0.045 * s, 0.03 * s], [0.03 * s, 0.05 * s]], 10, [x, y, z], { solid: false, tier: 1 });
    if (arm) this.tube('darkSteel', [arm, [mix(arm[0], x, 0.45), Math.max(arm[1], y + 0.45 * s), mix(arm[2], z, 0.45)], [x, y + 0.42 * s, z], [x, y + 0.18 * s, z]], 0.02, 6, 12);
    if (intensity) (this.marks = this.marks || []).push({ p: this.world([x, y - 0.1, z]), lamp: { color, intensity, distance, decay: 1.6 } });
    return this;
  }

  /* ------------------------------------------------------------- wheels and gears */

  /** A wheel of rim, spokes and hub, in the plane of the current frame's xy, its axle along z. */
  wheel(key, R, { rim = 0.14, thick = 0.24, spokes = 8, hub = R * 0.14, hubT = thick * 1.5, arm = [R * 0.05, thick * 0.4], n = 48, curved = false } = {}) {
    return this.within([0, 0, 0], () => {
      this.lathe(key, [[R - rim, -thick / 2], [R - 0.02, -thick / 2], [R, -thick / 2 + 0.02], [R, thick / 2 - 0.02], [R - 0.02, thick / 2], [R - rim, thick / 2], [R - rim, -thick / 2]], n, [0, 0, 0], { tier: 0 });
      this.cyl(key, hub, hub, hubT, 20, [0, 0, 0], { bevel: 0.02, tier: 0 });
      this.cyl('steel', hub * 0.42, hub * 0.42, hubT + 0.14, 14, [0, 0, 0], { bevel: 0.01, tier: 0 });
      for (let i = 0; i < spokes; i++) {
        const a = i / spokes * TAU, p = (r, q) => { const [x, z] = polar(r, q); return [x, 0, z]; };
        if (curved) { const pts = [p(hub * 0.8, a), p(mix(hub, R, 0.35), a + 0.16), p(mix(hub, R, 0.7), a + 0.16), p(R - rim * 0.6, a)]; this.tube(key, pts, arm[0] * 0.7, 6, 10, { tier: 0 }); } else this.rod(key, p(hub * 0.7, a), p(R - rim * 0.7, a), arm[1] * 0.5, 8, { r2: arm[1] * 0.34, open: true, tier: 0 });
      }
    }, [Math.PI / 2, 0, 0]);
  }
  /** A spur gear in the xy plane, its axle along z. */
  gear(key, R, teeth, t, { web = 0.35, holes = 5, tooth = R * 0.07 } = {}) {
    const pts = [];
    for (let i = 0; i < teeth; i++) for (const [q, r] of [[0, R - tooth], [0.22, R], [0.5, R], [0.72, R - tooth]]) { const a = (i + q) / teeth * TAU; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const hs = [];
    if (holes) for (let i = 0; i < holes; i++) { const a = (i + 0.5) / holes * TAU, c = (R - tooth) * 0.6, r = (R - tooth) * 0.22; hs.push(Array.from({ length: 12 }, (_, k) => [Math.cos(a) * c + Math.cos(k / 12 * TAU) * r, Math.sin(a) * c + Math.sin(k / 12 * TAU) * r])); }
    this.slab(key, pts, t, [0, 0, 0], { holes: hs });
    this.drum(key, R * 0.2, t * 1.6, 16, [0, 0, 0], 'z', { solid: false });
    return this;
  }
  /** A flat belt round two pulleys in the frame's xy plane: pulleys at a and b (radii ra, rb), `w` wide. */
  belt(a, ra, b, rb, w = 0.16, { key = 'rubber', cross = false, t = 0.012 } = {}) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), th = Math.atan2(dy, dx), k = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / L))), pts = [], N = 16;
    for (let i = 0; i <= N; i++) { const q = th + k + (TAU - 2 * k) * i / N; pts.push([a[0] + Math.cos(q) * ra, a[1] + Math.sin(q) * ra]); }
    for (let i = 0; i <= N; i++) { const q = th - k + 2 * k * i / N; pts.push([b[0] + Math.cos(q) * rb, b[1] + Math.sin(q) * rb]); }
    pts.push(pts[0]);
    for (let i = 1; i < pts.length; i++) this.beam(key, [...pts[i - 1], a[2] || 0], [...pts[i], a[2] || 0], [t, w], { solid: false, tier: 0 });
    return this;
  }
  ball(r, n = 14) { return new THREE.SphereGeometry(r, seg(n), seg(Math.round(n * 0.7))); }
  /** A sheave on edge at (x, y, z), its axle along x, with the rope let down either side of it. */
  wheelAt(x, y, z, R, key = 'oldIron') { return this.within([x, y, z], () => this.wheel(key, R, { rim: R * 0.22, thick: R * 0.3, spokes: 6, n: 20 }), [0, Math.PI / 2, 0]); }
  /** Lumps lying loose in a patch: ore, coke, slag. */
  lumps(key, x, y, z, R, n, s = 0.12) {
    for (let i = 0; i < n; i++) {
      const a = this.rnd() * TAU, r = Math.sqrt(this.rnd()) * R, q = s * (0.5 + this.rnd()), g = new THREE.IcosahedronGeometry(q, 0), p = g.attributes.position;
      const k = [0.8 + this.rnd() * 0.5, 0.6 + this.rnd() * 0.4, 0.8 + this.rnd() * 0.5]; for (let j = 0; j < p.count; j++) p.setXYZ(j, p.getX(j) * k[0], p.getY(j) * k[1], p.getZ(j) * k[2]);
      g.computeVertexNormals();
      this.geo(key, g, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(this.rnd() * 6, this.rnd() * 6, 0)).setPosition(x + Math.sin(a) * r, y + q * 0.3, z + Math.cos(a) * r), { solid: false, tier: q > 0.2 ? 1 : 2 });
    }
    return this;
  }
  /** A heap at its angle of rest over an oval, its face broken up. */
  heap(key, x, y, z, rx, rz, h, { n = 28, m = 8, seed = 1, rough = 0.12 } = {}) {
    const f = (a, t) => Math.sin(a * 3 + seed) * 0.05 + Math.sin(a * 7.3 + seed * 2.1 + t * 5) * 0.04 + Math.sin(a * 17 + t * 19 + seed) * rough * 0.4;
    return this.skin(key, n, m, (u, v) => { const a = -u * TAU, r = v * (1 + f(a, 0) * v), up = h * 1.12 * (Math.sqrt(0.012 + (1 - v) ** 2) - 0.11) / 0.896 * (1 + f(a, v)) - (v === 1 ? 0.06 : 0); return [x + Math.sin(a) * rx * r, y + up, z + Math.cos(a) * rz * r]; }, { flip: false, tier: 0 });
  }

  /* ------------------------------------------------------------- done */

  /** One group: a mesh per material per square; the thin and the fine in two more of their own (`userData.tiers`). */
  done({ phys = null, shadow = true, walkThrough = false } = {}) {
    const g = new THREE.Group(), tiers = [];
    g.name = this.name;
    (this.lots || []).forEach((lot, t) => {
      if (!lot.size) return;
      const into = t ? new THREE.Group() : g;
      if (t) { into.name = `${this.name}~${t === 1 ? 'thin' : 'fine'}`; g.add(into); tiers.push({ group: into, far: (t === 1 ? THIN_FAR : FINE_FAR) * (build.lite ? 0.5 : 1) }); }
      this.buckets = lot;
      const boxes = this.boxes; this.boxes = [];
      const part = super.done({ shadow: shadow && t < 2 && !this.whole });
      this.boxes = boxes;
      for (const m of [...part.children]) { if (t) { delete m.userData.ownGeometry; m.userData.noMerge = true; } into.add(m); }
    });
    g.userData.partBoxes = this.whole ? [] : this.boxes;
    if (this.links) g.userData.linkBoxes = this.links;
    g.userData.tiers = tiers; g.userData.colliders = [];
    g.userData.noWeather = true;
    if (phys) { g.userData.phys = phys; g.traverse(o => { if (o.isMesh) o.userData.phys = o.userData.phys || phys; }); }
    if (walkThrough) g.userData.walkThrough = true;
    for (const { p, lamp } of this.marks || []) { const m = new THREE.Object3D(); m.position.set(...p); m.userData.lamp = lamp; g.add(m); this.w.lamps.push(m); }
    return g;
  }
  /** What moves: one mesh a material, never merged with what stands, never baked. Drawn about its own origin. */
  mover() {
    if (!this.whole) throw new Error(`${this.name} moves: make it with { whole: true }`);
    const g = this.done({ shadow: false });
    Object.assign(g.userData, { noMerge: true, mover: true, walkThrough: true, phys: 'ambient' });
    for (const m of g.children) { delete m.userData.ownGeometry; m.castShadow = false; }
    return g;
  }
}

/* ------------------------------------------------------------------- what a walker meets */

const CELL = 0.35, SHIN = 0.36, HEAD = 2.42;
/**
 * The colliders of a finished work, read off its triangles: every cell of the ground it fills between the shin and the head, gathered into
 * rectangles. `groundAt(x, z)` is the floor there.
 */
export function solidsOf(g, groundAt) {
  g.updateMatrixWorld(true);
  const cells = new Set(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), id = (x, z) => (x + 4096) * 8192 + z + 4096;
  g.traverse(o => {
    if (!o.isMesh || o.material.transparent || o.parent.name.endsWith('~fine')) return;
    const p = o.geometry.attributes.position, ix = o.geometry.index;
    for (let i = 0; i < ix.count; i += 3) {
      a.fromBufferAttribute(p, ix.getX(i)); b.fromBufferAttribute(p, ix.getX(i + 1)); c.fromBufferAttribute(p, ix.getX(i + 2));
      const gy = groundAt(a.x, a.z), lo = Math.min(a.y, b.y, c.y), hi = Math.max(a.y, b.y, c.y);
      if (hi < gy + SHIN || lo > gy + HEAD) continue;
      const n = Math.min(160, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / (CELL * 0.7)));
      for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) {
        const s = u / n, t = v / n, r = 1 - s - t, y = a.y * r + b.y * s + c.y * t;
        if (y < gy + SHIN || y > gy + HEAD) continue;
        cells.add(id(Math.floor((a.x * r + b.x * s + c.x * t) / CELL), Math.floor((a.z * r + b.z * s + c.z * t) / CELL)));
      }
    }
  });
  const out = [], has = (x, z) => cells.has(id(x, z));
  for (const k of [...cells].sort((p, q) => p - q)) {
    if (!cells.has(k)) continue;
    const x = Math.floor(k / 8192) - 4096, z = k % 8192 - 4096;
    let z1 = z; while (has(x, z1 + 1)) z1++;
    let x1 = x; for (;;) { let all = true; for (let q = z; q <= z1 && all; q++) all = has(x1 + 1, q); if (!all) break; x1++; }
    for (let i = x; i <= x1; i++) for (let q = z; q <= z1; q++) cells.delete(id(i, q));
    out.push({ minX: x * CELL, maxX: (x1 + 1) * CELL, minZ: z * CELL, maxZ: (z1 + 1) * CELL });
  }
  return out;
}
