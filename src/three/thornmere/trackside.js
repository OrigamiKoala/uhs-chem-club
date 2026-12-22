/**
 * thornmere/trackside.js — What stands along the tracks: the lamp posts, the gates, the finger posts, and the sights in the tar that
 * a driver passes every few seconds. Where each stands is declared in `map-plan.js`; this file is only what they look like.
 *
 * Everything still is built into one group a stretch (`chunk`), so it merges into one mesh a material there and can be left out when it
 * is far away. A gate's pole moves, so it stays a mesh of its own.
 */

import * as THREE from 'three';
import { TAR_LEVEL } from './site-plan.js';
import { TRACK_POSTS, SIGHTS, FINGER_POSTS, GATES, GATE_POST, REGIONS, groundHeight } from './map-plan.js';
import { shapes, buildLampPost } from './plant.js';
import { rootGeometry } from './trunk.js';
import { rng, part } from '../ember/kit.js';

const { cyl, box, tree, limb, between } = shapes;

/* ------------------------------------------------------------------ painted names */

const ROW = 96, WIDE = 768;
/** One picture holds every region's name, a row each, so all the boards share a material. */
export function signMaterial(own) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDE; canvas.height = ROW * 8;
  const c = canvas.getContext('2d');
  c.fillStyle = '#4b3f30'; c.fillRect(0, 0, WIDE, ROW * 8);
  REGIONS.forEach((r, i) => {
    // The grain of the board under the paint.
    for (let k = 0; k < 14; k++) { c.fillStyle = `rgba(${k % 2 ? '20,14,8' : '150,126,96'},0.10)`; c.fillRect(0, i * ROW + ((k * 37) % ROW), WIDE, 2 + (k % 3)); }
    c.fillStyle = '#e2d6bd';
    c.font = "700 58px 'Quantico', 'JetBrains Mono', monospace";
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(r.name.toUpperCase(), WIDE / 2, i * ROW + ROW / 2 + 3, WIDE - 40);
  });
  const map = own(new THREE.CanvasTexture(canvas));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return own(new THREE.MeshStandardMaterial({ map, roughness: 0.85, metalness: 0 }));
}
/** A name board `w` by `h`, the paint on both faces, its middle at the group's origin, facing +z and -z. */
function nameBoard(ctx, g, region, w, h) {
  const i = REGIONS.findIndex(r => r.id === region);
  const plank = part(ctx, new THREE.BoxGeometry(w, h, 0.07), ctx.M.timberDark, 0, 0, 0, { cast: true });
  g.add(plank);
  for (const s of [1, -1]) {
    const geo = new THREE.PlaneGeometry(w - 0.1, h - 0.08);
    const uv = geo.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / 8);
    const face = part(ctx, geo, ctx.M.sign, 0, 0, s * 0.048);
    if (s < 0) face.rotation.y = Math.PI;
    g.add(face);
  }
}

/* ------------------------------------------------------------------ the sights */

/** A tar barrel: staves bellied in one turned shape, four hoops proud of them, the pitch standing in its open top. */
const barrel = (ctx, g, x, y, z, { r = 0.42, h = 1.05, tilt = null, mat = null } = {}) => {
  const b = new THREE.Group();
  b.position.set(x, y, z);
  if (tilt) b.rotation.set(...tilt);
  const at = t => r * (1 - 0.13 * (2 * t - 1) ** 2);
  const lathe = (pts, m, cast) => { const o = part(ctx, new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), 16), m, 0, 0, 0, { cast }); b.add(o); return o; };
  lathe([[0, -h / 2], ...[0, 0.25, 0.5, 0.75, 1].map(t => [at(t), (t - 0.5) * h]), [at(1) - 0.05, h / 2]], mat || ctx.M.timber, true);
  for (const t of [0.12, 0.36, 0.64, 0.88]) lathe([[at(t) - 0.012, (t - 0.5) * h - 0.034], [at(t) + 0.016, (t - 0.5) * h], [at(t) - 0.012, (t - 0.5) * h + 0.034]], ctx.M.rusted, false);
  lathe([[at(1) - 0.045, h / 2 - 0.03], [0, h / 2 - 0.03]], ctx.M.pitch, false);
  g.add(b);
  return b;
};
export { barrel };

