/**
 * lanternfall/stations.js — The twelve hosts: the rooms round the lake and in the glacier where Lanternfall's benches are.
 *
 * A host is the room AND the working machinery of that place AND the bench, built as ONE object, so the overlap rule
 * (which exempts a body's own parts) lets the bench stand inside its room and against its machinery. The room's walls,
 * floor and roof are the SHELL (`phys: 'ground'`, merged per material): ice, moraine, rock, slabs, timber and steel as
 * the place is made of. The machinery and the bench are ordinary bodies the world bakes.
 *
 * THE HOST FRAME. Origin on the floor under the middle of the plate; +z is the front (toward the approach mark), +x to
 * the player's right. The world places the group at `site.pos`, turned to face `site.approachPos`. The room's interior
 * in this frame is `F.x0..F.x1`, `F.z0..F.z1` (`glacier-plan.js` ROOMS, turned); the door is on one side of it. Every
 * builder keeps the bay (`bench-bay.js`) empty by construction:
 *
 *   |x| < 2.75, z in [-1.95, 0.65]   nothing from the floor up to 2.4 m (plate, instrument, screens)
 *   |x| < 2.4,  z in [0.65, 5.05]    nothing from 0.3 to 2.2 m (the player and the camera)
 *   |x| < 1.2,  z in [0.65, 2.75]    nothing from 2.2 to 4.6 m (the lean-in camera)
 *
 * so machinery stands to the sides (|x| >= 3), behind the plate (z <= -2.1) or overhead out of the lean-in box.
 * ONLY LAMPS ARE LIT: each host hangs pooled lamp marks (`lamp-pool.js`) with an amber fixture; no PointLight.
 *
 * @returns {{ group, bench, benchLocal, colliders, shell }} colliders host-local: `{ lx, lz, r }` and `{ lx, lz, hw, hd }`.
 */

import { cutPanel, cutStrut, fitCrawler, fitDome, fitRoom } from './works/fittings.js';
import * as THREE from 'three';
import { buildBayBench, ctxMats } from '../bench-bay.js';
import { HOST_PLAN } from './host-plan.js';
import { ROOMS, DOME, WALL_T, sitePlacement, doorRect, fbm2, smooth } from './glacier-plan.js';
import { Buckets, rng, facets, linesOver, wornBox, paint } from './kit.js';
import { pieceGeometry, pieceSize } from './pictures.js';
import { spectrumVault, elementStore } from './lab-rooms.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/** A work lamp's light as an eye that has got used to it sees it: warm, near white. */
const LANTERN = 0xffe6cc;
const UP = new THREE.Vector3(0, 1, 0);
const PLATE = { lx: 0, lz: 0, hw: 2.45, hd: 0.68 };
const DOOR_TOP = 3.6;

/* ======================================================================
   THE BENCH — the shared bay bench, its cased instrument dressed for the kind
   ====================================================================== */

export function buildLfBench(ctx, { kind = 'light', plate = 'BN-01', skin = 'shelf' } = {}) {
  const M = ctx.M;
  const mesh = (geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(ctx.own(geo), mat);
    m.position.set(x, y, z);
    return m;
  };
  return buildBayBench(ctx, {
    skin,
    plate,
    // The plate keeps its own copy of the plated steel (`lanternfall.js` initMaterials): the world's steel takes a
    // photographed plate at 3D On, the surface a student works on does not.
    mats: { ...ctxMats(ctx), top: M.benchTop || ctxMats(ctx).top },
    tagStyle: { fg: '#1d2a33', bg: '#cfe0e8' },
    dormant(dormant, { height }) {
      const housing = mesh(new THREE.BoxGeometry(1.15, 0.78, 0.52), kind === 'rack' ? M.caseDark : M.case, 0, height + 0.43, -0.16);
      housing.castShadow = housing.receiveShadow = ctx.t4;
      dormant.add(housing);
      if (kind === 'light') {
        const lamp = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 20), M.caseDark, -0.28, height + 0.5, 0.14);
        lamp.rotation.x = Math.PI / 2;
        dormant.add(lamp);
        dormant.add(mesh(new THREE.CircleGeometry(0.135, 20), M.glassDark, -0.28, height + 0.5, 0.205));
        dormant.add(mesh(new THREE.BoxGeometry(0.34, 0.03, 0.02), M.caseDark, 0.22, height + 0.5, 0.11));
        dormant.add(mesh(new THREE.BoxGeometry(0.34, 0.03, 0.02), M.caseDark, 0.22, height + 0.38, 0.11));
      } else if (kind === 'cloud') {
        dormant.add(mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.05, 8), M.caseDark, 0, height + 0.5, 0.12));
        dormant.add(mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), M.glass, 0, height + 0.72, 0.12));
      } else if (kind === 'rack') {
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 5 - (r % 2); c++) {
            dormant.add(mesh(new THREE.BoxGeometry(0.1, 0.1, 0.012), M.glassDark, -0.38 + c * 0.17 + (r % 2) * 0.085, height + 0.28 + r * 0.16, 0.1));
          }
        }
      } else {
        for (const [rad, rot] of [[0.12, 0], [0.2, 0.7], [0.28, 1.4]]) {
          const ring = mesh(new THREE.TorusGeometry(rad, 0.012, 6, 28), M.caseDark, 0, height + 0.52, 0.12);
          ring.rotation.set(Math.PI / 2 + rot * 0.15, 0, rot);
          dormant.add(ring);
        }
        dormant.add(mesh(new THREE.SphereGeometry(0.035, 10, 8), M.case, 0, height + 0.52, 0.12));
      }
    }
  });
}

/* ======================================================================
   THE HOST FRAME
   ====================================================================== */

/** A room turned into its host's frame: interior rect, door, shared wall, and the two transforms. */
export function frameOf(rm) {
  const place = sitePlacement(rm);
  const [px, , pz] = place.pos;
  const [fx, fz] = place.facing;
  const rot = Math.atan2(fx, fz);
  const c = Math.cos(rot), s = Math.sin(rot);
  const toHost = (wx, wz) => [(wx - px) * c - (wz - pz) * s, (wx - px) * s + (wz - pz) * c];
  const toWorld = (lx, lz) => [px + lx * c + lz * s, pz - lx * s + lz * c];
  const box = r => {
    const pts = [[r.minX, r.minZ], [r.maxX, r.minZ], [r.minX, r.maxZ], [r.maxX, r.maxZ]].map(p => toHost(...p));
    const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]);
    const rd = v => Math.round(v * 1000) / 1000;
    return { x0: rd(Math.min(...xs)), x1: rd(Math.max(...xs)), z0: rd(Math.min(...zs)), z1: rd(Math.max(...zs)) };
  };
  const sideOf = worldSide => {
    const n = { minX: [-1, 0], maxX: [1, 0], minZ: [0, -1], maxZ: [0, 1] }[worldSide];
    const hx = n[0] * c - n[1] * s, hz = n[0] * s + n[1] * c;
    if (hx > 0.5) return 'right';
    if (hx < -0.5) return 'left';
    return hz > 0 ? 'front' : 'back';
  };
  const R = box(rm.rect);
  const D = box(doorRect(rm));
  const doorSide = sideOf(rm.door.side);
  const along = doorSide === 'front' || doorSide === 'back' ? [D.x0, D.x1] : [D.z0, D.z1];
  const F = {
    ...R, T: rm.top, rot, toHost, toWorld, floor: rm.floor, room: rm,
    door: { side: doorSide, lo: along[0], hi: along[1], depth: rm.porch ?? WALL_T, top: DOOR_TOP, rect: D },
    shared: rm.sharedWall ? sideOf(rm.sharedWall) : null,
    extra: []
  };
  // Room 5 also carries the door into room 6 in its west wall.
  if (rm.id === 'room-5') {
    const r6 = ROOMS.find(r => r.id === 'room-6');
    const D6 = box(doorRect(r6));
    const side6 = sideOf('minX');
    // The span runs along the side it is cut in: x for a front or back wall, z for a left or right one. Taking z
    // regardless put this door's span past the end of a front wall, so no hole was cut and the ice and the canvas
    // were drawn straight across the opening the colliders leave.
    const [lo6, hi6] = side6 === 'front' || side6 === 'back' ? [D6.x0, D6.x1] : [D6.z0, D6.z1];
    F.extra.push({ side: side6, lo: lo6, hi: hi6, depth: WALL_T, top: DOOR_TOP, rect: D6 });
  }
  return F;
}

/** One side of the interior rect: its two ends (left to right as seen from inside), its inward normal, its length. */
function sideLine(F, side) {
  if (side === 'back') return { a: [F.x0, F.z0], b: [F.x1, F.z0], n: [0, 1] };
  if (side === 'front') return { a: [F.x1, F.z1], b: [F.x0, F.z1], n: [0, -1] };
  if (side === 'left') return { a: [F.x0, F.z1], b: [F.x0, F.z0], n: [1, 0] };
  return { a: [F.x1, F.z0], b: [F.x1, F.z1], n: [-1, 0] };
}
const SIDES = ['back', 'front', 'left', 'right'];

/** The doors on one side (the room's own and any extra), as spans along that side's host axis. */
const doorsOn = (F, side) => [F.door, ...F.extra].filter(d => d.side === side);
const alongOf = (side, x, z) => (side === 'back' || side === 'front') ? x : z;
const inDoor = (F, side, x, z, y, pad = 0.05) =>
  doorsOn(F, side).some(d => { const a = alongOf(side, x, z); return a > d.lo - pad && a < d.hi + pad && y < d.top + pad; });

/**
 * The stretches of one side (as distances `s` from its first end, running `-ext` to `len + ext` so the corners are
 * filled) that are wall at height `y`: everything but the doors whose opening reaches that high.
 */
function spans(F, side, y, ext = WALL_T) {
  const { a, b: e } = sideLine(F, side);
  const len = Math.hypot(e[0] - a[0], e[1] - a[1]);
  const pos = ((e[0] - a[0]) + (e[1] - a[1])) > 0;
  const a0 = alongOf(side, a[0], a[1]);
  let out = [[-ext, len + ext]];
  for (const d of doorsOn(F, side)) {
    if (y >= d.top) continue;
    const [g0, g1] = pos ? [d.lo - a0, d.hi - a0] : [a0 - d.hi, a0 - d.lo];
    out = out.flatMap(([s0, s1]) => [[s0, Math.min(s1, g0)], [Math.max(s0, g1), s1]]).filter(([s0, s1]) => s1 - s0 > 0.04);
  }
  return { list: out, len, ux: (e[0] - a[0]) / len, uz: (e[1] - a[1]) / len, a };
}

/** Lay pieces along a span list: `piece(s0, s1)` for consecutive lengths from `next()`, the last one cut to fit. */
function lay(list, next, piece, offset = 0) {
  for (const [s0, s1] of list) {
    let s = s0 - offset;
    while (s < s1 - 0.02) {
      const w = next();
      const a = Math.max(s, s0), b = Math.min(s + w, s1);
      if (b - a > 0.08) piece(a, b);
      s += w;
    }
  }
}

/** How far walls and roofs run on past the room, so that they cross each other and no corner is open. */
const PAST = 0.74;

/**
 * A rough interior wall: a sheet on one side, set back from the interior plane by `inset(x, y, z) >= 0` (never into the room), from `y0` to
 * `top(s)` (s 0 to 1 along it), the doors cut out along their own edges. It runs on past both ends, so the corners close. Faces into the room.
 */
function roughWall(b, key, F, side, { y0 = -0.2, top = () => F.T + 1.0, inset, col, step = 0.6, most = 0.72, flat = false }) {
  const { a, b: e, n } = sideLine(F, side);
  const len = Math.hypot(e[0] - a[0], e[1] - a[1]), ux = (e[0] - a[0]) / len, uz = (e[1] - a[1]) / len;
  const doors = doorsOn(F, side), a0 = alongOf(side, a[0], a[1]), dir = ux + uz > 0 ? 1 : -1;
  const cuts = doors.flatMap(d => [(d.lo - a0) * dir, (d.hi - a0) * dir]);
  const limit = doors.length ? Math.min(most, 0.3) : most;
  // Up to the doors' head the rows are level; above it they share what is left.
  const rows = [...linesOver(y0, DOOR_TOP, step), ...linesOver(0, 1, step / Math.max(0.5, F.T + 1 - DOOR_TOP)).slice(1).map(q => 100 + q)];
  b.grid(key, linesOver(-PAST, len + PAST, step, cuts), rows, (s, v) => {
    const x = a[0] + ux * s, z = a[1] + uz * s, t = top(Math.max(0, Math.min(1, s / len)));
    const y = v < 50 ? Math.min(v, t) : Math.min(DOOR_TOP, t) + Math.max(0, t - DOOR_TOP) * (v - 100);
    let d = Math.max(0, Math.min(limit, inset(x, y, z)));
    // It comes out to the door's frame.
    for (const q of doors) { const w = alongOf(side, x, z); d *= smooth(0.02, 0.5, Math.hypot(Math.max(q.lo - w, 0, w - q.hi), Math.max(0, y - q.top))); }
    return [x - n[0] * d, y, z - n[1] * d];
  }, col, (s, v, p) => { const w = alongOf(side, p[0], p[2]); return doors.some(q => w > q.lo && w < q.hi && v < q.top); }, flat);
}

