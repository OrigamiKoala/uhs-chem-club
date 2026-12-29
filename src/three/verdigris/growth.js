/**
 * verdigris/growth.js — What grows on the fort and round it: reeds, ivy, grass, dead leaves and the woods.
 *
 * All of it is cut from two sheets of photographs (tools/scans/prep_verdigris.py): `plants.webp` (reed blades and heads, ivy leaves, fallen
 * leaves, grass) and `trees.webp` (whole trees from three sides, and bare).
 *
 *   REEDS    clumps of real stems: a culm, five or six straps arching off it, a feather at the top. Three clumps in three makes: the whole thing at
 *            hand, half its leaves by twenty metres, a few broad straps beyond. Instances, made afresh as the player turns (thornmere/cull.js).
 *   IVY      leaves lying on the masonry in mats that hang from the wall heads or climb from the water, clear of every door and deck.
 *   GRASS    tufts on the turf over the cisterns, along the wall heads, in the breaches.
 *   LEAVES   dead ones on the boards and in the water.
 *   TREES    cards that turn to the eye, shaded as rounded things: on the far rises, and singly out in the swamp.
 *
 * Everything here is `phys: 'ambient'`: the walk never meets it.
 */

import { onWorks } from './works/works-plan.js';
import * as THREE from 'three';
import { attribute, cameraPosition, cameraViewMatrix, dFdx, dFdy, dot, length, log2, max, normalize, positionWorld, select, sin, uv, vec3, vec4 } from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { listed, close } from '../thornmere/cull.js';
import { dissolveAt } from '../dissolve.js';
import { picture } from './pictures.js';
import { vdSkyUniforms, VERDIGRIS_SUN } from './atmosphere.js';
import { WATER, CURTAIN_TOP, FORT, reediness, fortDistance, fbm } from './fort-plan.js';
import { relief } from './terrain.js';

/** A seeded random stream. */
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

/** Where each thing is on `plants.webp`, as [u0, v0, u1, v1] with v up. Straps 0..7 are green, 8..9 turning, 10 straw. */
const strap = i => [(i * 88 + 3) / 2048, 0.502, (i * 88 + 85) / 2048, 0.998];
const head = i => [0.5 + i * 0.125 + 0.003, 0.502, 0.625 + i * 0.125 - 0.003, 0.998];
const ivyLeaf = i => [i * 0.125 + 0.003, 0.378, (i + 1) * 0.125 - 0.003, 0.497];
const deadLeaf = i => [i * 0.125 + 0.003, 0.253, (i + 1) * 0.125 - 0.003, 0.372];
const tuft = i => [i * 0.25 + 0.004, 0.003, (i + 1) * 0.25 - 0.004, 0.247];

/* ================================================================== the materials */

const SUN = vec3(VERDIGRIS_SUN.x, VERDIGRIS_SUN.y, VERDIGRIS_SUN.z);
/**
 * A leaf: cut out of its sheet, and lit from both sides, since what falls on one face comes through to the other. `sway` metres a stem two
 * metres tall gives in the wind; `up` how far its shading leans toward the sky (a mass of leaves is lit from over it, not blade by blade).
 */
/**
 * A cut-out thins as its picture shrinks (a stem two texels wide is half itself on the next level down, and falls under the cut): its alpha is
 * raised by how many levels down it is being read, so a reed keeps its stem and a tree its twigs as far as they can be seen.
 */
const keepThin = c => {
  const q = uv().mul(2048), lod = max(log2(max(length(dFdx(q)), length(dFdy(q)))), 0.0);
  return vec4(c.rgb, c.a.mul(lod.mul(0.45).add(1.0)));
};

