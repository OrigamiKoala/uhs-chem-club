/**
 * events.js — what goes wrong at the start of each quest, as something that happens: the harbour freezing round a boat,
 * a roof coming down, a label being scraped off. One builder a kind; the kinds and their lengths are `EVENTS` in
 * `src/npc/intros/scene-plan.js`, and `pixel/intro-events.js` draws the same kinds for 3D Off.
 *
 * `buildEvent(kit, def, ground)` gives `{ group, focus, foot, size, height, set(p, t, run) }`:
 *   focus   where the camera looks, in the group's frame (which faces the camera along +z)
 *   foot    the solid part's radius, for walls and the crew's walk; what lies flat may reach further
 *   size    how far what it does can be seen to reach, which is what the shot must hold
 *   set     0 is before it happened, which is also how it looks once its quest is solved; 1 is what it left
 */
import * as THREE from 'three';
import { Build, seg, lerp, clamp01, rnd, noise2, sackGeo, sacking } from './event-kit.js';
import { addDrum, movingPart } from './props.js';
import { buildCloak } from './cloak.js';

const E = {};
const C = hex => new THREE.Color(hex);
const V = (...a) => new THREE.Vector3(...a);
const TAU = Math.PI * 2;
const chip = (w = 0.2, h = 0.14, d = 0.17) => { const g = new THREE.DodecahedronGeometry(0.5, 0); g.scale(w * 2, h * 2, d * 2); g.userData.half = h; return g; };
const shardGeo = (s = 0.2) => { const g = new THREE.BufferGeometry().setFromPoints([V(-s, -s * 0.6, 0), V(s * 0.9, -s * 0.3, 0), V(0.1 * s, s, 0)]); g.computeVertexNormals(); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6), 2)); return g; };
/** Colour `mat` between two colours. */
const mix = (mat, a, b, k) => mat.color.copy(a).lerp(b, k);

/** A drum that can move, standing at `at`. */
function drumOn(b, at, color, opts) {
  const g = b.mover(at);
  addDrum(b.kit, g, [0, 0, 0], color, opts);
  return b.still(g);
}

/** An open steel tub with liquid: returns the liquid's mesh, its material and `level(k)`, 0 empty to 1 brim. */
function tub(b, { at = [0, 0, 0], r = 0.75, h = 0.95, color, clear = 0.9, wall = b.kit.steel() }) {
  b.lathe(wall, [[0.01, 0.06], [r, 0.06], [r + 0.03, 0.1], [r + 0.03, h - 0.03], [r + 0.07, h], [r + 0.05, h + 0.04], [r - 0.01, h + 0.02], [r - 0.02, 0.12], [0.01, 0.1]], at, null, undefined, 36);
  for (let i = 0; i < 3; i++) b.box(b.kit.darkSteel(), [0.16, 0.08, 0.1], [at[0] + Math.sin(i * TAU / 3) * r * 0.8, at[1] + 0.03, at[2] + Math.cos(i * TAU / 3) * r * 0.8]);
  for (const y of [0.3, 0.72]) b.mesh(new THREE.TorusGeometry(r + 0.035, 0.014, 6, 36), b.kit.darkSteel(), [at[0], at[1] + h * y, at[2]], [Math.PI / 2, 0, 0]);
  const mat = b.own({ color, roughness: 0.12, metalness: 0, transparent: true, opacity: clear });
  const top = movingPart(b.mesh(new THREE.CylinderGeometry(r - 0.03, r - 0.03, 0.04, 36), mat, at));
  return { mat, top, level: k => { top.position.y = at[1] + 0.12 + (h - 0.2) * k; }, y: k => at[1] + 0.14 + (h - 0.2) * k, r };
}

/** A pipe on its stands along x. */
function pipeRun(b, { len = 4.4, y = 1.0, z = 0, r = 0.14, mat = b.kit.steel(), from = -len / 2, to = len / 2, flange = true }) {
  const n = to - from;
  b.cyl(mat, [r, r, n, 20], [(from + to) / 2, y, z], [0, 0, Math.PI / 2]);
  if (flange) for (const x of [from + 0.08, to - 0.08]) {
    b.cyl(b.kit.darkSteel(), [r + 0.09, r + 0.09, 0.05, 20], [x, y, z], [0, 0, Math.PI / 2]);
    for (let i = 0; i < 6; i++) b.cyl(b.kit.steel(), [0.014, 0.014, 0.1, 6], [x, y + Math.sin(i * TAU / 6) * (r + 0.055), z + Math.cos(i * TAU / 6) * (r + 0.055)], [0, 0, Math.PI / 2]);
  }
  for (const x of [from + 0.5, to - 0.5]) {
    b.box(b.kit.darkSteel(), [0.09, y - r, 0.09], [x, (y - r) / 2, z]);
    b.box(b.kit.darkSteel(), [0.34, 0.03, 0.34], [x, 0.015, z]);
    b.mesh(new THREE.TorusGeometry(r + 0.012, 0.018, 6, 20), b.kit.darkSteel(), [x, y, z], [0, Math.PI / 2, 0]);
  }
}

/** A round dial facing +z on `parent`: `turn(k)` swings the needle, 0 to 1. */
function dial(b, at, r, { parent = b.group, danger = 0.72 } = {}) {
  const K = b.kit, face = K.mat('dialFace', () => new THREE.MeshStandardMaterial({ color: 0xe8e3d4, roughness: 0.6 })), red = K.paint(0xa8281e), ink = K.paint(0x1b1a18);
  b.cyl(K.darkSteel(), [r + 0.035, r + 0.035, 0.08, 32], at, [Math.PI / 2, 0, 0], parent);
  b.cyl(face, [r, r, 0.012, 32], [at[0], at[1], at[2] + 0.041], [Math.PI / 2, 0, 0], parent);
  const ang = k => (0.75 - 1.5 * k) * Math.PI;
  for (let i = 0; i <= 10; i++) {
    const a = ang(i / 10), hot = i / 10 >= danger;
    b.box(hot ? red : ink, [r * 0.035, r * (i % 5 ? 0.12 : 0.2), 0.006], [at[0] + Math.sin(-a) * -r * 0.82, at[1] + Math.cos(a) * r * 0.82, at[2] + 0.05], [0, 0, a], parent);
  }
  const hub = new THREE.Group();
  hub.position.set(at[0], at[1], at[2] + 0.062);
  hub.userData.noMerge = true;
  parent.add(hub);
  b.box(red, [r * 0.045, r * 0.78, 0.008], [0, r * 0.3, 0], null, hub);
  b.cyl(ink, [r * 0.08, r * 0.08, 0.02, 12], [0, 0, 0], [Math.PI / 2, 0, 0], hub);
  hub.traverse(o => { if (o.isMesh) movingPart(o); });
  return { turn: k => { hub.rotation.z = ang(k); } };
}

/* ---------------- water and cold ---------------- */

/** Water freezing over. opts: r, boat, trough */
E.freeze = (b, { r = 7, boat = false, trough = false }) => {
  const K = b.kit;
  if (trough) {
    b.box(K.wood(), [2.6, 0.07, 0.9], [0, 0.32, 0]);
    for (const z of [-0.47, 0.47]) b.box(K.wood(), [2.7, 0.5, 0.06], [0, 0.55, z]);
    for (const x of [-1.32, 1.32]) b.box(K.wood(), [0.06, 0.5, 0.96], [x, 0.55, 0]);
    for (const x of [-1.0, 1.0]) { b.box(K.wood(), [0.1, 0.32, 1.0], [x, 0.16, 0]); b.box(K.darkSteel(), [0.05, 0.52, 1.02], [x * 0.55, 0.55, 0]); }
    const water = b.own({ color: 0x3f6a78, roughness: 0.08, metalness: 0 });
    const top = movingPart(b.box(water, [2.56, 0.05, 0.88], [0, 0.66, 0]));
    const cup = b.mover([0.5, 0.75, 0.1]);
    b.lathe(K.zinc(), [[0.001, 0], [0.08, 0], [0.1, 0.18], [0.09, 0.18], [0.07, 0.02], [0.001, 0.02]], [0, 0, 0], null, cup, 16);
    b.still(cup);
    const rime = b.sheet({ r: 1.9, color: 0xf2f7fa, tint: 0xcfe0ea, rough: 0.9, at: [0, 0], seed: 4, thick: 0.012, rag: 0.3, soft: 0.4 });
    const spikes = b.debris({ n: 26, geo: new THREE.ConeGeometry(0.05, 0.3, 5), mat: K.ice(), from: [0, 0.72, 0], spread: 0.42, size: [0.5, 1.1], ground: () => 0.7, seed: 3 });
    b.on((p, t) => {
      const k = seg(p, 0.1, 0.8);
      mix(water, C(0x3f6a78), C(0xdbe9f1), k); water.roughness = lerp(0.08, 0.55, k);
      top.position.y = 0.66 + 0.05 * k + (1 - k) * 0.006 * Math.sin(t * 2.4);
      cup.position.y = 0.72 + 0.03 * k + (1 - k) * 0.018 * Math.sin(t * 2); cup.rotation.z = lerp(0.1 * Math.sin(t * 1.7), 0.5, k);
      rime.set(seg(p, 0.3, 1)); spikes.set(seg(p, 0.45, 1));
    });
    return b.done({ focus: [0, 0.6, 0], foot: 1.45, size: 2.2, height: 1 });
  }
  const ice = b.sheet({ r, color: 0xf0f6f9, tint: 0xa9c9d8, rough: 0.42, at: [0, 0], seed: 2, thick: 0.1, rag: 0.22, level: 0, grain: 0.9 });
  // Plates of it pushed up over one another where it closed on the hull and the quay: thin, broken-edged, nearly level.
  const plate = new THREE.Shape([[-0.62, -0.3], [-0.1, -0.52], [0.5, -0.36], [0.66, 0.12], [0.2, 0.46], [-0.42, 0.38]].map(q => new THREE.Vector2(...q)));
  const slab = new THREE.ExtrudeGeometry(plate, { depth: 0.09, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.02, bevelSegments: 1 });
  slab.rotateX(-Math.PI / 2);
  const rough = K.mat('iceplate', () => new THREE.MeshStandardMaterial({ color: 0xdcebf2, roughness: 0.55, metalness: 0 }));
  const blocks = b.debris({ n: 60, geo: slab, mat: rough, from: [0, -0.3, 0], spread: r * 0.86, up: 0.02, size: [0.5, 1.6], tilt: 0.16, ground: () => 0.02, seed: 8 });
  const steps = [(p) => { ice.set(seg(p, 0, 0.92)); blocks.set(seg(p, 0.35, 1)); }];
  if (boat) {
    const g = b.mover([0, 0, 0]);
    // A workboat: planked hull drawn section by section, a deck, a green wheelhouse, a mast with its lamp.
    const hull = new THREE.BufferGeometry(), pos = [], idx = [], N = 14, M = 9;
    for (let i = 0; i <= N; i++) {
      const u = i / N, x = -2.7 + 5.6 * u, half = 1.05 * Math.pow(Math.sin(Math.PI * clamp01(0.17 + 0.83 * (1 - u))), 0.55) * (u > 0.98 ? 0.06 : 1), sheer = 0.72 + 0.5 * u * u;
      for (let j = 0; j < M; j++) { const a = j / (M - 1) * Math.PI; pos.push(x, sheer - Math.pow(Math.sin(a), 0.7) * (1.2 + 0.3 * u * u), Math.cos(a) * half * (1 - 0.22 * Math.sin(a))); }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < M - 1; j++) { const q = i * M + j; idx.push(q, q + 1, q + M, q + 1, q + M + 1, q + M); }
    hull.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hull.setIndex(idx); hull.computeVertexNormals();
    hull.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pos.length / 3 * 2).map((_, i) => (i % 2 ? pos[(i >> 1) * 3 + 1] : pos[(i >> 1) * 3])), 2));
    const planks = b.own({ color: 0x5a4634, roughness: 0.85, side: THREE.DoubleSide });
    b.mesh(hull, planks, [0, 0, 0], null, g);
    b.box(K.wood(), [4.4, 0.06, 1.72], [-0.3, 0.6, 0], null, g);
    // The rubbing strake, along the top of the planking on both sides.
    for (const j of [0, M - 1]) b.tube(K.paint(0x2c2a26), Array.from({ length: N + 1 }, (_, i) => { const q = (i * M + j) * 3; return [pos[q], pos[q + 1], pos[q + 2]]; }), 0.05, g);
    // Her transom: the stern closed off with planks.
    const stern = new THREE.Shape(Array.from({ length: M }, (_, j) => new THREE.Vector2(pos[j * 3 + 2], pos[j * 3 + 1])));
    b.mesh(new THREE.ExtrudeGeometry(stern, { depth: 0.05, bevelEnabled: false }), K.wood(), [-2.72, 0, 0], [0, -Math.PI / 2, 0], g);
    const green = K.paint(0x2f6b45);
    b.box(green, [1.3, 0.75, 1.2], [-1.2, 1.0, 0], null, g);
    for (const [x, z] of [[-1.82, -0.57], [-1.82, 0.57], [-0.58, -0.57], [-0.58, 0.57]]) b.box(green, [0.07, 0.62, 0.07], [x, 1.68, z], null, g);
    b.box(K.glass(), [0.02, 0.56, 1.06], [-0.57, 1.66, 0], null, g); for (const z of [-0.59, 0.59]) b.box(K.glass(), [1.2, 0.56, 0.02], [-1.2, 1.66, z], null, g);
    b.box(green, [1.55, 0.08, 1.45], [-1.2, 2.02, 0], [0, 0, 0.03], g);
    b.cyl(K.wood(), [0.035, 0.05, 2.2, 8], [0.5, 1.7, 0], null, g);
    for (let i = 0; i < 3; i++) b.box(K.wood(), [0.6, 0.34, 0.46], [1.05 + (i % 2) * 0.64, 0.8 + (i > 1 ? 0.36 : 0), i === 1 ? 0.25 : -0.2], [0, i * 0.2, 0], g);
    b.still(g);
    g.scale.setScalar(1.1);
    steps.push((p, t) => {
      const k = seg(p, 0.12, 0.62), live = 1 - k;
      g.position.y = -0.1 + live * 0.09 * Math.sin(t * 1.3) + 0.26 * k;
      g.rotation.set(lerp(0.05 * Math.sin(t * 1.1), 0.17, k), 0.35, lerp(0.03 * Math.sin(t * 0.9), 0.06, k));
    });
  }
  b.on((p, t) => steps.forEach(s => s(p, t)));
  return b.done({ focus: [0, boat ? 0.8 : 0.2, 0], foot: boat ? 3 : 1, size: r * 0.8, height: 2.4 });
};

/** Frost growing along a pipe or over a tank. opts: what 'pipe'|'tank', clamp (a side pipe bolted on), leak (gas out of a pinhole), needle (the tank's dial, before and after) */
E.frost = (b, { what = 'pipe', clamp = false, leak = false, needle = [0.62, 0.62] }) => {
  const K = b.kit;
  const white = K.mat('rime', () => new THREE.MeshStandardMaterial({ color: 0xeef5f8, roughness: 0.95 }));
  const breath = b.plume({ at: [0, 0.35, 0.3], n: 30, color: 0xeaf4fa, size: 0.7, rise: 0.4, wide: 1.6, life: 4 });
  const cones = [];
  if (what === 'tank') {
    b.lathe(K.steel(), [[0.001, 0.3], [0.5, 0.34], [0.86, 0.5], [0.9, 0.62], [0.9, 2.1], [0.84, 2.24], [0.5, 2.42], [0.12, 2.46], [0.12, 2.62], [0.001, 2.62]], [0, 0, 0], null, undefined, 36);
    for (let i = 0; i < 4; i++) b.box(K.darkSteel(), [0.12, 0.62, 0.12], [Math.sin(i * TAU / 4 + 0.8) * 0.72, 0.31, Math.cos(i * TAU / 4 + 0.8) * 0.72]);
    const d = dial(b, [0, 1.7, 0.95], 0.2);
    b.cyl(K.steel(), [0.05, 0.05, 1.1, 10], [0.9, 2.52, 0], [0, 0, Math.PI / 2]);
    const coat = b.mover([0, 0.5, 0]);
    b.lathe(white, [[0.6, 0.0], [0.915, 0.1], [0.925, 0.5], [0.918, 1.0], [0.925, 1.55], [0.87, 1.74], [0.5, 1.95]], [0, 0, 0], null, coat, 36); b.still(coat);
    for (let i = 0; i < 16; i++) cones.push([Math.sin(i * TAU / 16) * 0.86, 0.56, Math.cos(i * TAU / 16) * 0.86, 0.2 + 0.3 * rnd(i * 3)]);
    b.on(p => { const k = seg(p, 0.05, 0.85); coat.scale.set(lerp(0.96, 1, clamp01(k * 8)), Math.max(0.002, k), lerp(0.96, 1, clamp01(k * 8))); d.turn(lerp(needle[0], needle[1], k)); });
  } else {
    pipeRun(b, { len: 5 });
    b.mesh(new THREE.TorusGeometry(0.24, 0.028, 8, 28), K.paint(0x8c2a1e), [1.1, 1.38, 0], [Math.PI / 2, 0, 0]); b.cyl(K.steel(), [0.025, 0.025, 0.3, 8], [1.1, 1.24, 0]);
    if (clamp) {
      // Somebody's own pipe, dropped onto the main one and its bolts run home.
      const on = b.mover([-0.6, 1.0, 0]); b.tube(K.copper(), [[0, 0.05, 0.1], [0, 0.1, 0.5], [0.2, -0.2, 0.85], [0.3, -0.75, 0.95], [0.1, -0.94, 1.3], [-0.5, -0.95, 1.7]], 0.05, on);
      b.box(K.rust(), [0.3, 0.42, 0.42], [0, 0, 0], null, on); b.still(on);
      const bolts = [-0.14, 0.14].map(y => { const g = b.mover([-0.6, 1.0 + y, 0]); b.cyl(K.steel(), [0.02, 0.02, 0.5, 6], [0, 0, 0.05], [Math.PI / 2, 0, 0], g); b.cyl(K.steel(), [0.045, 0.045, 0.04, 6], [0, 0, 0.3], [Math.PI / 2, 0, 0], g); b.still(g); return [g, y]; });
      b.on(p => { const k = clamp01(p / 0.16), y = 1.0 + 1.1 * (1 - k * k); on.position.y = y; on.rotation.z = 0.25 * (1 - k); bolts.forEach(([g, dy], i) => { const q = seg(p, 0.16 + i * 0.1, 0.27 + i * 0.1); g.position.set(-0.6, y + dy, 0.4 * (1 - q)); g.rotation.z = -14 * q; g.scale.setScalar(k < 1 ? 0.0001 : 1); }); });
    }
    if (leak) { const hiss = b.jet({ at: [0.2, 1.05, 0.16], dir: [0.25, 0.75, 1.0], n: 54, color: 0xeaf2f6, size: 0.26, wide: 0.22, life: 0.55 }); b.on((p, t) => hiss.set(0.5 * seg(p, 0, 0.12), t)); }
    const coat = b.mover([-2.45, 1.0, 0]);
    const g = new THREE.CylinderGeometry(0.18, 0.18, 4.9, 22, 40, true), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) { const s = 1 + 0.16 * rnd(i % 23 + Math.floor(i / 23) * 5.1); a.setX(i, a.getX(i) * s); a.setZ(i, a.getZ(i) * s); }
    g.computeVertexNormals(); g.rotateZ(Math.PI / 2); g.translate(2.45, 0, 0);
    b.mesh(g, white, [0, 0, 0], null, coat); b.still(coat);
    for (let i = 0; i < 22; i++) cones.push([-2.3 + i * 0.215, 0.84, 0.03 * Math.sin(i * 4), 0.12 + 0.34 * rnd(i * 5.1)]);
    b.on(p => { coat.scale.x = Math.max(0.002, seg(p, clamp ? 0.36 : 0.05, clamp ? 0.96 : 0.9)); });
  }
  const im = new THREE.InstancedMesh(K.own(new THREE.ConeGeometry(0.035, 1, 7).rotateX(Math.PI).translate(0, -0.5, 0)), K.ice(), cones.length);
  im.userData.noMerge = true; im.frustumCulled = false; b.group.add(im);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  const ground = b.sheet({ r: 1.9, color: 0xf1f6f9, tint: 0xd5e3ec, rough: 0.95, thick: 0.012, rag: 0.32, soft: 0.4, seed: 6, squash: what === 'pipe' ? 0.6 : 1 });
  let was = -1;
  b.on((p, t) => {
    if (p !== was) {
      was = p;
      cones.forEach(([x, y, z, l], i) => { const k = seg(p, 0.35 + 0.4 * (i / cones.length), 0.55 + 0.45 * (i / cones.length)); im.setMatrixAt(i, M.compose(V(x, y, z), Q, V(lerp(0.01, 1.2, k), Math.max(0.0001, l * k), lerp(0.01, 1.2, k)))); });
      im.instanceMatrix.needsUpdate = true;
    }
    ground.set(seg(p, 0.4, 1)); breath.set(0.16 * seg(p, 0.15, 0.6), t);
  });
  return b.done({ focus: [0, what === 'tank' ? 1.4 : 0.95, 0], foot: what === 'tank' ? 1.1 : 1.7, size: 2.6, height: what === 'tank' ? 2.7 : 1.4 });
};

