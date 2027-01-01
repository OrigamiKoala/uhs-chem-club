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
import { LIVING, DEAD } from './trees.js';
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

/** One scale: straight across the top, round at the foot, bowed outward, its rim turned back; four bolts along the top. Hangs from its origin. */
export function scaleGeometry(w, h, r, thick = 0.045, plain = false) {
  const n = plain ? 3 : 6, m = plain ? 4 : 7, pos = [], uv = [], idx = [], u0 = r() * 3, v0 = r() * 3;
  const edge = t => (t < 0.62 ? 1 : Math.sqrt(Math.max(0, 1 - ((t - 0.62) / 0.38) ** 2)));
  for (let side = 0; side < (plain ? 1 : 2); side++) for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const t = 1 - (1 - j / m) ** 2.2, k = i / n * 2 - 1, x = k * w / 2 * Math.max(0.02, edge(t)), y = -t * h, rim = Math.max(Math.abs(k), t) ** 9;
    const z = 0.17 * (1 - k * k) + 0.05 * Math.sin(t * 3) - 0.05 * rim - side * thick;
    pos.push(x, y, z); uv.push(u0 + x, v0 + y);
  }
  const Q = (n + 1) * (m + 1);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; idx.push(a, c, b, b, c, d); if (!plain) idx.push(Q + a, Q + b, Q + c, Q + b, Q + d, Q + c); }
  const rimAt = []; for (let j = 0; j <= m; j++) rimAt.push(j * (n + 1)); for (let i = 1; i <= n; i++) rimAt.push(m * (n + 1) + i); for (let j = m - 1; j >= 0; j--) rimAt.push(j * (n + 1) + n);
  if (!plain) for (let i = 0; i < rimAt.length - 1; i++) { const a = rimAt[i], b = rimAt[i + 1]; idx.push(a, Q + a, b, b, Q + a, Q + b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/**
 * The gate of the Fifth's fortress, standing across the back of the last mound: two towers of stump, and between them a wall hung with
 * overlapping plates of armour, the Carapace. Its origin is the middle of the wall's foot; it faces +z.
 * `plain` is the same gate for when it is far off: every plate where it was, each a few faces, in fewer materials.
 */
export function buildCarapaceGate(ctx, { plain = false } = {}) {
  const { M } = ctx, dark = plain ? M.armourDark : M.darkSteel;
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    tree(ctx, g, 2.6, 3.4, 13, M.barkV, s * 11.5, 6.5, 0, { seed: s > 0 ? 0x71 : 0x72, flare: 0.22, ...(plain ? { cols: 18, rows: 5 } : {}) });
    cyl(ctx, g, 3.0, 2.6, 1.2, dark, s * 11.5, 13.4, 0, 12);
  }
  box(ctx, g, 20, 10.5, 1.6, plain ? dark : M.barkDark, 0, 5.25, -0.6);
  // The plates: scales of cast iron, each a shield as wide as a door, hung in courses from the top down so that every one laps the two below it.
  const r = rng(0x5ca1e);
  const W = 1.62, H = 1.9, rows = 8;
  for (let row = 0; row < rows; row++) for (let i = 0; i < 13; i++) {
    const x = (i - 6) * W * 0.93 + (row % 2 ? W * 0.465 : 0); if (Math.abs(x) > 9.6) continue;
    const p = part(ctx, scaleGeometry(W * (0.97 + r() * 0.06), H * (0.96 + r() * 0.08), r, 0.045, plain), r() < 0.55 ? M.rusted : r() < 0.6 ? dark : M.armourDark, x, 10.55 - (rows - 1 - row) * 1.24, 0.33 + r() * 0.03);
    p.rotation.set(-0.13 - r() * 0.05, (r() - 0.5) * 0.04, (r() - 0.5) * 0.06);
    g.add(p);
  }
  box(ctx, g, 21, 0.7, 2.2, dark, 0, 10.8, -0.5);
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
  // THE FOREST (trees.js). Clumps on the open tar between the regions; a few by the walk, out of reach; and all the way round beyond the last
  // region the forest closes in, rank behind rank, until the mist has it. A third of them are dead.
  const trees = [];
  const put = (x, z, far, k = 1) => trees.push({ kind: r() < 0.3 ? DEAD[Math.floor(r() * 2)] : LIVING[Math.floor(r() * 3)], x, y: TAR_LEVEL - 0.7, z, s: k * (0.75 + r() * 0.5), tall: 0.9 + r() * 0.3, turn: r() * 6.28, far });
  for (let i = 0; i < 34; i++) {
    const a = r() * 6.283, d = 100 + r() * 150, x = Math.sin(a) * d, z = Math.cos(a) * d;
    for (let k = 0, n = 2 + Math.floor(r() * 4); k < n; k++) { const b = r() * 6.28, e = 4 + r() * 13, X = x + Math.cos(b) * e, Z = z + Math.sin(b) * e; if (open(X, Z, -6) && Math.max(Math.abs(X) / 88, Math.abs(Z) / 112) > 1) put(X, Z, d > 170); }
  }
  for (const [x, z, k] of [[-34, 128, 0.9], [78, 104, 1.05], [-118, 44, 0.85], [118, 46, 1], [-100, -40, 0.9], [86, 78, 0.8], [126, -48, 0.95], [34, -146, 1], [-30, -156, 0.85]]) if (open(x, z, 0)) put(x, z, false, k);
  for (let i = 0; i < 520; i++) {
    const a = i * 2.39996 + r() * 0.3, d = 268 + 200 * Math.pow(r(), 0.8), x = Math.sin(a) * d, z = Math.cos(a) * d;
    // The gaps the far country is seen through: the giant to the north, the pumps to the east, the great log to the west.
    if (Math.hypot(x - MOUNDS.M7.x - 30, z + 232) < 62 || (x > 270 && z > -170 && z < 130 && d < 330) || (x < -262 && x > -345 && z > -240 && z < 90)) continue;
    if (open(x, z, -10)) put(x, z, true, 1.05);
  }
  g.add(ctx.forest.stand(trees, 'forest'));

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
  // Its walls are the stumps of trees as old as the giant, grown into one another, two deep; iron hoops hold the front ones.
  for (let i = 0; i < 17; i++) {
    const back = i % 2, x = -30 + i * 3.75 + (r() - 0.5), h = (back ? 27 : 20) + r() * 7, rb = 3.5 + r() * 1.2, z = back ? -112 - r() * 3 : -104 - r() * 2;
    tree(ctx, g, rb * 0.82, rb, h, r() < 0.5 ? M.barkV : M.barkDarkV, G.x + x, h / 2 - 1.5, z, { seed: 0x7a0 + i, broken: 3 + r() * 3, flare: 0.3, cols: 40, rows: 14, depth: 0.35 }, false);
    if (!back && i % 4 === 0) for (const y of [6, 13]) cyl(ctx, g, rb * 1.02, rb * 1.06, 0.5, M.rusted, G.x + x, y, z, 24, false);
  }
  for (const sx of [-31, 31]) tree(ctx, g, 6, 7.5, 34, M.barkV, G.x + sx, 16, -109, { seed: 0x7d0 + sx, broken: 5, flare: 0.3, cols: 54, rows: 18, depth: 0.5 }, false);
  g.add(ctx.forest.stand([{ kind: 'giant', x: G.x + 30, y: TAR_LEVEL - 2, z: -232 }], 'the-giant'));

  // West: a trunk fallen across two far mounds, and a cone of pitch with a seep.
  for (const z of [-30, 60]) { const m = part(ctx, new THREE.SphereGeometry(26, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.pitch, -318, TAR_LEVEL - 4, z); m.scale.y = 0.42; g.add(m); }
  g.add(limb(ctx, [-320, 9.5, -44], [-314, 11.5, 74], 7, 5.8, M.barkV, { seed: 0x7d0, broken: 3, cols: 28, rows: 20, depth: 0.4 }));
  // Its boughs, snapped short, and the plate of roots it was torn up with.
  for (let i = 0; i < 9; i++) { const f = 0.1 + i * 0.095, x = -320 + 6 * f, z = -44 + 118 * f, a = i * 2.4, L = 5 + r() * 7; g.add(limb(ctx, [x + Math.cos(a) * 4, 10 + Math.abs(Math.sin(a)) * 5, z], [x + Math.cos(a) * (6 + L * 0.7), 14 + Math.abs(Math.sin(a)) * (4 + L), z + L * 0.8], 1.3, 0.35, M.barkDarkV, { seed: 0x7e5 + i, cols: 9, rows: 4, broken: 1 })); }
  for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283 + r() * 0.3, L = 7 + r() * 6; g.add(limb(ctx, [-320, 9.5, -42], [-320 + Math.cos(a) * L, 9.5 + Math.sin(a) * L, -47 - r() * 5], 1.9, 0.3, M.barkDarkV, { seed: 0x7f5 + i, cols: 9, rows: 4 })); }
  // The cone eroded: its flanks slump and gully (ember/kit `roughLathe`).
  const cone = part(ctx, roughLathe([[46, -17], [36, -13.5], [27, -9], [19, -3], [13, 3], [8.5, 9], [5.5, 13.5], [3.5, 16.2], [0, 17]], 40, 0x7e1, 0.26), M.pitch, -296, TAR_LEVEL + 16, -196);
  g.add(cone);
  cone.rotation.y = 0.4;
  g.add(between(ctx, [-294, TAR_LEVEL + 33, -194], [-270, TAR_LEVEL + 1, -174], 1.6, M.tar, 6));
  return { group: g, movers };
}
