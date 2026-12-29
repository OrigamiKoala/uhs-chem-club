/**
 * thornmere/trees.js — The swamp's trees: living giants with fluted feet standing in the tar, boughs held out level, feathery leaves and long
 * hanks of grey moss; and the dead ones among them, bare and broken.
 *
 * `growTree(shape)` grows one from a seed: a stem, boughs off it at the golden angle, branches off those, and on the branches cards of leaf
 * (`spray`), bare twig (`limbs`) and hanging moss (`beard`), each picture a whole branch end. It returns plain geometry in metres, foot at y 0.
 * `Forest` holds a few grown trees (`KINDS`), each near and far, and draws every tree that stands anywhere as an instance of one of them.
 *
 * A card's normal is the crown's, not its own: it points away from the crown's middle, so a crown is lit as one round mass, light above and
 * dark below, and not as a heap of flat cards.
 */

import * as THREE from 'three';
import { float, vec3, vec4, uv, positionWorld, normalViewGeometry, cameraPosition, normalize, clamp, dot, fract, length, max, renderGroup, screenCoordinate, smoothstep, step, uniform, vec2 } from 'three/tsl';
import { rng, noise3 } from '../ember/kit.js';
import { addPatch, ownNumbers } from '../gpu/patch.js';
import { noise127 } from '../gpu/tsl-lib.js';
import { loadImageTexture } from '../materials/image-texture.js';
import { THORNMERE_SUN } from './atmosphere.js';
import { listed, close } from './cull.js';
import { dissolveAt, inBand } from '../dissolve.js';
import { growSnag, SNAGS } from './burnt.js';

const UP = new THREE.Vector3(0, 1, 0);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const fresh = () => ({ pos: [], nor: [], uv: [], col: [], idx: [] });