/** Each sight stands with its origin on the tar's surface; +z runs along the track, +x to the track's right. */
const SIGHT = {
  /** A flat-bottomed tar barge, holed and gone down by the bow with its load still aboard. */
  barge(ctx, g, r) {
    const hull = new THREE.Group();
    hull.position.set(0, 0.15, 0); hull.rotation.set(0.13, 0.35, -0.09);
    for (let i = 0; i < 5; i++) box(ctx, hull, 0.62, 0.12, 7.6, i % 2 ? ctx.M.timber : ctx.M.timberDark, -1.28 + i * 0.64, 0, 0);
    for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) box(ctx, hull, 0.1, 0.34, 7.6 - k * 0.3, k % 2 ? ctx.M.timberDark : ctx.M.timber, s * (1.66 + k * 0.05), 0.24 + k * 0.36, 0); for (let z = -3; z <= 3; z += 1.5) box(ctx, hull, 0.12, 1.2, 0.14, ctx.M.timberDark, s * 1.52, 0.62, z); }
    box(ctx, hull, 3.2, 1.0, 0.12, ctx.M.timberDark, 0, 0.55, 3.72); box(ctx, hull, 3.2, 1.0, 0.12, ctx.M.timberDark, 0, 0.55, -3.72);
    for (const [x, z] of [[-0.8, 1.9], [0.25, 2.2], [0.9, 1.0], [-0.5, 0.75]]) barrel(ctx, hull, x, 0.62, z);
    barrel(ctx, hull, 0.3, 0.5, -1.6, { tilt: [0, 0.4, Math.PI / 2] });
    g.add(hull);
    barrel(ctx, g, 3.4, 0.05, 2.6, { tilt: [0.5, 0.3, 1.2] });
    void r;
  },
  /** Dead trunks standing close, one of them broken over. */
  snags(ctx, g, r) {
    for (const [x, z, h, rb, s] of [[0, 0, 15, 1.25, 1], [-3.6, 3.4, 10.5, 0.95, 2], [2.4, -4.2, 7.5, 0.85, 3]]) {
      const t = tree(ctx, g, rb * 0.45, rb, h, s % 2 ? ctx.M.barkV : ctx.M.barkDarkV, x, h / 2 - 0.9, z, { seed: Math.floor(r() * 9999), broken: 1.8, flare: 0.6, cols: 20, rows: 14, depth: 0.18 });
      t.rotation.set((r() - 0.5) * 0.12, 0, (r() - 0.5) * 0.14);
    }
    g.add(limb(ctx, [-0.2, 8.2, 0.3], [-4.6, 11.4, 1.8], 0.42, 0.14, ctx.M.barkDarkV, { seed: 5, broken: 0.6, cols: 10, rows: 8 }));
    g.add(limb(ctx, [2.4, 6.2, -4.2], [6.0, -0.4, -7.4], 0.5, 0.26, ctx.M.barkV, { seed: 6, broken: 0.5, cols: 12, rows: 10 }));
  },
  /** A giant come down across the track: its butt on one side, its broken neck propped in a fork on the other. */
  arch(ctx, g, r) {
    const seed = Math.floor(r() * 9999);
    tree(ctx, g, 1.7, 2.3, 7.4, ctx.M.barkV, -9.4, 2.6, 0.4, { seed, broken: 1.4, flare: 0.5, cols: 28, rows: 14, depth: 0.22 });
    g.add(limb(ctx, [-8.4, 6.6, 0.3], [10.6, 8.6, -1.4], 1.25, 0.85, ctx.M.barkDarkV, { seed: seed + 1, broken: 1.2, cols: 20, rows: 22, depth: 0.16 }));
    for (const [dx, dz] of [[-0.5, -1.6], [0.9, 1.5]]) g.add(limb(ctx, [8.6 + dx, -1.0, -1.2 + dz * 1.5], [8.6 + dx * 0.4, 7.7, -1.2 + dz * 0.78], 0.62, 0.42, ctx.M.barkV, { seed: seed + 3 + dx, cols: 14, rows: 14 }));
    // Moss and rope hang where people have tied lamps to it.
    for (const x of [-3.4, 3.2]) g.add(between(ctx, [x, 6.3 + x * 0.09, 0], [x, 5.55 + x * 0.09, 0], 0.03, ctx.M.darkSteel, 6));
    for (const x of [-3.4, 3.2]) { box(ctx, g, 0.3, 0.34, 0.3, ctx.M.darkSteel, x, 5.42 + x * 0.09, 0, false); box(ctx, g, 0.2, 0.2, 0.34, ctx.M.lantern, x, 5.4 + x * 0.09, 0, false); }
  },
  /** A timber derrick on piles, its bucket hanging over the hole it was dredging. */
  derrick(ctx, g) {
    for (const [x, z] of [[-1.3, -1.3], [1.3, -1.3], [1.3, 1.3], [-1.3, 1.3]]) cyl(ctx, g, 0.2, 0.26, 3.4, ctx.M.timberDark, x, -0.3, z, 12);
    for (let i = 0; i < 6; i++) box(ctx, g, 0.52, 0.12, 3.4, i % 2 ? ctx.M.timber : ctx.M.timberDark, -1.35 + i * 0.54, 1.46, 0);
    g.add(between(ctx, [0, 1.5, 0], [0, 8.2, 0], 0.2, ctx.M.timber, 12));
    for (const [x, z] of [[-1.2, 1.2], [1.2, 1.2]]) g.add(between(ctx, [x, 1.5, z], [0, 6.0, 0.16], 0.09, ctx.M.timberDark, 10));
    g.add(between(ctx, [0, 2.6, -0.2], [0, 8.6, -6.2], 0.14, ctx.M.timber, 12));
    g.add(between(ctx, [0, 8.2, 0], [0, 8.6, -6.1], 0.025, ctx.M.darkSteel, 6));
    g.add(between(ctx, [0, 8.5, -6.2], [0, 3.0, -6.2], 0.025, ctx.M.darkSteel, 6));
    cyl(ctx, g, 0.62, 0.42, 0.95, ctx.M.rusted, 0, 2.4, -6.2, 16);
    cyl(ctx, g, 0.55, 0.55, 0.04, ctx.M.pitch, 0, 2.86, -6.2, 16, false);
    cyl(ctx, g, 0.34, 0.34, 1.1, ctx.M.timberDark, 0, 2.05, 0.75, 14).rotation.z = Math.PI / 2;
    barrel(ctx, g, -1.0, 2.06, -0.9);
  },
  /** A walking-beam pump that stopped long ago. */
  pump(ctx, g) {
    for (const [x, z] of [[-1.1, -1.6], [1.1, -1.6], [1.1, 1.6], [-1.1, 1.6]]) { g.add(between(ctx, [x, -1.4, z], [x * 0.5, 4.6, z * 0.3], 0.13, ctx.M.darkSteel, 10)); }
    for (const y of [1.0, 2.9]) for (const s of [-1, 1]) g.add(between(ctx, [s * (1.1 - y * 0.1), y, -1.45 + y * 0.18], [s * (1.1 - y * 0.1), y, 1.45 - y * 0.18], 0.06, ctx.M.rusted, 8));
    const beam = new THREE.Group(); beam.position.set(0, 4.85, 0); beam.rotation.x = 0.2;
    box(ctx, beam, 0.42, 0.55, 7.2, ctx.M.rusted, 0, 0, 0); box(ctx, beam, 0.62, 1.5, 0.9, ctx.M.darkSteel, 0, -0.2, 3.5); box(ctx, beam, 0.7, 1.0, 0.8, ctx.M.darkSteel, 0, -0.5, -3.3);
    g.add(beam);
    g.add(between(ctx, [0, 3.4, 3.4], [0, -1.2, 3.4], 0.05, ctx.M.darkSteel, 8));
    cyl(ctx, g, 0.4, 0.46, 1.3, ctx.M.darkSteel, 0, 0.1, 3.4, 16);
    g.add(between(ctx, [0.4, 0.45, 3.4], [4.2, 0.45, 3.4], 0.13, ctx.M.rusted, 12)); g.add(between(ctx, [4.2, 0.5, 3.4], [4.2, -1.0, 3.4], 0.13, ctx.M.rusted, 12));
  },
  /** Sawn stumps, the saw's cut still pale, with the wedge and block left on one. */
  stumps(ctx, g, r) {
    for (const [x, z, h, rb] of [[0, 0, 2.6, 2.1], [-4.6, 2.6, 1.9, 1.5], [3.4, 4.2, 1.5, 1.2], [1.6, -4.8, 2.1, 1.35]]) tree(ctx, g, rb * 0.94, rb, h, ctx.M.barkV, x, h / 2 - 0.9, z, { seed: Math.floor(r() * 9999), flare: 0.45, cols: 26, rows: 8, depth: 0.16 });
    g.add(limb(ctx, [-3.2, 0.15, -3.4], [5.6, 0.0, -8.2], 0.75, 0.55, ctx.M.barkDarkV, { seed: 8, cols: 18, rows: 14 }));
    box(ctx, g, 0.5, 0.4, 0.9, ctx.M.timber, 0.5, 1.92, 0.3); g.add(between(ctx, [-0.6, 1.72, -0.5], [-0.9, 3.0, -0.8], 0.045, ctx.M.timber, 8)); box(ctx, g, 0.1, 0.3, 0.5, ctx.M.rusted, -0.92, 3.02, -0.8);
  },
  /** A raft of felled logs that jammed and was left. */
  logs(ctx, g, r) {
    for (const [x, y, z, a, L, rr] of [[-1.5, 0.1, 0, 0.1, 9, 0.55], [-0.2, 0.05, 0.6, 0.03, 8, 0.62], [1.2, 0.12, -0.3, -0.06, 9.4, 0.58], [2.6, 0.05, 0.4, -0.2, 7, 0.5], [0.5, 1.0, 0.2, 0.3, 7.6, 0.52]]) {
      const dx = Math.sin(a) * L / 2, dz = Math.cos(a) * L / 2;
      g.add(limb(ctx, [x - dx, y, z - dz], [x + dx, y + 0.1, z + dz], rr, rr * 0.84, r() < 0.5 ? ctx.M.barkV : ctx.M.barkDarkV, { seed: Math.floor(r() * 9999), cols: 16, rows: 14, depth: 0.1 }));
    }
    for (const z of [-2.6, 2.4]) cyl(ctx, g, 0.13, 0.17, 3.6, ctx.M.timberDark, -2.6, 0.5, z, 10);
  },
  /** A giant that went over roots and all: the plate of its roots stands on edge, taller than a house. */
  rootplate(ctx, g, r) {
    const seed = Math.floor(r() * 9999);
    g.add(limb(ctx, [0, 1.6, -0.6], [1.6, 0.3, -15], 1.7, 1.0, ctx.M.barkV, { seed, broken: 1.4, cols: 28, rows: 26, depth: 0.2 }));
    cyl(ctx, g, 2.5, 1.7, 1.3, ctx.M.barkDarkV, 0, 1.7, 0.1, 18).rotation.x = Math.PI / 2;
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + r() * 0.25, L = 3.2 + r() * 2.0;
      const c = Math.cos(a), s = Math.sin(a);
      if (s < -0.75) continue;
      const m = part(ctx, rootGeometry([[c * 1.5, 1.7 + s * 1.5, 0.2], [c * L * 0.62, 1.7 + s * L * 0.62, 0.9 + r() * 0.4], [c * L, 1.7 + s * L, 0.3 + r() * 1.3]], 0.5, 0.13, { seed: seed + i, seg: 8, steps: 9 }), i % 2 ? ctx.M.rootV : ctx.M.barkDarkV, 0, 0, 0, { cast: true });
      g.add(m);
    }
  }
};