/** A ceiling over the interior at `F.T + bump(x, z)` (0 <= bump < 0.9), running on past the walls. */
function roughCeiling(b, key, F, bump, col, step = 0.7, flat = false) {
  b.grid(key, linesOver(F.x0 - PAST, F.x1 + PAST, step), linesOver(F.z0 - PAST, F.z1 + PAST, step), (x, z) => [x, F.T + Math.max(0, Math.min(0.9, bump(x, z))), z], col, null, flat);
}

/** The floor slab under the interior, its walls and its doors, top flush with the floor. */
function floorSlab(b, key, F, pad = WALL_T) {
  b.box(key, [F.x1 - F.x0 + pad * 2, 0.3, F.z1 - F.z0 + pad * 2], [(F.x0 + F.x1) / 2, -0.15, (F.z0 + F.z1) / 2]);
  for (const d of [F.door, ...F.extra]) {
    const r = d.rect;
    b.box(key, [r.x1 - r.x0, 0.3, r.z1 - r.z0], [(r.x0 + r.x1) / 2, -0.15, (r.z0 + r.z1) / 2]);
  }
}

/** A door's passage through the wall: two cheeks and a lintel. */
function lining(b, key, d) {
  const r = d.rect, deep = d.side === 'front' || d.side === 'back';
  const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
  const w = deep ? r.x1 - r.x0 : r.z1 - r.z0, dp = deep ? r.z1 - r.z0 : r.x1 - r.x0;
  for (const s of [-1, 1]) {
    const off = s * (w / 2 + 0.09);
    b.box(key, deep ? [0.16, d.top, dp + 0.04] : [dp + 0.04, d.top, 0.16], deep ? [cx + off, d.top / 2, cz] : [cx, d.top / 2, cz + off]);
  }
  b.box(key, deep ? [w + 0.34, 0.24, dp + 0.04] : [dp + 0.04, 0.24, w + 0.34], [cx, d.top + 0.12, cz]);
}

/**
 * THE HEADWALL of a buried room: where the hill over it was cut back for the door. Broken ground from below the floor up, set back unevenly into the
 * wall's thickness, leaning away above the door and rounding over into the land at its brow. `inset(x, y, z)` 0 to 1.
 */
function portal(b, key, F, plan, col, liner = 'timber', inset = (x, y, z) => Math.pow(fbm2((x + z) * 0.6, y * 0.6, 3, 4), 1.2)) {
  const d = F.door, side = d.side;
  const { a, b: e, n } = sideLine(F, side);
  const len = Math.hypot(e[0] - a[0], e[1] - a[1]), ux = (e[0] - a[0]) / len, uz = (e[1] - a[1]) / len;
  const a0 = alongOf(side, a[0], a[1]), dir = ux + uz > 0 ? 1 : -1;
  const landAt = (x, z) => { const [wx, wz] = F.toWorld(x, z); return plan.landHeight(wx, wz) - F.floor; };
  const rows = [...linesOver(-0.4, d.top, 0.3, [-0.04]), ...linesOver(0, 1, 0.09).slice(1).map(q => 100 + q)];
  // Seen from outside, so it is laid the other way about.
  b.grid(key, linesOver(-WALL_T, len + WALL_T, 0.3, [(d.lo - a0) * dir, (d.hi - a0) * dir]).reverse(), rows, (s, v) => {
    const x = a[0] + ux * s, z = a[1] + uz * s, w = alongOf(side, x, z);
    const brow = landAt(x + n[0] * 0.12, z + n[1] * 0.12) + 0.04, q = v < 50 ? 0 : v - 100;
    const lift = brow - d.top, y = v < 50 ? v : d.top + lift * Math.sin(q * Math.PI / 2);
    const frame = smooth(0.02, 0.6, Math.hypot(Math.max(d.lo - w, 0, w - d.hi), Math.max(0, y - d.top)));
    // Back from the outer plane: broken, then leaning, then over the brow to where the land begins.
    const lean = Math.min(1, Math.max(0, (y - d.top) / Math.max(1, F.T + 0.9 - d.top)));
    const back = Math.max(Math.min(0.40, inset(x, y, z) * 0.60) * frame * smooth(-0.04, 0.4, y), 0.42 * lean * lean, (WALL_T + 0.12) * Math.pow(smooth(0.62, 1, q), 1.4));
    return [x - n[0] * (WALL_T - back), y, z - n[1] * (WALL_T - back)];
  }, col, (s, v, p) => { const w = alongOf(side, p[0], p[2]); return w > d.lo && w < d.hi && v < d.top; });
  lining(b, liner, d);
}
/** Ice comes away in blocks. */
const iceBreak = (x, y, z) => facets((x + z) / 1.7, y / 2.2, 23);

/* ======================================================================
   THE PARTS KIT (machinery: ordinary bodies the world bakes)
   ====================================================================== */

function kitFor(w) {
  const own = (...o) => w.own(...o);
  const t4 = w.t4;
  const M = w.M;
  const shade = m => { m.castShadow = m.receiveShadow = t4; return m; };
  const box = (g, [sx, sy, sz], mat, [x, y, z], rot = null, shadow = false) => {
    const m = new THREE.Mesh(own(wornBox(sx, sy, sz)), mat);
    m.position.set(x, y, z);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    if (shadow) shade(m);
    g.add(m);
    return m;
  };
  const cyl = (g, [rt, rb, h, seg = 14], mat, [x, y, z], rot = null, shadow = false) => {
    const m = new THREE.Mesh(own(new THREE.CylinderGeometry(rt, rb, h, seg)), mat);
    m.position.set(x, y, z);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    if (shadow) shade(m);
    g.add(m);
    return m;
  };
  const strut = (g, a, b, r, mat, seg = 8) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const len = va.distanceTo(vb);
    const m = new THREE.Mesh(own(new THREE.CylinderGeometry(r, r, len, seg)), mat);
    m.position.copy(va).add(vb).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(UP, vb.clone().sub(va).normalize());
    g.add(m);
    return m;
  };
  const cable = (g, pts, r, mat = M.rubber) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
    const m = new THREE.Mesh(own(new THREE.TubeGeometry(curve, Math.max(8, pts.length * 6), r, 6, false)), mat);
    g.add(m);
    return m;
  };
  /** A pendant work lamp hung on a rod from `ceil` down to `y`, over (x, z): a pooled lamp mark and its fixture. */
  const pendant = (g, x, y, z, ceil, { intensity = 13, distance = 15 } = {}) => {
    const rodH = Math.max(0.15, ceil - (y + 0.2));
    cyl(g, [0.009, 0.009, rodH, 6], M.rubber, [x, y + 0.2 + rodH / 2, z]);
    // An enamelled shade, its socket, and the bulb.
    const shape = [[0.03, 0.16], [0.05, 0.16], [0.055, 0.10], [0.12, 0.075], [0.20, 0.02], [0.245, -0.045], [0.25, -0.055], [0.238, -0.045], [0.19, 0.012], [0.11, 0.06], [0.03, 0.08]];
    const lid = new THREE.Mesh(own(new THREE.LatheGeometry(shape.map(p => new THREE.Vector2(...p)), 28)), M.enamel);
    lid.position.set(x, y + 0.06, z); shade(lid); g.add(lid);
    const bulb = new THREE.Mesh(own(new THREE.LatheGeometry([[0, -0.085], [0.028, -0.078], [0.046, -0.05], [0.047, -0.02], [0.03, 0.02], [0.02, 0.05], [0.02, 0.08]].map(p => new THREE.Vector2(...p)), 16)), M.lantern);
    bulb.position.set(x, y + 0.03, z); g.add(bulb);
    const mark = new THREE.Object3D();
    mark.position.set(x, y - 0.08, z);
    mark.userData.lamp = { color: LANTERN, intensity, distance, decay: 1.6 };
    g.add(mark);
    w.lamps.push(mark);
  };
  /** A shelf rack: two uprights each end, `n` shelves, `fill(shelfY)` stocks each. */
  const rack = (g, x, z, len, depth, h, n, alongX, fill = null) => {
    const ends = alongX ? [[x - len / 2, z], [x + len / 2, z]] : [[x, z - len / 2], [x, z + len / 2]];
    for (const [ex, ez] of ends) {
      for (const s of [-1, 1]) {
        const [ox, oz] = alongX ? [ex, ez + s * (depth / 2 - 0.03)] : [ex + s * (depth / 2 - 0.03), ez];
        box(g, [0.05, h, 0.05], M.darkSteel, [ox, h / 2, oz]);
      }
    }
    for (let k = 0; k < n; k++) {
      const y = 0.25 + k * ((h - 0.35) / Math.max(1, n - 1));
      box(g, alongX ? [len, 0.035, depth] : [depth, 0.035, len], M.steel, [x, y, z]);
      if (fill) fill(y + 0.02);
    }
  };
  /** A scanned piece standing at (x, y, z), turned `rot`, `s` times its size. */
  const piece = (g, name, [x, y, z], rot = 0, s = 1) => {
    const m = new THREE.Mesh(own(pieceGeometry(name)), M.props);
    m.position.set(x, y, z); m.rotation.y = rot; m.scale.setScalar(s);
    shade(m); g.add(m);
    return m;
  };
  return { box, cyl, strut, cable, pendant, rack, piece, shade, own, t4, M };
}

function benchOf(w, siteId) {
  const p = HOST_PLAN[siteId];
  return buildLfBench(w.ctx, { kind: p.kind, plate: p.plate, skin: p.skin });
}

/** Start a host: its group, its bench at the origin, its shell buckets and its frame. */
function begin(w, idx, name) {
  const rm = ROOMS[idx];
  const F = frameOf(rm);
  const g = new THREE.Group();
  g.name = name;
  const bench = benchOf(w, rm.site);
  g.add(bench.group);
  return { rm, F, g, bench, k: kitFor(w), b: new Buckets(), colliders: [PLATE] };
}

/**
 * Stand scanned pieces along a side wall (`sgn` 1 the right, -1 the left) from `z` toward the front, each where it fits clear of the doors and of
 * what already stands there, each with its collider. An item is a name or `[name, name on top of it]`.
 */
function stow(h, sgn, z, items, { off = 0.14 } = {}) {
  const { F, g, k } = h, r = rng(items.length * 97 + Math.round(z * 10) + (sgn > 0 ? 5 : 0) + F.room.floor * 13);
  const doors = doorsOn(F, sgn > 0 ? 'right' : 'left');
  for (const it of items) {
    const [name, on] = [].concat(it), [w, high, d] = pieceSize(name), long = Math.max(w, d), deep = Math.min(w, d);
    const x = sgn > 0 ? F.x1 - off - deep / 2 : F.x0 + off + deep / 2;
    const hits = zz => zz + long / 2 > F.z1 - 0.3 || doors.some(q => zz + long / 2 > q.lo - 0.7 && zz - long / 2 < q.hi + 0.7) ||
      h.colliders.some(c => Math.abs(x - c.lx) < deep / 2 + (c.hw ?? c.r) + 0.06 && Math.abs(zz - c.lz) < long / 2 + (c.hd ?? c.r) + 0.06);
    let zz = z + long / 2;
    while (hits(zz) && zz < F.z1) zz += 0.2;
    if (hits(zz)) continue;
    const turn = (w > d ? -sgn * Math.PI / 2 : sgn > 0 ? Math.PI : 0) + (r() - 0.5) * 0.08;
    k.piece(g, name, [x, 0, zz], turn);
    if (on) k.piece(g, on, [x, high, zz + (r() - 0.5) * 0.1], turn + (r() - 0.5) * 0.6);
    h.colliders.push({ lx: x, lz: zz, hw: deep / 2 + 0.03, hd: long / 2 + 0.03 });
    z = zz + long / 2 + 0.05 + r() * 0.25;
  }
}

/** The materials of a host's outer side (`stackOut`, `domeOut`, ...): never hidden, and the only ones that cast the key light's shadow. */
/** Painted iron and the rest of the great works' materials, where a host wears them on its outside. */
const WORKS_OUT = ['ironRed', 'ironWhite', 'ironBlack', 'ironGrey', 'rustOut', 'brassOut', 'rubberOut', 'icicle', 'paneOut'];
const OUTDOORS = new Set([...WORKS_OUT, 'faceIce', 'snoutIce', 'slab', 'snow', 'faceTill', 'cragWall', 'boulder', 'stackOut', 'hull', 'steelOut', 'mastSteel', 'propsOut', 'domeOut', 'cladOut', 'clad', 'rubber']);