/** A puddle that dries to nothing, or a stove's worth of ice going to water. opts: color */
E.dry = (b, { color = 0x4f7480 }) => {
  const K = b.kit;
  // A dinted tray where the water was put down, and the bucket it came from.
  b.box(K.zinc(), [2.9, 0.05, 2.1], [0, 0.025, 0]); for (const z of [-1.05, 1.05]) b.box(K.zinc(), [2.9, 0.12, 0.05], [0, 0.07, z]); for (const x of [-1.45, 1.45]) b.box(K.zinc(), [0.05, 0.12, 2.1], [x, 0.07, 0]);
  b.lathe(K.steel(), [[0.001, 0.02], [0.16, 0.02], [0.21, 0.4], [0.19, 0.4], [0.145, 0.05], [0.001, 0.05]], [1.9, 0.02, 0.3], null, undefined, 24);
  const stain = b.sheet({ r: 1.02, squash: 0.82, color: 0xe7ecee, tint: 0xb9c4c8, rough: 0.95, thick: 0.004, level: 0.055, rag: 0.2, seed: 9 }); stain.set(1);
  const wet = b.sheet({ r: 1.0, squash: 0.8, color, tint: color, rough: 0.05, metal: 0.1, thick: 0.02, level: 0.062, rag: 0.2, seed: 9, opacity: 0.86 });
  const mist = b.puffs({ n: 60, color: 0xe6eef2, size: 0.7 });
  b.on((p, t) => {
    wet.set(1 - 0.93 * seg(p, 0.1, 1));
    mist.set(0.3 * Math.sin(Math.PI * clamp01(p * 0.86 + 0.04)) + 0.05, (i, o) => { const a = (i / 60 + t * 0.22) % 1, an = i * 2.4, r = 0.95 * Math.sqrt(rnd(i)) * (1 - 0.6 * p); o[0] = Math.cos(an) * r + a * 0.5; o[1] = 0.12 + a * 1.5; o[2] = Math.sin(an) * r * 0.8; });
  });
  return b.done({ focus: [0, 0.35, 0], foot: 1.55, size: 1.9, height: 0.6 });
};

/** A burner playing on a block of ice. */
E.torch = (b, { long = false }) => {
  const K = b.kit;
  b.box(K.darkSteel(), [1.9, 0.06, 1.2], [0, 0.42, 0]); for (const [x, z] of [[-0.85, -0.5], [0.85, -0.5], [-0.85, 0.5], [0.85, 0.5]]) b.box(K.darkSteel(), [0.07, 0.42, 0.07], [x, 0.21, z]);
  const block = b.mover([0, 0.45, 0]);
  const g = new THREE.BoxGeometry(1.15, 0.9, 0.8, 7, 6, 5), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const q = V(a.getX(i), a.getY(i), a.getZ(i)), s = 1 - 0.1 * Math.pow(q.length() / 0.8, 3) + 0.03 * Math.sin(q.x * 9 + q.y * 7 + q.z * 11); a.setXYZ(i, q.x * s, q.y * s + 0.42, q.z * s); }
  g.computeVertexNormals(); b.mesh(g, K.ice(), [0, 0, 0], null, block); b.still(block);
  b.cyl(K.paint(0x8c2a1e), [0.15, 0.15, 0.75, 20], [1.55, 0.38, 0.25]); b.cyl(K.steel(), [0.05, 0.12, 0.12, 16], [1.55, 0.81, 0.25]);
  b.tube(K.rubber(), [[1.55, 0.88, 0.25], [1.5, 1.2, 0.3], [1.2, 1.15, 0.3], [0.95, 0.95, 0.15]], 0.022); b.cyl(K.copper(), [0.035, 0.05, 0.4, 12], [0.82, 0.92, 0.1], [0, 0, Math.PI / 2 - 0.2]);
  const thermo = b.mover([-0.35, 1.15, 0.2]); b.cyl(K.glass(), [0.03, 0.03, 0.8, 10], [0, 0.2, 0], null, thermo); b.cyl(K.paint(0xb3261c), [0.014, 0.014, 0.42, 8], [0, 0, 0], null, thermo); b.still(thermo);
  const flame = b.jet({ at: [0.62, 0.88, 0.08], dir: [-0.42, -0.08, 0], n: 44, color: 0x6fa8ff, size: 0.17, wide: 0.12, life: 0.24, glow: true });
  const drip = b.jet({ at: [-0.1, 0.42, 0.62], dir: [0, -0.05, 0.05], n: 16, color: 0xbcd6e2, size: 0.05, fall: 0.9, wide: 0.5, life: 0.6 });
  const wet = b.sheet({ r: 1.5, at: [0, 0.5], color: 0x6f8c98, tint: 0x4e6b78, rough: 0.06, thick: 0.008, opacity: 0.75, seed: 3 });
  b.on((p, t) => { const k = seg(p, 0.08, 1); block.scale.set(lerp(1, long ? 0.55 : 0.8, k), lerp(1, long ? 0.45 : 0.74, k), lerp(1, 0.8, k)); thermo.position.y = lerp(1.15, long ? 0.78 : 0.98, k); flame.set(p > 0.02 ? 0.75 : 0, t); drip.set(0.8 * seg(p, 0.12, 0.3), t); wet.set(seg(p, 0.2, 1)); });
  return b.done({ focus: [0, 0.85, 0], foot: 1.35, size: 1.9, height: 1.6 });
};

/** A saw biting a block, and its blade giving way. */
E.saw = (b, { color = 0xb6d8ee }) => {
  const K = b.kit;
  for (const x of [-0.8, 0.8]) { b.box(K.wood(), [0.14, 0.6, 0.14], [x, 0.3, -0.35]); b.box(K.wood(), [0.14, 0.6, 0.14], [x, 0.3, 0.35]); b.box(K.wood(), [0.16, 0.12, 1.1], [x, 0.62, 0]); }
  const ice = b.own({ color, roughness: 0.12, transparent: true, opacity: 0.86 });
  b.box(ice, [2.2, 0.62, 0.8], [0, 0.99, 0]); b.box(K.frost(), [0.02, 0.17, 0.82], [0.2, 1.24, 0]);
  const saw = b.mover([0.2, 1.42, 0]);
  const half = (s, m) => { b.box(K.zinc(), [0.012, 0.16, 0.86], [0, 0, 0.43 * s], null, m); for (let i = 0; i < 12; i++) b.mesh(new THREE.ConeGeometry(0.03, 0.06, 3), K.zinc(), [0, -0.1, (0.05 + i * 0.07) * s], [Math.PI, 0, 0], m); b.box(K.wood(), [0.05, 0.34, 0.06], [0, 0.08, 0.88 * s], null, m); };
  half(-1, saw); const broke = new THREE.Group(); broke.userData.noMerge = true; saw.add(broke); half(1, broke); b.still(broke); b.still(saw);
  const chips = b.debris({ n: 34, geo: chip(0.05, 0.04, 0.05), mat: K.frost(), from: [0.2, 1.2, 0.1], spread: 1.1, up: 0.5, seed: 12 });
  const gy = b.ground(0.7, 1.5);
  b.on((p, t, run) => {
    const s = p > 0 && p < 0.55 && run !== null ? Math.sin(t * 13) * 0.16 : 0, k = seg(p, 0.58, 0.82);
    saw.position.z = s; chips.set(seg(p, 0.05, 0.75));
    broke.position.set(0.5 * k, (gy - 1.38) * k * k + 0.9 * k * (1 - k), 0.75 * k - s * k); broke.rotation.set(1.3 * k, 0.8 * k, 1.5 * k);
  });
  return b.done({ focus: [0.2, 1.1, 0.1], foot: 1.3, size: 1.7, height: 1.6 });
};

/* ---------------- liquids ---------------- */

/** Something spilt. opts: from 'drum'|'tank'|'pipe'|'cart', color, tint, n, r, cloudy, fizz */
E.spill = (b, { from = 'drum', color = 0x5d8db0, tint = color, n = 2, r = 3, band = 0xc9a23a, body = 0x4d5b4a, crust = false, clear = pale(color) && !crust }) => {
  const K = b.kit;
  let mouth = [0, 0.3, 0.6], fall = 0.4, dir = [0, 0, 0.5], foot = 1.2, run = null;
  if (from === 'drum' || from === 'cart') {
    const base = from === 'cart' ? 0.52 : 0;
    if (from === 'cart') {
      b.box(K.wood(), [2.2, 0.1, 1.2], [0, 0.46, -0.3]); for (const z of [-0.88, 0.28]) b.box(K.wood(), [2.2, 0.2, 0.05], [0, 0.6, z - 0.02]);
      for (const [x, z] of [[-0.7, -0.98], [0.7, -0.98], [-0.7, 0.38], [0.7, 0.38]]) { b.mesh(new THREE.TorusGeometry(0.27, 0.05, 8, 24), K.rubber(), [x, 0.32, z]); b.cyl(K.darkSteel(), [0.08, 0.08, 0.1, 12], [x, 0.32, z], [Math.PI / 2, 0, 0]); for (let i = 0; i < 4; i++) b.box(K.steel(), [0.5, 0.03, 0.03], [x, 0.32, z], [0, 0, i * Math.PI / 4]); }
      b.cyl(K.darkSteel(), [0.03, 0.03, 1.2, 8], [-1.6, 0.5, -0.3], [0, 0, Math.PI / 2 - 0.35]);
    }
    for (let i = 1; i < n; i++) addDrum(K, b.group, [-0.7 * i + 0.2, base, -0.35 - 0.12 * (i % 2)], body, { band });
    const d = drumOn(b, [0.55, base, -0.25], body, { band, lid: false });
    const gy = b.ground(0.75, 0.75);
    run = p => { const k = seg(p, 0.04, 0.3); d.rotation.x = Math.PI / 2 * k; d.position.set(0.55, lerp(base, gy + 0.3, k * k), lerp(-0.25, base ? 0.62 : 0.15, k)); };
    mouth = [0.55, 0.28, base ? 1.5 : 1.05]; foot = from === 'cart' ? 1.5 : 1.15;
  } else if (from === 'tank') {
    b.lathe(K.steel(), [[0.001, 0.45], [0.7, 0.45], [0.75, 0.5], [0.75, 2.2], [0.6, 2.36], [0.001, 2.42]], [0, 0, -0.2], null, undefined, 36);
    for (let i = 0; i < 4; i++) b.box(K.darkSteel(), [0.1, 0.5, 0.1], [Math.sin(i * TAU / 4 + 0.8) * 0.62, 0.25, -0.2 + Math.cos(i * TAU / 4 + 0.8) * 0.62]);
    b.box(K.rust(), [0.34, 0.5, 0.03], [0.1, 0.95, 0.545], [0, 0, 0.2]);
    const crack = movingPart(b.mesh(new THREE.PlaneGeometry(0.06, 0.42), K.paint(0x0d0c0b), [0.1, 0.95, 0.568], [0, 0, 0.25]));
    run = p => crack.scale.set(1, Math.max(0.01, seg(p, 0, 0.15)), 1);
    mouth = [0.1, 0.9, 0.6]; dir = [0, 0.02, 0.75]; fall = 0.95;
  } else {
    pipeRun(b, { len: 3.4, z: -0.2 });
    const joint = b.mover([0, 1.0, -0.2]); b.cyl(K.rust(), [0.21, 0.21, 0.3, 18], [0, 0, 0], [0, 0, Math.PI / 2], joint); b.still(joint);
    run = p => { const k = seg(p, 0, 0.14); joint.rotation.x = 0.3 * k; joint.position.x = 0.05 * k; };
    mouth = [0, 0.88, -0.05]; dir = [0, 0, 0.55]; fall = 0.9;
  }
  const jet = b.jet({ at: mouth, dir, n: 46, color, size: 0.17, fall, wide: 0.1, life: 0.55, floor: b.ground(mouth[0], mouth[2] + 0.4) + 0.05 });
  const pool = b.sheet({ r, at: [mouth[0], mouth[2] + 0.9], color, tint, rough: 0.08, thick: 0.02, squash: 0.72, seed: 5, rag: 0.36, wet: true, clear });
  const bits = crust ? b.debris({ n: 34, geo: chip(0.05, 0.05, 0.05), mat: K.paint(tint), from: [mouth[0], 0.03, mouth[2] + 0.9], spread: r * 0.6, up: 0.02, size: [0.5, 1.4], seed: 2 }) : null;
  b.on((p, t) => { run(p); jet.set(0.8 * seg(p, 0.16, 0.24) * (1 - seg(p, 0.86, 1)), t); pool.set(seg(p, 0.2, 1)); bits?.set(seg(p, 0.6, 1)); });
  return b.done({ focus: [0.1, 0.45, 0.9], foot, size: r * 0.9 + 0.5, height: 1.4, wet: [mouth[0], mouth[2] + 0.9, r * 0.92] });
};

/**
 * A tub, or a row of them, whose liquid changes. opts: n tubs, from/to colours, level [before, after], levelB, bubbles,
 * grit (a solid drops out), pour (a hose or drum feeds it), clamps (two leads and metal growing on one), solid (what is
 * tipped in dissolves), lids, coat (tools in it take a coat of this colour)
 */
E.vat = (b, { n = 1, from = 0x5d8db0, to = 0x5d8db0, colors = null, level = [0.75, 0.75], levelB = null, bubbles = 0, grit = null, pour = null, clamps = null, solid = null, lids = false, coat = null, steam = 0, streams = null, clear = 0.9 }) => {
  const K = b.kit, r = n === 1 ? 0.95 : 0.66, gap = n === 1 ? 0 : 1.62, list = [];
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * gap, c = colors?.[i] || [from, to], v = tub(b, { at: [x, 0, 0], r, color: c[0], clear });
    const L = i > 0 && levelB ? levelB : level;
    list.push({ v, x, a: C(c[0]), z: C(c[1]), L });
    if (lids) { const lid = b.mover([x, 1.02, 0]); b.cyl(K.darkSteel(), [r + 0.06, r + 0.06, 0.05, 32], [0, 0, 0], null, lid); b.box(K.steel(), [0.3, 0.05, 0.05], [0, 0.07, 0], null, lid); b.still(lid); b.on(p => { const k = seg(p, 0.05 + i * 0.12, 0.4 + i * 0.12); lid.position.set(x, lerp(0.35, 1.02, k), lerp(-1.05, 0, k)); lid.rotation.x = lerp(-1.3, 0, k); }); }
  }
  // What stands by it: a gangboard to work from, a paddle left in.
  b.box(K.wood(), [n * gap + 1.2, 0.07, 0.5], [0, 0.3, -r - 0.42]); for (const s of [-1, 1]) b.box(K.wood(), [0.09, 0.3, 0.46], [s * (n * gap + 0.8) / 2, 0.15, -r - 0.42]);
  if (!clamps && !coat && !lids) b.cyl(K.wood(), [0.025, 0.03, 1.5, 8], [list[0].x - r * 0.4, 1.0, 0], [0.12, 0, 0.42]);
  const y = L => list[0].v.y(L);
  const fx = [];
  if (bubbles) { const f = b.puffs({ n: 56, color: 0xffffff, size: 0.07 }); fx.push((p, t) => f.set(bubbles * seg(p, 0.12, 0.35), (i, o) => { const q = list[i % n], a = (i * 0.173 + t * 0.9) % 1, an = i * 2.4, R = (r - 0.1) * Math.sqrt(rnd(i)); o[0] = q.x + Math.cos(an) * R; o[1] = q.v.top.position.y + 0.02 + a * 0.16; o[2] = Math.sin(an) * R; })); }
  if (steam) { const f = b.plume({ at: [0, 1, 0], n: 40, size: 0.8, rise: 1.9, wide: 0.7, life: 3 }); fx.push((p, t) => f.set(steam * seg(p, 0.1, 0.5), t)); }
  if (grit) for (const q of list) { const bed = b.debris({ n: 60, geo: chip(0.05, 0.03, 0.05), mat: K.paint(grit), from: [q.x, 0.9, 0], spread: r - 0.12, up: 0.02, size: [0.5, 1.5], ground: () => q.v.y(q.L[1]) + 0.02, seed: 7 }); fx.push(p => bed.set(seg(p, 0.35, 1))); }
  if (pour) {
    const x = list[pour.at ?? n - 1].x + r * 0.5;
    b.tube(K.rubber(), [[x + 1.4, 0.05, 0.6], [x + 1.0, 0.1, 0.4], [x + 0.75, 1.0, 0.1], [x + 0.4, 1.55, 0], [x + 0.02, 1.38, 0]], 0.045);
    const f = b.jet({ at: [x, 1.36, 0], dir: [-0.05, 0, 0], n: 34, color: pour.color, size: 0.11, fall: 0.6, wide: 0.05, life: 0.4 });
    fx.push((p, t) => f.set(0.85 * seg(p, 0.05, 0.15) * (1 - seg(p, 0.85, 1)), t));
  }
  if (streams) streams.forEach((c, i) => {
    const s = i ? 1 : -1; b.tube(K.steel(), [[s * 2.1, 1.7, -0.5], [s * 1.2, 1.7, -0.3], [s * 0.45, 1.55, 0]], 0.06);
    const f = b.jet({ at: [s * 0.42, 1.5, 0], dir: [-s * 0.3, 0, 0], n: 32, color: c, size: 0.11, fall: 0.75, wide: 0.05, life: 0.4 }); fx.push((p, t) => f.set(0.85 * seg(p, 0.02, 0.1) * (1 - seg(p, 0.9, 1)), t));
  });
  if (solid) {
    const f = b.jet({ at: [0.52, 1.02, 0.1], dir: [-0.12, 0, 0], n: 48, color: solid, size: 0.07, fall: 0.3, wide: 0.14, life: 0.35 });
    // Slit and laid across the rim, mouth inward: it empties where it lies and goes slack.
    const sack = b.mover([0.98, 1.18, 0.1]); b.mesh(sackGeo(0.46, 0.18, 0.27, 3), sacking(K), [0, 0, 0], null, sack); b.still(sack);
    fx.push((p, t) => { f.set(0.95 * seg(p, 0.12, 0.2) * (1 - seg(p, 0.55, 0.65)), t); const u = seg(p, 0, 0.14), gone = seg(p, 0.15, 0.62); sack.rotation.z = lerp(0.02, 0.3, u); sack.position.set(0.98, lerp(1.18, 1.08, gone), 0.1); sack.scale.set(1, lerp(1, 0.4, gone), lerp(1, 1.12, gone)); });
  }
  if (clamps) {
    for (const s of [-1, 1]) { b.box(s < 0 ? K.zinc() : K.copper(), [0.05, 0.75, 0.34], [s * r * 0.5, 0.9, 0]); b.box(K.darkSteel(), [0.12, 0.1, 0.1], [s * r * 0.5, 1.3, 0]); b.tube(s < 0 ? K.rubber() : K.paint(0x8c2a1e), [[s * r * 0.5, 1.34, 0], [s * 1.1, 1.5, 0.1], [s * 1.35, 0.6, 0.3], [s * 0.9, 0.08, 1.35]], 0.02); }
    b.box(K.paint(0x33383c), [0.8, 0.42, 0.42], [0.2, 0.21, 1.42]);
    const lamp = b.lamp(new THREE.SphereGeometry(0.04, 12, 8), 0xe59b24, [0.2, 0.46, 1.5]);
    const fuzz = b.debris({ n: 90, geo: chip(0.05, 0.05, 0.05), mat: K.paint(clamps), from: [-r * 0.5, 0.9, 0], spread: 0.2, up: 0.02, size: [0.4, 1.4], ground: (x, z) => 0.66 + 0.6 * rnd(x * 31 + z * 17), seed: 13 });
    fx.push((p, t) => { fuzz.set(seg(p, 0.15, 1)); lamp.material.emissiveIntensity = p > 0.03 ? 1.5 + 0.3 * Math.sin(t * 9) : 0; });
  }
  if (coat) {
    const m = b.own({ color: 0x8b9094, roughness: 0.45, metalness: 0.7 }), bright = C(0x8b9094), done = C(coat);
    const rack = b.mover([0, 0, 0]);
    for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.28; b.box(m, [0.07, 0.62, 0.03], [x, 0.78, 0.05 * (i % 2)], [0, i * 0.3, 0], rack); b.cyl(m, [0.075, 0.075, 0.05, 12], [x, 1.12, 0.05 * (i % 2)], [Math.PI / 2, 0, 0], rack); }
    b.still(rack); b.cyl(K.darkSteel(), [0.02, 0.02, 2.1, 8], [0, 1.72, 0], [0, 0, Math.PI / 2]); for (const s of [-1, 1]) b.cyl(K.darkSteel(), [0.025, 0.03, 1.75, 8], [s * 1.05, 0.88, 0]);
    for (const s of [-0.5, 0.5]) b.cyl(K.rubber(), [0.008, 0.008, 0.6, 5], [s, 1.42, 0]);
    fx.push(p => { mix(m, bright, done, seg(p, 0.3, 0.95)); m.roughness = lerp(0.45, 0.8, p); rack.position.y = 0.3 * seg(p, 0.55, 1); });
  }
  b.on((p, t) => { for (const q of list) { q.v.level(lerp(q.L[0], q.L[1], seg(p, 0.15, 0.95))); mix(q.v.mat, q.a, q.z, seg(p, 0.25, 0.92)); } for (const f of fx) f(p, t); });
  void y;
  return b.done({ focus: [0, 0.95, 0], foot: n === 1 ? 1.4 : n * 0.81 + 0.35, size: n === 1 ? 1.9 : n * 0.85 + 0.9, height: 1.5 });
};

