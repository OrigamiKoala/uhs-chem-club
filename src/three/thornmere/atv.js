/**
 * thornmere/atv.js — The swamp's one vehicle: a four-wheeled hauler with fat ribbed tyres, a tube frame, a rack at each end and a seat.
 *
 * WHO STEERS IT. While someone is on it, `FpsControls` hands its frame to `drive()` (`fps-controls.js`, "a vehicle"): the walk keys and
 * the walking stick are throttle and wheel, the look is the camera's swing. The pointer is never taken.
 *
 * WHAT IT DOES. The bars set how fast it TURNS, not an angle that means less and less as it speeds up: a held key swings the nose round at
 * about the same rate at any speed (`turnRate`), within a tenth of a second. Holding a turn also eases the speed, so a held turn tightens.
 * With the bars let go on a track, it settles along the track. Speeds are `RIDE`'s (`map-plan.js`). It stands on the ground under its four
 * wheels, so it pitches and rolls with it and cannot turn over. Its outline is tested against the same solids the walk is, in short
 * steps: at a slant it slides along a wall, head on it stops, and it can always back out.
 *
 * IT CANNOT BE LOST. It waits in front of the Avalon's ramp each time the player walks down it (`goHome`). Left far away and out of sight,
 * it is brought to the nearest open track.
 */

import * as THREE from 'three';
import { mergeStatic } from '../materials/pbr-kit.js';
import { shapes } from './plant.js';
import { trackAt, onTrack, ATV_PARK, RIDE, parkNear } from './map-plan.js';
import { TAR_LEVEL } from './site-plan.js';

const { cyl, box, between } = shapes;

const BASE = 1.36, GAUGE = 0.98, WHEEL_R = 0.36, WHEEL_W = 0.3;
/** The front wheels' drawn angle at a standstill and at top speed; the tightest circle it turns in, m; the fastest it turns, rad/s, slow and flat out. */
const STEER = 0.62, STEER_FAST = 0.24, TIGHT = 1.7, TURN_SLOW = 2.5, TURN_FAST = 1.55;
/** Bars over and back, a second each; brake, roll to a stop, and slowing where the ground or a turn allows less, m/s². */
const BARS = 8, BARS_BACK = 12, BRAKE = 30, COAST = 7, EASE = 13;
/** The most of its speed a full turn takes off, and how the nose settles along a track with the bars let go: rate, most rad/s, within rad. */
const TURN_EASE = 0.36, SETTLE = 2.2, SETTLE_MOST = 0.7, SETTLE_IN = 0.5;
/** The outline tested against solids: half length and half width, less the walker's own radius that each test already adds. */
const HL = 0.86, HW = 0.4;
const RIM = [[-HW, -HL], [0, -HL], [HW, -HL], [-HW, 0], [HW, 0], [-HW, HL], [0, HL], [HW, HL]];
/** The camera behind it, and the driver's eye when they step off. */
const BACK = 6.2, UP = 2.7;
const CHIPS = 54;
const MOVE_TIME = 0.35;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => t * t * (3 - 2 * t);
const turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** How fast full bars turn it at `v` m/s, rad/s: its tightest circle when it crawls, then a rate that falls only a little with speed. */
export const turnRate = v => Math.min(v / TIGHT, TURN_SLOW + (TURN_FAST - TURN_SLOW) * Math.min(1, v / RIDE.track));

/* ------------------------------------------------------------------ the body */

function tyre(ctx) {
  const { M } = ctx, g = new THREE.Group();
  // A tyre's section is a rounded slab, not a ring: turned from its profile, with ribs standing off the tread.
  const w = WHEEL_W / 2, R = WHEEL_R - 0.03;
  const pts = [[0.17, -w * 0.8], [0.25, -w], [R - 0.05, -w], [R, -w * 0.62], [R + 0.004, 0], [R, w * 0.62], [R - 0.05, w], [0.25, w], [0.17, w * 0.8]].map(p => new THREE.Vector2(...p));
  const t = new THREE.Mesh(ctx.own(new THREE.LatheGeometry(pts, 24)), M.tyre); t.rotation.z = Math.PI / 2; t.castShadow = ctx.t4; g.add(t);
  for (let i = 0; i < 14; i++) for (const s of [-1, 1]) {
    const a = (i + (s > 0 ? 0.5 : 0)) / 14 * Math.PI * 2;
    const b = new THREE.Mesh(ctx.own(new THREE.BoxGeometry(w * 0.95, 0.035, 0.05)), M.tyre); b.position.set(s * w * 0.48, Math.cos(a) * (R + 0.012), Math.sin(a) * (R + 0.012)); g.add(b);
    b.rotation.set(a, 0, 0); b.rotateY(s * 0.45);
  }
  const hub = new THREE.Mesh(ctx.own(new THREE.LatheGeometry([[0, 0.05], [0.07, 0.06], [0.09, 0.02], [0.15, 0.0], [0.17, 0.08], [0.18, 0.1]].map(p => new THREE.Vector2(...p)), 20)), M.steel);
  hub.rotation.z = -Math.PI / 2; hub.position.x = 0.03; g.add(hub);
  const back = hub.clone(); back.rotation.z = Math.PI / 2; back.position.x = -0.03; g.add(back);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const n = cyl(ctx, g, 0.012, 0.012, 0.2, M.steel, 0, Math.cos(a) * 0.11, Math.sin(a) * 0.11, 6, false); n.rotation.z = Math.PI / 2; }
  return g;
}

