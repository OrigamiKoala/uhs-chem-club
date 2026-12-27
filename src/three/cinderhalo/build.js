/**
 * cinderhalo/build.js — The verbs Cinder Halo's works are built with: Lodestone's (`lodestone/build.js`: rolled sections, trusses, gratings, stairs, flanged pipe,
 * sheet walls, tanks) with this world's scanned things, and what a nuclear works needs over them: broken concrete with its bars, studs round a flange, casks,
 * lagged pipe, chain-link, freight containers. Quicklight's plant parts (`quicklight/parts.js`) work on the same forge.
 */

import * as THREE from 'three';
import { Works, lerp3, PI } from '../lodestone/build.js';
import { pieceGeometry, BARE } from './pictures.js';

export { lerp3, PI };
export * as Q from '../quicklight/parts.js';

export class Plant extends Works {
  /** A bolt's edge is not worth a bevel, nor is anything a hundred metres off. */
  cyl(key, rt, rb, h, seg, x, y, z, rx = 0, ry = 0, rz = 0, bevel = 0.02) { const r = Math.max(rt, rb); return super.cyl(key, rt, rb, h, this.far && r < 0.6 ? Math.min(seg, 9) : seg, x, y, z, rx, ry, rz, this.far || r < 0.075 ? 0 : bevel); }
  box(key, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0, c = undefined) { return super.box(key, sx, sy, sz, x, y, z, rx, ry, rz, this.far || Math.max(sx, sy, sz) < 0.06 ? 0 : c); }
  /** A scanned thing stood at (x, y, z); `tilt` lays it over [rx, rz]; `scale` a number or three. A bare shape wears `key`. */
  put(name, x, y, z, turn = 0, { scale = 1, tilt = null, key = null, cell = 0 } = {}) {
    const g = pieceGeometry(name, cell); if (Array.isArray(scale)) g.scale(...scale); else if (scale !== 1) g.scale(scale, scale, scale);
    if (name === 'tyre' && !tilt) tilt = [PI / 2, 0]; // a tyre put down lies flat
    if (tilt) { g.rotateX(tilt[0]).rotateZ(tilt[1]); g.computeBoundingBox(); g.translate(0, -g.boundingBox.min.y, 0); }
    if (turn) g.rotateY(turn); g.translate(x, y, z); return this.add(BARE.has(name) ? key || 'stone' : 'props', g);
  }
  /** Studs with their nuts, `n` of them on a circle of radius `r` lying level at y. */
  studs(key, r, n, x, y, z, { s = 0.05, h = 0.28 } = {}) { for (let i = 0; i < n; i++) { const a = i / n * PI * 2, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; this.cyl(key, s * 0.6, s * 0.6, h, 6, X, y + h / 2, Z); this.cyl(key, s, s, s * 1.2, 6, X, y + s * 0.6, Z); } return this; }
  /** Bars standing out of a break along a -> b, bent every way: `n` of them, up to `h` long, leaning out along `out`. */
  bars(a, b, n, { h = 0.9, r = 0.014, out = [0, 0, 0], up = [0, 1, 0], key = 'rusted' } = {}) {
    for (let i = 0; i < n; i++) {
      const p = lerp3(a, b, (i + 0.25 + this.r() * 0.5) / n), L = h * (0.35 + this.r() * 0.65), j = () => (this.r() - 0.5) * L * 0.55;
      const q = [p[0] + up[0] * L * 0.55 + out[0] * L * 0.15 + j() * 0.4, p[1] + up[1] * L * 0.55 + out[1] * L * 0.15 + j() * 0.3, p[2] + up[2] * L * 0.55 + out[2] * L * 0.15 + j() * 0.4];
      this.tube(key, p, q, r, 5); this.tube(key, q, [q[0] + up[0] * L * 0.4 + out[0] * L * 0.4 + j(), q[1] + up[1] * L * 0.4 + out[1] * L * 0.4 + j() * 0.6, q[2] + up[2] * L * 0.4 + out[2] * L * 0.4 + j()], r, 5);
    }
    return this;
  }
  /** Rubble: `n` lumps from `lo` to `hi` metres in a heap of radius `rad`, their broken faces out. */
  rubble(x, y, z, rad, n, { lo = 0.12, hi = 0.7, key = 'spall', foot = null } = {}) {
    for (let i = 0; i < n; i++) { const a = this.r() * PI * 2, q = Math.sqrt(this.r()) * rad, s = lo + (hi - lo) * this.r() ** 2.4, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; this.put(['ra', 'rb', 'rc', 'rd'][Math.floor(this.r() * 4)], X, (foot ? foot(X, Z) : y) - s * 0.12, Z, this.r() * 6.3, { key, scale: [s * 0.42, s * (0.28 + this.r() * 0.2), s * 0.42], cell: 0.18 }); }
    return this;
  }
  /** A lagged pipe through `pts`, radius `r` over the jacket: bands at the joints. */
  lagged(pts, r, { key = 'jacket', step = 2.4 } = {}) {
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); this.tube(key, a, b, r, 16); const n = Math.floor(L / step); this.along(a, b, () => { for (let k = 1; k < n + 1; k++) if (k * step < L - 0.1) this.ring(key, r + 0.004, 0.014, 0, 0, k * step, 0, 0, 18, 5); }); if (i) this.ball(key, r * 1.03, ...a, 14, 10); }
    return this;
  }
  /** Chain-link on posts through ground points [x, z]; `foot` gives the ground. Three strands of wire lean out over it. */
  fence(pts, foot, { h = 2.4, step = 3, out = 1, cant = true } = {}) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / step)), nx = -(bz - az) / L * out, nz = (bx - ax) / L * out;
      const P = k => { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; return [x, foot(x, z), z]; }, top = p => [p[0] + nx * 0.32, p[1] + h + 0.36, p[2] + nz * 0.32];
      for (let k = 0; k <= n; k++) { if (k === n && i < pts.length - 2) continue; const p = P(k); this.tube('galv', [p[0], p[1] - 0.4, p[2]], [p[0], p[1] + h, p[2]], 0.03, 7); if (cant) this.tube('galv', [p[0], p[1] + h - 0.02, p[2]], top(p), 0.018, 5); this.sunk('cyl', 'concreteDark', 0.14, 0.14, 0.5, 8, p[0], p[1] - 0.2, p[2]); }
      for (let k = 0; k < n; k++) {
        const p = P(k), q = P(k + 1), y0 = 0.05, g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute([p[0], p[1] + y0, p[2], q[0], q[1] + y0, q[2], q[0], q[1] + h, q[2], p[0], p[1] + h, p[2]], 3));
        const w = L / n / 2; g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, w, 0, w, h / 2, 0, h / 2], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); this.add('fence', g);
        this.tube('galv', [p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], 0.022, 6);
        if (cant) { const a = top(p), b = top(q); for (const t of [0.34, 0.68, 1]) this.rope('darkSteel', lerp3([p[0], p[1] + h, p[2]], a, t), lerp3([q[0], q[1] + h, q[2]], b, t), 0.02, 0.006); }
      }
    }
    return this;
  }
  /** A freight container standing on y at (x, z), `L` long along x: corrugated sides, corner castings, its doors at +x. `open` swings a leaf. */
  container(key, x, y, z, turn = 0, { L = 6.06, open = 0 } = {}) {
    const W = 2.44, H = 2.59;
    return this.at(x, y, z, turn, () => {
      for (const s of [-1, 1]) { this.box(key, L - 0.2, H - 0.3, 0.05, 0, H / 2, s * (W / 2 - 0.06), 0, 0, 0, 0); const n = Math.round(L / 0.28); for (let i = 0; i < n; i++) this.box(key, 0.13, H - 0.34, 0.05, -L / 2 + 0.2 + (i + 0.5) * (L - 0.4) / n, H / 2, s * (W / 2 - 0.025), 0, 0, 0, 0.018); for (const yy of [0.1, H - 0.07]) this.box(key, L, 0.15, 0.1, 0, yy, s * (W / 2 - 0.05), 0, 0, 0, 0); }
      this.box(key, L - 0.1, 0.06, W - 0.1, 0, H - 0.06, 0, 0, 0, 0, 0); this.box('darkSteel', L - 0.1, 0.1, W - 0.12, 0, 0.12, 0, 0, 0, 0, 0); this.box(key, 0.06, H - 0.2, W - 0.1, -L / 2 + 0.05, H / 2, 0, 0, 0, 0, 0); for (let i = 0; i < 7; i++) this.box(key, 0.05, H - 0.34, 0.16, -L / 2 + 0.02, H / 2, -W / 2 + 0.25 + i * (W - 0.5) / 6, 0, 0, 0, 0.018);
      for (const a of [-1, 1]) for (const b of [-1, 1]) { this.box(key, 0.14, H, 0.12, a * (L / 2 - 0.07), H / 2, b * (W / 2 - 0.06), 0, 0, 0, 0); for (const yy of [0.06, H - 0.055]) this.box('darkSteel', 0.18, 0.12, 0.16, a * (L / 2 - 0.085), yy, b * (W / 2 - 0.075), 0, 0, 0, 0.012); }
      for (const s of [-1, 1]) this.at(L / 2 - 0.05, 0, s * (W / 2 - 0.12), s > 0 ? open : 0, () => { const w = W / 2 - 0.14; this.box(key, 0.05, H - 0.3, w, 0, H / 2, -s * w / 2, 0, 0, 0, 0); for (const q of [0.28, 0.72]) { this.tube('galv', [0.06, 0.16, -s * w * q], [0.06, H - 0.16, -s * w * q], 0.017, 7); this.box('galv', 0.03, 0.05, 0.4, 0.075, 1.05, -s * w * q, 0, 0, 0, 0); for (const yy of [0.35, 1.3, 2.2]) this.box('darkSteel', 0.05, 0.07, 0.1, 0.045, yy, -s * w * q, 0, 0, 0, 0); } for (const yy of [0.4, 1.0, 1.6, 2.2]) this.box('darkSteel', 0.05, 0.12, 0.08, 0.02, yy, s * 0.02, 0, 0, 0, 0); });
    });
  }
  /** A vented storage cask: `r` across its half, `h` high, air slots at its foot and shoulder, a bolted lid. */
  cask(x, y, z, r = 1.0, h = 3.6, turn = 0, { key = 'caskShell' } = {}) {
    return this.at(x, y, z, turn, () => {
      this.lathe(key, [[0, 0], [r - 0.03, 0], [r, 0.03], [r, h - 0.12], [r - 0.12, h], [0, h]], 0, 0, 0, 36); this.lathe('steel', [[0, h], [r * 0.74, h], [r * 0.74, h + 0.09], [r * 0.7, h + 0.12], [0, h + 0.12]], 0, 0, 0, 30); this.studs('darkSteel', r * 0.64, 10, 0, h + 0.12, 0, { s: 0.035, h: 0.07 });
      for (let i = 0; i < 4; i++) this.at(0, 0, 0, i * PI / 2 + 0.4, () => { this.box('caseDark', 0.42, 0.2, 0.05, 0, 0.18, r - 0.012, 0, 0, 0, 0); this.box('steel', 0.52, 0.03, 0.07, 0, 0.295, r - 0.01, 0, 0, 0, 0); for (let k = -1; k <= 1; k++) this.box('steel', 0.02, 0.2, 0.04, k * 0.13, 0.18, r + 0.012, 0, 0, 0, 0); this.box('caseDark', 0.42, 0.13, 0.05, 0, h - 0.42, r - 0.012, 0, 0, 0, 0); this.box('steel', 0.52, 0.03, 0.08, 0, h - 0.335, r, 0, 0, 0, 0); });
      for (const s of [-1, 1]) this.turned(s * (r + 0.05), h * 0.62, 0, 0, 0, PI / 2, () => { this.cyl('steel', 0.1, 0.1, 0.14, 14, 0, 0, 0); this.cyl('steel', 0.14, 0.14, 0.03, 14, 0, -s * 0.07, 0); });
    });
  }
}

