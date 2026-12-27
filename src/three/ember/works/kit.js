/**
 * ember/works/kit.js — the parts Ember Reach's great works are put together from: pipe that bends, flanges with their bolts, valves, gauges,
 * vessels, exchangers, pumps, I-section frames, insulator strings, columns of basalt, plates with words on them.
 *
 * `EmberWorks` is Lanternfall's `Works` (lattices, stairs, ladders, rails; itself Teeter's `Assembly`: one mesh a material a map square, every
 * solid part's box kept for the overlap check) with no snow in it. Lengths are metres. The plate under all of it is `w.plan.landHeight`, the
 * ground as it is drawn.
 *
 * WHAT IS LEFT OUT ON A PHONE. `fine(fn)` builds what is only seen from beside it (bolts, pickets, brackets) when the world is not being built
 * light (`lib/lite.js`). Nothing in it may carry a collider or hold another part up.
 */

import * as THREE from 'three';
import { Works, sheet, solid, wheel, polygon, rng, TAU, mix, mix3, dist3 } from '../../lanternfall/works/kit.js';
import { turnedGeometry } from '../../kettle/kit.js';
import { kit } from '../../lib/lite.js';
import { noise3 } from '../kit.js';
import { cellOf, aspectOf } from './signs.js';

export { sheet, solid, wheel, polygon, rng, TAU, mix, mix3, dist3, noise3, kit };

const UP = new THREE.Vector3(0, 1, 0), V = p => new THREE.Vector3(...p), ONE = new THREE.Vector3(1, 1, 1);
/** Too thin or too bright for a shadow anyone would look for. */
const NO_SHADOW = new Set(['cable', 'signs', 'lantern', 'glass', 'glassDark', 'brass', 'insul', 'insulator', 'copper', 'leaf', 'vine', 'fruit', 'water', 'pool', 'lavaRun']);
const rot = e => new THREE.Quaternion().setFromEuler(new THREE.Euler(...e));

/** Points of a run with its corners rounded to radius `R`: [{ p, t }], t the way the pipe goes there. */
function rounded(pts, R, step = Math.PI / 10) {
  const P = pts.map(V), out = [], dir = i => P[i + 1].clone().sub(P[i]).normalize();
  let d = dir(0);
  out.push({ p: P[0], t: d });
  for (let i = 1; i < P.length - 1; i++) {
    const e = dir(i), th = Math.acos(Math.max(-1, Math.min(1, d.dot(e))));
    if (th < 0.02) { out.push({ p: P[i], t: e }); d = e; continue; }
    const room = Math.min(P[i].distanceTo(P[i - 1]), P[i].distanceTo(P[i + 1])) * 0.48, cut = Math.min(room, R * Math.tan(th / 2)), r = cut / Math.tan(th / 2);
    const n = e.clone().addScaledVector(d, -d.dot(e)).normalize(), a = P[i].clone().addScaledVector(d, -cut), c = a.clone().addScaledVector(n, r), k = Math.max(2, Math.ceil(th / step));
    for (let j = 0; j <= k; j++) { const q = th * j / k; out.push({ p: c.clone().addScaledVector(n, -Math.cos(q) * r).addScaledVector(d, Math.sin(q) * r), t: d.clone().multiplyScalar(Math.cos(q)).addScaledVector(n, Math.sin(q)) }); }
    d = e;
  }
  out.push({ p: P[P.length - 1], t: d });
  return out;
}

