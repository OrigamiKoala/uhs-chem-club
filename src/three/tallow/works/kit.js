/**
 * works/kit.js — what the big works are put together from, over `plant.js`'s Rig: stairs, lattice girders, motors, pumps, gearboxes, tyres,
 * hydraulic rams, hoppers, belts in a gallery. Also what turns a finished work into a cheap one (`settle`) and what stands in the way of a walk (`solidsOf`).
 */
import * as THREE from 'three';
import { Rig, vec, polar, orient, mergeParts, sweepGeometry } from '../plant.js';
import { kit as build } from '../../lib/lite.js';
import { mergeStatic, placard } from '../../materials/pbr-kit.js';

export const TAU = Math.PI * 2;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const UP = V(0, 1, 0), X = V(1, 0, 0), Z = V(0, 0, 1);
export { polar, vec, orient, sweepGeometry, mergeParts, placard };

/** Paints and stuffs the works add to the plant's metals: one set a world, every one a scan with a tint. */
const PAINT = new WeakMap();
export function paints(ctx) {
  let P = PAINT.get(ctx.M.drum);
  if (P) return P;
  const s = ctx.skinned, flat = o => ctx.own(new THREE.MeshStandardMaterial(o));
  P = {
    sheet: s('wall', { metalness: 0.05, drift: 0.14, streaks: 0.2, side: THREE.DoubleSide }),
    roof: s('wall', { color: 0xc4c4bf, metalness: 0.1, drift: 0.2, streaks: 0.14, side: THREE.DoubleSide }),
    rustSheet: s('wall', { color: 0x9a7f6a, metalness: 0.05, drift: 0.3, streaks: 0.3, side: THREE.DoubleSide }),
    timber: s('timber', { drift: 0.2, streaks: 0.2, salt: { creep: 0.6, top: 0.5, tide: 0.5 } }),
    sleeper: s('timber', { color: 0x8a7a6b, drift: 0.2, salt: { creep: 0.25, top: 0.35, tide: 0.2 } }),
    yellow: s('plate', { color: 0xd2a04a, metalness: 0.05, streaks: 0.4, drift: 0.28 }),
    green: s('plate', { color: 0x66776a, metalness: 0.05, streaks: 0.4, drift: 0.3 }),
    red: s('plate', { color: 0x96604e, metalness: 0.05, streaks: 0.42, drift: 0.32 }),
    blue: s('plate', { color: 0x6d8796, metalness: 0.05, streaks: 0.25, drift: 0.2 }),
    yellowTwo: s('plate', { color: 0xd2a04a, metalness: 0.05, streaks: 0.4, drift: 0.28, side: THREE.DoubleSide }),
    white: s('plate', { color: 0xfffaf0, metalness: 0.05, streaks: 0.35, drift: 0.15 }),
    shell: s('plate', { color: 0xfffaf0, metalness: 0.05, streaks: 0.5, drift: 0.3, scale: 2.3, bump: 0.6 }),
    concrete: s('concrete', { drift: 0.24, streaks: 0.34, salt: { creep: 0.9, top: 0.6, tide: 0.4 } }),
    sack: s('sacking', { color: 0xf2ead8, salt: { creep: 0.1, top: 0.2, tide: 0 } }),
    tarp: s('sacking', { color: 0x74877c, drift: 0.24, salt: { creep: 0.1, top: 0.2, tide: 0 }, side: THREE.DoubleSide }),
    tyre: s('rubber', { salt: { creep: 0.35, top: 0.5, tide: 0.3 } }),
    salt: s('salt', { drift: 0.1, side: THREE.DoubleSide }),
    bright: flat({ color: 0x9b9c98, roughness: 0.32, metalness: 0.85 }),
    glass: flat({ color: 0x1b2023, roughness: 0.12, metalness: 0.35 }),
    porcelain: flat({ color: 0x6b3f2c, roughness: 0.28, metalness: 0 }),
    plastic: flat({ color: 0xcfd2c8, roughness: 0.55, metalness: 0 }),
    copper: flat({ color: 0x7d5a3f, roughness: 0.5, metalness: 0.7 })
  };
  P.salt.userData.noSalt = true;
  PAINT.set(ctx.M.drum, P);
  return P;
}

/** A quad grid over `f(u, v) -> [x, y, z]`, uvs in metres `[w, h]`, smooth. */
export function patch(f, nu, nv, w = 1, h = 1, flip = false) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...f(i / nu, j / nv)); uv.push(i / nu * w, j / nv * h); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** A lump of salt: broken faces, no two sides alike. */
export function lumpGeo(seed = 1) {
  const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const h = Math.sin(v.x * 12.9 + v.y * 78.2 + v.z * 37.7 + seed * 4.1) * 43758.5, n = h - Math.floor(h); v.multiplyScalar(0.68 + n * 0.5); v.y *= 0.8; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  return g;
}