/** Finish a host: build its shell from the buckets and hand back the host. `seen`: materials of its inside that show from outside (through a slit). */
function finish(w, h, shellName, seen = []) {
  fitRoom(w, h);
  // Only what stands out of the land throws a shadow on it: no light that casts one comes indoors.
  const shell = h.b.build(w.M, shellName, { shadows: key => w.t4 && OUTDOORS.has(key) });
  h.g.add(shell);
  // What is indoors is drawn only while the eye could see in (`lanternfall.js` lookIn).
  const inside = [...shell.children.filter(m => { const k = m.name.slice(shellName.length + 1); return !OUTDOORS.has(k) && !seen.includes(k); })];
  return { group: h.g, bench: h.bench, benchLocal: [0, 0, 0], colliders: h.colliders, shell, room: h.rm.id, inside };
}

/* ======================================================================
   SECTION COLOURS (vertex-painted interiors)
   ====================================================================== */

const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Glacier ice from inside: white bubbly layers and clearer ones. The blue in it is the material's (`surfaces.js` iceLook). */
const glacierIce = (x, y, z) => mix3([0.90, 0.93, 0.94], [0.66, 0.78, 0.83], smooth(0.42, 0.68, fbm2((y + fbm2(x * 0.15 + z * 0.15, y * 0.1, 55, 2) * 3) * 0.9, 4.1, 53, 3)));
/** Lake ice: clearer and a little greener. */
const lakeIceCol = (x, y, z) => mix3([0.72, 0.84, 0.85], [0.92, 0.95, 0.95], fbm2(x * 0.6 + z * 0.4, y * 1.5, 57, 2));
/** Moraine: grey till full of cobbles. */
const till = (x, y, z) => { const k = 1.15 + 0.7 * fbm2(x * 0.4 + z * 0.4, y * 0.4, 61, 3); return [k, k, k]; };
/** Nunatak rock: a dark gneiss, banded, with pale quartz streaks. */
const gneiss = (x, y, z) => { const k = 1.25 + 0.9 * fbm2((x + z) * 0.3, y * 0.6, 65, 3); return [k, k, k]; };

/* ======================================================================
   1. THE FLUME CAVE (site-1, q1-wave — Light Waves)
   A cave under the pressure ridge on the lake ice at the east shore: rafted slabs lean together over a hollow.
   The flume runs along the back wall, fed with lake water through a hole cut in the floor's ice.
   ====================================================================== */

function buildFlumeCave(w, plan) {
  const h = begin(w, 0, 'flume-cave');
  const { F, g, k, b } = h;
  const M = w.M;

  // THE SHELL: a hollow left under rafted plates. Its walls are the broken edges of plates that stand on end, its roof the undersides of others.
  floorSlab(b, 'roomSlab', F);
  const ends = (x, y, z) => 0.42 * facets((x + z) / 1.35 + y * 0.12, y / 3.4, 101) + 0.10 * facets((x + z) / 0.45, y / 0.7, 103);
  for (const side of SIDES) roughWall(b, 'roomSlab', F, side, { inset: ends, col: lakeIceCol, step: 0.22, flat: true });
  roughCeiling(b, 'roomSlab', F, (x, z) => 0.5 * facets(x / 3.1 + z * 0.1, z / 2.2, 105) + 0.08 * facets(x / 0.6, z / 0.6, 107), lakeIceCol, 0.24, true);
  portal(b, 'faceIce', F, plan, glacierIce, 'timber', iceBreak);

  // THE FLUME along the back wall: trestles, a trough of glass and steel, the water in it.
  const fz = F.z0 + 1.0, fl = 11.6;
  for (const x of [-5.4, -2.7, 0, 2.7, 5.4]) {
    for (const dz of [-0.45, 0.45]) k.box(g, [0.1, 0.62, 0.1], M.darkSteel, [x, 0.31, fz + dz]);
    k.box(g, [0.1, 0.08, 1.0], M.darkSteel, [x, 0.6, fz]);
  }
  k.box(g, [fl, 0.06, 1.0], M.steel, [0, 0.67, fz], null, true);
  k.box(g, [fl, 0.62, 0.05], M.steel, [0, 0.98, fz - 0.48]);
  k.box(g, [fl, 0.62, 0.03], M.glass, [0, 0.98, fz + 0.48]);
  for (const x of [-fl / 2, fl / 2]) k.box(g, [0.05, 0.62, 1.0], M.steel, [x, 0.98, fz]);
  k.box(g, [fl - 0.1, 0.03, 0.9], M.water, [0, 1.12, fz]);
  // The scale along the trough's lip: a tick every 45 cm.
  for (let x = -5.4; x <= 5.41; x += 0.45) k.box(g, [0.02, 0.02, 0.08], M.paper, [x, 1.3, fz + 0.5]);
  // The paddle at the west end, its crank and motor; the beach at the east end.
  k.box(g, [0.06, 0.55, 0.85], M.darkSteel, [-5.55, 1.05, fz]);
  k.box(g, [0.5, 0.4, 0.5], M.darkSteel, [-6.25, 1.5, fz]);
  k.strut(g, [-6.0, 1.5, fz], [-5.55, 1.3, fz], 0.03, M.steel);
  k.box(g, [1.0, 0.04, 0.9], M.steel, [5.2, 0.92, fz], [0, 0, 0.35]);
  // The strobe gantry over the trough, and its boom carrying the work lamp out over the plate.
  for (const x of [-3.6, 3.6]) k.box(g, [0.12, 4.2, 0.12], M.darkSteel, [x, 2.1, F.z0 + 0.35], null, true);
  k.box(g, [7.4, 0.14, 0.14], M.darkSteel, [0, 4.2, F.z0 + 0.35]);
  k.box(g, [0.36, 0.3, 0.3], M.caseDark, [0, 3.95, F.z0 + 0.7]);
  k.strut(g, [0, 4.25, F.z0 + 0.35], [0, 4.25, -0.6], 0.035, M.darkSteel);
  k.pendant(g, 0, 3.3, -0.6, 4.25);
  // The intake: a hole cut through the floor's ice to the lake, the pump over it and the hose to the paddle end.
  const hx = F.x0 + 1.4, hz = F.z0 + 3.2;
  k.cyl(g, [0.55, 0.55, 0.02, 20], M.water, [hx, 0.012, hz]);
  k.piece(g, 'generator', [hx + 0.2, 0, hz + 1.0]);
  k.cable(g, [[hx + 0.2, 0.4, hz + 0.75], [hx + 0.1, 0.6, hz - 0.6], [-6.2, 1.2, fz + 0.3]], 0.05);
  h.colliders.push({ lx: 0, lz: fz, hw: fl / 2 + 0.9, hd: 0.6 }, { lx: hx + 0.2, lz: hz + 0.5, hw: 0.7, hd: 0.8 });
  // The lamp by the door.
  k.pendant(g, F.door.lo - 0.8, 3.1, F.z1 - 1.0, F.T + 0.3, { intensity: 10, distance: 13 });
  stow(h, 1, 0.4, [['crate', 'lantern'], 'drum', 'drumb', ['box', 'toolbox'], 'gas', 'gas']);
  stow(h, -1, 3.0, ['shelves', 'shelves', ['crate', 'can']]);
  return finish(w, h, 'flume-cave-shell');
}

/* ======================================================================
   2. THE MAST VAULT (site-2, q2-photon — Photons)
   A vault dug into the ice-cored east moraine under the aurora mast's foot: steel sets, timber cribbing, lagging.
   The mast's photocell cable comes down a lined shaft through the roof into the housing behind the plate.
   ====================================================================== */

function buildMastVault(w, plan) {
  const h = begin(w, 1, 'mast-vault');
  const { F, g, k, b } = h;
  const M = w.M;

  floorSlab(b, 'footing', F);
  // The moraine behind the cribbing, seen in the gaps between the logs.
  for (const side of SIDES) {
    roughWall(b, 'roomTill', F, side, { inset: (x, y, z) => 0.45 + 0.2 * fbm2(x + z, y, 9, 2), col: till });
  }
  roughCeiling(b, 'roomTill', F, (x, z) => 0.5 + 0.2 * fbm2(x * 0.5, z * 0.5, 11, 2), till);
  // Steel sets every 2.4 m along each side, a cap beam across the vault on each pair, lagging boards on the caps.
  const sets = [];
  for (let z = F.z0 + 0.3; z <= F.z1 - 0.2; z += 2.4) sets.push(z);
  for (const z of sets) {
    for (const x of [F.x0 + 0.12, F.x1 - 0.12]) b.box('darkSteel', [0.2, F.T, 0.22], [x, F.T / 2, z]);
    b.box('darkSteel', [F.x1 - F.x0, 0.26, 0.22], [(F.x0 + F.x1) / 2, F.T - 0.13, z]);
  }
  for (let x = F.x0 + 0.1; x < F.x1; x += 0.36) b.box('timber', [0.3, 0.06, F.z1 - F.z0 + 0.3], [x + 0.15, F.T + 0.03, (F.z0 + F.z1) / 2]);
  // Cribbing: horizontal logs laid along the walls behind the sets, a hand's breadth apart, cut round the door.
  for (const side of SIDES) {
    const { n } = sideLine(F, side);
    for (let y = 0.15; y < F.T; y += 0.42) {
      const sp = spans(F, side, y - 0.16, 0);
      for (const [s0, s1] of sp.list) {
        const mid = (s0 + s1) / 2;
        b.cyl('timber', 0.16, 0.16, s1 - s0, 8,
          [sp.a[0] + sp.ux * mid - n[0] * 0.2, y, sp.a[1] + sp.uz * mid - n[1] * 0.2], Math.abs(sp.ux) > 0.5 ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0]);
      }
    }
  }
  portal(b, 'faceTill', F, plan, till, 'timber');

  // THE PHOTOCELL HOUSING behind the plate, on a plinth, its lens tube up into the shaft to the mast.
  k.box(g, [3.4, 0.3, 1.2], M.footing, [0, 0.15, F.z0 + 0.9]);
  k.box(g, [2.6, 1.6, 0.9], M.darkSteel, [0, 1.1, F.z0 + 0.9], null, true);
  k.box(g, [2.2, 1.1, 0.03], M.case, [0, 1.15, F.z0 + 1.36]);
  k.cyl(g, [0.22, 0.22, F.T - 1.9, 16], M.steel, [0.6, 1.9 + (F.T - 1.9) / 2, F.z0 + 0.9], null, true);
  // The shaft through the roof: a square of boards round the tube, rising into the moraine.
  for (const [dx, dz, sx, sz] of [[-0.45, 0, 0.08, 0.98], [0.45, 0, 0.08, 0.98], [0, -0.45, 0.82, 0.08], [0, 0.45, 0.82, 0.08]]) {
    b.box('timber', [sx, 3.0, sz], [0.6 + dx, F.T + 1.5, F.z0 + 0.9 + dz]);
  }
  // The battery racks down the left wall, and the conduit to the housing.
  k.rack(g, F.x0 + 0.9, F.z0 + 3.6, 4.6, 0.8, 1.8, 3, false, y => {
    for (let i = 0; i < 6; i++) k.piece(g, 'power', [F.x0 + 0.9, y, F.z0 + 1.6 + i * 0.75], Math.PI / 2, 0.82);
  });
  k.cable(g, [[F.x0 + 1.3, 1.9, F.z0 + 1.4], [F.x0 + 1.3, 2.8, F.z0 + 0.6], [-2.2, 2.8, F.z0 + 0.5], [-1.3, 1.6, F.z0 + 0.9]], 0.04);
  // The plate case on a trestle on the right, its lid thrown back.
  k.piece(g, 'desk', [F.x1 - 1.4, 0, -0.4], Math.PI);
  k.piece(g, 'case', [F.x1 - 1.4, 0.79, -0.4], Math.PI, 0.72);
  h.colliders.push({ lx: 0, lz: F.z0 + 0.9, hw: 1.8, hd: 0.7 }, { lx: F.x0 + 0.9, lz: F.z0 + 3.6, hw: 0.5, hd: 2.4 }, { lx: F.x1 - 1.4, lz: -0.4, hw: 1.05, hd: 0.52 });
  k.pendant(g, 0, 3.3, -0.6, F.T - 0.26);
  k.pendant(g, 0, 3.2, F.z1 - 1.6, F.T - 0.26, { intensity: 10, distance: 13 });
  stow(h, 1, 0.6, [['cabinet', 'radio'], 'toolbox', ['crate', 'thermos'], 'gas', 'gas', 'drum']);
  stow(h, -1, 4.0, ['shelves', ['box', 'lantern']]);
  return finish(w, h, 'mast-vault-shell');
}

/* ======================================================================
   3. THE MELTWATER CAVE (site-3, q3-lines — Line Spectra)
   A cave melted along the glacier's east margin: a barrel of scalloped blue ice. The spectrograph sled is parked in it.
   ====================================================================== */

