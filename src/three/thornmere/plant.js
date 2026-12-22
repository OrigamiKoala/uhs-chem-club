/**
 * thornmere/plant.js — What stands on Thornmere outside its six rooms: the landing pad, a lamp at each door and ridge, the Fifth's gate on
 * the last mound, and the far country that nobody walks to. Each builder takes `ctx` ({ M, own, lamps, t4, field }) and returns a Group
 * with its origin on the ground and `userData.colliders = [{ x, z, r }]` in its own frame.
 *
 * NOTHING IS SCATTERED. A thing is here because the place needs it: a lamp where the way turns, the gate the armour belongs to.
 */

import * as THREE from 'three';
import { part, rng, roughLathe } from '../ember/kit.js';
import { chamferBoxGeometry, turnedGeometry } from '../kettle/kit.js';
import { MOUNDS, TAR_LEVEL, EDGE_IN, HOST_PLAN, ROOM, PAD, PAD_R } from './site-plan.js';
import { REGIONS, trackAt } from './map-plan.js';
import { mergeStatic } from '../materials/pbr-kit.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { trunkGeometry } from './trunk.js';
import { alongGrain } from './grain.js';

export { buildLampPost, buildLandingPad } from '../ember/plant.js';
/** The shapes everything outside a room is built from (`trackside.js` and `outlines.js` use them too). */
export const shapes = { cyl: (...a) => cyl(...a), box: (...a) => box(...a), tree: (...a) => tree(...a), limb: (...a) => limb(...a), between: (...a) => between(...a) };

// BUILT SHAPES (the realism pass): boxes chamfered and cylinders bevelled, uvs in metres (Kettle's kit geometry), so the photographed
// bark and plate lie at their real size here as on the rooms. Wood that stands as a tree is `trunkGeometry`: furrowed, flared, broken.
const UP = new THREE.Vector3(0, 1, 0);
const seedOf = (x, y, z) => { const v = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return v - Math.floor(v); };
const cyl = (ctx, g, rt, rb, h, mat, x, y, z, seg = 12, cast = true) => {
  const s = seedOf(x, y, z);
  const m = part(ctx, turnedGeometry(rt, rb, h, Math.max(seg, 12), { bevel: Math.min(0.04, Math.max(rt, rb) * 0.08, h * 0.2), off: [s * 5.7, s * 2.3] }), mat, x, y, z, { cast });
  g.add(m); return m;
};
const box = (ctx, g, w, h, d, mat, x, y, z, cast = true) => {
  const s = seedOf(x, y, z);
  const geo = chamferBoxGeometry(w, h, d, Math.min(0.04, Math.min(w, h, d) * 0.16), [s * 7.3, s * 3.1]);
  if (mat === ctx.M.timber || mat === ctx.M.timberDark) alongGrain(geo, [w, h, d], { seed: Math.floor(s * 9973) });
  const m = part(ctx, geo, mat, x, y, z, { cast });
  g.add(m); return m;
};
/** A standing trunk (furrowed, flared, broken or sawn), its origin at the middle of its height as a stock cylinder's. */
const tree = (ctx, g, rt, rb, h, mat, x, y, z, opts = {}, cast = true) => { const m = part(ctx, trunkGeometry(rt, rb, h, opts), mat, x, y, z, { cast }); g.add(m); return m; };
/** A round bar from `a` to `b`, uvs in metres. */
function between(ctx, a, b, radius, mat, seg = 8) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const m = new THREE.Mesh(ctx.own(turnedGeometry(radius, radius, va.distanceTo(vb), Math.max(seg, 8), { open: true, off: [a[0] * 0.13, a[2] * 0.11] })), mat);
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, vb.clone().sub(va).normalize());
  return m;
}
/** A limb or a fallen stem from `a` to `b`: a trunk laid along the line, `r0` at `a` to `r1` at `b`. */
function limb(ctx, a, b, r0, r1, mat, opts = {}) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const m = new THREE.Mesh(ctx.own(trunkGeometry(r1, r0, va.distanceTo(vb), { flare: 0, ...opts })), mat);
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, vb.clone().sub(va).normalize());
  return m;
}