/** A closed outline in the xy plane drawn out along z by `d`, its edges broken by `bevel`, middle on z = 0. */
export function plateOf(pts, d, bevel = 0.012) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const b = Math.min(bevel, d * 0.3);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 6 });
  g.translate(0, 0, -(d - b * 2) / 2);
  return g;
}
/** A box with every edge broken: cast housings, cabs, tanks. */
export const chamferBox = (w, h, d, c = 0.03) => plateOf([[-w / 2 + c, -h / 2], [w / 2 - c, -h / 2], [w / 2, -h / 2 + c], [w / 2, h / 2 - c], [w / 2 - c, h / 2], [-w / 2 + c, h / 2], [-w / 2, h / 2 - c], [-w / 2, -h / 2 + c]], d, c);

/** A cylinder whose wall is really corrugated round it (rings along its height, or flutes round it). */
export function corrugatedShell(r, h, { pitch = 0.18, amp = 0.022, seg = 40 } = {}) {
  const n = Math.round(h / pitch) * 4, pts = [];
  for (let i = 0; i <= n; i++) pts.push(new THREE.Vector2(r + Math.sin(i / 4 * TAU) * amp, i / n * h));
  return new THREE.LatheGeometry(pts, seg);
}

export class Works extends Rig {
  constructor(ctx, name, seed = 1) {
    super(ctx, name, seed);
    this.P = paints(ctx);
    this.name = name;
    this.movers = [];
    this.g.name = name;
  }

  /** No rounder than its size can show: a bolt shank does not need the sides a tank does. */
  cyl(parent, rt, rb, h, seg, ...rest) { const r = Math.max(rt, rb); return super.cyl(parent, rt, rb, h, Math.min(seg, r < 0.035 ? 6 : r < 0.08 ? 9 : r < 0.2 ? 14 : r < 0.5 ? 22 : 96), ...rest); }
  hoop(parent, R, y, tube, mat, seg = 64, radial = 4) { return super.hoop(parent, R, y, tube, mat, Math.min(seg, Math.max(14, Math.round(R * 26))), Math.min(radial, tube < 0.02 ? 3 : 5)); }

  /** A chamfered solid. */
  block(parent, w, h, d, mat, p, r = null, c = 0.03) {
    return this.mesh(parent, this.geo(`blk${w}|${h}|${d}|${c}`, () => (build.lite ? this.light(chamferBox(w, h, d, c), new THREE.BoxGeometry(w, h, d)) : chamferBox(w, h, d, c))), mat, p, r);
  }
  plate(parent, pts, d, mat, p, r = null, bevel = 0.008) { return this.mesh(parent, this.own(plateOf(pts, d, bevel)), mat, p, r); }