/** A curved mudguard over one wheel: a strip bent round the tyre, with thickness and a rolled lip. */
function guard(ctx, mat) {
  const pos = [], uv = [], idx = [], n = 12, w = 0.21, R = WHEEL_R + 0.1;
  const prof = [[-w, 0], [-w, 0.02], [-w * 0.7, 0.035], [w * 0.7, 0.035], [w, 0.02], [w, -0.03], [w * 0.92, -0.01], [-w * 0.92, -0.01]];
  for (let i = 0; i <= n; i++) { const a = -1.15 + 2.2 * i / n, r = R + 0.05 * Math.max(0, Math.abs(i / n - 0.5) * 2 - 0.7); prof.forEach(([x, y], j) => { pos.push(x, Math.cos(a) * (r + y), Math.sin(a) * (r + y)); uv.push(j / 7, i / n); }); }
  const m = prof.length;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; idx.push(a, a + m, b, b, a + m, b + m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const o = new THREE.Mesh(ctx.own(g), mat); o.castShadow = ctx.t4; return o;
}

/** A slab with its long edges rounded, swept along z: tank, seat, cowl. `prof` is [halfWidth, y] pairs up one side; `ends` scales it along z. */
function hull(ctx, mat, prof, stations) {
  const pos = [], uv = [], idx = [], ring = [...prof.map(([x, y]) => [x, y]), ...[...prof].reverse().map(([x, y]) => [-x, y])], m = ring.length;
  stations.forEach(([z, sx, sy, dy], i) => { ring.forEach(([x, y], j) => { pos.push(x * sx, y * sy + dy, z); uv.push(j / m, z); }); if (i) for (let j = 0; j < m; j++) { const a = (i - 1) * m + j, b = (i - 1) * m + (j + 1) % m; idx.push(a, b, a + m, b, b + m, a + m); } });
  for (const [k, flip] of [[0, 0], [stations.length - 1, 1]]) { const c = pos.length / 3, [z, , sy, dy] = stations[k]; const ys = prof.map(p => p[1]); pos.push(0, (Math.min(...ys) + Math.max(...ys)) / 2 * sy + dy, z); uv.push(0.5, z); for (let j = 0; j < m; j++) { const a = k * m + j, b = k * m + (j + 1) % m; flip ? idx.push(c, a, b) : idx.push(c, b, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const o = new THREE.Mesh(ctx.own(g), mat); o.castShadow = ctx.t4; return o;
}

function buildAtv(ctx) {
  const { M } = ctx, g = new THREE.Group(); g.name = 'atv';
  const body = new THREE.Group(); g.add(body);
  const tube = (a, b, r = 0.024, mat = M.darkSteel) => { const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), m = new THREE.Mesh(ctx.own(new THREE.CylinderGeometry(r, r, va.distanceTo(vb), 9, 1)), mat); m.position.copy(va).add(vb).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.sub(va).normalize()); m.castShadow = ctx.t4; body.add(m); };
  // +z is forward. Frame rails, belly plate, engine between them.
  for (const s of [-1, 1]) {
    tube([s * 0.2, 0.42, -0.86], [s * 0.2, 0.42, 0.84]); tube([s * 0.2, 0.42, -0.5], [s * 0.16, 0.78, -0.72]); tube([s * 0.2, 0.42, 0.6], [s * 0.1, 0.86, 0.34]); tube([s * 0.1, 0.86, 0.34], [s * 0.16, 0.78, -0.72]);
    // Wishbones and a spring for each wheel, down to the hub.
    for (const z of [-BASE / 2, BASE / 2]) { tube([s * 0.2, 0.42, z - 0.14], [s * 0.39, 0.36, z], 0.018); tube([s * 0.2, 0.42, z + 0.14], [s * 0.39, 0.36, z], 0.018); tube([s * 0.17, 0.76, z * 0.86], [s * 0.36, 0.4, z], 0.02, M.steel); for (let i = 0; i < 6; i++) { const f = 0.25 + i * 0.1, c = new THREE.Mesh(ctx.own(new THREE.TorusGeometry(0.036, 0.008, 4, 9)), M.rusted); c.position.set(s * (0.17 + 0.19 * f), 0.76 - 0.36 * f, z * (0.86 + 0.14 * f)); c.rotation.set(Math.PI / 2, s * 0.48, 0); body.add(c); } }
    box(ctx, body, 0.16, 0.025, 0.62, M.steel, s * 0.33, 0.37, 0.02); tube([s * 0.41, 0.38, -0.3], [s * 0.41, 0.38, 0.34], 0.018);
  }
  box(ctx, body, 0.42, 0.02, 1.2, M.steel, 0, 0.36, 0);
  box(ctx, body, 0.3, 0.26, 0.36, M.darkSteel, 0, 0.52, 0.02); for (let i = 0; i < 5; i++) box(ctx, body, 0.36, 0.016, 0.3, M.steel, 0, 0.44 + i * 0.045, 0.02, false);
  const pipe = new THREE.Mesh(ctx.own(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.12, 0.55, 0.2], [0.24, 0.5, 0.26], [0.27, 0.47, 0], [0.26, 0.56, -0.5]].map(p => new THREE.Vector3(...p))), 18, 0.024, 8)), M.rusted); body.add(pipe);
  const can = cyl(ctx, body, 0.06, 0.06, 0.4, M.rusted, 0.26, 0.6, -0.72, 14); can.rotation.x = Math.PI / 2 - 0.15;
  // Tank and cowl, seat, guards.
  body.add(hull(ctx, M.atvPaint, [[0.02, 0], [0.15, 0.02], [0.17, 0.1], [0.12, 0.19], [0.03, 0.21]], [[0.0, 0.8, 0.8, 0.68], [0.14, 1, 1, 0.7], [0.34, 1.05, 1, 0.72], [0.5, 0.9, 0.8, 0.74], [0.6, 0.6, 0.45, 0.78]]));
  body.add(hull(ctx, M.atvPaint, [[0.02, 0], [0.24, 0.0], [0.26, 0.08], [0.18, 0.17], [0.03, 0.19]], [[0.56, 0.7, 0.8, 0.66], [0.72, 1, 1, 0.62], [0.9, 0.95, 0.85, 0.6], [0.99, 0.6, 0.5, 0.6]]));
  body.add(hull(ctx, M.seat, [[0.02, 0], [0.13, 0.0], [0.15, 0.05], [0.12, 0.1], [0.03, 0.11]], [[-0.66, 0.8, 0.9, 0.82], [-0.55, 1.1, 1.05, 0.79], [-0.3, 1, 1, 0.765], [-0.08, 0.85, 1, 0.77], [0.04, 0.6, 0.8, 0.8]]));
  for (const s of [-1, 1]) for (const z of [-BASE / 2, BASE / 2]) { const f = guard(ctx, M.atvPaint); f.position.set(s * GAUGE / 2, WHEEL_R + 0.05, z); body.add(f); box(ctx, body, 0.2, 0.018, 0.3, M.atvPaint, s * 0.3, WHEEL_R + 0.42, z * 0.97, false); }
  // Racks: tube, slats, and what is lashed on them.
  for (const [z0, z1, y] of [[-1.05, -0.62, 0.95], [0.66, 1.06, 0.88]]) {
    for (const s of [-1, 1]) { tube([s * 0.36, y, z0], [s * 0.36, y, z1], 0.016); tube([s * 0.3, y, (z0 + z1) / 2], [s * 0.18, y - 0.2, (z0 + z1) / 2], 0.014); }
    for (let i = 0; i < 5; i++) { const z = z0 + (z1 - z0) * i / 4; tube([-0.36, y, z], [0.36, y, z], 0.013); }
  }
  const roll = cyl(ctx, body, 0.1, 0.1, 0.6, M.canvas, 0, 1.065, -0.74, 16); roll.rotation.z = Math.PI / 2; for (const x of [-0.18, 0.18]) { const r = new THREE.Mesh(ctx.own(new THREE.TorusGeometry(0.103, 0.01, 6, 18)), M.seat); r.position.set(x, 1.065, -0.74); r.rotation.y = Math.PI / 2; body.add(r); }
  const jug = box(ctx, body, 0.3, 0.2, 0.17, M.rusted, 0.12, 1.065, -0.95); jug.name = 'can'; cyl(ctx, body, 0.022, 0.022, 0.05, M.darkSteel, 0.2, 1.185, -0.95, 10, false);
  // Bumper, winch, headlamps.
  tube([-0.26, 0.5, 1.1], [0.26, 0.5, 1.1], 0.024); tube([-0.22, 0.72, 1.08], [0.22, 0.72, 1.08], 0.02); for (const s of [-1, 1]) { tube([s * 0.24, 0.5, 1.1], [s * 0.2, 0.42, 0.84]); tube([s * 0.2, 0.5, 1.1], [s * 0.2, 0.72, 1.08], 0.02); }
  const drum = cyl(ctx, body, 0.055, 0.055, 0.22, M.steel, 0, 0.5, 1.0, 14); drum.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) { const h = cyl(ctx, body, 0.075, 0.06, 0.08, M.darkSteel, s * 0.17, 0.72, 1.0, 16); h.rotation.x = Math.PI / 2; const l = cyl(ctx, body, 0.062, 0.062, 0.012, M.lantern, s * 0.17, 0.72, 1.045, 16, false); l.rotation.x = Math.PI / 2; }
  mergeStatic(body);
  // Handlebars turn with the front wheels.
  const bars = new THREE.Group(); bars.position.set(0, 0.9, 0.42); bars.rotation.x = -0.42; body.add(bars);
  const bar = (a, b, r, mat = M.darkSteel) => bars.add(between(ctx, a, b, r, mat, 8));
  bar([0, -0.2, 0], [0, 0.1, 0], 0.022); for (const s of [-1, 1]) { bar([0, 0.1, 0], [s * 0.16, 0.2, 0], 0.014); bar([s * 0.16, 0.2, 0], [s * 0.38, 0.19, -0.06], 0.014); bar([s * 0.27, 0.196, -0.03], [s * 0.4, 0.189, -0.065], 0.021, M.seat); bar([s * 0.25, 0.2, 0.0], [s * 0.38, 0.2, 0.03], 0.006, M.steel); }
  box(ctx, bars, 0.14, 0.06, 0.06, M.darkSteel, 0, 0.15, 0, false);
  mergeStatic(bars);
  const wheels = [];
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const knuckle = new THREE.Group(); knuckle.position.set(x * GAUGE / 2, WHEEL_R, z * BASE / 2);
    const w = tyre(ctx); mergeStatic(w); if (x < 0) w.rotation.y = Math.PI; knuckle.add(w); body.parent.add(knuckle);
    wheels.push({ knuckle, spin: w, x: x * GAUGE / 2, z: z * BASE / 2, front: z > 0, flip: x < 0 ? -1 : 1 });
  }
  return { group: g, body, bars, wheels };
}