/** A pond going bad. opts: from, to, dead (fish come up), still (nothing runs into it) */
E.pond = (b, { from = 0x4d7f86, to = 0x9a9a3c, dead = true, still = false }) => {
  const K = b.kit, R = 2.6;
  for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, s = 0.24 + 0.16 * rnd(i * 3); b.mesh(K.boulder(s), K.rock(), [Math.cos(a) * (R + 0.12), b.ground(Math.cos(a) * R, Math.sin(a) * R * 0.75) + 0.05, Math.sin(a) * (R + 0.1) * 0.75], [i, i * 2, i * 3]); }
  const w = b.sheet({ r: R * 1.06, squash: 0.76, color: from, tint: from, rough: 0.06, thick: 0.09, rag: 0.04, seed: 1 }); w.set(1); w.mat.color.set(0xffffff);
  const bad = b.sheet({ r: R * 0.98, squash: 0.76, color: to, tint: new THREE.Color(to).multiplyScalar(0.75), rough: 0.14, thick: 0.1, rag: 0.12, seed: 4 });
  for (let i = 0; i < 26; i++) { const a = -2.6 + i * 0.075, h = 0.7 + 0.6 * rnd(i); b.cyl(K.paint(0x5f6d34), [0.008, 0.016, h, 5], [Math.cos(a) * (R - 0.15 - 0.2 * rnd(i * 2)), h / 2, Math.sin(a) * (R - 0.2) * 0.75], [0.12 * Math.sin(i), 0, 0.14 * Math.cos(i * 2)]); }
  const fish = new THREE.SphereGeometry(0.14, 12, 8); fish.scale(1.6, 0.42, 0.75);
  const float = dead ? b.debris({ n: 9, geo: fish, mat: K.paint(0xc8ccc6), from: [0, -0.4, 0], spread: R * 0.62, up: 0, size: [0.7, 1.2], ground: () => 0.12, flat: false, seed: 6 }) : null;
  const drip = still ? null : b.jet({ at: [-1.9, 0.75, -0.9], dir: [0.5, 0, 0.3], n: 30, color: to, size: 0.12, fall: 0.65, wide: 0.06, life: 0.5 });
  if (!still) b.tube(K.rust(), [[-3.3, 0.5, -1.6], [-2.6, 0.75, -1.25], [-1.95, 0.78, -0.93]], 0.09);
  b.on((p, t) => { bad.set(seg(p, 0.05, 0.95)); float?.set(seg(p, 0.55, 1)); drip?.set(0.8 * seg(p, 0, 0.06), t); });
  return b.done({ outdoors: true, focus: [0, 0.2, 0], foot: 2.7, size: 3.0, height: 0.8 });
};

/** A beam pump that slows and stops. */
E.pump = (b, { color = 0x4d7f86 }) => {
  const K = b.kit;
  b.box(K.concrete(), [2.4, 0.2, 1.1], [0, 0.1, 0]); for (const z of [-0.3, 0.3]) b.box(K.darkSteel(), [0.12, 1.75, 0.12], [0.1, 1.0, z], [0, 0, 0]); for (const s of [-1, 1]) b.box(K.darkSteel(), [0.09, 1.8, 0.09], [0.1 + s * 0.4, 0.95, 0], [0, 0, s * 0.42]);
  b.cyl(K.steel(), [0.09, 0.09, 1.0, 16], [1.35, 0.6, 0]); b.cyl(K.darkSteel(), [0.17, 0.2, 0.16, 16], [1.35, 0.28, 0]);
  b.tube(K.steel(), [[1.35, 0.75, 0], [1.75, 0.78, 0.15], [1.95, 0.7, 0.5]], 0.06);
  const beam = b.mover([0.1, 1.9, 0]); b.box(K.wood(), [2.9, 0.2, 0.18], [0, 0, 0], null, beam); for (const x of [-1.38, 0, 1.38]) b.box(K.darkSteel(), [0.12, 0.23, 0.21], [x, 0, 0], null, beam); b.cyl(K.steel(), [0.05, 0.05, 0.7, 12], [0, 0, 0], [Math.PI / 2, 0, 0], beam); const h = new THREE.CylinderGeometry(0.42, 0.42, 0.14, 24, 1, false, -0.7, 1.4); b.mesh(h, K.darkSteel(), [1.0, 0, 0], [Math.PI / 2, 0, 0], beam); b.still(beam);
  const wheel = b.mover([-1.1, 0.95, 0.12]); b.mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 36), K.darkSteel(), [0, 0, 0], null, wheel); for (let i = 0; i < 3; i++) b.box(K.steel(), [1.2, 0.05, 0.04], [0, 0, 0], [0, 0, i * Math.PI / 3], wheel); b.still(wheel);
  const rod = b.mover([1.35, 1.1, 0]); b.cyl(K.steel(), [0.022, 0.022, 1.3, 8], [0, 0.1, 0], null, rod); b.still(rod);
  const jet = b.jet({ at: [1.97, 0.68, 0.55], dir: [0.05, 0, 0.3], n: 34, color, size: 0.13, fall: 0.62, wide: 0.05, life: 0.45 });
  const wet = b.sheet({ r: 1.0, at: [2.0, 1.1], color, tint: color, rough: 0.07, thick: 0.015, wet: true, seed: 3 });
  const smoke = b.plume({ at: [-1.1, 1.3, 0.1], n: 30, color: 0x6a665f, size: 0.55, rise: 1.6, wide: 0.25, life: 2.4 });
  b.on((p, t, run) => { const go = 1 - seg(p, 0.3, 0.85), ph = (run ?? 0) * 3.4 * Math.max(0.15, go), a = p >= 1 ? -0.2 : Math.sin(ph) * 0.17 * go - 0.2 * (1 - go); beam.rotation.z = a; wheel.rotation.z = -ph; rod.position.y = 1.1 + a * 1.25; jet.set(0.8 * go * (0.5 + 0.5 * Math.sin(ph)) * (p > 0 || run !== null ? 1 : 0.8), t); wet.set(lerp(1, 0.25, seg(p, 0.4, 1))); smoke.set(0.35 * seg(p, 0.35, 0.8), t); });
  return b.done({ focus: [0.2, 1.1, 0], foot: 1.7, size: 2.4, height: 2.2 });
};

/** Salt coming out of a pan as it dries. opts: color */
E.crust = (b, { color = 0xf1ece2, brine = 0x7fa09a }) => {
  const K = b.kit, w = 3.2, d = 2.2;
  b.box(K.rock(), [w + 0.3, 0.08, d + 0.3], [0, 0.02, 0]); for (const z of [-1, 1]) b.box(K.wood(), [w + 0.3, 0.26, 0.1], [0, 0.13, z * (d / 2 + 0.08)]); for (const x of [-1, 1]) b.box(K.wood(), [0.1, 0.26, d + 0.2], [x * (w / 2 + 0.1), 0.13, 0]);
  const m = b.own({ color: brine, roughness: 0.06, transparent: true, opacity: 0.9 }), pool = movingPart(b.box(m, [w, 0.02, d], [0, 0.18, 0]));
  const cube = new THREE.BoxGeometry(0.13, 0.13, 0.13); cube.userData.half = 0.03;
  const salt = b.debris({ n: 240, geo: cube, mat: K.paint(color), from: [0, 0.05, 0], spread: 1.02, up: 0, size: [0.35, 1.25], ground: (x, z) => 0.1 + 0.05 * rnd(x * 13 + z * 29), seed: 21 });
  salt.mesh.scale.set(1.5, 1, 1.02);
  const heat = b.plume({ at: [0, 0.2, 0], n: 28, size: 0.7, rise: 1.0, wide: 1.4, life: 3.4 });
  const rake = b.mover([1.95, 0.05, 0.9]); b.cyl(K.wood(), [0.02, 0.02, 1.8, 8], [0, 0.8, -0.1], [0.12, 0, 0.1], rake); b.box(K.wood(), [0.5, 0.05, 0.05], [0.08, 0.03, 0.0], null, rake); b.still(rake);
  b.on((p, t) => { const k = seg(p, 0.05, 0.9); pool.position.y = lerp(0.2, 0.07, k); m.opacity = lerp(0.9, 0.35, k); salt.set(seg(p, 0.15, 1)); heat.set(0.14 * Math.sin(Math.PI * clamp01(p)), t); });
  return b.done({ focus: [0, 0.25, 0], foot: 1.95, size: 2.3, height: 0.7 });
};

/* ---------------- things giving way ---------------- */

/** Pressure letting go. opts: what 'pipe'|'tank', color of what comes out, steam, soot, frost, bit (the piece left lying) */
E.burst = (b, { what = 'pipe', color = 0x7d98a4, steam = 0.4, soot = false, frost = false, wet = true }) => {
  const K = b.kit, col = frost ? K.frost() : K.steel(), gasColor = soot ? 0x3a3532 : 0xe6ebee;
  let from = [0, 1.05, 0.15];
  if (what === 'tank') {
    b.lathe(col, [[0.001, 0.28], [0.7, 0.32], [0.86, 0.46], [0.88, 0.6], [0.88, 1.55]], [0, 0, 0], null, undefined, 40);
    for (let i = 0; i < 4; i++) b.box(K.darkSteel(), [0.12, 0.5, 0.12], [Math.sin(i * TAU / 4 + 0.8) * 0.66, 0.22, Math.cos(i * TAU / 4 + 0.8) * 0.66]);
    const top = b.mover([0, 1.55, 0]); b.lathe(col, [[0.88, 0], [0.88, 0.35], [0.8, 0.5], [0.45, 0.66], [0.001, 0.7]], [0, 0, 0], null, top, 40); b.cyl(K.darkSteel(), [0.1, 0.1, 0.2, 14], [0, 0.76, 0], null, top); b.still(top);
    const rip = b.mover([0, 1.5, 0]); for (let i = 0; i < 11; i++) { const a = i * TAU / 11, s = 0.16 + 0.24 * rnd(i * 3.3); const g = new THREE.BoxGeometry(0.42, s, 0.02); g.translate(0, s / 2, 0); b.mesh(g, col, [Math.sin(a) * 0.87, 0, Math.cos(a) * 0.87], [0.45 + 0.5 * rnd(i), a, 0.1], rip).rotation.order = 'YXZ'; } b.still(rip);
    const gy = b.ground(-1.9, 0.9);
    b.on(p => { const k = clamp01((p - 0.14) / 0.45); top.position.set(-1.9 * k, lerp(1.55, gy + 0.32, k) + 4 * k * (1 - k) * 1.5, 0.9 * k); top.rotation.set(1.1 * k, 0, 4.3 * k); rip.scale.setScalar(k > 0 ? 1 : 0.0001); if (p > 0 && p < 0.14) top.position.x = 0.02 * Math.sin(p * 400); });
    from = [0, 1.7, 0];
  } else {
    pipeRun(b, { len: 1.9, from: -2.4, to: -0.45, mat: col }); pipeRun(b, { len: 1.9, from: 0.45, to: 2.4, mat: col });
    const torn = b.own({ color: frost ? 0xdfeaf0 : 0x6c6f74, roughness: 0.5, metalness: frost ? 0 : 0.7, side: THREE.DoubleSide });
    const bit = b.mover([0, 1, 0]); const g = new THREE.CylinderGeometry(0.15, 0.15, 0.9, 20, 1, true, 0, 5.0); g.rotateZ(Math.PI / 2); b.mesh(g, torn, [0, 0, 0], null, bit); b.still(bit);
    // The torn ends: the pipe's own wall peeled open in tongues, there from the moment it goes.
    const tears = b.mover([0, 1, 0]);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const len = 0.14 + 0.16 * rnd(i * 3.7 + s), t = new THREE.CylinderGeometry(0.17 + 0.14 * rnd(i * 5.1 + s), 0.14, len, 5, 3, true, i * TAU / 6 + 0.1 * s, 0.86); t.translate(0, len / 2, 0); t.rotateZ(s * Math.PI / 2); b.mesh(t, torn, [s * 0.45, 0, 0], null, tears); }
    b.still(tears); b.on(p => tears.scale.setScalar(p > 0.14 ? 1 : 0.0001));
    const gy = b.ground(0.6, 1.7);
    b.on(p => { const k = clamp01((p - 0.14) / 0.42); bit.position.set(0.6 * k, lerp(1, gy + 0.13, k) + 4 * k * (1 - k) * 1.1, 1.7 * k); bit.rotation.set(7 * k, 2.2 * k, 0.9 * k * (1 - k)); if (p > 0 && p < 0.14) bit.position.x = 0.02 * Math.sin(p * 400); });
  }
  const gas = b.jet({ at: from, dir: [0, 1.5, 1.4], n: 70, color: gasColor, size: 0.75, fall: 0.3, wide: 0.8, life: 0.9 });
  const after = b.plume({ at: from, n: 34, color: gasColor, size: 0.8, rise: 1.7, wide: 0.4, life: 2.8 });
  const bits = b.debris({ n: 30, geo: chip(0.08, 0.03, 0.06), mat: frost ? K.ice() : K.rust(), from, spread: 2.6, up: 1.1, seed: 17 });
  const pool = b.sheet({ r: 2.3, at: [0, 0.9], color: soot ? 0x1c1a18 : color, tint: soot ? 0x3a3531 : color, rough: soot ? 0.98 : 0.08, thick: soot ? 0.006 : 0.018, seed: 11, rag: 0.4, wet: !soot, soft: soot });
  b.on((p, t) => { gas.set(0.6 * seg(p, 0.13, 0.18) * (1 - seg(p, 0.55, 0.95)), t); after.set(steam * seg(p, 0.5, 0.9), t); bits.set(clamp01((p - 0.14) / 0.5)); pool.set(wet || soot ? seg(p, 0.2, 0.95) : 0); });
  return b.done({ focus: [0, 1.0, 0.3], foot: what === 'tank' ? 1.1 : 1.7, size: 2.9, height: 1.8 });
};

/** Whether a liquid is as good as clear: what it wets shows, not the liquid. */
const pale = c => { const h = C(c).getHSL({}, THREE.SRGBColorSpace); return h.l > 0.7 && h.s < 0.35; };

/** One brick or cut block with its edges knocked about, dirt and old mortar in its colour (for `bricks`). */
function brickGeo(color, n) {
  const g = new THREE.BoxGeometry(0.4, 0.19, 0.26, 8, 4, 6), P = g.attributes.position, col = new Float32Array(P.count * 3), base = C(color), mortar = C(0xb3aa9a), c = new THREE.Color(), shade = 0.78 + 0.34 * rnd(n * 3.7);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ex = Math.abs(x) / 0.2, ey = Math.abs(y) / 0.095, ez = Math.abs(z) / 0.13;
    const edge = (ex > 0.98) + (ey > 0.98) + (ez > 0.98), wear = noise2(x * 14 + n * 3.1 + z * 5, y * 16 + z * 11 + n), chip = edge > 1 ? 0.012 + 0.03 * Math.max(0, wear - 0.45) : 0.004 * wear;
    P.setXYZ(i, x - Math.sign(x) * chip, y - Math.sign(y) * chip, z - Math.sign(z) * chip);
    const spot = noise2(x * 22 + n * 1.7, y * 26 + z * 19 + n * 2.3), m = clamp01((noise2(x * 9 + n * 5.1 + z * 7, y * 9 + n) - 0.62) * 4) * (edge ? 0.8 : 0.35);
    c.copy(base).multiplyScalar(shade * (0.7 + 0.5 * spot) * (edge > 1 ? 1.1 : 1)).lerp(mortar, m);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
const bricks = K => K.mat('bricks', () => new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.95, metalness: 0 }));

/**
 * Rock that melted and ran: a tongue of it down the front of a heap and out over the ground, black where it has skinned
 * over and bright in the cracks. `set(k, t)`: how far it has run, 0 to 1; what stands there afterwards still glows, dimly.
 */