  /** A mesh whose uvs are already metres, started at a place of its own on the picture, so plates side by side never match. */
  sheet(parent, geo, mat, p = null, r = null) {
    const uv = geo.attributes.uv, a = this.rand() * 40, b = this.rand() * 40;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + a, uv.getY(i) + b);
    const m = this.mesh(parent, this.own(geo), mat, p, r);
    m.userData.uvs = [1, 1];
    return m;
  }
  /** Lumps strewn: `n` of them through `at() -> [x, z]`, sizes `s0`..`s1`. */
  lumps(parent, n, at, s0, s1, mat = this.P.salt) {
    for (let i = 0; i < n; i++) { const [x, z] = at(i), s = s0 + this.rand() ** 2.4 * (s1 - s0), k = i % 4; this.mesh(parent, this.geo(`lump${k}`, () => lumpGeo(k + 1)), mat, [x, s * 0.3, z], [this.rand() * 0.6, this.rand() * 6, this.rand() * 0.5]).scale.set(s, s * 0.8, s * 1.1); }
  }

  /** A part of the work that turns: everything put under it is one body about its own `axis` at `rate` radians a second. */
  mover(parent, p, axis, rate, r = null) {
    const m = new THREE.Group();
    m.position.copy(vec(p));
    if (r) m.rotation.set(...r);
    (parent || this.g).add(m);
    const spin = new THREE.Group();
    m.add(spin);
    this.movers.push({ node: spin, axis, rate });
    return spin;
  }

  /** Concrete footing, base plate and four bolts under a column at (x, z), the column's foot at `y`. */
  footing(parent, x, z, y = 0.18, w = 0.7) {
    const { M, P } = this;
    this.block(parent, w, y + 0.32, w, P.concrete, [x, y / 2 - 0.16 - 0.015, z], null, 0.025);
    this.box(parent, w * 0.68, 0.03, w * 0.68, M.dark, [x, y, z]);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      this.cyl(parent, 0.016, 0.016, 0.12, 6, M.pipe, [x + a * w * 0.25, y + 0.05, z + b * w * 0.25]);
      this.cyl(parent, 0.03, 0.03, 0.03, 6, M.dark, [x + a * w * 0.25, y + 0.03, z + b * w * 0.25]);
    }
  }

  /** A column of rolled section on its footing, from the ground to `top`. */
  column(parent, x, z, top, h = 0.3, mat = this.M.plate, hint = X, y = 0.18) {
    this.footing(parent, x, z, y, Math.max(0.66, h * 2.3));
    this.ibeam(parent, [x, y + 0.015, z], [x, top, z], h, h, mat, hint);
    this.box(parent, h + 0.05, 0.02, h + 0.05, this.M.dark, [x, top, z]);
  }

  /** Two angles crossed in the panel between a and b (both [x,y,z] low-left, high-right), a gusset where they cross. */
  cross(parent, a, b, leg = 0.09, out = Z) {
    const A = vec(a), B = vec(b);
    this.angle(parent, A, B, leg, this.M.dark, out);
    this.angle(parent, V(A.x, B.y, A.z), V(B.x, A.y, B.z), leg, this.M.dark, out);
    const m = A.clone().add(B).multiplyScalar(0.5), f = this.frame(parent, m, UP, out);
    this.box(f, 0.012, leg * 2.6, leg * 2.6, this.M.dark, [0, 0, 0]);
  }

  /** A box girder of four chords laced on all sides from `a` to `b`. */
  lattice(parent, a, b, { w = 0.8, h = 0.8, bays = 8, chord = 0.045, lace = 0.022, w1 = w, h1 = h, mat = this.M.dark, up = UP, round = true } = {}) {
    const A = vec(a), B = vec(b), t = B.clone().sub(A).normalize();
    const side = new THREE.Vector3().crossVectors(t, up).normalize(), top = new THREE.Vector3().crossVectors(side, t).normalize();
    const at = (k, i) => { const u = k / bays, sx = (i === 0 || i === 3 ? -1 : 1) * (w + (w1 - w) * u) / 2, sy = (i < 2 ? -1 : 1) * (h + (h1 - h) * u) / 2; return A.clone().lerp(B, u).addScaledVector(side, sx).addScaledVector(top, sy); };
    for (let i = 0; i < 4; i++) this.strut(parent, at(0, i), at(bays, i), chord, mat, round ? 8 : 4);
    for (let k = 0; k <= bays; k++) for (let i = 0; i < 4; i++) {
      this.strut(parent, at(k, i), at(k, (i + 1) % 4), lace, mat, 5);
      if (k < bays) this.strut(parent, at(k, k % 2 ? i : (i + 1) % 4), at(k + 1, k % 2 ? (i + 1) % 4 : i), lace, mat, 5);
    }
    return at;
  }

  /**
   * A flight of steel stairs climbing along `dir` ('x', '-x', 'z', '-z') from `p` (the middle of its foot): grated treads with a nosing, channel strings, handrails
   * both sides. Returns the point at its head.
   */
  flight(parent, p, dir, rise, { w = 0.8, going = 0.25, step = 0.19, rails = [1, -1] } = {}) {
    const { M, K } = this, n = Math.max(2, Math.round(rise / step)), dy = rise / n, run = n * going;
    const f = new THREE.Group();
    f.position.copy(vec(p));
    f.rotation.y = { z: 0, x: Math.PI / 2, '-z': Math.PI, '-x': -Math.PI / 2 }[dir];
    (parent || this.g).add(f);
    for (const e of [-1, 1]) this.channel(f, [e * w / 2, 0.06, 0], [e * w / 2, rise - 0.06, run], 0.2, 0.05, M.dark, UP);
    for (let i = 1; i <= n; i++) {
      this.box(f, w - 0.03, 0.03, going + 0.02, K.grate, [0, i * dy - 0.015, (i - 0.5) * going]);
      this.box(f, w - 0.03, 0.035, 0.012, M.dark, [0, i * dy - 0.017, (i - 1) * going - 0.013]);
    }
    for (const e of rails) {
      const x = e * (w / 2 + 0.03), posts = Math.max(2, Math.round(run / 1.3));
      for (let k = 0; k <= posts; k++) { const z = run * k / posts, y = rise * k / posts; this.strut(f, [x, y, z], [x, y + 1.0, z], 0.021, K.rail, 6); }
      this.strut(f, [x, 1.0, 0], [x, rise + 1.0, run], 0.022, K.rail, 6);
      this.strut(f, [x, 0.52, 0], [x, rise + 0.52, run], 0.017, K.rail, 5);
    }
    f.updateMatrixWorld(true);
    return { run, head: this.local(f, [0, rise, run]) };
  }

  /** A floor of open grating on joists, x0..x1 by z0..z1, its top at y; `gone` are panel numbers lost. */
  deck(parent, x0, x1, z0, z1, y, { panel = 1.5, joist = 0.16, gone = [], mat = this.K.grate } = {}) {
    const n = Math.max(1, Math.round((x1 - x0) / panel)), d = (x1 - x0) / n;
    for (let i = 0; i <= n; i++) this.ibeam(parent, [x0 + i * d, y - 0.043 - joist / 2, z0], [x0 + i * d, y - 0.043 - joist / 2, z1], joist, 0.08, this.M.dark, UP);
    for (let i = 0; i < n; i++) if (!gone.includes(i)) this.box(parent, d - 0.015, 0.04, z1 - z0, mat, [x0 + (i + 0.5) * d, y - 0.02, (z0 + z1) / 2]);
  }

  /** A finned electric motor lying along +x from its drive end at the origin, on its feet. */
  motor(parent, p, { L = 0.62, r = 0.17, ry = 0, mat = this.P.blue } = {}) {
    const { M } = this, f = new THREE.Group();
    f.position.copy(vec(p)); f.rotation.y = ry; (parent || this.g).add(f);
    const q = [0, 0, Math.PI / 2];
    this.cyl(f, r, r, L * 0.72, 20, mat, [L * 0.42, 0, 0], q);
    this.cyl(f, r * 0.7, r * 1.02, 0.05, 20, mat, [0.04, 0, 0], q);
    this.cyl(f, r * 1.05, r * 1.05, L * 0.2, 20, mat, [L * 0.89, 0, 0], q);
    this.cyl(f, r * 0.8, r * 0.8, 0.012, 16, this.K.hole, [L + 0.002, 0, 0], q);
    for (let k = 0; k < 5; k++) this.cyl(f, r * (0.2 + k * 0.17), r * (0.2 + k * 0.17), 0.012, 14, M.dark, [L + 0.008, 0, 0], q, { open: true });
    for (let k = 0; k < 18; k++) { const a = k / 18 * TAU; if (Math.sin(a) < -0.75) continue; this.box(f, L * 0.66, 0.045, 0.008, mat, [L * 0.42, Math.sin(a) * (r + 0.015), Math.cos(a) * (r + 0.015)], [Math.PI / 2 - a, 0, 0]); }
    this.strut(f, [-0.16, 0, 0], [0.04, 0, 0], 0.024, this.P.bright, 8);
    this.block(f, 0.2, 0.12, 0.18, mat, [L * 0.42, r + 0.06, 0], null, 0.015);
    this.cyl(f, 0.02, 0.02, 0.06, 6, M.dark, [L * 0.42, r + 0.05, 0.11], [Math.PI / 2, 0, 0]);
    for (const x of [L * 0.2, L * 0.64]) for (const e of [-1, 1]) { this.box(f, 0.1, 0.03, 0.12, mat, [x, -r - 0.02, e * r * 0.75]); this.cyl(f, 0.014, 0.014, 0.05, 6, M.dark, [x, -r + 0.005, e * r * 0.95]); }
    return f;
  }

  /** A centrifugal pump and its motor on a grouted bedplate; suction from -x, discharge up. Returns the frame and the flange heights. */
  pump(parent, p, { ry = 0, r = 0.09, mat = this.P.green } = {}) {
    const { M, P } = this, f = new THREE.Group();
    f.position.copy(vec(p)); f.rotation.y = ry; (parent || this.g).add(f);
    this.block(f, 1.9, 0.42, 0.78, P.concrete, [0.25, 0.09, 0], null, 0.03);
    for (const e of [-1, 1]) this.channel(f, [-0.55, 0.36, e * 0.28], [1.12, 0.36, e * 0.28], 0.12, 0.05, M.dark, UP);
    this.box(f, 1.66, 0.02, 0.56, M.dark, [0.28, 0.43, 0]);
    const y = 0.72, q = [0, 0, Math.PI / 2];
    // The volute: a scroll that swells toward its outlet, so no two sections round it are alike.
    const ring = []; for (let k = 0; k <= 26; k++) { const a = k / 26 * TAU * 0.97; ring.push([0, Math.sin(a) * (0.17 + 0.05 * k / 26), Math.cos(a) * (0.17 + 0.05 * k / 26)]); }
    this.mesh(f, this.own(sweepGeometry(ring, 0.082, { radial: 10, bend: 0 })), mat, [-0.34, y, 0]);
    this.cyl(f, 0.2, 0.2, 0.13, 24, mat, [-0.34, y, 0], q);
    this.cyl(f, 0.13, 0.16, 0.3, 18, mat, [-0.12, y, 0], q);
    this.block(f, 0.3, 0.22, 0.24, mat, [0.08, y, 0], null, 0.05);
    this.box(f, 0.12, 0.26, 0.3, mat, [0.08, 0.56, 0]); this.box(f, 0.1, 0.26, 0.24, mat, [-0.34, 0.54, 0]);
    this.strut(f, [0.2, y, 0], [0.44, y, 0], 0.024, P.bright, 8);
    this.cyl(f, 0.13, 0.13, 0.2, 16, P.yellow, [0.33, y, 0], q, { open: true, t0: Math.PI * 0.35, tl: Math.PI * 1.3, inner: true });
    this.motor(f, [0.48, y, 0], { L: 0.6, r: 0.18 });
    for (const x of [0.6, 0.86]) this.box(f, 0.12, 0.1, 0.4, M.dark, [x, 0.49, 0]);
    const s = this.frame(f, [-0.42, y, 0], [-1, 0, 0], UP), d = this.frame(f, [-0.34, y + 0.16, 0.19], [0, 1, 0], X);
    this.cyl(s, r, r, 0.14, 14, mat, [0, 0.06, 0]); this.flange(s, r, 0.14); this.cyl(d, r * 0.8, r * 0.95, 0.16, 14, mat, [0, 0.06, 0]); this.flange(d, r * 0.8, 0.16);
    this.gauge(f, [-0.34, y + 0.2, 0.12], [0, 1, 0.4], { r: 0.055 });
    return { frame: f, suction: [-0.42 - 0.16, y, 0], discharge: [-0.34, y + 0.34, 0.19] };
  }

  /** A hydraulic ram from the pin at `a` to the pin at `b`: barrel, gland, bright rod, eyes. */
  ram(parent, a, b, r = 0.06, out = 0.45) {
    const A = vec(a), B = vec(b), m = A.clone().lerp(B, 1 - out), { M, P } = this;
    this.strut(parent, A, m, r, P.yellow, 14); this.strut(parent, m, B, r * 0.55, P.bright, 12);
    const f = this.frame(parent, m, B.clone().sub(A), UP);
    this.cyl(f, r * 1.18, r * 1.18, r * 1.1, 14, M.dark, [0, -r * 0.4, 0]);
    for (const q of [A, B]) { const e = this.frame(parent, q, B.clone().sub(A), UP); this.cyl(e, r * 1.1, r * 1.1, r * 1.6, 14, M.dark, [0, 0, 0], [Math.PI / 2, 0, 0]); this.cyl(e, r * 0.4, r * 0.4, r * 2.6, 8, P.bright, [0, 0, 0], [Math.PI / 2, 0, 0]); }
  }

  /** An earthmover's tyre lying about +x: a swept carcass with bars across the tread, a dished rim, nuts. */
  tyre(parent, p, R, w, { rim = this.P.yellow, bars = 22 } = {}) {
    const { P, M } = this, f = new THREE.Group();
    f.position.copy(vec(p)); (parent || this.g).add(f);
    const q = [0, 0, Math.PI / 2], h = w / 2, r = R * 0.52;
    this.lathe(f, [[r, -h * 0.82], [r * 1.12, -h * 0.98], [R * 0.8, -h * 1.04], [R * 0.93, -h * 0.94], [R * 0.965, -h * 0.72], [R * 0.97, 0], [R * 0.965, h * 0.72], [R * 0.93, h * 0.94], [R * 0.8, h * 1.04], [r * 1.12, h * 0.98], [r, h * 0.82]].map(a => new THREE.Vector2(...a)), 44, P.tyre, [0, 0, 0], q, `tyre${R}|${w}`);
    const lug = this.geo(`lug${R}|${w}`, () => new THREE.BoxGeometry(w * 0.56, R * 0.075, R * 0.095));
    for (let k = 0; k < bars; k += build.lite ? 2 : 1) for (const e of [-1, 1]) {
      const a = (k + (e > 0 ? 0.5 : 0)) / bars * TAU, s = new THREE.Group(); s.rotation.x = a; f.add(s);
      this.mesh(s, lug, P.tyre, [e * w * 0.255, R * 0.985, 0], [0, e * 0.42, 0]);
    }
    for (const e of [-1, 1]) this.lathe(f, [[0.0001, 0.1], [r * 0.34, 0.1], [r * 0.4, 0.16], [r * 0.82, 0.1], [r * 0.9, 0.34], [r * 1.05, 0.4]].map(([x, y]) => new THREE.Vector2(x, y * w)), 30, rim, [0, 0, 0], [0, 0, -e * Math.PI / 2], `rim${R}|${w}`);
    for (const e of [-1, 1]) for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; this.cyl(f, 0.02, 0.02, 0.04, 6, M.dark, [e * w * 0.155, Math.sin(a) * r * 0.52, Math.cos(a) * r * 0.52], q); }
    return f;
  }

  /** A four-sided hopper: mouth w0 by d0 at y1, outlet w1 by d1 at y0, ribbed, with a lip. */
  hopper(parent, p, [w0, d0], [w1, d1], h, mat = this.M.plate, ribs = 2) {
    const f = new THREE.Group(); f.position.copy(vec(p)); (parent || this.g).add(f);
    const c = (u, k) => { const w = (w1 + (w0 - w1) * u) / 2, d = (d1 + (d0 - d1) * u) / 2; return [[-w, h * u, -d], [w, h * u, -d], [w, h * u, d], [-w, h * u, d]][k % 4]; };
    for (let k = 0; k < 4; k++) for (const flip of [false, true]) {
      const o = flip ? 0 : 0.012, geo = patch((u, v) => { const a = c(v, k), b = c(v, k + 1); return [a[0] + (b[0] - a[0]) * u - Math.sign([0, -1, 0, 1][k]) * o, a[1] + (b[1] - a[1]) * v * 0, a[2] + (b[2] - a[2]) * u - Math.sign([1, 0, -1, 0][k]) * o]; }, 1, 1, 1, 1, !flip);
      this.mesh(f, this.own(geo), mat);
    }
    for (let i = 0; i <= ribs + 1; i++) for (let k = 0; k < 4; k++) { const u = i / (ribs + 1), a = c(u, k), b = c(u, k + 1); this.angle(f, a, b, i === ribs + 1 ? 0.1 : 0.07, this.M.dark, UP); }
    for (let k = 0; k < 4; k++) this.strut(f, c(0, k), c(1, k), 0.028, this.M.dark, 5);
    return f;
  }

  /** A troughed belt on its idlers inside a truss from `a` to `b`, sheeted over if `clad`: the works' galleries. */
  gallery(parent, a, b, { w = 2.0, h = 2.3, panel = 2.6, clad = null, belt = true, walk = true, skip = () => false } = {}) {
    const { M, K, P } = this, A = vec(a), B = vec(b), L = A.distanceTo(B), f = new THREE.Group();
    f.position.copy(A);
    const t = B.clone().sub(A).normalize(), side = new THREE.Vector3().crossVectors(UP, t).normalize(), top = new THREE.Vector3().crossVectors(t, side);
    f.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, top, t));
    (parent || this.g).add(f);
    const n = Math.max(2, Math.round(L / panel)), d = L / n, x = w / 2;
    for (const e of [-1, 1]) {
      this.ibeam(f, [e * x, 0, 0], [e * x, 0, L], 0.2, 0.12, M.plate, UP);
      this.ibeam(f, [e * x, h, 0], [e * x, h, L], 0.16, 0.1, M.plate, UP);
      for (let i = 0; i <= n; i++) {
        this.angle(f, [e * x, 0.08, i * d], [e * x, h - 0.07, i * d], 0.09, M.dark, X);
        if (i < n) this.angle(f, [e * x, i % 2 ? h - 0.1 : 0.1, i * d + 0.05], [e * x, i % 2 ? 0.1 : h - 0.1, (i + 1) * d - 0.05], 0.075, M.dark, X);
      }
    }
    for (let i = 0; i <= n; i++) { this.ibeam(f, [-x, 0, i * d], [x, 0, i * d], 0.16, 0.09, M.dark, UP); this.angle(f, [-x, h, i * d], [x, h, i * d], 0.08, M.dark, UP); if (i < n) this.angle(f, [i % 2 ? -x : x, h, i * d], [i % 2 ? x : -x, h, (i + 1) * d], 0.06, M.dark, UP); }
    if (walk) this.box(f, w * 0.36, 0.035, L, K.grate, [-x + w * 0.2, 0.11, L / 2]);
    if (belt) {
      const bx = w * 0.16, bw = w * 0.44;
      for (let s = 0.6; s < L; s += 1.25) {
        this.box(f, bw + 0.24, 0.05, 0.07, M.dark, [bx, 0.62, s]);
        this.strut(f, [bx - bw * 0.2, 0.72, s], [bx + bw * 0.2, 0.72, s], 0.05, M.pipe, 8);
        for (const e of [-1, 1]) { this.strut(f, [bx + e * bw * 0.24, 0.73, s], [bx + e * bw * 0.52, 0.89, s], 0.05, M.pipe, 8); this.box(f, 0.05, 0.56, 0.05, M.dark, [bx + e * (bw / 2 + 0.09), 0.36, s]); }
      }
      for (const e of [-1, 1]) this.channel(f, [bx + e * (bw / 2 + 0.09), 0.6, 0.2], [bx + e * (bw / 2 + 0.09), 0.6, L - 0.2], 0.12, 0.05, M.dark, UP);
      const sec = [[-0.52, 0.945], [-0.24, 0.79], [0, 0.775], [0.24, 0.79], [0.52, 0.945]];
      this.mesh(f, this.own(patch((u, v) => { const i = Math.min(3, Math.floor(u * 4)), k = u * 4 - i; return [bx + (sec[i][0] + (sec[i + 1][0] - sec[i][0]) * k) * bw, sec[i][1] + (sec[i + 1][1] - sec[i][1]) * k, v * L]; }, 8, Math.max(2, Math.round(L / 4)), bw, L)), K.rubber);
      this.box(f, bw * 0.95, 0.014, L, K.rubber, [bx, 0.34, L / 2]);
      // Salt left lying on it.
      this.mesh(f, this.own(patch((u, v) => [bx + (u - 0.5) * bw * 0.62, 0.8 + Math.sin(u * Math.PI) * (0.1 + 0.05 * Math.sin(v * L * 2.3) + 0.03 * Math.sin(v * L * 7.1)), v * L], 6, Math.round(L * 2), bw, L)), P.salt);
    }
    if (clad) {
      const rib = 0.07;
      for (let i = 0; i < n; i++) {
        for (const e of [-1, 1]) if (!skip(i, e)) this.box(f, 0.03, h * 0.72, d - 0.02, clad, [e * (x + rib), h * 0.63, (i + 0.5) * d]);
        if (!skip(i, 0)) for (const e of [-1, 1]) this.box(f, x * 1.12, 0.03, d - 0.02, P.roof, [e * x * 0.52, h + 0.3, (i + 0.5) * d], [0, 0, -e * 0.34]);
      }
      for (let i = 0; i <= n; i++) for (const e of [-1, 1]) this.strut(f, [e * x, h + 0.05, i * d], [0, h + 0.46, i * d], 0.03, M.dark, 5);
      this.strut(f, [0, h + 0.5, 0], [0, h + 0.5, L], 0.05, P.roof, 6);
    }
    return f;
  }

  /** Painted letters on a face: a decal, `w` metres wide, facing the parent's +z. */
  sign(parent, text, p, { w = 1, h = w * 0.36, ry = 0, bg, fg } = {}) {
    return this.decal(placard(text, { w, h, ...(bg ? { bg } : {}), ...(fg ? { fg } : {}) }), parent || this.g, p, ry);
  }
}