/** A stem along `pts`, `radius(j, angle)` round it, uvs in metres. Frames carried along the line, so it never twists. */
function tube(out, pts, seg, radius, shade = () => 1) {
  const T = V(), N = V(1, 0, 0), B = V(), q = V();
  let along = 0;
  const base = out.pos.length / 3, W = seg + 1, r0 = Math.max(0.05, radius(0, 0));
  const round = Math.max(1, Math.round(Math.PI * 2 * r0)) / (Math.PI * 2);
  for (let j = 0; j < pts.length; j++) {
    T.subVectors(pts[Math.min(j + 1, pts.length - 1)], pts[Math.max(j - 1, 0)]).normalize();
    N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-4) N.set(0, 0, 1).addScaledVector(T, -T.z); N.normalize();
    B.crossVectors(T, N);
    if (j) along += pts[j].distanceTo(pts[j - 1]);
    for (let i = 0; i <= seg; i++) {
      const a = (i % seg) / seg * Math.PI * 2, r = radius(j, a), c = shade(j, a);
      q.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
      out.pos.push(pts[j].x + q.x * r, pts[j].y + q.y * r, pts[j].z + q.z * r); out.nor.push(q.x, q.y, q.z);
      out.uv.push(i / seg * Math.PI * 2 * round, along); out.col.push(c, c * 0.97, c * 0.93);
    }
  }
  for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < seg; i++) { const a = base + j * W + i; out.idx.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
}
/** A card from `at` along `dir`, `L` long and `w` across, rolled by `roll`, drooping; `cell` of a 2 x 2 sheet (or a hank of the beard). */
function card(out, at, dir, L, w, roll, u0, v0, du, dv, centre, droop = 0.12, rows = 2) {
  const side = V().crossVectors(dir, UP); if (side.lengthSq() < 1e-3) side.set(1, 0, 0); side.normalize().applyAxisAngle(dir, roll);
  const base = out.pos.length / 3, p = V(), n = V();
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    for (const s of [-1, 1]) {
      p.copy(at).addScaledVector(dir, L * t).addScaledVector(side, s * w / 2); p.y -= droop * L * t * t;
      n.copy(p).sub(centre); n.y = n.y * 1.3 + 0.25 * Math.abs(n.y) + 0.4; n.normalize();
      out.pos.push(p.x, p.y, p.z); out.nor.push(n.x, n.y, n.z); out.uv.push(u0 + du * t, v0 + dv * (s + 1) / 2);
      // Deep in the crown, and under it, little light comes: the outer leaves have it.
      const deep = Math.min(1, p.distanceTo(centre) / (centre.y * 0.34)), c = (0.42 + 0.58 * smooth(-0.35, 0.8, n.y)) * (0.5 + 0.5 * deep * deep); out.col.push(c, c, c);
    }
    if (j) { const a = base + (j - 1) * 2; out.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
}
function hang(out, at, a, L, w, hank, centre) {
  const base = out.pos.length / 3, dx = Math.cos(a) * w / 2, dz = Math.sin(a) * w / 2, n = V(at.x - centre.x, 0, at.z - centre.z).normalize();
  for (const [s, t] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) {
    out.pos.push(at.x + dx * s, at.y - L * t, at.z + dz * s); out.nor.push(n.x * 0.8, 0.6 - t * 0.4, n.z * 0.8); out.uv.push((hank + (s + 1) / 2) / 4, 1 - t);
    const c = 1 - t * 0.12; out.col.push(c, c, c);
  }
  out.idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
}
function done(o) {
  if (!o.idx.length) return null;
  const g = new THREE.BufferGeometry();
  for (const [k, n, v] of [['position', 3, o.pos], ['normal', 3, o.nor], ['uv', 2, o.uv], ['color', 3, o.col]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
  g.setIndex(o.idx); return g;
}

/**
 * Grow one. `h` its height, `rb` the stem's radius above the flare, `alive`; `boughs`, `subs` and `spots` how many boughs, branches on each and
 * places along each branch that carry a card; `card` a card's length; `seg` the sides of the stem; `twigs` false leaves the branches' own wood out.
 */
export function growTree({ seed = 1, h = 32, rb = 1.1, alive = true, boughs = 15, subs = 6, spots = 3, card: cardL = null, seg = 22, steps = 16, twigs = true, moss = 0.5 } = {}) {
  const r = rng(seed), wood = fresh(), leaf = fresh(), beard = fresh();
  const lean = r() * 6.28, bend = h * (alive ? 0.02 : 0.05), top = alive ? 1 : 0.62 + r() * 0.3, C = cardL ?? h * 0.075;
  const stemAt = t => V(Math.cos(lean) * bend * Math.sin(t * 2.4) + (noise3(t * 5, 1, 2, seed) - 0.5) * h * 0.02, t * h, Math.sin(lean) * bend * Math.sin(t * 2.4) + (noise3(3, t * 5, 2, seed) - 0.5) * h * 0.02);
  const thick = t => rb * (0.05 + 0.95 * Math.pow(1 - t, alive ? 0.85 : 0.92));
  const ts = Array.from({ length: steps + 1 }, (_, j) => Math.pow(j / steps, 1.5) * top);
  // The foot: flutes that spread into the tar like the folds of a curtain, no two alike.
  const flute = a => { const n = noise3(Math.cos(a) * 2.3 + 4, 0.5, Math.sin(a) * 2.3, seed ^ 0x31); return Math.pow(1 - Math.abs(2 * n - 1), 1.4); };
  tube(wood, ts.map(stemAt), seg, (j, a) => {
    const t = ts[j], y = t * h, f = flute(a), foot = Math.exp(-y / (rb * 1.9));
    let k = thick(t) * (1 + (f - 0.5) * (0.16 + 0.5 * Math.exp(-y / (rb * 5)))) + rb * foot * (0.55 + f * 1.1);
    if (!alive && j === steps) k *= 0.8 + 0.3 * noise3(Math.cos(a) * 3, 9, Math.sin(a) * 3, seed);
    return k;
  }, (j, a) => Math.min(1, (0.58 + 0.42 * flute(a)) * (0.55 + 0.45 * smooth(0, 0.06, ts[j]))));

  // Snapped off, not sharpened: long splinters stand up out of the break, tallest on one side.
  if (!alive) {
    const c = stemAt(top), k = thick(top), q = seg > 12 ? 13 : 6, side = r() * 6.28;
    for (let i = 0; i < q; i++) {
      const a = i / q * 6.283 + r() * 0.3, L = k * (0.5 + 2.6 * Math.pow(0.5 + 0.5 * Math.cos(a - side), 2) * r() + r() * 0.8), x = Math.cos(a) * k * 0.72, z = Math.sin(a) * k * 0.72;
      tube(wood, [V(c.x + x, c.y - k * 0.5, c.z + z), V(c.x + x * 0.96, c.y + L * 0.5, c.z + z * 0.96), V(c.x + x * 0.9, c.y + L, c.z + z * 0.9)], 4, j => k * [0.36, 0.2, 0.015][j], () => 0.75);
    }
  }
  const crown = V(0, h * 0.74, 0), n = alive ? boughs : Math.round(boughs * 0.95);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.3 + r() * 0.5) / n, t = (alive ? 0.4 : 0.34) + u * (top - (alive ? 0.42 : 0.4)), a = i * 2.39996 + r() * 0.7;
    const whole = alive || r() < 0.72, L = h * (alive ? 0.09 + 0.17 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.16)) : 0.07 + 0.15 * r()) * (0.8 + r() * 0.4);
    const rise = alive ? 0.45 - u * 0.1 + r() * 0.25 : 0.2 + r() * 0.5, from = stemAt(t), pts = [], N = 6;
    // Out and up, then level, the tip tired and hanging.
    for (let j = 0; j <= N; j++) { const s = j / N, w = (noise3(i * 3.1, s * 3, 1, seed) - 0.5) * 0.5; pts.push(V(from.x + Math.cos(a + w * s) * L * s, from.y + L * (rise * s - 0.5 * rise * s * s * 1.3) + (noise3(s * 4, i * 2.3, 7, seed) - 0.5) * L * 0.1, from.z + Math.sin(a + w * s) * L * s)); }
    const br = thick(t) * (0.3 + r() * 0.12) + 0.02 * rb;
    // From afar a bough is three sides and three spans.
    if (seg > 12) tube(wood, pts, 7, j => br * (1 - 0.82 * j / N), () => 0.86); else tube(wood, pts.filter((_, j) => j % 2 === 0), 3, j => br * (1 - 0.82 * j * 2 / N), () => 0.86);
    const tip = s => { const x = s * N, j = Math.min(N - 1, Math.floor(x)); return pts[j].clone().lerp(pts[j + 1], x - j); };
    if (r() < moss) for (let k = 0; k < 2 + subs / 2; k++) hang(beard, tip(0.2 + r() * 0.75), r() * 3.14, C * (0.5 + r() * 0.8), C * (0.28 + r() * 0.2), Math.floor(r() * 4), crown);
    if (!whole) continue;
    for (let q = 0; q < subs; q++) {
      const s = 0.3 + 0.7 * (q + 0.6) / subs, p0 = tip(Math.min(1, s)), last = q === subs - 1, turn = last ? 0 : (q % 2 ? 1 : -1) * (0.55 + r() * 0.5);
      const LL = L * (last ? 0.24 : 0.42 * (1.15 - s * 0.55)) * (0.75 + r() * 0.5), d = V(Math.cos(a + turn), 0.12 + r() * 0.22 - 0.2 * s, Math.sin(a + turn)).normalize();
      const p1 = p0.clone().addScaledVector(d, LL); p1.y -= LL * 0.08;
      if (twigs) tube(wood, [p0, p0.clone().lerp(p1, 0.5).add(V(0, LL * 0.05, 0)), p1], 4, j => br * 0.3 * (1 - j * 0.38), () => 0.8);
      for (let k = 0; k < spots; k++) {
        const f = (k + 0.7) / spots, at = p0.clone().lerp(p1, Math.min(1, f)), side = k === spots - 1 ? 0 : (k % 2 ? 1 : -1) * 0.8;
        const dd = d.clone().applyAxisAngle(UP, side + (r() - 0.5) * 0.5); dd.y += (r() - 0.45) * 0.45; dd.normalize();
        const cell = Math.floor(r() * 4), cu = (cell % 2) / 2, cv = (cell >> 1) / 2, L1 = C * (0.75 + r() * 0.55);
        card(leaf, at, dd, L1, L1, (r() - 0.5) * 1.3, cu, cv, 0.5, 0.5, crown, 0.1 + r() * 0.14, seg > 12 ? 2 : 1);
        if (alive) card(leaf, at, dd, L1 * 0.9, L1 * 0.9, 1.57 + (r() - 0.5) * 0.9, 0.5 - cu, cv, 0.5, 0.5, crown, 0.16, seg > 12 ? 2 : 1);
        if (r() < moss * 0.3) hang(beard, at, r() * 3.14, C * (0.4 + r() * 0.9), C * (0.24 + r() * 0.22), Math.floor(r() * 4), crown);
      }
    }
  }
  return { wood: done(wood), leaf: done(leaf), beard: done(beard), alive };
}