export function leafMaterial(sheet = 'plants', { sway = 0, up = 0.4, rough = 0.62, cut = 0.42 } = {}) {
  const m = new THREE.MeshStandardMaterial({ map: picture(sheet), alphaTest: cut, side: THREE.DoubleSide, roughness: rough, metalness: 0, vertexColors: true });
  addPatch(m, {
    key: `vd-leaf:${sway > 0 ? 1 : 0}`,
    share: [sheet, sway, up].join(),
    color: keepThin,
    ...(sway > 0 ? {
      position: p => {
        const h = max(p.y.sub(WATER), 0.0), k = h.mul(h).mul(sway / 4), t = vdSkyUniforms.uVdTime;
        const gust = sin(t.mul(0.55).add(p.x.mul(0.09)).add(p.z.mul(0.06))).mul(0.5).add(0.6);
        return p.add(vec3(sin(t.mul(1.35).add(p.x.mul(1.3)).add(p.z.mul(0.7))).mul(0.7).add(0.8), 0, sin(t.mul(1.7).add(p.z.mul(1.6)))).mul(k).mul(gust));
      }
    } : {}),
    normal: n => {
      const L = cameraViewMatrix.mul(vec4(SUN, 0)).xyz, U = cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz;
      return normalize(select(dot(n, L).lessThan(0.0), n.negate(), n).add(U.mul(up)));
    }
  });
  return m;
}

/** A tree on a card: `position` is its foot, `corner` the card's corner in metres; it turns about its foot to the eye. */
function treeMaterial() {
  const m = new THREE.MeshStandardMaterial({ map: picture('trees'), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.95, metalness: 0, vertexColors: true });
  const right = foot => { const d = cameraPosition.sub(foot); return normalize(vec3(d.z, 0, d.x.negate())); };
  addPatch(m, {
    key: 'vd-tree', share: 'trees',
    color: keepThin,
    position: p => { const c = attribute('corner', 'vec4'); return p.add(right(p).mul(c.x)).add(vec3(0, c.y, 0)); },
    normal: () => {
      // Rounded: its left side looks left, its crown looks up.
      const c = attribute('corner', 'vec4'), out = normalize(cameraPosition.sub(positionWorld).mul(vec3(1, 0, 1)));
      const r = vec3(out.z, 0, out.x.negate());
      return normalize(cameraViewMatrix.mul(vec4(normalize(r.mul(c.z.mul(1.5)).add(vec3(0, 0.35, 0).add(vec3(0, 1, 0).mul(c.w.mul(0.7)))).add(out.mul(0.55))), 0)).xyz);
    }
  });
  return m;
}

/* ================================================================== leaves as geometry */