function buildMeltCave(w, plan) {
  const h = begin(w, 2, 'melt-cave');
  const { F, g, k, b } = h;
  const M = w.M;
  const cx = (F.x0 + F.x1) / 2, half = (F.x1 - F.x0) / 2;
  const SPRING = 2.0;
  const vaultY = x => SPRING + (F.T - SPRING) * Math.sqrt(Math.max(0, 1 - ((x - cx) / (half + 0.01)) ** 2));
  // Meltwater scallops: shallow dished hollows the water's eddies cut, always INTO the ice.
  const scallop = (x, y, z) => {
    // Dishes about 70 cm across that meet in sharp edges: how far (x, y, z) is from the middle of the dish it is in.
    const u = (z * 0.9 + x * 0.35) / 0.8, v = (y + x * 0.55) / 0.62;
    let d1 = 9;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const cu = Math.floor(u) + i, cv = Math.floor(v) + j;
      d1 = Math.min(d1, Math.hypot(u - cu - 0.2 - 0.6 * fbm2(cu * 3.7, cv * 5.1, 71, 1), v - cv - 0.2 - 0.6 * fbm2(cu * 4.3, cv * 2.9, 73, 1)));
    }
    return 0.10 + 0.17 * Math.max(0, 1 - d1 * d1) + 0.35 * fbm2(z * 0.35 + x * 0.2, y * 0.35, 75, 2);
  };

  floorSlab(b, 'roomIce', F);
  // The barrel: one sheet from the left wall's foot over the crown to the right wall's foot, along z.
  const nu = 120, nv = Math.round((F.z1 - F.z0 + PAST * 2) / 0.16);
  const door = F.door;
  const WALLU = 0.08;
  const cutX = cx + 5.2;
  b.sheet('roomIce', nu, nv, (u, v) => {
    const z = F.z0 - PAST + (F.z1 - F.z0 + PAST * 2) * v;
    let x, y, nx, ny;
    if (u < WALLU || u > 1 - WALLU) {
      const left = u < WALLU;
      const t = left ? u / WALLU : (1 - u) / WALLU;
      x = left ? F.x0 : F.x1; y = -0.2 + (SPRING + 0.2) * t; nx = left ? -1 : 1; ny = 0;
    } else {
      const t = Math.PI * (1 - (u - WALLU) / (1 - 2 * WALLU));
      x = cx + Math.cos(t) * half; y = SPRING + (F.T - SPRING) * Math.sin(t); nx = Math.cos(t); ny = Math.sin(t);
    }
    const d = Math.min(scallop(x, y, z), (door.side === 'right' ? nx > 0.9 : nx < -0.9) ? 0.3 : 0.72);
    return [x + nx * d, y + ny * d, z];
  }, glacierIce, (u, v, p) => door.side === 'right' && p[0] > cutX && p[2] > door.lo - 0.05 && p[2] < door.hi + 0.05 && p[1] < door.top + 0.35);
  // The two ends of the barrel: faces of ice up to the vault.
  for (const side of ['back', 'front']) {
    roughWall(b, 'roomIce', F, side, { top: u => vaultY(side === 'back' ? F.x0 + (F.x1 - F.x0) * u : F.x1 - (F.x1 - F.x0) * u) + 0.75, inset: scallop, col: glacierIce, step: 0.16 });
  }
  // The side door's alcove, where the barrel comes down too low to pass: two cheeks of ice and a lintel.
  if (door.side === 'right') {
    for (const zz of [door.lo - 0.12, door.hi + 0.12]) b.box('roomIce', [F.x1 - cutX + 0.1, door.top + 0.4, 0.24], [(cutX + F.x1) / 2, (door.top + 0.4) / 2 - 0.05, zz]);
    b.box('roomIce', [F.x1 - cutX + 0.1, 0.4, door.hi - door.lo + 0.48], [(cutX + F.x1) / 2, door.top + 0.2, (door.lo + door.hi) / 2]);
    h.colliders.push({ lx: (cutX + F.x1) / 2, lz: door.lo - 0.12, hw: (F.x1 - cutX) / 2 + 0.05, hd: 0.12 }, { lx: (cutX + F.x1) / 2, lz: door.hi + 0.12, hw: (F.x1 - cutX) / 2 + 0.05, hd: 0.12 });
  }
  portal(b, 'faceIce', F, plan, glacierIce, 'darkSteel', iceBreak);

  // THE SPECTROGRAPH SLED, parked down the left of the plate, nose to the back wall.
  const sx = -4.4, sz0 = F.z0 + 0.4, sl = 5.0;
  for (const dx of [-0.9, 0.9]) {
    k.box(g, [0.1, 0.12, sl], M.timber, [sx + dx, 0.08, sz0 + sl / 2]);
    k.box(g, [0.1, 0.1, 0.5], M.timber, [sx + dx, 0.22, sz0 + 0.1], [0.6, 0, 0]);
  }
  k.box(g, [2.0, 0.08, sl - 0.4], M.timber, [sx, 0.5, sz0 + sl / 2]);
  for (const z of [sz0 + 0.6, sz0 + 2.4, sz0 + 4.2]) for (const dx of [-0.85, 0.85]) k.box(g, [0.08, 0.36, 0.08], M.timber, [sx + dx, 0.28, z]);
  // The instrument on the bed: slit box, collimator, prism table, camera on its bellows.
  k.box(g, [0.5, 0.4, 0.4], M.caseDark, [sx, 0.75, sz0 + 0.8]);
  k.cyl(g, [0.11, 0.11, 1.2, 14], M.steel, [sx, 0.8, sz0 + 1.6], [Math.PI / 2, 0, 0]);
  k.cyl(g, [0.32, 0.32, 0.14, 18], M.darkSteel, [sx, 0.62, sz0 + 2.45]);
  k.box(g, [0.24, 0.22, 0.24], M.glass, [sx, 0.8, sz0 + 2.45], [0, 0.6, 0]);
  k.box(g, [0.36, 0.36, 0.8], M.rubber, [sx + 0.3, 0.8, sz0 + 3.1], [0, 0.5, 0]);
  k.box(g, [0.48, 0.44, 0.3], M.caseDark, [sx + 0.62, 0.82, sz0 + 3.55], [0, 0.5, 0]);
  // The tube rack and the spare filament lamp at the bed's tail.
  k.box(g, [0.8, 0.12, 0.26], M.timber, [sx, 0.6, sz0 + 4.3]);
  for (let i = 0; i < 4; i++) k.cyl(g, [0.035, 0.035, 0.42, 8], M.glass, [sx - 0.3 + i * 0.2, 0.83, sz0 + 4.3]);
  k.cyl(g, [0.07, 0.05, 0.2, 10], M.case, [sx + 0.55, 0.64, sz0 + 4.0]);
  // The cover drawn back over the camera end.
  k.box(g, [2.0, 0.04, 1.4], M.tarp, [sx, 1.22, sz0 + 3.4], [0, 0, 0.05]);
  h.colliders.push({ lx: sx, lz: sz0 + sl / 2, hw: 1.1, hd: sl / 2 + 0.15 });
  // A drum of meltwater frozen solid in the cave's corner, and the hose that filled it.
  k.piece(g, 'drum', [F.x1 - 0.8, 0, F.z0 + 0.8]);
  h.colliders.push({ lx: F.x1 - 0.8, lz: F.z0 + 0.8, r: 0.45 });
  k.pendant(g, 0, 3.3, -0.6, vaultY(0));
  k.pendant(g, cx + 3.4, 3.0, (door.lo + door.hi) / 2, vaultY(cx + 3.4), { intensity: 10, distance: 13 });
  stow(h, 1, F.z0 + 1.4, [['crate', 'lantern'], 'can', ['box', 'thermos'], 'drumb', 'gas'], { off: 0.5 });
  stow(h, -1, F.z0 + 5.8, ['shelves', ['crate', 'toolbox'], 'drum'], { off: 0.5 });
  return finish(w, h, 'melt-cave-shell');
}

/* ======================================================================
   4. THE CRAWLER'S DRILL HALL (site-4, q4-cloud — Orbitals)
   The ice-core drilling crawler parked north of the crossing on its scraped apron, its tailgate down to the track.
   The hall is a ribbed steel box on the crawler's deck; the drill tower stands up through its roof behind the plate.
   ====================================================================== */