/* ------------------------------------------------------------------ materials */

/**
 * SOFT EDGES. Shrunk with distance, a picture of leaves is neither there nor not there at any one place: it covers half of it. One bar to pass
 * would make such a crown solid (or nothing), with scalloped edges. So the bar is set anew at each pixel and, while TRAA is drawing, each
 * frame: over a few frames half the tries pass, and TRAA averages them to half cover. Close to, where the picture is sharp, the bar hardly moves.
 */
export const leafNoise = uniform(0).setGroup(renderGroup);
const cover = (c, size) => {
  const p = uv().mul(size), d = max(length(p.dFdx()), length(p.dFdy())), wide = smoothstep(0.6, 2.5, d).mul(0.36).add(0.06);
  const n = fract(fract(dot(screenCoordinate.xy.add(leafNoise.mul(5.588238)), vec2(0.06711056, 0.00583715))).mul(52.9829189));
  return vec4(c.rgb, step(float(0.47).add(n.sub(0.5).mul(2).mul(wide)), c.a.mul(1.08)));
};
/** Leaf and hanging moss: lit by the crown's own normal on both faces, with a little of the sky coming through from behind. */
export function leafMaterial({ size = 1024, through = 0.12, tone = 0xffffff, rough = 0.78, baked = true } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: tone, roughness: rough, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5, vertexColors: baked });
  const own = ownNumbers(m, 'leaf', { size, through });
  let base = null;
  addPatch(m, {
    key: 'leaf', share: `${baked}`,
    setup() { base = null; },
    color: c => { const k = noise127(positionWorld.xz.mul(0.09)).mul(0.3).add(noise127(positionWorld.xz.mul(0.8).add(positionWorld.y)).mul(0.25)).add(baked ? 0.36 : 0.45); const v = cover(c, own.size); base = v.rgb.mul(vec3(k, k.mul(0.96).add(0.03), k.mul(0.9))).toVar(); return vec4(base, v.a); },
    normal: () => normalize(normalViewGeometry),
    emissive: e => { const V = normalize(positionWorld.sub(cameraPosition)); return base ? e.add(base.mul(own.through.add(clamp(dot(V, vec3(THORNMERE_SUN.x, THORNMERE_SUN.y, THORNMERE_SUN.z)), 0, 1).pow(4).mul(own.through.mul(6))))) : e; }
  });
  return m;
}