/* ------------------------------------------------------------------ the driver */

/** The player as seen from behind: a work suit, boots, gloves and helmet, sitting. Built as limbs with joints, so the arms follow the bars. */
function buildRider(ctx) {
  const { M } = ctx, g = new THREE.Group(); g.name = 'rider';
  const limb = (pts, radii, mat) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n = 16, s = 12, geo = new THREE.TubeGeometry(curve, n, 1, s), p = geo.attributes.position, c = new THREE.Vector3();
    for (let i = 0; i <= n; i++) { curve.getPointAt(i / n, c); const f = i / n * (radii.length - 1), k = Math.min(radii.length - 2, Math.floor(f)), r = radii[k] + (radii[k + 1] - radii[k]) * (f - k); for (let j = 0; j <= s; j++) { const q = i * (s + 1) + j, fold = 1 + 0.045 * Math.sin(i * 2.3 + j * 0.9); p.setXYZ(q, c.x + (p.getX(q) - c.x) * r * fold, c.y + (p.getY(q) - c.y) * r * fold, c.z + (p.getZ(q) - c.z) * r * fold); } }
    geo.computeVertexNormals(); const m = new THREE.Mesh(ctx.own(geo), mat); m.castShadow = ctx.t4; g.add(m); return m;
  };
  const ball = (x, y, z, r, mat, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(ctx.own(new THREE.SphereGeometry(r, 14, 10)), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = ctx.t4; g.add(m); return m; };
  limb([[0, 0.9, -0.36], [0, 1.08, -0.35], [0, 1.28, -0.24], [0, 1.42, -0.16]], [0.17, 0.165, 0.19, 0.1], M.suit);
  ball(0, 0.92, -0.34, 0.185, M.suit, 1.05, 0.72, 1);
  for (const s of [-1, 1]) {
    limb([[s * 0.09, 0.92, -0.3], [s * 0.21, 0.94, -0.08], [s * 0.27, 0.9, 0.12], [s * 0.29, 0.68, 0.1], [s * 0.31, 0.46, 0.0]], [0.1, 0.092, 0.078, 0.066, 0.052], M.suit);
    limb([[s * 0.31, 0.56, 0.05], [s * 0.315, 0.43, 0.0], [s * 0.32, 0.41, 0.06], [s * 0.32, 0.405, 0.19]], [0.07, 0.066, 0.062, 0.04], M.seat);
    limb([[s * 0.15, 1.36, -0.2], [s * 0.24, 1.33, -0.14], [s * 0.33, 1.17, 0.02], [s * 0.35, 1.09, 0.2], [s * 0.34, 1.07, 0.3]], [0.075, 0.07, 0.055, 0.045, 0.038], M.suit);
    ball(s * 0.34, 1.065, 0.325, 0.046, M.seat, 1.15, 0.85, 1.1);
  }
  // Helmet with a rim, a visor and the seam between; the pack on the back with its straps.
  ball(0, 1.6, -0.09, 0.148, M.atvPaint, 0.96, 1.04, 1.1); ball(0, 1.59, -0.035, 0.128, M.visor, 0.92, 0.72, 1);
  const rim = new THREE.Mesh(ctx.own(new THREE.TorusGeometry(0.112, 0.016, 8, 24)), M.seat); rim.position.set(0, 1.475, -0.1); rim.rotation.x = Math.PI / 2 - 0.12; g.add(rim);
  g.add(hull(ctx, M.canvas, [[0.03, 0], [0.13, 0.01], [0.15, 0.06], [0.15, 0.3], [0.11, 0.36], [0.03, 0.37]], [[-0.58, 0.85, 0.9, 1.06], [-0.54, 1, 1, 1.04], [-0.42, 1, 1, 1.04], [-0.37, 0.92, 0.95, 1.05]]));
  for (const s of [-1, 1]) g.add(between(ctx, [s * 0.1, 1.39, -0.4], [s * 0.1, 1.42, -0.12], 0.014, M.seat, 6));
  mergeStatic(g);
  return g;
}