/* ------------------------------------------------------------------ the gates */

/**
 * A gate: two squared posts either side of the track, logs from each post out into the tar so there is no way round, the region's name
 * over the way on a beam's end, and a pole across the track that swings up when the site opens. `pole` is the part that moves.
 */
function buildGate(ctx, gate, still) {
  const g = new THREE.Group();
  g.name = gate.id;
  // Its frame: +z out of the region, +x along the pole.
  g.position.set(gate.x, gate.y, gate.z);
  g.rotation.y = Math.atan2(gate.out[0], gate.out[1]);
  const P = GATE_POST;
  for (const s of [-1, 1]) {
    box(ctx, g, 0.42, 4.4, 0.42, ctx.M.timberDark, s * P, 1.4, 0);
    box(ctx, g, 0.52, 0.16, 0.52, ctx.M.rusted, s * P, 3.68, 0);
    box(ctx, g, 0.5, 0.2, 0.5, ctx.M.rusted, s * P, 0.75, 0);
    // The sides: three logs on short piles, out past the shore.
    for (const [i, y] of [0.15, 0.62, 1.08].entries()) g.add(limb(ctx, [s * (P + 0.23), y, 0], [s * (P + 2.6), y - 0.1, 0.05], 0.2, 0.17, i % 2 ? ctx.M.barkV : ctx.M.barkDarkV, { seed: 40 + i, cols: 10, rows: 6 }));
    cyl(ctx, g, 0.17, 0.2, 3.6, ctx.M.timberDark, s * (P + 1.9), -0.2, 0.32, 10);
  }
  // The name, on the far post's side where it hangs clear of the track.
  const board = new THREE.Group();
  board.position.set(-P - 1.45, 2.75, 0);
  nameBoard(ctx, board, gate.region, 2.3, 0.5);
  g.add(board);
  box(ctx, g, 2.7, 0.14, 0.14, ctx.M.timberDark, -P - 1.3, 3.13, 0);
  still.add(g);

  const pole = new THREE.Group();
  pole.name = `${gate.id}-pole`;
  pole.position.set(gate.x, gate.y, gate.z);
  pole.rotation.y = g.rotation.y;
  const arm = new THREE.Group();
  // It hangs on the region's side of the posts, on a bracket at each, so that nobody who walks up to it stands in it.
  arm.position.set(P, 1.22, -0.68);
  box(ctx, g, 0.2, 0.3, 0.32, ctx.M.rusted, P, 1.22, -0.36, false); box(ctx, g, 0.2, 0.12, 0.62, ctx.M.rusted, -P, 1.05, -0.5, false);
  // From the pivot across to the other post; the barrel of pitch behind the pivot is what lifts it.
  arm.add(limb(ctx, [0, 0, 0], [-2 * P - 0.1, 0, 0], 0.13, 0.09, ctx.M.timber, { seed: 51, cols: 10, rows: 10, depth: 0.03 }));
  arm.add(limb(ctx, [0, 0, 0], [1.5, 0, 0], 0.15, 0.15, ctx.M.timber, { seed: 52, cols: 10, rows: 4, depth: 0.03 }));
  for (const x of [-1.6, -4.5, -7.4]) cyl(ctx, arm, 0.15, 0.15, 0.5, ctx.M.rusted, x, 0, 0, 12).rotation.z = Math.PI / 2;
  barrel({ ...ctx, M: { ...ctx.M, pitch: ctx.M.rusted } }, arm, 1.45, -0.05, 0, { r: 0.34, h: 0.8, tilt: [Math.PI / 2, 0, 0] });
  pole.add(arm);
  pole.userData.mover = true;
  pole.userData.walkThrough = true;
  return { gate, node: g, pole, arm, open: false, lift: 0 };
}

