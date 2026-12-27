/**
 * verdigris/works/kit.js — the parts Verdigris's great works are put together from: courses of cut stone, machicolated galleries, pointed windows
 * with their tracery, voussoired arches, copper roofs with standing seams, finials and vanes, gears, chains, clinker hulls.
 *
 * `VdWorks` is Lanternfall's `Works` (Teeter's `Assembly` under it: one mesh a material a square, every solid part's box kept for the overlap check).
 * Lengths are metres. An angle `a` round an upright axis is measured from +z toward +x, as `at(..., ry)` turns.
 */

import * as THREE from 'three';
import { Works, sheet, rng, TAU, mix, mix3, dist3, solid, polygon } from '../../lanternfall/works/kit.js';
import { chamferBoxGeometry } from '../../kettle/kit.js';
import { PIECES } from '../pictures.js';
import { WATER } from '../fort-plan.js';

export { sheet, rng, TAU, mix, mix3, dist3, solid, polygon, WATER };
/** Names the shared makers use for what they build in, in this world's materials. */
const ALIAS = { steelOut: 'darkSteel', trimWhite: 'copingG', paintRedOut: 'timberDark', propsOut: 'props' };
/** A part smaller than this every way (m) is drawn only from within `REACH` metres of its square, and throws no shadow: a bolt, a link, a crocket. */
const FINE = 0.62;
export const REACH = 46;
/** The order such meshes are drawn in: after everything else that is solid, which hides most of them. It also keeps `consolidateStatic` from merging them with the rest. */
export const FINE_ORDER = 1;
/** Thin or small: their shadow would not be seen. */
const NO_SHADOW = new Set(['rope', 'glassDark', 'brass', 'lantern', 'pane', 'slit', 'steelBright', 'glass', 'glassCarboy', 'glassAmber', 'steel']);

/** The strip between two outlines that share their foot line: a frame open at the bottom. */
export const hoop = (outer, inner) => [...outer, ...inner.slice().reverse()];
export const polar = (x, z, r, a) => [x + Math.sin(a) * r, z + Math.cos(a) * r];

export class VdWorks extends Works {
  constructor(w, name, { cell = 60 } = {}) { super(w, name, { cell, sink: false }); this.small = cell < 1e5; }

