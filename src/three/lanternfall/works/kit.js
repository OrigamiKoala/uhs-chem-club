/**
 * lanternfall/works/kit.js — the parts Lanternfall's big works are put together from: lattice girders, stairs, rails, windows, cables, icicles,
 * and the snow that lies on all of it.
 *
 * `Works` is Teeter's `Assembly` (parts taken one at a time, one mesh a material a square, every solid part's box kept for the overlap check) with
 * three things added: any frame (`within`), parts under the snow left out, and the makers below. Lengths are metres, frames are the world's
 * unless a frame is set.
 */

import * as THREE from 'three';
import { Assembly, sheet } from '../../teeter/assembly.js';
import { turnedGeometry } from '../../kettle/kit.js';
import { pieceGeometry } from '../pictures.js';
import { chunkGeometry, slabGeometry, rng } from '../kit.js';
import { fbm2 } from '../glacier-plan.js';

export { sheet, rng, fbm2 };
export const TAU = Math.PI * 2;
export const mix = (a, b, t) => a + (b - a) * t;
export const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const dist3 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
const UP = new THREE.Vector3(0, 1, 0);

const NO_SHADOW = new Set(['rope', 'insulator', 'icicle', 'paneOut', 'glassDark', 'trimWhite', 'brassOut', 'lantern', 'beacon', 'water', 'rubberOut', 'carved']);

export class Works extends Assembly {
  /** `sink`: how far under the ground a part's top may lie before the part is left out (null: keep everything). */
  constructor(w, name, { cell = 48, sink = true } = {}) {
    super(w, name, { cell });
    if (sink) this.ground = (x, z) => w.plan.landHeight(x, z) - 0.05;
    this.marks = [];
    // Built with no renderer (the checks), the thin parts' boxes are kept too: they are what holds the solid ones up.
    this.links = w.renderer ? null : [];
  }
  geo(key, g, m, o = {}) {
    super.geo(key, g, m, o);
    if (this.links && o.solid === false && key !== 'snow' && key !== 'icicle') this.links.push(g.boundingBox.clone());
    return this;
  }