/** Lists of a geometry under way. */
const sheetOf = () => ({ p: [], n: [], t: [], c: [], i: [] });
function built(s) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(s.p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(s.n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(s.t, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(s.c, 3));
  g.setIndex(s.i);
  g.computeBoundingSphere();
  return g;
}

/**
 * A strap from `foot`, `len` long and `w` wide, setting off toward azimuth `az` at `rise` radians over level and bending down by `droop` radians
 * along its length, in `seg` lengths. `shade(t)` its grey from foot to tip.
 */
function ribbon(s, foot, az, rise, droop, len, w, uvr, seg, shade) {
  const [u0, v0, u1, v1] = uvr, ca = Math.cos(az), sa = Math.sin(az), sx = -sa * w / 2, sz = ca * w / 2;
  let [x, y, z] = foot;
  const base = s.p.length / 3;
  for (let k = 0; k <= seg; k++) {
    const t = k / seg, a = rise - droop * t, ch = Math.cos(a), sh = Math.sin(a), g = shade(t);
    s.p.push(x - sx, y, z - sz, x + sx, y, z + sz);
    for (let q = 0; q < 2; q++) { s.n.push(-ca * sh, ch, -sa * sh); s.c.push(g, g, g); }
    s.t.push(u0, v0 + (v1 - v0) * t, u1, v0 + (v1 - v0) * t);
    const am = rise - droop * (t + 0.5 / seg), l = len / seg;
    x += ca * Math.cos(am) * l; y += Math.sin(am) * l; z += sa * Math.cos(am) * l;
  }
  for (let k = 0; k < seg; k++) { const b = base + k * 2; s.i.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
}

/** One clump of reeds about its foot. `make` 0 whole, 1 at a walk's length, 2 across the swamp. */
function reedClump(seed, make) {
  const r = rng(seed), s = sheetOf();
  const stems = [17, 9, 5][make], leaves = [6, 4, 2][make], fat = [1, 1.7, 3.4][make];
  for (let i = 0; i < 17; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * 0.72, h = 1.75 + r() * 1.15, lean = 1.5708 - r() * 0.16, la = r() * 6.283, tone = 0.8 + r() * 0.4, dry = r() < 0.24, pick = r();
    const shade = y => tone * (0.34 + 0.66 * smooth(0.0, 1.5, y));
    if (i >= stems) { for (let q = 0; q < 26; q++) r(); continue; }
    const x = Math.cos(a) * d, z = Math.sin(a) * d, bend = 0.1 + r() * 0.25;
    ribbon(s, [x, 0, z], la, lean, bend, h, 0.011 * fat, strap(pick < 0.4 ? 10 : 8), make ? 1 : 3, t => shade(t * h));
    // Where the culm is at a height, near enough: it leans one way and bends a little.
    const at = t => { const e = lean - bend * t / 2, l = h * t; return [x + Math.cos(la) * Math.cos(e) * l, Math.sin(e) * l, z + Math.sin(la) * Math.cos(e) * l]; };
    for (let q = 0; q < leaves; q++) {
      const t = 0.22 + 0.74 * (q + r() * 0.8) / leaves, f = at(t), up = q / leaves;
      ribbon(s, f, la + 2.4 * q + r() * 1.2, 1.25 - r() * 0.35, 0.9 + r() * 1.1, (0.62 - up * 0.2) * (0.8 + r() * 0.5) * (make === 2 ? 1.35 : 1), 0.036 * fat, strap(dry ? 8 + Math.floor(r() * 3) : Math.floor(r() * 8)), [4, 2, 1][make], k => shade(f[1] + k * 0.4) * (0.9 + 0.25 * k));
    }
    if (r() < 0.55) { const f = at(0.97); ribbon(s, f, la, 1.45, 0.7 + r() * 0.5, 0.34 + r() * 0.12, 0.13 * Math.sqrt(fat), head(Math.floor(r() * 4)), make === 2 ? 1 : 2, () => 0.85 + r() * 0.3); }
  }
  return built(s);
}

/** A tuft of grass: three crossed cards of it, about a metre across at scale 1. */
function grassTuft(seed) {
  const r = rng(seed), s = sheetOf();
  for (let i = 0; i < 3; i++) ribbon(s, [(r() - 0.5) * 0.2, -0.02, (r() - 0.5) * 0.2], i * 2.1 + r() * 0.6, 1.5 - r() * 0.25, 0.25, 0.75 + r() * 0.3, 0.95, tuft((seed + i) % 4), 1, t => 0.55 + 0.5 * t);
  return built(s);
}

/** A mat of ivy lying on a wall that faces +z: leaves shingled over about a metre and a half, thinning at its edge. */
function ivyMat(seed, n, size) {
  const r = rng(seed), s = sheetOf();
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, d = r() ** 0.62 * 0.95, x = Math.cos(a) * d, y = Math.sin(a) * d * 1.05, out = 0.015 + r() * 0.1 * (1.05 - d), l = size * (0.7 + r() * 0.6);
    const roll = (r() - 0.5) * 1.5 + Math.PI, tip = 0.25 + r() * 0.6, [u0, v0, u1, v1] = ivyLeaf(Math.floor(r() * 8)), g = (0.6 + 0.5 * out / 0.115) * (0.75 + r() * 0.45);
    const X = [Math.cos(roll), Math.sin(roll), (r() - 0.5) * 0.5], Y = [-Math.sin(roll) * Math.cos(tip), Math.cos(roll) * Math.cos(tip), -Math.sin(tip)];
    // Its stalk end lies in, its tip stands out from the wall and hangs down.
    const n0 = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]], sg = n0[2] < 0 ? -1 : 1, b = s.p.length / 3;
    for (const [p, q, u, v] of [[-0.5, 0, u0, v0], [0.5, 0, u1, v0], [-0.5, -1, u0, v1], [0.5, -1, u1, v1]]) {
      s.p.push(x + (X[0] * p + Y[0] * q) * l, y + (X[1] * p + Y[1] * q) * l, Math.max(0.006, out + (X[2] * p - Y[2] * q) * l));
      s.n.push(n0[0] * sg, n0[1] * sg, n0[2] * sg); s.t.push(u, v); s.c.push(g, g, g);
    }
    s.i.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
  }
  return built(s);
}