/** One structure of its own, in the world's frame: what stands on the ground, with its foundation as the ground's (`lodestone/build.js` `structure`, with this forge). */
export function structure(ctx, name, build, { phys = null, shadow = true, seed = 1, colliders = [], far = false, own = false } = {}) {
  const g = new THREE.Group(); g.name = name;
  if (phys) g.userData.phys = phys;
  if (phys === 'ambient' || own) g.userData.noMerge = true;
  if (far) g.userData.distant = true;
  g.userData.colliders = colliders;
  const F = new Plant(ctx, seed); F.far = far; if (!phys) { F.sink = new Plant(ctx, seed + 3); F.sink.far = far; }
  build(F, g);
  F.finish(g, name, { phys, shadow });
  if (F.sink) F.sink.finish(g, `${name}-base`, { phys: 'ground', shadow });
  return g;
}
/** A moving part: its own group, its materials laid by its own uvs (`dressMovers`). `mover` says how it moves. */
export function moving(ctx, name, build, mover, { seed = 3, shadow = true, phys = 'ambient' } = {}) {
  const g = structure(ctx, name, build, { seed, shadow, phys, own: true }); g.userData.mover = mover; return g;
}
/** A box collider over x0..x1, z0..z1 in the world. */
export const rect = (x0, x1, z0, z1) => ({ minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1) });