/* ------------------------------------------------------------------ driving it */

export class Atv {
  constructor(world) {
    this.world = world;
    const std = (color, roughness, metalness = 0) => world.own(new THREE.MeshStandardMaterial({ color, roughness, metalness }));
    const M = { ...world.M, steel: world.M.steelStock || world.M.steel, darkSteel: world.M.darkSteelStock || world.M.darkSteel, rusted: world.M.rustedStock || world.M.rusted,
      tyre: std(0x141310, 0.94), atvPaint: std(0x7a4a1e, 0.52, 0.12), seat: std(0x1d1a17, 0.78), canvas: std(0x5b5239, 0.95), suit: std(0x6a624f, 0.92), visor: std(0x0d0f12, 0.12, 0.4) };
    const ctx = { ...world.ctx, M };
    const made = buildAtv(ctx);
    Object.assign(this, { group: made.group, body: made.body, bars: made.bars, wheels: made.wheels });
    this.rider = buildRider(ctx); this.rider.visible = false; made.body.add(this.rider);
    // It moves, so the walk map, the merge and the light bake all leave it be; a disc stands in for it while it is parked.
    Object.assign(this.group.userData, { mover: true, noMerge: true, walkThrough: true, keepNear: true });
    this.group.traverse(o => { if (o.isMesh) { o.receiveShadow = world.t4; o.userData.walkThrough = true; } });
    world.scene.add(this.group);
    // Discs of its own among the world's, so that walking and the crew go round it.
    this.discs = [-0.55, 0, 0.55].map(o => ({ x: 0, z: 0, radius: 0.55, o }));
    world.colliders.push(...this.discs);

    this.x = ATV_PARK.x; this.z = ATV_PARK.z; this.yaw = ATV_PARK.yaw;
    this.speed = 0; this.bar = 0; this.steer = 0; this.roll = 0; this.pitch = 0; this.y = 0; this.spin = 0;
    this.riding = false; this.shift = null;
    this.swing = { yaw: 0, pitch: 0, idle: 9 };
    this.eye = new THREE.Vector3(); this.want = new THREE.Vector3(); this.look = new THREE.Vector3();
    this.chips = this.makeChips(world);
    this.stand(1);
    this.placeDiscs();
    this.unused = 0;
  }