/**
 * A part under `FINE` metres on its longest side is drawn from within `FINE_FAR`; one no thicker than `THIN` (a rail, a lacing bar, a cable: less than half a
 * pixel from there on) from within `THIN_FAR`.
 */
export const FINE = 0.23, FINE_FAR = 46, THIN = 0.062, THIN_FAR = 92;
/** How much sooner than that it stands, as a share of the distance: its edge (ring.js) lies there, where the change is smaller. */
export const TIER_BAND = 0.2;

/**
 * What a walker meets of a work: cells of `CELL` metres it fills between the shin and the head, gathered into rectangles. Read off the parts as built (each
 * walked along its longest side, so a brace across a bay blocks where it is low and not the whole bay).
 */
const CELL = 0.4, SHIN = 0.36, HEAD = 2.42;
export function solidsOf(node, groundAt) {
  node.updateMatrixWorld(true);
  const cells = new Set(), box = new THREE.Box3(), size = new THREE.Vector3(), mid = new THREE.Vector3(), q = new THREE.Box3(), step = new THREE.Vector3(), lo = new THREE.Vector3(), hi = new THREE.Vector3();
  node.traverse(o => {
    if (!o.isMesh || o.material?.transparent) return;
    for (let n = o; n && n !== node.parent; n = n.parent) if (n.userData.noSolid) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox;
    q.copy(b).applyMatrix4(o.matrixWorld);
    const gy = groundAt((q.min.x + q.max.x) / 2, (q.min.z + q.max.z) / 2);
    if (q.min.y > gy + HEAD || q.max.y < gy + SHIN) return;
    b.getSize(size); b.getCenter(mid);
    // Walk it along its two longest sides in pieces, each piece boxed in the world.
    const s = [size.x, size.y, size.z], sc = new THREE.Vector3().setFromMatrixScale(o.matrixWorld).toArray();
    const n = s.map((v, i) => Math.min(80, Math.max(1, Math.ceil(v * sc[i] / 0.5))));
    for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) for (let k = 0; k < n[2]; k++) {
      lo.set(b.min.x + size.x * i / n[0], b.min.y + size.y * j / n[1], b.min.z + size.z * k / n[2]);
      hi.set(b.min.x + size.x * (i + 1) / n[0], b.min.y + size.y * (j + 1) / n[1], b.min.z + size.z * (k + 1) / n[2]);
      box.set(lo, hi).applyMatrix4(o.matrixWorld);
      if (box.min.y > gy + HEAD || box.max.y < gy + SHIN) continue;
      for (let x = Math.floor(box.min.x / CELL); x <= Math.floor((box.max.x - 1e-4) / CELL); x++) for (let z = Math.floor(box.min.z / CELL); z <= Math.floor((box.max.z - 1e-4) / CELL); z++) cells.add(x * 100003 + z);
    }

  });
  const has = (x, z) => cells.has(x * 100003 + z), out = [];
  const list = [...cells].map(k => { const x = Math.round(k / 100003); return [x, k - x * 100003]; }).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (const [x, z] of list) {
    if (!has(x, z)) continue;
    let z1 = z; while (has(x, z1 + 1)) z1++;
    let x1 = x; for (;;) { let all = true; for (let k = z; k <= z1 && all; k++) all = has(x1 + 1, k); if (!all) break; x1++; }
    for (let i = x; i <= x1; i++) for (let k = z; k <= z1; k++) cells.delete(i * 100003 + k);
    out.push({ minX: x * CELL, maxX: (x1 + 1) * CELL, minZ: z * CELL, maxZ: (z1 + 1) * CELL });
  }
  return out;
}