/**
 * The gate of the Fifth's fortress, standing across the back of the last mound: two towers of stump, and between them a wall hung with
 * overlapping plates of armour, the Carapace. Its origin is the middle of the wall's foot; it faces +z.
 */
export function buildCarapaceGate(ctx) {
  const { M } = ctx;
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    tree(ctx, g, 2.6, 3.4, 13, M.barkV, s * 11.5, 6.5, 0, { seed: s > 0 ? 0x71 : 0x72, flare: 0.22 });
    cyl(ctx, g, 3.0, 2.6, 1.2, M.darkSteel, s * 11.5, 13.4, 0, 12);
  }
  box(ctx, g, 20, 10.5, 1.6, M.barkDark, 0, 5.25, -0.6);
  // The plates: four courses, each overlapping the one below like scales.
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 6; i++) {
      const x = -8.3 + i * 3.32 + (row % 2 ? 1.2 : 0);
      if (Math.abs(x) > 9.4) continue;
      // Each plate hung a little out of true, as cast plates are.
      const j = Math.sin((row * 7 + i) * 12.9898) * 43758.5453 % 1;
      const p = box(ctx, g, 3.1 - Math.abs(j) * 0.12, 3.0, 0.32, (i + row) % 3 ? M.armour : M.armourDark, x, 1.6 + row * 2.45, 0.42 + row * 0.02);
      p.rotation.set(-0.09 + j * 0.02, 0, j * 0.025);
    }
  }
  box(ctx, g, 21, 0.7, 2.2, M.darkSteel, 0, 10.8, -0.5);
  g.userData.colliders = [];
  for (let x = -13; x <= 13; x += 1.6) g.userData.colliders.push({ x, z: -0.2, r: 1.3 });
  for (const s of [-1, 1]) g.userData.colliders.push({ x: s * 11.5, z: 0, r: 3.5 });
  return g;
}

/** The tar: one level sheet out to the horizon. */
export function buildTar(ctx) {
  const m = new THREE.Mesh(ctx.own(new THREE.CircleGeometry(900, 48)), ctx.M.tar);
  m.rotation.x = -Math.PI / 2;
  m.position.y = TAR_LEVEL;
  m.name = 'tar';
  m.receiveShadow = ctx.t4;
  m.userData.phys = 'ambient';
  m.userData.noWeather = true;
  return m;
}

/**
 * Rainwater lying in the hollows of the crust (the realism pass), as on a real pitch lake after rain: a few dark, still pools on each
 * mound top, ragged at the edge, never in a room, on the pad or near a shore. Flat marks on the ground (`phys: 'ground'`), one mesh.
 */
export function buildPools(ctx) {
  const r = rng(0x9001);
  const geos = [];
  const rooms = Object.values(HOST_PLAN).map(p => p.centre);
  for (const m of Object.values(MOUNDS)) {
    const reach = m.r - EDGE_IN - 2.5;
    let placed = 0;
    for (let tries = 0; tries < 40 && placed < 4; tries++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * reach;
      const x = m.x + Math.sin(a) * d, z = m.z + Math.cos(a) * d;
      const size = 0.6 + r() * 1.6;
      if (rooms.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < ROOM.r + 3 + size)) continue;
      if (Math.hypot(x - PAD[0], z - PAD[1]) < PAD_R + 1.5 + size) continue;
      if (d + size > reach) continue;
      // A fan: the middle, a ring at three quarters of the edge (full depth) and the edge (no depth), alpha in the vertex colour.
      const n = 26, ph = r() * 9, stretch = 0.6 + r() * 0.6, turn = r() * Math.PI;
      const ct = Math.cos(turn), st = Math.sin(turn);
      const pos = [x, m.top + 0.012, z], col = [1, 1, 1, 1], idx = [];
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        const k = size * (1 + 0.22 * Math.sin(t * 3 + ph) + 0.12 * Math.sin(t * 7 + ph * 2) + (r() - 0.5) * 0.08);
        for (const [f, a] of [[0.72, 1], [1, 0]]) {
          const px = Math.cos(t) * k * f, pz = Math.sin(t) * k * f * stretch;
          pos.push(x + px * ct - pz * st, m.top + 0.012, z + px * st + pz * ct);
          col.push(1, 1, 1, a);
        }
      }
      for (let i = 0; i < n; i++) {
        const a = 1 + i * 2, b = 1 + ((i + 1) % n) * 2;
        // Faces up (+y): counter-clockwise seen from above.
        idx.push(0, b, a, a, b, b + 1, a, b + 1, a + 1);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
      g.setIndex(idx);
      g.computeVertexNormals();
      geos.push(g);
      placed++;
    }
  }
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  const mesh = new THREE.Mesh(ctx.own(merged), ctx.M.pool);
  mesh.name = 'pools';
  mesh.userData.phys = 'ground';
  mesh.userData.noWeather = true;
  mesh.receiveShadow = ctx.t4;
  return mesh;
}