/** One finger post: a pile in the tar's edge with an arm toward each region. */
function buildFingerPost(ctx, post) {
  const g = new THREE.Group();
  g.position.set(post.x, TAR_LEVEL, post.z);
  cyl(ctx, g, 0.13, 0.17, 5.0, ctx.M.timberDark, 0, 1.5, 0, 12);
  post.arms.forEach((arm, i) => {
    const b = new THREE.Group();
    const [dx, dz] = arm.dir;
    b.rotation.y = Math.atan2(-dz, dx);
    const side = new THREE.Group();
    side.position.set(1.22, 3.55 - i * 0.55, 0);
    nameBoard(ctx, side, arm.region, 2.2, 0.42);
    b.add(side);
    g.add(b);
  });
  return g;
}

/* ------------------------------------------------------------------ all of it */

const CHUNK = 90;
/**
 * Build everything beside the tracks. `stock` is the context the lamp posts wear (stock uvs, as the swamp's own).
 * @returns {{ chunks: THREE.Group[], gates: object[], parts: THREE.Group[] }} `parts`: each thing on its own, for the checks
 */
export function buildTrackside(ctx, stock) {
  const chunks = new Map();
  const chunkAt = (x, z) => {
    const k = `${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`;
    if (!chunks.has(k)) { const g = new THREE.Group(); g.name = `trackside@${k}`; chunks.set(k, g); }
    return chunks.get(k);
  };
  const parts = [];
  const put = (g, name) => { g.name = name; chunkAt(g.position.x, g.position.z).add(g); parts.push(g); return g; };
  TRACK_POSTS.forEach((p, i) => {
    // Their metal is the sights' own, so that they add nothing to draw.
    const g = buildLampPost({ ...stock, M: { ...stock.M, steel: ctx.M.darkSteel, darkSteel: ctx.M.darkSteel, rusted: ctx.M.rusted, concrete: ctx.M.rusted } }, 0);
    // The lantern hangs over the track: the post's arm is its +x.
    g.position.set(p.x, groundHeight(p.x, p.z) - 0.05, p.z);
    g.rotation.y = p.yaw;
    put(g, `track-lamp-${i}`);
  });
  SIGHTS.forEach((s, i) => {
    const g = new THREE.Group();
    g.position.set(s.x, TAR_LEVEL, s.z);
    g.rotation.y = s.yaw;
    SIGHT[s.kind](ctx, g, rng(s.seed));
    put(g, `sight-${i}-${s.kind}`);
  });
  FINGER_POSTS.forEach((p, i) => put(buildFingerPost(ctx, p), `finger-post-${i}`));
  const gates = GATES.map(gate => { const b = buildGate(ctx, gate, chunkAt(gate.x, gate.z)); parts.push(b.node); return b; });
  return { chunks: [...chunks.values()], gates, parts };
}