  makeChips(world) {
    const geo = world.own(new THREE.TetrahedronGeometry(0.045, 0));
    const mats = [world.M.pitchRock, world.M.moss];
    const sets = mats.map((m, i) => { const im = new THREE.InstancedMesh(geo, m, CHIPS / 2); im.name = `atv-spray-${i}`; Object.assign(im.userData, { phys: 'ambient', mover: true, walkThrough: true, keepNear: true, noMerge: true }); im.frustumCulled = false; im.castShadow = false; world.scene.add(im); return im; });
    const list = Array.from({ length: CHIPS }, (_, i) => ({ set: sets[i % 2], i: Math.floor(i / 2), life: 0, p: new THREE.Vector3(0, -900, 0), v: new THREE.Vector3(), r: new THREE.Euler(), s: 1 }));
    const m = new THREE.Matrix4().makeTranslation(0, -900, 0); for (const c of list) c.set.setMatrixAt(c.i, m);
    return { sets, list, next: 0, live: false, debt: 0 };
  }

  placeDiscs() {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    for (const d of this.discs) { d.x = this.riding ? 0 : this.x + s * d.o; d.z = this.riding ? -9000 : this.z + c * d.o; }
  }

  /* -------------------------------------------------------------- getting on and off */

  /** What [E] finds: only while it is parked. (Riding, the stage asks `prompt` and `act`.) */
  aimTargets() {
    if (this.riding) return [];
    const t = this.target || (this.target = { kind: 'note', reach: 3.4, prompt: '[E] RIDE', act: () => this.mount(), boxes: [{ center: [0, 0, 0], half: [0.68, 0.62, 1.2], rotY: 0 }] });
    const b = t.boxes[0]; b.center[0] = this.x; b.center[1] = this.y + 0.62; b.center[2] = this.z; b.rotY = this.yaw;
    return [t];
  }

  mount() {
    const c = this.controls; if (!c || this.riding) return;
    c.releaseKeys();
    this.riding = true; this.speed = this.bar = 0; this.free = this.was = null; this.rider.visible = true; this.unused = 0;
    this.swing.yaw = this.swing.pitch = 0; this.swing.idle = 9;
    this.placeDiscs();
    this.shift = { t: 0, pos: c.camera.position.clone(), quat: c.camera.quaternion.clone() };
  }

  /** Step off to a clear spot beside it; refused (with the reason) only if there is none, which the ground it can reach never gives. */
  dismount() {
    const c = this.controls; if (!c || !this.riding) return false;
    const s = Math.sin(this.yaw), k = Math.cos(this.yaw);
    let spot = null;
    for (const [side, along] of [[1, -0.2], [-1, -0.2], [1, 0.6], [-1, 0.6], [0, -1.8], [0, 1.9], [1.5, 0], [-1.5, 0]]) {
      const d = side * 1.15, x = this.x + k * d + s * along, z = this.z - s * d + k * along;
      if (!this.blocked(c, x, z)) { spot = { x, z }; break; }
    }
    if (!spot) spot = c.nearestFreeSpot(this.x, this.z, 6);
    if (!spot) return false;
    this.riding = false; this.speed = this.bar = this.steer = 0; this.rider.visible = false;
    this.placeDiscs();
    c.releaseKeys();
    const yaw = this.yaw + Math.PI + this.swing.yaw;
    c.basePosition.set(spot.x, c.groundAt(spot.x, spot.z) + c.eyeHeight, spot.z); c.hasBasePosition = true; c.hoverOffset = 0; c.verticalVelocity = 0; c.isGrounded = true;
    c.euler.set(-0.06, yaw, 0, 'YXZ');
    c.camera.position.copy(c.basePosition); c.camera.quaternion.setFromEuler(c.euler); c.camera.updateMatrixWorld(true);
    return true;
  }

