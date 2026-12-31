/**
 * event-kit.js — what the opening scenes' events (`events.js`) are built from: sheets that spread over the ground,
 * things that fly apart and lie where they land, smoke and spray, and parts that move.
 *
 * Everything here is a function of how far the event has got (`p`, 0 before to 1 done) and, for smoke and liquid, the
 * clock `t`. Nothing keeps a state of its own, so an event can be shown at any moment of itself: before, half way, or
 * long after, which is how it stands in the world until its quest is solved.
 *
 * Everything is built with the world and warmed with it. A part that is not there yet is a point too small to see, or
 * clear, never hidden: a hidden one would build its shader on the frame it came.
 */
import * as THREE from 'three';
import { PointSprites } from '../gpu/points.js';
import { mergeStatic } from '../materials/pbr-kit.js';
import { movingPart } from './props.js';

const TURN = Math.PI * 2;
export const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
/** How far through the part of the event from `a` to `b` it is, eased at both ends. */
export const seg = (p, a, b) => { const k = clamp01((p - a) / (b - a)); return k * k * (3 - 2 * k); };
export const lerp = (a, b, k) => a + (b - a) * k;
/** The same number every time for the same seed. */
export const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const TINY = 0.0001;
/** Smooth noise over a plane, 0 to 1. */
export const noise2 = (x, z) => {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (p, q) => rnd(p * 1.31 + q * 57.7);
  return lerp(lerp(h(i, j), h(i + 1, j), a), lerp(h(i, j + 1), h(i + 1, j + 1), a), b);
};

/**
 * A filled sack lying along x: slack cloth over grain, pinched flat into a stitched seam at each end. `hx, hy, hz` are its
 * half sizes; `n` picks one of many. Coloured by the vertex (grubby in the folds), for the `sacking` material.
 */
