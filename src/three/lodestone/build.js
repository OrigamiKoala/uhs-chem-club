/**
 * lodestone/build.js — The verbs Lodestone's works are built with: Mirrowen's forge (`mirrowen/forge.js`), and what an iron works needs over it.
 *
 * Rolled sections with real webs and flanges, riveted trusses, gratings with their bars, stairs, flanged pipes, sheet walls on their rails, sheaves, belts,
 * motors, hoppers, tanks. Everything is laid in metres. `structure` is the forge's, with this forge in it.
 */

import * as THREE from 'three';
import { Forge, lerp3 } from '../mirrowen/forge.js';
import { pieceGeometry, setOf } from './pictures.js';

export { lerp3 };
export const PI = Math.PI;
const len3 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);

export class Works extends Forge {
  /** A frame at `a` looking along +z to `b`, its x level. */
  along(a, b, build) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); d.normalize();
    const s = new THREE.Vector3(0, 1, 0).cross(d); if (s.lengthSq() < 1e-6) s.set(1, 0, 0); s.normalize(); const u = d.clone().cross(s);
    return this.in(new THREE.Matrix4().makeBasis(s, u, d).setPosition(...a), () => build(L));
  }

  /** A foundation: it goes down into the rock, so it is the ground's and not the structure's (`structure` gives it its own meshes). The forge's own verbs, by name. */
  sunk(verb, ...a) { const s = this.sink || this, was = s.m; s.m = this.m; s[verb](...a); s.m = was; return this; }
  foot(...a) { return this.sunk('box', ...a); }

  /* ------------------------------------------------ sections */
  /** A rolled I from a to b: `h` deep, `w` across its flanges. A slanted or long one answers to the overlap check in short lengths. */
  iBeam(key, a, b, h = 0.3, w = 0.18, t = 0.018) {
    const L = len3(a, b); if (L < 0.05) return this;
    if (this.far) return this.beam(key, a, b, w, h);
    const line = (dy) => [[a[0], a[1] + dy, a[2]], [b[0], b[1] + dy, b[2]], 0.05];
    return this.along(a, b, () => {
      const put = (sx, sy, y, ln) => { const g = new THREE.BoxGeometry(sx, sy, L); g.translate(0, y, L / 2); this.add(key, g); const last = this.buckets.get(key).at(-1), m = this.m; last.userData.line = [new THREE.Vector3(0, y, 0).applyMatrix4(m), new THREE.Vector3(0, y, L).applyMatrix4(m), Math.max(sx, sy) / 2]; void ln; };
      put(w, t * 1.3, h / 2 - t * 0.65, line(0)); put(w, t * 1.3, -h / 2 + t * 0.65); put(t, h - t * 2.6, 0);
    });
  }
  /** An upright I from y0 to y1 with a base plate and its bolts; its web lies along x, turned by `turn`. */
  post(key, x, z, y0, y1, { h = 0.3, w = 0.22, turn = 0, base = 0.5, cap = 0 } = {}) {
    return this.at(x, 0, z, turn, () => {
      const t = 0.02, H = y1 - y0 - (base ? 0.03 : 0) - (cap ? 0.03 : 0), y = y0 + (base ? 0.03 : 0) + H / 2;
      for (const s of [-1, 1]) this.box(key, t * 1.3, H, w, s * (h / 2 - t * 0.65), y, 0, 0, 0, 0, 0);
      this.box(key, h - t * 2.6, H, t, 0, y, 0, 0, 0, 0, 0);
      if (base) { this.box(key, base, 0.03, base, 0, y0 + 0.015, 0); if (!this.far) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.cyl('darkSteel', 0.022, 0.022, 0.05, 6, a * base * 0.38, y0 + 0.05, b * base * 0.38); }
      if (cap) this.box(key, cap, 0.03, cap, 0, y1 - 0.015, 0);
    });
  }
  /** An angle iron: two thin flats. */
  angle(key, a, b, w = 0.08, t = 0.01) { return this.beam(key, a, b, w, t).beam(key, a, b, t, w); }
  /** Rivets in a row from a to b, standing off along `n`. */
  rivets(key, a, b, n = [0, 0, 1], { step = 0.14, r = 0.014 } = {}) {
    if (this.far) return this;
    const L = len3(a, b), k = Math.max(1, Math.floor(L / step)), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n));
    for (let i = 0; i <= k; i++) { const p = lerp3(a, b, i / k), g = new THREE.SphereGeometry(r, 5, 3, 0, PI * 2, 0, PI / 2); g.applyQuaternion(q); g.translate(...p); this.add(key, g); }
    return this;
  }
  /**
   * A riveted truss standing in the plane of a -> b: bottom chord on the line, top chord `h` over it, `n` panels, posts and crossed or single diagonals, gussets.
   */
  truss(key, a, b, h, n, { chord = 0.24, web = 0.12, cross = false, gusset = true, ends = true } = {}) {
    const up = (p, k) => [p[0], p[1] + h * k, p[2]], at = i => lerp3(a, b, i / n);
    this.iBeam(key, a, b, chord, chord * 0.9); this.iBeam(key, up(at(ends ? 0 : 1), 1), up(at(ends ? n : n - 1), 1), chord, chord * 0.9);
    for (let i = 0; i <= n; i++) {
      const p = at(i); if (ends || (i > 0 && i < n)) this.iBeam(key, up(p, 0.02), up(p, 0.98), web * 1.2, web);
      if (i === n) break; const q = at(i + 1), rise = i < n / 2;
      if (cross) { this.angle(key, p, up(q, 1), web * 0.8); this.angle(key, up(p, 1), q, web * 0.8); } else if (!ends && (i === 0 || i === n - 1)) this.iBeam(key, i ? up(p, 1) : p, i ? q : up(q, 1), chord, chord * 0.9); else this.iBeam(key, rise ? up(p, 1) : p, rise ? q : up(q, 1), web, web * 0.9);
    }
    if (gusset && !this.far) this.along([a[0], a[1], a[2]], [b[0], a[1], b[2]], L => { for (let i = 0; i <= n; i++) for (const k of [0, 1]) for (const s of [-1, 1]) { if (!ends && k && (i === 0 || i === n)) continue; const y = h * k + (b[1] - a[1]) * i / n; this.box(key, 0.012, chord * 1.9, chord * 2.4, s * chord * 0.46, y + (k ? -chord * 0.35 : chord * 0.35), L * i / n, 0, 0, 0, 0); this.rivets(key, [s * (chord * 0.46 + 0.006), y + (k ? -1 : 1) * chord * 0.9, L * i / n - chord], [s * (chord * 0.46 + 0.006), y + (k ? -1 : 1) * chord * 0.9, L * i / n + chord], [s, 0, 0], { step: 0.1, r: 0.016 }); } });
    return this;
  }

  /* ------------------------------------------------ ways */
  /** An open grating from a to b (its middle line), `w` wide: bearing bars you can see the drop through, on two channels. */
  grating(key, a, b, w = 1.1, { frame = 'darkSteel', step = 0.06, plank = false } = {}) {
    if (this.far) return this.beam(key, a, b, w, 0.06);
    return this.along(a, b, L => {
      for (const s of [-1, 1]) this.box(frame, 0.05, 0.14, L, s * (w / 2 - 0.025), -0.07, L / 2);
      if (plank) { const n = Math.max(1, Math.round(L / 0.24)); for (let i = 0; i < n; i++) this.box(key, w - 0.02 - this.r() * 0.06, 0.045, L / n - 0.014, (this.r() - 0.5) * 0.04, 0.022 + this.r() * 0.006, (i + 0.5) * L / n, 0, 0, (this.r() - 0.5) * 0.01); }
      else { const n = Math.round(L / step); for (let i = 0; i < n; i++) this.box(key, w - 0.1, 0.03, 0.008, 0, -0.015, (i + 0.5) * L / n, 0, 0, 0, 0); for (let x = -w / 2 + 0.16; x < w / 2 - 0.08; x += 0.2) this.box(key, 0.012, 0.012, L, x, 0.0, L / 2, 0, 0, 0, 0); }
      for (let z = 0.6; z < L; z += 1.6) this.box(frame, w - 0.1, 0.09, 0.05, 0, -0.095, z, 0, 0, 0, 0);
    });
  }
  /** A walkway: a grating with a handrail down the sides asked for ('l', 'r', 'lr'). */
  walkway(a, b, w = 1.1, { rails = 'lr', key = 'steel', rail = 'paintYellow', plank = false, frame = 'darkSteel' } = {}) {
    this.grating(key, a, b, w, { plank, frame });
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, sx = (b[2] - a[2]) / L * (w / 2 - 0.03), sz = -(b[0] - a[0]) / L * (w / 2 - 0.03);
    for (const [c, s] of [['l', 1], ['r', -1]]) if (rails.includes(c)) this.railing(rail, [a, b].map(p => [p[0] + sx * s, p[1], p[2] + sz * s]), { h: 1.05, step: 1.5, toe: true });
    return this;
  }
  /** A flight from a (foot) to b (head), `w` wide: channel strings, grating treads, handrails. */
  stair(a, b, w = 0.9, { rail = 'paintYellow', rails = 'lr' } = {}) {
    const H = b[1] - a[1], run = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(2, Math.round(H / 0.21)), turn = Math.atan2(b[0] - a[0], b[2] - a[2]);
    return this.at(a[0], a[1], a[2], turn, () => {
      for (const s of [-1, 1]) this.beam('darkSteel', [s * w / 2, 0.05, 0], [s * w / 2, H - 0.05, run], 0.05, 0.22);
      for (let i = 1; i <= n; i++) this.box('steel', w - 0.05, 0.035, run / n * 1.05, 0, H * i / n - 0.02, run * (i - 0.5) / n, 0, 0, 0, 0);
      for (const [c, s] of [['l', 1], ['r', -1]]) if (rails.includes(c)) this.railing(rail, [[s * w / 2, 0.05, 0.1], [s * w / 2, H, run]], { h: 1.0, step: 1.3 });
    });
  }

  /* ------------------------------------------------ pipes and cable */
  /** A pipe through points, with elbows at the turns and a flange every `every` m. */
  pipe(key, pts, r = 0.1, { every = 3.2, flange = 'darkSteel', seg = 12 } = {}) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], L = len3(a, b); this.tube(key, a, b, r, seg); if (i) this.ball(key, r * 1.02, ...a, 1, seg);
      if (!this.far && every) { const n = Math.max(1, Math.round(L / every)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, w = 0.035 / L; this.tube(flange, lerp3(a, b, t - w), lerp3(a, b, t - w * 0.08), r * 1.55, seg); this.tube(flange, lerp3(a, b, t + w * 0.08), lerp3(a, b, t + w), r * 1.55, seg); } }
    }
    return this;
  }
  /** A bundle of cables from a to b hung in short swags. */
  swags(a, b, { every = 3, sag = 0.12, n = 3, r = 0.022, key = 'rubber' } = {}) {
    const L = len3(a, b), k = Math.max(1, Math.round(L / every));
    for (let i = 0; i < k; i++) for (let j = 0; j < n; j++) this.rope(key, lerp3(a, b, i / k).map((v, q) => v + (q === 1 ? j * r * 1.4 : 0)), lerp3(a, b, (i + 1) / k).map((v, q) => v + (q === 1 ? j * r * 1.4 : 0)), sag * (1 + j * 0.35), r, 5, 4);
    return this;
  }

  /* ------------------------------------------------ skins and plate */
  /** Corrugated sheet on a wall from a to b (its foot), `h` high, facing left of the way it runs: each sheet lapped over the last, a few loose or gone. */
  sheeting(key, a, b, h, { sheet = 0.9, gone = 0.0, loose = 0.06, t = 0.02 } = {}) {
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / sheet)), turn = Math.atan2(b[0] - a[0], b[2] - a[2]);
    return this.at(a[0], a[1], a[2], turn, () => { for (let i = 0; i < n; i++) { const r = this.r(); if (r < gone) continue; const tilt = r > 1 - loose ? (this.r() - 0.5) * 0.06 : 0; this.box(key, t, h * (1 - (r > 0.9 ? 0.03 : 0)), L / n + 0.05, (i % 2) * 0.012, h / 2, (i + 0.5) * L / n, tilt, 0, 0, 0); } });
  }
  /** A shell of plate round an axis along y: strakes with their rivets, standing on y. */
  drumTank(key, r, h, x, y, z, { seg = 28, rows = 3, roof = 0.3, rail = false, ladder = null } = {}) {
    this.cyl(key, r, r, h, seg, x, y + h / 2, z);
    for (let i = 0; i <= rows; i++) this.ring(key, r + 0.01, 0.03, x, y + 0.03 + (h - 0.06) * i / rows, z, PI / 2, 0, seg, 5);
    if (roof) this.cyl(key, r * 0.12, r + 0.04, roof, seg, x, y + h + roof / 2, z);
    if (!this.far) for (let k = 0; k < 6; k++) { const a = k * PI / 3 + 0.4; this.rivets(key, [x + Math.cos(a) * (r + 0.004), y + 0.1, z + Math.sin(a) * (r + 0.004)], [x + Math.cos(a) * (r + 0.004), y + h - 0.1, z + Math.sin(a) * (r + 0.004)], [Math.cos(a), 0, Math.sin(a)], { step: 0.22, r: 0.02 }); }
    if (rail) { const p = []; for (let k = 0; k <= 16; k++) p.push([x + Math.cos(k * PI / 8) * (r - 0.1), y + h, z + Math.sin(k * PI / 8) * (r - 0.1)]); this.railing('paintYellow', p, { h: 1, step: 3 }); }
    if (ladder !== null) { const c = Math.cos(ladder), s = Math.sin(ladder); this.ladder('darkSteel', [x + c * (r + 0.18), y, z + s * (r + 0.18)], [x + c * (r + 0.18), y + h + 1, z + s * (r + 0.18)], 0.44, 0.022, [-s, 0, c]); }
    return this;
  }
  /** A four-sided hopper: mouth [w, d] at y1 narrowing to [w0, d0] at y0, ribbed. */
  hopper(key, x, z, y0, y1, w, d, w0, d0, { ribs = true, rim = 'darkSteel' } = {}) {
    const R = (hw, hd, y) => [[x - hw, y, z - hd], [x + hw, y, z - hd], [x + hw, y, z + hd], [x - hw, y, z + hd]];
    const a = R(w0 / 2, d0 / 2, y0), b = R(w / 2, d / 2, y1);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.loft(key, [[a[i], a[j]], [b[i], b[j]]], { toward: [(a[i][0] + a[j][0]) / 2 - x, -0.2, (a[i][2] + a[j][2]) / 2 - z] }); this.loft(key, [[a[i], a[j]], [b[i], b[j]]].map(r => r.map(p => [x + (p[0] - x) * 0.985, p[1], z + (p[2] - z) * 0.985])), { toward: [x - (a[i][0] + a[j][0]) / 2, 0.2, z - (a[i][2] + a[j][2]) / 2] }); if (ribs) for (const t of [0.3, 0.65]) this.beam(rim, lerp3(a[i], b[i], t), lerp3(a[j], b[j], t), 0.06, 0.08); this.beam(rim, b[i], b[j], 0.1, 0.14); }
    return this;
  }

  /* ------------------------------------------------ machinery */
  /** A sheave or a flywheel on an axle along x: rim, spokes, hub. */
  wheel(key, r, w, x, y, z, { spokes = 8, rim = 0.09, axis = 'x', groove = true } = {}) {
    return this.turned(x, y, z, 0, axis === 'z' ? PI / 2 : 0, 0, () => this.turned(0, 0, 0, 0, 0, PI / 2, () => {
      const a = r, b = r - rim; this.lathe(key, groove ? [[b, -w / 2], [a, -w / 2], [a, -w * 0.32], [a - rim * 0.5, 0], [a, w * 0.32], [a, w / 2], [b, w / 2], [b, -w / 2]] : [[b, -w / 2], [a, -w / 2], [a, w / 2], [b, w / 2], [b, -w / 2]], 0, 0, 0, Math.max(20, Math.round(r * 22)));
      this.cyl(key, r * 0.14 + 0.03, r * 0.14 + 0.03, w * 1.5, 14, 0, 0, 0); for (let i = 0; i < spokes; i++) { const t = i / spokes * PI * 2; this.tube(key, [Math.cos(t) * r * 0.1, 0, Math.sin(t) * r * 0.1], [Math.cos(t) * (b + 0.01), 0, Math.sin(t) * (b + 0.01)], Math.max(0.018, r * 0.032), 6); }
    }));
  }
  /** An electric motor lying along x on its feet: ribbed body, end bells, terminal box, shaft. */
  motor(key, x, y, z, L = 0.8, r = 0.26, turn = 0) {
    return this.at(x, y, z, turn, () => {
      this.turned(0, r + 0.06, 0, 0, 0, PI / 2, () => { this.cyl(key, r * 0.94, r * 0.94, L * 0.7, 20, 0, 0, 0); for (const s of [-1, 1]) this.lathe(key, s > 0 ? [[r, L * 0.35], [r * 0.98, L * 0.40], [r * 0.6, L * 0.47], [r * 0.2, L * 0.5], [0, L * 0.5]] : [[0, -L * 0.5], [r * 0.2, -L * 0.5], [r * 0.6, -L * 0.47], [r * 0.98, -L * 0.40], [r, -L * 0.35]], 0, 0, 0, 20); for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; this.box(key, 0.05, L * 0.66, 0.012, Math.cos(a) * r * 0.97, 0, Math.sin(a) * r * 0.97, 0, -a, 0, 0); } this.cyl('bright', 0.035, 0.035, L * 0.35, 10, 0, -L * 0.62, 0); });
      this.box(key, L * 0.3, r * 0.5, r * 0.6, 0, r * 2 + 0.1, 0); for (const s of [-1, 1]) this.box(key, L * 0.12, 0.07, r * 2.2, s * L * 0.22, 0.035, 0);
    });
  }
  /** A handwheel valve in a pipe at (x, y, z), its stem up. */
  valve(x, y, z, r = 0.1, wheel = 'paintRed') { this.ball('castIron', r * 1.5, x, y, z, 1, 12); this.cyl('castIron', r * 0.5, r * 0.7, r * 2.4, 10, x, y + r * 1.9, z); this.tube('bright', [x, y + r * 3, z], [x, y + r * 4.6, z], r * 0.16, 6); this.ring(wheel, r * 1.5, r * 0.16, x, y + r * 4.4, z, PI / 2, 0, 18, 6); for (let i = 0; i < 4; i++) { const a = i * PI / 2; this.tube(wheel, [x, y + r * 4.4, z], [x + Math.cos(a) * r * 1.5, y + r * 4.4, z + Math.sin(a) * r * 1.5], r * 0.11, 5); } return this; }
  /** A pressure gauge facing +z. */
  gauge(x, y, z, r = 0.07) { this.cyl('brass', r, r, 0.04, 18, x, y, z, PI / 2); this.cyl('paintWhite', r * 0.86, r * 0.86, 0.006, 18, x, y, z + 0.022, PI / 2); this.box('caseDark', r * 0.08, r * 0.7, 0.004, x + r * 0.15, y + r * 0.2, z + 0.027, 0, 0, -0.6, 0); return this; }
  /** A trough belt from a to b on idlers, `w` wide, its ore on it; the return belt under. */
  belt(a, b, w = 0.9, { ore = 'ore', frame = 'frame', load = 0.12, pulleys = true } = {}) {
    return this.along(a, b, L => {
      const n = Math.max(1, Math.round(L / 1.3)), P = [[-w / 2, 0.12], [-w * 0.24, 0], [w * 0.24, 0], [w / 2, 0.12]];
      this.loft('rubber', [P.map(p => [p[0], p[1], 0]), P.map(p => [p[0], p[1], L])], { toward: [0, 1, 0] }); this.loft('rubber', [P.map(p => [p[0], p[1] - 0.012, 0]), P.map(p => [p[0], p[1] - 0.012, L])], { toward: [0, -1, 0] }); this.box('rubber', w, 0.012, L, 0, -0.42, L / 2, 0, 0, 0, 0);
      if (ore) { const R = []; for (let i = 0; i <= Math.max(2, Math.round(L / 0.5)); i++) { const z = L * i / Math.max(2, Math.round(L / 0.5)), h = load * (0.75 + 0.5 * this.r()); R.push([[-w * 0.33, 0.045, z], [-w * 0.17, h * 0.8, z], [0, h + 0.02, z], [w * 0.17, h * 0.8, z], [w * 0.33, 0.045, z]]); } this.loft(ore, R, { toward: [0, 1, 0] }); }
      for (const s of [-1, 1]) this.box(frame, 0.06, 0.16, L, s * (w / 2 + 0.1), -0.18, L / 2, 0, 0, 0, 0);
      if (!this.far) for (let i = 0; i <= n; i++) { const z = Math.min(L - 0.06, Math.max(0.06, L * i / n)); this.tube('darkSteel', [-w * 0.24, -0.05, z], [w * 0.24, -0.05, z], 0.045, 8); for (const s of [-1, 1]) this.tube('darkSteel', [s * w * 0.25, -0.05, z], [s * (w / 2 + 0.02), 0.08, z], 0.045, 8); this.box(frame, w + 0.14, 0.05, 0.05, 0, -0.14, z, 0, 0, 0, 0); if (i % 2) this.tube('darkSteel', [-w / 2, -0.475, z], [w / 2, -0.475, z], 0.045, 8); }
      if (pulleys) for (const z of [0, L]) this.turned(0, -0.21, z, 0, 0, PI / 2, () => this.cyl('steel', 0.2, 0.2, w + 0.08, 18, 0, 0, 0));
    });
  }
  /** Light rails from a to b on sleepers, `gauge` apart. */
  track(a, b, { gauge = 0.75, sleeper = 'timberDark', step = 0.7, rail = 'bright' } = {}) {
    return this.along(a, b, L => { for (const s of [-1, 1]) { this.box('rusted', 0.075, 0.012, L, s * gauge / 2, 0.106, L / 2, 0, 0, 0, 0); this.box('rusted', 0.018, 0.07, L, s * gauge / 2, 0.145, L / 2, 0, 0, 0, 0); this.box(rail, 0.042, 0.024, L, s * gauge / 2, 0.19, L / 2, 0, 0, 0, 0); } if (sleeper) { const n = Math.round(L / step); for (let i = 0; i < n; i++) this.box(sleeper, gauge + 0.55 + this.r() * 0.1, 0.1, 0.18, (this.r() - 0.5) * 0.05, 0.05, (i + 0.5) * L / n, 0, (this.r() - 0.5) * 0.05, 0); } });
  }
  /** A V-shaped tipping skip on its truck, on rails whose foot is y = 0 and which run along z. */
  skip({ ore = 'ore', key = 'rusted', gauge = 0.75 } = {}) {
    for (const z of [-0.45, 0.45]) { this.tube('darkSteel', [-gauge / 2 - 0.06, 0.38, z], [gauge / 2 + 0.06, 0.38, z], 0.03, 8); for (const s of [-1, 1]) { this.turned(s * gauge / 2, 0.38, z, 0, 0, PI / 2, () => { this.cyl('castIron', 0.17, 0.17, 0.06, 18, 0, 0, 0); this.cyl('castIron', 0.2, 0.2, 0.016, 18, 0, s * 0.036, 0); }); this.box('castIron', 0.07, 0.14, 0.16, s * (gauge / 2 + 0.09), 0.38, z); } }
    for (const s of [-1, 1]) this.box('darkSteel', 0.07, 0.12, 1.7, s * (gauge / 2 + 0.09), 0.5, 0); for (const s of [-1, 1]) { this.box('darkSteel', gauge + 0.25, 0.12, 0.07, 0, 0.5, s * 0.82); this.box('darkSteel', 0.22, 0.2, 0.12, 0, 0.5, s * 0.92); this.beam('darkSteel', [-0.3, 0.55, s * 0.72], [0, 0.95, s * 0.72], 0.06, 0.05); this.beam('darkSteel', [0.3, 0.55, s * 0.72], [0, 0.95, s * 0.72], 0.06, 0.05); }
    const P = [[-0.72, 1.45], [-0.5, 1.0], [-0.16, 0.66], [0.16, 0.66], [0.5, 1.0], [0.72, 1.45]];
    this.loft(key, [P.map(p => [p[0], p[1], -0.68]), P.map(p => [p[0], p[1], 0.68])], { toward: [0, -1, 0] }); this.loft(key, [P.map(p => [p[0] * 0.97, p[1] + 0.01, -0.67]), P.map(p => [p[0] * 0.97, p[1] + 0.01, 0.67])], { toward: [0, 1, 0] });
    for (const s of [-1, 1]) { this.prism(key, P, 0.02, g => g.translate(0, 0, s * 0.68 - 0.01)); this.tube(key, [-0.72, 1.45, s * 0.68], [0.72, 1.45, s * 0.68], 0.025, 6); this.tube(key, [s * 0.72, 1.45, -0.68], [s * 0.72, 1.45, 0.68], 0.025, 6); this.box(key, 0.05, 0.05, 1.3, s * 0.62, 1.2, 0); }
    if (ore) this.heap(ore, 0.62, 0.62, 0.32, 0, 1.32, 0, { rings: 5, seg: 14 });
    return this;
  }
  /** A chain hanging from a to b, as links seen from a little way off. */
  chain(key, a, b, r = 0.03) { const L = len3(a, b), n = Math.max(1, Math.round(L / (r * 3.4))); for (let i = 0; i < n; i++) { const p = lerp3(a, b, (i + 0.5) / n); this.ring(key, r * 1.35, r * 0.42, ...p, 0, i % 2 ? PI / 2 : 0, 8, 4); } return this; }
  /** A lifting hook under (x, y, z): its block with two sheaves and the hook. */
  hook(x, y, z, s = 1) { this.box('paintYellow', 0.34 * s, 0.5 * s, 0.26 * s, x, y - 0.3 * s, z); for (const k of [-1, 1]) this.turned(x + k * 0.1 * s, y - 0.18 * s, z, 0, 0, PI / 2, () => this.cyl('darkSteel', 0.2 * s, 0.2 * s, 0.05 * s, 18, 0, 0, 0)); this.cyl('darkSteel', 0.05 * s, 0.05 * s, 0.18 * s, 10, x, y - 0.62 * s, z); const g = new THREE.TorusGeometry(0.15 * s, 0.042 * s, 8, 18, PI * 1.45); g.rotateZ(PI * 0.80); g.translate(x, y - 0.85 * s, z); this.add('darkSteel', g); return this; }

  /* ------------------------------------------------ scanned things */
  /** A scanned thing stood at (x, y, z); `tilt` lays it over [rx, rz]; `scale` a number or three. */
  put(name, x, y, z, turn = 0, { scale = 1, tilt = null, key = null, cell = 0 } = {}) {
    const g = pieceGeometry(name, cell); if (Array.isArray(scale)) g.scale(...scale); else if (scale !== 1) g.scale(scale, scale, scale);
    if (tilt) { g.rotateX(tilt[0]).rotateZ(tilt[1]); g.computeBoundingBox(); g.translate(0, -g.boundingBox.min.y, 0); }
    if (turn) g.rotateY(turn); g.translate(x, y, z); return this.add(key || setOf(name), g);
  }
  /** A drum standing at (x, y, z), or lying along x (`lying`), in a coat of paint. */
  drum(key, x, y, z, { lying = false, turn = 0 } = {}) {
    const r = 0.29, h = 0.88, pr = [[0, -h / 2 + 0.03], [r - 0.03, -h / 2 + 0.03], [r - 0.02, -h / 2], [r + 0.008, -h / 2], [r, -h / 2 + 0.03], [r, -0.165], [r + 0.013, -0.145], [r, -0.125], [r, 0.125], [r + 0.013, 0.145], [r, 0.165], [r, h / 2 - 0.03], [r + 0.008, h / 2], [r - 0.02, h / 2], [r - 0.03, h / 2 - 0.03], [0, h / 2 - 0.03]];
    return lying ? this.turned(x, y + r + 0.013, z, 0, turn, PI / 2, () => { this.lathe(key, pr, 0, 0, 0, 18); this.cyl('darkSteel', 0.035, 0.035, 0.02, 8, 0.18, h / 2 - 0.022, 0); }) : this.at(x, y + h / 2, z, turn, () => { this.lathe(key, pr, 0, 0, 0, 18); this.cyl('darkSteel', 0.035, 0.035, 0.02, 8, 0.18, h / 2 - 0.022, 0); });
  }
  /* ------------------------------------------------ buildings */
  /**
   * A shed of corrugated sheet on a steel frame: `L` long along x, `D` deep, eaves at `H`, ridge `rise` over them, on a concrete base that goes `down` below y.
   * `win` is the pitch of its window bays, on the sides named (0 +z, 1 -z); `monitor` is how much of the ridge carries a lantern roof; `open` leaves an end (-1, 1) without its wall below that height.
   */
  shed(x, y, z, turn, L, D, H, rise, { wall = 'sheet', roof = 'sheetRust', down = 4, win = 3.4, sides = [0, 1], winW = 2.0, winH = 1.5, winY = 0.6, monitor = 0.6, open = {}, rows = 1, ends = true } = {}) {
    return this.at(x, y, z, turn, () => {
      this.foot('concrete', L + 0.5, down + 0.35, D + 0.5, 0, 0.35 - (down + 0.35) / 2, 0, 0, 0, 0, 0.04);
      for (const s of [-1, 1]) {
        this.sheeting(wall, [-L / 2, 0.35, s * D / 2], [L / 2, 0.35, s * D / 2], H - 0.35, { loose: 0.05 });
        const o = open[s] || 0; this.sheeting(wall, [s * L / 2, 0.35 + o, -D / 2], [s * L / 2, 0.35 + o, D / 2], H - 0.35 - o, { loose: 0.05 }); this.gable(wall, D, rise, H, s * L / 2, 0.05);
        for (const e of [-1, 1]) this.box('darkSteel', 0.16, H, 0.16, e * L / 2, H / 2, s * D / 2, 0, 0, 0, 0);
        for (const k of [0.33, 0.97]) this.box('darkSteel', L + 0.1, 0.1, 0.07, 0, H * k, s * (D / 2 + 0.045), 0, 0, 0, 0);
      }
      const n = Math.max(1, Math.round((L - 1) / win)), pitch = (L - 1) / n;
      for (const k of sides) this.at(0, 0, k ? -D / 2 - 0.03 : D / 2 + 0.03, k ? PI : 0, () => { for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { if (this.r() < 0.08) continue; this.window(-L / 2 + 0.5 + (i + 0.5) * pitch, H * (rows > 1 ? (r + 0.62) / rows : winY), winW, winH, { bars: [4, 3], sill: null }); } });
      if (ends) for (const s of [-1, 1]) if (!open[s]) this.at(s * (L / 2 + 0.03), 0, 0, s * PI / 2, () => { this.window(0, H + rise * 0.28, Math.min(1.6, D * 0.2), rise * 0.34, { bars: [3, 2], sill: null }); for (const q of [-1, 1]) if (D > 8) this.window(q * D * 0.27, H * winY, winW, winH, { bars: [4, 3], sill: null }); });
      this.roof(roof, L, D, H, rise, { over: 0.4, thick: 0.07 });
      if (monitor) { const m = L * monitor, y1 = H + rise - 0.25; for (const s of [-1, 1]) { this.box(wall, m, 0.95, 0.05, 0, y1 + 0.4, s * 0.85, 0, 0, 0, 0); for (let i = 0; i < 5; i++) this.box('darkSteel', m - 0.2, 0.03, 0.12, 0, y1 + 0.15 + i * 0.16, s * 0.92, s * 0.6, 0, 0, 0); this.box(wall, 0.05, 1.0, 1.7, s * m / 2, y1 + 0.4, 0, 0, 0, 0, 0); } this.at(0, 0, 0, 0, () => this.roof(roof, m, 1.7, y1 + 0.9, 0.45, { over: 0.25, thick: 0.05, gutter: false })); }
    });
  }
  /** A wide door in a wall that faces +z at z = 0, standing on y: ledged leaves on a rail, one a little open. */
  bigDoor(x, y, w, h, key = 'timberDark') { this.box('caseDark', w, h, 0.03, x, y + h / 2, 0.01, 0, 0, 0, 0); for (const s of [-1, 1]) { const o = s > 0 ? w * 0.22 : 0; for (let i = 0; i < 6; i++) this.box(key, w / 12 - 0.01, h - 0.06, 0.05, x + s * (w / 24 + i * w / 12) + o, y + h / 2, 0.09, 0, 0, 0, 0); for (const k of [0.15, 0.85]) this.box('darkSteel', w / 2 - 0.06, 0.12, 0.03, x + s * w / 4 + o, y + h * k, 0.13, 0, 0, 0, 0); } this.box('darkSteel', w * 1.6, 0.12, 0.12, x + w * 0.1, y + h + 0.05, 0.08, 0, 0, 0, 0); return this; }
  /** A steel chimney at (x, y, z) in flanged lengths, its ladder, a cap and three guys. */
  chimney(x, y, z, r, h, { key = 'girder', guys = 9, foot = null } = {}) {
    this.foot('concrete', r * 3.6, 2.4, r * 3.6, x, y - 0.9, z); this.cyl(key, r, r * 1.12, h, 20, x, y + 0.3 + h / 2, z); for (let i = 1; i <= Math.round(h / 3); i++) this.ring('darkSteel', r * 1.08, 0.04, x, y + i * 3, z, PI / 2, 0, 20, 5); this.lathe(key, [[r, h - 0.1], [r * 1.25, h + 0.1], [r * 1.25, h + 0.3], [r * 0.92, h + 0.3], [r * 0.9, h - 1]], x, y + 0.3, z, 20);
    this.ladder('darkSteel', [x, y + 0.6, z + r * 1.12 + 0.18], [x, y + h, z + r + 0.18], 0.4, 0.02); if (guys) for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4, X = x + Math.cos(a) * guys, Z = z + Math.sin(a) * guys, Y = foot ? foot(X, Z) : y; this.tube('darkSteel', [x, y + h * 0.78, z], [X, Y + 0.3, Z], 0.016, 4); this.foot('concrete', 0.7, 1.0, 0.7, X, Y - 0.1, Z); }
    return this;
  }
  /** A bent under something at `top`: two splayed legs from the ground, a cap, ties and crosses. It stands across the way `turn` looks. */
  bent(key, x, z, top, w, foot, { turn = 0, splay = 0.14, s = 0.24, deep = 2.2 } = {}) {
    const c = Math.cos(turn), q = Math.sin(turn), at = (o, y) => [x + c * o, y, z - q * o], g = Math.min(foot(x, z), ...[-1, 1].map(k => foot(x + c * k * w, z - q * k * w))), H = top - g, W = w / 2 + H * splay;
    for (const k of [-1, 1]) { this.iBeam(key, at(k * W, g + 0.1), at(k * w / 2, top - 0.2), s, s * 0.85); this.foot('concrete', 0.9, deep + 0.45, 0.9, ...at(k * W, g + 0.35 - (deep + 0.45) / 2), 0, turn, 0); }
    this.iBeam(key, at(-w / 2 - 0.4, top - 0.14), at(w / 2 + 0.4, top - 0.14), 0.28, 0.22); const n = Math.max(1, Math.round(H / 3.4)), o = i => W + (w / 2 - W) * i / n, y = i => g + 0.5 + (H - 0.9) * i / n;
    for (let i = 0; i < n; i++) { this.angle(key, at(-o(i), y(i)), at(o(i + 1), y(i + 1)), 0.1); this.angle(key, at(o(i), y(i)), at(-o(i + 1), y(i + 1)), 0.1); if (i) this.angle(key, at(-o(i), y(i)), at(o(i), y(i)), 0.1); } return this;
  }
  /** The forge's lamp, in the near-white of a mercury lamp a little warmed. */
  lamp(group, x, y, z, o = {}) { super.lamp(group, x, y, z, o); group.children.at(-1).userData.lamp.color = 0xffcf9a; return this; }
  /** A roof with no snow on it. */
  roof(key, len, depth, y, rise, o = {}) { return super.roof(key, len, depth, y, rise, { snow: 0, ice: 0, barge: 'darkSteel', ...o }); }
  window(x, y, w, h, o = {}) { return super.window(x, y, w, h, { snow: false, sill: null, ...o }); }
}

/** One structure of its own, in the world's frame (`mirrowen/forge.js` `structure`, with this forge). */
export function structure(ctx, name, build, { phys = null, shadow = true, seed = 1, colliders = [], far = false, own = false } = {}) {
  const g = new THREE.Group(); g.name = name;
  if (phys) g.userData.phys = phys;
  if (phys === 'ambient' || own) g.userData.noMerge = true;
  g.userData.colliders = colliders;
  const F = new Works(ctx, seed); F.far = far; if (!phys) { F.sink = new Works(ctx, seed + 3); F.sink.far = far; }
  build(F, g);
  F.finish(g, name, { phys, shadow });
  if (F.sink) F.sink.finish(g, `${name}-base`, { phys: 'ground', shadow });
  return g;
}
/** A moving part: its own group, its materials laid by its own uvs (`dressMovers`). `mover` says how it moves (`lodestone.js` collectMovers). */
export function moving(ctx, name, build, mover, { seed = 3, shadow = true, phys = 'ambient' } = {}) {
  const g = structure(ctx, name, build, { seed, shadow, phys, own: true }); g.userData.mover = mover; return g;
}