function molten(b) {
  const S = 128, skin = new Uint8Array(S * S * 4), fire = new Uint8Array(S * S * 4), wrap = (x, y, f) => { const u = x / S, v = y / S, n = (p, q) => noise2(p * f + 3.1, q * f + 8.7); return lerp(lerp(n(u, v), n(u - 1, v), u), lerp(n(u, v - 1), n(u - 1, v - 1), u), v); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const o = (y * S + x) * 4, wob = 0.16 * (wrap(x, y, 26) - 0.5), a = Math.abs(wrap(x, y, 7) - 0.5 + wob * 0.6), c = Math.abs(wrap(y, x, 11) - 0.5 + wob * 0.6);
    const crack = clamp01(1 - Math.min(a * 15, c * 20)), g = 26 + 34 * wrap(x, y, 40);
    skin.set([g * 1.12, g, g * 0.94, 255], o); fire.set([255 * crack, 118 * crack * crack, 26 * crack ** 4, 255], o);
  }
  const tex = data => { const q = b.kit.own(new THREE.DataTexture(data, S, S)); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.colorSpace = THREE.SRGBColorSpace; q.magFilter = THREE.LinearFilter; q.minFilter = THREE.LinearMipmapLinearFilter; q.generateMipmaps = true; q.anisotropy = 4; q.needsUpdate = true; return q; };
  const mat = b.own({ color: 0xffffff, map: tex(skin), roughness: 0.82, emissive: C(0xffffff), emissiveMap: tex(fire), emissiveIntensity: 0 });
  const W = 56, D = 48, g = new THREE.PlaneGeometry(2.8, 2.4, W, D), P = g.attributes.position, U = g.attributes.uv, n = P.count, base = new Float32Array(n), low = new Float32Array(n), xs = new Float32Array(n), zs = new Float32Array(n), front = new Float32Array(n), lump = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), z = 0.85 - P.getY(i), r = Math.hypot(x, z / 0.65), gy = b.ground(x, z);
    xs[i] = x; zs[i] = z; low[i] = gy - 0.12; base[i] = gy + Math.max(0, 0.72 * (1 - r / 1.5));
    front[i] = (0.75 + 1.15 * noise2(x * 2.3 + 5.2, 1.7)) * Math.sqrt(Math.max(0, 1 - (x / 1.3) ** 2)); lump[i] = 0.05 + 0.13 * noise2(x * 3.1 + 2, z * 2.3) + 0.04 * noise2(x * 9, z * 9);
    U.setXY(i, x * 0.8, z * 0.8 - base[i] * 0.8);
  }
  const mesh = movingPart(b.mesh(g, mat, [0, 0, 0])); mesh.frustumCulled = false; let was = -1;
  return (k, t) => {
    if (k !== was) {
      was = k;
      for (let i = 0; i < n; i++) { const e = clamp01((lerp(-0.4, front[i], k) - zs[i]) * 4.5) * clamp01((zs[i] + 0.4) * 5); P.setXYZ(i, xs[i], e > 0 ? lerp(low[i], base[i] + lump[i], Math.sqrt(e * (2 - e))) : low[i], zs[i]); }
      P.needsUpdate = true; g.computeVertexNormals(); mesh.scale.setScalar(k > 0 ? 1 : 0.0001);
    }
    mat.emissiveIntensity = k > 0 ? lerp(2.6, 1.5, clamp01(k * k)) * (0.94 + 0.06 * Math.sin(t * 1.3)) : 0;
  };
}

/** A fall of rock, or of a built wall. opts: of 'rock'|'brick'|'cut', brace, gas, hot, dust colour, n */
E.rockfall = (b, { of = 'rock', brace = false, gas = false, hot = false, dust = 0x8a8078, n = 26, color = null }) => {
  const K = b.kit, mat = of === 'brick' ? bricks(K) : of === 'cut' ? K.basaltCut() : color ? K.paint(color) : K.rock();
  const wall = of === 'brick';
  if (wall) {
    // What is left of the wall it fell from: a ragged course on course.
    const left = []; for (let j = 0; j < 9; j++) { const cut = 0.5 + 0.9 * Math.abs(j - 5) / 5 + 0.3 * rnd(j); for (let i = 0; i < 9; i++) { const x = (i - 4 + (j % 2) * 0.5) * 0.42; if (Math.abs(x) > cut * 0.9 || j < 2) left.push([x, 0.1 + j * 0.2, i * 5 + j]); } }
    // Four bricks, laid either way round, each with its own share of the wall.
    for (let v = 0; v < 4; v++) { const mine = left.filter(q => q[2] % 4 === v), im = new THREE.InstancedMesh(K.own(brickGeo(color || 0x8a4f38, v * 31 + 5)), mat, mine.length); im.userData.noMerge = true; im.castShadow = im.receiveShadow = true; mine.forEach(([x, y, k], n) => im.setMatrixAt(n, new THREE.Matrix4().makeRotationY((k % 3 ? 0 : Math.PI) + 0.03 * Math.sin(k)).setPosition(x, y, -0.75))); im.computeBoundingSphere(); b.group.add(im); }
  } else {
    for (const s of [-1, 1]) { b.box(K.wood(), [0.2, 2.5, 0.22], [s * 1.75, 1.25, -0.7], [0, 0, s * 0.03]); }
    // The way through is clear until it comes down: only a few stones at the feet of the timbers.
    for (let i = 0; i < 6; i++) b.mesh(K.boulder(0.2 + 0.14 * rnd(i)), mat, [(i % 2 ? 1 : -1) * (1.85 + 0.3 * rnd(i * 3)), 0.06 + 0.05 * rnd(i * 2), -0.95 + 0.5 * rnd(i * 5)], [i, 2 * i, 3 * i]);
  }
  const parts = [], g0 = i => (wall ? brickGeo(color || 0x8a4f38, 77) : of === 'cut' ? new THREE.BoxGeometry(0.6, 0.5, 0.55) : K.boulder(0.5));
  const im = new THREE.InstancedMesh(K.own(g0(0)), mat, n); im.userData.noMerge = true; im.frustumCulled = false; im.receiveShadow = true; b.group.add(im);
  for (let i = 0; i < n; i++) { const a = rnd(i * 2.7) * TAU, r = Math.sqrt(rnd(i * 4.3)) * 1.5, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.65, s = wall ? 0.8 + 0.4 * rnd(i) : 0.35 + 0.95 * rnd(i * 6.1) * (1.2 - r / 2), heap = Math.max(0, 0.75 * (1 - r / 1.5)); parts.push({ x, z, s, y: b.ground(x, z) + heap + s * 0.17, from: wall ? [(rnd(i * 9) - 0.5) * 1.5, 0.5 + 1.4 * rnd(i * 8), -0.75] : [x * 0.7, 4.2 + 2.6 * rnd(i * 8), z * 0.5 - 0.6], rot: [rnd(i) * 6, rnd(i * 2) * 6, rnd(i * 3) * 6], late: 0.05 + 0.3 * rnd(i * 5.5) }); }
  let lintel = null;
  if (brace || !wall) {
    lintel = b.mover([0, 2.55, -0.7]); const l = new THREE.BoxGeometry(1.95, 0.24, 0.24); l.translate(-0.97, 0, 0); const q = new THREE.BoxGeometry(1.95, 0.24, 0.24); q.translate(0.97, 0, 0);
    const L = new THREE.Group(), Rr = new THREE.Group(); L.position.x = 1.9 * -1; Rr.position.x = 1.9; for (const h of [L, Rr]) { h.userData.noMerge = true; lintel.add(h); } l.translate(1.9, 0, 0); q.translate(-1.9, 0, 0); b.mesh(l, K.wood(), [0, 0, 0], null, L); b.mesh(q, K.wood(), [0, 0, 0], null, Rr); b.still(L); b.still(Rr);
    const gone = of !== 'cut';
    b.on(p => { const k = seg(p, 0.05, 0.3) * (gone ? 1 : 0.4); L.rotation.z = -0.95 * k; Rr.rotation.z = 0.8 * k; });
  }
  const cloud = b.puffs({ n: 90, color: dust, size: 1.3 }), lava = hot ? molten(b) : null;
  const hiss = gas ? b.jet({ at: [0.9, 0.5, 0.5], dir: [0.5, 0.9, 0.7], n: 40, color: 0xd8dcc0, size: 0.42, wide: 0.35, life: 1.1 }) : null;
  if (gas) { b.cyl(K.steel(), [0.07, 0.07, 2.2, 14], [1.2, 0.5, 0.3], [0.3, 0, 1.2]); b.mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 16), K.rust(), [0.9, 0.5, 0.42], [0, 0.6, 0]); }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), e = new THREE.Euler(); let was = -1;
  b.on((p, t) => {
    if (p !== was) {
      was = p;
      parts.forEach((q, i) => { const k = clamp01((p - q.late) / 0.32), f = k * k, bump = k >= 1 ? 0 : 0; e.set(q.rot[0] + 3 * k, q.rot[1], q.rot[2] + 2 * k); if (wall && k <= 0) e.set(0, 0, 0); im.setMatrixAt(i, M.compose(V(lerp(q.from[0], q.x, k), lerp(q.from[1], q.y, f) + bump, lerp(q.from[2], q.z, k)), Q.setFromEuler(e), V(1, 1, 1).multiplyScalar(k > 0 || wall ? q.s : 0.0001))); });
      im.instanceMatrix.needsUpdate = true;
    }
    cloud.set(0.42 * seg(p, 0.12, 0.4) * (1 - seg(p, 0.7, 1) * 0.94), (i, o) => { const a = i * 2.4, k = seg(p, 0.12, 1), r = (0.4 + 2.6 * rnd(i)) * k; o[0] = Math.cos(a) * r; o[1] = 0.25 + 1.7 * rnd(i * 3) * k + 0.08 * Math.sin(t + i); o[2] = Math.sin(a) * r * 0.8; });
    lava?.(seg(p, 0.4, 1), t);
    hiss?.set(0.4 * seg(p, 0.5, 0.7), t);
  });
  return b.done({ focus: [0, 0.8, 0], foot: 1.85, size: 2.4, height: 2.6 });
};

/** Something of glass broken. opts: what 'lens'|'gauges'|'solar'|'wall' (a clear wall, with ice lying in among it), glow colour left behind */
E.smash = (b, { what = 'lens', glow = null }) => {
  const K = b.kit, pane = b.own({ color: what === 'solar' ? 0x16233f : what === 'lens' ? 0x9cc6d6 : 0xcfe3ea, roughness: 0.06, metalness: what === 'solar' ? 0.4 : 0, transparent: what !== 'solar', opacity: what === 'solar' ? 1 : what === 'lens' ? 0.72 : 0.42, side: THREE.DoubleSide });
  const at = what === 'gauges' ? [0, 1.45, 0.12] : [0, 1.35, 0.1], pieces = [];
  if (what === 'gauges') { b.box(K.wood(), [2.4, 1.3, 0.1], [0, 1.45, -0.05]); for (const x of [-1.1, 1.1]) b.box(K.darkSteel(), [0.1, 2.1, 0.1], [x, 1.05, -0.1]); for (let i = 0; i < 6; i++) { const d = dial(b, [-0.75 + (i % 3) * 0.75, 1.75 - Math.floor(i / 3) * 0.62, 0.05], 0.24); const o = 0.35 + 0.3 * rnd(i); b.on((p, t) => d.turn(lerp(o + 0.02 * Math.sin(t * 3 + i), 0, seg(p, 0.12 + i * 0.08, 0.3 + i * 0.08)))); pieces.push(movingPart(b.mesh(new THREE.CircleGeometry(0.24, 24), pane, [-0.75 + (i % 3) * 0.75, 1.75 - Math.floor(i / 3) * 0.62, 0.12])));
      // Where the hammer went in: a hole with a jagged rim, and cracks running out from it across the face.
      const hole = new THREE.Shape(), hx = 0.09 * (rnd(i * 5) - 0.5), hy = 0.09 * (rnd(i * 8) - 0.5); for (let j = 0; j < 14; j++) { const q = j / 14 * TAU, r = (j % 2 ? 0.055 : 0.13) * (0.7 + 0.6 * rnd(i * 14 + j)); hole[j ? 'lineTo' : 'moveTo'](hx + Math.cos(q) * r, hy + Math.sin(q) * r); }
      const hit = b.mover([-0.75 + (i % 3) * 0.75, 1.75 - Math.floor(i / 3) * 0.62, 0.105]); b.mesh(new THREE.ShapeGeometry(hole), K.rubber(), [0, 0, 0], null, hit); for (let j = 0; j < 5; j++) { const q = j * 1.27 + rnd(i * 3) * 6; b.box(K.rubber(), [0.17, 0.007, 0.002], [hx + Math.cos(q) * 0.12, hy + Math.sin(q) * 0.12, 0], [0, 0, q], hit); } b.still(hit); const w = 0.12 + i * 0.09; b.on(p => hit.scale.setScalar(p > w ? 1 : 0.0001)); } }
  else if (what === 'solar') { const f = new THREE.Group(); f.position.set(0, 1.2, 0); f.rotation.x = -0.55; b.group.add(f); b.box(K.darkSteel(), [2.6, 1.6, 0.06], [0, 0, -0.04], null, f); for (let i = 0; i < 8; i++) { const m = movingPart(b.mesh(new THREE.PlaneGeometry(0.6, 0.72), pane, [-0.93 + (i % 4) * 0.62, 0.38 - Math.floor(i / 4) * 0.76, 0.0], null, f)); if (i !== 0 && i !== 6) pieces.push(m); } for (const x of [-1, 1]) b.box(K.steel(), [0.08, 1.2, 0.08], [x, 0.6, -0.1]); }
  else if (what === 'wall') { for (const x of [-1.5, 0, 1.5]) b.box(K.darkSteel(), [0.1, 2.3, 0.12], [x, 1.15, 0]); b.box(K.darkSteel(), [3.1, 0.1, 0.14], [0, 2.3, 0]); b.box(K.darkSteel(), [3.1, 0.12, 0.2], [0, 0.06, 0]); for (const x of [-0.75, 0.75]) for (const y of [0.65, 1.7]) pieces.push(movingPart(b.box(pane, [1.4, 1.0, 0.03], [x, y, 0]))); const ice = b.debris({ n: 40, geo: chip(0.09, 0.06, 0.08), mat: K.ice(), from: [0, 1.2, 0.2], spread: 1.8, dir: [0, 0.5], up: 0.4, seed: 41 }); b.on(p => ice.set(clamp01((p - 0.16) / 0.6))); }
  else { b.cyl(K.darkSteel(), [0.09, 0.14, 0.9, 16], [0, 0.45, 0]); b.cyl(K.darkSteel(), [0.42, 0.46, 0.06, 28], [0, 0.03, 0]); b.mesh(new THREE.TorusGeometry(0.56, 0.06, 10, 44), K.copper(), [0, 1.45, 0]); const l = new THREE.SphereGeometry(0.54, 32, 16); l.scale(1, 1, 0.2); pieces.push(movingPart(b.mesh(l, pane, [0, 1.45, 0])));
    // What the ring still holds once the lens is broken: teeth of glass round its edge.
    const teeth = b.mover([0, 1.45, 0]); for (let i = 0; i < 11; i++) { if (i === 3 || i === 7) continue; const a = i * TAU / 11, w = 0.16, s = new THREE.Shape(); s.moveTo(0.54 * Math.cos(a - w), 0.54 * Math.sin(a - w)); s.lineTo(0.54 * Math.cos(a + w), 0.54 * Math.sin(a + w)); const r = 0.2 + 0.24 * rnd(i * 4.7), q = a + 0.2 * (rnd(i * 2.9) - 0.5); s.lineTo(r * Math.cos(q), r * Math.sin(q)); b.mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), pane, [0, 0, -0.015], null, teeth); }
    b.still(teeth); b.on(p => teeth.scale.setScalar(p > 0.12 ? 1 : 0.0001)); }
  const sg = shardGeo(0.17), bits = b.debris({ n: what === 'gauges' ? 60 : 44, geo: sg, mat: pane, from: at, spread: 1.7, dir: [0, 0.5], up: 0.5, size: [0.4, 1.4], flat: true, seed: 23 });
  const flash = b.sparks({ at, n: 26, color: 0xffe6b0, throwing: 1.6, every: 0.6 });
  let tube = null;
  if (glow) { tube = b.lamp(new THREE.CapsuleGeometry(0.05, 0.6, 6, 14), glow, [0.75, 0.12, 1.1], [0, 0.6, Math.PI / 2]); b.cyl(K.darkSteel(), [0.07, 0.07, 0.12, 12], [1.02, 0.12, 0.92], [0, 0.6, Math.PI / 2]); }
  b.on((p, t) => { pieces.forEach((m, i) => { const w = 0.12 + (pieces.length > 1 ? i * 0.09 : 0); m.scale.setScalar(p > w ? 0.0001 : 1); }); bits.set(clamp01((p - 0.14) / 0.6)); flash.set(what === 'lens' || what === 'wall' ? 0 : 0.8 * seg(p, 0.1, 0.16) * (1 - seg(p, 0.5, 0.7)), t); if (tube) tube.material.emissiveIntensity = p > 0.35 ? 2 * (0.75 + 0.25 * Math.sin(t * 11) * Math.sin(t * 3.7)) : 0; });
  return b.done({ focus: [0, 1.0, 0.5], rest: what === 'lens' ? [0.35, 0.65, 0.7] : undefined, foot: what === 'lens' ? 0.7 : what === 'wall' ? 1.7 : 1.45, size: what === 'wall' ? 2.4 : 2.0, height: 2.0 });
};

/** A line, a strap or a hook that parts, and its load coming down. opts: what 'hook'|'pole' */
E.cable = (b, { what = 'hook', load = 0x4d5b4a }) => {
  const K = b.kit;
  if (what === 'pole') {
    b.cyl(K.wood(), [0.12, 0.17, 5.2, 14], [0, 2.6, 0]); b.box(K.wood(), [2.4, 0.14, 0.14], [0, 4.7, 0.08]); for (const x of [-1.05, 0, 1.05]) b.lathe(K.paint(0x5b4a3e), [[0.001, 0], [0.07, 0], [0.05, 0.05], [0.08, 0.08], [0.05, 0.13], [0.06, 0.18], [0.001, 0.2]], [x, 4.77, 0.08], null, undefined, 14);
    const strap = b.mover([0, 3.4, 0.2]); b.box(K.canvas(), [0.09, 1.5, 0.02], [0, -0.75, 0], null, strap); b.box(K.steel(), [0.13, 0.08, 0.05], [0, -1.5, 0], null, strap); b.still(strap);
    b.mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 24), K.steel(), [0, 3.4, 0], [Math.PI / 2, 0, 0]);
    const line = b.mover([1.05, 4.95, 0.08]); b.tube(K.rubber(), [[0, 0, 0], [0.12, -1.4, 0.15], [0.05, -3.0, 0.4], [0.35, -4.4, 0.8]], 0.025, line); b.still(line);
    const fall = b.mover([0, 2.0, 0.3]); b.box(K.canvas(), [0.34, 0.4, 0.2], [0, 0, 0], null, fall); b.box(K.steel(), [0.05, 0.42, 0.03], [0.25, 0.05, 0], [0, 0, 0.4], fall); b.box(K.steel(), [0.05, 0.34, 0.03], [-0.24, -0.02, 0.05], [0, 0, -0.5], fall); b.still(fall);
    const gy = b.ground(0.4, 1.1), zap = b.sparks({ at: [1.05, 4.9, 0.1], n: 34 });
    b.on((p, t) => { const k = clamp01((p - 0.2) / 0.35); fall.position.set(0.4 * k, lerp(1.95, gy + 0.2, k * k), 0.3 + 0.8 * k); fall.rotation.z = 1.2 * k; strap.rotation.z = 0.35 * Math.sin(t * 2.2) * (1 - 0.8 * seg(p, 0.6, 1)) * seg(p, 0.2, 0.3); line.rotation.z = lerp(1.35, 0, seg(p, 0.12, 0.4)); zap.set(seg(p, 0.12, 0.18) * (p < 0.7 ? 1 : 0.35), t); });
    return b.done({ focus: [0.2, 2.0, 0.3], rest: [0.4, 0.45, 1.0], foot: 0.6, size: 3.0, height: 4.2 });
  }
  for (const s of [-1, 1]) { b.box(K.steel(), [0.16, 3.6, 0.16], [s * 1.6, 1.8, -0.2]); b.box(K.darkSteel(), [0.5, 0.06, 0.8], [s * 1.6, 0.03, -0.2]); b.box(K.steel(), [0.1, 1.0, 0.1], [s * 1.3, 3.2, -0.2], [0, 0, s * 0.75]); }
  b.box(K.steel(), [3.5, 0.24, 0.2], [0, 3.6, -0.2]); b.box(K.darkSteel(), [0.5, 0.36, 0.36], [0, 3.38, -0.2]);
  const chain = b.mover([0, 3.2, -0.2]); for (let i = 0; i < 12; i++) b.mesh(new THREE.TorusGeometry(0.055, 0.016, 6, 12), K.rust(), [0, -0.1 * i, 0], [0, i % 2 ? Math.PI / 2 : 0, 0], chain); b.still(chain);
  const box = b.mover([0, 1.4, -0.2]); addDrum(K, box, [-0.32, -0.05, 0], load, { band: 0xc9a23a }); addDrum(K, box, [0.32, -0.05, 0], load, { band: 0xc9a23a }); b.box(K.wood(), [1.4, 0.1, 0.8], [0, -0.1, 0], null, box); for (const s of [-1, 1]) b.cyl(K.rubber(), [0.012, 0.012, 1.1, 5], [s * 0.3, 1.0, 0], [0, 0, s * 0.56], box); b.still(box);
  const hook = b.mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 20, 4.4), K.rust(), [1.0, b.ground(1.0, 1.3) + 0.04, 1.3], [Math.PI / 2, 0, 0.6]); movingPart(hook);
  const gy = b.ground(0, 0), dust = b.plume({ at: [0, 0.2, 0.2], n: 40, color: 0x9a9084, size: 0.9, rise: 0.9, wide: 1.3, life: 2.4 }), bits = b.debris({ n: 14, geo: chip(0.09, 0.03, 0.2), mat: K.wood(), from: [0, 0.3, 0], spread: 1.7, up: 0.5, seed: 31 });
  b.on((p, t) => { const k = clamp01((p - 0.26) / 0.18), sway = 0.05 * Math.sin(t * 1.8) * (1 - k); chain.rotation.z = lerp(sway, 0.2 * Math.sin(t * 2.6) * (1 - 0.8 * seg(p, 0.6, 1)), k); chain.scale.y = lerp(1, 0.62, seg(p, 0.26, 0.3)); box.position.set(sway * -2, lerp(1.4, gy + 0.18, k * k), -0.2 + 0.25 * k); box.rotation.z = lerp(sway, 0.2, k); hook.scale.setScalar(p > 0.3 ? 1 : 0.0001); dust.set(0.4 * seg(p, 0.42, 0.5) * (1 - 0.95 * seg(p, 0.75, 1)), t); bits.set(clamp01((p - 0.42) / 0.4)); });
  return b.done({ focus: [0, 1.5, 0], rest: [0, 0.6, 0.1], foot: 1.75, size: 2.5, height: 3 });
};