  /** Build what `fn` adds in a frame of its own (a Matrix4, or a position and an Euler). */
  within(m, fn, rot = null) {
    const old = this.frame, f = m.isMatrix4 ? m : new THREE.Matrix4().compose(new THREE.Vector3(...m), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot || [0, 0, 0]))), new THREE.Vector3(1, 1, 1));
    this.frame = old.clone().multiply(f);
    fn();
    this.frame = old;
    return this;
  }
  /** A point of the current frame in the world. */
  world(p) { return new THREE.Vector3(...p).applyMatrix4(this.frame).toArray(); }
  /** The ground's height at a point of the current frame, in that frame (level frames only). */
  land(x, z) { const p = this.world([x, 0, z]); return this.w.plan.landHeight(p[0], p[2]) - p[1]; }

  /** A thin round bar with no ends: a brace, a stay, a rail. */
  bar(key, a, b, r, seg = 5, o = {}) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), len = va.distanceTo(vb);
    if (len < 0.01) return this;
    const m = new THREE.Matrix4().compose(va.clone().add(vb).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, vb.sub(va).normalize()), new THREE.Vector3(1, 1, 1));
    return this.geo(key, turnedGeometry(o.r2 ?? r, r, len, seg, { open: true, off: this.off() }), m, { solid: o.solid ?? false });
  }
  /** Bars along a run of points. */
  run(key, pts, r, seg = 5, o) { for (let i = 1; i < pts.length; i++) this.bar(key, pts[i - 1], pts[i], r, seg, o); return this; }
  /** A round tube bent smoothly through points. */
  tube(key, pts, r, seg = 8, n = pts.length * 4, { closed = false, solid = false } = {}) {
    const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed, 'catmullrom', 0.5);
    const g = new THREE.TubeGeometry(c, n, r, seg, closed), uv = g.attributes.uv, L = c.getLength();
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * TAU * r, uv.getX(i) * L);
    return this.geo(key, g, null, { solid });
  }
  /** A cable hanging between two points, `sag` metres low in its middle. */
  cable(key, a, b, sag, r = 0.02, n = 14, seg = 4) {
    const pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n, p = mix3(a, b, t); p[1] -= 4 * sag * t * (1 - t); pts.push(p); }
    return this.run(key, pts, r, seg);
  }
  /** A flat ring bar (a rail, a hoop) round a vertical axis. */
  ring(key, x, y, z, R, r, { n = 32, seg = 5, a0 = 0, a1 = TAU } = {}) {
    const g = new THREE.TorusGeometry(R, r, seg, n, a1 - a0), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * TAU * r, uv.getX(i) * (a1 - a0) * R);
    return this.geo(key, g.rotateX(Math.PI / 2).rotateY(-a0), new THREE.Matrix4().makeTranslation(x, y, z), { solid: false });
  }
  /** A surface from `fn(u, v)`, u and v in 0..1. */
  skin(key, nu, nv, fn, { solid = false, flip = false } = {}) {
    const grid = [];
    for (let j = 0; j <= nv; j++) { const row = []; for (let i = 0; i <= nu; i++) row.push(fn(i / nu, j / nv)); grid.push(row); }
    return this.geo(key, sheet(grid, { flip }), null, { solid });
  }
  /** A flat outline [[x, z], ...] seen from above, given a thickness downward from `y`. */
  plate(key, outline, y, thick, o = {}) {
    const s = new THREE.Shape(outline.map(p => new THREE.Vector2(p[0], -p[1])));
    for (const h of o.holes || []) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], -p[1]))));
    const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 1 });
    return this.geo(key, g.rotateX(-Math.PI / 2).translate(0, y - thick, 0), null, { solid: o.solid ?? true });
  }
  /** A worn stone or block of ice. */
  chunk(key, [sx, sy, sz], [x, y, z], { rot = [0, 0, 0], seed = 1, solid = false, ...o } = {}) {
    const g = chunkGeometry(sx, sy, sz, { seed, ...o });
    return this.geo(key, g, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)), { solid });
  }
  /** A plate of broken ice. */
  floe([sx, sy, sz], [x, y, z], rot = [0, 0, 0], seed = 1, key = 'slab') {
    return this.geo(key, slabGeometry(sx, sy, sz, seed), new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)), { solid: false });
  }
  /** A scanned piece standing at a point. */
  piece(name, [x, y, z], yaw = 0, s = 1, { key = 'propsOut', tip = 0, solid = true } = {}) {
    const g = pieceGeometry(name);
    if (tip) g.rotateZ(tip);
    return this.geo(key, g.scale(s, s, s).rotateY(yaw).translate(x, y, z), null, { solid });
  }

  /** A lamp: its glowing glass, in a cage, and the mark the light pool reads. */
  lamp(x, y, z, { intensity = 9, distance = 14, s = 1, cage = true, color = 0xd99423, key = 'lantern' } = {}) {
    this.cyl(key, 0.055 * s, 0.07 * s, 0.17 * s, 10, [x, y, z], { solid: false });
    if (cage) {
      this.cyl('steelOut', 0.02 * s, 0.11 * s, 0.07 * s, 10, [x, y + 0.13 * s, z], { solid: false });
      this.cyl('steelOut', 0.09 * s, 0.09 * s, 0.03 * s, 10, [x, y - 0.1 * s, z], { solid: false });
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4, c = Math.cos(a) * 0.085 * s, d = Math.sin(a) * 0.085 * s; this.bar('steelOut', [x + c, y - 0.1 * s, z + d], [x + c, y + 0.1 * s, z + d], 0.006 * s, 4); }
    }
    if (intensity > 0) this.marks.push({ p: this.world([x, y - 0.05, z]), lamp: { color, intensity, distance, decay: 1.6 } });
    return this;
  }

  /* ---------------------------------------------------------------- lattice */

  /**
   * A lattice girder from `a` to `b`: four chords (`chord` wide) in a square `w0` across at `a` and `w1` at `b`, battens and diagonals between.
   * `sides` 3 gives a triangular one. `cross`: both diagonals of each bay. `up`: which way its first face looks.
   */
  lattice(key, a, b, w0, w1, { n = 0, chord = 0.06, brace = 0.018, sides = 4, cross = false, batten = true, braceKey = key, solid = true, turn = Math.PI / 4, seg = 4 } = {}) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(); d.normalize();
    const ref = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : UP, u = new THREE.Vector3().crossVectors(ref, d).normalize(), v = new THREE.Vector3().crossVectors(d, u);
    const bays = n || Math.max(1, Math.round(L / ((w0 + w1) / 2 * 1.05)));
    const at = (k, t) => {
      const s = mix(w0, w1, t) / 2 / (sides === 4 ? Math.SQRT1_2 : 0.866), q = turn + (((k % sides) + sides) % sides) / sides * TAU, p = A.clone().addScaledVector(d, L * t);
      return p.addScaledVector(u, Math.cos(q) * s).addScaledVector(v, Math.sin(q) * s).toArray();
    };
    for (let k = 0; k < sides; k++) {
      if (chord >= 0.05) this.beam(key, at(k, 0), at(k, 1), chord, { solid }); else this.bar(key, at(k, 0), at(k, 1), chord * 0.6, 5, { solid });
      for (let i = 0; i < bays; i++) {
        const t0 = i / bays, t1 = (i + 1) / bays, odd = (i + k) % 2;
        this.bar(braceKey, at(k + (odd ? 1 : 0), t0), at(k + (odd ? 0 : 1), t1), brace, seg);
        if (cross) this.bar(braceKey, at(k + (odd ? 0 : 1), t0), at(k + (odd ? 1 : 0), t1), brace, seg);
        if (batten && i) this.bar(braceKey, at(k, t0), at(k + 1, t0), brace, seg);
      }
    }
    return this;
  }

  /** An I-section from `a` to `b`: `h` deep (kept upright), flanges `w` wide. */
  joist(key, a, b, h, w, t = 0.02, { solid = true } = {}) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va), L = d.length(), m = va.add(vb).multiplyScalar(0.5);
    const yaw = Math.atan2(d.x, d.z), pitch = -Math.asin(d.y / L);
    const f = new THREE.Matrix4().compose(m, new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')), new THREE.Vector3(1, 1, 1));
    return this.within(f, () => { this.box(key, [t, h - 2 * t, L], [0, 0, 0], { solid }); this.box(key, [w, t, L], [0, h / 2 - t / 2, 0], { solid: false }); this.box(key, [w, t, L], [0, -h / 2 + t / 2, 0], { solid: false }); });
  }

  /* ------------------------------------------------------- stairs and rails */

  /** A handrail along points: stanchions, a top rail, a knee rail, and a toe board if asked. `h` high. */
  rail(key, pts, { h = 1.05, step = 1.5, r = 0.022, knee = true, toe = null, close = false, pickets = 0 } = {}) {
    const P = close ? [...pts, pts[0]] : pts, up = (p, y) => [p[0], p[1] + y, p[2]];
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], L = dist3(a, b), n = Math.max(1, Math.round(L / step));
      this.bar(key, up(a, h), up(b, h), r, 6, { solid: true });
      if (knee) this.bar(key, up(a, h * 0.52), up(b, h * 0.52), r * 0.75, 5);
      if (toe) this.beam(toe, up(a, 0.07), up(b, 0.07), [0.02, 0.13], { solid: false });
      for (let k = i === 1 && !close ? 0 : 1; k <= n; k++) { const p = mix3(a, b, k / n); this.bar(key, p, up(p, h), r, 6); this.cyl(key, r * 1.7, r * 1.7, r * 2, 6, up(p, h), { solid: false }); }
      if (pickets) { const m = Math.round(L / pickets); for (let k = 1; k < m; k++) { const p = mix3(a, b, k / m); this.bar(key, up(p, 0.05), up(p, h), 0.008, 4); } }
    }
    return this;
  }
  /** A straight stair from its foot to its head, `w` wide, with strings, treads and (on the sides asked for) rails. */
  stair(key, foot, head, w, { tread = key, rails = 'both', rise = 0.19, rail = 'steelOut', snow = false } = {}) {
    const dx = head[0] - foot[0], dz = head[2] - foot[2], L = Math.hypot(dx, dz), H = head[1] - foot[1], n = Math.max(2, Math.round(H / rise)), yaw = Math.atan2(dx, dz);
    this.at(foot[0], foot[1], foot[2], yaw, () => {
      for (const s of [-1, 1]) this.beam(key, [s * w / 2, 0, 0], [s * w / 2, H, L], [0.05, 0.26], { solid: true });
      for (let i = 1; i <= n; i++) {
        this.box(tread, [w - 0.05, 0.045, L / n + 0.03], [0, H * i / n - 0.02, L * (i - 0.5) / n], { c: 0.006, solid: false });
        if (snow) this.box('snow', [w - 0.12, 0.05, L / n * 0.7], [0, H * i / n + 0.02, L * (i - 0.4) / n], { c: 0.02, solid: false });
      }
      for (const s of [-1, 1]) if (rails === 'both' || rails === (s < 0 ? 'left' : 'right')) this.rail(rail, [[s * w / 2, 0.05, 0], [s * w / 2, H + 0.05, L]], { step: 1.3 });
    });
    return this;
  }
  /** A ladder up a face, with hoops round the climber from `hoops` metres up. `yaw`: which way its climber's back is turned. */
  ladder(key, x, y0, y1, z, yaw = 0, { w = 0.42, hoops = 0, off = 0.16 } = {}) {
    this.at(x, 0, z, yaw, () => {
      for (const s of [-1, 1]) this.bar(key, [s * w / 2, y0, 0], [s * w / 2, y1, 0], 0.02, 5, { solid: true });
      for (let y = y0 + 0.28; y < y1 - 0.05; y += 0.3) this.bar(key, [-w / 2, y, 0], [w / 2, y, 0], 0.013, 5);
      for (let y = y0 + 1; y < y1; y += 2.4) for (const s of [-1, 1]) this.bar(key, [s * w / 2, y, 0], [s * w / 2, y, -off], 0.014, 4);
      if (hoops) {
        const R = 0.36, top = [];
        for (let y = y0 + hoops; y <= y1 + 0.4; y += 0.9) this.ring(key, 0, y, R * 0.82, R, 0.013, { n: 12, a0: -0.75, a1: Math.PI + 0.75 });
        for (const a of [0.2, Math.PI / 2, Math.PI - 0.2]) top.push([Math.cos(a) * R, Math.sin(a) * R + R * 0.82]);
        for (const [px, pz] of top) this.bar(key, [px, y0 + hoops, pz], [px, y1 + 0.4, pz], 0.012, 4);
      }
    });
    return this;
  }

  /* ----------------------------------------------------------- house joinery */

  /** A sash window in a wall whose outside looks along +z of its own frame: frame, bars, dark glass, a sill with snow on it. */
  window(x, y, z, yaw, w, h, { frame = 'trimWhite', nx = 2, ny = 3, glass = 'glassDark', shutters = null, hood = true, lit = false } = {}) {
    this.at(x, y, z, yaw, () => {
      const t = 0.075;
      this.box(lit ? 'lantern' : glass, [w, h, 0.02], [0, 0, -0.012], { solid: false });
      for (const s of [-1, 1]) this.box(frame, [t, h + 2 * t, 0.09], [s * (w / 2 + t / 2), 0, 0.02], { c: 0.008, solid: false });
      for (const s of [-1, 1]) this.box(frame, [w + 2 * t, t, 0.09], [0, s * (h / 2 + t / 2), 0.02], { c: 0.008, solid: false });
      for (let i = 1; i < nx; i++) this.box(frame, [0.028, h, 0.045], [w * (i / nx - 0.5), 0, 0.006], { solid: false });
      for (let i = 1; i < ny; i++) this.box(frame, [w, ny % 2 === 0 && i === ny / 2 ? 0.05 : 0.028, 0.045], [0, h * (i / ny - 0.5), 0.006], { solid: false });
      this.box(frame, [w + 0.3, 0.05, 0.19], [0, -h / 2 - t - 0.02, 0.07], { c: 0.01, solid: false });
      this.snow(-w / 2 - 0.1, w / 2 + 0.1, -0.02, 0.15, -h / 2 - t + 0.005, 0.07, { step: 0.12 });
      if (hood) { this.box(frame, [w + 0.34, 0.06, 0.17], [0, h / 2 + t + 0.05, 0.065], { c: 0.01, solid: false }); this.snow(-w / 2 - 0.12, w / 2 + 0.12, -0.03, 0.14, h / 2 + t + 0.08, 0.06, { step: 0.12 }); }
      if (shutters) for (const s of [-1, 1]) {
        const cx = s * (w / 2 + t + w * 0.27 + 0.02), sw = w * 0.5;
        this.box(shutters, [sw, h + 0.06, 0.035], [cx, 0, 0.03], { c: 0.006, solid: false });
        for (const e of [-1, 1]) this.box(shutters, [sw, 0.09, 0.03], [cx, e * h * 0.36, 0.055], { c: 0.005, solid: false });
      }
    });
    return this;
  }
  /** A boarded door in a wall, ledged and braced, with its frame and strap hinges. */
  door(x, y, z, yaw, w, h, { key = 'paintRedOut', frame = 'trimWhite', light = true } = {}) {
    this.at(x, y, z, yaw, () => {
      const n = Math.round(w / 0.16);
      for (let i = 0; i < n; i++) this.box(key, [w / n - 0.006, h, 0.05], [w * ((i + 0.5) / n - 0.5), h / 2, 0.01 + (i % 2) * 0.004], { c: 0.005, solid: false });
      for (const s of [-1, 1]) this.box(frame, [0.11, h + 0.11, 0.12], [s * (w / 2 + 0.055), h / 2 + 0.05, 0.02], { c: 0.01, solid: false });
      this.box(frame, [w + 0.34, 0.13, 0.15], [0, h + 0.065, 0.03], { c: 0.01, solid: false });
      for (const e of [0.16, 0.86]) { this.box('steelOut', [w * 0.72, 0.05, 0.012], [-w * 0.13, h * e, 0.045], { solid: false }); }
      this.bar('steelOut', [w * 0.38, h * 0.44, 0.06], [w * 0.38, h * 0.52, 0.06], 0.014, 5);
      if (light) { this.box('glassDark', [w * 0.42, h * 0.2, 0.02], [0, h * 0.72, 0.035], { solid: false }); for (const s of [-1, 1]) this.box(key, [w * 0.5, 0.05, 0.03], [0, h * (0.72 + s * 0.105), 0.045], { solid: false }); }
    });
    return this;
  }

  /* ------------------------------------------------------------ snow and ice */

  /** Snow lying on a flat top: a pillow `h` deep, rounded over at its edges and uneven. */
  snow(x0, x1, z0, z1, y, h, { step = 0.4, seed = 1, edge = 0.35, key = 'snow' } = {}) {
    const nx = Math.max(3, Math.round((x1 - x0) / step)), nz = Math.max(3, Math.round((z1 - z0) / step)), e = Math.min(edge, (x1 - x0) / 2.2, (z1 - z0) / 2.2);
    return this.skin(key, nx + 2, nz + 2, (u, v) => {
      const k = (t, n) => { const q = t * (n + 2); return q <= 1 ? 0 : q >= n + 1 ? 1 : (q - 1) / n; };
      const s = k(u, nx), t = k(v, nz), skirt = u === 0 || u === 1 || v === 0 || v === 1;
      const x = x0 + (x1 - x0) * s, z = z0 + (z1 - z0) * t;
      const d = Math.min(x - x0, x1 - x, z - z0, z1 - z), r = Math.min(1, d / e), rise = Math.sqrt(Math.max(0, 1 - (1 - r) * (1 - r)));
      const n = fbm2(x * 0.9 + seed * 5.1, z * 0.9 + seed * 2.3, 171, 3);
      return [x, y + (skirt ? -0.02 : h * (0.3 + 0.7 * rise) * (0.55 + 0.9 * n)), z];
    }, { flip: true });
  }
  /** Snow drifted round a foot: `r0` its inside, `r` how far it runs, `h` how high, longest downwind (east). Lies on the ground. */
  drift(x, z, r0, r, h, seed = 1, seg = 22) {
    const lie = (px, pz) => this.land(px, pz);
    return this.skin('snow', seg, 6, (u, v) => {
      const a = -u * TAU, c = Math.cos(a), s = Math.sin(a), lee = 0.5 + 0.5 * c, n = fbm2(c * 1.6 + seed * 3.1, s * 1.6 + 7, 131, 3);
      const out = r0 + (r - r0) * v * (0.62 + 0.38 * lee) * (0.8 + 0.2 * n), px = x + c * out, pz = z + s * out;
      return [px, lie(px, pz) + h * Math.pow(1 - v, 1.7) * (0.45 + 0.55 * lee) * (0.6 + 0.8 * n) - 0.08 * v, pz];
    }, { flip: true });
  }
  /** A bank of snow against a long straight foot from `a` to `b`, `out` metres wide on its `side` (+1: right of a->b), `h` high. */
  bank(a, b, out, h, side = 1, seed = 1) {
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]), ux = (b[0] - a[0]) / L, uz = (b[2] - a[2]) / L, nx = -uz * side, nz = ux * side;
    return this.skin('snow', Math.max(8, Math.round(L / 0.45)), 7, (u, v) => {
      const q = Math.min(1, Math.min(u, 1 - u) * L / Math.min(2.4, L * 0.45)), end = q * q * (3 - 2 * q), n = fbm2(u * L * 0.5 + seed * 4.7, seed * 1.9, 137, 3), o = out * v * (0.6 + 0.7 * n) * (0.5 + 0.5 * end);
      const x = a[0] + ux * L * u + nx * o, z = a[2] + uz * L * u + nz * o;
      return [x, this.land(x, z) + h * Math.pow(1 - v, 1.8) * (0.4 + 1.0 * n) * end - 0.08 * v, z];
    }, { flip: side > 0 });
  }
  /** Icicles along an edge from `a` to `b`: a few long, most short, thickest where they hang from. */
  icicles(a, b, { per = 5, len = 0.6, seed = 1, key = 'icicle' } = {}) {
    const L = dist3(a, b), r = rng(seed * 131 + 7), n = Math.max(2, Math.round(L * per));
    for (let i = 0; i < n; i++) {
      const p = mix3(a, b, (i + r()) / n), h = len * (0.18 + Math.pow(r(), 2.6)), w = 0.012 + h * 0.035;
      this.cyl(key, w, 0.003, h, 5, [p[0] + (r() - 0.5) * 0.03, p[1] - h / 2 + 0.01, p[2] + (r() - 0.5) * 0.03], { open: true, solid: false });
    }
    return this;
  }

  /** A wire strainer and its two ends: the turnbuckle a stay is drawn tight with, at `t` along it. */
  stay(key, a, b, r = 0.014, t = 0.12) {
    this.bar(key, a, b, r, 4);
    const p = mix3(a, b, t), q = mix3(a, b, t + 0.45 / dist3(a, b));
    this.bar(key, p, q, r * 2.4, 6);
    return this;
  }

  done(o = {}) {
    const g = super.done(o);
    // What is too thin or too small for its shadow to be seen throws none.
    g.traverse(m => { if (m.isMesh && NO_SHADOW.has(m.name.split(':').pop())) m.castShadow = false; });
    g.userData.noWeather = true;
    if (this.links) g.userData.linkBoxes = this.links;
    for (const { p, lamp } of this.marks) {
      const m = new THREE.Object3D();
      m.position.set(...p); m.userData.lamp = lamp;
      g.add(m); this.w.lamps.push(m);
    }
    return g;
  }
  /** What moves: never baked, never merged with what stands. Drawn about its own origin. */
  mover(o = {}) {
    const g = super.mover({ shadow: false, ...o });
    g.userData.phys = 'ambient';
    return g;
  }
}