/** Bake a finished work: big parts into one mesh a material, small and thin ones into others shown only from near (`tiers`), each mover into its own. */
export function settle(rig, tiers) {
  const g = rig.finish();
  g.updateMatrixWorld(true);
  const box = new THREE.Box3(), size = new THREE.Vector3(), inv = g.matrixWorld.clone().invert();
  for (const { node } of rig.movers) {
    mergeStatic(node);
    node.userData.noMerge = node.userData.mover = true;
    node.traverse(o => { if (o.isMesh) o.castShadow = false; });
  }
  const small = [], thin = [];
  g.traverse(o => {
    if (!o.isMesh || o.material.transparent) return;
    for (let n = o; n && n !== g; n = n.parent) if (n.userData.noMerge) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    // The part's own box, so a rod that leans is still a rod.
    const own = o.geometry.boundingBox.getSize(size).toArray(), sc = o.scale; own[0] *= sc.x; own[1] *= sc.y; own[2] *= sc.z; own.sort((p, q) => p - q);
    box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).getSize(size);
    if (Math.max(size.x, size.y, size.z) < FINE) small.push(o); else if (own[1] < THIN) thin.push(o);
  });
  for (const [list, far, casts] of [[small, FINE_FAR, false], [thin, THIN_FAR, true]]) {
    if (!list.length) continue;
    // A phone goes without the bolts.
    if (build.lite && list === small) { for (const o of small) o.parent.remove(o); continue; }
    const t = new THREE.Group(), m = new THREE.Matrix4();
    for (const o of list) { m.multiplyMatrices(inv, o.matrixWorld); o.parent.remove(o); m.decompose(o.position, o.quaternion, o.scale); t.add(o); }
    g.add(t);
    mergeStatic(t);
    if (!casts) t.traverse(o => { if (o.isMesh) o.castShadow = false; });
    t.userData.noMerge = t.userData.baked = true;
    tiers.push({ group: t, far: build.lite ? far / 2 : far });
  }
  mergeStatic(g);
  return g;
}