/** A chain hoist: a load swinging loose, or drums pulled to a magnet. opts: magnet, n, colors */
E.lift = (b, { magnet = false, n = 3, colors = [0x4d5b4a, 0x4d5b4a, 0x4d5b4a] }) => {
  const K = b.kit;
  for (const s of [-1, 1]) for (const z of [-0.7, 0.7]) b.box(K.steel(), [0.14, 3.9, 0.14], [s * 1.9, 1.9, z - 0.3], [z > 0 ? -0.09 : 0.09, 0, 0]);
  b.box(K.paint(0x8a6a24), [4.2, 0.28, 0.24], [0, 3.85, -0.3]); b.box(K.darkSteel(), [0.62, 0.4, 0.44], [0, 3.6, -0.3]);
  const head = b.mover([0, 3.4, -0.3]); for (let i = 0; i < 8; i++) b.mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 12), K.steel(), [0, -0.105 * i, 0], [0, i % 2 ? Math.PI / 2 : 0, 0], head);
  if (magnet) { b.cyl(K.paint(0x5a2a22), [0.66, 0.72, 0.3, 32], [0, -1.02, 0], null, head); b.cyl(K.steel(), [0.6, 0.6, 0.05, 32], [0, -1.19, 0], null, head); b.cyl(K.copper(), [0.735, 0.735, 0.1, 32], [0, -1.05, 0], null, head); }
  else { b.mesh(new THREE.TorusGeometry(0.13, 0.034, 8, 20, 4.4), K.steel(), [0, -1.0, 0], [0, 0, 0.6], head); }
  b.still(head);
  const ds = []; for (let i = 0; i < n; i++) ds.push(drumOn(b, [(i - (n - 1) / 2) * 0.72, 0, 0.1 + 0.25 * (i % 2)], colors[i % colors.length], { band: 0xc9a23a }));
  const home = ds.map(d => d.position.clone());
  // How far each rolls, along and toward the front: clear of the hoist's legs and of each other.
  const roll = i => (i === 0 ? [0.2, 1.05] : i % 2 ? [0.55, 0.45] : [0.55, 1.0]);
  // Where each comes to lie once it has gone over: on the ground under its middle, not on the level of where it stood.
  const lies = home.map((h, i) => b.ground(h.x + (i % 2 ? 1 : -1) * (roll(i)[0] + 0.44), h.z + roll(i)[1]) + 0.29);
  b.on((p, t) => {
    const sw = 0.03 * Math.sin(t * 1.5) + (magnet ? 0 : 0.42 * Math.sin(t * 2.1) * seg(p, 0.05, 0.25) * (1 - 0.72 * seg(p, 0.7, 1)));
    head.rotation.z = sw;
    ds.forEach((d, i) => {
      if (magnet) { const goes = i < Math.max(1, n - 1), k = goes ? seg(p, 0.12 + i * 0.16, 0.4 + i * 0.18) : 0; d.position.lerpVectors(home[i], V([-0.36, 0, 0.36][i % 3], 1.28, i % 3 === 1 ? 0.06 : -0.52), k * k); d.rotation.z = 0.05 * k * (i - 1); }
      else { const k = seg(p, 0.35 + i * 0.12, 0.55 + i * 0.12), s = i % 2 ? 1 : -1; d.rotation.z = -s * Math.PI / 2 * k; d.position.set(home[i].x + s * roll(i)[0] * k, lerp(home[i].y, lies[i], k), home[i].z + roll(i)[1] * k); }
    });
  });
  return b.done({ focus: [0, 1.5, 0], rest: magnet ? [0, 1.4, 0] : [0, 0.45, 0.4], foot: 2.0, size: 2.6, height: 3 });
};

/* ---------------- light and power ---------------- */

/** Fire where it should not be. opts: what 'vent'|'drum'|'heap', twin, feeds, color */
E.flare = (b, { what = 'vent', twin = false, feeds = 0, color = 0xff9a3c, core = 0xfff0c4, soot = true }) => {
  const K = b.kit, spots = twin ? [-1.0, 1.0] : [0], fires = [];
  let h = 1.0;
  if (what === 'vent') for (const x of spots) { b.lathe(K.darkSteel(), [[0.42, 0], [0.42, 0.1], [0.2, 0.16], [0.18, 0.95], [0.26, 1.0], [0.26, 1.08], [0.15, 1.08], [0.14, 0.2]], [x, 0, 0], null, undefined, 24); b.mesh(new THREE.TorusGeometry(0.2, 0.026, 8, 24), K.paint(0x8c2a1e), [x, 0.62, 0.34]); b.cyl(K.steel(), [0.022, 0.022, 0.3, 8], [x, 0.62, 0.22], [Math.PI / 2, 0, 0]); }
  else if (what === 'heap') { b.sheet({ r: 1.7, color: 0xc9b23c, tint: 0x8f7a26, rough: 0.98, thick: 0.02, seed: 2, rag: 0.24, soft: true, grain: 1 }).set(1); b.lathe(K.paint(0xc9b23c), [[1.0, 0], [0.7, 0.2], [0.35, 0.42], [0.08, 0.52], [0.001, 0.52]], [0, 0, 0], null, undefined, 26); h = 0.45; }
  else { h = 0.86; for (let i = 0; i < 3; i++) addDrum(K, b.group, [(i - 1) * 0.78, 0, i % 2 ? 0.1 : -0.35], 0x4d5b4a, { band: 0xa8281e, lid: i !== 1 }); }
  for (let i = 0; i < feeds; i++) { const a = -0.9 + i * 0.9; b.tube([K.copper(), K.steel(), K.rust()][i % 3], [[Math.sin(a) * 2.3, 0.4, Math.cos(a) * 2.0], [Math.sin(a) * 1.3, 0.45, Math.cos(a) * 1.1], [Math.sin(a) * 0.2, 0.5, Math.cos(a) * 0.18]], 0.06); addDrum(K, b.group, [Math.sin(a) * 2.45, 0, Math.cos(a) * 2.1], [0x3d4a5a, 0x5a3d3a, 0x47553c][i % 3], {}); }
  for (const x of spots) { const o = b.jet({ at: [x, h, 0], dir: [0.15, 2.3, 0], n: 60, color, size: 0.75, wide: 0.34, life: 0.6, glow: true }), c = b.jet({ at: [x, h, 0], dir: [0.05, 1.2, 0], n: 34, color: core, size: 0.42, wide: 0.12, life: 0.4, glow: true }); fires.push([o, c]); }
  const smoke = b.plume({ at: [0, h + 1.9, 0], n: 44, color: 0x2c2927, size: 1.3, rise: 2.6, wide: 0.7, life: 3, lean: [0.35, 0] });
  const scorch = b.sheet({ r: 2.2, color: 0x171412, tint: 0x38302a, rough: 0.98, thick: 0.007, seed: 14, rag: 0.3, soft: true });
  b.on((p, t, run) => {
    const up = seg(p, 0.08, 0.3), low = 1 - 0.72 * (p >= 1 && run === null ? 1 : 0);
    fires.forEach(([o, c], i) => { const late = twin && i ? seg(p, 0.35, 0.5) : up; o.set(0.55 * late * low * (0.85 + 0.15 * Math.sin(t * 17 + i)), t); c.set(0.7 * late * low, t); });
    smoke.set(soot ? 0.34 * seg(p, 0.2, 0.6) : 0, t); scorch.set(seg(p, 0.15, 0.9));
  });
  return b.done({ focus: [0, 1.25, 0], foot: feeds ? 2.4 : twin ? 1.6 : 1.2, size: 2.7, height: 1.4 });
};

/** The lights going. opts: what 'lamps'|'panel'|'windows'|'rack', then: colours that flash afterwards, left: a colour that stays on */
E.blackout = (b, { what = 'lamps', then = null, left = null, n = 4 }) => {
  const K = b.kit, on = [], extra = [];
  if (what === 'lamps') for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 1.35, z = -0.3 * Math.abs(i - (n - 1) / 2); b.cyl(K.darkSteel(), [0.05, 0.075, 2.5, 12], [x, 1.25, z]); b.cyl(K.darkSteel(), [0.2, 0.24, 0.08, 16], [x, 0.04, z]); b.cyl(K.darkSteel(), [0.05, 0.2, 0.14, 16], [x, 2.92, z]); for (let j = 0; j < 4; j++) b.box(K.darkSteel(), [0.015, 0.36, 0.015], [x + Math.sin(j * TAU / 4 + 0.8) * 0.15, 2.68, z + Math.cos(j * TAU / 4 + 0.8) * 0.15]); on.push(b.lamp(new THREE.CapsuleGeometry(0.1, 0.16, 6, 16), 0xffb45a, [x, 2.68, z])); }
  else if (what === 'windows') { b.box(K.brick(), [4.4, 2.5, 0.2], [0, 1.25, -0.3]); b.box(K.darkSteel(), [4.7, 0.12, 0.7], [0, 2.56, -0.2], [0.18, 0, 0]); b.box(K.darkSteel(), [0.86, 1.95, 0.06], [0, 0.98, -0.18]); b.mesh(new THREE.SphereGeometry(0.035, 10, 8), K.copper(), [0.32, 0.95, -0.12]); for (const x of [-1.45, 1.45]) { on.push(b.lamp(new THREE.PlaneGeometry(1.0, 0.9), 0xffbe6a, [x, 1.45, -0.17])); for (const q of [-0.5, 0, 0.5]) b.box(K.wood(), [0.05, 0.96, 0.05], [x + q, 1.45, -0.15]); for (const q of [-0.46, 0, 0.46]) b.box(K.wood(), [1.05, 0.05, 0.05], [x, 1.45 + q, -0.15]); } on.push(b.lamp(new THREE.SphereGeometry(0.09, 14, 10), 0xffd08a, [0, 2.25, -0.02])); }
  else {
    b.box(K.paint(0x33383c), [2.6, 1.9, 0.5], [0, 0.98, -0.15]); b.box(K.darkSteel(), [2.7, 0.08, 0.6], [0, 1.96, -0.15]); b.box(K.darkSteel(), [2.7, 0.08, 0.6], [0, 0.04, -0.15]);
    if (what === 'panel') { for (let i = 0; i < 12; i++) on.push(b.lamp(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 16), 0xffb45a, [-1.0 + (i % 6) * 0.4, 1.6 - Math.floor(i / 6) * 0.3, 0.12], [Math.PI / 2, 0, 0])); for (let i = 0; i < 5; i++) { b.box(K.steel(), [0.1, 0.3, 0.06], [-0.9 + i * 0.45, 0.85, 0.13]); b.cyl(K.rubber(), [0.03, 0.03, 0.18, 10], [-0.9 + i * 0.45, 0.92, 0.2], [0.8, 0, 0]); } }
    else { for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { b.box(K.paint([0x5a3d3a, 0x3d4a5a, 0x47553c][j]), [0.3, 0.4, 0.1], [-1.0 + i * 0.4, 0.42 + j * 0.56, 0.12]); on.push(b.lamp(new THREE.SphereGeometry(0.03, 10, 8), 0xffb45a, [-1.0 + i * 0.4, 0.7 + j * 0.56, 0.15])); } b.tube(K.rubber(), [[1.3, 0.4, 0], [1.7, 0.2, 0.2], [1.95, 0.4, 0.5]], 0.035); b.box(K.darkSteel(), [0.7, 0.6, 0.3], [2.1, 0.36, 0.5]); extra.push(b.lamp(new THREE.BoxGeometry(0.56, 0.44, 0.02), 0xff6a28, [2.1, 0.38, 0.66])); }
  }
  const zap = b.sparks({ at: what === 'lamps' ? [0, 2.7, 0] : [0.6, 1.2, 0.2], n: 30 });
  const spare = then ? then.map((c, i) => b.lamp(new THREE.SphereGeometry(0.17, 18, 12), c, [-0.7 + i * 1.4, 0.62, 0.95])) : [];
  if (then) then.forEach((c, i) => { b.cyl(K.darkSteel(), [0.2, 0.24, 0.5, 16], [-0.7 + i * 1.4, 0.25, 0.95]); });
  const red = left ? on.slice(0, 3).map(m => { const q = b.lamp(m.geometry.clone(), left, m.position.toArray(), m.rotation.toArray().slice(0, 3)); q.scale.setScalar(1.05); return q; }) : [];
  b.on((p, t) => {
    on.forEach((m, i) => { const at = 0.12 + 0.5 * ((i * 0.618) % 1), dying = p > at - 0.1 && p < at, lit = p < at; m.material.emissiveIntensity = lit ? (dying ? 1.8 * (Math.sin(t * 40 + i) > 0 ? 1 : 0.1) : 1.8) : 0.0; });
    extra.forEach(m => { m.material.emissiveIntensity = 1.6 * (1 - seg(p, 0.45, 0.95)); });
    zap.set(p > 0.1 && p < 0.62 ? 0.9 : 0, t);
    spare.forEach((m, i) => { m.material.emissiveIntensity = p > 0.66 && Math.floor(t * 1.6 + i * 0.5) % 2 === 0 ? 2.6 : 0.02; });
    red.forEach((m, i) => { m.material.emissiveIntensity = p > 0.7 + i * 0.08 ? 1.8 : 0; });
  });
  return b.done({ focus: [0, what === 'lamps' ? 1.7 : 1.2, 0], rest: then ? [0, 0.8, 0.8] : undefined, foot: what === 'lamps' ? 2.3 : what === 'windows' ? 2.35 : 1.6, size: 2.5, height: 2.4, outdoors: what === 'windows' });
};

/** A short: sparks out of a box, then the lamp over it gone and the wall black. */
E.short = (b, { lamp = 0xffb45a }) => {
  const K = b.kit;
  b.box(K.steel(), [0.14, 3.2, 0.14], [-1.0, 1.6, -0.2]); b.box(K.steel(), [0.14, 3.2, 0.14], [1.0, 1.6, -0.2]); b.box(K.steel(), [2.3, 0.16, 0.16], [0, 3.15, -0.2]);
  b.cyl(K.darkSteel(), [0.3, 0.3, 0.5, 24], [0, 2.85, -0.2], [0, 0, Math.PI / 2]); for (let i = 0; i < 9; i++) b.mesh(new THREE.TorusGeometry(0.31, 0.02, 6, 28), K.rust(), [-0.2 + i * 0.05, 2.85, -0.2], [0, Math.PI / 2, 0]);
  b.box(K.paint(0x3a3f36), [0.7, 0.9, 0.3], [0.9, 1.3, 0.02]); const door = b.mover([0.55, 1.3, 0.18]); const g = new THREE.BoxGeometry(0.68, 0.86, 0.03); g.translate(0.34, 0, 0); b.mesh(g, K.paint(0x4a5046), [0, 0, 0], null, door); b.still(door);
  for (let i = 0; i < 3; i++) b.box(K.copper(), [0.06, 0.6, 0.05], [0.72 + i * 0.18, 1.3, 0.14]); b.tube(K.rubber(), [[0.9, 0.85, 0.05], [0.85, 0.4, 0.1], [0.3, 0.12, 0.3], [-0.9, 0.06, 0.4], [-1.9, 0.05, 0.2]], 0.045);
  const cage = b.mover([-0.05, 1.3, -0.2]); b.box(K.darkSteel(), [1.2, 0.07, 0.8], [0, 0, 0], null, cage); for (const [x, z] of [[-0.57, -0.37], [0.57, -0.37], [-0.57, 0.37], [0.57, 0.37]]) b.box(K.darkSteel(), [0.05, 1.1, 0.05], [x, 0.55, z], null, cage); b.box(K.darkSteel(), [1.2, 0.06, 0.8], [0, 1.1, 0], null, cage); b.cyl(K.rubber(), [0.02, 0.02, 0.5, 6], [0, 1.35, 0], null, cage); b.still(cage);
  const l = b.lamp(new THREE.SphereGeometry(0.1, 16, 12), lamp, [0, 3.32, -0.02]), z = b.sparks({ at: [0.9, 1.35, 0.25], n: 46, throwing: 2.2, every: 0.42 }), sm = b.plume({ at: [0.9, 1.6, 0.2], n: 30, color: 0x2f2c2a, size: 0.6, rise: 1.7, wide: 0.3, life: 2.4 });
  const soot = movingPart(b.mesh(new THREE.CircleGeometry(0.42, 24), b.own({ color: 0x0e0c0b, roughness: 1, transparent: true, opacity: 0 }), [0.9, 1.45, 0.175]));
  b.on((p, t) => { const k = seg(p, 0.15, 0.3); door.rotation.y = -1.9 * k; z.set((p > 0.05 && p < 0.8 ? 1 : p >= 0.8 ? 0.25 : 0), t); sm.set(0.42 * seg(p, 0.2, 0.5), t); l.material.emissiveIntensity = p > 0.3 ? 0 : p > 0.05 ? (Math.sin(t * 50) > 0 ? 2 : 0.2) : 1.8; soot.material.opacity = 0.9 * k; cage.position.y = lerp(1.3, 0.9, clamp01((p - 0.2) / 0.12)); cage.rotation.z = -0.13 * seg(p, 0.24, 0.4); });
  return b.done({ focus: [0.3, 1.5, 0], foot: 1.3, size: 2.0, height: 2.6 });
};