/** A round tube swept along `rounded` points, uvs in metres. */
function sweep(path, r, seg) {
  const pos = [], nor = [], uv = [], idx = [], u = new THREE.Vector3(), v = new THREE.Vector3(), q = new THREE.Quaternion();
  let along = 0, was = null;
  path.forEach(({ p, t }, i) => {
    if (!was) u.crossVectors(Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : UP, t).normalize(); else { u.applyQuaternion(q.setFromUnitVectors(was, t)); along += p.distanceTo(path[i - 1].p); }
    was = t; v.crossVectors(t, u);
    for (let k = 0; k <= seg; k++) {
      const a = k / seg * TAU, c = Math.cos(a), s = Math.sin(a), nx = u.x * c + v.x * s, ny = u.y * c + v.y * s, nz = u.z * c + v.z * s;
      pos.push(p.x + nx * r, p.y + ny * r, p.z + nz * r); nor.push(nx, ny, nz); uv.push(a * r, along);
      if (i && k) { const b = i * (seg + 1) + k, o = b - seg - 1; idx.push(o - 1, o, b - 1, o, b, b - 1); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export class EmberWorks extends Works {
  constructor(w, name, { cell = 40, sink = true } = {}) { super(w, name, { cell, sink }); }
  snow() { return this; }
  fine(fn) { if (!kit.lite) fn(); return this; }

  /** Keep a part's box for the overlap check: a pipe is measured by its lengths, not by the box round its bends. */
  boxOf(a, b, r) {
    const n = Math.max(1, Math.ceil(dist3(a, b) / 3));
    for (let i = 0; i < n; i++) this.boxes.push(new THREE.Box3().setFromPoints([V(mix3(a, b, i / n)).applyMatrix4(this.frame), V(mix3(a, b, (i + 1) / n)).applyMatrix4(this.frame)]).expandByScalar(r * 0.94));
    return this;
  }
  /** Turn a frame so that +y runs along `dir` at `p`. */
  along(p, dir, fn) { return this.within(new THREE.Matrix4().compose(V(p), new THREE.Quaternion().setFromUnitVectors(UP, V(dir).normalize()), ONE), fn); }

  /* ------------------------------------------------------------------ pipe */

  /**
   * A pipe through `pts`, its corners bent. `every`: a flanged joint (or, `lap`, a band where one sheet of lagging laps the next) each so many
   * metres of straight. `ends`: a flange on each end.
   */
  pipe(key, pts, r, { bend = r * 2.6, seg = r > 0.6 ? 24 : r > 0.25 ? 16 : r > 0.08 ? 10 : 6, every = 0, lap = null, ends = false, joint = 'darkSteel', solid: hard = true } = {}) {
    if (kit.lite) seg = Math.max(5, Math.round(seg * 0.6));
    this.geo(key, sweep(rounded(pts, bend, kit.lite ? Math.PI / 5 : Math.PI / 10), r, seg), null, { solid: false });
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], L = dist3(a, b), d = b.map((v, k) => (v - a[k]) / L);
      if (hard) this.boxOf(a, b, r);
      const n = every ? Math.floor((L - bend * 2) / every) : 0;
      for (let k = 1; k <= n; k++) { const p = mix3(a, b, (bend + (L - 2 * bend) * k / (n + 1)) / L); if (lap) this.band(lap, p, d, r); else this.flange(p, d, r, joint); }
      if (ends && i === 1) this.flange(a, d, r, joint);
      if (ends && i === pts.length - 1) this.flange(b, d, r, joint);
    }
    return this;
  }
  band(key, p, d, r, w = 0.07) { return this.along(p, d, () => this.cyl(key, r + 0.014, r + 0.014, w, r > 0.4 ? 24 : 14, [0, 0, 0], { open: true, solid: false })); }
  /** Two flanges face to face and the ring of bolts that pulls them together. */
  flange(p, d, r, key = 'darkSteel', { bolts = r > 0.12 } = {}) {
    const R = r * 1.28 + 0.045, t = Math.max(0.028, r * 0.12), seg = r > 0.4 ? 24 : 14;
    return this.along(p, d, () => {
      for (const s of [-1, 1]) this.cyl(key, R, R, t, seg, [0, s * (t * 0.5 + 0.008), 0], { solid: false });
      if (bolts) this.fine(() => { const n = r > 0.45 ? 16 : r > 0.25 ? 12 : 8, q = (R + r) / 2; for (let i = 0; i < n; i++) { const a = i / n * TAU; this.cyl('steel', 0.02 + r * 0.02, 0.02 + r * 0.02, t * 2 + 0.07, 6, [Math.cos(a) * q, 0, Math.sin(a) * q], { solid: false }); } });
    });
  }
  handwheel(p, d, R, key = 'paintRed') {
    return this.along(p, d, () => {
      const g = new THREE.TorusGeometry(R, R * 0.09, 6, 20).rotateX(Math.PI / 2);
      this.geo(key, g, null, { solid: false });
      this.cyl(key, R * 0.2, R * 0.2, R * 0.22, 10, [0, 0, 0], { solid: false });
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; this.bar(key, [0, 0, 0], [Math.cos(a) * R, 0, Math.sin(a) * R], R * 0.06, 5); }
    });
  }
  /** A gate valve in a pipe that runs along `d` at `p`; its stem stands along `up`. */
  valve(p, d, r, { up = [0, 1, 0], key = 'greenP', motor = false } = {}) {
    this.flange(p.map((v, i) => v - d[i] * r * 1.35), d, r); this.flange(p.map((v, i) => v + d[i] * r * 1.35), d, r);
    this.along(p, d, () => this.lathe(key, [[r, -r * 1.3], [r * 1.12, -r], [r * 1.5, -r * 0.4], [r * 1.5, r * 0.4], [r * 1.12, r], [r, r * 1.3]], 16, [0, 0, 0], { solid: true }));
    return this.along(p, up, () => {
      this.cyl(key, r * 0.72, r * 1.05, r * 1.5, 14, [0, r * 1.7, 0], { solid: false });
      this.cyl('darkSteel', r * 1.12, r * 1.12, r * 0.22, 14, [0, r * 2.5, 0], { solid: false });
      for (const s of [-1, 1]) this.beam(key, [s * r * 0.62, r * 2.6, 0], [s * r * 0.3, r * 4.1, 0], [r * 0.18, r * 0.3], { solid: false });
      this.bar('steel', [0, r * 2.5, 0], [0, r * 5.2, 0], r * 0.12, 6);
      if (motor) { this.cyl('blueP', r * 0.62, r * 0.62, r * 1.5, 14, [0, r * 4.6, r * 0.75], { rot: [Math.PI / 2, 0, 0], bevel: 0.02, solid: false }); this.box('blueP', [r * 1.1, r * 1, r * 1], [0, r * 4.6, 0], { c: 0.03, solid: false }); }
      else this.handwheel([0, r * 4.4, 0], [0, 1, 0], r * 1.15);
    });
  }
  /** A dial on a stalk, its face looking along `d`. */
  gauge(p, d, R = 0.09) {
    return this.along(p, d, () => {
      this.cyl('brass', R, R, R * 0.5, 18, [0, 0, 0], { bevel: R * 0.08, solid: false });
      this.cyl('whiteP', R * 0.86, R * 0.86, 0.004, 18, [0, R * 0.25 + 0.002, 0], { solid: false });
      this.box('blackP', [R * 0.09, 0.004, R * 0.95], [R * 0.16, R * 0.25 + 0.006, -R * 0.2], { rot: [0, -0.6, 0], solid: false });
    });
  }
  /** A steel shoe and its concrete block under a level pipe of radius `r` whose middle is at `p`; `yaw` turns it along the pipe. */
  shoe(p, r, yaw = 0, { w = r * 2.6, key = 'darkSteel', foot = null } = {}) {
    const lie = foot ?? this.land(p[0], p[2]) - 0.35, top = p[1] - r - 0.22;
    return this.at(p[0], 0, p[2], yaw, () => {
      this.span('concrete', -w / 2, w / 2, lie, Math.max(lie + 0.4, Math.min(top, lie + 0.95)), -0.28, 0.28, { c: 0.03 });
      if (top > lie + 1.1) for (const s of [-1, 1]) this.beam(key, [s * w * 0.32, lie + 0.9, 0], [s * w * 0.32, top + 0.02, 0], [0.13, 0.13], {});
      this.box(key, [w, 0.12, 0.3], [0, top + 0.04, 0], { solid: false });
      for (const s of [-1, 1]) this.box(key, [0.05, r * 0.9, 0.28], [s * r * 0.74, p[1] - r * 0.92, 0], { rot: [0, 0, s * 0.62], solid: false });
    });
  }

  /* --------------------------------------------------------------- vessels */

  /** A standing vessel: dished ends, a skirt, bands, manway, nameplate. Its shell starts at `y0` and is `h` tall. */
  vessel(key, x, y0, z, R, h, { seg = 32, skirt = 1.2, bands = 4, band = 'darkSteel', man = 0 } = {}) {
    if (kit.lite) seg = 16;
    const dome = (y, s) => [0, 0.2, 0.45, 0.7, 0.88, 1].map(t => [R * Math.sin(t * Math.PI / 2), y + s * R * 0.5 * Math.cos(t * Math.PI / 2)]);
    this.lathe(key, [...dome(y0, -1), ...dome(y0 + h, 1).reverse()], seg, [x, 0, z]);
    if (skirt) { this.lathe('concrete', [[R + 0.35, y0 - skirt - 0.4], [R + 0.35, y0 - skirt], [R + 0.05, y0 - skirt]], seg, [x, 0, z]); this.lathe(band, [[R + 0.14, y0 - skirt], [R + 0.14, y0 - skirt + 0.06], [R * 0.99, y0 - skirt + 0.06], [R * 0.99, y0 + 0.02]], seg, [x, 0, z]); }
    for (let i = 0; i < bands; i++) this.cyl(band, R + 0.02, R + 0.02, 0.08, seg, [x, y0 + h * (i + 0.5) / bands, z], { open: true, solid: false });
    this.at(x, y0 + 1.1, z, man, () => { this.cyl(band, 0.34, 0.34, 0.24, 18, [0, 0, R + 0.06], { rot: [Math.PI / 2, 0, 0], solid: false }); this.cyl(key, 0.42, 0.42, 0.05, 18, [0, 0, R + 0.2], { rot: [Math.PI / 2, 0, 0], bevel: 0.01, solid: false }); this.fine(() => { for (let i = 0; i < 12; i++) this.cyl('steel', 0.022, 0.022, 0.05, 6, [Math.cos(i / 12 * TAU) * 0.37, Math.sin(i / 12 * TAU) * 0.37, R + 0.24], { rot: [Math.PI / 2, 0, 0], solid: false }); }); });
    return this;
  }
  /** A vessel lying along its own x on two saddles, its middle at (0, y, 0). */
  drum(key, y, R, L, { foot = 0, seg = 28, heads = 0.5, bands = 3 } = {}) {
    if (kit.lite) seg = 14;
    this.within(new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(0, y, 0), () => {
      const cap = s => [0, 0.25, 0.5, 0.75, 1].map(t => [R * Math.sin(t * Math.PI / 2), s * (L / 2 + R * heads * Math.cos(t * Math.PI / 2))]);
      this.lathe(key, [...cap(-1), ...cap(1).reverse()], seg, [0, 0, 0]);
      for (let i = 0; i < bands; i++) this.cyl('darkSteel', R + 0.018, R + 0.018, 0.07, seg, [0, L * ((i + 0.5) / bands - 0.5), 0], { open: true, solid: false });
    });
    for (const s of [-1, 1]) {
      const x = s * L * 0.3;
      this.span('concrete', x - 0.24, x + 0.24, foot - 0.3, Math.max(foot + 0.12, y - R - 0.12), -R * 0.8, R * 0.8, { c: 0.03 });
      this.slab('darkSteel', [[-R * 0.76, y - R - 0.13], [R * 0.76, y - R - 0.13], [R * 0.86, y - R * 0.5], [R * 0.55, y - R * 0.8], [0, y - R * 0.98], [-R * 0.55, y - R * 0.8], [-R * 0.86, y - R * 0.5]], 0.26, [x, 0, 0], { ry: Math.PI / 2 });
    }
    return this;
  }
  /** Shell and tube exchanger along its own x: channel heads with their bolted girth flanges, nozzles above and below. */
  exchanger(key, y, R, L, { foot = 0 } = {}) {
    this.drum(key, y, R, L, { foot, heads: 0.45, bands: 0 });
    for (const s of [-1, 1]) this.flange([s * L * 0.41, y, 0], [1, 0, 0], R);
    for (const [x, s] of [[-L * 0.3, 1], [L * 0.24, 1], [L * 0.33, -1]]) { this.cyl(key, R * 0.3, R * 0.3, R * 0.7, 12, [x, y + s * R * 1.2, 0], { solid: false }); this.flange([x, y + s * R * 1.5, 0], [0, 1, 0], R * 0.3); }
    return this;
  }
  /** A pump and its motor on one bedplate, along its own x from the origin. */
  pump({ s = 1, key = 'blueP' } = {}) {
    this.span('concrete', -1.1 * s, 1.15 * s, -0.3, 0.22, -0.42 * s, 0.42 * s, { c: 0.03 });
    this.box('darkSteel', [2.1 * s, 0.09, 0.66 * s], [0, 0.265, 0], { solid: false });
    const y = 0.31 + 0.36 * s, X = [0, 0, Math.PI / 2];
    this.cyl(key, 0.27 * s, 0.27 * s, 0.82 * s, 18, [0.52 * s, y, 0], { rot: X, bevel: 0.03 });
    this.fine(() => { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; this.box(key, [0.7 * s, 0.05 * s, 0.014], [0.52 * s, y + Math.sin(a) * 0.29 * s, Math.cos(a) * 0.29 * s], { rot: [Math.PI / 2 - a, 0, 0], solid: false }); } });
    this.box(key, [0.2 * s, 0.14 * s, 0.24 * s], [0.5 * s, y + 0.32 * s, 0], { c: 0.015, solid: false });
    this.cyl('darkSteel', 0.05 * s, 0.05 * s, 0.6 * s, 10, [-0.1 * s, y, 0], { rot: X, solid: false }); this.cyl('paintYellow', 0.12 * s, 0.12 * s, 0.22 * s, 12, [-0.02 * s, y, 0], { rot: X, solid: false });
    this.cyl('greenP', 0.36 * s, 0.36 * s, 0.22 * s, 20, [-0.56 * s, y, 0], { rot: X, bevel: 0.04 }); this.cyl('greenP', 0.15 * s, 0.17 * s, 0.4 * s, 12, [-0.8 * s, y, 0], { rot: X, solid: false });
    this.cyl('greenP', 0.13 * s, 0.13 * s, 0.5 * s, 12, [-0.56 * s, y + 0.44 * s, 0.2 * s], { solid: false }); this.flange([-0.56 * s, y + 0.68 * s, 0.2 * s], [0, 1, 0], 0.13 * s); this.flange([-1.0 * s, y, 0], [1, 0, 0], 0.16 * s);
    return this;
  }

  /* ---------------------------------------------------------------- frames */

  /** A rolled column from `y0` to `y1` with its base plate and bolts. `ry` turns its web. */
  column(key, x, z, y0, y1, { d = 0.3, b = 0.26, ry = 0, base = true } = {}) {
    return this.at(x, 0, z, ry, () => {
      this.span(key, -b / 2, b / 2, y0, y1, -d / 2, -d / 2 + 0.024, {}); this.span(key, -b / 2, b / 2, y0, y1, d / 2 - 0.024, d / 2, {}); this.span(key, -0.01, 0.01, y0, y1, -d / 2 + 0.02, d / 2 - 0.02, { solid: false });
      if (base) { this.box(key, [b + 0.2, 0.035, d + 0.2], [0, y0 + 0.018, 0], { solid: false }); this.fine(() => { for (const s of [-1, 1]) for (const t of [-1, 1]) this.cyl('steel', 0.024, 0.024, 0.09, 6, [s * (b / 2 + 0.05), y0 + 0.07, t * (d / 2 + 0.05)], { solid: false }); }); }
    });
  }
  /** Crossed flat braces between two columns. */
  cross(key, a0, a1, b0, b1, r = 0.028) { this.bar(key, a0, b1, r, 5); return this.bar(key, b0, a1, r, 5); }
  /** Open grating on bearers: a deck `t` thick, its top at `y`, with a kick plate round it. */
  deck(x0, x1, z0, z1, y, { key = 'perf', edge = 'darkSteel', t = 0.05, bearer = 1.6 } = {}) {
    this.span(key, x0, x1, y - t, y, z0, z1, {});
    for (const z of [z0, z1]) this.beam(edge, [x0, y - 0.11, z], [x1, y - 0.11, z], [0.07, 0.2], { solid: false });
    const n = Math.max(1, Math.round((x1 - x0) / bearer));
    for (let i = 0; i <= n; i++) this.beam(edge, [mix(x0, x1, i / n), y - 0.12, z0], [mix(x0, x1, i / n), y - 0.12, z1], [0.07, 0.14], { solid: false });
    return this;
  }
  /** A stair in a frame: flights to and fro along x, a landing at each turn. Its foot is at (x0, y0), its plan `len` by 2.2 from z to z + 2.2. Returns the head's height. */
  stairTower(key, x0, z, y0, y1, len = 5, { rail = 'yellowP', tread = 'perf' } = {}) {
    const n = Math.max(1, Math.round((y1 - y0) / 2.9)), h = (y1 - y0) / n, a = x0 + 1.1, b = x0 + len - 1.1;
    for (const x of [x0, x0 + len]) for (const zz of [z, z + 2.2]) this.beam(key, [x, y0 - 0.3, zz], [x, y1 + 1.1, zz], [0.14, 0.14]);
    for (let i = 0; i < n; i++) {
      const f = i % 2, y = y0 + i * h, zc = z + (f ? 1.65 : 0.55);
      this.stair(key, [f ? b : a, y, zc], [f ? a : b, y + h, zc], 0.9, { rail, tread });
      const e = f ? [x0, a] : [b, x0 + len];
      this.span(tread, e[0], e[1], y + h - 0.05, y + h, z, z + 2.2, {});
      this.rail(rail, f ? [[a, y + h, z], [x0, y + h, z], [x0, y + h, z + 2.2]] : [[b, y + h, z + 2.2], [x0 + len, y + h, z + 2.2], [x0 + len, y + h, z]], { step: 1.1 });
      for (const zz of [z, z + 2.2]) this.cross(key, [x0, y + 0.1, zz], [x0, y + h - 0.1, zz], [x0 + len, y + 0.1, zz], [x0 + len, y + h - 0.1, zz], 0.022);
      for (const x of [x0, x0 + len]) this.bar(key, [x, y + h - 0.08, z], [x, y + h - 0.08, z + 2.2], 0.05, 5);
    }
    return this;
  }
  /** A corrugated or plain sheet wall along x at z, from y0 to y1. */
  sheetWall(key, x0, x1, y0, y1, z, t = 0.05) { return this.span(key, x0, x1, y0, y1, z - t / 2, z + t / 2, {}); }

  /* -------------------------------------------------------------- electric */

  /** A string or a post of porcelain sheds from `a` to `b`. */
  sheds(a, b, R = 0.12, { key = 'insulator', pitch = 0.11 } = {}) {
    const L = dist3(a, b), n = Math.max(2, Math.round(L / pitch)), prof = [[R * 0.42, 0]];
    for (let i = 0; i < n; i++) { const y = L * (i + 0.2) / n; prof.push([R * 0.42, y], [R, y + L / n * 0.18], [R * 0.9, y + L / n * 0.36], [R * 0.42, y + L / n * 0.46]); }
    prof.push([R * 0.42, L]);
    return this.along(a, b.map((v, i) => v - a[i]), () => this.lathe(key, kit.lite ? [[R * 0.8, 0], [R * 0.8, L]] : prof, kit.lite ? 7 : 12, [0, 0, 0], { solid: false }));
  }

  /* ----------------------------------------------------------------- rock */

  /**
   * COOLING COLUMNS. Lava that cools slowly shrinks into six-sided columns, cracked across at every span: a close field of them over
   * `inside(x, z)`, each as tall as `top(x, z)` says, from `y0`. `r` is a column's half-width across its corners.
   */
  columns(key, [x0, x1], [z0, z1], r, inside, top, y0, { seed = 1, drum = 2.6, lean = 0.012 } = {}) {
    const q = rng(seed * 977 + 5), dx = r * Math.sqrt(3), dz = r * 1.5, pos = [], idx = [];
    let row = 0;
    for (let z = z0; z <= z1; z += dz, row++) for (let x = x0 + (row % 2) * dx / 2; x <= x1; x += dx) {
      if (!inside(x, z)) { q(); continue; }
      const px = x + (q() - 0.5) * r * 0.16, pz = z + (q() - 0.5) * r * 0.16, H = top(x, z) + (q() - 0.5) * r * 1.1, b0 = typeof y0 === 'function' ? y0(x, z) : y0, lx = (q() - 0.5) * lean, lz = (q() - 0.5) * lean, corner = Array.from({ length: 6 }, (_, i) => { const a = (i + 0.5) / 6 * TAU + (q() - 0.5) * 0.13; return [Math.sin(a) * r * (0.985 + q() * 0.05), Math.cos(a) * r * (0.985 + q() * 0.05)]; });
      if (H - b0 < 0.3) continue;
      const n = kit.lite ? 1 : Math.max(1, Math.round((H - b0) / drum)), tx = (q() - 0.5) * 0.22, tz = (q() - 0.5) * 0.22;
      for (let d = 0; d < n; d++) {
        const ya = mix(b0, H, d / n), yb = mix(b0, H, (d + 1) / n) + (d < n - 1 ? 0 : 0), kx = (q() - 0.5) * 0.05 * r, kz = (q() - 0.5) * 0.05 * r, s = 0.965 + q() * 0.05, last = d === n - 1;
        const at = (c, y, e) => [px + kx + c[0] * s * e + lx * (y - b0), y + (last && y === yb ? c[0] * tx + c[1] * tz : 0), pz + kz + c[1] * s * e + lz * (y - b0)];
        for (let i = 0; i < 6; i++) { const a = corner[i], b = corner[(i + 1) % 6], v = pos.length / 3; pos.push(...at(a, ya, 1), ...at(b, ya, 1), ...at(b, yb, 1), ...at(a, yb, 1)); idx.push(v, v + 1, v + 2, v, v + 2, v + 3); }
        const v = pos.length / 3; for (let i = 0; i < 6; i++) pos.push(...at(corner[i], yb, 1)); for (let i = 1; i < 5; i++) idx.push(v, v + i, v + i + 1);
      }
    }
    if (!pos.length) return this;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return this.geo(key, g, null, { solid: false });
  }
  /** A block of stone or slag: a chunk knocked about, `s` across. */
  lump(key, [x, y, z], s, seed = 1, { squash = 0.8, solid: hard = false } = {}) {
    const g = new THREE.IcosahedronGeometry(1, kit.lite ? 1 : 2), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + (noise3(v.x * 1.4 + seed * 3.1, v.y * 1.4, v.z * 1.4, seed) - 0.5) * 0.9, c = 2.4; v.multiplyScalar(k); v.set(Math.round(v.x * c) / c * 0.35 + v.x * 0.65, Math.round(v.y * c) / c * 0.35 + v.y * 0.65, Math.round(v.z * c) / c * 0.35 + v.z * 0.65); p.setXYZ(i, v.x * s / 2, v.y * s / 2 * squash, v.z * s / 2); }
    g.computeVertexNormals();
    return this.geo(key, g, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), rot([seed * 1.7, seed * 2.9, seed]), ONE), { solid: hard });
  }

  /** Thin blades: loose triangles, seen from both sides. */
  leaves(pos, idx, key) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return this.geo(key, g, null, { solid: false }); }
  /** A cucumber vine `h` tall up its string, from the bed at `[x, y, z]`; `q` a random stream. Photographed leaves (`vine_c`) on stalks. */
  vine([x, y, z], h, q) {
    const N = kit.lite ? 12 : 26, pos = [], nor = [], uv = [], col = [], idx = [], turn = q() * TAU;
    const stem = t => [x + Math.sin(t * 5 + turn) * 0.025, y + t * h, z + Math.cos(t * 4 + turn) * 0.025];
    this.run('leaf', [0, 0.25, 0.5, 0.75, 1].map(stem), 0.008, 5, { solid: false });
    for (let i = 0; i < N; i++) {
      const t = 0.06 + 0.94 * i / (N - 1), a = i * 2.4 + turn + (q() - 0.5) * 0.7, young = Math.max(0, t - 0.8) * 5, L = (0.27 - young * 0.15) * (0.8 + q() * 0.35), reach = (0.17 - young * 0.12) * (0.7 + q() * 0.6);
      const p = stem(t), out = [Math.cos(a), Math.sin(a)], tip = [p[0] + out[0] * reach, p[1] + reach * (0.45 + q() * 0.3), p[2] + out[1] * reach];
      this.bar('leaf', p, tip, 0.0035, 3, { solid: false });
      // The blade: hung from its stalk, folded a little along the midrib, bowed down toward its point.
      const cell = Math.floor(q() * 8), b = pos.length / 3, dip = 0.15 + q() * 0.55, roll = (q() - 0.5) * 0.5, old = t < 0.25 ? q() * 0.5 : 0, k = 0.8 + q() * 0.4 + young * 0.25;
      for (let j = 0; j <= 3; j++) for (let e = -1; e <= 1; e++) {
        const v = j / 3, s = e * 0.5 * L, d = v * L, pitch = dip + v * 0.75, along = d * Math.cos(pitch * 0.8), up = -d * Math.sin(pitch * 0.8) + Math.abs(e) * L * 0.13 * (1 - v * 0.5) + s * roll;
        pos.push(tip[0] + out[0] * along - out[1] * s, tip[1] + up, tip[2] + out[1] * along + out[0] * s);
        const n = [out[0] * Math.sin(pitch) + out[1] * e * 0.3, Math.cos(pitch) + 0.35, out[1] * Math.sin(pitch) - out[0] * e * 0.3], m = Math.hypot(...n);
        nor.push(n[0] / m, n[1] / m, n[2] / m); uv.push((cell + 0.5 + e * 0.485) / 8, 0.02 + v * 0.965); col.push(k * (1 + old), k * (1 + old * 0.5), k * (1 - old * 0.4));
      }
      for (let j = 0; j < 3; j++) for (let e = 0; e < 2; e++) { const c = b + j * 3 + e; idx.push(c, c + 1, c + 3, c + 1, c + 4, c + 3); }
      // A cucumber under every fifth leaf, its flower's stub at the end of it.
      if (i % 5 === 2 && t < 0.8) { const l = 0.13 + q() * 0.12, r = l * 0.13, o = 0.05; this.lathe('cuke', [[0.003, 0.05], [0.004, 0], [r * 0.7, -l * 0.06], [r, -l * 0.3], [r, -l * 0.72], [r * 0.72, -l * 0.93], [0.004, -l]].reverse(), 9, [p[0] - out[0] * o, p[1] - 0.03, p[2] - out[1] * o], { solid: false }); }
    }
    const g = new THREE.BufferGeometry();
    for (const [name, list, size] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
    g.setIndex(idx);
    return this.geo('vine', g, null, { solid: false });
  }
  /** A drill bit stood on its thread: three toothed cones on a body, `r` across the cones' reach. */
  bit([x, y, z], r) {
    return this.within([x, y, z], () => {
      this.lathe('gearDark', [[r * 0.45, 0], [r * 0.5, r * 0.9], [r * 0.85, r * 1.25], [r * 0.95, r * 1.9], [r * 0.6, r * 2.2], [0, r * 2.25]], 14, [0, 0, 0], { solid: false });
      for (let i = 0; i < 3; i++) this.within([0, r * 2.15, 0], () => this.within([0, 0, r * 0.5], () => { this.cyl('steel', r * 0.2, r * 0.55, r * 0.8, 14, [0, 0, 0], { bevel: r * 0.05, solid: false }); this.fine(() => { for (let k = 0; k < 3; k++) for (let j = 0; j < 9; j++) { const a = j / 9 * TAU + k * 0.3, rr = r * (0.52 - k * 0.13); this.cyl('brass', r * 0.02, r * 0.06, r * 0.13, 5, [Math.cos(a) * rr, r * (-0.25 + k * 0.25), Math.sin(a) * rr], { rot: [0, 0, 0], solid: false }); } }); }, [1.05, 0, 0]), [0, i / 3 * TAU, 0]);
    });
  }

  /* ---------------------------------------------------------------- plates */

  /** A plate with words on it (`signs.js`), `w` wide, facing +z of its own frame turned by `yaw`; `post`: on a stake from the ground at `y - post`. */
  sign(id, w, [x, y, z], yaw = 0, { back = 'steel', post = 0, rx = 0 } = {}) {
    const h = w / aspectOf(id), [u0, v0, u1, v1] = cellOf(id);
    return this.within([x, y, z], () => {
      const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
      for (let i = 0; i < 4; i++) uv.setXY(i, mix(u0, u1, uv.getX(i)), mix(v0, v1, uv.getY(i)));
      this.geo('signs', g.translate(0, 0, 0.013), null, { solid: false });
      if (back) this.box(back, [w + 0.04, h + 0.04, 0.02], [0, 0, 0], { solid: false });
      if (post) for (const s of w > 1 ? [-1, 1] : [0]) this.bar('darkSteel', [s * w * 0.36, -post - 0.2, -0.03], [s * w * 0.36, h / 2, -0.03], 0.024, 6, { solid: true });
    }, [rx, yaw, 0]);
  }
  /** Words on a curved face: `fn(u, v)` its points, u along the line of the words, v up. */
  decal(id, fn, nu = 10, nv = 4) {
    const [u0, v0, u1, v1] = cellOf(id), grid = [];
    for (let j = 0; j <= nv; j++) { const row = []; for (let i = 0; i <= nu; i++) row.push(fn(i / nu, j / nv)); grid.push(row); }
    const g = sheet(grid, { flip: true }), uv = g.attributes.uv;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) uv.setXY(j * (nu + 1) + i, mix(u0, u1, i / nu), mix(v0, v1, j / nv));
    return this.geo('signs', g, null, { solid: false });
  }
  /** A round-the-clock deck lamp: a bulkhead fitting on a bracket. `lit` gives the light pool a mark. */
  bulkhead(x, y, z, yaw = 0, { lit = false, intensity = 6, distance = 13 } = {}) {
    this.at(x, y, z, yaw, () => { this.box('darkSteel', [0.2, 0.26, 0.05], [0, 0, 0.025], { c: 0.008, solid: false }); this.cyl('lantern', 0.075, 0.085, 0.1, 12, [0, 0, 0.1], { rot: [Math.PI / 2, 0, 0], solid: false }); this.fine(() => { for (const s of [-1, 0, 1]) this.bar('darkSteel', [s * 0.05, -0.1, 0.16], [s * 0.05, 0.1, 0.16], 0.006, 4); }); this.box('darkSteel', [0.24, 0.02, 0.2], [0, 0.135, 0.1], { rot: [0.16, 0, 0], solid: false }); });
    if (lit) this.marks.push({ p: this.world([x + Math.sin(yaw) * 0.3, y - 0.1, z + Math.cos(yaw) * 0.3]), lamp: { color: 0xd99423, intensity, distance, decay: 1.6 } });
    return this;
  }

  done(o = {}) {
    const g = super.done(o);
    g.traverse(m => { if (m.isMesh && NO_SHADOW.has(m.name.split(':').pop())) m.castShadow = false; });
    return g;
  }
}

/** The part of a run of points from the ground's own shape: heights `lift` over the land at each. */
export const lying = (w, pts, lift) => pts.map(([x, z, k = 0]) => [x, w.plan.landHeight(x, z) + lift + k, z]);
export { turnedGeometry };