function buildDrillHall(w) {
  const h = begin(w, 3, 'drill-hall');
  const { F, g, k, b } = h;
  const M = w.M;
  const DECK = 1.4;            // the hall's floor above the apron
  const cx = (F.x0 + F.x1) / 2, cz = (F.z0 + F.z1) / 2;
  const W = F.x1 - F.x0 + WALL_T * 2, L = F.z1 - F.z0 + WALL_T * 2;

  // THE CRAWLER: deck, hull under it, a track and its road wheels down each side, the cab at the far end.
  b.box('darkSteel', [W, 0.3, L], [cx, -0.15, cz]);
  b.box('hull', [W - 0.4, DECK - 0.3, L - 0.6], [cx, -0.3 - (DECK - 0.3) / 2, cz]);
  for (const s of [-1, 1]) {
    const tx = cx + s * (W / 2 + 0.9), zA = F.z0 - 2.7, zB = F.z1 + 0.6, R = 0.56, yc = -DECK + 0.62;
    // The track: grousered pads on a loop round the idlers and over the road wheels.
    const straight = zB - zA, loop = 2 * straight + 2 * Math.PI * R, pads = Math.round(loop / 0.24);
    for (let i = 0; i < pads; i++) {
      let q = i / pads * loop, y, z, t;
      if (q < straight) { y = yc - R; z = zA + q; t = 0; }
      else if ((q -= straight) < Math.PI * R) { const a = q / R; y = yc - Math.cos(a) * R; z = zB + Math.sin(a) * R; t = -a; }
      else if ((q -= Math.PI * R) < straight) { y = yc + R; z = zB - q; t = Math.PI; }
      else { const a = (q - straight) / R; y = yc + Math.cos(a) * R; z = zA - Math.sin(a) * R; t = Math.PI - a; }
      b.box('rubber', [1.5, 0.05, 0.21], [tx, y, z], [t, 0, 0]);
      b.box('darkSteel', [1.5, 0.05, 0.035], [tx, y - Math.cos(t) * 0.04, z + Math.sin(t) * 0.04 * -1], [t, 0, 0]);
    }
    for (let i = 0; i < 9; i++) {
      const z = zA + straight * i / 8, end = i === 0 || i === 8, rad = end ? 0.52 : 0.44;
      b.cyl('steelOut', rad, rad, 1.0, 24, [tx, yc - (end ? 0 : 0.08), z], [0, 0, Math.PI / 2]);
      b.cyl('darkSteel', rad * 0.42, rad * 0.5, 1.12, 16, [tx, yc - (end ? 0 : 0.08), z], [0, 0, Math.PI / 2]);
    }
    b.box('darkSteel', [0.5, 0.5, straight], [cx + s * (W / 2 + 0.05), yc, (zA + zB) / 2]);
    b.box('hull', [1.75, 0.09, L + 4.2], [tx, 0.05, cz - 1.3]);
    for (let z = zA; z < zB; z += 2.4) b.box('darkSteel', [1.5, 0.22, 0.08], [tx, -0.08, z]);
  }
  // The cab: a waisted box with a raked front, windows let into it, lamps, wipers' housing, ladder, exhaust.
  const cz0 = F.z0 - WALL_T - 2.4, cw = W - 1.4;
  b.box('hull', [cw, 1.7, 2.4], [cx, 0.85, cz0 + 1.2]);
  b.box('hull', [cw, 0.35, 2.7], [cx, 3.1, cz0 + 1.2]);
  for (let i = 0; i <= 6; i++) b.box('hull', [0.12, 1.3, 0.14], [cx - cw / 2 + 0.06 + i * (cw - 0.12) / 6, 2.32, cz0 + 0.07]);
  for (const s of [-1, 1]) for (const z of [0.07, 1.2, 2.33]) b.box('hull', [0.14, 1.3, 0.14], [cx + s * (cw / 2 - 0.07), 2.32, cz0 + z]);
  b.box('glassDark', [cw - 0.2, 1.24, 0.03], [cx, 2.32, cz0 + 0.1]);
  for (const s of [-1, 1]) b.box('glassDark', [0.03, 1.24, 2.2], [cx + s * (cw / 2 - 0.1), 2.32, cz0 + 1.2]);
  b.box('hull', [W - 0.4, DECK, 2.6], [cx, -DECK / 2, cz0 + 1.1]);
  for (const s of [-1, 1]) for (const o of [0.9, 1.5]) b.cyl('darkSteel', 0.17, 0.13, 0.2, 18, [cx + s * (cw / 2 - o), 3.45, cz0 + 0.2], [-Math.PI / 2, 0, 0]);
  b.cyl('steelOut', 0.11, 0.11, 2.2, 14, [cx + cw / 2 - 0.4, 4.2, cz0 + 2.1]);
  for (let i = 0; i < 6; i++) b.rod('steelOut', [cx - cw / 2 - 0.12, 0.3 + i * 0.35, cz0 + 1.7], [cx - cw / 2 - 0.12, 0.3 + i * 0.35, cz0 + 2.15], 0.018);
  for (const z of [1.7, 2.15]) b.rod('steelOut', [cx - cw / 2 - 0.12, 0, cz0 + z], [cx - cw / 2 - 0.12, 3.2, cz0 + z], 0.02);
  // THE HALL: ribbed panels on every side (cut to the door), a rib at every other joint, the roof on beams.
  for (const side of SIDES) {
    const { n } = sideLine(F, side);
    for (const [y0, y1] of [[0, F.door.top], [F.door.top, F.T]]) {
      const sp = spans(F, side, y0 + 0.01);
      let joint = 0;
      lay(sp.list, () => 1.0, (s0, s1) => {
        const mid = (s0 + s1) / 2;
        const x = sp.a[0] + sp.ux * mid - n[0] * WALL_T / 2, z = sp.a[1] + sp.uz * mid - n[1] * WALL_T / 2;
        const along = Math.abs(sp.ux) > 0.5;
        b.box('clad', along ? [s1 - s0, y1 - y0, WALL_T] : [WALL_T, y1 - y0, s1 - s0], [x, (y0 + y1) / 2, z]);
        if (y0 === 0 && (joint++ % 2 === 0) && s0 > 0.1 && s0 < sp.len - 0.1) {
          const jx = sp.a[0] + sp.ux * s0 - n[0] * (WALL_T + 0.1), jz = sp.a[1] + sp.uz * s0 - n[1] * (WALL_T + 0.1);
          b.box('darkSteel', along ? [0.14, F.T, 0.2] : [0.2, F.T, 0.14], [jx, F.T / 2, jz]);
        }
      });
    }
  }
  b.box('clad', [W + 0.2, 0.3, L + 0.2], [cx, F.T + 0.45, cz]);
  // The band between the walls' heads and the roof.
  for (const s of [-1, 1]) { b.box('darkSteel', [W, 0.34, 0.2], [cx, F.T + 0.15, cz + s * (L / 2 - 0.3)]); b.box('darkSteel', [0.2, 0.34, L], [cx + s * (W / 2 - 0.3), F.T + 0.15, cz]); }
  for (let z = F.z0 + 0.6; z < F.z1; z += 2.0) b.box('darkSteel', [F.x1 - F.x0, 0.3, 0.18], [cx, F.T + 0.15, z]);
  // THE TAILGATE: a steel ramp from the door down to the crossing, on its hinge, with its chains.
  const tl = 7.0;
  const ty0 = 0, ty1 = -DECK;
  const tg = new THREE.BoxGeometry(F.door.hi - F.door.lo + 0.6, 0.12, Math.hypot(tl, DECK));
  tg.rotateX(Math.atan2(DECK, tl));
  tg.translate((F.door.lo + F.door.hi) / 2, (ty0 + ty1) / 2 - 0.07, F.z1 + WALL_T + tl / 2);
  b.add('darkSteel', tg);
  for (const s of [-1, 1]) {
    b.rod('darkSteel', [(F.door.lo + F.door.hi) / 2 + s * 2.4, DECK * 0 + 2.6, F.z1 + WALL_T * 0.5], [(F.door.lo + F.door.hi) / 2 + s * 2.4, ty1 + 0.4, F.z1 + WALL_T + tl - 0.4], 0.025);
  }

  // THE DRILL TOWER behind the plate, up through the roof, and all that is on the crawler's back (`works/fittings.js`).
  const tz = F.z0 + 1.1;
  fitCrawler(w, h, { F, W, L, cx, cz, DECK, cz0, cw });
  // Core barrels in racks down the right wall; the cloud chamber's cabinet and its cold plate on the left.
  k.rack(g, F.x1 - 0.8, cz - 0.4, 6.4, 0.9, 1.7, 4, false, y => {
    for (let i = 0; i < 4; i++) k.cyl(g, [0.06, 0.06, 1.4, 10], M.steel, [F.x1 - 0.8 - 0.2 + (i % 2) * 0.4, y + 0.07, cz - 2.2 + i * 1.3], [Math.PI / 2, 0, 0]);
  });
  k.box(g, [1.2, 1.6, 2.0], M.caseDark, [F.x0 + 0.9, 0.8, F.z0 + 1.6], null, true);
  k.box(g, [0.9, 0.08, 0.9], M.steel, [F.x0 + 0.9, 1.64, F.z0 + 1.2]);
  k.cyl(g, [0.38, 0.38, 0.4, 20], M.glass, [F.x0 + 0.9, 1.88, F.z0 + 1.2]);
  k.piece(g, 'cabinet', [F.x0 + 0.7, 0, F.z0 + 4.2], Math.PI / 2);
  k.piece(g, 'radio', [F.x0 + 0.7, 1.12, F.z0 + 4.2], Math.PI / 2);
  h.colliders.push({ lx: 0, lz: tz, hw: 0.8, hd: 0.8 }, { lx: F.x1 - 0.8, lz: cz - 0.4, hw: 0.55, hd: 3.3 }, { lx: F.x0 + 0.9, lz: F.z0 + 2.6, hw: 0.7, hd: 2.4 });
  k.pendant(g, 0, 3.3, -0.6, F.T);
  k.pendant(g, 0, 3.2, F.z1 - 1.5, F.T, { intensity: 10, distance: 13 });
  stow(h, -1, F.z0 + 5.2, ['shelves', ['crate', 'toolbox'], 'gas', 'gas', 'drum']);
  stow(h, 1, cz + 3.0, ['gas', 'gas', ['box', 'can']]);
  return finish(w, h, 'drill-hall-shell');
}

/* ======================================================================
   5. THE RECORDS TENT (site-5, q5-numbers — Quantum Numbers)
   At the foot of the cut ramp into a crevasse, the records tent is pitched along the crevasse's floor between its ice
   walls, under the snow bridge. Canvas on timber hoops; its far end is the board; a door in its side to the annexe.
   ====================================================================== */

function buildRecordsTent(w, plan) {
  const h = begin(w, 4, 'records-tent');
  const { F, g, k, b } = h;
  const M = w.M;
  const cx = (F.x0 + F.x1) / 2, half = (F.x1 - F.x0) / 2 - 0.05;
  const SPRING = 1.4;
  const hoop = x => SPRING + (F.T - 0.1 - SPRING) * Math.sqrt(Math.max(0, 1 - ((x - cx) / half) ** 2));
  const crevasse = (x, y, z) => 0.3 + y * 0.12 + 0.3 * fbm2(x * 0.5 + z * 0.5, y * 0.5, 75, 2);

  const sideTo6 = F.extra[0]?.side;
  floorSlab(b, 'timber', F);
  // THE CREVASSE: its two long walls of ice leaning apart as they rise (a crevasse narrows with depth), the ends
  // pinched, and the snow bridge over it.
  for (const side of SIDES) {
    roughWall(b, 'roomIce', F, side, { inset: crevasse, col: glacierIce, step: 0.3, most: side === sideTo6 ? 0.45 : 0.72 });
  }
  roughCeiling(b, 'snowBridge', F, (x, z) => 0.45 + 0.45 * fbm2(x * 0.3, z * 0.3, 77, 2), null);
  portal(b, 'faceIce', F, plan, glacierIce, 'timber', iceBreak);
  // THE TENT: hoops across the crevasse every 1.6 m, the canvas over them, its ends closed but for the doors. A door in
  // the tent's side (the way in from the crevasse ramp) is framed through the canvas; a door in an end is cut in it.
  const allDoors = [F.door, ...F.extra];
  const sideDoors = allDoors.filter(d => d.side === 'left' || d.side === 'right');
  const inSideDoor = (x, z, y, pad = 0.25) => sideDoors.some(d =>
    (d.side === 'right' ? x > cx + half - 1.7 : x < cx - half + 1.7) && z > d.lo - pad && z < d.hi + pad && y < d.top + 0.3);
  for (let z = F.z0 + 0.4; z <= F.z1 - 0.3; z += 1.6) {
    for (let i = 0; i < 16; i++) {
      const xa = cx - half + (2 * half) * (i / 16), xb = cx - half + (2 * half) * ((i + 1) / 16);
      if (inSideDoor((xa + xb) / 2, z, Math.min(hoop(xa), hoop(xb)))) continue;
      b.rod('timber', [xa, hoop(xa), z], [xb, hoop(xb), z], 0.06);
    }
    for (const s of [-1, 1]) if (!inSideDoor(cx + s * half, z, 0)) b.box('timber', [0.12, SPRING, 0.12], [cx + s * half, SPRING / 2, z]);
  }
  b.sheet('canvas', 60, Math.round((F.z1 - F.z0) / 0.2), (u, v) => {
    // Up one side, over the hoops, down the other; it sags a little between them.
    const z = F.z0 + 0.15 + (F.z1 - F.z0 - 0.3) * v, q = (z - F.z0 - 0.4) / 1.6, sag = 0.09 * Math.sin((q - Math.floor(q)) * Math.PI);
    if (u < 0.1 || u > 0.9) { const s = u < 0.5 ? -1 : 1, t = (u < 0.5 ? u : 1 - u) / 0.1; return [cx + s * (half + 0.07 - sag * Math.sin(t * Math.PI) * 0.5), SPRING * t + 0.02, z]; }
    const a = Math.PI * (1 - (u - 0.1) / 0.8), k1 = 1 + (0.07 - sag) / half;
    return [cx + Math.cos(a) * half * k1, SPRING + (F.T - 0.1 - SPRING) * Math.sin(a) * k1, z];
  }, null, (u, v, p) => inSideDoor(p[0], p[2], p[1], 0.2));
  // The tent's ends, canvas on a timber frame, each with its door if it has one.
  for (const [zz, end] of [[F.z0 + 0.15, 'back'], [F.z1 - 0.15, 'front']]) {
    const d = allDoors.find(dd => dd.side === end);
    b.sheet('canvas', 48, 24, (u, v) => {
      const x = cx - half + 2 * half * u;
      return [x, (hoop(x) + 0.12) * v, zz + 0.05 * Math.sin(x * 1.9) * Math.sin(v * 3.1)];
    }, null, (u, v, p) => d && p[0] > d.lo - 0.1 && p[0] < d.hi + 0.1 && p[1] < d.top + 0.1);
    if (d) {
      for (const xx of [d.lo - 0.08, d.hi + 0.08]) b.box('timber', [0.14, d.top, 0.3], [xx, d.top / 2, zz]);
      b.box('timber', [d.hi - d.lo + 0.3, 0.18, 0.3], [(d.lo + d.hi) / 2, d.top + 0.09, zz]);
    }
  }
  // A side door, framed through the canvas: two posts, a head, and the canvas porch over it.
  for (const d of sideDoors) {
    const sg = d.side === 'right' ? 1 : -1;
    const xx = d.side === 'right' ? F.x1 - 0.1 : F.x0 + 0.1;
    const xm = xx - sg * 0.75;
    for (const zz of [d.lo - 0.08, d.hi + 0.08]) b.box('timber', [1.6, d.top, 0.14], [xm, d.top / 2, zz]);
    b.box('timber', [1.6, 0.18, d.hi - d.lo + 0.3], [xm, d.top + 0.09, (d.lo + d.hi) / 2]);
    const hIn = hoop(xx - sg * 1.5);
    b.box('canvas', [1.5, Math.max(0.2, hIn - d.top), d.hi - d.lo + 0.3], [xm, (d.top + Math.max(d.top + 0.2, hIn)) / 2, (d.lo + d.hi) / 2]);
  }

  // THE BOARD behind the plate: a frame of milled boxes in ladder rows, the board's back face toward the annexe door.
  const bz = F.z0 + 0.9;
  k.box(g, [5.4, 2.4, 0.12], M.timber, [0, 1.25, bz], null, true);
  for (let r = 0; r < 7; r++) {
    const n = 2 + r;
    for (let c = 0; c < n; c++) k.box(g, [0.34, 0.2, 0.04], M.glassDark, [-((n - 1) * 0.42) / 2 + c * 0.42, 0.45 + r * 0.27, bz + 0.08]);
  }
  for (const x of [-2.6, 2.6]) k.box(g, [0.12, 2.5, 0.3], M.darkSteel, [x, 1.25, bz]);
  // The filing cabinets down the right; the stove at the far end, its flue up through the canvas and the snow bridge; a
  // plan table on the left beyond the door.
  for (let i = 0; i < 3; i++) k.piece(g, i === 1 ? 'cabinet' : 'drawers', [cx + half - 0.95, 0, 1.35 + i * 1.12], -Math.PI / 2, i === 1 ? 1.1 : 0.94);
  const stz = F.z1 - 2.6;
  k.piece(g, 'stove', [cx + half - 1.2, 0, stz], -Math.PI / 2);
  k.cyl(g, [0.07, 0.07, F.T + 1.6, 8], M.darkSteel, [cx + half - 1.2, 0.8 + (F.T + 1.6) / 2, stz]);
  const tbz = F.z1 - 3.2;
  k.piece(g, 'desk', [cx - half + 1.5, 0, tbz]);
  k.piece(g, 'radio', [cx - half + 0.9, 0.79, tbz - 0.15], 0.3); k.piece(g, 'oillamp', [cx - half + 2.1, 0.79, tbz - 0.2]);
  k.piece(g, 'books', [cx - half + 1.55, 0.79, tbz - 0.25], 0.1); k.piece(g, 'binder', [cx - half + 1.6, 0.79, tbz + 0.2], -0.2);
  h.colliders.push({ lx: 0, lz: bz, hw: 2.8, hd: 0.3 }, { lx: cx + half - 1.1, lz: 2.3, hw: 0.45, hd: 1.6 },
    { lx: cx + half - 1.2, lz: stz, r: 0.5 }, { lx: cx - half + 1.5, lz: tbz, hw: 1.05, hd: 0.52 });
  k.pendant(g, 0, 3.3, -0.6, hoop(0));
  const sd = sideDoors[0];
  const lx = sd ? (sd.side === 'right' ? cx + half - 2.6 : cx - half + 2.6) : 0;
  k.pendant(g, lx, 3.1, sd ? (sd.lo + sd.hi) / 2 : F.z1 - 1.4, hoop(lx), { intensity: 10, distance: 13 });
  return finish(w, h, 'records-tent-shell');
}