/* ------------------------------------------------------------------ the forest */

const NEAR = { seg: 22, steps: 16, boughs: 18, subs: 6, spots: 4 };
const FAR = { seg: 6, steps: 6, boughs: 9, subs: 3, spots: 2, twigs: false };
/** The trees there are; each stands in many places, turned and stretched. `far` ones carry fewer, larger cards. */
const KINDS = {
  oldA: { seed: 11, h: 34, rb: 1.25 }, oldB: { seed: 29, h: 29, rb: 1.0, moss: 0.75 }, oldC: { seed: 53, h: 38, rb: 1.5, moss: 0.35 },
  // The oldest of the Tapped Grove (regions/grove-plan.js), twice as thick as the rest.
  elder: { seed: 17, h: 47, rb: 2.55, boughs: 26, subs: 7, moss: 0.6, seg: 34, steps: 22, far: { seg: 12, steps: 9, boughs: 15, subs: 3 } },
  deadA: { seed: 71, h: 27, rb: 0.85, alive: false, moss: 0.35 }, deadB: { seed: 97, h: 32, rb: 1.0, alive: false, moss: 0.2 },
  // The giant beyond the gate: one tree, five times the rest.
  giant: { seed: 131, h: 150, rb: 9.5, boughs: 40, subs: 9, spots: 4, card: 7.5, seg: 40, steps: 30, moss: 0.6 },
  // Struck by lightning and burned: bare wood and char, no twig and no moss (burnt.js).
  ...Object.fromEntries(Object.entries(SNAGS).map(([k, v]) => [k, { ...v, burnt: true }]))
};
/** From far off one bare trunk is as good as another of its sort: these are drawn there as the kind named, stretched to size. */
const FAR_AS = { snagB: 'snagA', deadB: 'deadA' };
const FAR_SNAG = { seg: 7, steps: 7, sides: 3, spans: 2, subs: 0 };
export const LIVING = ['oldA', 'oldB', 'oldC'], DEAD = ['deadA', 'deadB'];