/** A row of battery jars. opts: cut (the leads are snipped) or they fade one by one; colors */
E.cells = (b, { cut = false, n = 5, liquid = 0x42877f }) => {
  const K = b.kit, w = n * 0.56;
  b.box(K.wood(), [w + 0.4, 0.08, 0.7], [0, 0.72, 0]); for (const s of [-1, 1]) for (const z of [-0.28, 0.28]) b.box(K.wood(), [0.09, 0.7, 0.09], [s * (w / 2 + 0.08), 0.35, z]); b.box(K.wood(), [w, 0.05, 0.6], [0, 0.25, 0]);
  const leads = [];
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.56; b.cyl(K.glass(), [0.19, 0.19, 0.5, 24], [x, 1.02, 0]); b.cyl(K.liquid(liquid), [0.175, 0.175, 0.36, 24], [x, 0.96, 0]); b.box(K.zinc(), [0.03, 0.52, 0.12], [x - 0.08, 1.1, 0]); b.box(K.copper(), [0.03, 0.52, 0.12], [x + 0.08, 1.1, 0]); if (i < n - 1) { const g = b.mover([x + 0.08, 1.36, 0]); b.tube(K.rubber(), [[0, 0, 0], [0.1, 0.16, 0], [0.3, 0.16, 0], [0.4, 0, 0]], 0.018, g); b.still(g); leads.push(g); } }
  b.cyl(K.darkSteel(), [0.03, 0.03, 0.9, 10], [w / 2 + 0.25, 1.2, 0]); const bulb = b.lamp(new THREE.SphereGeometry(0.13, 18, 14), 0xffc46a, [w / 2 + 0.25, 1.75, 0]); b.cyl(K.copper(), [0.07, 0.07, 0.08, 14], [w / 2 + 0.25, 1.62, 0]);
  const z = b.sparks({ at: [0, 1.45, 0.05], n: 26 }), glow = []; for (let i = 0; i < n; i++) glow.push(b.lamp(new THREE.SphereGeometry(0.028, 10, 8), 0xffb45a, [(i - (n - 1) / 2) * 0.56, 0.78, 0.37]));
  if (cut) { const s = b.mover([0.3, 0.8, 0.3]); for (const q of [-1, 1]) { b.box(K.steel(), [0.02, 0.24, 0.03], [q * 0.03, 0.1, 0], [0, 0, q * 0.3], s); b.box(K.paint(0x8c2a1e), [0.03, 0.2, 0.03], [q * 0.06, -0.1, 0], [0, 0, -q * 0.3], s); } s.rotation.set(-1.4, 0, 0.6); b.still(s); }
  b.on((p, t) => {
    leads.forEach((g, i) => { const k = cut ? seg(p, 0.1 + i * 0.16, 0.24 + i * 0.16) : 0; g.rotation.z = -1.5 * k; g.rotation.x = 0.6 * k; });
    glow.forEach((m, i) => { m.material.emissiveIntensity = 1.6 * (1 - seg(p, 0.1 + 0.7 * i / n, 0.25 + 0.7 * i / n)); });
    bulb.material.emissiveIntensity = cut ? (p < 0.12 ? 2 : 0) : 2 * Math.pow(1 - seg(p, 0.05, 0.95), 1.5); z.set(cut && p > 0.08 && p < 0.7 ? 0.9 : 0, t);
  });
  return b.done({ focus: [0.1, 1.15, 0], foot: w / 2 + 0.45, size: w / 2 + 0.8, height: 1.7 });
};

/** Casks warming on their own. opts: n, steam, melt (snow goes from round it), color, colors */
E.glow = (b, { n = 1, steam = 0.3, melt = false, color = 0xff7a2c, core = false, mixed = false }) => {
  const K = b.kit, skins = [], heat = i => (mixed ? [0, 2.2, 0.8][i % 3] : 1.35);
  const snow = melt ? b.sheet({ r: 3.4, color: 0xf6f9fb, tint: 0xdde8ef, rough: 0.95, thick: 0.05, seed: 5, rag: 0.2, soft: 0.3 }) : null; snow?.set(1);
  if (core) { b.cyl(K.concrete(), [1.3, 1.45, 0.3, 36], [0, 0.15, 0]); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; b.cyl(K.steel(), [0.05, 0.05, 1.5, 12], [Math.cos(a) * 0.95, 1.0, Math.sin(a) * 0.95]); } b.mesh(new THREE.TorusGeometry(0.95, 0.06, 8, 44), K.darkSteel(), [0, 1.75, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 7; i++) { const a = i * TAU / 6, r = i === 6 ? 0 : 0.45, m = K.hot(); m.emissive.set(color); skins.push(m); movingPart(b.cyl(m, [0.11, 0.11, 1.3, 18], [Math.cos(a) * r, 0.95, Math.sin(a) * r])); } }
  else for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.95, z = -0.2 * (i % 2);
    b.lathe(K.paint([0x7a7d80, 0x6e5f3c, 0x4f5a63][mixed ? i % 3 : 0]), [[0.001, 0.02], [0.36, 0.02], [0.4, 0.08], [0.4, 0.3], [0.36, 0.34], [0.36, 0.7], [0.4, 0.74], [0.4, 0.94], [0.34, 1.02], [0.001, 1.04]], [x, 0, z], null, undefined, 32);
    b.mesh(new THREE.TorusGeometry(0.12, 0.02, 8, 20), K.darkSteel(), [x, 1.08, z], [Math.PI / 2, 0, 0]); for (let j = 0; j < 8; j++) b.box(K.darkSteel(), [0.05, 0.34, 0.03], [x + Math.sin(j * TAU / 8) * 0.375, 0.52, z + Math.cos(j * TAU / 8) * 0.375], [0, j * TAU / 8, 0]);
    const m = K.hot(); m.emissive.set(color); skins.push(m); movingPart(b.mesh(new THREE.CylinderGeometry(0.366, 0.366, 0.34, 32, 1, true), m, [x, 0.52, z]));
  }
  const hole = melt ? b.sheet({ r: 1.9, color: 0x4a4440, tint: 0x37322f, rough: 0.35, thick: 0.062, seed: 8, rag: 0.24, soft: 0.3 }) : null;
  const st = b.plume({ at: [0, core ? 1.8 : 0.9, 0], n: 44, size: 0.9, rise: 2.2, wide: core ? 0.7 : mixed ? 0.3 : 0.35 * n, life: 3 }), shim = b.puffs({ n: 18, color, size: 1.1, glow: true });
  b.on((p, t) => { const k = seg(p, 0.05, 0.85); skins.forEach((m, i) => { m.emissiveIntensity = k * heat(i) * (0.9 + 0.1 * Math.sin(t * 2 + i)); }); st.set(steam * seg(p, 0.2, 0.8), t); hole?.set(seg(p, 0.15, 1)); shim.set(0.12 * k, (i, o) => { const a = i * 2.4; o[0] = Math.cos(a) * 0.5 * Math.max(1, n * 0.6); o[1] = 0.4 + 0.6 * rnd(i); o[2] = Math.sin(a) * 0.5; }); });
  return b.done({ focus: [0, 0.75, 0], foot: core ? 1.5 : 0.5 + n * 0.46, size: melt ? 2.6 : 1.4 + n * 0.4, height: 1.4 });
};

/** A stove going out under a pot. */
E.stove = (b) => {
  const K = b.kit;
  b.box(K.darkSteel(), [1.5, 0.75, 0.9], [0, 0.52, 0]); b.box(K.steel(), [1.6, 0.05, 1.0], [0, 0.92, 0]); for (const [x, z] of [[-0.65, -0.35], [0.65, -0.35], [-0.65, 0.35], [0.65, 0.35]]) b.cyl(K.darkSteel(), [0.04, 0.03, 0.16, 8], [x, 0.08, z]);
  b.cyl(K.darkSteel(), [0.09, 0.09, 1.9, 18], [-0.5, 1.85, -0.3]); b.box(K.steel(), [0.7, 0.42, 0.03], [0.1, 0.5, 0.455]);
  const fire = b.lamp(new THREE.PlaneGeometry(0.58, 0.3), 0xff7a28, [0.1, 0.5, 0.475]); for (let i = 0; i < 6; i++) b.box(K.darkSteel(), [0.02, 0.34, 0.02], [-0.14 + i * 0.1, 0.5, 0.485]);
  b.lathe(K.zinc(), [[0.001, 0], [0.3, 0], [0.33, 0.05], [0.33, 0.34], [0.35, 0.36], [0.32, 0.36], [0.31, 0.06], [0.001, 0.04]], [0.25, 0.95, 0], null, undefined, 30); const soup = b.own({ color: 0x8a5a2c, roughness: 0.3 }); movingPart(b.cyl(soup, [0.31, 0.31, 0.02, 28], [0.25, 1.24, 0])); b.cyl(K.wood(), [0.018, 0.018, 0.6, 8], [0.42, 1.42, 0], [0, 0, -0.5]);
  for (let i = 0; i < 4; i++) b.lathe(K.paint([0x7a5a48, 0x5c6b70][i % 2]), [[0.001, 0], [0.07, 0], [0.12, 0.08], [0.11, 0.08], [0.06, 0.015], [0.001, 0.015]], [-0.42 + (i % 2) * 0.04, 0.95 + i * 0.035, 0.28], null, undefined, 18);
  const flames = b.jet({ at: [0.1, 0.4, 0.52], dir: [0, 0.32, 0.03], n: 34, color: 0xffa040, size: 0.2, wide: 0.3, life: 0.5, glow: true }), st = b.plume({ at: [0.25, 1.3, 0], n: 30, size: 0.5, rise: 1.2, wide: 0.25, life: 2.2 }), cold = b.sheet({ r: 1.7, color: 0xeef4f7, tint: 0xd2dfe7, rough: 0.95, thick: 0.01, seed: 9, rag: 0.32, soft: 0.4 });
  const puff = b.plume({ at: [0.1, 0.7, 0.55], n: 26, color: 0x4a4643, size: 0.45, rise: 1.2, wide: 0.2, life: 2 });
  b.on((p, t) => { const k = 1 - seg(p, 0.1, 0.55), fl = 0.6 + 0.4 * Math.sin(t * 13) * Math.sin(t * 5.1); flames.set(0.75 * k * (p > 0.1 ? fl : 1), t); fire.material.emissiveIntensity = 1.9 * k * (0.85 + 0.15 * fl); st.set(0.3 * (1 - seg(p, 0.35, 0.8)), t); mix(soup, C(0x8a5a2c), C(0xb9b6a8), seg(p, 0.5, 1)); cold.set(seg(p, 0.45, 1)); puff.set(0.4 * seg(p, 0.4, 0.5) * (1 - seg(p, 0.8, 1)), t); });
  return b.done({ focus: [0.1, 0.9, 0.2], foot: 1.1, size: 1.9, height: 2 });
};

/* ---------------- instruments ---------------- */

/** A dial climbing, or falling. opts: from, to, shatter, leak (a joint hissing), jets, counter (a ticking lamp), ladder */
E.gauge = (b, { from = 0.3, to = 0.95, shatter = false, leak = false, jets = 0, counter = null, ladder = false, puff = 0xe6ebee, jump = false }) => {
  const K = b.kit;
  for (const x of [-0.7, 0.7]) { b.box(K.darkSteel(), [0.12, 2.1, 0.12], [x, 1.05, -0.12]); b.box(K.darkSteel(), [0.3, 0.04, 0.4], [x, 0.02, -0.12]); }
  b.box(K.paint(0x3b4146), [1.75, 1.25, 0.08], [0, 1.62, -0.05]); b.box(K.steel(), [1.85, 0.06, 0.12], [0, 2.27, -0.05]);
  const d = dial(b, [0, 1.62, 0.04], 0.52);
  b.tube(K.copper(), [[0, 1.1, 0], [0, 0.75, 0.05], [0.4, 0.5, 0.02], [1.3, 0.5, 0], [2.0, 0.5, 0]], 0.05); b.cyl(K.steel(), [0.1, 0.1, 0.16, 16], [1.25, 0.5, 0], [0, 0, Math.PI / 2]);
  if (ladder) { for (const s of [-1, 1]) b.box(K.wood(), [0.06, 3.2, 0.06], [-1.5 + s * 0.24, 1.5, 0.1], [-0.2, 0, 0]); for (let i = 0; i < 8; i++) b.cyl(K.wood(), [0.02, 0.02, 0.5, 8], [-1.5, 0.3 + i * 0.36, 0.34 - i * 0.073], [0, 0, Math.PI / 2]); }
  const glassMat = b.own({ color: 0xd8e8ee, roughness: 0.04, transparent: true, opacity: 0.2 }), pane = movingPart(b.mesh(new THREE.CircleGeometry(0.52, 36), glassMat, [0, 1.62, 0.125]));
  const bits = shatter ? b.debris({ n: 36, geo: shardGeo(0.12), mat: b.own({ color: 0xd8e8ee, roughness: 0.05, transparent: true, opacity: 0.5, side: THREE.DoubleSide }), from: [0, 1.62, 0.15], spread: 1.5, dir: [0, 0.6], up: 0.3, size: [0.5, 1.4], flat: true, seed: 4 }) : null;
  const out = []; for (let i = 0; i < Math.max(jets, leak ? 1 : 0); i++) { if (i) b.cyl(K.steel(), [0.1, 0.1, 0.16, 16], [1.75, 0.5, 0], [0, 0, Math.PI / 2]); out.push(b.jet({ at: [1.25 + i * 0.5, 0.58, 0.05], dir: [0.15 + (i ? 0.25 : 0), i ? 0.55 : 1.25, 0.5], n: 46, color: i ? 0xd9d2a8 : puff, size: 0.3, wide: 0.24, life: i ? 1.2 : 0.7 })); }
  const lamp = b.lamp(new THREE.SphereGeometry(0.07, 14, 10), counter || 0xd8352a, [0.7, 2.12, 0.05]);
  b.on((p, t) => {
    // One that will not settle never does: it goes on hopping for as long as it stands there.
    const k = jump ? (p >= 1 ? [1, 0.55, 0.85, 0.25, 0.7][Math.floor(t * 1.1) % 5] : [0, 0.35, 0.3, 0.75, 0.6, 1][Math.floor(p * 5.999)]) : seg(p, 0.05, 0.6);
    d.turn(lerp(from, to, k) + (p > 0.02 ? 0.012 * Math.sin(t * 37) * (to > from ? k : 0) : 0));
    pane.scale.setScalar(shatter && p > 0.62 ? 0.0001 : 1); bits?.set(clamp01((p - 0.62) / 0.35)); out.forEach((j, i) => j.set(0.42 * seg(p, 0.1 + i * 0.15, 0.3 + i * 0.15), t));
    lamp.material.emissiveIntensity = p > 0.35 && Math.sin(t * (counter ? 14 : 7)) > 0 ? 2.4 : 0.03;
  });
  return b.done({ focus: [0.2, 1.35, 0], foot: ladder ? 1.8 : 1.4, size: 1.9, height: 2.2 });
};

/** A load on a platform scale: the locking lever is thrown, the plate takes the weight and the needle swings. opts: from, to (where it stops), ingots */
E.scale = (b, { from = 0, to = 0.45, color = 0x4d5b4a, ingots = false }) => {
  const K = b.kit;
  b.box(K.darkSteel(), [1.5, 0.1, 1.3], [0, 0.05, 0.1]); const plate = b.mover([0, 0.16, 0.1]); b.box(K.steel(), [1.35, 0.06, 1.15], [0, 0, 0], null, plate); b.still(plate);
  b.box(K.paint(0x2f4a3a), [0.22, 1.7, 0.2], [0, 0.95, -0.72]); b.cyl(K.paint(0x2f4a3a), [0.5, 0.5, 0.16, 36], [0, 1.95, -0.72], [Math.PI / 2, 0, 0]); const d = dial(b, [0, 1.95, -0.62], 0.44, { danger: 2 });
  const g = b.mover([0, 0.19, 0.1]);
  if (ingots) for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const q = new THREE.BoxGeometry(0.24, 0.12, 0.62); b.mesh(q, K.copper(), [j % 2 ? 0 : (i - 1) * 0.28, 0.07 + j * 0.13, j % 2 ? (i - 1) * 0.28 : 0], [0, j % 2 ? Math.PI / 2 : 0, 0], g); } else addDrum(K, g, [0, 0, 0], color, { band: 0xc9a23a });
  b.still(g);
  const mark = b.box(K.paint(0xd8b13a), [0.03, 0.16, 0.02], [0, 0, 0]); mark.position.set(Math.sin(0.35) * 0.36, 1.95 + Math.cos(0.35) * 0.36, -0.56); mark.rotation.z = -0.35;
  const lever = b.mover([0.13, 1.15, -0.66]); b.cyl(K.steel(), [0.016, 0.016, 0.46, 10], [0, 0.23, 0], null, lever); b.mesh(new THREE.SphereGeometry(0.045, 14, 10), K.paint(0x8e2a22), [0, 0.47, 0], null, lever); b.still(lever);
  b.on((p, t) => { const s = seg(p, 0.14, 0.26); lever.rotation.z = lerp(0.35, -1.9, seg(p, 0.04, 0.18)); g.position.y = 0.19 - 0.03 * s; plate.position.y = 0.16 - 0.03 * s; const w = clamp01((p - 0.22) / 0.6); d.turn(lerp(from, to, w <= 0 ? 0 : 1 - Math.pow(1 - w, 2) * Math.cos(w * 17))); void t; });
  return b.done({ focus: [0, 1.2, -0.2], foot: 1.05, size: 1.8, height: 2.3 });
};

/** A screen on its stand filling with marks. opts: show 'dots'|'spots'|'bands', color, colors */
E.screen = (b, { show = 'dots', color = 0xffc46a, colors = [0xd8352a, 0xe6a443, 0x4aa36a, 0x5a78d8] }) => {
  const K = b.kit;
  b.box(K.darkSteel(), [2.7, 1.8, 0.14], [0, 1.75, -0.1]); b.box(K.paint(0x0a0d0c), [2.5, 1.6, 0.02], [0, 1.75, -0.02]); for (const s of [-1, 1]) { b.box(K.steel(), [0.1, 0.9, 0.1], [s * 0.9, 0.45, -0.1]); b.box(K.darkSteel(), [0.12, 0.05, 0.9], [s * 0.9, 0.025, -0.05]); } b.box(K.paint(0x33383c), [1.0, 0.5, 0.45], [0, 0.55, 0.05]); for (let i = 0; i < 6; i++) b.cyl(K.steel(), [0.035, 0.035, 0.04, 12], [-0.36 + i * 0.145, 0.62, 0.29], [Math.PI / 2, 0, 0]);
  const steps = [];
  if (show === 'bands') colors.forEach((c, i) => { const m = b.lamp(new THREE.PlaneGeometry(0.075, 1.36), c, [-0.95 + [0, 0.42, 0.78, 1.55, 1.8][i % 5], 1.75, 0.0]); steps.push((p, t) => { m.material.emissiveIntensity = p > 0.15 + i * 0.16 ? 1.7 + 0.1 * Math.sin(t * 9 + i) : 0; }); });
  else {
    const n = show === 'dots' ? 150 : 34, im = new THREE.InstancedMesh(K.own(new THREE.CircleGeometry(show === 'dots' ? 0.022 : 0.055, 12)), K.lit(color), n); im.userData.noMerge = true; im.frustumCulled = false; b.group.add(im);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(); let was = -1;
    const pts = Array.from({ length: n }, (_, i) => (show === 'dots' ? (() => { const a = rnd(i * 3.1) * TAU, r = 0.12 + 0.62 * Math.pow(rnd(i * 5.3), 0.8); return [Math.cos(a) * r, Math.sin(a) * r]; })() : (() => { const ring = i % 3 ? 1 : 0, a = i * 1.1; return ring ? [Math.cos(a) * 1.0 * (0.7 + 0.3 * rnd(i)), Math.sin(a) * 0.65] : [(rnd(i) - 0.5) * 0.3, (rnd(i * 2) - 0.5) * 0.3]; })()));
    steps.push(p => { if (p === was) return; was = p; pts.forEach(([x, y], i) => im.setMatrixAt(i, M.compose(V(x, 1.75 + y, 0), Q, V(1, 1, 1).multiplyScalar(p > 0.06 + 0.88 * i / n ? 1 : 0.0001)))); im.instanceMatrix.needsUpdate = true; });
  }
  const lamp = b.lamp(new THREE.SphereGeometry(0.05, 12, 8), 0xd8352a, [1.2, 2.56, 0.0]);
  b.on((p, t) => { for (const s of steps) s(p, t); lamp.material.emissiveIntensity = p > 0.5 && Math.sin(t * 5) > 0 ? 2 : 0.05; });
  return b.done({ focus: [0, 1.5, 0], foot: 1.45, size: 1.8, height: 2.5 });
};