  /** Stop, and put the player on their feet: a bench is opening, or they are being stood somewhere else. */
  halt() {
    if (this.riding) this.dismount();
    this.speed = 0;
  }

  /** Driven up to a shut gate, the prompt also says which site opens it. */
  get prompt() { const line = this.world.country.shutLine(this.x, this.z); return line ? `${line}  [E] GET OFF` : '[E] GET OFF'; }

  /** The camera's swing round the driver, from a drag or the look stick. */
  turnLook(yaw, pitch) {
    this.swing.yaw = clamp(this.swing.yaw - yaw, -2.6, 2.6);
    this.swing.pitch = clamp(this.swing.pitch + pitch, -0.32, 0.75);
    this.swing.idle = 0;
  }

  /* -------------------------------------------------------------- moving */

  blocked(c, x, z) {
    const b = c.boundaryBounds;
    if (b && (x < b.minX + 1 || x > b.maxX - 1 || z < b.minZ + 1 || z > b.maxZ - 1)) return true;
    return c.testCollision(x, z);
  }
  /** How many of the outline's points are inside something, at this place and heading. */
  hits(c, x, z, yaw) {
    const s = Math.sin(yaw), k = Math.cos(yaw); let n = 0;
    for (const [a, f] of RIM) if (this.blocked(c, x + k * a + s * f, z - s * a + k * f)) n++;
    return n;
  }

  /** One frame of driving, in place of the walk's. */
  drive(dt, c) {
    const gas = clamp((c.moveForward ? 1 : 0) - (c.moveBackward ? 1 : 0) + c.analogMove.y, -1, 1);
    const turn = clamp((c.moveLeft ? 1 : 0) - (c.moveRight ? 1 : 0) - c.analogMove.x, -1, 1);
    if (c.analogLook.x || c.analogLook.y) this.turnLook(c.analogLook.x * c.lookRate.yaw * dt, c.analogLook.y * c.lookRate.pitch * dt);
    const t = trackAt(this.x, this.z), on = onTrack(t);
    // The bars go over quickly and come back quicker, so a tap is a nudge and letting go stops the turn.
    const back = !turn || turn * this.bar < 0;
    this.bar += clamp(turn - this.bar, -(back ? BARS_BACK : BARS) * dt, (back ? BARS_BACK : BARS) * dt);
    const top = (on ? RIDE.track : RIDE.off) * (1 - TURN_EASE * Math.abs(this.bar));
    if (!this.shift) {
      // The engine pulls hard from rest and less near the top; the brake is stronger than the engine.
      const aim = top * gas;
      if (gas > 0 && this.speed < 0) this.speed = Math.min(0, this.speed + BRAKE * dt);
      else if (gas > 0 && this.speed < aim) this.speed = Math.min(aim, this.speed + (RIDE.pull * (1 - (this.speed / aim) ** 2) + 1) * dt);
      else if (gas < 0) this.speed = this.speed > 0 ? Math.max(0, this.speed - BRAKE * -gas * dt) : Math.max(-RIDE.back * -gas, this.speed - RIDE.pull * 0.6 * dt);
      else if (this.speed < 0) this.speed = Math.min(0, this.speed + COAST * dt);
      else if (this.speed <= top) this.speed = Math.max(Math.min(this.speed, aim), this.speed - COAST * dt);
      if (this.speed > top) this.speed = Math.max(top, this.speed - EASE * dt);
    }
    const v = Math.abs(this.speed);
    let rate = this.bar * turnRate(v) * Math.sign(this.speed);
    // Bars let go on a track, and pointing nearly along it: the nose settles the rest of the way.
    if (on && !turn && this.speed > 4) {
      const along = Math.atan2(t.tx, t.tz), one = turnTo(this.yaw, along), other = turnTo(this.yaw, along + Math.PI), off = Math.abs(one) < Math.abs(other) ? one : other;
      if (Math.abs(off) < SETTLE_IN) rate += clamp(off * SETTLE, -SETTLE_MOST, SETTLE_MOST);
    }
    this.steer = this.bar * (STEER + (STEER_FAST - STEER) * Math.min(1, v / RIDE.track));

    const dist = this.speed * dt, n = Math.max(1, Math.ceil(Math.abs(dist) / 0.12)), step = dist / n;
    for (let i = 0; i < n && step; i++) {
      const yaw = this.yaw + rate * dt / n;
      const now = this.hits(c, this.x, this.z, this.yaw);
      const go = (h, dir, f = 1) => { const x = this.x + Math.sin(dir) * step * f, z = this.z + Math.cos(dir) * step * f; if (this.hits(c, x, z, h) > now || (now && this.hits(c, x, z, h) === now && !this.leaving(c, x, z, h))) return false; this.x = x; this.z = z; this.yaw = h; return true; };
      if (go(yaw, yaw) || go(this.yaw, this.yaw)) continue;
      // At a slant the body turns along the wall and goes on; head on it stops.
      let slid = false;
      for (const a of [0.12, 0.3, 0.55, 0.9]) { for (const s of [1, -1]) if (go(this.yaw + s * a * 0.16, this.yaw + s * a, Math.cos(a)) || go(this.yaw, this.yaw + s * a, Math.cos(a))) { slid = true; this.speed *= 1 - 0.05 * a; break; } if (slid) break; }
      if (!slid) { if (v > 5) c.addTrauma?.(0.12); this.speed = 0; break; }
    }
    this.workFree(dt, c, gas);
    this.stand(dt);
    this.throwChips(dt, v, on);
    this.camera(dt, c);
  }
  /** Wedged with the throttle open for most of a second: the driver rocks it across to the nearest place it fits. */
  workFree(dt, c, gas) {
    if (this.free) {
      const f = this.free, d = Math.hypot(f.x - this.x, f.z - this.z), k = d > 0.02 ? Math.min(1, 1.6 * dt / d) : 1;
      this.x += (f.x - this.x) * k; this.z += (f.z - this.z) * k; this.yaw += turnTo(this.yaw, f.yaw) * Math.min(1, Math.max(k, dt * 4));
      if (k === 1) this.free = null;
      return;
    }
    const gone = this.was ? Math.hypot(this.x - this.was.x, this.z - this.was.z) : 1;
    if (Math.abs(gas) < 0.2 || gone > 0.35 || !this.was) { this.was = { x: this.x, z: this.z }; this.held = 0; return; }
    this.held += dt;
    if (this.held < 0.9) return;
    this.was = null;
    for (let r = 0.3; r <= 2.4; r += 0.3) for (let i = 0; i < 16; i++) {
      const a = this.yaw + i / 16 * Math.PI * 2, x = this.x + Math.sin(a) * r, z = this.z + Math.cos(a) * r;
      for (const t of [0, 0.35, -0.35, 0.8, -0.8]) {
        // It must fit there, and have somewhere to go: a length ahead or a length back.
        const yaw = this.yaw + t, s = Math.sin(yaw), k = Math.cos(yaw);
        if (this.hits(c, x, z, yaw) || (this.hits(c, x + s * 1.4, z + k * 1.4, yaw) && this.hits(c, x - s * 1.4, z - k * 1.4, yaw))) continue;
        this.free = { x, z, yaw }; this.speed = 0;
        return;
      }
    }
  }
  /** Already touching something: may it move so that the middle is no deeper in? */
  leaving(c, x, z, yaw) { return !this.blocked(c, x, z) && this.hits(c, x, z, yaw) < RIM.length / 2; }