const LEAVES = { leaf: 'spray', limbs: 'limbs', beard: 'beard' };
const pictures = {};
let leafLoad = null;
/** The pictures of leaf, twig and moss: asked for before the world opens (`prepare`), so that no tree is seen bare. One that does not come leaves its cards out. */
export function loadLeaves() {
  if (typeof document === 'undefined' || typeof fetch !== 'function') return Promise.resolve();
  return leafLoad ||= Promise.all(Object.entries(LEAVES).map(([k, file]) => new Promise(done => loadImageTexture(`/textures/thornmere/real/${file}.webp`, t => {
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    pictures[k] = t; done();
  }, () => done()))));
}

/**
 * How wide (a share of `full`) the ring is in which a tree's lighter copy and its full one are both drawn, mixed (dissolve.js), so that no tree
 * is seen to change; and how far a crown reaches to each side, a share of its height.
 */
const RING = 0.1, CROWN = 0.3;
/** Metres: within `CASTS` a tree is drawn wherever the player looks (its shadow may fall into the view); beyond `FULL` its lighter copy stands for it. */
const CASTS = 85, FULL = 105;

export class Forest {
  /** `mats`: { wood } (the bark, vertex coloured), `burnt` the wood of the struck ones; `own` keeps what is made for disposal; `cast` whether near ones throw shadows. */
  constructor({ wood, woodFar = wood, burnt = wood, own = x => x, cast = false, aniso = 4, onTexture = null, full = FULL }) {
    this.full = full;
    this.own = own; this.cast = cast; this.grown = new Map(); this.trees = new Map(); this.stands = []; this.lists = null;
    this.mats = { wood, woodFar, burnt, leaf: own(leafMaterial()), limbs: own(leafMaterial({ through: 0, rough: 0.9, tone: 0xb9ada0 })), beard: own(leafMaterial({ through: 0.16, tone: 0xe9ecdc, rough: 0.95 })) };
    const ring = side => m => own(dissolveAt(m, { at: full, band: full * RING, side }));
    if (full > 0) this.mixed = [1, -1].map(side => Object.fromEntries(Object.entries(this.mats).map(([k, m]) => [k, ring(side)(m)])));
    this.waiting = { leaf: [], limbs: [], beard: [] };
    if (typeof document === 'undefined') return;
    const hang = () => {
      for (const k of Object.keys(LEAVES)) {
        const t = pictures[k]; if (!t || !this.waiting[k]) continue;
        t.anisotropy = aniso; onTexture?.(t);
        this.mats[k].map = t; this.mats[k].needsUpdate = true;
        // A card without its picture is a grey square, so none is shown until it has one.
        for (const m of this.waiting[k]) m.visible = true;
        this.waiting[k] = null;
      }
      this.stale = true;
    };
    hang();
    if (Object.values(this.waiting).some(Boolean)) loadLeaves().then(hang);
  }
  tree(kind, far) {
    const key = `${kind}:${far}`;
    if (!this.grown.has(key)) {
      const k = KINDS[kind], t = k.burnt ? growSnag({ ...k, ...(far ? FAR_SNAG : {}) }) : growTree({ ...(far ? FAR : NEAR), ...k, ...(far ? { card: k.h * 0.15, ...(k.alive === false ? { boughs: 9 } : {}), ...k.far } : {}) });
      for (const g of [t.wood, t.leaf, t.beard]) if (g) this.own(g);
      this.grown.set(key, t);
    }
    return this.grown.get(key);
  }
  /**
   * Trees at `places` [{ kind, x, y, z, s = 1, turn, tall = 1, tilt }]; `tilt` [x, z] the metres its top leans for each metre up. Returns a group that
   * stands for them: it draws nothing, and hiding it hides them. They are drawn by `update`, all the world's trees of one kind together.
   */
  stand(places, name = 'forest') {
    const g = new THREE.Group(); g.name = name; Object.assign(g.userData, { phys: 'ambient', noMerge: true, noBake: true, noWeather: true });
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), turned = new THREE.Quaternion();
    for (const p of places) {
      const s = p.s ?? 1, tall = p.tall ?? 1, h = KINDS[p.kind].h * s * tall, tilt = p.tilt || [0, 0];
      m.compose(V(p.x, p.y, p.z), p.tilt ? q.setFromUnitVectors(UP, V(tilt[0], 1, tilt[1]).normalize()).multiply(turned.setFromAxisAngle(UP, p.turn || 0)) : q.setFromAxisAngle(UP, p.turn || 0), V(s, s * tall, s));
      if (!this.trees.has(p.kind)) this.trees.set(p.kind, []);
      this.trees.get(p.kind).push({ g, x: p.x + tilt[0] * h * 0.5, y: p.y + h * 0.55, z: p.z + tilt[1] * h * 0.5, r: h * 0.62, w: h * CROWN, m: m.toArray() });
    }
    this.stands.push(g);
    return g;
  }
  /** The meshes that draw them, made once every tree has its place. Returned as a group for the scene. */
  plant() {
    // (`onMap`: the pixel map shows their trunks; it leaves out all that is over a head.)
    const all = new THREE.Group(); all.name = 'trees'; Object.assign(all.userData, { phys: 'ambient', onMap: true, noMerge: true, noBake: true, noWeather: true });
    this.lists = [];
    for (const [kind, trees] of this.trees) {
      // A stand's group may itself be placed somewhere (an outline stands at its region): its trees are put into the world's frame once.
      for (const t of trees) { t.g.updateWorldMatrix(true, false); const M = new THREE.Matrix4().multiplyMatrices(t.g.matrixWorld, new THREE.Matrix4().fromArray(t.m)), c = V(t.x, t.y, t.z).applyMatrix4(t.g.matrixWorld); t.m = M.toArray(); t.x = c.x; t.y = c.y; t.z = c.z; }
      // The near and the far copy, each alone; then the two as they are drawn in the ring where they are mixed.
      const lods = [[false], [true], [false, 0], [true, 1]].map(([far, mix]) => {
        if (far && this.trees.has(FAR_AS[kind])) return [];
        if (far ? kind === 'giant' : this.full <= 0 && kind !== 'giant') return [];
        if (mix !== undefined && (kind === 'giant' || !this.mixed)) return [];
        const mats = mix === undefined ? this.mats : this.mixed[mix];
        const t = this.tree(kind, far), parts = [];
        for (const [geo, mat, part] of [[t.wood, KINDS[kind].burnt ? mats.burnt : far ? mats.woodFar : mats.wood, null], [t.leaf, t.alive ? mats.leaf : mats.limbs, t.alive ? 'leaf' : 'limbs'], [t.beard, mats.beard, 'beard']]) {
          if (!geo) continue;
          const mesh = listed(new THREE.InstancedMesh(geo, mat, far ? trees.length + Object.keys(FAR_AS).filter(k => FAR_AS[k] === kind).reduce((n, k) => n + (this.trees.get(k)?.length || 0), 0) : trees.length));
          mesh.name = `${kind}-${part || 'wood'}${far ? '-far' : ''}${mix === undefined ? '' : '-mix'}`; mesh.castShadow = this.cast && !far; mesh.receiveShadow = false;
          Object.assign(mesh.userData, { phys: 'ambient', onMap: !part, noMerge: true, noWeather: true, noBake: true, part, mixedFar: mix === 1 });
          // Leaves last: a picture with holes in it hides nothing until it has been worked out, so what is solid goes first.
          mesh.renderOrder = part ? 3 : 1;
          parts.push(mesh); all.add(mesh);
        }
        return parts;
      });
      this.lists.push({ kind, trees, lods });
    }
    // One that borrows its far shape: its own list of places for it, and the count kept with the shape's.
    for (const L of this.lists) {
      const as = this.lists.find(q => q.kind === FAR_AS[L.kind]); if (!as) continue;
      const a = KINDS[L.kind], b = KINDS[as.kind], fit = new THREE.Matrix4().makeScale(a.rb / b.rb, a.h / b.h, a.rb / b.rb);
      as.guests = [...(as.guests || []), L]; for (const t of L.trees) t.far = new THREE.Matrix4().fromArray(t.m).multiply(fit).toArray();
    }
    // Until a frame is drawn (and for whatever only reads the scene) every tree stands there, the light way.
    this.update({ at: new THREE.Vector3(1e5, 0, 0), sees: () => true });
    this.stale = true;
    return all;
  }
  /** Before a frame: the trees the player could see, the near ones in full. Those that could throw a shadow into the view are kept wherever they stand. */
  update(sight) {
    if (!this.lists) return;
    const { x, z } = sight.at;
    const up = new Map(); for (const g of this.stands) { let on = true; for (let k = g; k; k = k.parent) if (!k.visible) on = false; up.set(g, on); }
    const guest = new Map();
    // Those with guests last: by then it is known which of the guests stand far off.
    for (const L of [...this.lists].sort((a, b) => Boolean(a.guests) - Boolean(b.guests))) {
      const { trees, lods, kind } = L, n = [0, 0, 0, 0], away = [[], []];
      // Nearest first: what a near crown covers of a far one then costs nothing.
      for (const t of trees) t.d = Math.hypot(t.x - x, t.z - z);
      trees.sort((a, b) => a.d - b.d);
      for (const t of trees) {
        if (!up.get(t.g)) continue;
        const d = t.d, is = kind === 'giant' ? 0 : this.full <= 0 ? 1 : inBand(d, t.w || 0, this.full, this.full * RING);
        if (d > (this.cast ? CASTS : 0) && !sight.sees(t.x, t.y, t.z, t.r)) continue;
        for (const l of is === 2 ? [2, 3] : [is]) {
          if (l % 2 && t.far) { away[l >> 1].push(t.far); continue; }
          for (const mesh of lods[l]) mesh.instanceMatrix.array.set(t.m, n[l] * 16);
          n[l]++;
        }
      }
      guest.set(L, away);
      for (const G of L.guests || []) for (const l of [1, 3]) for (const m of guest.get(G)[l >> 1]) { for (const mesh of lods[l]) mesh.instanceMatrix.array.set(m, n[l] * 16); n[l]++; }
      lods.forEach((parts, l) => { for (const mesh of parts) close(mesh, mesh.userData.part && !this.mats[mesh.userData.part].map ? 0 : n[l]); });
    }
  }
  /** Hanks of moss hanging where the list says [{ x, y, z, L, w, turn }]: from a log, a beam, a bough of something that is not one of the trees. */
  hanks(list, name = 'hanging-moss') {
    if (!this.hank) {
      this.hank = [0, 1, 2, 3].map(i => { const o = fresh(), c = V(0, 0, -4); hang(o, V(), 0, 1, 1, i, c); hang(o, V(0.04, 0, 0.05), 1.3, 0.8, 0.8, (i + 1) % 4, c); return this.own(done(o)); });
    }
    const g = new THREE.Group(); g.name = name; g.userData.noMerge = true;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    this.hank.forEach((geo, i) => {
      const mine = list.filter((_, k) => k % 4 === i); if (!mine.length) return;
      const mesh = new THREE.InstancedMesh(geo, this.mats.beard, mine.length);
      mine.forEach((p, k) => mesh.setMatrixAt(k, m.compose(V(p.x, p.y, p.z), q.setFromAxisAngle(UP, p.turn || 0), V(p.w, p.L, p.w))));
      mesh.computeBoundingSphere(); mesh.userData.noMerge = true; mesh.userData.phys = 'ambient'; mesh.userData.noWeather = true;
      if (this.waiting.beard) { mesh.visible = false; this.waiting.beard.push(mesh); }
      g.add(mesh);
    });
    return g;
  }
}