/** A turning wheel (a bullwheel, a rotor's hub) in the xy plane: rim, spokes, hub. */
export function wheel(A, key, R, { rim = 0.09, spokes = 8, hub = 0.22, thick = 0.12 } = {}) {
  const pts = [[R - rim, -thick / 2], [R, -thick / 2], [R - 0.035, -thick * 0.15], [R - 0.035, thick * 0.15], [R, thick / 2], [R - rim, thick / 2], [R - rim, -thick / 2]];
  const m = new THREE.Matrix4().makeRotationX(Math.PI / 2);
  A.within(m, () => {
    A.lathe(key, pts, 40, [0, 0, 0], { solid: false });
    A.cyl(key, hub, hub, thick * 2.2, 16, [0, 0, 0], { bevel: 0.02, solid: false });
    for (let i = 0; i < spokes; i++) { const a = i / spokes * TAU; A.beam(key, [Math.cos(a) * hub * 0.8, 0, Math.sin(a) * hub * 0.8], [Math.cos(a) * (R - rim * 0.6), 0, Math.sin(a) * (R - rim * 0.6)], [0.05, 0.07], { solid: false }); }
  });
}

/** An n-sided outline of apothem `r` (flat to flat / 2), its first flat facing +z turned by `a0`. */
export const polygon = (n, r, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i + 0.5) / n * TAU, R = r / Math.cos(Math.PI / n); return [Math.sin(a) * R, Math.cos(a) * R]; });