const AMBIENT = { phys: 'ambient', noMerge: true, noWeather: true, noBake: true };

/* ================================================================== where things grow */

/** Nothing of the swamp grows within `d` of the walk, in a building, on a great work's plot or against the curtain. */
function clearOf(plan, x, z, d, wall = 2.2) {
  for (const v of plan.volumes) { const q = v.rect; if (x > q.minX - d && x < q.maxX + d && z > q.minZ - d && z < q.maxZ + d) return false; }
  return !plan.structureAt(x, z) && !onWorks(x, z, 0.2) && Math.abs(fortDistance(x, z)) >= wall;
}

/** Every clump of reeds: `[x, y, z, scale, turn, kind]`, by the plan's own reed beds. */
export function reedPlaces(plan) {
  const r = rng(0x5eed), out = [];
  for (let x = -150; x <= 170; x += 1.55) for (let z = -160; z <= 160; z += 1.55) {
    const jx = x + (r() - 0.5) * 1.5, jz = z + (r() - 0.5) * 1.5, a = r(), b = r(), c = r(), k = Math.floor(r() * 3);
    // Thick in the beds, thinning out of them in single clumps.
    const reed = reediness(jx, jz), take = smooth(0.30, 0.62, reed) * (0.55 + 0.6 * fbm(jx * 0.13 + 9, jz * 0.13, 2));
    if (a > take || !clearOf(plan, jx, jz, 1.25)) continue;
    out.push([jx, Math.max(Math.min(plan.land(jx, jz), WATER + 0.1), WATER - 0.35) - 0.05, jz, (0.72 + 0.42 * b) * (0.75 + 0.35 * smooth(0.3, 0.7, reed)), c * 6.283, k]);
  }
  return out;
}

const CELL = 8;
/** The share of a distance, to each side of it, over which two makes are mixed; and which of `SETS` a clump is in, from the player outwards. */
const REED_RING = 0.25, IN = [[0], [3, 4], [1], [5, 6], [2]];
/** The reeds as drawn: per clump kind and make, one instanced list, filled with what the player could see. */
export class Reeds {
  constructor(w) {
    this.w = w;
    this.group = new THREE.Group();
    this.group.name = 'reed-beds';
    Object.assign(this.group.userData, AMBIENT);
    const places = reedPlaces(w.plan), mat = w.M.reed, m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    this.count = places.length;
    this.cells = new Map();
    for (const [x, y, z, s, turn, k] of places) {
      const id = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
      if (!this.cells.has(id)) this.cells.set(id, { x: (Math.floor(x / CELL) + 0.5) * CELL, z: (Math.floor(z / CELL) + 0.5) * CELL, at: [], k: [], m: [] });
      const c = this.cells.get(id);
      c.at.push(x, z); c.k.push(k);
      c.m.push(...m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, turn), new THREE.Vector3(s, s, s)).elements);
    }
    this.cells = [...this.cells.values()];
    // How far (m) each make is drawn to; and where the last thins away.
    this.reach = w.t4 ? [15, 42, 190] : [7, 24, 90];
    const cap = make => Math.min(places.length, [700, 2600, places.length][make]);
    // Round each of the first two distances a clump is drawn in both makes, mixed (dissolve.js): `SETS` 3 and 4 round the first, 5 and 6 round the second.
    const clump = [0, 1, 2].map(k => [0, 1, 2].map(make => w.own(reedClump(77 + k * 13, make))));
    const mix = (at, side) => w.own(dissolveAt(mat, { at, band: at * REED_RING, side })), [near, mid] = this.reach;
    const SETS = [[0, mat], [1, mat], [2, mat], [0, mix(near, 1)], [1, mix(near, -1)], [1, mix(mid, 1)], [2, mix(mid, -1)]];
    this.sets = [0, 1, 2].map(k => SETS.map(([make, skin]) => {
      const mesh = listed(new THREE.InstancedMesh(clump[k][make], skin, cap(make)));
      Object.assign(mesh.userData, AMBIENT);
      mesh.name = `reeds-${k}-${make}`;
      mesh.castShadow = w.t4 && make === 0; mesh.receiveShadow = w.t4;
      this.group.add(mesh);
      return mesh;
    }));
  }
  /** Fill the lists from where `sight` stands (thornmere/cull.js). The nearest are drawn all round, so their shadows do not come and go. */
  fill(sight) {
    const n = this.sets.map(s => s.map(() => 0)), W = 1.1, { x: ex, z: ez } = sight.at, [near, mid, far] = this.reach;
    for (const c of this.cells) {
      const off = Math.hypot(c.x - ex, c.z - ez);
      if (off - CELL > far || (off > near + CELL && !sight.sees(c.x, WATER + 1.2, c.z, CELL * 0.75 + 1.4))) continue;
      for (let i = 0; i < c.k.length; i++) {
        const d = Math.hypot(c.at[i * 2] - ex, c.at[i * 2 + 1] - ez), lo = near * REED_RING + W, hi = mid * REED_RING + W;
        const sets = d < near - lo ? IN[0] : d < near + lo ? IN[1] : d < mid - hi ? IN[2] : d < mid + hi ? IN[3] : IN[4];
        // Far off, fewer of them and those broader.
        if (d > far || (d > 80 && (i * 7) % 10 >= 6)) continue;
        // (The six in ten that stay past 80 m are broader there, and the rest sink away before it.)
        const few = (i * 7) % 10 >= 6, past = smooth(62, 80, d), grow = few ? 1 : 1 + 0.35 * past, fade = (1 - smooth(far * 0.85, far, d)) * (few ? 1 - past : 1);
        for (const make of sets) {
          const mesh = this.sets[c.k[i]][make], at = n[c.k[i]][make];
          if (at >= mesh.instanceMatrix.count) continue;
          n[c.k[i]][make]++;
          const to = mesh.instanceMatrix.array, o = at * 16;
          for (let q = 0; q < 16; q++) to[o + q] = c.m[i * 16 + q];
          if (grow !== 1) for (const q of [0, 1, 2, 8, 9, 10]) to[o + q] *= grow;
          if (fade < 1) for (const q of [4, 5, 6]) to[o + q] *= fade;
        }
      }
    }
    this.sets.forEach((s, k) => s.forEach((mesh, make) => close(mesh, n[k][make])));
  }
  dispose() { for (const s of this.sets) for (const m of s) m.dispose(); }
}