  /** Stand on the ground under the four wheels. */
  stand(dt) {
    const h = this.world.getTerrainHeight.bind(this.world), s = Math.sin(this.yaw), k = Math.cos(this.yaw);
    const at = w => h(this.x + k * w.x + s * w.z, this.z - s * w.x + k * w.z);
    const [fl, fr, bl, br] = this.wheels.map(at);
    const y = (fl + fr + bl + br) / 4, pitch = Math.atan2((bl + br - fl - fr) / 2, BASE), roll = Math.atan2((fr + br - fl - bl) / 2, GAUGE);
    const f = Math.min(1, dt * 14), lean = clamp(this.bar * turnRate(Math.abs(this.speed)) * this.speed * 0.004, -0.09, 0.09);
    this.y += (y - this.y) * (dt >= 1 ? 1 : Math.min(1, dt * 22)); this.pitch += (pitch - this.pitch) * f; this.roll += (roll - this.roll) * f;
    const g = this.group; g.position.set(this.x, this.y, this.z); g.rotation.set(this.pitch, this.yaw, this.roll, 'YXZ');
    this.sway = (this.sway || 0) + (lean - (this.sway || 0)) * Math.min(1, dt * 7); this.body.rotation.z = this.sway;
    this.spin += this.speed * dt / WHEEL_R;
    for (const w of this.wheels) { w.knuckle.rotation.y = w.front ? this.steer : 0; w.spin.rotation.x = this.spin * w.flip; }
    this.bars.rotation.set(-0.42, this.steer * 0.8, 0, 'XYZ');
  }

  throwChips(dt, v, on) {
    const q = this.chips;
    q.debt = Math.min(4, q.debt + (v > 3 ? v * (on ? 0.9 : 1.7) * dt : 0));
    const s = Math.sin(this.yaw), k = Math.cos(this.yaw), d = Math.sign(this.speed) || 1;
    while (q.debt >= 1) {
      q.debt--; const c = q.list[q.next = (q.next + 1) % q.list.length], w = this.wheels[2 + (q.next >> 1) % 2], r = Math.random;
      c.life = 0.55 + r() * 0.4; c.s = 0.6 + r() * 1.3;
      c.p.set(this.x + k * (w.x + (r() - 0.5) * 0.2) + s * (w.z - 0.3 * d), this.y + 0.1, this.z - s * (w.x + (r() - 0.5) * 0.2) + k * (w.z - 0.3 * d));
      const back = -d * v * (0.12 + r() * 0.22), side = (r() - 0.5) * 1.6; c.v.set(s * back + k * side, 1.4 + r() * Math.min(3, v * 0.2), k * back - s * side);
    }
  }
  flyChips(dt) {
    const q = this.chips; let live = false;
    const m = this._m || (this._m = new THREE.Matrix4()), e = this._q || (this._q = new THREE.Quaternion()), sc = this._s || (this._s = new THREE.Vector3());
    for (const c of q.list) {
      if (c.life <= 0) continue;
      live = true; c.life -= dt; c.v.y -= 9.8 * dt; c.p.addScaledVector(c.v, dt); c.r.x += dt * 9; c.r.y += dt * 7;
      const f = c.life > 0 ? c.s * Math.min(1, c.life * 5) : 0; m.compose(c.p, e.setFromEuler(c.r), sc.setScalar(f)); c.set.setMatrixAt(c.i, m);
    }
    if (live || q.live) for (const s of q.sets) s.instanceMatrix.needsUpdate = true;
    q.live = live;
  }