/* ======================================================================
   6. THE RECORDS ANNEXE (site-6, q6-filling — Electron Configuration)
   A chamber cut square into the crevasse's ice beside the tent: flat cut ceiling, saw-marked walls, the charts in racks.
   ====================================================================== */

function buildRecordsAnnexe(w) {
  const h = begin(w, 5, 'records-annexe');
  const { F, g, k, b } = h;
  const M = w.M;
  // Saw marks: the walls were cut in courses with a chainsaw, each course a band with its grooves.
  const sawn = (x, y, z) => 0.03 + 0.05 * Math.abs(((y * 3.1 + (x + z) * 0.35 * (Math.floor(y / 0.9) % 2 ? 1 : -1)) % 1 + 1) % 1 - 0.5) + 0.07 * facets(Math.floor((x + z) / 1.2) + 0.5, Math.floor(y / 0.9) + 0.5, 61);
  floorSlab(b, 'roomIce', F);
  for (const side of SIDES) {
    roughWall(b, 'roomIce', F, side, { inset: sawn, col: glacierIce, step: 0.1 });
  }
  roughCeiling(b, 'roomIce', F, (x, z) => 0.03 + 0.05 * Math.abs(((x * 2.6) % 1 + 1) % 1 - 0.5), glacierIce, 0.12);
  lining(b, 'timber', F.door);

  // The chart racks along the back and the left; the plan tables down the right; a stool.
  k.rack(g, -4.6, F.z0 + 0.6, 4.0, 0.7, 2.2, 5, true, y => {
    for (let i = 0; i < 8; i++) k.cyl(g, [0.05, 0.05, 0.6, 8], M.paper, [-6.2 + i * 0.45, y + 0.06, F.z0 + 0.6], [Math.PI / 2, 0, 0]);
  });
  k.rack(g, 4.6, F.z0 + 0.6, 4.0, 0.7, 2.2, 5, true, y => {
    for (let i = 0; i < 6; i++) k.piece(g, i % 3 ? 'binder' : 'books', [3.0 + i * 0.62, y, F.z0 + 0.62], (i % 2) * 0.12, 0.95);
  });
  k.rack(g, F.x0 + 0.6, 4.0, 5.0, 0.7, 2.2, 4, false, y => {
    for (let i = 0; i < 5; i++) k.piece(g, 'toolbox', [F.x0 + 0.6, y, 2.0 + i * 1.0], Math.PI / 2, 1.05);
  });
  // The board's twin: the order the boxes fill in, in rows of energy, behind the plate.
  k.box(g, [5.2, 2.0, 0.1], M.timber, [0, 1.35, F.z0 + 1.2], null, true);
  for (let r = 0; r < 6; r++) for (let c = 0; c < 1 + (r % 4); c++) k.box(g, [0.3, 0.18, 0.04], M.glassDark, [-2.2 + c * 0.38 + r * 0.22, 0.55 + r * 0.3, F.z0 + 1.27]);
  for (const x of [-2.55, 2.55]) k.box(g, [0.1, 2.35, 0.25], M.darkSteel, [x, 1.17, F.z0 + 1.2]);
  // A plan table near the door (clear of the door's swing and the lane), a stool.
  k.piece(g, 'desk', [F.x1 - 1.6, 0, 7.2], -Math.PI / 2);
  k.piece(g, 'oillamp', [F.x1 - 1.5, 0.79, 6.6]); k.piece(g, 'clipboard', [F.x1 - 1.75, 0.79, 7.4], 0.4); k.piece(g, 'books', [F.x1 - 1.4, 0.79, 7.8], 1.2);
  k.piece(g, 'stool', [F.x1 - 2.6, 0, 7.4]);
  h.colliders.push({ lx: -4.6, lz: F.z0 + 0.6, hw: 2.1, hd: 0.45 }, { lx: 4.6, lz: F.z0 + 0.6, hw: 2.1, hd: 0.45 },
    { lx: F.x0 + 0.6, lz: 4.0, hw: 0.45, hd: 2.6 }, { lx: 0, lz: F.z0 + 1.2, hw: 2.7, hd: 0.2 },
    { lx: F.x1 - 1.6, lz: 7.2, hw: 0.65, hd: 1.05 }, { lx: F.x1 - 2.6, lz: 7.4, r: 0.25 });
  k.pendant(g, 0, 3.3, -0.6, F.T);
  k.pendant(g, F.x1 - 2.0, 3.2, (F.door.lo + F.door.hi) / 2, F.T, { intensity: 10, distance: 13 });
  return finish(w, h, 'records-annexe-shell');
}

/* ======================================================================
   7. THE NUNATAK CHAMBER (site-7, q7-pes — Photoelectron Spectroscopy)
   A chamber blasted into the nunatak's rock under the tower on its summit: rock bolts, the detector arc behind the plate.
   ====================================================================== */

function buildNunatakChamber(w, plan) {
  const h = begin(w, 6, 'nunatak-chamber');
  const { F, g, k, b } = h;
  const M = w.M;
  const blasted = (x, y, z) => 0.05 + 0.42 * facets((x + z) / 1.5, y / 1.2, 79) + 0.22 * fbm2((x + z) * 1.3, y * 1.3, 83, 3);
  floorSlab(b, 'rockFloor', F);
  for (const side of SIDES) roughWall(b, 'rockWall', F, side, { inset: blasted, col: gneiss, step: 0.2 });
  roughCeiling(b, 'rockWall', F, (x, z) => 0.05 + 0.55 * facets(x / 1.6, z / 1.4, 81) + 0.2 * fbm2(x * 1.2, z * 1.2, 85, 3), gneiss, 0.2);
  portal(b, 'cragWall', F, plan, gneiss, 'darkSteel', (x, y, z) => 0.8 * facets((x + z) / 1.9, y / 1.5, 87) + 0.3 * fbm2((x + z), y, 89, 3));
  // Rock bolts on a grid: a square plate and a nut on each, set into the rock (never proud of its face by more than a hand).
  const r = rng(707);
  for (const side of SIDES) {
    const { a, b: e, n } = sideLine(F, side);
    for (let t = 0.08; t < 1; t += 0.13) {
      for (let y = 1.4; y < F.T; y += 1.3) {
        const x = a[0] + (e[0] - a[0]) * t, z = a[1] + (e[1] - a[1]) * t;
        if (inDoor(F, side, x, z, y, 0.4)) continue;
        const d = Math.min(doorsOn(F, side).length ? 0.3 : 0.72, blasted(x, y, z));
        const px = x - n[0] * d + n[0] * 0.04, pz = z - n[1] * d + n[1] * 0.04;
        b.box('darkSteel', [n[0] ? 0.04 : 0.18, 0.18, n[1] ? 0.04 : 0.18], [px, y + (r() - 0.5) * 0.2, pz]);
      }
    }
  }
  // THE DETECTOR ARC behind the plate: a half ring of detectors on two feet, round a sample chamber on its pedestal.
  const az = F.z0 + 1.0;
  k.cyl(g, [0.45, 0.5, 0.9, 18], M.darkSteel, [0, 0.45, az]);
  k.cyl(g, [0.32, 0.32, 0.5, 18], M.steel, [0, 1.15, az]);
  for (let i = 0; i <= 8; i++) {
    const t = Math.PI * (i / 8);
    const x = Math.cos(t) * 2.2, y = 0.3 + Math.sin(t) * 2.0;
    k.box(g, [0.3, 0.3, 0.4], M.caseDark, [x, y, az], [0, 0, t - Math.PI / 2]);
    if (i < 8) k.strut(g, [x, y, az - 0.25], [Math.cos(Math.PI * ((i + 1) / 8)) * 2.2, 0.3 + Math.sin(Math.PI * ((i + 1) / 8)) * 2.0, az - 0.25], 0.04, M.steel);
  }
  // The source on the left, its tube to the chamber; the specimen rack on the right; the cable from the borehole.
  k.piece(g, 'cabinet', [-4.2, 0, az - 0.2]);
  k.piece(g, 'instrument', [-4.2, 1.12, az - 0.2]);
  k.cyl(g, [0.07, 0.07, 3.6, 10], M.steel, [-2.4, 1.15, az], [0, 0, Math.PI / 2]);
  k.rack(g, 4.6, az, 2.4, 0.6, 1.9, 3, true, y => {
    for (let i = 0; i < 5; i++) k.piece(g, i % 2 ? 'meter' : 'toolbox', [3.75 + i * 0.42, y, az], 0, i % 2 ? 1 : 0.8);
  });
  k.cyl(g, [0.25, 0.25, 0.4, 12], M.darkSteel, [5.8, F.T + 0.1, F.z0 + 0.7]);
  k.cable(g, [[5.8, F.T, F.z0 + 0.7], [5.6, 3.0, F.z0 + 0.5], [5.3, 1.8, az - 0.3], [2.4, 0.5, az - 0.4]], 0.04);
  h.colliders.push({ lx: 0, lz: az, hw: 2.5, hd: 0.45 }, { lx: -4.2, lz: az - 0.2, hw: 0.55, hd: 0.5 }, { lx: 4.6, lz: az, hw: 1.3, hd: 0.4 });
  k.pendant(g, 0, 3.3, -0.6, F.T + 0.1);
  k.pendant(g, F.x0 + 1.4, 3.1, (F.door.lo + F.door.hi) / 2, F.T + 0.1, { intensity: 10, distance: 13 });
  stow(h, 1, -1.2, ['gas', 'gas', 'gas', ['crate', 'thermos'], 'shelves', 'rack']);
  stow(h, -1, -1.2, ['shelves', 'drum', 'drumb', ['box', 'lantern']]);
  return finish(w, h, 'nunatak-chamber-shell');
}

/* ======================================================================
   8. UNDER THE ERRATIC (site-8, q8-trends — Periodic Trends)
   A boulder the size of a house left on the west moraine by the glacier; a room of dry-stone walls under it, the
   boulder's underside its roof. The camp's metal stock and sample tiles in racks along the walls.
   ====================================================================== */