/** Instances of one geometry over squares, so what is behind the player is left out. `list`: matrices. */
function scatter(w, group, name, geo, mat, list, { square = 72, reach = 80, shadow = false } = {}) {
  const by = new Map(), p = new THREE.Vector3();
  for (const m of list) { p.setFromMatrixPosition(m); const id = `${Math.floor(p.x / square)},${Math.floor(p.z / square)}`; if (!by.has(id)) by.set(id, []); by.get(id).push(m); }
  w.own(geo);
  for (const [id, ms] of by) {
    const mesh = new THREE.InstancedMesh(geo, mat, ms.length);
    ms.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.computeBoundingSphere();
    mesh.name = `${name}@${id}`;
    mesh.castShadow = shadow && w.t4; mesh.receiveShadow = w.t4;
    Object.assign(mesh.userData, AMBIENT, { reach });
    group.add(mesh);
  }
}

/** The outward faces of the fort's masonry a plant can hold to: `{ x, z, nx, nz, len, y0, y1 }`, (x, z) the left end seen from outside. */
function faces(plan) {
  const out = [], S = plan.structures();
  for (const s of S) for (const [x0, x1, z0, z1] of s.parts || [s.rect]) {
    const y0 = 0.15, y1 = s.kind === 'cistern' ? s.top - 0.5 : s.kind === 'curtain' ? CURTAIN_TOP - 0.25 : Math.min(s.top - 0.4, 9);
    for (const [ax, at, lo, hi, n] of [['x', z0, x0, x1, -1], ['x', z1, x0, x1, 1], ['z', x0, z0, z1, -1], ['z', x1, z0, z1, 1]]) {
      if (hi - lo < 2.2) continue;
      out.push({ s, ax, at, lo, hi, n, y0, y1 });
    }
  }
  return out;
}