  /** Behind and above, never under the ground or the tar, and nearer when something stands between. */
  camera(dt, c) {
    const w = this.swing; w.idle += dt;
    if (w.idle > 0.8 && Math.abs(this.speed) > 2) { const f = Math.min(1, dt * 3); w.yaw -= w.yaw * f; w.pitch -= w.pitch * f; }
    this.trail = this.trail === undefined || this.shift?.t === 0 ? this.yaw : this.trail + turnTo(this.trail, this.yaw) * Math.min(1, dt * 9);
    // It hangs back a little at speed.
    this.draw = (this.draw || 0) + (Math.abs(this.speed) / RIDE.track - (this.draw || 0)) * Math.min(1, dt * 2.5);
    const a = this.trail + w.yaw + Math.PI, up = UP + Math.sin(w.pitch) * BACK * 0.75, far = (BACK + this.draw) * Math.cos(w.pitch * 0.8);
    const look = this.look.set(this.x + Math.sin(this.trail) * 1.2, this.y + 1.35, this.z + Math.cos(this.trail) * 1.2);
    const solid = this.world.country, h = this.world.getTerrainHeight.bind(this.world), wide = 0.34;
    let reach = 1;
    for (let i = 1; i <= 16; i++) {
      const f = i / 16, x = this.x + Math.sin(a) * far * f, z = this.z + Math.cos(a) * far * f;
      if (f * far > 1.4 && (solid.solidAt(x, z, wide) || this.inWall(c, x, z, wide))) { reach = Math.max(0.24, (i - 1) / 16); break; }
    }
    this.reach = this.reach === undefined ? reach : this.reach + (reach - this.reach) * Math.min(1, dt * (reach < this.reach ? 12 : 2.2));
    const f = this.reach, want = this.want.set(this.x + Math.sin(a) * far * f, this.y + up * (0.55 + 0.45 * f) + (1 - f) * 0.9, this.z + Math.cos(a) * far * f);
    want.y = Math.max(want.y, h(want.x, want.z) + 0.7, TAR_LEVEL + 0.7);
    if (!this.shift && this.eyeY !== undefined) want.y = this.eyeY += (want.y - this.eyeY) * Math.min(1, dt * 9); else this.eyeY = want.y;
    want.y = Math.max(want.y, h(want.x, want.z) + 0.5);
    const cam = c.camera;
    cam.position.copy(want); cam.up.set(0, 1, 0); cam.lookAt(look);
    if (this.shift) {
      this.shift.t += dt / MOVE_TIME;
      if (this.shift.t >= 1) this.shift = null;
      else { const e = ease(this.shift.t); cam.position.lerpVectors(this.shift.pos, want, e); cam.quaternion.slerpQuaternions(this.shift.quat, cam.quaternion.clone(), e); }
    }
    // The walk's own idea of where the head is goes with the driver, so nothing reads this as a jump.
    c.basePosition.copy(cam.position); c.hasBasePosition = true;
    c.euler.setFromQuaternion(cam.quaternion, 'YXZ');
  }
  /** The swamp's listed discs and drawn solids, not its shore: the camera may hang over tar. */
  inWall(c, x, z, r) {
    if (c.walkGrid?.blocks(x, z, r)) return true;
    return false;
  }

  /** Each frame, driven or not. */
  update(dt, eye) {
    this.flyChips(dt);
    if (this.riding) return;
    // Left far off and out of sight: it is brought to the nearest open track to where the player is now.
    if (Math.hypot(eye.x - this.x, eye.z - this.z) < 75) { this.unused = 0; return; }
    this.unused += dt;
    if (this.unused < 6) return;
    this.unused = 0;
    const spot = parkNear(eye.x, eye.z, g => this.world.country.isOpen(g), 14);
    if (!spot || Math.hypot(spot.x - this.x, spot.z - this.z) < 20) return;
    const cam = this.controls?.camera; if (cam) { const d = this.want.set(spot.x, eye.y, spot.z).sub(cam.position).normalize(), f = cam.getWorldDirection(this.look); if (d.dot(f) > 0.35) { this.unused = 5; return; } }
    this.x = spot.x; this.z = spot.z; this.yaw = spot.yaw; this.speed = this.bar = this.steer = 0;
    this.stand(1); this.placeDiscs();
  }

  /** Back to its place in front of the ramp: the player is about to walk down it, or the ship is about to choose its ground. */
  goHome() {
    if (this.riding) return;
    this.x = ATV_PARK.x; this.z = ATV_PARK.z; this.yaw = ATV_PARK.yaw;
    this.speed = this.bar = this.steer = this.unused = 0;
    this.stand(1); this.placeDiscs();
  }

  dispose() { this.halt(); this.group.removeFromParent(); for (const s of this.chips.sets) { s.removeFromParent(); s.dispose(); } }
}