/** Knocking on a pipe that runs out of a fall of rock: it jumps, dust comes off it, and it stops. */
E.knock = (b) => {
  const K = b.kit; for (let i = 0; i < 20; i++) b.mesh(K.boulder(0.35 + 0.35 * rnd(i)), K.rock(), [-1.7 + 1.5 * (rnd(i * 3) - 0.5), 0.15 + 1.5 * rnd(i * 5) * (1 - Math.abs(rnd(i * 3) - 0.5)), -0.3 + (rnd(i * 7) - 0.5) * 1.4], [i, i * 2, i * 3]);
  const pipe = b.mover([-1.4, 0.95, 0]); const g = new THREE.CylinderGeometry(0.09, 0.09, 3.4, 18); g.rotateZ(Math.PI / 2); g.translate(1.7, 0, 0); b.mesh(g, K.steel(), [0, 0, 0], null, pipe); b.cyl(K.darkSteel(), [0.16, 0.16, 0.06, 18], [3.38, 0, 0], [0, 0, Math.PI / 2], pipe); b.still(pipe);
  for (const x of [0.4, 1.6]) { b.box(K.darkSteel(), [0.08, 0.86, 0.08], [x, 0.43, 0]); b.box(K.darkSteel(), [0.3, 0.03, 0.3], [x, 0.015, 0]); }
  const lamp = b.mover([1.2, 0.02, 0.7]); b.lathe(K.darkSteel(), [[0.09, 0], [0.09, 0.05], [0.06, 0.07], [0.06, 0.24], [0.1, 0.26], [0.02, 0.33]], [0, 0, 0], null, lamp, 18); b.still(lamp); const gl = b.lamp(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 14), 0xffb45a, [1.2, 0.17, 0.7]);
  const dust = b.puffs({ n: 50, color: 0x9a8f82, size: 0.22 }), pebbles = b.debris({ n: 16, geo: chip(0.06, 0.05, 0.05), mat: K.rock(), from: [-0.6, 1.2, 0.3], spread: 1.0, dir: [0.3, 0.4], up: 0.2, seed: 5 });
  // Three knocks, a gap, three more, then two weaker ones.
  const hits = [0.1, 0.18, 0.26, 0.46, 0.54, 0.62, 0.8, 0.9], hit = p => { let s = 0; for (let i = 0; i < hits.length; i++) { const d = p - hits[i]; if (d >= 0 && d < 0.06) s = Math.max(s, (1 - d / 0.06) * (i > 5 ? 0.4 : 1)); } return s; };
  b.on((p, t) => { const k = p >= 1 ? 0 : hit(p); pipe.position.y = 0.95 + 0.055 * k * Math.sin(p * 260); pipe.rotation.z = 0.018 * k * Math.sin(p * 220); dust.set(p >= 1 || p <= 0 ? 0 : 0.15 + 0.5 * k, (i, o) => { const a = (i * 0.37 + p * 5) % 1; o[0] = -1.2 + (i % 25) * 0.13; o[1] = 0.86 - a * 0.75; o[2] = 0.08 * Math.sin(i * 7); }); pebbles.set(seg(p, 0.1, 0.9)); gl.material.emissiveIntensity = 1.4 + 0.2 * Math.sin(t * 8) - 0.6 * k; });
  return b.done({ focus: [0, 0.85, 0], foot: 2.1, size: 2.3, height: 1.4 });
};

/* ---------------- taken, ruined, left behind ---------------- */

/**
 * Sheet metal rusting through, one fine skin of points: scale breaks out in patches, darkens and runs together, and the
 * thinnest places go to holes you can see through, ragged and dark at the lip. `round`: wrapped as a pipe along x.
 */
function rusting(b, { w, h, round = 0, at }) {
  const g = round ? new THREE.CylinderGeometry(round, round, w, 110, 150, true) : new THREE.PlaneGeometry(w, h, 110, 150);
  if (round) g.rotateZ(Math.PI / 2);
  const P = g.attributes.position, n = P.count, col = new Float32Array(n * 4), rust = new Float32Array(n), thin = new Float32Array(n), grain = new Float32Array(n), run = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), u = x + (round ? 0.9 * P.getZ(i) : 0) + 4.3, v = y * (round ? 1.6 : 1) + 7.1;
    grain[i] = noise2(u * 34, v * 34);
    // Water sits low and in the seams, so that is where it starts.
    const low = round ? -y / round * 0.12 : (0.5 - (y + h / 2) / h) * 0.24;
    rust[i] = clamp01(0.5 * noise2(u * 2.6, v * 2.6) + 0.3 * noise2(u * 7, v * 7) + 0.2 * noise2(u * 19, v * 19) - low);
    thin[i] = clamp01(0.6 * noise2(u * 3.4 + 11, v * 3.4) + 0.25 * noise2(u * 9, v * 9 + 5) + 0.15 * noise2(u * 24, v * 24) - low * 0.6);
    run[i] = noise2(u * 16, v * 0.9);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  const m = b.own({ color: 0xffffff, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.42, metalness: 0.6 }), mesh = movingPart(b.mesh(g, m, at));
  const steel = C(0x82878b), ochre = C(0x8c5526), brown = C(0x43261a), black = C(0x120c09), c = new THREE.Color();
  let was = -1;
  return p => {
    if (p === was) return; was = p;
    const spread = lerp(-0.12, 1.1, seg(p, 0.02, 0.85)), gone = lerp(0.02, 0.37, seg(p, 0.3, 1));
    for (let i = 0; i < n; i++) {
      const k = clamp01((spread - rust[i]) * 7 + (run[i] - 0.5) * 0.9), old = clamp01((spread - rust[i] - 0.22) * 2.6), left = thin[i] - gone;
      c.copy(steel).multiplyScalar(0.86 + 0.2 * grain[i]).lerp(ochre, k * (0.75 + 0.25 * grain[i])).lerp(brown, old * (0.45 + 0.55 * grain[i])).lerp(black, clamp01(1 - left * 16) * 0.85);
      col[i * 4] = c.r; col[i * 4 + 1] = c.g; col[i * 4 + 2] = c.b; col[i * 4 + 3] = clamp01(0.5 + left * 30);
    }
    g.attributes.color.needsUpdate = true;
    m.roughness = lerp(0.42, 0.95, p); m.metalness = lerp(0.6, 0.08, p);
    void mesh;
  };
}

/** Metal eaten away. opts: what 'pipe'|'plate', n (a second, sound one beside it), color of the runoff */
E.corrode = (b, { what = 'plate', n = 1, runoff = 0x8a5a24, fizz = 0 }) => {
  const K = b.kit;
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? 0 : (i - (n - 1) / 2) * 1.9, sound = i > 0;
    if (what === 'pipe') for (const s of [-1, 1]) { b.cyl(K.darkSteel(), [0.4, 0.4, 0.08, 30], [x + s * 1.3, 1, 0], [0, 0, Math.PI / 2]); b.box(K.concrete(), [0.4, 0.72, 0.6], [x + s * 0.85, 0.36, 0]); }
    else for (const s of [-1, 1]) { b.box(K.darkSteel(), [0.1, 2.15, 0.14], [x + s * 0.67, 1.07, 0]); b.box(K.darkSteel(), [0.24, 0.05, 0.6], [x + s * 0.67, 0.025, 0]); }
    if (sound) { b.box(K.paint(0x9ba1a5), [1.25, 1.7, 0.03], [x, 1.1, 0]); continue; }
    const eat = rusting(b, what === 'pipe' ? { w: 2.6, round: 0.3, at: [x, 1, 0] } : { w: 1.25, h: 1.7, at: [x, 1.1, 0] });
    b.on(p => eat(p));
  }
  const x0 = n === 1 ? 0 : -(n - 1) / 2 * 1.9, run = b.jet({ at: [x0, 0.8, 0.2], dir: [0, 0, 0.12], n: 30, color: runoff, size: 0.09, fall: 0.78, wide: 0.75, life: 0.7 }), pool = b.sheet({ r: 1.9, at: [x0, 0.85], color: runoff, tint: new THREE.Color(runoff).multiplyScalar(0.7), rough: 0.12, thick: 0.014, squash: 0.65, seed: 7, wet: true }), flakes = b.debris({ n: 34, geo: chip(0.05, 0.015, 0.04), mat: K.rust(), from: [x0, 0.9, 0.15], spread: 0.95, dir: [0, 0.5], up: 0.1, seed: 9 }), bub = fizz ? b.jet({ at: [x0, 0.6, 0.12], dir: [0, 0.9, 0.12], n: 46, color: 0xffffff, size: 0.09, wide: 0.6, life: 0.9 }) : null;
  b.on((p, t) => { run.set(0.75 * seg(p, 0.3, 0.45), t); pool.set(seg(p, 0.35, 1)); flakes.set(seg(p, 0.3, 1)); bub?.set(fizz * seg(p, 0.1, 0.3), t); });
  return b.done({ focus: [0, 0.95, 0.1], foot: what === 'pipe' ? 1.6 : 0.4 + n * 0.8, size: 1.3 + n * 0.8, height: 2.2, wet: [x0, 0.85, 1.5] });
};

/** People making off with what was stored here. opts: what 'sacks'|'drums', n left, takers, color */
E.raid = (b, { what = 'sacks', takers = 2, color = 0x4d5b4a, prints = 0x3a342c }) => {
  const K = b.kit; let nth = 0;
  b.box(K.wood(), [2.6, 0.12, 1.3], [0, 0.1, -0.2]); for (let i = 0; i < 5; i++) b.box(K.wood(), [2.6, 0.03, 0.18], [0, 0.175, -0.7 + i * 0.26]);
  const thing = (at, parent, tilt = 0) => (what === 'sacks' ? b.mesh(sackGeo(0.42, 0.18, 0.27, ++nth), sacking(K), [at[0], at[1] + 0.18, at[2]], [0, tilt, 0], parent) : addDrum(K, parent || b.group, at, color, { band: 0xc9a23a }));
  if (what === 'sacks') { for (const [x, y, z, r] of [[-0.85, 0.2, -0.25, 0.1], [-0.8, 0.2, 0.3, -0.2], [-0.82, 0.53, 0.02, 0.4]]) thing([x, y, z], undefined, r); } else for (const [x, z] of [[-0.9, -0.4], [-0.9, 0.25]]) thing([x, 0.2, z]);
  // One knocked over and left, and the gap where the rest stood.
  const tip = b.mover([0.75, 0.2, 0.2]); thing([0, 0, 0], tip); b.still(tip); const gy = b.ground(1.15, 1.2);
  const grit = b.sheet({ r: 0.9, at: [1.3, 1.6], color: 0x7c7368, tint: 0x5d554b, rough: 0.98, thick: 0.02, seed: 3, rag: 0.3, soft: true });
  const who = []; for (let i = 0; i < takers; i++) { const c = buildCloak(K); b.group.add(c.group); const load = new THREE.Group(); load.userData.noMerge = true; load.position.set(0, 1.12, 0.38); load.scale.setScalar(what === 'sacks' ? 0.95 : 0.72); thing([0, what === 'sacks' ? -0.1 : -0.5, 0], load); b.still(load); c.group.add(load); who.push({ c, a: (takers === 1 ? 0.25 : -0.75 + 1.5 * i / (takers - 1)) }); }
  const steps = []; for (const w of who) for (let i = 0; i < 14; i++) { const d = 1.2 + i * 0.62, s = i % 2 ? 0.12 : -0.12, x = Math.sin(w.a) * d + Math.cos(w.a) * s, z = -Math.cos(w.a) * d - 0.4 + Math.sin(w.a) * s, m = movingPart(b.mesh(new THREE.CircleGeometry(0.11, 12), K.paint(prints), [x, b.ground(x, z) + 0.012, z], [-Math.PI / 2, 0, Math.PI - w.a])); m.scale.set(0.7, 1.35, 1); steps.push([m, i]); }
  b.on((p, t, run) => {
    const k = clamp01((p - 0.02) / 0.3); tip.rotation.z = -1.5 * k * (what === 'sacks' ? 0.35 : 1); tip.position.set(lerp(0.75, 1.3, k), lerp(0.2, gy + (what === 'sacks' ? 0.02 : 0.3), k * k), lerp(0.2, 1.2, k)); grit.set(seg(p, 0.25, 0.7));
    for (const w of who) { if (run === null) { w.c.park(); continue; } const d = 0.9 + Math.max(0, run - 0.25) * 1.75, x = Math.sin(w.a) * d, z = -Math.cos(w.a) * d - 0.4; w.c.pose(x, b.ground(x, z), z, Math.PI - w.a, d * 2.2, 1); }
    for (const [m, i] of steps) { const on = p >= 1 || (run !== null && (1.2 + i * 0.62) < 0.9 + Math.max(0, run - 0.25) * 1.75); m.scale.set(on ? 0.7 : 0.0001, on ? 1.35 : 0.0001, 1); }
  });
  return b.done({ focus: [0, 0.75, -0.3], foot: 1.55, size: 2.6, height: 1.5 });
};

/** Stores coming down or being tipped out. opts: what 'sacks'|'ingots'|'crates', color (of what spills), n */
E.stack = (b, { what = 'sacks', color = 0xd2b12e, tint = null }) => {
  const K = b.kit, items = [];
  b.box(K.wood(), [2.4, 0.12, 1.2], [0, 0.08, -0.45]);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - (j > 2 ? 1 : 0); i++) { const x = (i - 1.5) * 0.56 + (j % 2) * 0.12, y = 0.16 + j * (what === 'ingots' ? 0.17 : 0.33), z = -0.45; const g = j >= 2 ? b.mover([x, y, z]) : null, at = g ? [0, 0, 0] : [x, y, z];
    if (what === 'sacks') b.mesh(sackGeo(0.46, 0.19, 0.29, i + j * 5 + 1), sacking(K), [at[0], at[1] + 0.17, at[2]], [0, Math.PI / 2 + 0.12 * Math.sin(i * 3 + j), 0], g || undefined); else if (what === 'crates') { b.box(K.wood(), [0.5, 0.32, 0.5], [at[0], at[1] + 0.16, at[2]], null, g || undefined); for (const s of [-0.18, 0.18]) b.box(K.darkSteel(), [0.03, 0.33, 0.52], [at[0] + s, at[1] + 0.16, at[2]], null, g || undefined); } else { const q = new THREE.CylinderGeometry(0.1, 0.16, 0.72, 4); q.rotateY(Math.PI / 4); q.rotateX(Math.PI / 2); q.scale(1.3, 0.62, 1); b.mesh(q, K.paint(color), [at[0], at[1] + 0.08, at[2]], null, g || undefined); }
    if (g) { b.still(g); const gx = x * 1.35 + 0.3 * (rnd(i + j * 7) - 0.5), gz = 0.75 + 0.8 * rnd(i * 3 + j); items.push({ g, a: [x, y, z], b: [gx, b.ground(gx, gz) + (what === 'sacks' ? 0 : 0.02) + (j === 3 ? 0.16 : 0), gz], late: 0.1 + 0.2 * rnd(i * 9 + j), r: [0.5 * (rnd(i * 2 + j) - 0.5), 2.4 * rnd(i + j * 4), 0.7 * (rnd(i * 5 + j) - 0.5)] }); } }
  const out = what === 'ingots' ? null : { heap: b.mover([0.15, b.ground(0.15, 1.1), 1.1]), sheet: b.sheet({ r: 1.9, at: [0.15, 1.1], color, tint: tint ?? new THREE.Color(color).multiplyScalar(0.8), rough: 0.98, thick: 0.02, squash: 0.75, seed: 12, rag: 0.28, soft: true }), jet: b.jet({ at: [0.1, 0.95, 0.1], dir: [0.05, 0.05, 0.75], n: 60, color, size: 0.13, fall: 0.95, wide: 0.45, life: 0.5 }) };
  if (out) { b.lathe(K.paint(color), [[0.95, 0], [0.72, 0.14], [0.42, 0.33], [0.14, 0.45], [0.001, 0.47]], [0, 0, 0], null, out.heap, 28); b.still(out.heap); }
  const dust = b.plume({ at: [0.1, 0.3, 0.9], n: 40, color: what === 'ingots' ? 0x8d857a : color, size: 0.8, rise: 1.1, wide: 1.0, life: 2.4 });
  b.on((p, t) => { for (const q of items) { const k = clamp01((p - q.late) / 0.35); q.g.position.set(lerp(q.a[0], q.b[0], k), lerp(q.a[1], q.b[1], k * k) + 0.25 * k * (1 - k), lerp(q.a[2], q.b[2], k)); q.g.rotation.set(q.r[0] * k + (what === 'crates' ? 0 : 0.0), q.r[1] * k, q.r[2] * k); } if (out) { const k = seg(p, 0.25, 0.95); out.heap.scale.set(Math.max(0.0001, k), Math.max(0.0001, k), Math.max(0.0001, k)); out.sheet.set(seg(p, 0.3, 1)); out.jet.set(0.9 * seg(p, 0.2, 0.28) * (1 - seg(p, 0.8, 0.95)), t); } dust.set(0.3 * seg(p, 0.25, 0.4) * (1 - 0.97 * seg(p, 0.75, 1)), t); });
  return b.done({ focus: [0.05, 0.65, 0.3], foot: 1.7, size: 2.1, height: 1.6 });
};

/** Labels taken off. opts: what 'drums'|'crates'|'tank', burn (scorched instead of scraped), colors, n */
E.scrape = (b, { what = 'drums', burn = false, n = 4, color = 0x4d5b4a, label = 0xe6dcc0 }) => {
  const K = b.kit, tags = [], bare = K.mat(burn ? 'charred' : 'scraped', () => new THREE.MeshStandardMaterial({ color: burn ? 0x14100d : 0x9da2a5, roughness: burn ? 1 : 0.35, metalness: burn ? 0 : 0.7 }));
  const tag = (x, y, z, w, h, ry = 0) => { const c = Math.cos(ry), s = Math.sin(ry), g = b.mover([x, y, z]); g.rotation.y = ry; void c; void s; const paper = K.paint(label); b.box(paper, [w, h, 0.012], [0, 0, 0], null, g); b.box(K.paint(0x8a2c22), [w * 0.8, h * 0.18, 0.004], [0, h * 0.28, 0.008], null, g); for (let i = 0; i < 3; i++) b.box(K.paint(0x2a2622), [w * (0.72 - 0.14 * i), h * 0.06, 0.004], [0, h * (0.05 - 0.15 * i), 0.008], null, g); b.still(g); const m = movingPart(b.box(bare, [w * 1.08, h * 1.08, 0.006], [x, y, z - 0.004])); m.rotation.y = ry; tags.push({ g, m, y, h }); };
  if (what === 'tank') { b.lathe(K.steel(), [[0.001, 0.4], [0.9, 0.42], [1.0, 0.52], [1.0, 2.3], [0.8, 2.5], [0.001, 2.58]], [0, 0, 0], null, undefined, 40); for (let i = 0; i < 4; i++) b.box(K.darkSteel(), [0.14, 0.5, 0.14], [Math.sin(i * TAU / 4 + 0.8) * 0.8, 0.22, Math.cos(i * TAU / 4 + 0.8) * 0.8]); b.box(K.darkSteel(), [1.0, 0.72, 0.1], [0, 1.45, 0.97]); tag(0, 1.45, 1.03, 0.92, 0.64); b.cyl(K.steel(), [0.05, 0.05, 0.5, 12], [0.4, 0.62, 1.05], [Math.PI / 2, 0, 0]); }
  else for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.78, z = -0.22 * (i % 2); if (what === 'crates') { b.box(K.wood(), [0.68, 0.62, 0.62], [x, 0.31, z]); for (const s of [-0.28, 0.28]) b.box(K.wood(), [0.07, 0.64, 0.66], [x + s, 0.31, z]); tag(x, 0.33, z + 0.34, 0.42, 0.32); if (i % 2 === 0 && n > 2) { b.box(K.wood(), [0.6, 0.55, 0.55], [x + 0.32, 0.9, z - 0.08], [0, 0.15, 0]); } } else { addDrum(K, b.group, [x, 0, z], color, { band: null }); tag(x, 0.46, z + 0.3, 0.34, 0.26); } }
  const curls = b.debris({ n: 40, geo: new THREE.CylinderGeometry(0.03, 0.035, 0.1, 8, 1, true, 0, 4.2), mat: burn ? K.paint(0x1c1815) : K.paint(label), from: [0, 0.5, 0.45], spread: 1.25, dir: [0, 0.35], up: 0.15, size: [0.6, 1.5], ground: (x, z) => b.ground(x, z) + 0.02, seed: 2 });
  const smoke = b.puffs({ n: 40, color: burn ? 0xff8a3c : 0xb8b0a2, size: burn ? 0.22 : 0.16, glow: burn });
  const N = tags.length, when = i => 0.05 + 0.8 * i / N;
  b.on((p, t) => { tags.forEach((q, i) => { const k = seg(p, when(i), when(i) + 0.8 / N); q.g.scale.y = Math.max(0.0001, 1 - k); q.g.position.y = q.y - q.h * 0.5 * k; q.m.scale.set(1, Math.max(0.0001, k), 1); q.m.position.y = q.y + q.h * 0.54 * (1 - k); }); curls.set(seg(p, 0.12, 1)); const at = tags[Math.min(N - 1, Math.max(0, Math.floor((p - 0.05) / 0.8 * N)))]; smoke.set(p > 0.05 && p < 0.88 ? 0.7 : 0, (i, o) => { const a = (i * 0.37 + t * 2.4) % 1; o[0] = at.g.position.x + 0.32 * (rnd(i) - 0.5) + 0.1 * a; o[1] = at.g.position.y - 0.05 + (burn ? 0.3 * a : 0.05 - 0.4 * a * a); o[2] = at.g.position.z + 0.05 + 0.2 * a; }); });
  return b.done({ focus: [0, what === 'tank' ? 1.3 : 0.5, 0.2], foot: what === 'tank' ? 1.15 : n * 0.39 + 0.35, size: what === 'tank' ? 1.8 : n * 0.4 + 0.8, height: 1.5 });
};