/**
 * The far country, one landmark to each quarter, all beyond the walk and none of it solid (`phys: 'ambient'`):
 *   south  the drowned forest: bare snags standing in the tar to the horizon
 *   east   a line of pump towers on stilts, their beams nodding
 *   north  the fortress behind the gate, plated, and one living giant over it
 *   west   a trunk fallen across two far mounds, and a cone of pitch with a seep down its side
 * All of it stands clear of the regions and their tracks (`map-plan.js`): the nearest is beyond the ring, or between two tracks.
 * Returns the group and the beams that move.
 */
export function buildVista(ctx) {
  const { M } = ctx;
  const g = new THREE.Group();
  g.name = 'thornmere-vista';
  g.userData.phys = 'ambient';
  const r = rng(0x7402);
  const movers = [];

  // Is there open tar for `pad` metres round here: no region, no track?
  const open = (x, z, pad) => REGIONS.every(q => Math.hypot(x - q.x, z - q.z) > q.r + 12 + pad) && !trackAt(x, z);
  // Snags. Tapered, leaning a little, a few with a broken limb: thick to the south, and a scatter beyond the ring all the way round.
  for (let i = 0; i < 46; i++) {
    let x = -260 + r() * 520, z = 130 + r() * 330;
    if (i >= 30) { const a = r() * Math.PI * 2, d = 285 + r() * 90; x = Math.sin(a) * d; z = Math.cos(a) * d; }
    if (!open(x, z, 8)) { r(); r(); continue; }
    const h = 38 + r() * 34; const rb = 2.2 + r() * 2.4;
    const t = tree(ctx, g, rb * 0.25, rb, h, r() < 0.5 ? M.barkV : M.barkDarkV, x, TAR_LEVEL + h / 2 - 1, z, { seed: 0x700 + i, broken: 2 + rb, flare: 0.5, cols: 12, rows: 8, depth: 0.3 }, false);
    t.rotation.set((r() - 0.5) * 0.12, r() * 6, (r() - 0.5) * 0.12);
    if (r() < 0.45) g.add(limb(ctx, [x, TAR_LEVEL + h * 0.55, z], [x + (r() - 0.5) * 16, TAR_LEVEL + h * 0.55 + 7 + r() * 5, z + (r() - 0.5) * 16], rb * 0.3, rb * 0.12, M.barkDarkV, { seed: 0x780 + i, broken: 0.8, cols: 8, rows: 4 }));
  }
  // A few nearer snags either side of the walk, still out of reach.
  for (const [x, z, h] of [[-34, 128, 30], [78, 104, 36], [-118, 44, 28], [118, 46, 33], [-100, -40, 31], [86, 78, 27], [126, -48, 30], [34, -146, 32], [-30, -156, 27]]) {
    if (!open(x, z, 0)) continue;
    const t = tree(ctx, g, 0.7, 2.6, h, M.barkV, x, TAR_LEVEL + h / 2 - 1, z, { seed: Math.round(x * 7 + z), broken: 3.5, flare: 0.55, cols: 18, rows: 12, depth: 0.25 }, false);
    t.rotation.z = (r() - 0.5) * 0.1;
  }

  // East: pump towers on stilts in a line, each with a walking beam.
  for (let i = 0; i < 6; i++) {
    const x = 292 + (i % 2) * 16; const z = -150 + i * 52;
    for (const [sx, sz] of [[-3, -3], [3, -3], [3, 3], [-3, 3]]) g.add(between(ctx, [x + sx, TAR_LEVEL - 1, z + sz], [x + sx * 0.5, 9, z + sz * 0.5], 0.3, M.darkSteel, 5));
    box(ctx, g, 7, 0.5, 7, M.rusted, x, 9.2, z, false);
    g.add(between(ctx, [x, 9.4, z], [x, 15, z], 0.35, M.darkSteel, 6));
    const beam = new THREE.Group();
    beam.position.set(x, 15, z);
    beam.add(part(ctx, chamferBoxGeometry(0.7, 0.9, 13, 0.04, [i * 1.7, i * 0.9]), M.rusted, 0, 0, 0));
    beam.add(part(ctx, chamferBoxGeometry(1.1, 2.6, 1.4, 0.04, [i * 2.3, i * 1.1]), M.rusted, 0, -0.9, 6));
    mergeStatic(beam);
    beam.userData.noMerge = true;
    beam.userData.phase = i * 1.3;
    g.add(beam);
    movers.push(beam);
  }

  // North: the fortress beyond the gate, in the pocket of open tar inside the ring, and the living giant over it.
  const G = MOUNDS.M7;
  box(ctx, g, 58, 24, 26, M.barkDark, G.x, 11, -110, false);
  for (let i = 0; i < 4; i++) box(ctx, g, 13.4, 19, 1.2, i % 2 ? M.armour : M.armourDark, G.x - 21 + i * 14, 12.5, -96.2, false);
  for (const sx of [-31, 31]) tree(ctx, g, 6, 7.5, 34, M.barkV, G.x + sx, 16, -109, { seed: 0x7a0 + sx, broken: 4, flare: 0.25, cols: 32, rows: 10, depth: 0.4 }, false);
  tree(ctx, g, 9, 16, 150, M.barkV, G.x + 30, 72, -232, { seed: 0x7b0, flare: 0.6, cols: 40, rows: 24, depth: 0.6 }, false);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    g.add(limb(ctx, [G.x + 30, 120, -232], [G.x + 30 + Math.cos(a) * 70, 150 + (i % 3) * 12, -232 + Math.sin(a) * 70], 5, 2, M.barkDarkV, { seed: 0x7c0 + i, cols: 12, rows: 8, depth: 0.3 }));
  }

  // West: a trunk fallen across two far mounds, and a cone of pitch with a seep.
  for (const z of [-30, 60]) { const m = part(ctx, new THREE.SphereGeometry(26, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.pitch, -318, TAR_LEVEL - 4, z); m.scale.y = 0.42; g.add(m); }
  g.add(limb(ctx, [-320, 9.5, -44], [-314, 11.5, 74], 7, 5.8, M.barkV, { seed: 0x7d0, broken: 3, cols: 28, rows: 20, depth: 0.4 }));
  // The cone eroded: its flanks slump and gully (ember/kit `roughLathe`).
  const cone = part(ctx, roughLathe([[46, -17], [36, -13.5], [27, -9], [19, -3], [13, 3], [8.5, 9], [5.5, 13.5], [3.5, 16.2], [0, 17]], 40, 0x7e1, 0.26), M.pitch, -296, TAR_LEVEL + 16, -196);
  g.add(cone);
  cone.rotation.y = 0.4;
  g.add(between(ctx, [-294, TAR_LEVEL + 33, -194], [-270, TAR_LEVEL + 1, -174], 1.6, M.tar, 6));
  return { group: g, movers };
}