function buildErratic(w) {
  const h = begin(w, 7, 'erratic-store');
  const { F, g, k, b } = h;
  const M = w.M;
  const cx = (F.x0 + F.x1) / 2, cz = (F.z0 + F.z1) / 2;
  floorSlab(b, 'rockFloor', F);
  // DRY-STONE WALLS, laid up under the boulder: two faces, each stone standing in or out of it, the outer battered (it leans in as it rises).
  const stones = (x, y, z) => 0.03 + 0.16 * facets((x + z) / 0.62, y / 0.3, 808) + 0.1 * fbm2((x + z) * 0.3, y * 0.3, 809, 2);
  for (const side of SIDES) {
    roughWall(b, 'stack', F, side, { inset: stones, step: 0.16 });
    const { a, b: e, n } = sideLine(F, side), len = Math.hypot(e[0] - a[0], e[1] - a[1]), ux = (e[0] - a[0]) / len, uz = (e[1] - a[1]) / len;
    const doors = doorsOn(F, side), a0 = alongOf(side, a[0], a[1]), dir = ux + uz > 0 ? 1 : -1;
    b.grid('stackOut', linesOver(-WALL_T, len + WALL_T, 0.16, doors.flatMap(q => [(q.lo - a0) * dir, (q.hi - a0) * dir])).reverse(), linesOver(-0.4, F.T + 1.0, 0.16, [DOOR_TOP]), (s, y) => {
      const x = a[0] + ux * s, z = a[1] + uz * s, w = alongOf(side, x, z);
      let d = stones(x + 31, y, z) + 0.035 * Math.max(0, y);
      for (const q of doors) d *= smooth(0.02, 0.4, Math.hypot(Math.max(q.lo - w, 0, w - q.hi), Math.max(0, y - q.top)));
      // The corners are carried round.
      const round = 0.35 * (Math.pow(smooth(0.9, 0, s + WALL_T), 2) + Math.pow(smooth(0.9, 0, len + WALL_T - s), 2));
      return [x - n[0] * (WALL_T - d - round), y, z - n[1] * (WALL_T - d - round)];
    }, null, (s, y, p) => { const w = alongOf(side, p[0], p[2]); return doors.some(q => w > q.lo && w < q.hi && y < q.top); });
  }
  lining(b, 'timber', F.door);
  // THE BOULDER, a scanned one drawn out to the size of a house, resting on the walls: over the room its underside is a broad face no lower than
  // the roof, outside them it hangs down past their heads.
  let geo = pieceGeometry('erratic');
  geo.deleteAttribute('uv'); geo.deleteAttribute('normal');
  geo = mergeVertices(geo, 1e-4);
  const [ew, eh, ed] = pieceSize('erratic'), p = geo.attributes.position;
  const SX = ((F.x1 - F.x0) / 2 + 2.6) / (ew / 2), SZ = ((F.z1 - F.z0) / 2 + 2.4) / (ed / 2), low = eh * 0.34;
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i) * SX + cx, Z = p.getZ(i) * SZ + cz - 0.4, y = p.getY(i) - low;
    const out = Math.hypot(Math.max(F.x0 - X, 0, X - F.x1), Math.max(F.z0 - Z, 0, Z - F.z1)), hang = smooth(0.7, 2.2, out);
    const under = F.T + 0.12 + 0.5 * fbm2(X * 0.5, Z * 0.5, 89, 3);
    p.setXYZ(i, X, y > 0 ? F.T + 0.55 + y * 4.3 : (under + y * 0.35) * (1 - hang) + Math.max(F.T - 1.5, F.T + 0.55 + y * 4.3) * hang, Z);
    if (y <= 0 && hang < 0.02) p.setY(i, Math.max(F.T + 0.08, p.getY(i)));
  }
  geo.computeVertexNormals();
  b.add('boulder', geo);
  // A roof of the same stone inside, where the boulder's underside is.
  roughCeiling(b, 'boulderIn', F, (x, z) => 0.10 + 0.45 * fbm2(x * 0.35, z * 0.35, 89, 4), null, 0.25);
  // The camp's metal stock: bars in a rack on the left, ingots on pallets on the right, sample tiles in drawers at the back.
  k.rack(g, F.x0 + 0.7, 3.2, 5.6, 0.8, 1.6, 3, false, y => {
    for (let i = 0; i < 7; i++) k.box(g, [0.08, 0.08, 4.8], i % 2 ? M.steel : M.darkSteel, [F.x0 + 0.45 + i * 0.08, y + 0.05, 3.2]);
  });
  for (let i = 0; i < 3; i++) {
    k.box(g, [1.1, 0.14, 1.1], M.timber, [F.x1 - 1.0, 0.07, 1.0 + i * 1.6]);
    for (let j = 0; j < 4; j++) k.box(g, [0.45, 0.14, 0.2], j % 2 ? M.case : M.steel, [F.x1 - 1.0 + (j % 2 ? 0.25 : -0.25), 0.21 + Math.floor(j / 2) * 0.15, 1.0 + i * 1.6]);
  }
  for (const x of [-4.4, 4.4]) for (const s of [-1, 1]) k.piece(g, 'drawers', [x + s * 0.62, 0, F.z0 + 0.42], 0);
  h.colliders.push({ lx: F.x0 + 0.7, lz: 3.2, hw: 0.5, hd: 2.9 }, { lx: F.x1 - 1.0, lz: 2.6, hw: 0.6, hd: 2.4 },
    { lx: -4.4, lz: F.z0 + 0.5, hw: 1.35, hd: 0.4 }, { lx: 4.4, lz: F.z0 + 0.5, hw: 1.35, hd: 0.4 });
  k.pendant(g, 0, 3.3, -0.6, F.T + 0.2);
  k.pendant(g, 0, 3.2, F.z1 - 1.6, F.T + 0.2, { intensity: 10, distance: 13 });
  stow(h, 1, 5.4, [['crate', 'toolbox'], 'drum', 'shelves']);
  stow(h, -1, -2.6, ['cabinet', ['box', 'lantern']]);
  return finish(w, h, 'erratic-store-shell');
}

/* ======================================================================
   9. THE ICE-HOLE CAVE (site-9, q9-absorb — Spectroscopy)
   A cave under the west shore's pressure ridge on the lake ice: slabs stacked in courses that step inward into a
   rough vault. A hole cut through the floor to the water, its tripod and winch, and the sealed tank by the plate.
   ====================================================================== */

function buildHoleCave(w, plan) {
  const h = begin(w, 8, 'hole-cave');
  const { F, g, k, b } = h;
  const M = w.M;
  floorSlab(b, 'roomSlab', F);
  // THE SHELL: plates of lake ice pushed one over another lie flat here, their broken edges the walls, each plate a course with its own depth, the
  // upper ones reaching further in.
  const courses = (x, y, z) => {
    const c = Math.floor(y / 0.42 + 0.12 * Math.sin((x + z) * 0.5)), f = y / 0.42 - Math.floor(y / 0.42);
    return 0.26 * facets((x + z) / 1.6 + c * 0.37, c + 0.5, 909) + 0.18 * fbm2((x + z) * 0.4, y * 0.5, 917, 2) + 0.06 * facets((x + z) / 0.4, y / 0.21, 911) + 0.10 * (f < 0.12 ? 1 : 0);
  };
  for (const side of SIDES) roughWall(b, 'roomSlab', F, side, { inset: courses, col: lakeIceCol, step: 0.14, flat: true });
  roughCeiling(b, 'roomSlab', F, (x, z) => 0.42 * facets(x / 2.4, z / 2.9 + x * 0.08, 913) + 0.08 * facets(x / 0.6, z / 0.6, 915), lakeIceCol, 0.24, true);
  portal(b, 'faceIce', F, plan, glacierIce, 'timber', iceBreak);
  // THE HOLE through the floor's ice to the water, its broken rim, the tripod over it and its winch.
  const hx = -4.4, hz = 2.4;
  k.cyl(g, [0.7, 0.7, 0.02, 24], M.water, [hx, 0.012, hz]);
  for (let i = 0; i < 9; i++) {
    const t = (i / 9) * Math.PI * 2;
    k.box(g, [0.34, 0.1, 0.24], M.carved, [hx + Math.cos(t) * 0.9, 0.05, hz + Math.sin(t) * 0.9], [0.12, -t * 1.2, 0.1]);
  }
  for (let i = 0; i < 3; i++) {
    const t = (i / 3) * Math.PI * 2 + 0.3;
    k.strut(g, [hx + Math.cos(t) * 1.15, 0, hz + Math.sin(t) * 1.15], [hx, 2.9, hz], 0.045, M.timber);
  }
  k.box(g, [0.3, 0.3, 0.3], M.darkSteel, [hx, 2.85, hz]);
  k.cyl(g, [0.006, 0.006, 2.8, 4], M.darkSteel, [hx, 1.45, hz]);
  k.cyl(g, [0.12, 0.12, 0.5, 10], M.steel, [hx - 0.9, 1.0, hz - 0.9], [0, 0, Math.PI / 2]);
  // The sealed tank on the plate's right, the sampling bottles in their crate.
  k.cyl(g, [0.55, 0.55, 1.5, 18], M.steel, [3.4, 0.75, -1.0], null, true);
  for (const y of [0.3, 1.2]) k.cyl(g, [0.57, 0.57, 0.06, 18], M.darkSteel, [3.4, y, -1.0]);
  k.piece(g, 'crate', [F.x1 - 0.8, 0, F.z0 + 0.8]);
  for (let i = 0; i < 6; i++) k.cyl(g, [0.05, 0.05, 0.22, 8], M.glass, [F.x1 - 1.05 + (i % 3) * 0.25, 0.46, F.z0 + 0.7 + Math.floor(i / 3) * 0.2]);
  h.colliders.push({ lx: hx, lz: hz, r: 1.35 }, { lx: 3.4, lz: -1.0, r: 0.65 }, { lx: F.x1 - 0.8, lz: F.z0 + 0.8, hw: 0.5, hd: 0.35 });
  k.pendant(g, 0, 3.3, -0.6, F.T);
  k.pendant(g, F.x0 + 1.6, 3.1, (F.door.lo + F.door.hi) / 2, F.T, { intensity: 10, distance: 13 });
  stow(h, 1, F.z0 + 1.4, ['drum', 'drumb', ['box', 'lantern'], 'can', ['crate', 'thermos'], 'shelves']);
  return finish(w, h, 'hole-cave-shell');
}

/* ======================================================================
   10. THE DOME (site-10, q10-wavefunctions — Wavefunctions)
   The observatory's geodesic dome on the south-west knoll, on a square timber platform, entered through a porch.
   ====================================================================== */