/** Dust. opts: from 'cask' (tipped out) | 'door' (creeping under it) | 'bag' (falling from a hopper), color */
E.dust = (b, { from = 'cask', color = 0x9a978f }) => {
  const K = b.kit; let step = () => {}, at = [0.3, 1.0], jet = null, foot = 0.9;
  if (from === 'door') { b.box(K.darkSteel(), [0.2, 2.5, 0.35], [-0.85, 1.25, -0.4]); b.box(K.darkSteel(), [0.2, 2.5, 0.35], [0.85, 1.25, -0.4]); b.box(K.darkSteel(), [1.9, 0.22, 0.35], [0, 2.55, -0.4]); b.box(K.paint(0x4a5046), [1.5, 2.34, 0.09], [0, 1.25, -0.42]); for (const y of [0.6, 1.9]) b.box(K.steel(), [1.4, 0.09, 0.05], [0, y, -0.35]); b.mesh(new THREE.TorusGeometry(0.17, 0.025, 8, 24), K.steel(), [0.45, 1.25, -0.3]); at = [0, 0.55]; foot = 1.05; jet = b.jet({ at: [0, 0.06, -0.3], dir: [0, 0.06, 1.3], n: 60, color, size: 0.35, wide: 0.75, life: 1.3 }); }
  else if (from === 'bag') { for (const [x, z] of [[-0.7, -0.6], [0.7, -0.6], [-0.7, 0.5], [0.7, 0.5]]) b.box(K.darkSteel(), [0.1, 2.0, 0.1], [x, 1.0, z]); b.lathe(K.steel(), [[0.14, 1.35], [0.16, 1.4], [0.85, 2.1], [0.85, 2.5], [0.81, 2.5], [0.81, 2.1], [0.12, 1.42]], [0, 0, -0.05], null, undefined, 4); at = [0, 0.2]; foot = 1.1; jet = b.jet({ at: [0, 1.34, -0.05], dir: [0, 0, 0.05], n: 60, color, size: 0.2, fall: 1.3, wide: 0.12, life: 0.55 }); }
  else { const d = b.mover([0, 0, -0.2]); b.lathe(K.paint(0x7a7d80), [[0.001, 0.02], [0.36, 0.02], [0.4, 0.08], [0.4, 0.3], [0.36, 0.34], [0.36, 0.7], [0.4, 0.74], [0.4, 0.98], [0.34, 0.98], [0.33, 0.1], [0.001, 0.08]], [0, 0, 0], null, d, 32); b.still(d); const lid = b.mover([0.9, 0.03, 0.2]); b.cyl(K.darkSteel(), [0.4, 0.4, 0.06, 30], [0, 0, 0], null, lid); b.still(lid); const gy = b.ground(0, 0.1); step = p => { const k = seg(p, 0.02, 0.3); d.rotation.x = 1.75 * k; d.position.set(0, lerp(0, gy + 0.42, k), lerp(-0.2, 0.0, k)); lid.position.set(lerp(0, 0.95, k), lerp(1.02, 0.04, k * k), lerp(-0.2, 0.35, k)); }; at = [0, 1.35]; jet = b.jet({ at: [0, 0.4, 0.95], dir: [0, 0.03, 0.5], n: 60, color, size: 0.25, fall: 0.4, wide: 0.3, life: 0.6 }); foot = 1.0; }
  const heap = b.mover([at[0], b.ground(...at), at[1]]); b.lathe(K.paint(color), [[0.9, 0], [0.65, 0.1], [0.36, 0.24], [0.12, 0.33], [0.001, 0.34]], [0, 0, 0], null, heap, 28); b.still(heap);
  const film = b.sheet({ r: 2.4, at, color, tint: new THREE.Color(color).multiplyScalar(0.82), rough: 1, thick: 0.012, seed: 16, rag: 0.3, soft: true }), haze = b.plume({ at: [at[0], 0.3, at[1]], n: 40, color, size: 1.0, rise: 1.3, wide: 1.1, life: 3 });
  b.on((p, t) => { step(p); const k = seg(p, 0.25, 0.95); heap.scale.setScalar(Math.max(0.0001, k * (from === 'door' ? 0.6 : 1))); heap.scale.y = Math.max(0.0001, k * (from === 'door' ? 0.35 : 1)); film.set(seg(p, 0.2, 1)); jet.set(0.8 * seg(p, 0.12, 0.25) * (1 - seg(p, 0.85, 1)), t); haze.set(0.24 * seg(p, 0.2, 0.5) * (1 - 0.85 * seg(p, 0.8, 1)), t); });
  return b.done({ focus: [0, from === 'cask' ? 0.5 : 0.9, 0.4], foot, size: 2.2, height: 1.6 });
};

/** A grain bin opened and fouled. */
E.bin = (b, { grain = 0xd9b45e, grit = 0x2b2724 }) => {
  const K = b.kit;
  b.lathe(K.zinc(), [[1.15, 0.02], [1.2, 0.05], [1.2, 1.3], [1.24, 1.33], [1.2, 1.36], [1.14, 1.36], [1.14, 0.06]], [0, 0, -0.3], null, undefined, 40); for (const y of [0.35, 0.7, 1.05]) b.mesh(new THREE.TorusGeometry(1.21, 0.018, 6, 48), K.darkSteel(), [0, y, -0.3], [Math.PI / 2, 0, 0]);
  const g = new THREE.SphereGeometry(1.13, 36, 10, 0, TAU, 0, Math.PI / 2); g.scale(1, 0.26, 1); b.mesh(g, K.paint(grain), [0, 1.12, -0.3]); const grains = b.debris({ n: 90, geo: chip(0.025, 0.02, 0.04), mat: K.paint(grain), from: [0, 1.4, -0.3], spread: 1.0, up: 0, ground: (x, z) => 1.13 + 0.27 * Math.sqrt(Math.max(0, 1 - (x * x + (z + 0.3) ** 2) / 1.28)), seed: 6 }); grains.set(1);
  const lids = [-1, 1].map(s => { const m = b.mover([s * 0.6, 1.48, -0.3]); const h = new THREE.CylinderGeometry(1.24, 1.24, 0.05, 32, 1, false, s > 0 ? 0 : Math.PI, Math.PI); b.mesh(h, K.zinc(), [-s * 0.6, 0, 0], null, m); b.box(K.darkSteel(), [0.08, 0.06, 0.4], [0, 0.05, 0], null, m); b.still(m); return { m, s }; });
  const dark = b.debris({ n: 260, geo: chip(0.04, 0.03, 0.04), mat: K.paint(grit), from: [0.2, 2.3, -0.1], spread: 0.86, up: 0, size: [0.5, 1.3], ground: (x, z) => 1.16 + 0.27 * Math.sqrt(Math.max(0, 1 - (x * x + (z + 0.3) ** 2) / 1.28)), seed: 19 }), fall = b.jet({ at: [0.2, 2.35, -0.15], dir: [0, 0, 0], n: 60, color: grit, size: 0.12, fall: 1.0, wide: 0.22, life: 0.5 }), mess = b.sheet({ r: 1.4, at: [0.5, 1.2], color: grit, tint: grain, rough: 1, thick: 0.012, seed: 5, rag: 0.36, soft: true, grain: 1 });
  const gy = [b.ground(-1.75, 0.6), b.ground(1.75, 0.6)];
  b.on((p, t) => { for (const { m, s } of lids) { const k = seg(p, 0.02, 0.3); m.position.set(s * lerp(0.6, 1.62, k), lerp(1.48, (s < 0 ? gy[0] : gy[1]) + 0.62, k), lerp(-0.3, 0.25, k)); m.rotation.z = -s * 1.25 * k; } fall.set(0.95 * seg(p, 0.3, 0.36) * (1 - seg(p, 0.85, 0.95)), t); dark.set(seg(p, 0.35, 1)); mess.set(seg(p, 0.5, 1)); });
  return b.done({ focus: [0, 1.15, -0.1], foot: 1.95, size: 2.1, height: 1.8 });
};

/** Pages torn out of a cabinet of records. */
E.pages = (b) => {
  const K = b.kit, paper = K.mat('page', () => new THREE.MeshStandardMaterial({ color: 0xe4dbc2, roughness: 0.95, side: THREE.DoubleSide }));
  b.box(K.paint(0x3d4440), [1.5, 2.0, 0.6], [0, 1.0, -0.35]); const ds = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { const m = b.mover([-0.36 + i * 0.72, 0.32 + j * 0.45, -0.05]); b.box(K.paint(0x4c5550), [0.66, 0.4, 0.03], [0, 0, 0], null, m); b.box(K.steel(), [0.18, 0.03, 0.04], [0, 0.05, 0.03], null, m); b.box(K.paint(0x23211e), [0.6, 0.3, 0.44], [0, -0.03, -0.24], null, m); b.box(paper, [0.5, 0.06, 0.38], [0, 0.13, -0.24], null, m); b.still(m); ds.push({ m, out: (i + j * 2) % 3 === 0 ? 0.42 : (i + j) % 2 ? 0.16 : 0, late: 0.06 * (i + j * 2) }); }
  const g = new THREE.PlaneGeometry(0.22, 0.3, 2, 3), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, 0.03 * Math.sin(a.getX(i) * 12 + a.getY(i) * 6)); g.computeVertexNormals();
  const fly = b.debris({ n: 58, geo: g, mat: paper, from: [0, 1.2, 0.1], spread: 2.2, dir: [0, 0.45], up: 0.75, size: [0.8, 1.2], flat: true, seed: 27 });
  const book = b.mover([0.5, b.ground(0.5, 0.95) + 0.05, 0.95]); for (const s of [-1, 1]) { b.box(K.paint(0x5a2a22), [0.26, 0.02, 0.36], [s * 0.14, 0.01, 0], [0, 0, s * 0.12], book); b.box(paper, [0.23, 0.03, 0.32], [s * 0.13, 0.035, 0], [0, 0, s * 0.12], book); } b.still(book); const ember = b.puffs({ n: 1, size: 0.01 }); void ember;
  b.on(p => { for (const d of ds) d.m.position.z = -0.05 + d.out * seg(p, 0.05 + d.late, 0.22 + d.late); fly.set(seg(p, 0.15, 1)); const k = clamp01((p - 0.1) / 0.3); book.position.y = lerp(1.6, b.ground(0.5, 0.95) + 0.04, k * k); book.scale.setScalar(k > 0 ? 1 : 0.0001); });
  return b.done({ focus: [0, 0.9, 0.3], foot: 1.0, size: 2.2, height: 2.1 });
};

/** A bed of reeds going over. */
E.wilt = (b, { green = 0x5e7d3a, dead = 0x7a5f34, water = 0x8d7a2f }) => {
  const K = b.kit, n = 130, m = b.own({ color: green, roughness: 0.9, side: THREE.DoubleSide }), g = new THREE.ConeGeometry(0.02, 1, 4, 4); g.translate(0, 0.5, 0);
  const im = new THREE.InstancedMesh(K.own(g), m, n); im.userData.noMerge = true; im.frustumCulled = false; b.group.add(im);
  const pool = b.sheet({ r: 2.7, squash: 0.7, color: 0x4d7078, tint: 0x3f5f66, rough: 0.07, thick: 0.03, seed: 2, rag: 0.2 }); pool.set(1); const bad = b.sheet({ r: 2.5, squash: 0.7, color: water, tint: new THREE.Color(water).multiplyScalar(0.75), rough: 0.12, thick: 0.045, seed: 9, rag: 0.24 });
  const r = Array.from({ length: n }, (_, i) => { const a = rnd(i * 3.3) * TAU, d = Math.sqrt(rnd(i * 5.1)) * 2.1; return { x: Math.cos(a) * d, z: Math.sin(a) * d * 0.62, h: 0.8 + 0.85 * rnd(i * 7), a: rnd(i * 9) * TAU, late: clamp01((Math.cos(a) * d + 2.1) / 4.2) }; }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  let last = -1, lastP = -1;
  b.on((p, t) => { bad.set(seg(p, 0, 0.8)); mix(m, C(green), C(dead), seg(p, 0.25, 0.95)); const tick = Math.floor(t * 20); if (p === lastP && (tick === last || p >= 1)) return; last = tick; lastP = p; r.forEach((q, i) => { const k = seg(p, 0.1 + 0.4 * q.late, 0.5 + 0.45 * q.late); e.set(0.08 * Math.sin((p >= 1 ? 0 : t) * 1.4 + q.x * 2) * (1 - k) + 1.32 * k, q.a, 0); im.setMatrixAt(i, M.compose(V(q.x, b.ground(q.x, q.z), q.z), Q.setFromEuler(e), V(1, q.h * (1 - 0.2 * k), 1))); }); im.instanceMatrix.needsUpdate = true; });
  return b.done({ outdoors: true, focus: [0, 0.5, 0], foot: 2.0, size: 2.9, height: 1 });
};

/** A camp left in a hurry. */
E.camp = (b) => {
  const K = b.kit, tent = b.mover([-0.9, 0, -0.8]);
  const g = new THREE.BufferGeometry(), w = 1.05, l = 1.15, h = 1.5; g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, l, 0, h, l, 0, h, -l, -w, 0, l, 0, h, -l, -w, 0, -l, w, 0, l, 0, h, -l, 0, h, l, w, 0, l, w, 0, -l, 0, h, -l, -w, 0, -l, 0, h, -l, w, 0, -l], 3)); { const q = [...g.attributes.position.array], back = []; for (let i = 0; i < q.length; i += 9) back.push(...q.slice(i + 6, i + 9), ...q.slice(i + 3, i + 6), ...q.slice(i, i + 3)); const all = [...q, ...back]; g.setAttribute('position', new THREE.Float32BufferAttribute(all, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: all.length / 3 }, (_, i) => [all[i * 3] + all[i * 3 + 2], all[i * 3 + 1]]).flat(), 2)); }
  g.computeVertexNormals(); b.mesh(g, K.canvas(), [0, 0, 0], null, tent);
  for (const s of [-1, 1]) { b.cyl(K.wood(), [0.025, 0.03, h + 0.12, 8], [0, (h + 0.12) / 2, s * l], null, tent); b.tube(K.canvas(), [[0, h, s * l], [0, h * 0.5, s * (l + 0.32)], [0, 0.02, s * (l + 0.6)]], 0.008, tent); }
  b.mesh(new THREE.CylinderGeometry(0.03, 0.03, 2 * l, 8), K.canvas(), [0, h, 0], [Math.PI / 2, 0, 0], tent); b.still(tent);
  for (let i = 0; i < 9; i++) { const a = i * TAU / 9; b.mesh(K.boulder(0.13), K.rock(), [1.0 + Math.cos(a) * 0.4, 0.07, 0.4 + Math.sin(a) * 0.4], [i, i, i]); } for (let i = 0; i < 4; i++) b.cyl(K.wood(), [0.04, 0.05, 0.6, 8], [1.0, 0.12, 0.4], [1.35, i * 0.8, 0]);
  for (const [x, z, r] of [[1.9, 0.3, 0.2], [0.4, 1.2, 1.3]]) { b.box(K.wood(), [0.5, 0.05, 0.3], [x, 0.36, z], [0, r, 0]); for (const s of [-1, 1]) b.box(K.wood(), [0.05, 0.34, 0.28], [x + s * 0.2 * Math.cos(r), 0.17, z - s * 0.2 * Math.sin(r)], [0, r, 0]); }
  const mug = b.mover([0.75, 0.42, 1.2]); b.lathe(K.zinc(), [[0.001, 0], [0.055, 0], [0.06, 0.12], [0.05, 0.12], [0.045, 0.012], [0.001, 0.012]], [0, 0, 0], null, mug, 16); b.still(mug); const gy = b.ground(0.75, 1.5);
  const fire = b.jet({ at: [1.0, 0.15, 0.4], dir: [0, 0.75, 0], n: 44, color: 0xff9a3c, size: 0.34, wide: 0.22, life: 0.55, glow: true }), sm = b.plume({ at: [1.0, 0.3, 0.4], n: 34, color: 0x7d7a76, size: 0.6, rise: 2.0, wide: 0.25, life: 3 }), lamp = b.lamp(new THREE.CapsuleGeometry(0.06, 0.08, 4, 12), 0xffb45a, [-0.9, 1.2, 0.42]), dust = b.sheet({ r: 2.6, color: 0x9b978e, tint: 0x837e74, rough: 1, thick: 0.01, seed: 3, rag: 0.3, soft: true });
  b.on((p, t) => { const k = seg(p, 0.25, 0.75); fire.set(0.75 * (1 - seg(p, 0.1, 0.4)), t); sm.set(0.32 * seg(p, 0.2, 0.5) * (1 - 0.5 * seg(p, 0.8, 1)), t); lamp.material.emissiveIntensity = p > 0.3 ? 0 : 1.7; tent.scale.set(1 + 0.12 * k, 1 - 0.66 * k, 1 + 0.08 * k); tent.rotation.z = 0.14 * k; mug.position.set(0.75, lerp(0.42, gy + 0.05, k * k), lerp(1.2, 1.5, k)); mug.rotation.x = 1.5 * k; dust.set(seg(p, 0.4, 1)); });
  return b.done({ focus: [0.1, 0.65, 0], foot: 2.0, size: 2.5, height: 1.5 });
};

/** Drifting ash or powder settling is `dust`; every kind the plan names is built above. */
export const EVENT_KINDS = Object.freeze(Object.keys(E));

/**
 * Build one scene's event.
 * @param {object} kit the world's materials (`props.js` `makeKit`)
 * @param {{ kind: string }} def the scene's `event`
 * @param {(x: number, z: number) => number} ground the ground's height round it, in its own frame
 */
export function buildEvent(kit, def, ground) {
  const make = E[def.kind];
  if (!make) throw new Error(`no event of kind "${def.kind}"`);
  const { kind, ...opts } = def;
  const ev = make(new Build(kit, ground), opts);
  ev.kind = kind;
  ev.set(0, 0);
  return ev;
}