/** Where the world is drawn, the tiers of neighbouring works go into shared meshes: one a material, a cast setting and a patch of `cell` metres. */
export function poolTiers(tiers, scene, own, cell = 44) {
  const piles = new Map(), box = new THREE.Box3(), mid = new THREE.Vector3(), out = [];
  for (const { group, far } of tiers) {
    group.updateMatrixWorld(true);
    for (const o of [...group.children]) {
      if (!o.isMesh) continue;
      box.setFromObject(o).getCenter(mid);
      const at = `${far}|${Math.floor(mid.x / cell)}|${Math.floor(mid.z / cell)}`, key = `${o.material.uuid}|${o.castShadow}`;
      if (!piles.has(at)) piles.set(at, { far, mats: new Map() });
      const { mats } = piles.get(at);
      if (!mats.has(key)) mats.set(key, { material: o.material, cast: o.castShadow, receive: o.receiveShadow, geos: [] });
      let q = o.geometry.clone().applyMatrix4(o.matrixWorld);
      if (q.index) { const flat = q.toNonIndexed(); q.dispose(); q = flat; }
      mats.get(key).geos.push(q);
    }
    group.parent?.remove(group);
  }
  for (const { far, mats } of piles.values()) {
    const g = new THREE.Group();
    g.name = `works-near-${far}`;
    for (const { material, cast, receive, geos } of mats.values()) {
      const m = new THREE.Mesh(own(mergeParts(geos)), material);
      m.castShadow = cast; m.receiveShadow = receive;
      g.add(m);
    }
    g.userData.noMerge = g.userData.baked = true;
    scene.add(g);
    out.push({ group: g, far });
  }
  return out;
}