export function sackGeo(hx = 0.4, hy = 0.18, hz = 0.27, n = 1) {
  const U = 34, W = 26, pos = [], col = [], uv = [], idx = [];
  const sq = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  for (let i = 0; i <= U; i++) for (let j = 0; j <= W; j++) {
    const t = i / U * 2 - 1, a = j / W * TURN, end = Math.abs(t), full = Math.max(0, 1 - ((end - 0.0) / 0.9) ** 5), seam = end > 0.9;
    const y0 = sq(Math.sin(a), 0.72), z0 = sq(Math.cos(a), 0.62);
    // The cloth gathers toward the seams: creases run in from the ends and die out over the belly.
    const crease = 0.09 * Math.max(0, end - 0.35) * Math.sin(a * 7 + n * 1.7 + t * 2), lump = 0.13 * (noise2(t * 2.6 + n * 9.1, Math.cos(a) * 1.6 + n) - 0.5) + 0.07 * (noise2(t * 6 + n, a * 2) - 0.5) * (j % W ? 1 : 0);
    const thickY = seam ? 0.05 : lerp(0.05, 1, Math.sqrt(full)), wideZ = lerp(0.86, 1, Math.min(1, full * 1.3)) + (seam ? 0.03 : 0);
    const k = 1 + (seam ? 0 : lump + crease), flop = -0.16 * hy * (end > 0.8 ? (end - 0.8) / 0.2 : 0);
    // It settles: the underside is flatter than the top.
    pos.push(t * hx * (1 + 0.03 * Math.sin(a * 2 + n)), y0 * hy * thickY * k * (y0 < 0 ? 0.86 : 1) + flop, z0 * hz * wideZ * k);
    const g = clamp01(0.74 + 0.5 * lump * 4 + crease * 5 - (y0 < -0.3 ? 0.16 : 0) - (seam ? 0.12 : 0)) * (0.86 + 0.14 * rnd(i * 3 + j * 7 + n));
    col.push(g, g, g); uv.push(i / U, j / W);
    if (i < U && j < W) { const p = i * (W + 1) + j, q = p + W + 1; idx.push(p, p + 1, q, q, p + 1, q + 1); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // The first and last points round it are the same place: one normal for both, or a line shows along the side.
  const N = geo.attributes.normal;
  for (let i = 0; i <= U; i++) { const p = i * (W + 1), q = p + W, v = new THREE.Vector3(N.getX(p) + N.getX(q), N.getY(p) + N.getY(q), N.getZ(p) + N.getZ(q)).normalize(); N.setXYZ(p, v.x, v.y, v.z); N.setXYZ(q, v.x, v.y, v.z); }
  return geo;
}
/** Jute, darker where the geometry says so. */
export const sacking = kit => kit.mat('sacking', () => new THREE.MeshStandardMaterial({ color: 0xc0a878, vertexColors: true, roughness: 0.97, metalness: 0, side: THREE.DoubleSide }));

/** One event being built: its group, its ground, and the things that change as it goes. */
export class Build {
  constructor(kit, ground = () => 0) {
    this.kit = kit;
    this.ground = ground;      // local x, z -> local height of the ground there
    this.group = new THREE.Group();
    this.steps = [];           // (p, t, run) => void
    this.movers = [];
  }

  on(fn) { this.steps.push(fn); return this; }

  mesh(geo, mat, at = [0, 0, 0], rot = null, parent = this.group) {
    const m = new THREE.Mesh(this.kit.own(geo), mat);
    m.position.set(...at);
    if (rot) m.rotation.set(...rot);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  box(mat, [w, h, d], at, rot, parent) { return this.mesh(new THREE.BoxGeometry(w, h, d), mat, at, rot, parent); }
  cyl(mat, [a, b, h, n = 18], at, rot, parent) { return this.mesh(new THREE.CylinderGeometry(a, b, h, n), mat, at, rot, parent); }
  tube(mat, pts, r, parent) { return this.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), pts.length * 6, r, 7), mat, [0, 0, 0], null, parent); }
  lathe(mat, prof, at, rot, parent, n = 28) { return this.mesh(new THREE.LatheGeometry(prof.map(q => new THREE.Vector2(...q)), n), mat, at, rot, parent); }

  /** A group that moves: kept out of the bake, and casting no shadow, so the sun's shadow map can rest. */
  mover(at = [0, 0, 0]) {
    const g = new THREE.Group();
    g.position.set(...at);
    g.userData.noMerge = true;
    this.group.add(g);
    this.movers.push(g);
    return g;
  }

  /**
   * What has come down and lies on the ground darkens it underneath. It casts no shadow of its own (see `mover`), and
   * without this it seems to hang a hand above the floor: one soft patch under each, there as the thing settles.
   */
  shade() {
    const run = p => { for (const s of this.steps) s(p, 0, null); }, box = new THREE.Box3(), at = [];
    run(1);
    for (const g of this.movers) {
      if (g.scale.x < 0.5) continue;
      g.updateMatrixWorld(true); box.setFromObject(g); if (box.isEmpty()) continue;
      const x = (box.min.x + box.max.x) / 2, z = (box.min.z + box.max.z) / 2, w = box.max.x - box.min.x, d = box.max.z - box.min.z, y = this.ground(x, z), gap = box.min.y - y;
      g.userData.gap = gap;
      if (gap > 0.15 || gap < -0.6 || Math.max(w, d) > 2.6) continue;
      const e = 0.2, n = new THREE.Vector3(this.ground(x - e, z) - this.ground(x + e, z), 2 * e, this.ground(x, z - e) - this.ground(x, z + e)).normalize();
      at.push({ g, end: g.position.clone(), p: new THREE.Vector3(x, y + 0.025, z), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n), s: new THREE.Vector3(w * 1.5 + 0.16, 1, d * 1.5 + 0.16) });
    }
    run(0);
    if (!at.length) return;
    const geo = this.kit.own(new THREE.PlaneGeometry(1, 1)); geo.rotateX(-Math.PI / 2);
    const im = movingPart(new THREE.InstancedMesh(geo, this.kit.own(new THREE.MeshBasicMaterial({ color: 0x000000, map: this.kit.puffTexture(), transparent: true, opacity: 0.8, depthWrite: false })), at.length));
    im.userData.contact = true; im.receiveShadow = false; im.frustumCulled = false; this.group.add(im);
    const M = new THREE.Matrix4(), S = new THREE.Vector3(); let was = -1;
    this.on(p => { if (p === was) return; was = p; at.forEach((a, i) => im.setMatrixAt(i, M.compose(a.p, a.q, S.copy(a.s).multiplyScalar(Math.max(TINY, 1 - a.g.position.distanceTo(a.end) / 0.5))))); im.instanceMatrix.needsUpdate = true; });
  }

  /** Once a mover's parts are in: one mesh a material (parts that move on their own stay apart), and no shadows from them. */
  still(g) {
    g.userData.noMerge = false;
    mergeStatic(g, { keep: ['color'] });
    g.userData.noMerge = true;
    g.traverse(o => { if (o.isMesh) movingPart(o); });
    return g;
  }

  own(params) { return this.kit.own(new THREE.MeshStandardMaterial(params)); }

  /**
   * A sheet that spreads out from a point with a ragged edge: ice, a spill, frost, soot. `set(k)` is how far it has
   * got. It lies on the ground it was built over, thicker inside than at its rim.
   */
  sheet({ r, color = 0xffffff, tint = color, rough = 0.5, metal = 0, opacity = 1, thick = 0.03, at = [0, 0], seed = 1, rag = 0.28, squash = 1, level = null, grain = 0.5, wet = false, clear = false, soft = false }) {
    const S = 72, R = 20, n = S * R + 1, N = wet || soft ? 4 : 3;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * N), idx = [];
    // Spilt liquid is seen through: it darkens the ground it lies on, and thins away at its edge. A clear one only darkens it.
    if (wet) opacity = clear ? 0.5 : 0.8;
    // What lies dry on the ground (`soft`: soot, dust, snow, frost) has no edge: it thins out to nothing over that share of its width.
    if (soft === true) soft = 0.55;
    const A = new THREE.Color(clear ? 0x33424a : color), B = new THREE.Color(clear ? 0x435159 : tint), c = new THREE.Color();
    if (wet && !clear) { A.multiplyScalar(0.62); B.multiplyScalar(0.44); }
    const reach = Array.from({ length: S }, (_, j) => {
      const a = j / S * Math.PI * 2;
      return r * (1 - rag * (0.5 + 0.28 * Math.sin(a * 3 + seed * 2.1) + 0.16 * Math.sin(a * 7 + seed * 5.3) + 0.12 * Math.sin(a * 13 + seed)));
    });
    const late = Array.from({ length: S }, (_, j) => 0.5 + 0.5 * Math.sin(j / S * Math.PI * 2 * 5 + seed * 3.7));
    // What lies on the ground does not climb a step or a wall it meets: it runs in under it.
    const y0 = this.ground(at[0], at[1]), h = level === null ? (x, z) => { const g = this.ground(x, z); return g > y0 + 0.25 ? y0 : g; } : () => level;
    const ys = new Float32Array(n);
    ys[0] = h(at[0], at[1]);
    for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) {
      const k = 1 + i * S + j, f = (i + 1) / R, a = j / S * Math.PI * 2;
      ys[k] = h(at[0] + Math.cos(a) * reach[j] * f, at[1] + Math.sin(a) * reach[j] * f * squash);
      // Blotches by where they lie, not by angle and ring, or the colour runs out from the middle in spokes.
      const X = Math.cos(a) * reach[j] * f + seed * 13.7, Z = Math.sin(a) * reach[j] * f * squash + seed * 4.1;
      const g = clamp01(0.5 + 1.1 * (noise2(X * 1.7, Z * 1.7) - 0.5) + grain * (noise2(X * 6.5, Z * 6.5) - 0.5));
      c.copy(A).lerp(B, g);
      col.set(wet || soft ? [c.r, c.g, c.b, wet ? (i === R - 1 ? 0.12 : i === R - 2 ? 0.75 : 1) * (0.86 + 0.14 * g) : clamp01((1 - f) / soft * (0.55 + 0.9 * g))] : [c.r, c.g, c.b], k * N);
      const j1 = (j + 1) % S;
      if (i === 0) idx.push(0, 1 + j1, 1 + j);
      else idx.push(k, k - S, 1 + (i - 1) * S + j1, k, 1 + (i - 1) * S + j1, 1 + i * S + j1);
    }
    col.set(wet || soft ? [A.r, A.g, A.b, 1] : [A.r, A.g, A.b], 0);
    const geo = this.kit.own(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    geo.setAttribute('color', new THREE.BufferAttribute(col, N));
    geo.setIndex(idx);
    const mat = this.own({ color: 0xffffff, vertexColors: true, roughness: rough, metalness: metal, transparent: opacity < 1 || soft > 0, opacity });
    const m = movingPart(new THREE.Mesh(geo, mat));
    m.receiveShadow = true;
    m.frustumCulled = false;
    this.group.add(m);
    let was = -1;
    const set = k => {
      if (Math.abs(k - was) < 1e-4) return;
      was = k;
      pos.set([at[0], ys[0] + (k > 0 ? thick : -0.2), at[1]], 0);
      for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) {
        const q = 1 + i * S + j, f = (i + 1) / R, a = j / S * Math.PI * 2;
        const own = clamp01(k * 1.3 - late[j] * 0.3) * reach[j] * f;
        pos[q * 3] = at[0] + Math.cos(a) * own;
        pos[q * 3 + 2] = at[1] + Math.sin(a) * own * squash;
        pos[q * 3 + 1] = lerp(ys[0], ys[q], reach[j] ? own / (reach[j] * f) : 0) + (k > 0 ? (i === R - 1 ? -0.02 : thick * (0.75 + 0.25 * noise2(pos[q * 3] * 3 + seed, pos[q * 3 + 2] * 3))) : -0.2);
      }
      geo.attributes.position.needsUpdate = true;
    };
    set(0);
    return { mesh: m, mat, set };
  }

  /**
   * Things thrown from `from` that land on the ground round about and stay there. `set(k)`: 0 all at the start (too small
   * to see unless `kept`), 1 all lying still. `tilt`: how far off level a slab may come to rest (radians).
   */
  debris({ n, geo, mat, from, spread, up = 1, dir = [0, 0], size = [0.5, 1.2], seed = 1, flat = false, kept = false, tilt = null, ground = null }) {
    const im = new THREE.InstancedMesh(this.kit.own(geo), mat, n);
    im.userData.noMerge = true;
    im.castShadow = false;
    im.receiveShadow = true;
    im.frustumCulled = false;
    this.group.add(im);
    const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E3 = new THREE.Euler();
    const bits = Array.from({ length: n }, (_, i) => {
      const a = rnd(i * 3.1 + seed) * Math.PI * 2, d = spread * Math.sqrt(0.06 + 0.94 * rnd(i * 5.7 + seed));
      const x = from[0] + Math.cos(a) * d + dir[0] * d, z = from[2] + Math.sin(a) * d + dir[1] * d, s = lerp(size[0], size[1], rnd(i * 9.3 + seed));
      return { x, z, y: (ground ? ground(x, z) : this.ground(x, z)) + (flat ? 0.012 + 0.004 * rnd(i) : 0.3 * s * (geo.userData.half ?? 0.12)), s, r: [rnd(i * 2.3) * 6, rnd(i * 4.1) * 6, rnd(i * 6.7) * 6], h: up * (0.5 + rnd(i * 8.9) * 0.8), late: rnd(i * 7.7) * 0.25 };
    });
    let was = -1;
    const set = k => {
      if (Math.abs(k - was) < 1e-4) return;
      was = k;
      bits.forEach((b, i) => {
        const q = clamp01((k - b.late * (k < 1 ? 1 : 0)) / (1 - b.late));
        P.set(lerp(from[0], b.x, q), lerp(from[1], b.y, q * q) + b.h * 4 * q * (1 - q), lerp(from[2], b.z, q));
        if (tilt !== null) E3.set((b.r[0] / 3 - 1) * tilt, b.r[1], (b.r[2] / 3 - 1) * tilt);
        else E3.set(flat ? lerp(b.r[0], -Math.PI / 2, q) : b.r[0] * (1 + q), flat ? 0 : b.r[1] * (1 + 2 * q), b.r[2]);
        S.setScalar(q > 0 || kept ? b.s : TINY);
        im.setMatrixAt(i, M.compose(P, Q.setFromEuler(E3), S));
      });
      im.instanceMatrix.needsUpdate = true;
    };
    set(0);
    return { mesh: im, set };
  }

  /** Smoke, steam, spray, dust, sparks: `set(alpha, place)` with `place(i, out)` writing where puff `i` is. */
  puffs({ n = 40, color = 0xdddddd, size = 0.5, glow = false }) {
    const geo = this.kit.own(new THREE.BufferGeometry());
    const pos = new Float32Array(n * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = this.kit.own(new THREE.PointsMaterial({ color, size, map: this.kit.puffTexture(), transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending }));
    const pts = new PointSprites(geo, mat);
    pts.frustumCulled = false;
    pts.userData.noMerge = true;
    pts.castShadow = false;
    this.group.add(pts);
    const o = [0, 0, 0];
    return {
      mat,
      set(alpha, place) {
        mat.opacity = alpha;
        if (alpha <= 0.002) return;
        for (let i = 0; i < n; i++) { place(i, o); pos[i * 3] = o[0]; pos[i * 3 + 1] = o[1]; pos[i * 3 + 2] = o[2]; }
        geo.attributes.position.needsUpdate = true;
      }
    };
  }

  /** Smoke or steam rising from a point without end: `set(alpha, t)`. */
  plume({ at, n = 34, color = 0xdfe3e6, size = 0.6, rise = 1.8, wide = 0.5, life = 3, lean = [0.2, 0] }) {
    const P = this.puffs({ n, color, size });
    return { set: (alpha, t) => P.set(alpha, (i, o) => {
      const a = (i / n + t / life) % 1, w = wide * (0.25 + a);
      o[0] = at[0] + Math.sin(i * 12.9 + t * 0.6) * w + lean[0] * a * rise;
      o[1] = at[1] + rise * a * (1 - 0.25 * a);
      o[2] = at[2] + Math.cos(i * 7.3 + t * 0.5) * w + lean[1] * a * rise;
    }) };
  }

  /** A stream of liquid or gas from `at` along `dir`, pulled down by `fall`: `set(alpha, t)`. */
  jet({ at, dir, n = 40, color = 0xffffff, size = 0.18, fall = 0, wide = 0.12, life = 0.8, floor = -9, glow = false }) {
    const P = this.puffs({ n, color, size, glow });
    return { mat: P.mat, set: (alpha, t) => P.set(alpha, (i, o) => {
      const a = (i / n + t / life) % 1, w = wide * a;
      o[0] = at[0] + dir[0] * a + Math.sin(i * 19.3) * w;
      o[1] = Math.max(floor, at[1] + dir[1] * a - fall * a * a + Math.cos(i * 11.7) * w);
      o[2] = at[2] + dir[2] * a + Math.sin(i * 5.1) * w;
    }) };
  }

  /** Sparks thrown from a point in bursts: `set(alpha, t)`. */
  sparks({ at, n = 30, color = 0xffc46a, throwing = 1.6, every = 0.55 }) {
    const P = this.puffs({ n, color, size: 0.07, glow: true });
    return { set: (alpha, t) => {
      const burst = Math.floor(t / every), a = (t / every) % 1;
      P.set(alpha * (1 - a), (i, o) => {
        const s = i * 3.3 + burst * 17.1, b = a * every * 1.8;
        o[0] = at[0] + (rnd(s) - 0.5) * throwing * 2 * b;
        o[1] = at[1] + rnd(s + 1) * throwing * 1.6 * b - 4.9 * b * b;
        o[2] = at[2] + (rnd(s + 2) - 0.5) * throwing * 2 * b;
      });
    } };
  }

  /** A lit part of its own material: `m.material.emissiveIntensity` is its light. */
  lamp(geo, color, at, rot = null, parent = this.group) { return movingPart(this.mesh(geo, this.kit.lit(color), at, rot, parent)); }

  /** `rest`: what to look at once it has happened, when that is not `focus`. `wet`: [x, z, r] nobody would stand in. `outdoors`: it only makes sense under the sky. */
  done({ focus, foot, size, height = 1.6, rest = focus, wet = null, outdoors = false }) {
    this.shade();
    const steps = this.steps;
    // Whatever does not move is one mesh a material.
    mergeStatic(this.group, { keep: ['color'] });
    return {
      group: this.group, focus, rest, wet, outdoors, foot, size, height,
      /**
       * Show the event `p` of the way through (0 before, 1 done), at `t` seconds on the clock. `run`: seconds into its
       * shot while it is being played, null when it is only standing there (people in it are seen only while it plays).
       */
      set(p, t, run = null) { for (const s of steps) s(p, t, run); }
    };
  }
}