/**
 * A solid from a field: `f(x, y, z)` is negative inside it. Surface nets over a box of cells `c` across: one vertex a cell the surface passes
 * through, set where its edges are crossed. For what no lathe or sheet can make: an arch, a fused curtain of ice, a scoured tower.
 */
export function solid([x0, y0, z0], [x1, y1, z1], c, f) {
  const nx = Math.ceil((x1 - x0) / c), ny = Math.ceil((y1 - y0) / c), nz = Math.ceil((z1 - z0) / c), W = nx + 1, H = ny + 1;
  const v = new Float32Array(W * H * (nz + 1)), id = (i, j, k) => (k * H + j) * W + i;
  for (let k = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v[id(i, j, k)] = f(x0 + i * c, y0 + j * c, z0 + k * c);
  const at = new Int32Array(v.length).fill(-1), pos = [], idx = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const q = [0, 1, 2, 3, 4, 5, 6, 7].map(b => v[id(i + (b & 1), j + (b >> 1 & 1), k + (b >> 2))]);
    let n = 0, sx = 0, sy = 0, sz = 0;
    for (const [a, b] of E) if ((q[a] < 0) !== (q[b] < 0)) { const t = q[a] / (q[a] - q[b]); n++; sx += mix(a & 1, b & 1, t); sy += mix(a >> 1 & 1, b >> 1 & 1, t); sz += mix(a >> 2, b >> 2, t); }
    if (n) { at[id(i, j, k)] = pos.length / 3; pos.push(x0 + (i + sx / n) * c, y0 + (j + sy / n) * c, z0 + (k + sz / n) * c); }
  }
  const quad = (a, b, d, e, flip) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; if (flip) idx.push(a, d, b, a, e, d); else idx.push(a, b, d, a, d, e); };
  for (let k = 1; k < nz; k++) for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) {
    const s = v[id(i, j, k)] < 0;
    if (s !== v[id(i + 1, j, k)] < 0) quad(at[id(i, j - 1, k - 1)], at[id(i, j, k - 1)], at[id(i, j, k)], at[id(i, j - 1, k)], !s);
    if (s !== v[id(i, j + 1, k)] < 0) quad(at[id(i - 1, j, k - 1)], at[id(i - 1, j, k)], at[id(i, j, k)], at[id(i, j, k - 1)], !s);
    if (s !== v[id(i, j, k + 1)] < 0) quad(at[id(i - 1, j - 1, k)], at[id(i, j - 1, k)], at[id(i, j, k)], at[id(i - 1, j, k)], !s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