/** The ivy, the grass and the dead leaves. */
export function buildGrowth(w) {
  const plan = w.plan, g = new THREE.Group(), r = rng(0x1f77);
  g.name = 'growth';
  Object.assign(g.userData, AMBIENT);
  const S = plan.structures(), m4 = () => new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  /* ---- ivy */
  const mats = [[], []];
  // Free: nothing of the walk in front of it, no other building over it, no breach where it would hang on air.
  const free = (f, u, y) => {
    const out = 0.5, x = f.ax === 'x' ? u : f.at + f.n * out, z = f.ax === 'x' ? f.at + f.n * out : u;
    for (const v of plan.volumes) { const t = v.rect; if (x > t.minX - 1.4 && x < t.maxX + 1.4 && z > t.minZ - 1.4 && z < t.maxZ + 1.4 && y < (v.floor.y1 !== undefined ? Math.max(v.floor.y0, v.floor.y1) : v.floor.y0) + 4.3) return false; }
    if (plan.structureAt(x, z)) return false;
    if (f.s.breach?.some(([a, b]) => u > a - 0.9 && u < b + 0.9)) return false;
    return true;
  };
  for (const f of faces(plan)) {
    const L = f.hi - f.lo, H = f.y1 - f.y0, sunless = (f.ax === 'x' ? f.n * VERDIGRIS_SUN.z : f.n * VERDIGRIS_SUN.x) < 0;
    const n = Math.max(0, Math.round(L / (sunless ? 9 : 15) + r() - 0.5));
    for (let c = 0; c < n; c++) {
      const u0 = f.lo + 0.9 + r() * (L - 1.8), hangs = r() < 0.55, run = (0.35 + r() * 0.65) * H, wide = 0.7 + r() * 2.6;
      const many = Math.round(run * wide * 0.85);
      for (let i = 0; i < many; i++) {
        const t = r(), spread = wide * (hangs ? 1 - 0.75 * t : 0.3 + 0.8 * t) * (0.5 + 0.5 * r());
        const u = Math.max(f.lo + 0.7, Math.min(f.hi - 0.7, u0 + (r() - 0.5) * 2 * spread)), y = hangs ? f.y1 - 0.5 - t * run : f.y0 + 0.5 + t * run;
        if (y > f.y1 - 0.45 || !free(f, u, y)) continue;
        // Turned to stand off the wall the way it faces.
        q.setFromEuler(e.set(0, f.ax === 'x' ? (f.n > 0 ? 0 : Math.PI) : (f.n > 0 ? Math.PI / 2 : -Math.PI / 2), (r() - 0.5) * 0.7));
        const sc = 0.75 + r() * 0.6, p = f.at + f.n * 0.004;
        mats[r() < 0.5 ? 0 : 1].push(m4().compose(new THREE.Vector3(f.ax === 'x' ? u : p, y, f.ax === 'x' ? p : u), q, new THREE.Vector3(sc, sc, 1)));
      }
    }
  }
  mats.forEach((list, i) => scatter(w, g, `ivy-${i}`, ivyMat(5 + i, 150, 0.15), w.M.leaf, list, { shadow: false, reach: 170 }));
  /* ---- grass on the turf, the wall heads and the breaches */
  const grass = [[], [], []];
  const sow = (x, y, z, s) => grass[Math.floor(r() * 3)].push(m4().compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(0, r() * 6.283, 0)), new THREE.Vector3(s, s * (0.75 + r() * 0.5), s)));
  for (const s of S) {
    if (s.kind === 'cistern') for (const [x0, x1, z0, z1] of s.parts) for (let i = 0; i < (x1 - x0) * (z1 - z0) * 2.4; i++) {
      const x = x0 + 0.4 + r() * (x1 - x0 - 0.8), z = z0 + 0.4 + r() * (z1 - z0 - 0.8), d = Math.min(x - x0, x1 - x, z - z0, z1 - z) - 0.12;
      sow(x, s.top - 0.36 + smooth(0, 1.6, d) * (0.62 + (fbm(x * 0.6 + 40, z * 0.6 - 17, 3) - 0.5) * 0.5), z, 0.28 + r() * r() * 0.6);
    }
    if (s.kind === 'curtain') {
      const [x0, x1, z0, z1] = s.rect, alongX = x1 - x0 > z1 - z0, L = alongX ? x1 - x0 : z1 - z0;
      for (let i = 0; i < L * 1.5; i++) {
        const u = (alongX ? x0 : z0) + r() * L, v = r() < 0.6 ? r() * 0.5 : r() * 3, across = alongX ? (z0 < FORT.minZ + 1 ? z1 - 0.1 - v * 0.7 : z0 + 0.1 + v * 0.7) : (x0 < FORT.minX + 1 ? x1 - 0.1 - v * 0.7 : x0 + 0.1 + v * 0.7);
        const x = alongX ? u : across, z = alongX ? across : u, gone = s.breach.some(([a, b]) => u > a && u < b);
        if (S.some(o => o !== s && o.kind !== 'curtain' && x > o.rect[0] - 0.2 && x < o.rect[1] + 0.2 && z > o.rect[2] - 0.2 && z < o.rect[3] + 0.2)) continue;
        sow(x, gone ? WATER + 0.25 : CURTAIN_TOP - 0.02, z, gone ? 0.5 + r() * 0.6 : 0.22 + r() * 0.4);
      }
    }
  }
  // Sedge at the water's edge: out of the reed beds, against the piles, along the walls' feet.
  for (let i = 0; i < 2600; i++) {
    const v = plan.openVols[Math.floor(r() * plan.openVols.length)].rect, side = r() < 0.5, far = 0.3 + r() * r() * 3;
    const x = side ? (r() < 0.5 ? v.minX - far : v.maxX + far) : v.minX + r() * (v.maxX - v.minX), z = side ? v.minZ + r() * (v.maxZ - v.minZ) : (r() < 0.5 ? v.minZ - far : v.maxZ + far);
    if (fbm(x * 0.35 + 3, z * 0.35 + 8, 2) < 0.52 || !clearOf(plan, x, z, 0.28, 1.9)) continue;
    sow(x, WATER - 0.1, z, 0.55 + r() * 0.6);
  }
  grass.forEach((list, i) => scatter(w, g, `grass-${i}`, grassTuft(31 + i), w.M.grass, list));
  /* ---- dead leaves: on the boards, thicker along the kerbs, and lying on the water */
  const s = new Map(), lay = (x, y, z, l) => {
    const id = `${Math.floor(x / 72)},${Math.floor(z / 72)}`; if (!s.has(id)) s.set(id, sheetOf());
    const o = s.get(id), a = r() * 6.283, ca = Math.cos(a) * l, sa = Math.sin(a) * l, [u0, v0, u1, v1] = deadLeaf(Math.floor(r() * 8)), k = 0.6 + r() * 0.6, b = o.p.length / 3, curl = r() * 0.25 * l;
    o.p.push(x - ca + sa, y + curl, z - sa - ca, x + ca + sa, y, z + sa - ca, x - ca - sa, y, z - sa + ca, x + ca - sa, y + curl, z + sa + ca);
    for (let c = 0; c < 4; c++) { o.n.push(0, 1, 0); o.c.push(k, k, k); }
    o.t.push(u0, v0, u1, v0, u0, v1, u1, v1); o.i.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
  };
  for (const v of plan.openVols) {
    const t = v.rect, area = (t.maxX - t.minX) * (t.maxZ - t.minZ);
    for (let i = 0; i < area * 1.3; i++) {
      let x = t.minX + 0.08 + r() * (t.maxX - t.minX - 0.16), z = t.minZ + 0.08 + r() * (t.maxZ - t.minZ - 0.16);
      if (r() < 0.55) { if (t.maxX - t.minX > t.maxZ - t.minZ) z = r() < 0.5 ? t.minZ + 0.06 + r() * r() * 0.5 : t.maxZ - 0.06 - r() * r() * 0.5; else x = r() < 0.5 ? t.minX + 0.06 + r() * r() * 0.5 : t.maxX - 0.06 - r() * r() * 0.5; }
      lay(x, plan.work.floorOf(v, x, z) + 0.004, z, 0.022 + r() * 0.03);
    }
    for (let i = 0; i < area * 0.9; i++) {
      const x = t.minX - 3 + r() * (t.maxX - t.minX + 6), z = t.minZ - 3 + r() * (t.maxZ - t.minZ + 6);
      if (clearOf(plan, x, z, 0.1, 1.8)) lay(x, WATER + 0.004, z, 0.025 + r() * 0.03);
    }
  }
  for (const [id, o] of s) {
    const mesh = new THREE.Mesh(w.own(built(o)), w.M.leaf);
    mesh.name = `dead-leaves@${id}`; mesh.receiveShadow = w.t4; Object.assign(mesh.userData, AMBIENT, { reach: 30 });
    g.add(mesh);
  }
  return g;
}