function buildDome(w) {
  const h = begin(w, 9, 'observatory');
  const { F, g, k, b } = h;
  const M = w.M;
  const [ox, oz] = F.toHost(DOME.x, DOME.z);
  const R = DOME.r;
  const d = F.door;
  const porch = d.rect;
  // The platform: a round of timber decking the dome stands on, flush with the knoll.
  b.cyl('timber', R, R, 0.3, 64, [ox, -0.15, oz]);
  for (const r of [porch]) b.box('timber', [r.x1 - r.x0, 0.3, r.z1 - r.z0], [(r.x0 + r.x1) / 2, -0.15, (r.z0 + r.z1) / 2]);
  // The dome: a geodesic sphere's upper half, struts on its edges and a panel in each face. The porch is cut through it.
  const ico = new THREE.IcosahedronGeometry(R, 2);
  const pp = ico.attributes.position;
  const inPorch = (x, y, z) => x > porch.x0 - 0.1 && x < porch.x1 + 0.1 && z > porch.z0 - 0.4 && y < d.top + 0.4;
  const edges = new Set();
  const panels = [], struts = [];
  for (let t = 0; t < pp.count; t += 3) {
    const v = [0, 1, 2].map(i => [pp.getX(t + i), pp.getY(t + i), pp.getZ(t + i)]);
    const cy = (v[0][1] + v[1][1] + v[2][1]) / 3;
    if (cy < -R * 0.02 && Math.max(v[0][1], v[1][1], v[2][1]) < 0.05) continue;
    // Cut off level at the floor, out at the dome's own foot.
    for (const q of v) if (q[1] < 0) { const m = R / Math.hypot(q[0], q[2]); q[0] *= m; q[2] *= m; q[1] = 0; }
    const c = [(v[0][0] + v[1][0] + v[2][0]) / 3 + ox, cy, (v[0][2] + v[1][2] + v[2][2]) / 3 + oz];
    if (inPorch(...c)) continue;
    panels.push(...cutPanel(v));
    for (let i = 0; i < 3; i++) {
      const a = v[i], e = v[(i + 1) % 3];
      const key = [a, e].map(p => p.map(n => n.toFixed(2)).join(',')).sort().join('|');
      if (edges.has(key)) continue;
      edges.add(key);
      for (const [p, q] of cutStrut(a, e)) { struts.push([p, q]); b.rod('darkSteel', [p[0] + ox, Math.max(0, p[1]), p[2] + oz], [q[0] + ox, Math.max(0, q[1]), q[2] + oz], 0.05, 5); }
    }
  }
  const pos = [];
  for (const v of panels) for (const p of v) pos.push(p[0] * 0.995 + ox, Math.max(0, p[1]) * 0.995, p[2] * 0.995 + oz);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  pg.computeVertexNormals();
  b.add('panel', pg);
  // The weather skin over it: painted sheet with battens on the joints, out in the light.
  const og = new THREE.BufferGeometry();
  og.setAttribute('position', new THREE.Float32BufferAttribute(panels.flatMap(v => v.flatMap(p => [p[0] * 1.012 + ox, Math.max(0, p[1]) * 1.012, p[2] * 1.012 + oz])), 3));
  og.computeVertexNormals();
  b.add('domeOut', og);
  for (const e of struts) {
    const [a, c] = e.map(p => [p[0] * 1.012 + ox, Math.max(0.02, p[1]) * 1.012, p[2] * 1.012 + oz]);
    b.beam('steelOut', a, c, 0.11, 0.035);
  }
  // The ring wall at the dome's foot (a low upstand the panels bolt to).
  for (let i = 0; i < 40; i++) {
    const t0 = (i / 40) * Math.PI * 2, t1 = ((i + 1) / 40) * Math.PI * 2;
    const a = [ox + Math.cos(t0) * R, oz + Math.sin(t0) * R], e = [ox + Math.cos(t1) * R, oz + Math.sin(t1) * R];
    const m = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2];
    if (m[0] > porch.x0 - 0.1 && m[0] < porch.x1 + 0.1 && m[1] > porch.z0 - 0.4) continue;
    b.beam('clad', [a[0], 0.45, a[1]], [e[0], 0.45, e[1]], 0.25, 0.9);
    const out = p => [ox + (p[0] - ox) * 1.022, 0.46, oz + (p[1] - oz) * 1.022];
    b.beam('cladOut', out(a), out(e), 0.04, 0.92);
  }
  // The porch: two walls, a roof, the inner and outer door frames.
  const pw = porch.x1 - porch.x0, pd = porch.z1 - porch.z0, pcx = (porch.x0 + porch.x1) / 2, pcz = (porch.z0 + porch.z1) / 2;
  for (const s of [-1, 1]) b.box('clad', [0.2, d.top + 0.3, pd + 0.4], [pcx + s * (pw / 2 + 0.1), (d.top + 0.3) / 2, pcz]);
  b.box('clad', [pw + 0.6, 0.25, pd + 0.6], [pcx, d.top + 0.42, pcz]);
  for (const zz of [porch.z0 + 0.1, porch.z1 - 0.1]) b.box('darkSteel', [pw + 0.4, 0.2, 0.2], [pcx, d.top + 0.1, zz]);
  // Their outer sheets, and the snow on the roof.
  for (const s of [-1, 1]) b.box('cladOut', [0.04, d.top + 0.32, pd + 0.44], [pcx + s * (pw / 2 + 0.22), (d.top + 0.32) / 2, pcz]);
  b.box('cladOut', [pw + 0.66, 0.29, 0.04], [pcx, d.top + 0.42, porch.z1 + 0.32]);
  b.chunk('snow', [pw + 0.6, 0.22, pd + 0.6], [pcx, d.top + 0.64, pcz], null, { seed: 5, round: 0.9, wear: 0.1, cell: 0.25 });
  // Snow banked round the foot, over the corners of the platform and up against the porch.
  const inWay = (x, z, pad) => x > porch.x0 - pad && x < porch.x1 + pad && z > porch.z0 - 1;
  b.sheet('snow', 128, 10, (u, v) => {
    const a = -u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), n = fbm2(c * 5 + 3, s * 5, 161, 3), edge = R / Math.max(Math.abs(c), Math.abs(s)) + 0.45;
    const r = R + 0.02 + (Math.max(edge, R + 1.1) - R) * v, x = ox + c * r, z = oz + s * r;
    return [x, (0.35 + 1.0 * n) * Math.pow(1 - v, 1.5) * (inWay(x, z, 0.9) ? 0.3 : 1) + 0.05 - 0.13 * smooth(0.8, 1, v), z];
  }, null, (u, v, p) => inWay(p[0], p[2], 0.05));

  // THE RESONANCE RIG behind the plate: a drum on a frame with its drive, and the standing-wave string across it.
  const rz = F.z0 + 1.1;
  for (const x of [-2.4, 2.4]) k.box(g, [0.14, 2.4, 0.14], M.darkSteel, [x, 1.2, rz], null, true);
  k.box(g, [5.0, 0.14, 0.14], M.darkSteel, [0, 2.4, rz]);
  k.cyl(g, [0.9, 0.9, 0.18, 32], M.steel, [0, 1.3, rz], [Math.PI / 2, 0, 0]);
  k.cyl(g, [0.82, 0.82, 0.02, 32], M.paper, [0, 1.3, rz + 0.1], [Math.PI / 2, 0, 0]);
  k.cyl(g, [0.008, 0.008, 4.6, 4], M.steel, [0, 2.0, rz + 0.12], [0, 0, Math.PI / 2]);
  k.box(g, [0.5, 0.5, 0.5], M.caseDark, [-1.6, 0.25, rz]);
  // Cabinets round the ring between the floor and the dome's foot.
  let i = 0;
  for (const [x, z, rot] of [[-7.7, oz - 1.2, 0], [-7.7, oz + 1.2, 0], [7.7, oz - 1.2, 0], [7.7, oz + 1.2, 0], [-2.0, F.z0 - 1.6, Math.PI / 2], [2.0, F.z0 - 1.6, Math.PI / 2]]) {
    const turn = rot ? 0 : x > 0 ? -Math.PI / 2 : Math.PI / 2, two = ['shelves', 'rack', 'cabinet', 'drawers'][(i++) % 4];
    for (const s of [-1, 1]) k.piece(g, s > 0 ? two : 'rack', [ox + x + (rot ? s * 0.5 : 0), 0, z + (rot ? 0 : s * 0.5)], turn, 0.86);
  }
  h.colliders.push({ lx: 0, lz: rz, hw: 2.6, hd: 0.35 });
  k.pendant(g, 0, 2.55, -0.6, 4.6, { intensity: 24, distance: 16 });
  k.strut(g, [0, 4.6, -0.6], [0, Math.sqrt(R * R - (ox) ** 2 - (-0.6 - oz) ** 2) - 0.05, -0.6], 0.02, M.darkSteel);
  k.pendant(g, 0, 3.2, F.z1 - 1.5, d.top + 1.4, { intensity: 10, distance: 13 });
  k.strut(g, [0, d.top + 1.4, F.z1 - 1.5], [0, Math.sqrt(Math.max(0.1, R * R - (F.z1 - 1.5 - oz) ** 2)) - 0.05, F.z1 - 1.5], 0.02, M.darkSteel);
  fitDome(w, h, { ox, oz, R });
  return finish(w, h, 'observatory-shell', ['panel', 'darkSteel', 'timber', 'brass', 'gearWhite', 'gearRed', 'steel', 'glassDark', 'paper']);
}

/** site id -> builder(world, plan). */
/* ======================================================================
   11. THE SPECTRUM VAULT (site-11, q11-hydrogen — Hydrogen's Levels)
   A vault in the east moraine: steel sets with limewashed boards between them, a boarded roof. What stands in it is `lab-rooms.js`.
   ====================================================================== */

function buildSpectrumVault(w, plan) {
  const h = begin(w, 10, 'spectrum-vault');
  const { F, g, k, b } = h;
  floorSlab(b, 'timber', F);
  for (const side of SIDES) roughWall(b, 'roomTill', F, side, { inset: (x, y, z) => 0.5 + 0.2 * fbm2(x + z, y, 19, 2), col: till });
  // Boards laid flat from floor to cap, each a little out of true with the next; the steel sets stand before them.
  for (const side of SIDES) {
    const { n } = sideLine(F, side), W = F.T / 24;
    for (let c = 0; c < 24; c++) {
      const y = (c + 0.5) * W, sp = spans(F, side, c * W + 0.02, 0), off = 0.055 + 0.014 * fbm2(c * 1.7, side.length * 3, 23, 1);
      lay(sp.list, () => 2.76, (s0, s1) => {
        const s = (s0 + s1) / 2, size = s1 - s0 - 0.006, x = sp.a[0] + sp.ux * s, z = sp.a[1] + sp.uz * s;
        b.box('limed', Math.abs(sp.ux) > 0.5 ? [size, W - 0.009, 0.035] : [0.035, W - 0.009, size], [x - n[0] * off, y, z - n[1] * off]);
      });
    }
  }
  for (let z = F.z0 + 0.1; z <= F.z1; z += 2.76) {
    for (const s of [-1, 1]) { const x = s > 0 ? F.x1 - 0.03 : F.x0 + 0.03; b.box('darkSteel', [0.16, F.T, 0.03], [x, F.T / 2, z - 0.075]); b.box('darkSteel', [0.16, F.T, 0.03], [x, F.T / 2, z + 0.075]); b.box('darkSteel', [0.03, F.T, 0.14], [x, F.T / 2, z]); b.beam('darkSteel', [x - s * 0.06, F.T - 1.0, z], [x - s * 0.85, F.T - 0.25, z], 0.09, 0.09); }
    const L = F.x1 - F.x0; for (const y of [F.T - 0.02, F.T - 0.24]) b.box('darkSteel', [L, 0.03, 0.18], [(F.x0 + F.x1) / 2, y, z]); b.box('darkSteel', [L, 0.2, 0.03], [(F.x0 + F.x1) / 2, F.T - 0.13, z]);
  }
  for (let x = F.x0 - 0.2; x < F.x1 + 0.2; x += 0.3) b.box('timber', [0.29, 0.05, F.z1 - F.z0 + 0.6], [x + 0.15, F.T + 0.03, (F.z0 + F.z1) / 2]);
  portal(b, 'faceTill', F, plan, till, 'timber');
  spectrumVault(w, h);
  k.pendant(g, 0, 3.3, -0.6, F.T - 0.24);
  k.pendant(g, -5.0, 3.0, 2.6, F.T - 0.24, { intensity: 11, distance: 12 });
  k.pendant(g, 0, 3.3, 7.6, F.T - 0.24, { intensity: 10, distance: 13 });
  return finish(w, h, 'spectrum-vault-shell');
}

/* ======================================================================
   12. THE ELEMENT STORE (site-12, q12-exceptions — Trend Exceptions)
   A cellar of coursed stone dug into the west valley side, flagstones on iron joists for its roof. What stands in it is `lab-rooms.js`.
   ====================================================================== */

function buildElementStore(w, plan) {
  const h = begin(w, 11, 'element-store');
  const { F, g, k, b } = h, r = rng(1207);
  floorSlab(b, 'footing', F);
  // Flags, worn level.
  for (let z = F.z0 - 0.4; z < F.z1 + 0.4; z += 0.9) lay([[F.x0 - 0.4, F.x1 + 0.4]], () => 0.8 + r() * 0.8, (x0, x1) => { const v = 0.8 + r() * 0.35; b.add('cutStone', paint(wornBox(x1 - x0 - 0.01, 0.08, 0.89).translate((x0 + x1) / 2, -0.034, z + 0.45), () => [v, v, v])); }, r() * 0.7);
  for (const side of SIDES) roughWall(b, 'roomTill', F, side, { inset: () => 0.5, col: till, step: 1.2 });
  // Coursed stone, each block dressed a little differently; the joints go back to dark.
  for (const side of SIDES) {
    const { n } = sideLine(F, side), H0 = F.T / 11;
    for (let c = 0; c < 11; c++) {
      const y = (c + 0.5) * H0, sp = spans(F, side, c * H0 + 0.02, 0.2);
      lay(sp.list, () => 0.62 + r() * 0.62, (s0, s1) => {
        const s = (s0 + s1) / 2, deep = 0.34, out = 0.01 + r() * 0.035, v = 0.82 + r() * 0.36;
        const at = [sp.a[0] + sp.ux * s - n[0] * (deep / 2 + out), y, sp.a[1] + sp.uz * s - n[1] * (deep / 2 + out)], size = Math.abs(sp.ux) > 0.5 ? [s1 - s0 - 0.014, H0 - 0.014, deep] : [deep, H0 - 0.014, s1 - s0 - 0.014];
        b.add('cutStone', paint(wornBox(...size).translate(...at), () => [v, v, v * 0.98]));
      }, r() * 0.5);
    }
  }
  for (let z = F.z0 + 0.35; z < F.z1; z += 1.36) { const L = F.x1 - F.x0 + 0.5; for (const y of [F.T - 0.02, F.T - 0.22]) b.box('darkSteel', [L, 0.026, 0.13], [0, y, z]); b.box('darkSteel', [L, 0.19, 0.022], [0, F.T - 0.12, z]); }
  for (let i = 0, x = F.x0 - 0.3; x < F.x1 + 0.2; i++, x += 1.1) for (let z = F.z0 - 0.33; z < F.z1 + 0.3; z += 1.36) { const v = 0.85 + r() * 0.3; b.add('cutStone', paint(wornBox(1.088, 0.1, 1.348).translate(x + 0.55, F.T + 0.05, z + 0.68), () => [v, v, v])); }
  portal(b, 'faceTill', F, plan, till, 'darkSteel');
  elementStore(w, h);
  k.pendant(g, 0, 3.3, -0.6, F.T - 0.24);
  k.pendant(g, -5.0, 3.0, 1.6, F.T - 0.24, { intensity: 11, distance: 12 });
  k.pendant(g, 0, 3.3, 7.6, F.T - 0.24, { intensity: 10, distance: 13 });
  stow(h, 1, 7.2, [['crate', 'lantern'], 'drum']);
  stow(h, -1, 7.3, ['gas', 'gas', ['box', 'toolbox']]);
  return finish(w, h, 'element-store-shell');
}

export const HOST_BUILDERS = {
  'site-1': (w, plan) => buildFlumeCave(w, plan),
  'site-2': (w, plan) => buildMastVault(w, plan),
  'site-3': (w, plan) => buildMeltCave(w, plan),
  'site-4': w => buildDrillHall(w),
  'site-5': (w, plan) => buildRecordsTent(w, plan),
  'site-6': w => buildRecordsAnnexe(w),
  'site-7': (w, plan) => buildNunatakChamber(w, plan),
  'site-8': w => buildErratic(w),
  'site-9': (w, plan) => buildHoleCave(w, plan),
  'site-10': w => buildDome(w),
  'site-11': (w, plan) => buildSpectrumVault(w, plan),
  'site-12': (w, plan) => buildElementStore(w, plan)
};