  geo(key, g, m, o = {}) {
    key = ALIAS[key] || key;
    const mat = this.w.M[key];
    if (mat?.vertexColors && !o.tint && !g.attributes.color) { const k = 0.74 + this.rnd() * 0.4; o = { ...o, tint: [k, k * 0.985, k * 0.955] }; }
    super.geo(key, g, m, o);
    // Assembly has just put it in its bucket, its box worked out in the world's frame: small parts go to a bucket of their own.
    if (!this.small || !mat || mat.transparent) return this;
    const b = g.boundingBox, s = Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z);
    if (s < FINE) for (const [id, q] of this.buckets) if (q.list[q.list.length - 1] === g) { q.list.pop(); if (!q.list.length) this.buckets.delete(id); const f = `${id}|fine`; if (!this.buckets.has(f)) this.buckets.set(f, { key, list: [], fine: true }); this.buckets.get(f).list.push(g); break; }
    return this;
  }
  /** Timber's grain runs along its length whichever way the piece lies. */
  box(key, s, p, o = {}) {
    const [sx, sy, sz] = s;
    if (!this.w.M[ALIAS[key] || key]?.vertexColors || (sy >= sx && sy >= sz)) return super.box(key, s, p, o);
    const c = o.c || 0, g = sx >= sz ? chamferBoxGeometry(sy, sx, sz, c, this.off()).rotateZ(-Math.PI / 2) : chamferBoxGeometry(sx, sz, sy, c, this.off()).rotateX(Math.PI / 2);
    return this.geo(key, g, new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot || [0, 0, 0]))), new THREE.Vector3(1, 1, 1)), { tint: o.tint, solid: o.solid });
  }
  /** No snow falls here (the shared window lays it on its sill). */
  snow() { return this; }
  /** A scanned piece. */
  piece(name, [x, y, z], yaw = 0, s = 1, { rot = null, solid = true } = {}) {
    const g = PIECES.geometry(name).clone().scale(s, s, s);
    if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)));
    return this.geo('props', g.rotateY(yaw).translate(x, y, z), null, { solid });
  }

  /* ---------------------------------------------------------------- masonry */

  /** A round wall, battered or straight: `profile` [[r, y], ...] from its foot up. */
  drum(x, z, profile, { key = 'drum', seg = 40 } = {}) { return this.lathe(key, profile, seg, [x, 0, z]); }

  /** One course of cut stones round a circle: `r` its face, `y` its bed, `h` high, `d` deep. Each stone sits a hair off its neighbours. */
  course(x, z, r, y, h, d, { n = 0, key = 'copingG', a0 = 0, a1 = TAU, c = 0.022, shake = 0.012, solid = true } = {}) {
    const span = a1 - a0; n = n || Math.max(6, Math.round(span * r / 0.85));
    const w = 2 * r * Math.tan(span / n / 2) - 0.008;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i + 0.5) / n * span, j = (this.rnd() - 0.5) * 2 * shake;
      this.at(x, y + h / 2, z, a, () => this.box(key, [w, h - 0.006, d], [0, 0, r - d / 2 + j], { c, solid }));
    }
    return this;
  }
  /** A straight course from `a` to `b` ([x, z]), its face looking `side` (+1: right of a to b). */
  courseLine(a, b, y, h, d, { key = 'copingG', len = 0.95, c = 0.022, shake = 0.01, solid = true } = {}) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / len));
    this.at(a[0], y + h / 2, a[1], yaw, () => { for (let i = 0; i < n; i++) this.box(key, [d, h - 0.006, L / n - 0.008], [(this.rnd() - 0.5) * 2 * shake, 0, (i + 0.5) / n * L], { c, solid }); });
    return this;
  }

  /** A stone bracket in three rolls, standing out `out` from a wall whose face is at the frame's origin and looks along +z. Its top at y = 0. */
  corbel(w, h, out, key = 'copingG') {
    const pts = [[0, 0], [out, 0]], n = 3;
    for (let k = 0; k < n; k++) {   // each roll: a flat fillet, then a quarter round in and down
      const x1 = out * (1 - k / n), x0 = out * (1 - (k + 1) / n), y0 = -h * k / n, y1 = -h * (k + 1) / n, f = (y1 - y0) * 0.3;
      pts.push([x1, y0 + f]);
      for (let q = 1; q <= 4; q++) { const t = q / 4 * Math.PI / 2; pts.push([x0 + (x1 - x0) * Math.cos(t), y0 + f + (y1 - y0 - f) * Math.sin(t)]); }
    }
    pts.push([-0.12, -h], [-0.12, 0]);
    return this.slab(key, pts, w, [0, 0, 0], { ry: -Math.PI / 2 });
  }
  /** The little arch between two corbels: a stone `w` by `h` with a round-headed bite out of its foot, facing +z. */
  biteStone(w, h, bite, d, y, z, key = 'copingG') {
    const r = Math.min(bite / 2, h * 0.75), pts = [[-w / 2, 0], [-w / 2, h], [w / 2, h], [w / 2, 0], [r, 0]];
    for (let q = 1; q < 8; q++) { const t = q / 8 * Math.PI; pts.push([Math.cos(t) * r, Math.sin(t) * r]); }
    pts.push([-r, 0]);
    return this.slab(key, pts.reverse(), d, [0, y, z]);
  }
  /** A merlon with its arrow loop, coped with a two-way slope; its face looks +z, its foot at y = 0. */
  merlon(w, h, d, { loop = true, key = 'stoneG', z = 0, cap = 'capG' } = {}) {
    this.box(key, [w, h, d], [0, h / 2, z], { c: 0.03 });
    this.slab(cap, [[-d / 2 - 0.09, 0], [d / 2 + 0.09, 0], [d / 2 + 0.09, 0.07], [0.05, 0.24], [-0.05, 0.24], [-d / 2 - 0.09, 0.07]], w + 0.1, [0, h, z], { ry: Math.PI / 2 });
    if (loop) { this.box('slit', [0.075, h * 0.55, 0.02], [0, h * 0.5, z + d / 2 + 0.004], { solid: false }); this.box('slit', [0.26, 0.07, 0.02], [0, h * 0.58, z + d / 2 + 0.004], { solid: false }); for (const s of [-1, 1]) this.box('copingG', [0.09, h * 0.62, 0.03], [s * 0.1, h * 0.5, z + d / 2 + 0.006], { solid: false }); }
    return this;
  }

  /**
   * A MACHICOLATED GALLERY round a drum: corbels, little arches on them, a parapet standing out over the gaps, merlons. `r` the wall's face, `y` the
   * corbels' feet, `out` how far it stands out. Returns the height of the parapet's top.
   */
  galleryRound(x, z, r, y, { out = 0.75, ch = 1.15, wall = 0.95, mer = 0.95, n = 0, a0 = 0, a1 = TAU, loops = true, key = 'drum' } = {}) {
    const full = a1 - a0 > TAU - 0.01, N = n || Math.round((a1 - a0) * r / 0.95), R = r + out, top = y + ch, band = 0.42;
    for (let i = 0; i < N + (full ? 0 : 1); i++) { const a = a0 + i / N * (a1 - a0); this.at(x, top, z, a, () => this.within([0, 0, r], () => this.corbel(0.34, ch, out))); }
    const w = 2 * R * Math.tan((a1 - a0) / N / 2);
    for (let i = 0; i < N; i++) { const a = a0 + (i + 0.5) / N * (a1 - a0); this.at(x, 0, z, a, () => this.biteStone(w + 0.02, band, w - 0.36, 0.3, top - 0.02, R - 0.16)); }
    const y1 = top + band - 0.02, seg = Math.max(12, Math.round((a1 - a0) / TAU * 44));
    this.skin(key, seg, 1, (u, v) => { const a = a0 + u * (a1 - a0), p = polar(x, z, R, a); return [p[0], y1 + v * wall, p[1]]; }, { solid: true, flip: false });
    this.skin(key, seg, 1, (u, v) => { const a = a0 + u * (a1 - a0), p = polar(x, z, R - 0.45, a); return [p[0], y1 + v * wall, p[1]]; }, { flip: true });
    this.course(x, z, R + 0.09, y1 + wall - 0.02, 0.2, 0.66, { a0, a1 });
    // The wall-walk behind it.
    this.skin('flags', seg, 1, (u, v) => { const p = polar(x, z, mix(r * 0.55, R - 0.2, v), a0 + u * (a1 - a0)); return [p[0], y1 + 0.12, p[1]]; }, { flip: false });
    const m = Math.max(4, Math.round((a1 - a0) * R / 1.75));
    for (let i = 0; i < m; i++) this.at(x, y1 + wall + 0.17, z, a0 + (i + 0.5) / m * (a1 - a0), () => this.merlon(1.05, mer, 0.5, { z: R - 0.24, loop: loops && i % 2 === 0 }));
    return y1 + wall + 0.18;
  }

  /** The same round a rectangle. `y` the corbels' feet; returns the parapet's top. `skip`: sides left out ('n' z0, 's' z1, 'w' x0, 'e' x1). */
  gallery([x0, x1, z0, z1], y, { out = 0.8, ch = 1.2, wall = 0.95, mer = 1.0, step = 1.0, loops = true, skip = '', key = 'stoneG' } = {}) {
    const top = y + ch, band = 0.44, y1 = top + band - 0.02;
    for (const [side, cx, cz, yaw, L] of [['s', (x0 + x1) / 2, z1, 0, x1 - x0], ['n', (x0 + x1) / 2, z0, Math.PI, x1 - x0], ['e', x1, (z0 + z1) / 2, Math.PI / 2, z1 - z0], ['w', x0, (z0 + z1) / 2, -Math.PI / 2, z1 - z0]]) {
      if (skip.includes(side)) continue;
      const W = L + 2 * out, n = Math.round(W / step), s = W / n, trim = side === 'e' || side === 'w' ? 0.46 : 0;
      this.at(cx, 0, cz, yaw, () => {
        for (let i = 0; i <= n; i++) { const p = -W / 2 + i * s; if (Math.abs(p) < L / 2 + 0.05) this.within([p, top, 0], () => this.corbel(0.34, ch, out)); }
        for (let i = 0; i < n; i++) this.within([-W / 2 + (i + 0.5) * s, 0, 0], () => this.biteStone(s + 0.004, band, s - 0.36, 0.3, top - 0.02, out - 0.15));
        this.box(key, [W - 2 * trim, wall, 0.46], [0, y1 + wall / 2, out - 0.23]);
        const m = Math.round(W / 1.05), q = W / m;
        for (let i = 0; i < m; i++) this.box('copingG', [q - 0.008, 0.2, 0.68], [-W / 2 + (i + 0.5) * q, y1 + wall + 0.08, out - 0.24 + (this.rnd() - 0.5) * 0.02], { c: 0.022, solid: false });
        const k = Math.max(3, Math.round(W / 1.95)), e = (W - 1.15) / (k - 1);
        for (let i = 0; i < k; i++) if (!trim || (i && i < k - 1)) this.within([-W / 2 + 0.575 + i * e, y1 + wall + 0.18, 0], () => this.merlon(1.15, mer, 0.5, { z: out - 0.24, loop: loops && i % 2 === 1 }));
      });
    }
    return y1 + wall + 0.18;
  }

  /** The two-centred outline of a pointed opening `w` wide, its springing at `h`: points from its right foot over the top to its left foot. */
  static ogive(w, h, k = 1, foot = 0, n = 9) {
    const hw = w / 2, R = w * k, right = [];    // each side an arc struck from beyond the middle
    const top = Math.sqrt(Math.max(0, R * R - (R - hw) * (R - hw))), end = Math.atan2(top, R - hw);
    for (let i = 0; i <= n; i++) { const t = end * i / n; right.push([hw - R + Math.cos(t) * R, h + Math.sin(t) * R]); }
    return [[hw, foot], ...right, ...right.slice(0, -1).reverse().map(([x, y]) => [-x, y]), [-hw, foot]];
  }
  /**
   * A pointed window in a wall whose face looks along +z: dark behind, a moulded frame in two orders, a mullion and a cusped roundel over it, bars, a
   * sill and a drip mould. `y` is the sill.
   */
  lancet(x, y, z, yaw, w, h, { lights = 1, bars = true, key = 'copingG', drip = true, open = false } = {}) {
    const O = VdWorks.ogive;
    this.at(x, y, z, yaw, () => {
      if (!open) this.slab('slit', O(w, h), 0.02, [0, 0, 0.012]);
      this.slab(key, hoop(O(w + 0.5, h + 0.02, 1, 0), O(w + 0.2, h, 1, 0)), 0.16, [0, 0, 0.05]);
      this.slab(key, hoop(O(w + 0.22, h, 1, 0), O(w, h, 1, 0)), 0.09, [0, 0, 0.045]);
      if (drip) this.slab(key, hoop(O(w + 0.78, h + 0.02, 1, h * 0.82), O(w + 0.5, h, 1, h * 0.82)), 0.27, [0, 0, 0.08]);
      this.box(key, [w + 0.72, 0.16, 0.36], [0, -0.1, 0.11], { c: 0.03, solid: false });
      const rise = w * 0.866;
      if (lights > 1) {
        const lw = w / lights;
        for (let i = 1; i < lights; i++) this.box(key, [0.085, h + 0.05, 0.1], [-w / 2 + i * lw, h / 2, 0.035], { c: 0.018, solid: false });
        for (let i = 0; i < lights; i++) this.slab(key, hoop(O(lw, h - 0.02, 1, h - 0.3), O(lw - 0.13, h - 0.05, 1, h - 0.3)).map(([a, b]) => [a - w / 2 + (i + 0.5) * lw, b]), 0.07, [0, 0, 0.04]);
        // The roundel in the head, with four cusps.
        const R = w * 0.17, cy = h + rise * 0.56, ring = Array.from({ length: 20 }, (_, i) => [Math.cos(i / 20 * TAU) * (R + 0.06), cy + Math.sin(i / 20 * TAU) * (R + 0.06)]);
        const foil = Array.from({ length: 32 }, (_, i) => { const t = i / 32 * TAU, r = R * (0.62 + 0.34 * Math.abs(Math.cos(2 * t))); return [Math.cos(t) * r, cy + Math.sin(t) * r]; }).reverse();
        this.slab(key, ring, 0.08, [0, 0, 0.042], { holes: [foil] });
      }
      if (bars) { for (let q = 0.4; q < h; q += 0.52) this.bar('rusted', [-w / 2, q, 0.028], [w / 2, q, 0.028], 0.011, 4); const m = Math.round(w / 0.2); for (let i = 1; i < m; i++) this.bar('rusted', [-w / 2 + i / m * w, 0, 0.026], [-w / 2 + i / m * w, h + rise * 0.45, 0.026], 0.008, 4); }
    });
    return this;
  }
  /** An arch of cut stones in a plane facing +z: clear span `w`, its springing at `y`, `ring` deep, `d` thick, `pointed` or round. */
  arch(w, y, ring, d, { z = 0, n = 13, k = 1, pointed = true, key = 'copingG', proud = 0.05 } = {}) {
    const R = pointed ? w * k : w / 2, cx = pointed ? w / 2 - R : 0, end = pointed ? Math.acos((R - w / 2) / R) : Math.PI / 2, m = Math.max(3, Math.floor(n / 2));
    for (const s of [1, -1]) for (let i = 0; i < m; i++) {
      const t0 = end * i / m, t1 = end * (i + 1) / m, g = 0.004, p = (r, t) => [s * (cx + Math.cos(t) * r), y + Math.sin(t) * r], o = R + ring * (1 + (i % 2) * 0.06);
      const q = [p(R, t0 + g), p(o, t0 + g * 0.6), p(o, t1 - g * 0.6), p(R, t1 - g)];
      this.slab(key, s > 0 ? q : q.reverse(), d + (i % 2 ? 0 : 0.02), [0, 0, z]);
    }
    if (proud && pointed) { const t = y + Math.sin(end) * R; this.slab(key, [[-0.17, t - 0.1], [0.17, t - 0.1], [0.27, t + ring + 0.12], [-0.27, t + ring + 0.12]], d + proud * 2, [0, 0, z]); }
    return this;
  }
  /** Fallen stones about a point. */
  rubble(x, y, z, spread, n, { key = 'stoneG', s = 0.5, seed = 1 } = {}) {
    const r = rng(seed * 977 + 3);
    for (let i = 0; i < n; i++) { const q = Math.sqrt(r()) * spread, a = r() * TAU, k = s * (0.45 + r()), lie = q < spread * 0.4 ? s * 0.5 : 0; this.box(i % 3 ? key : 'copingG', [k * 1.3, k * 0.75, k], [x + Math.sin(a) * q, y + k * 0.25 + lie, z + Math.cos(a) * q], { c: k * 0.09, rot: [(r() - 0.5) * 0.9, r() * 3, (r() - 0.5) * 0.9], solid: false }); }
    return this;
  }

  /* ------------------------------------------------------------ copper roofs */

  /** A conical roof bell-cast at its eaves, with standing seams, a gutter roll and its finial. `r` at the eaves, `y` the eaves, `h` high. */
  spire(x, z, r, y, h, { seams = 22, seg = 44, flare = 0.24, finial = 1, vane = null, key = 'roof', sides = 0, cusp = 0.82 } = {}) {
    const prof = [], N = 9;
    for (let i = 0; i <= N; i++) { const t = i / N; prof.push([Math.max(0.05, r * Math.pow(1 - t, 1 + flare * (1 - t) * 1.6) * (1 - 0.02 * Math.sin(t * 9))), y + h * Math.pow(t, cusp + (1 - cusp) * t)]); }
    const m = sides || seg;
    this.lathe(key, [[r - 0.12, y - 0.16], [r + 0.02, y - 0.12], ...prof], m, [x, 0, z]);
    this.ring(key, x, y - 0.05, z, r + 0.03, 0.055, { n: m, seg: 6 });
    const k = sides || seams;
    for (let i = 0; i < k; i++) {
      const a = (i + (sides ? 0 : 0.5)) / k * TAU, last = !sides && i % 2 ? Math.floor(N * 0.62) : N;
      this.run(key, prof.slice(0, last + 1).map(([q, v]) => { const p = polar(x, z, q + 0.012, a); return [p[0], v + 0.008, p[1]]; }), sides ? 0.045 : 0.022, 4);
    }
    // Laps where one sheet ends and the next begins.
    for (const i of [2, 4, 6]) this.ring(key, x, prof[i][1], z, prof[i][0] + 0.012, 0.014, { n: m, seg: 4 });
    if (finial) this.finial(x, y + h - 0.25, z, finial, vane);
    return y + h;
  }
  /** A finial: a turned copper stem with two bulbs and a spike; `vane` adds one that is a retort, a fish or a pennant. */
  finial(x, y, z, s = 1, vane = null, key = 'patina') {
    this.lathe(key, [[0.16, 0], [0.19, 0.06], [0.1, 0.16], [0.09, 0.34], [0.2, 0.46], [0.24, 0.6], [0.18, 0.74], [0.07, 0.84], [0.06, 1.05], [0.12, 1.13], [0.12, 1.22], [0.045, 1.3], [0.03, 1.9], [0.004, 2.5]].map(([a, b]) => [a * s, b * s]), 14, [x, y, z], { solid: false });
    if (vane) this.vane(x, y + 2.35 * s, z, s, vane, key);
    return this;
  }
  vane(x, y, z, s, kind, key = 'patina', yaw = 0.7) {
    this.bar(key, [x, y - 0.3 * s, z], [x, y + 0.9 * s, z], 0.022 * s, 6);
    for (const a of [0, Math.PI / 2]) this.at(x, y, z, a + yaw * 0.4, () => { this.bar(key, [-0.5 * s, 0, 0], [0.5 * s, 0, 0], 0.012 * s, 4); for (const e of [-1, 1]) this.cyl(key, 0.03 * s, 0.03 * s, 0.05 * s, 6, [e * 0.5 * s, 0, 0], { rot: [0, 0, Math.PI / 2], solid: false }); });
    const shapes = {
      // An alchemist's retort: a round belly, its long neck drawn down and away.
      retort: (() => { const p = []; for (let i = 0; i <= 18; i++) { const t = 0.62 + i / 18 * 5.0; p.push([-0.35 + Math.cos(t) * 0.36, 0.42 + Math.sin(t) * 0.36]); } p.push([0.1, 0.5], [0.85, 0.2], [0.9, 0.28], [0.12, 0.74], [-0.1, 0.8]); return p; })(),
      fish: [[-0.95, 0.68], [-0.72, 0.45], [-0.95, 0.2], [-0.5, 0.36], [-0.1, 0.2], [0.35, 0.22], [0.72, 0.42], [0.36, 0.64], [-0.05, 0.74], [-0.5, 0.54]],
      pennant: [[0, 0.75], [0, 0.15], [0.5, 0.28], [1.25, 0.2], [0.95, 0.42], [1.25, 0.66], [0.5, 0.6]]
    };
    this.at(x, y, z, yaw, () => this.slab(key, shapes[kind].map(([a, b]) => [a * s, b * s]), 0.022, [0, 0, 0]));
    return this;
  }
  /** One slope of sheet copper between an eave (a to b) and a ridge or hip line (d over a, c over b), its seams running up it. */
  slope(a, b, c, d, { gap = 0.62, key = 'roof', laps = 2, swell = 0.012, seam = 0.022 } = {}) {
    const L = Math.max(dist3(a, b), dist3(d, c)), H = (dist3(a, d) + dist3(b, c)) / 2, nu = Math.max(2, Math.round(L / gap)), nv = Math.max(2, Math.round(H / 1.1));
    const e1 = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), e2 = new THREE.Vector3(...d).sub(new THREE.Vector3(...a)), n = e2.clone().cross(e1).normalize();
    if (n.y < 0) n.negate();
    const at = (u, v, k = 0) => { const p = mix3(mix3(a, b, u), mix3(d, c, u), v); return [p[0] + n.x * k, p[1] + n.y * k, p[2] + n.z * k]; };
    // Each sheet dishes a little between its seams.
    const flip = e1.clone().cross(e2).dot(n) < 0;
    this.skin(key, nu * 2, nv * 2, (u, v) => at(u, v, Math.sin(u * nu * Math.PI) ** 2 * swell * 2 * (0.5 + Math.sin(u * 37 + v * 23) * 0.5)), { flip, solid: true });
    for (let i = 0; i <= nu; i++) { const p = at(i / nu, 0, 0.012), q = at(i / nu, 1, 0.012); if (dist3(p, q) > 0.1) this.beam(key, p, q, [seam, seam * 2.2], { solid: false }); }
    for (let j = 1; j <= laps; j++) this.bar(key, at(0, j / (laps + 1), 0.01), at(1, j / (laps + 1), 0.01), 0.012, 4);
    return this;
  }
  /** A pitched copper roof over a rectangle, ridge along `axis`, verges and ridge rolled. */
  copperGable([x0, x1, z0, z1], y, rise, { axis = 'x', over = 0.35, key = 'roof', rafters = 0, rkey = 'timberDark', cresting = false, gap = 0.62 } = {}) {
    const X = axis === 'x', T = (a, h, s) => (X ? [a, h, s] : [s, h, a]), a0 = (X ? x0 : z0) - over, a1 = (X ? x1 : z1) + over, m = X ? (z0 + z1) / 2 : (x0 + x1) / 2, half = (X ? z1 - z0 : x1 - x0) / 2, k = rise / half, ye = y - over * k;
    for (const s of [-1, 1]) {
      const e = m + s * (half + over);
      this.slope(T(a0, ye, e), T(a1, ye, e), T(a1, y + rise, m), T(a0, y + rise, m), { key, gap });
      this.bar(key, T(a0, ye - 0.03, e), T(a1, ye - 0.03, e), 0.05, 6);
      for (const a of [a0, a1]) this.beam(key, T(a, ye - 0.05, e), T(a, y + rise - 0.03, m), [0.05, 0.16], { solid: false });
      if (rafters) { const n = Math.round((a1 - a0) / rafters); for (let i = 0; i <= n; i++) { const a = mix(a0 + 0.12, a1 - 0.12, i / n); this.beam(rkey, T(a, ye - 0.12, e - s * 0.06), T(a, y + rise - 0.13, m), [0.08, 0.12], { solid: false }); } }
    }
    this.bar(key, T(a0, y + rise + 0.03, m), T(a1, y + rise + 0.03, m), 0.075, 8);
    if (cresting) { const n = Math.round((a1 - a0) / 0.42); for (let i = 0; i <= n; i++) { const a = mix(a0, a1, i / n); this.within(T(a, y + rise + 0.08, m), () => this.slab(key, [[-0.09, 0], [0.09, 0], [0.05, 0.12], [0.13, 0.22], [0.05, 0.3], [0, 0.46], [-0.05, 0.3], [-0.13, 0.22], [-0.05, 0.12]], 0.03, [0, 0, 0], { ry: X ? 0 : Math.PI / 2 })); } }
    return this;
  }
  /** A steep hipped roof on a rectangle, its ridge along the longer side; flared at the eaves. Returns the ridge's ends. */
  hipped([x0, x1, z0, z1], y, h, { flat = 0.2, key = 'roof', gap = 0.62 } = {}) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, X = hx >= hz, rx = X ? Math.max(hx - hz, hx * flat) : hx * 0.02, rz = X ? hz * 0.02 : Math.max(hz - hx, hz * flat);
    // In two pitches: a flared skirt and the steep upper slope.
    const f = 0.16, my = y + h * 0.1, ax = mix(hx, rx, f), az = mix(hz, rz, f), P = (x, yy, z) => [cx + x, yy, cz + z];
    for (const [X0, Z0, Y0, X1, Z1, Y1] of [[hx, hz, y, ax, az, my], [ax, az, my, rx, rz, y + h]]) {
      for (const s of [-1, 1]) { this.slope(P(-X0 * s, Y0, Z0 * s), P(X0 * s, Y0, Z0 * s), P(X1 * s, Y1, Z1 * s), P(-X1 * s, Y1, Z1 * s), { key, gap, laps: Y0 === y ? 0 : 3 }); this.slope(P(X0 * s, Y0, Z0 * s), P(X0 * s, Y0, -Z0 * s), P(X1 * s, Y1, -Z1 * s), P(X1 * s, Y1, Z1 * s), { key, gap, laps: Y0 === y ? 0 : 3 }); }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.bar(key, P(sx * X0, Y0 + 0.02, sz * Z0), P(sx * X1, Y1 + 0.02, sz * Z1), 0.06, 6);
    }
    for (const s of [-1, 1]) { this.bar(key, P(-hx, y - 0.03, s * hz), P(hx, y - 0.03, s * hz), 0.07, 6); this.bar(key, P(s * hx, y - 0.03, -hz), P(s * hx, y - 0.03, hz), 0.07, 6); }
    this.bar(key, P(-rx, y + h + 0.04, -rz), P(rx, y + h + 0.04, rz), 0.09, 8);
    return [P(-rx, y + h, -rz), P(rx, y + h, rz)];
  }
  /** A dormer: a small gabled window standing out of a roof, its face at the frame's origin looking along +z, `back` deep. */
  dormer(x, y, z, yaw, w, h, back) {
    this.at(x, y, z, yaw, () => {
      this.box('copingG', [w + 0.36, h, 0.24], [0, h / 2, -0.12], { solid: false });
      this.slab('copingG', [[-w / 2 - 0.26, 0], [w / 2 + 0.26, 0], [0, w * 0.85]], 0.24, [0, h, -0.12]);
      this.box('roof', [w + 0.2, h, back], [0, h / 2, -back / 2 - 0.2], { solid: false });
      this.lancet(0, 0.18, 0.0, 0, w - 0.25, h * 0.55, { drip: false });
      this.copperGable([-w / 2 - 0.18, w / 2 + 0.18, -back - 0.4, 0.12], h, w * 0.9, { axis: 'z', over: 0.14 });
      this.finial(0, h + w * 0.92, 0.12, 0.34);
    });
    return this;
  }

  /* ---------------------------------------------------------------- iron, rope */

  /** Chain, link by link, from `a` to `b` hanging `sag` low. `s`: one link's length. */
  chain(key, a, b, sag = 0, s = 0.16, r = 0.018) {
    const L = dist3(a, b) * (1 + 2.6 * (sag / Math.max(0.1, dist3(a, b))) ** 2), n = Math.max(2, Math.round(L / (s * 0.74))), at = t => { const p = mix3(a, b, t); p[1] -= 4 * sag * t * (1 - t); return new THREE.Vector3(...p); };
    const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), spin = new THREE.Quaternion();
    for (let i = 0; i < n; i++) {
      const p = at(i / n), e = at((i + 1) / n), g = new THREE.TorusGeometry(s * 0.27, r, 4, 8).scale(1, 1.75, 1);
      q.setFromUnitVectors(up, e.clone().sub(p).normalize()); spin.setFromAxisAngle(up, i % 2 ? Math.PI / 2 : 0);
      this.geo(key, g, new THREE.Matrix4().compose(p.add(e).multiplyScalar(0.5), q.clone().multiply(spin), new THREE.Vector3(1, 1, 1)), { solid: false });
    }
    return this;
  }
  /** A pipe through points with flanged joints every `every` metres and bolts on the flanges near enough to be counted. */
  pipe(key, pts, r, { every = 2.4, flange = key, seg = 12, bolts = true, elbow = true } = {}) {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], L = dist3(a, b), n = Math.max(1, Math.round(L / every));
      this.bar(key, a, b, r, seg, { solid: true });
      const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
      for (let k = 0; k <= n; k++) {
        const p = mix3(a, b, Math.min(1 - r * 1.4 / L, Math.max(r * 1.4 / L, k / n)));
        this.within(new THREE.Matrix4().compose(new THREE.Vector3(...p), q, new THREE.Vector3(1, 1, 1)), () => {
          this.cyl(flange, r * 1.42, r * 1.42, r * 0.32, seg, [0, 0, 0], { solid: false });
          if (bolts) for (let j = 0; j < 6; j++) { const t = j / 6 * TAU; this.cyl('rusted', r * 0.11, r * 0.11, r * 0.62, 5, [Math.cos(t) * r * 1.22, 0, Math.sin(t) * r * 1.22], { solid: false }); }
        });
      }
      if (elbow && i > 1) this.geo(key, new THREE.SphereGeometry(r * 1.04, seg, 8), new THREE.Matrix4().makeTranslation(...a), { solid: false });
    }
    return this;
  }
  /** A hand wheel on its spindle: `yaw`/`tilt` turn its face from straight up. */
  valve(x, y, z, r = 0.16, { rot = [0, 0, 0], key = 'paintRed' } = {}) {
    return this.within([x, y, z], () => {
      this.ring(key, 0, 0, 0, r, r * 0.1, { n: 18, seg: 6 });
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; this.bar(key, [0, 0, 0], [Math.cos(a) * r, 0, Math.sin(a) * r], r * 0.075, 5); }
      this.cyl('darkSteel', r * 0.2, r * 0.2, r * 0.3, 8, [0, 0, 0], { solid: false });
      this.bar('steelBright', [0, 0, 0], [0, -r * 1.6, 0], r * 0.09, 6);
    }, rot);
  }
  /** Falling water over `fn(u, v)`, u across it 0..1, v down it: the shader wants its uvs so. */
  pour(fn, len = 1, nu = 3, nv = 8) {
    const grid = []; for (let j = 0; j <= nv; j++) grid.push(Array.from({ length: nu + 1 }, (_, i) => fn(i / nu, j / nv)));
    const g = sheet(grid), uv = g.attributes.uv; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) uv.setXY(j * (nu + 1) + i, i / nu, j / nv * len);
    return this.geo('fall', g, null, { solid: false });
  }
  /** Rivets in a line. */
  rivets(key, a, b, gap = 0.16, r = 0.018, n = [0, 1, 0]) {
    const L = dist3(a, b), k = Math.max(1, Math.round(L / gap)), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n).normalize());
    for (let i = 0; i <= k; i++) this.geo(key, new THREE.SphereGeometry(r, 6, 3, 0, TAU, 0, Math.PI / 2), new THREE.Matrix4().compose(new THREE.Vector3(...mix3(a, b, i / k)), q, new THREE.Vector3(1, 1, 1)), { solid: false });
    return this;
  }
  /** A toothed wheel in the xy plane of the frame. `teeth` round it, `spokes` in it (0: a solid web). */
  gear(key, R, teeth, thick, { spokes = 6, hub = R * 0.18, rim = R * 0.14, depth = Math.min(0.12, R * 0.1), arm = R * 0.09 } = {}) {
    const out = [], hole = [];
    for (let i = 0; i < teeth; i++) for (const [q, r] of [[0.02, R - depth], [0.18, R], [0.42, R], [0.58, R - depth]]) { const a = (i + q) / teeth * TAU; out.push([Math.cos(a) * r, Math.sin(a) * r]); }
    if (spokes) for (let i = 0; i < 40; i++) { const a = -i / 40 * TAU; hole.push([Math.cos(a) * (R - depth - rim), Math.sin(a) * (R - depth - rim)]); }
    this.slab(key, out, thick, [0, 0, 0], { holes: spokes ? [hole] : [] });
    for (let i = 0; i < spokes; i++) { const a = i / spokes * TAU; this.beam(key, [0, 0, 0], [Math.cos(a) * (R - depth - rim * 0.6), Math.sin(a) * (R - depth - rim * 0.6), 0], [arm, thick * 0.55], { solid: false }); }
    this.cyl(key, hub, hub, thick * 1.7, 16, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], bevel: 0.015, solid: false });
    return this;
  }
  /** A coil of rope lying flat. */
  coil(x, y, z, r = 0.28, turns = 3, t = 0.028) { for (let k = 0; k < turns; k++) this.ring('rope', x, y + t + k * t * 1.7, z, r - (k % 2) * t, t, { n: 20, seg: 5 }); return this; }

  /* ----------------------------------------------------------------- timber */

  /** Boards side by side over a rectangle in the frame's xy plane (upright boarding), each a little out of true. */
  boards(key, x0, x1, y0, y1, z, { w = 0.19, t = 0.035, gone = 0, ragged = 0 } = {}) {
    const n = Math.max(1, Math.round((x1 - x0) / w)), s = (x1 - x0) / n;
    for (let i = 0; i < n; i++) { if (gone && this.rnd() < gone) continue; const e = ragged * this.rnd(); this.box(key, [s - 0.012, y1 - y0 - e, t], [x0 + (i + 0.5) * s, (y0 + y1 + e) / 2, z + (this.rnd() - 0.5) * 0.012], { rot: [0, 0, (this.rnd() - 0.5) * 0.012], solid: false }); }
    return this;
  }
  /** A deck of boards seen from above, laid across `axis`. */
  deck(key, x0, x1, z0, z1, y, { axis = 'x', w = 0.21, t = 0.05, gone = 0 } = {}) {
    const X = axis === 'x', n = Math.max(1, Math.round((X ? x1 - x0 : z1 - z0) / w)), s = (X ? x1 - x0 : z1 - z0) / n;
    for (let i = 0; i < n; i++) { if (gone && this.rnd() < gone) continue; const c = (X ? x0 : z0) + (i + 0.5) * s, e = (this.rnd() - 0.5) * 0.1; this.box(key, X ? [s - 0.014, t, z1 - z0 + e] : [x1 - x0 + e, t, s - 0.014], X ? [c, y - t / 2, (z0 + z1) / 2] : [(x0 + x1) / 2, y - t / 2, c], { solid: false }); }
    // One plain body under them, for the checks.
    this.boxes.push(new THREE.Box3().setFromPoints([[x0, y - t, z0], [x1, y, z1], [x0, y, z1], [x1, y, z0]].map(p => new THREE.Vector3(...this.world(p)))));
    return this;
  }
  /** A driven pile, its head worn, two rope lashings or an iron hoop. */
  pile(x, z, y0, y1, r = 0.16, key = 'pileG') {
    const lx = (this.rnd() - 0.5) * 0.06, lz = (this.rnd() - 0.5) * 0.06;
    this.rod(key, [x + lx, y0, z + lz], [x, y1, z], r, 10, { r2: r * 0.92 });
    this.cyl('rusted', r * 1.0, r * 1.02, 0.07, 10, [x, y1 - 0.14, z], { open: true, solid: false });
    return this;
  }

  /* ------------------------------------------------------------------ boats */

  /** A surface as `skin`, its grain running along u: a plank bent round a hull. */
  strake(key, nu, nv, fn, { flip = false } = {}) {
    const g = sheet(Array.from({ length: nv + 1 }, (_, j) => Array.from({ length: nu + 1 }, (_, i) => fn(i / nu, j / nv))), { flip }), uv = g.attributes.uv, [a, b] = this.off();
    for (let i = 0; i < uv.count; i++) { const u = uv.getX(i); uv.setXY(i, uv.getY(i) + a, u + b); }
    return this.geo(key, g, null, { solid: false });
  }
  /**
   * A clinker boat, its keel along z (bow at +z), its waterline at y = 0: overlapped strakes, frames, thwarts, gunwale. `L` long, `B` across, `D` deep,
   * `sheer` how much its ends rise, `stern` how wide its transom is (0: sharp both ends).
   */
  hull(L, B, D, { draft = D * 0.35, sheer = D * 0.35, stern = 0.6, strakes = 6, key = 'timberDark', inner = 'timber', thwarts = 3, keel = true, seg = 18, deck = null } = {}) {
    const half = t => { const q = Math.abs(t * 2 - 1); return t > 0.5 ? Math.pow(Math.max(0, 1 - q ** 2.6), 0.75) : mix(stern, 1, Math.pow(Math.max(0, 1 - q ** 2.2), 0.8)); };
    const at = (t, v, out = 0) => {   // t 0 stern .. 1 bow; v 0 keel .. 1 gunwale
      const h = half(t) * B / 2, rise = sheer * (t * 2 - 1) ** 2 * (t > 0.5 ? 1 : 0.6), w = Math.pow(v, 0.52 + 0.4 * (1 - half(t)));
      return [h * w + out, -draft + rise * (0.35 + 0.65 * v) + D * v, (t - 0.5) * L + (t > 0.5 ? 1 : -0.3) * (v - 0.2) * 0.12 * L * Math.abs(t * 2 - 1) ** 3];
    };
    for (const s of [1, -1]) for (let k = 0; k < strakes; k++) {
      const v0 = k / strakes, v1 = (k + 1) / strakes + 0.035;
      this.strake(key, seg, 1, (u, v) => { const p = at(u, v ? v1 > 1 ? 1 : v1 : v0, v ? 0.004 : 0.028); return [p[0] * s, p[1], p[2]]; }, { flip: s > 0 });
      this.strake(inner, seg, 1, (u, v) => { const p = at(u, v ? Math.min(1, v1) : v0, -0.03); return [p[0] * s, p[1] + 0.01, p[2]]; }, { flip: s < 0 });
    }
    for (const s of [1, -1]) { this.tube(inner, Array.from({ length: 12 }, (_, i) => { const p = at(i / 11, 1, 0.01); return [p[0] * s, p[1] + 0.02, p[2]]; }), Math.max(0.03, B * 0.022), 6, 22); }
    const n = Math.max(3, Math.round(L / 0.7));
    if (!deck) for (let i = 1; i < n; i++) for (const s of [1, -1]) this.run(inner, [0.06, 0.25, 0.55, 0.96].map(v => { const p = at(i / n, v, -0.05); return [p[0] * s, p[1] + 0.02, p[2]]; }), Math.max(0.02, B * 0.014), 4);
    if (stern) { const o = []; for (let i = 0; i <= 8; i++) o.push(at(0, i / 8)); this.slab(key, [...o.map(p => [p[0], p[1]]), ...o.slice().reverse().map(p => [-p[0], p[1]])], 0.07, [0, 0, o[4][2] + 0.0]); }
    const bow = [0, 0.3, 0.65, 1].map(v => at(1, v)), top = bow[3];
    this.run(key, [...bow.map(p => [0, p[1], p[2] + 0.03]), [0, top[1] + D * 0.16, top[2] + 0.06]], Math.max(0.045, B * 0.028), 6);
    if (keel) this.beam(key, [0, -draft - 0.03, -L * 0.48], [0, -draft + sheer * 0.2, L * 0.44], [0.08, 0.14], { solid: false });
    for (let i = 0; i < thwarts; i++) { const t = 0.2 + 0.55 * i / Math.max(1, thwarts - 1), p = at(t, 0.72); this.box(inner, [p[0] * 2 - 0.06, 0.04, 0.24], [0, p[1], p[2]], { solid: false }); }
    if (deck) this.skin(deck, 6, seg, (u, v) => { const p = at(Math.min(0.985, v), 0.86, -0.02); return [p[0] * (u * 2 - 1), p[1] + 0.05 * (1 - (u * 2 - 1) ** 2), p[2]]; }, { flip: true });
    // Its bulk, for the checks.
    this.boxes.push(new THREE.Box3().setFromPoints([[-B / 2, -draft, -L / 2], [B / 2, D - draft, L / 2], [B / 2, 0, -L / 2], [-B / 2, 0, L / 2]].map(p => new THREE.Vector3(...this.world(p)))));
    return at;
  }

  done(o = {}) {
    const fine = [...this.buckets.values()].map(b => Boolean(b.fine)), g = super.done(o);
    let at = 0;
    for (const m of g.children) {
      if (!m.isMesh) continue;
      m.userData.grained = true;       // its timber's grain is laid already (`props.js` `grainTimber`)
      if (fine[at++]) { m.renderOrder = FINE_ORDER; m.castShadow = false; }
      const n = m.geometry.attributes.position.count;
      // Everything the works show looks out over the marsh (`skin.js` `vdOut`).
      m.geometry.setAttribute('vdOut', new THREE.BufferAttribute(new Float32Array(n).fill(o.inside ? 0 : 1), 1));
      if (NO_SHADOW.has(m.name.split(':').pop())) m.castShadow = false;
    }
    return g;
  }
}