const _c = new THREE.Vector3();
/** What grows is drawn as far as it can be made out (`reach`, metres from the eye to its square's nearest edge). */
export function thinGrowth(group, eye) {
  for (const o of group.children) {
    if (!o.userData.reach) continue;
    const s = o.boundingSphere || o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere);
    o.visible = _c.copy(s.center).distanceTo(eye) - s.radius < o.userData.reach;
  }
}

/** The woods on the far rises and the trees standing about the swamp, one mesh. */
export function buildTrees(w) {
  const plan = w.plan, r = rng(0x7ee5), P = [], C = [], T = [], K = [], I = [];
  const put = (x, y, z, h, cell, k) => {
    // A cell of the first row is 4.65 units wide for a tree 4.56 tall, one of the second 4.29 for 3.41 (its foot on the cell's edge).
    const row = cell >> 2, u = (cell & 3) / 4, tall = row ? 3.41 : 4.56, wide = row ? 4.29 : 4.65, s = h / tall, hw = wide * s / 2, b = P.length / 3, flip = r() < 0.5, tone = k * (0.8 + r() * 0.4);
    for (const [cx, cy] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) {
      P.push(x, y - 0.03 * h, z); C.push(cx * hw, cy * hw * 2, cx, cy);
      T.push(u + 0.002 + ((flip ? -cx : cx) * 0.5 + 0.5) * 0.246, (row ? 0 : 0.5) + 0.002 + cy * 0.496); K.push(tone, tone * 0.98, tone * 0.92);
    }
    I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
  };
  const live = () => (r() < 0.62 ? 0 : 4) + Math.floor(r() * 3), bare = () => (r() < 0.5 ? 3 : 7);
  // Out in the swamp: alder and willow on what stands above the water, more of them dead the wetter their feet.
  for (let i = 0; i < 560; i++) {
    const a = r() * 6.283, d = 70 + r() ** 0.8 * 230, x = Math.cos(a) * d + 5, z = Math.sin(a) * d - 8;
    if (fortDistance(x, z) < 26 || !clearOf(plan, x, z, 14)) continue;
    const grove = fbm(x * 0.018 + 7, z * 0.018 - 3, 2);
    if (r() > smooth(0.42, 0.68, grove) * 1.1 + 0.07) continue;
    put(x, Math.max(plan.land(x, z), WATER - 0.3), z, 4 + r() * 6.5, r() < 0.3 ? 3 : Math.floor(r() * 3), 0.8);
  }
  // The drowned avenue south of the stage: two rows, all dead.
  for (let i = 0; i < 9; i++) for (const sx of [-1, 1]) put(-40 + sx * 7 + r(), WATER - 0.4, 140 + i * 13 + r() * 2, 8 + r() * 4, bare(), 0.7);
  // The rises: a closed wood, its crowns overlapping up the slope.
  for (let i = 0; i < 3400; i++) {
    const a = r() * 6.283, d = 300 + r() * 330, x = Math.cos(a) * d, z = Math.sin(a) * d, y = plan.land(x, z) + relief(x, z);
    if (y < 0.6 || r() > 0.35 + 0.8 * fbm(x * 0.02, z * 0.02 + 5, 2)) continue;
    put(x, y - 0.6, z, 7 + r() * 8, r() < 0.06 ? bare() : live(), 0.62);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('corner', new THREE.Float32BufferAttribute(C, 4));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
  g.setIndex(I);
  const mesh = new THREE.Mesh(w.own(g), w.own(treeMaterial()));
  mesh.name = 'swamp-trees';
  mesh.frustumCulled = false;
  Object.assign(mesh.userData, AMBIENT);
  return mesh;
}
