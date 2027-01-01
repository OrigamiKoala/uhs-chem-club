/**
 * lodestone/stations.js — The nine hosts: what the Fifth left in each alcove of the canyon, and the bench built into it.
 *
 * A bench on Lodestone stands in an ALCOVE (`canyon-plan.js`): a hollow the water cut under the outside of a bend, roofed by the hard bed that overhangs it, open
 * to the canyon. The alcove is the canyon's (`terrain.js`). The HOST is what stands in it and its bench, as ONE object: so the overlap rule (which exempts a body's
 * own parts) lets the bench be bolted to the thing it belongs to, and the bay contract (`bench-bay.js`) keeps the volume the plate, the instrument, the screens and
 * the camera need empty of it.
 *
 *   1 core store        racks of core trays down both walls, the diamond saw behind the plate, timber cribs propping the lip, the logging desk
 *   2 manganese face    a column drill at the black seam, bins of the seam's ores sorted by colour, a skip on its spur, the compressor
 *   3 seep              a kerbed basin catching the drip from the roof, the leach tank with its stirrer turning, the ammonia and the pumps
 *   4 drum gallery      drums chocked in rows and racked on their sides, a runway beam and hoist with one in its tongs, steel props along the lip
 *   5 chimney           the sample shelves, a hooded lamp-box and white board for judging colour, a scaffold up into the cleft
 *   6 magnetite pocket  the Coil's switchgear and transformer, a test electromagnet, the cable drum, a pillar left standing
 *
 * THE HOST FRAME. Origin on the alcove's floor under the middle of the plate; +z toward the mouth (and the player), +x to the player's right. Machinery stands to the
 * sides (|x| > 2.85), behind the plate (z < -2.05), or above 2.4 m; `verify:bench` measures all of it and `verify:lodestone` measures that no host leaves its alcove.
 * What is bolted INTO the rock is a second group, `walls`: part of the ground, as the rock is.
 *
 * ONLY LAMPS ARE LIT, and nothing here carries lettering.
 *
 * @returns {{ group, walls, bench, benchLocal, colliders, movers }} `colliders` are host-local discs `{ lx, lz, r }` and boxes `{ lx, lz, hw, hd }`. A mover is a child
 *   group with `userData.mover`.
 */

import * as THREE from 'three';
import { buildBayBench } from '../bench-bay.js';
import { HOST_PLAN, hostExtent, toWorld } from './host-plan.js';
import { furnish } from '../olympiad-rooms.js';
import { ALCOVES } from './canyon-plan.js';
import { Works, moving, PI } from './build.js';
import { caged } from './plant.js';
import { furnishLampRoom } from './lamp-room.js';

/* ----------------------------------------------------------------- the bench */

/** The bench: the shared bay bench in the host's skin, in the Fifth's grey steel, its cased instrument for `kind`. */
export function buildLsBench(ctx, { kind = 'vessel', plate = 'LDS-01', skin = 'deck' } = {}) {
  const M = ctx.M;
  const mesh = (geo, mat, x, y, z, rot = null) => { const m = new THREE.Mesh(ctx.own(geo), mat); m.position.set(x, y, z); if (rot) m.rotation.set(...rot); return m; };
  return buildBayBench(ctx, {
    skin, plate, mats: { top: M.benchTop, dark: M.darkSteel, tray: M.timber }, tagStyle: { fg: '#1a1e24', bg: '#cfd4dc' },
    dormant(dormant, { height }) {
      const y0 = height + 0.045, add = (...a) => dormant.add(mesh(...a));
      const housing = mesh(new THREE.BoxGeometry(1.18, 0.6, 0.44), M.case, -0.35, height + 0.345, -0.2);
      housing.castShadow = housing.receiveShadow = ctx.t4;
      dormant.add(housing);
      add(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 22), M.brass, -0.62, height + 0.41, 0.04, [Math.PI / 2, 0, 0]);
      add(new THREE.CircleGeometry(0.12, 22), M.glassDark, -0.62, height + 0.41, 0.062);
      if (kind === 'assay' || kind === 'crusher') {
        add(new THREE.BoxGeometry(0.5, 0.05, 0.24), M.caseDark, 0.66, y0 + 0.025, 0.1);
        [0.5, 0.64, 0.78, 0.92].forEach((x, i) => add(new THREE.BoxGeometry(0.1, 0.06 + i * 0.03, 0.1), M.magnetite, x, y0 + 0.08, 0.1));
      } else if (kind === 'vats' || kind === 'booth') {
        [0.5, 0.7, 0.9].forEach((x, i) => { add(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 14), M.glass, x, y0 + 0.11, 0.1); add(new THREE.CylinderGeometry(0.052, 0.052, 0.12, 14), [M.leach, M.sampleGreen, M.sampleAmber][i], x, y0 + 0.07, 0.1); });
      } else {
        add(new THREE.CylinderGeometry(0.12, 0.12, 0.2, 18), M.darkSteel, 0.62, y0 + 0.1, 0.1);
        add(new THREE.TorusGeometry(0.1, 0.03, 8, 18), M.copper, 0.62, y0 + 0.22, 0.1, [Math.PI / 2, 0, 0]);
        add(new THREE.BoxGeometry(0.24, 0.12, 0.18), M.caseDark, 0.94, y0 + 0.06, 0.12);
      }
    }
  });
}

/* --------------------------------------------------------------- start and finish */

/** An alcove's lamp: hung low under rock, so dimmer and shorter than a canyon lamp. */
const ALCOVE_LAMP = { intensity: 14, distance: 14 };

function start(w, siteId, name) {
  const plan = HOST_PLAN[siteId], al = ALCOVES.find(a => a.id === plan.alcove), ctx = w.ctx, seed = Number(siteId.slice(5)) * 17;
  const g = new THREE.Group(); g.name = name; const walls = new THREE.Group(); walls.name = `${name}-walls`; walls.userData.phys = 'ground'; walls.userData.noMerge = true;
  const bench = buildLsBench(ctx, { kind: plan.kind, plate: plan.plate, skin: plan.skin }); g.add(bench.group);
  const [x0, x1, z0, z1] = hostExtent(plan), floor = w.getTerrainHeight(...plan.pos), F = new Works(ctx, seed), W = new Works(ctx, seed + 5), colliders = [{ lx: 0, lz: 0, hw: 2.4, hd: 0.65 }];
  /** The rock over the floor at (x, z), and how far the rock is from there along (dx, dz), both in the host's frame. */
  const roof = (x, z) => w.probe.roof(...((q) => [q[0], floor + 2, q[1]])(toWorld(plan, x, z)), floor + al.roof) - floor;
  const wall = (x, y, z, dx, dz) => { const a = toWorld(plan, x, z), b = toWorld(plan, x + dx, z + dz); return w.probe.wall(a[0], floor + y, a[1], b[0] - a[0], b[1] - a[1], 9); };
  const h = { M: w.M, ctx, g, walls, F, W, bench, colliders, room: { x0, x1, z0, z1, top: al.roof }, roof, wall, w,
    solid: (lx, lz, hw, hd) => colliders.push({ lx, lz, hw, hd }), round: (lx, lz, r) => colliders.push({ lx, lz, r }),
    /** Hang a lamp from the rock at (x, z), `y` over the floor: a bolted plate, a conduit, an enamelled hood. */
    hang(x, z, y = 3.35, opts = ALCOVE_LAMP) {
      const top = roof(x, z); W.cyl('darkSteel', 0.09, 0.09, 0.3, 12, x, top + 0.1, z); W.tube('darkSteel', [x, y + 0.34, z], [x, top, z], 0.016, 7);
      W.lathe('sheetGreen', [[0.34, 0.10], [0.345, 0.12], [0.24, 0.20], [0.11, 0.26], [0.06, 0.36], [0, 0.38]], x, y, z, 22); W.lathe('paintWhite', [[0.08, 0.24], [0.23, 0.19], [0.335, 0.102]], x, y, z, 22);
      W.lamp(walls, x, y + 0.02, z, { w: 0.12, h: 0.2, ...opts }); const m = walls.children.at(-1); m.userData.lampMount = { kind: 'pendant', anchor: [x, top, z] }; return m;
    } };
  return h;
}
/** The lamp over the plate, and the host handed back. */
const finish = (h, y = 3.35) => {
  h.hang(0, -0.3, y); h.F.finish(h.g, h.g.name); h.W.finish(h.walls, h.walls.name, { phys: 'ground' });
  return { group: h.g, walls: h.walls, bench: h.bench, benchLocal: [0, 0, 0], colliders: h.colliders, movers: [] };
};

/* ------------------------------------------------------------------------ shared pieces */

/** A timber crib from the floor to the rock: square layers of two balks, each layer across the one below, wedged at the top. */
function crib(h, x, z, { size = 1.4, balk = 0.23 } = {}) {
  const { F } = h, top = Math.min(h.room.top, h.roof(x, z) - 0.02), n = Math.floor((top - 0.2) / balk);
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const y = balk / 2 + i * balk, o = (F.r() - 0.5) * 0.05, L = size + F.r() * 0.16, k = F.r() < 0.4 ? 'timberDark' : 'timber'; F.box(k, i % 2 ? L : balk - 0.012, balk - 0.008, i % 2 ? balk - 0.012 : L, x + (i % 2 ? o : s * (size / 2 - balk / 2)), y, z + (i % 2 ? s * (size / 2 - balk / 2) : o), 0, (F.r() - 0.5) * 0.03, 0, 0.014); }
  const y = n * balk; F.box('timberDark', size + 0.3, 0.1, size + 0.3, x, y + 0.05, z); for (let i = 0; i < 4; i++) F.box('timber', 0.22, Math.max(0.03, top - y - 0.11), 0.8, x - 0.45 + i * 0.3, y + 0.1 + (top - y - 0.11) / 2, z + (F.r() - 0.5) * 0.3, 0, (F.r() - 0.5) * 0.2, 0);
  h.round(x, z, size * 0.72);
}
/** A steel prop from the floor to the rock: a screw jack at its foot, a timber head-board against the roof. */
function prop(h, x, z, turn = 0) {
  const { F } = h, top = Math.min(h.room.top + 0.04, h.roof(x, z) - 0.02); F.post('girder', x, z, 0.24, top - 0.24, { h: 0.28, w: 0.24, base: 0.5, cap: 0.42, turn }); F.box('timberDark', 0.7, 0.1, 0.5, x, 0.05, z); F.cyl('castIron', 0.17, 0.2, 0.14, 14, x, 0.17, z);
  F.box('timberDark', 1.5, 0.22, 0.34, x, top - 0.12, z, 0, turn, 0); for (const s of [-1, 1]) F.box('timber', 0.3, 0.06, 0.12, x + s * 0.5 * Math.cos(turn), top - 0.255, z - s * 0.5 * Math.sin(turn), 0, turn, 0.1 * s); h.round(x, z, 0.36);
}
/** Loose ore in a bin: the heap, and lumps of it on top. */
function ore(F, key, x, z, w, d, y, ht, n = 18) { F.heap(key, w * 0.56, d * 0.56, ht, x, y, z, { rings: 6, seg: 16, lump: 0.3, steep: 1.1 }); for (let i = 0; i < n; i++) { const a = F.r() * 6.3, r = Math.sqrt(F.r()) * 0.42, s = 0.06 + F.r() * 0.13; F.chunk(key, s * 1.3, s, s * 1.1, x + Math.cos(a) * w * r, y + ht * (1 - r * 1.7) + s * 0.25, z + Math.sin(a) * d * r, F.r() * 3, { cell: 0.09, chip: 0.03, round: 0.4 }); } }

/* ------------------------------------------------------------------------ 1 */

/** A tray of core, `L` long down z: the wooden box with its divisions, and five sticks in it, broken where the bed changes. */
function coreTray(F, x, y, z, L, turn = 0) {
  F.at(x, y, z, turn, () => {
    F.box('timber', 0.46, 0.012, L, 0, 0.006, 0, 0, 0, 0, 0); for (const s of [-1, 1]) { F.box('timber', 0.014, 0.075, L, s * 0.224, 0.04, 0, 0, 0, 0, 0); F.box('timber', 0.46, 0.075, 0.014, 0, 0.04, s * (L / 2 - 0.007), 0, 0, 0, 0); }
    for (let c = 0; c < 5; c++) { const cx = -0.176 + c * 0.088; if (c) F.box('timberDark', 0.006, 0.05, L - 0.03, cx - 0.044, 0.037, 0, 0, 0, 0, 0); let a = -L / 2 + 0.03; while (a < L / 2 - 0.08) { const len = Math.min(L / 2 - 0.03 - a, 0.12 + F.r() * 0.5); F.tube(F.r() < 0.46 ? 'coreJasper' : 'coreIron', [cx, 0.05, a], [cx, 0.05, a + len - 0.008], 0.037, 9); a += len + (F.r() < 0.12 ? 0.05 : 0); } }
  });
}
export function buildCoreStore(w) {
  const h = start(w, 'site-1', 'core-store'), { F, W, room } = h;
  for (const side of [-1, 1]) {
    const x = side < 0 ? room.x0 + 0.42 : room.x1 - 0.42, a = room.z0 + 0.35, b = 4.1, n = 4, st = (b - a) / n;
    for (let i = 0; i <= n; i++) { for (const dx of [-0.36, 0.36]) { F.angle('girder', [x + dx, 0, a + i * st], [x + dx, 2.85, a + i * st], 0.06, 0.008); F.box('girder', 0.12, 0.012, 0.12, x + dx, 0.006, a + i * st, 0, 0, 0, 0); } if (i < n) for (const [p, q] of [[0.2, 2.7], [2.7, 0.2]]) if (i % 3 === 0) F.beam('girder', [x - side * -0.38, p, a + i * st], [x - side * -0.38, q, a + (i + 1) * st], 0.035, 0.006); }
    [0.18, 0.74, 1.30, 1.86, 2.42].forEach((y, k) => {
      for (const dx of [-0.36, 0.36]) F.angle('girder', [x + dx, y, a], [x + dx, y, b], 0.05, 0.008);
      for (let i = 0; i < n; i++) { F.box('girder', 0.72, 0.03, 0.04, x, y, a + (i + 0.5) * st, 0, 0, 0, 0); for (let t = 0; t < (F.r() < 0.12 && k > 2 ? 1 : 3); t++) coreTray(F, x + side * -0.06 + (F.r() - 0.5) * 0.05, y + 0.03 + t * 0.082, a + (i + 0.5) * st + (F.r() - 0.5) * 0.04, st - 0.14, (F.r() - 0.5) * 0.02 + (F.r() < 0.5 ? PI : 0)); }
    });
    h.solid(x, (a + b) / 2, 0.42, (b - a) / 2);
  }
  // The core saw: a cast bed on its cabinet, the diamond blade in a split guard, the carriage on its ways with a stick clamped in it, the motor and its belt, the water.
  const sx = -0.5, sz = room.z0 + 1.0;
  F.box('plant', 2.3, 0.7, 0.8, sx, 0.42, sz); F.box('castIron', 2.6, 0.1, 0.94, sx, 0.82, sz); F.box('darkSteel', 2.3, 0.07, 0.72, sx, 0.035, sz); for (const x of [-0.75, 0, 0.75]) { F.box('plant', 0.64, 0.5, 0.02, sx + x, 0.42, sz + 0.41); F.cyl('brass', 0.02, 0.02, 0.04, 8, sx + x + 0.24, 0.45, sz + 0.43, PI / 2); }
  for (const z of [-0.3, 0.3]) { F.box('bright', 2.3, 0.05, 0.07, sx, 0.895, sz + z); } F.box('castIron', 0.8, 0.09, 0.78, sx - 0.62, 0.96, sz); F.tube('coreIron', [sx - 1.0, 1.075, sz + 0.12], [sx - 0.18, 1.075, sz + 0.12], 0.045, 14); for (const x of [-0.9, -0.42]) { F.box('darkSteel', 0.09, 0.05, 0.24, sx + x, 1.14, sz + 0.12); F.tube('bright', [sx + x, 1.02, sz + 0.27], [sx + x, 1.24, sz + 0.27], 0.012, 6); F.cyl('darkSteel', 0.04, 0.04, 0.03, 8, sx + x, 1.24, sz + 0.27); }
  F.cyl('bright', 0.44, 0.44, 0.006, 40, sx + 0.35, 1.14, sz + 0.12, PI / 2, 0, 0, 0); F.cyl('darkSteel', 0.12, 0.12, 0.05, 20, sx + 0.35, 1.14, sz + 0.12, PI / 2);
  { const P = []; for (let i = 0; i <= 14; i++) { const a = PI * (0.02 + 0.96 * i / 14); P.push([Math.cos(a) * 0.52, Math.sin(a) * 0.52]); } F.prism('paintYellow', [...P, [-0.52, -0.02], [0.52, -0.02]], 0.16, g => g.translate(sx + 0.35, 1.22, sz + 0.04)); F.tube('bright', [sx + 0.35, 1.72, sz + 0.12], [sx + 0.35, 1.9, sz + 0.12], 0.014, 6); F.path('copper', [[sx + 0.35, 1.76, sz + 0.12], [sx + 0.35, 1.94, sz - 0.1], [sx + 0.95, 1.94, sz - 0.3], [sx + 0.95, 0.9, sz - 0.36]], 0.012, 6); }
  F.motor('castIron', sx + 0.95, 0.87, sz + 0.05, 0.62, 0.17); F.box('paintYellow', 0.12, 0.62, 0.42, sx + 0.56, 1.16, sz + 0.06 - 0.28); F.drum('drumBlue', sx + 1.72, 0, sz + 0.05); F.path('rubber', [[sx + 1.7, 0.86, sz + 0.05], [sx + 1.62, 1.02, sz + 0.02], [sx + 1.4, 0.98, sz - 0.1], [sx + 1.28, 0.9, sz - 0.2]], 0.018, 7);
  h.solid(sx + 0.35, sz, 1.75, 0.5);
  for (const [x, z, t] of [[-3.0, sz + 0.1, 0.1], [2.72, sz - 0.2, -0.1]]) for (let i = 0; i < 6; i++) coreTray(F, x, i * 0.084, z, 1.1, PI / 2 + t + (F.r() - 0.5) * 0.08);
  h.solid(-3.0, sz + 0.1, 0.65, 0.35); h.solid(2.72, sz - 0.2, 0.65, 0.35);
  for (const side of [-1, 1]) crib(h, side * (room.x1 - 1.0), room.z1 - 1.2);
  // The logging desk, its microscope and lantern; a truck of trays not yet shelved.
  F.put('desk', 5.55, 0, 5.05, -PI / 2, { scale: [0.72, 1, 0.8] }); h.solid(5.55, 5.05, 0.5, 0.78);
  F.put('scope', 5.7, 0.788, 4.75, -PI / 2); F.put('lantern', 5.85, 0.788, 5.5, 0.4); coreTray(F, 5.4, 0.79, 5.3, 0.6, 0.05); F.put('stool', 4.72, 0, 5.0, 0.3); h.round(4.72, 5.0, 0.24); F.put('truck', -5.2, 0, 4.85, 2.0); h.round(-5.2, 4.85, 0.42); F.put('toolbox', -6.0, 0, 5.0, 1.4);
  // A runway across the roof with its chain block, for the long trays; rods let into the rock.
  { const y = 3.85, z = 2.9; W.iBeam('girder', [room.x0 + 0.2, y, z], [room.x1 - 0.2, y, z], 0.26, 0.14); for (const x of [-5, -1.7, 1.7, 5]) W.tube('darkSteel', [x, y + 0.1, z], [x, h.roof(x, z) + 0.2, z], 0.02, 7); W.box('paintYellow', 0.3, 0.34, 0.26, -3.6, y - 0.32, z); W.chain('darkSteel', [-3.6, y - 0.5, z], [-3.6, 2.75, z], 0.018); W.hook(-3.6, 2.98, z, 0.42); }
  h.hang(room.x0 + 1.9, 0.6); h.hang(room.x1 - 1.9, 3.7);
  return finish(h);
}

/* ------------------------------------------------------------------------ 2 */

export function buildManganeseFace(w) {
  const h = start(w, 'site-2', 'manganese-face'), { F, W, room } = h;
  // The column: a jack bar from floor to vault, an arm on its collar, the drifter on its feed, the steel in its hole.
  const cx = 4.35, cz = room.z0 + 1.7, vault = Math.min(h.roof(cx, cz) - 0.02, 7.6), ax = cx - 1.25, fy = 1.72, reach = Math.min(2.4, h.wall(ax, fy, cz, 0, -1) + 0.1);
  F.box('timberDark', 0.7, 0.08, 0.7, cx, 0.04, cz); F.cyl('castIron', 0.2, 0.24, 0.12, 16, cx, 0.14, cz); F.cyl('bright', 0.06, 0.06, 0.5, 14, cx, 0.42, cz); F.ring('darkSteel', 0.13, 0.022, cx, 0.5, cz, PI / 2, 0, 18, 7); for (let i = 0; i < 4; i++) F.tube('darkSteel', [cx, 0.5, cz], [cx + Math.cos(i * PI / 2) * 0.3, 0.5, cz + Math.sin(i * PI / 2) * 0.3], 0.014, 6);
  F.cyl('drill', 0.09, 0.09, 4.4, 18, cx, 2.82, cz); W.cyl('drill', 0.09, 0.09, vault - 5.35, 18, cx, 5.02 + (vault - 5.35) / 2, cz); W.cyl('castIron', 0.2, 0.12, 0.12, 14, cx, vault - 0.27, cz); W.box('timberDark', 0.6, 0.2, 0.6, cx, vault - 0.1, cz);
  F.cyl('castIron', 0.16, 0.16, 0.34, 16, cx, 1.55, cz); F.box('darkSteel', 0.1, 0.24, 0.14, cx, 1.55, cz + 0.2); F.beam('drill', [cx - 0.1, 1.55, cz], [ax - 0.12, 1.55, cz], 0.13, 0.16); F.cyl('castIron', 0.14, 0.14, 0.14, 16, ax, 1.6, cz);
  for (const s of [-1, 1]) F.box('drill', 0.05, 0.14, 2.0, ax + s * 0.09, fy, cz - 0.35); for (let z = -1.2; z < 0.65; z += 0.3) F.box('drill', 0.16, 0.03, 0.05, ax, fy - 0.05, cz + z); F.tube('bright', [ax, fy, cz - 1.3], [ax, fy, cz + 0.6], 0.022, 8); F.cyl('castIron', 0.06, 0.06, 0.1, 10, ax, fy, cz + 0.68, PI / 2); F.tube('darkSteel', [ax, fy, cz + 0.72], [ax + 0.17, fy + 0.06, cz + 0.72], 0.012, 6);
  F.box('castIron', 0.22, 0.2, 0.62, ax, fy + 0.2, cz + 0.12); F.cyl('castIron', 0.12, 0.12, 0.5, 18, ax, fy + 0.27, cz + 0.05, PI / 2); F.cyl('steel', 0.08, 0.11, 0.18, 16, ax, fy + 0.27, cz - 0.3, -PI / 2); for (const s of [-1, 1]) F.tube('bright', [ax + s * 0.1, fy + 0.33, cz - 0.24], [ax + s * 0.1, fy + 0.33, cz + 0.38], 0.014, 6);
  F.tube('bright', [ax, fy + 0.27, cz - 0.36], [ax, fy + 0.27, Math.max(room.z0 + 0.02, cz - reach)], 0.019, 8); W.tube('bright', [ax, fy + 0.27, room.z0 + 0.02], [ax, fy + 0.27, cz - reach - 0.4], 0.019, 8);
  // Holes already drilled, ringed with their dust.
  for (let i = 0; i < 9; i++) { const x = -3.6 + (i % 5) * 1.5 + F.r() * 0.3, y = 1.0 + (i > 4 ? 1.1 : 0) + F.r() * 0.25, d = h.wall(x, y, -2.4, 0, -1); W.cyl('rubber', 0.036, 0.036, 0.1, 10, x, y, -2.4 - d + 0.02, PI / 2); }
  // The hose, slack along the floor to the air receiver, and the compressor that fills it.
  F.path('rubber', [[ax + 0.1, fy + 0.3, cz + 0.42], [ax + 0.4, 1.5, cz + 0.75], [ax + 0.7, 0.7, cz + 0.8], [ax + 0.95, 0.12, cz + 0.9], [cx + 0.1, 0.05, cz + 1.2], [cx + 0.55, 0.05, cz + 1.9], [5.0, 0.3, cz + 2.4], [5.0, 0.5, cz + 2.55]], 0.03, 9);
  F.at(5.02, 0, cz + 3.0, 0, () => { F.cyl('plant', 0.36, 0.36, 1.35, 24, 0, 0.93, 0); F.lathe('plant', [[0.36, 1.6], [0.33, 1.68], [0.2, 1.75], [0, 1.78]], 0, 0, 0, 24); for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5; F.box('darkSteel', 0.07, 0.34, 0.07, Math.cos(a) * 0.3, 0.17, Math.sin(a) * 0.3); } F.valve(0, 1.72, 0, 0.05); F.gauge(-0.1, 1.45, 0.37); }); h.round(5.02, cz + 3.0, 0.42);
  F.put('comp', 4.95, 0, 2.35, 0); h.solid(4.95, 2.35, 0.36, 0.9); F.path('rubber', [[5.0, 0.4, 1.5], [5.05, 0.12, 1.2], [5.0, 0.3, cz + 3.35]], 0.03, 8);
  h.solid(cx - 0.7, cz - 0.1, 1.0, 1.3);
  // Three ore bins down the left wall: boards on posts, the ore heaped in each.
  const bx = room.x0 + 0.72;
  [['orePink', 0], ['oreBrown', 1], ['oreBlack', 2]].forEach(([key, i]) => {
    const z = room.z0 + 1.0 + i * 2.0;
    for (const sz of [-1, 1]) { for (const sx of [-1, 1]) F.box('timberDark', 0.12, sx < 0 ? 1.15 : 0.85, 0.12, bx + sx * 0.56, sx < 0 ? 0.575 : 0.425, z + sz * 0.86); for (let k = 0; k < 4; k++) F.box('timber', 1.1, 0.18, 0.04, bx, 0.12 + k * 0.19, z + sz * 0.8, 0, 0, (F.r() - 0.5) * 0.015); }
    for (let k = 0; k < 5; k++) F.box('timber', 0.04, 0.18, 1.62, bx - 0.5, 0.12 + k * 0.19, z); for (let k = 0; k < 3; k++) F.box('timber', 0.04, 0.17, 1.62, bx + 0.5, 0.12 + k * 0.185, z, (F.r() - 0.5) * 0.02, 0, 0);
    ore(F, key, bx - 0.05, z, 0.92, 1.5, 0.05, 0.72, 34); h.solid(bx, z, 0.62, 0.93);
  });
  // The spur: a skip half filled, by the bins; tools against the last.
  F.at(-4.55, 0, 0, 0, () => { F.track([0, 0, 2.6], [0, 0, 6.6]); F.at(0, 0, 4.5, 0, () => F.skip({ ore: 'oreBlack' })); F.box('timberDark', 1.0, 0.24, 0.24, 0, 0.32, 2.72); }); h.solid(-4.55, 4.6, 0.75, 2.0);
  F.put('sledge', -3.72, 0, 1.9, 0.3, { tilt: [0, 0.12] }); F.put('case', 4.75, 0, 4.4, PI / 2); F.put('case', 4.78, 0.3, 4.4, PI / 2 + 0.05); h.solid(4.75, 4.4, 0.5, 0.92);
  // A lamp on a tripod at the face, and the props that hold the lip.
  { const x = 3.6, z = 6.2; for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2 + 0.3; F.tube('darkSteel', [x + Math.cos(a) * 0.5, 0, z + Math.sin(a) * 0.5], [x, 1.7, z], 0.02, 8); } F.tube('bright', [x, 1.6, z], [x, 2.5, z], 0.02, 8); F.turned(x, 2.62, z, -0.2, PI, 0, () => { F.box('ironBox', 0.5, 0.4, 0.18, 0, 0, 0); F.box('lantern', 0.42, 0.32, 0.02, 0, 0, 0.1, 0, 0, 0, 0); for (let i = -2; i <= 2; i++) F.box('darkSteel', 0.01, 0.36, 0.02, i * 0.09, 0, 0.12, 0, 0, 0, 0); }); F.lamp(h.g, x, 2.6, z - 0.5, { intensity: 9, distance: 12, glass: false }); h.round(x, z, 0.5); }
  for (const x of [room.x0 + 1.3, room.x1 - 1.0]) prop(h, x, room.z1 - 0.6);
  h.hang(room.x0 + 1.9, 3.0, 3.4);
  return finish(h);
}

/* ------------------------------------------------------------------------ 3 */

export function buildSeep(w) {
  const h = start(w, 'site-3', 'seep'), { F, W, room, ctx } = h;
  // The basin: a cast kerb, scaled where the water has stood, the water level inside it.
  const x0 = room.x0, x1 = -3.1, z0 = room.z0 + 0.2, z1 = 5.2, rim = 0.44, t = 0.24, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  F.box('concrete', x1 - x0, rim, t, mx, rim / 2, z0 + t / 2, 0, 0, 0, 0.03); F.box('concrete', x1 - x0, rim, t, mx, rim / 2, z1 - t / 2, 0, 0, 0, 0.03); for (const x of [x1 - t / 2, x0 + t / 2]) F.box('concrete', t, rim, z1 - z0 - 2 * t, x, rim / 2, mz, 0, 0, 0, 0.03); F.box('water', x1 - x0 - 2 * t, 0.04, z1 - z0 - 2 * t, mx, 0.31, mz, 0, 0, 0, 0);
  for (let i = 0; i < 9; i++) { const s = 0.2 + F.r() * 0.35; F.put(F.r() < 0.5 ? 'rd' : 'ra', x0 + 0.5 + F.r() * 1.6, 0.12, z0 + 0.6 + F.r() * (z1 - z0 - 1.2), F.r() * 6, { scale: s }); }
  h.solid(mx, mz, (x1 - x0) / 2, (z1 - z0) / 2);
  // The drip off the bedding plane, and a copper gutter wedged under the best of it.
  const drops = new THREE.Group(); drops.name = 'seep-drops'; drops.userData.noMerge = true; drops.userData.phys = 'ambient'; const geo = ctx.own(new THREE.SphereGeometry(0.02, 6, 5)); geo.scale(1, 1.7, 1);
  const fall = [0, 1, 2, 3, 4, 5, 6].map(i => { const x = x0 + 0.7 + (i % 4) * 0.55, z = z0 + 1.0 + i * 1.1, d = new THREE.Mesh(geo, h.M.water); d.position.set(x, 1, z); d.userData.phys = 'ambient'; d.userData.noMerge = true; drops.add(d); return { d, top: Math.min(5.3, h.roof(x, z)), phase: i * 0.37 }; });
  drops.userData.mover = { move: (o, tt) => { for (const { d, top, phase } of fall) { const s = (tt * 0.8 + phase) % 1.9, y = top - 4.9 * s * s; d.position.y = Math.max(0.3, y); d.visible = y > 0.32; } } }; h.g.add(drops);
  W.loft('copper', [[[-0.13, 0.1], [-0.08, 0], [0.08, 0], [0.13, 0.1]].map(p => [x0 + 1.2 + p[0], 2.75 + p[1], z0 + 0.5]), [[-0.13, 0.1], [-0.08, 0], [0.08, 0], [0.13, 0.1]].map(p => [x0 + 1.2 + p[0], 2.45 + p[1], z1 - 0.7])], { toward: [0, 1, 0] }); W.loft('copper', [[[-0.13, 0.095], [-0.08, -0.006], [0.08, -0.006], [0.13, 0.095]].map(p => [x0 + 1.2 + p[0], 2.75 + p[1], z0 + 0.5]), [[-0.13, 0.095], [-0.08, -0.006], [0.08, -0.006], [0.13, 0.095]].map(p => [x0 + 1.2 + p[0], 2.45 + p[1], z1 - 0.7])], { toward: [0, -1, 0] });
  for (const [z, y] of [[z0 + 1.4, 2.7], [z1 - 1.8, 2.52]]) W.beam('darkSteel', [x0 - 1.2, y - 0.03, z], [x0 + 1.4, y - 0.03, z], 0.05, 0.05);
  // The leach tank: riveted plate on timber sleepers, its liquor level inside, the stirrer on a bridge over it.
  const tx0 = 3.15, tx1 = room.x1 - 0.1, tz0 = room.z0 + 0.15, tz1 = -0.95, top = 1.25, cx = (tx0 + tx1) / 2, cz = (tz0 + tz1) / 2, L = tx1 - tx0, D = tz1 - tz0;
  for (let i = 0; i < 4; i++) F.box('timberDark', L + 0.05, 0.14, 0.2, cx, 0.07, tz0 + 0.3 + i * (D - 0.6) / 3); F.box('rusted', L, 0.03, D, cx, 0.155, cz); for (const [sx, sz, x, z] of [[L, 0.02, cx, tz0], [L, 0.02, cx, tz1], [0.02, D, tx0, cz], [0.02, D, tx1, cz]]) F.box('plant', sx, top - 0.17, sz, x, 0.17 + (top - 0.17) / 2, z, 0, 0, 0, 0);
  for (const z of [tz0, tz1]) { F.beam('darkSteel', [tx0 - 0.03, top, z], [tx1 + 0.03, top, z], 0.09, 0.07); F.rivets('plant', [tx0 + 0.08, top - 0.12, z + 0.012], [tx1 - 0.08, top - 0.12, z + 0.012], [0, 0, 1], { step: 0.11 }); F.rivets('plant', [tx0 + 0.08, 0.24, z + 0.012], [tx1 - 0.08, 0.24, z + 0.012], [0, 0, 1], { step: 0.11 }); } for (const x of [tx0, tx1]) { F.beam('darkSteel', [x, top, tz0], [x, top, tz1], 0.09, 0.07); F.rivets('plant', [x - 0.012, top - 0.12, tz0 + 0.1], [x - 0.012, top - 0.12, tz1 - 0.1], [-1, 0, 0], { step: 0.11 }); } for (let i = 0; i <= 3; i++) F.box('plant', 0.06, top - 0.24, 0.05, tx0 + 0.04 + i * (L - 0.08) / 3, 0.18 + (top - 0.24) / 2, tz1 + 0.03);
  F.box('leach', L - 0.05, 0.03, D - 0.05, cx, 0.98, cz, 0, 0, 0, 0); for (const x of [-0.24, 0.24]) F.iBeam('girder', [cx + x, top + 0.12, tz0 - 0.02], [cx + x, top + 0.12, tz1 + 0.02], 0.16, 0.09); F.box('castIron', 0.6, 0.05, 0.5, cx, top + 0.225, cz); F.cyl('castIron', 0.17, 0.2, 0.3, 18, cx, top + 0.4, cz); F.turned(cx, top + 0.55, cz, 0, 0, PI / 2, () => F.at(0, 0, 0, 0, () => F.motor('plant', 0.3, -0.2, 0, 0.5, 0.14)));
  const stir = moving(ctx, 'stirrer', q => { q.tube('bright', [0, 0.32, 0], [0, 1.25, 0], 0.028, 10); q.cyl('bright', 0.07, 0.07, 0.1, 14, 0, 1.2, 0); for (let i = 0; i < 4; i++) q.turned(0, 0.98, 0, 0, i * PI / 2, 0, () => q.box('bright', 0.55, 0.12, 0.012, 0.32, 0, 0, 0.6, 0, 0, 0)); }, { move: (o, tt) => { o.rotation.y = tt * 1.6; } }); stir.position.set(cx, 0.02, cz); h.g.add(stir);
  h.solid(cx, cz, L / 2 + 0.03, D / 2 + 0.05);
  // The ammonia: a drum on its side in a cradle, the can under its tap; the pump that lifts the liquor, its valves and its gauge.
  { const x = room.x1 - 0.95, z = 1.5; for (const s of [-1, 1]) { F.box('timber', 0.16, 0.3, 0.78, x + s * 0.28, 0.15, z); for (const q of [-1, 1]) F.box('timber', 0.16, 0.2, 0.14, x + s * 0.28, 0.4, z + q * 0.3, q * 0.6, 0, 0); } F.drum('drumGreen', x, 0.3, z, { lying: true }); F.tube('brass', [x - 0.42, 0.42, z], [x - 0.58, 0.42, z], 0.022, 8); F.tube('brass', [x - 0.55, 0.42, z], [x - 0.55, 0.34, z], 0.018, 8); F.box('brass', 0.02, 0.07, 0.05, x - 0.52, 0.47, z); F.put('can', x - 0.62, 0, z + 0.02, 0.4, { scale: 0.7 }); h.solid(x - 0.1, z, 0.68, 0.45); }
  F.put('gas', room.x1 - 0.45, 0, 2.6, 0.3); F.put('gas', room.x1 - 0.5, 0, 3.1, 1.4); h.solid(room.x1 - 0.5, 2.85, 0.3, 0.5);
  F.at(room.x1 - 0.9, 0, 4.2, -PI / 2, () => { F.box('concrete', 1.5, 0.14, 0.7, 0, 0.07, 0); F.motor('plant', 0.32, 0.14, 0, 0.62, 0.17); F.turned(-0.32, 0.38, 0, 0, 0, PI / 2, () => { F.cyl('castIron', 0.24, 0.24, 0.14, 22, 0, 0, 0); F.cyl('castIron', 0.12, 0.12, 0.26, 16, 0, 0.1, 0); }); F.tube('castIron', [-0.32, 0.38, 0.2], [-0.32, 0.98, 0.2], 0.065, 12); F.pipe('copper', [[-0.32, 0.98, 0.2], [-0.32, 1.5, 0.2], [-0.32, 1.5, -0.34], [-0.32, 2.7, -0.34]], 0.05, { every: 0.9 }); F.valve(-0.32, 1.22, 0.2, 0.05); F.gauge(-0.32, 0.86, 0.29); }); h.solid(room.x1 - 0.9, 4.2, 0.42, 0.82);
  // The liquor's line along the wall, over a walker's head, and back down to the tank.
  { const x = room.x1 - 0.56, y = 2.7; W.pipe('copper', [[x, y, 3.88], [x, y, cz], [cx + 0.5, y, cz], [cx + 0.5, top + 0.1, cz + 0.4]].map((p, i) => (i === 3 ? [cx + 0.5, 1.5, cz] : p)), 0.05, { every: 1.4 }); W.pipe('plant', [[x + 0.25, y + 0.35, room.z1 - 0.1], [x + 0.25, y + 0.35, room.z0 + 0.1]], 0.09, { every: 2.2 }); for (const z of [-3, 0, 3, 6]) W.beam('darkSteel', [x - 0.12, y - 0.09, z], [x + 1.6, y - 0.09, z], 0.05, 0.06); }
  F.put('toolbox', -3.7, 0, 6.2, 0.8); F.put('crateb', 5.2, 0, 6.2, 0.2); h.solid(5.2, 6.2, 0.35, 0.65); F.put('sack', -4.7, 0, 6.6, 0.4); F.put('sack', -4.62, 0.17, 6.62, 0.7);
  h.hang(mx + 0.2, z0 + 3.2, 3.5); h.hang(4.0, 3.4, 3.5);
  return finish(h);
}

/* ------------------------------------------------------------------------ 4 */

export function buildDrumGallery(w) {
  const h = start(w, 'site-4', 'drum-gallery'), { F, W, room } = h, COATS = ['drumBlue', 'drumBlue', 'drumGreen', 'drumRed'];
  // Right: rows standing on chocks, the rows nearest the aisle stacked two high on boards.
  const stand = (xa, xb, za, rows, shift) => {
    const cols = Math.floor((xb - xa) / 0.66);
    for (let r = 0; r < rows; r++) {
      const z = za + r * 0.68; for (const q of [-0.18, 0.18]) F.box('timberDark', xb - xa + 0.06, 0.09, 0.1, (xa + xb) / 2, 0.045, z + q);
      for (let c = 0; c < cols; c++) { const x = xa + 0.33 + c * (xb - xa - 0.66) / Math.max(1, cols - 1), up = r > 0 && (c + shift) % 5 !== 2; F.drum(F.r() < 0.1 ? 'rusted' : COATS[(r + shift) % 4], x + (F.r() - 0.5) * 0.03, 0.09, z, { turn: F.r() * 6 }); if (up) { F.box('timber', 0.6, 0.03, 0.14, x, 0.985, z - 0.15); F.box('timber', 0.6, 0.03, 0.14, x, 0.985, z + 0.15); F.drum(COATS[(r + shift + (F.r() < 0.2 ? 1 : 0)) % 4], x + (F.r() - 0.5) * 0.04, 1.0, z + (F.r() - 0.5) * 0.03, { turn: F.r() * 6 }); } }
    }
    h.solid((xa + xb) / 2, za + (rows - 1) * 0.34, (xb - xa) / 2 + 0.04, (rows - 1) * 0.34 + 0.34);
  };
  stand(3.25, room.x1 - 0.35, room.z0 + 0.6, 9, 2);
  stand(-5.4, -3.2, room.z0 + 0.6, 6, 0);
  // Left: a rack of them on their sides, three high, each with its bung to the aisle, a drip tray under.
  { const xa = room.x0 + 0.3, za = room.z0 + 0.3, n = 8, st = 0.74; for (const x of [xa + 0.1, xa + 1.05]) for (let i = 0; i <= n; i += 2) F.iBeam('girder', [x, 0, za + i * st], [x, 2.55, za + i * st], 0.1, 0.08); for (let k = 0; k < 3; k++) { const y = 0.36 + k * 0.78; for (const x of [xa + 0.1, xa + 1.05]) F.angle('girder', [x, y, za], [x, y, za + n * st], 0.07, 0.01); for (let i = 0; i < n; i++) { if (F.r() < 0.1 && k === 2) continue; F.drum(COATS[(i + k * 3) % 4], xa + 0.58, y + 0.02, za + (i + 0.5) * st, { lying: true }); for (const s of [-1, 1]) F.box('timber', 0.95, 0.06, 0.07, xa + 0.58, y + 0.045, za + (i + 0.5) * st + s * 0.24); F.tube('brass', [xa + 1.03, y + 0.12, za + (i + 0.5) * st], [xa + 1.16, y + 0.12, za + (i + 0.5) * st], 0.016, 6); } } F.box('sheet', 0.42, 0.05, n * st, xa + 1.26, 0.05, za + n * st / 2); h.solid(xa + 0.62, za + n * st / 2, 0.68, n * st / 2 + 0.06); }
  // The runway along the back, hung from the roof, and a drum in the hoist's tongs.
  const bz = room.z0 + 1.35, by = 3.75;
  W.iBeam('girder', [room.x0 + 0.25, by, bz], [room.x1 - 0.25, by, bz], 0.3, 0.16); for (let x = room.x0 + 1.2; x < room.x1 - 0.6; x += 2.9) { W.box('darkSteel', 0.24, 0.03, 0.2, x, by + 0.165, bz); for (const s of [-1, 1]) W.tube('darkSteel', [x, by + 0.16, bz + s * 0.07], [x, h.roof(x, bz) + 0.25, bz + s * 0.07], 0.016, 6); }
  { const x = -2.2; for (const s of [-1, 1]) { W.box('paintYellow', 0.34, 0.26, 0.03, x, by - 0.16, bz + s * 0.12); for (const q of [-0.1, 0.1]) W.cyl('castIron', 0.05, 0.05, 0.04, 12, x + q, by - 0.1, bz + s * 0.07, PI / 2); } W.motor('paintYellow', x, by - 0.66, bz, 0.7, 0.16); W.chain('darkSteel', [x, by - 0.62, bz], [x, 2.02, bz], 0.02); W.path('rubber', [[x + 0.3, by - 0.4, bz + 0.1], [x + 0.32, 2.6, bz + 0.2], [x + 0.32, 1.5, bz + 0.2]], 0.012, 5); W.box('paintYellow', 0.09, 0.22, 0.06, x + 0.32, 1.42, bz + 0.2);
    for (const s of [-1, 1]) { F.beam('darkSteel', [x, 2.0, bz], [x + s * 0.33, 1.66, bz], 0.05, 0.03); F.beam('darkSteel', [x + s * 0.33, 1.66, bz], [x + s * 0.27, 1.38, bz], 0.05, 0.03); } F.drum('drumBlue', x, 0.62, bz); }
  // The scale, a hand truck, and the props along the lip with their head-boards.
  F.box('castIron', 0.95, 0.12, 0.85, 1.2, 0.06, bz); F.box('steel', 0.86, 0.03, 0.76, 1.2, 0.135, bz, 0, 0, 0, 0); F.post('castIron', 1.2, bz - 0.5, 0, 1.45, { h: 0.12, w: 0.12, base: 0.3 }); F.box('castIron', 0.9, 0.08, 0.05, 1.2, 1.42, bz - 0.45); F.box('brass', 0.07, 0.12, 0.09, 1.0, 1.42, bz - 0.45); F.drum('drumRed', 1.2, 0.15, bz);
  h.solid(1.2, bz - 0.1, 0.52, 0.62); h.solid(-2.2, bz, 0.4, 0.4);
  F.put('truck', -3.9, 0, 2.3, 0.4); h.round(-3.9, 2.3, 0.42); F.put('crate', 5.0, 0, 3.6, 0.1); F.put('crate', 5.1, 0.342, 3.62, 0.2); h.solid(5.05, 3.6, 0.45, 0.25);
  for (const x of [room.x0 + 1.4, room.x1 - 1.4, -4.4, 4.4]) prop(h, x, room.z1 - 0.7);
  h.hang(-5.6, -0.2, 3.3); h.hang(5.6, -0.2, 3.3); h.hang(-2.4, 4.6, 3.3);
  return finish(h, 3.3);
}

/* ------------------------------------------------------------------------ 5 */

/** A stoppered bottle of coloured solution: the liquor and, over it, the glass's shoulder. */
function bottle(F, liq, x, y, z, s = 1, full = 0.7) { F.cyl(liq, 0.062 * s, 0.062 * s, 0.24 * s * full, 14, x, y + 0.012 + 0.12 * s * full, z, 0, 0, 0, 0.005); F.lathe('glass', [[0, 0.002], [0.07, 0.002], [0.072, 0.02], [0.072, 0.22], [0.055, 0.26], [0.026, 0.285], [0.026, 0.33]].map(p => [p[0] * s, p[1] * s]), x, y, z, 14); F.lathe('darkSteel', [[0.024, 0.31], [0.034, 0.335], [0.034, 0.36], [0, 0.375]].map(p => [p[0] * s, p[1] * s]), x, y, z, 10); }
export function buildChimney(w) {
  const h = start(w, 'site-5', 'chimney'), { F, W, room } = h, LIQ = ['leach', 'sampleGreen', 'sampleViolet', 'sampleAmber', 'sampleClear', 'samplePink'];
  // The sample shelves down the left wall: three boards on iron standards, the bottles in rows of one colour going to the next.
  { const x = room.x0 + 0.34, a = -3.6, b = 1.9; for (let z = a; z <= b + 0.01; z += (b - a) / 3) for (const dx of [-0.2, 0.2]) F.angle('darkSteel', [x + dx, 0, z], [x + dx, 2.25, z], 0.04, 0.006); [0.45, 1.0, 1.55, 2.1].forEach((y, k) => { F.box('timber', 0.46, 0.035, b - a + 0.1, x, y, (a + b) / 2); F.box('darkSteel', 0.012, 0.05, b - a, x + 0.22, y + 0.07, (a + b) / 2, 0, 0, 0, 0); for (let i = 0; i < 26; i++) { const z = a + 0.14 + i * (b - a - 0.28) / 25; if (F.r() < 0.1) continue; bottle(F, LIQ[(Math.floor(i / 4.4) + k * 2) % 6], x + 0.1 - (F.r() < 0.35 ? 0.17 : 0), y + 0.018, z, k === 0 ? 1.25 : 0.82 + F.r() * 0.2, 0.45 + F.r() * 0.45); } }); h.solid(x, (a + b) / 2, 0.3, (b - a) / 2 + 0.06); }
  // The lamp-box: a hooded steel box on legs, a lamp inside it, a white board behind for judging colour against, a rack of tubes before it.
  const lx = room.x1 - 0.95, lz = -0.3;
  F.at(lx, 0, lz, -PI / 2, () => {
    for (const x of [-0.62, 0.62]) for (const z of [-0.3, 0.3]) F.box('darkSteel', 0.05, 1.0, 0.05, x, 0.5, z); F.box('timber', 1.4, 0.05, 0.76, 0, 1.025, 0); F.box('darkSteel', 1.3, 0.04, 0.6, 0, 0.28, 0);
    F.box('sheetGreen', 1.2, 0.74, 0.02, 0, 1.42, -0.32, 0, 0, 0, 0); for (const s of [-1, 1]) F.prism('sheetGreen', [[-0.33, 0], [0.12, 0], [0.30, 0.74], [-0.33, 0.74]], 0.02, g => { g.rotateY(-PI / 2); g.translate(s * 0.6 + 0.01, 1.05, 0); }); F.box('sheetGreen', 1.22, 0.02, 0.66, 0, 1.80, -0.01, 0, 0, 0, 0); F.box('paintWhite', 1.1, 0.62, 0.012, 0, 1.38, -0.295, 0, 0, 0, 0); F.box('darkSteel', 1.2, 0.09, 0.02, 0, 1.75, 0.30, 0, 0, 0, 0);
    F.box('timber', 0.7, 0.03, 0.1, 0, 1.2, -0.05); F.box('timber', 0.7, 0.03, 0.1, 0, 1.075, -0.05); for (const s of [-1, 1]) F.box('timber', 0.03, 0.16, 0.1, s * 0.34, 1.13, -0.05); for (let i = 0; i < 6; i++) { const x = -0.26 + i * 0.104; F.cyl(LIQ[i], 0.016, 0.016, 0.13, 10, x, 1.16, -0.05); F.tube('glass', [x, 1.09, -0.05], [x, 1.33, -0.05], 0.02, 10); }
    F.lamp(h.g, 0, 1.70, -0.02, { intensity: 4, distance: 6, w: 0.09, h: 0.07 });
  }); h.solid(lx, lz, 0.42, 0.74);
  F.put('scope', room.x1 - 0.6, 0.8, 2.35, -PI / 2); F.at(room.x1 - 0.62, 0, 2.3, 0, () => { for (const x of [-0.35, 0.35]) for (const z of [-0.6, 0.6]) F.box('timberDark', 0.07, 0.76, 0.07, x, 0.38, z); F.box('timber', 0.84, 0.05, 1.4, 0, 0.775, 0); F.box('timberDark', 0.7, 0.04, 1.2, 0, 0.2, 0); for (let i = 0; i < 5; i++) bottle(F, LIQ[(i * 2 + 1) % 6], -0.22 + (i % 2) * 0.12, 0.8, -0.5 + i * 0.13, 0.9); for (let i = 0; i < 4; i++) bottle(F, LIQ[i], (i % 2) * 0.2 - 0.1, 0.22, -0.4 + i * 0.22, 1.3); }); h.solid(room.x1 - 0.62, 2.3, 0.44, 0.72); F.put('stool', 4.0, 0, 2.0, 1); h.round(4.0, 2.0, 0.22);
  // The scaffold behind the plate, up into the cleft: tube and clip, two decks of boards, a ladder, a bucket on a line over a pulley.
  { const xa = -1.9, xb = 1.5, za = room.z0 + 0.15, zb = room.z0 + 1.45, H = 7.2, xs = [xa, (xa + xb) / 2, xb]; for (const x of xs) for (const z of [za, zb]) { F.box('timberDark', 0.24, 0.05, 0.24, x, 0.025, z); F.box('darkSteel', 0.14, 0.012, 0.14, x, 0.056, z, 0, 0, 0, 0); F.tube('steel', [x, 0.05, z], [x, H, z], 0.026, 9); } for (const y of [0.3, 2.45, 4.55, 6.6]) { for (const z of [za, zb]) F.tube('steel', [xa - 0.2, y, z + 0.05], [xb + 0.2, y, z + 0.05], 0.024, 8); for (const x of xs) { F.tube('steel', [x + 0.05, y + 0.05, za - 0.02], [x + 0.05, y + 0.05, zb + 0.15], 0.024, 8); for (const z of [za, zb]) F.box('castIron', 0.09, 0.09, 0.1, x + 0.02, y + 0.02, z + 0.03); } } for (const [y, z] of [[0.3, zb], [2.45, za], [4.55, zb]]) F.tube('steel', [xa, y, z - 0.05], [xb, y + 2.1, z - 0.05], 0.022, 8);
    for (const y of [2.53, 4.63]) { for (let i = 0; i < 5; i++) F.box('timber', xb - xa + 0.3 + F.r() * 0.2, 0.04, 0.22, (xa + xb) / 2 + (F.r() - 0.5) * 0.1, y + 0.02, za + 0.14 + i * 0.245, 0, (F.r() - 0.5) * 0.01, 0); F.tube('steel', [xa, y + 1.0, zb], [xb, y + 1.0, zb], 0.022, 8); } F.ladder('timber', [xb + 0.45, 0.02, zb - 0.1], [xb + 0.38, 5.5, za + 0.4], 0.4, 0.024); F.tube('steel', [xa - 0.1, 6.9, za + 0.3], [xa - 1.1, 6.9, za + 0.3], 0.026, 8); F.wheel('castIron', 0.11, 0.04, xa - 0.95, 6.76, za + 0.3, { spokes: 4, rim: 0.03, axis: 'z' }); F.tube('rope', [xa - 0.84, 6.76, za + 0.3], [xa - 0.84, 1.1, za + 0.3], 0.011, 5); F.tube('rope', [xa - 1.06, 6.76, za + 0.3], [xa - 0.1, 0.9, za + 0.3], 0.011, 5); F.lathe('rusted', [[0, 0], [0.12, 0], [0.16, 0.28], [0.15, 0.28], [0.115, 0.02], [0, 0.02]], xa - 0.84, 0.72, za + 0.3, 16); F.ring('darkSteel', 0.15, 0.007, xa - 0.84, 1.0, za + 0.3, 0, 0, 16, 5);
    bottle(F, 'sampleGreen', xa + 0.5, 2.57, zb - 0.3, 1); bottle(F, 'leach', xa + 0.68, 2.57, zb - 0.26, 1); F.put('toolbox', 0.9, 2.57, zb - 0.35, 0.2); h.solid(-0.35, (za + zb) / 2, 2.4, 0.72); }
  // Blocks fallen from the cleft, in the corners.
  for (const [x, z, s, n] of [[-3.7, room.z0 + 0.8, 0.52, 'rb'], [-4.9, room.z0 + 0.6, 0.4, 'rg'], [3.75, room.z0 + 0.9, 0.55, 'rc'], [4.8, room.z0 + 0.55, 0.5, 'ra'], [2.9, room.z0 + 0.4, 0.55, 'rd']]) { F.put(n, x, -0.05, z, x * 2.1, { scale: s }); h.round(x, z, s * (n === 'rd' || n === 'rg' ? 1.0 : 1.55)); }
  // A lamp on the wall by the stains, and the ones that hang.
  { const y = 4.3, x = -4.2, d = h.wall(x, y, -1.5, 0, -1), z = -1.5 - d; W.box('darkSteel', 0.24, 0.34, 0.4, x, y + 0.36, z); W.beam('darkSteel', [x, y + 0.4, z], [x, y + 0.4, z + 0.9], 0.05, 0.05); caged(W, h.walls, x, y, z + 0.9, { intensity: 9, distance: 12 }); h.walls.children.at(-1).userData.lampMount = { kind: 'bracket', anchor: [x, y + 0.4, z], arm: [0, 0.9] }; }
  h.hang(room.x0 + 1.9, 3.4, 3.5); h.hang(room.x1 - 2.0, 4.6, 3.5);
  return finish(h, 3.5);
}

/* ------------------------------------------------------------------------ 6 */

/** A stack of porcelain sheds on a stem, standing on (x, y, z), `h` high. */
export const insulator = (F, x, y, z, h, r = 0.09, key = 'sash') => { const n = Math.max(2, Math.round(h / 0.09)), P = [[r * 0.5, 0]]; for (let i = 0; i < n; i++) { const a = h * i / n; P.push([r * 0.5, a + h / n * 0.25], [r, a + h / n * 0.45], [r * 0.95, a + h / n * 0.6], [r * 0.5, a + h / n * 0.8]); } P.push([r * 0.4, h], [0, h]); return F.lathe(key, P, x, y, z, 14); };
/** A coil of copper round an axis along x: its turns, on a former with two flanges. */
export function coil(F, x, y, z, r0, r1, L, turns, axis = 'x') { return F.turned(x, y, z, 0, axis === 'z' ? PI / 2 : 0, 0, () => F.turned(0, 0, 0, 0, 0, axis === 'y' ? 0 : PI / 2, () => { for (const s of [-1, 1]) F.lathe('caseDark', [[r0, s * L / 2 - 0.012], [r1 + 0.04, s * L / 2 - 0.012], [r1 + 0.04, s * L / 2 + 0.012], [r0, s * L / 2 + 0.012], [r0, s * L / 2 - 0.012]], 0, 0, 0, 30); const P = [], n = turns * 6; for (let i = 0; i <= n; i++) { const t = i / 6; P.push([r1 - 0.014 + Math.sin(t * PI * 2) * 0.014, -L / 2 + 0.014 + (L - 0.028) * i / n]); } F.lathe('copper', P, 0, 0, 0, 30); })); }
export function buildMagnetitePocket(w) {
  const h = start(w, 'site-6', 'magnetite-pocket'), { F, W, room } = h;
  // The pillar: rock, left when the pocket was cut back; it stands to the roof.
  const px = room.x1 - 1.35, pz = room.z0 + 1.35, pt = Math.min(room.top + 0.03, h.roof(px, pz)); { let y = -0.05; while (y < pt - 0.02) { const t = Math.min(pt - y, 0.35 + F.r() * 0.75), k = 1 + 0.16 * Math.cos((y / pt) * PI * 2); F.chunk('block', 1.75 * k + F.r() * 0.25, t + 0.03, 1.75 * k + F.r() * 0.25, px + (F.r() - 0.5) * 0.12, y + t / 2, pz + (F.r() - 0.5) * 0.12, (F.r() - 0.5) * 0.3, { cell: 0.35, chip: 0.08, round: 0.14, wear: 0.03 }); y += t; } } h.solid(px, pz, 1.1, 1.1);
  // The switchboard against the back wall: slate panels in a steel frame, knife switches, dials, bus bars on porcelain over them.
  const cz = room.z0 + 0.5; F.box('concrete', 4.7, 0.14, 0.95, -1.75, 0.07, cz);
  for (let i = 0; i < 4; i++) {
    const x = -3.5 + i * 1.16; for (const s of [-1, 1]) { F.box('darkSteel', 0.05, 2.2, 0.05, x + s * 0.54, 1.24, cz + 0.32); F.box('darkSteel', 0.05, 2.2, 0.05, x + s * 0.54, 1.24, cz - 0.36); } F.box('magnetite', 1.04, 1.35, 0.045, x, 1.62, cz + 0.33); F.box('paintGrey', 1.04, 0.66, 0.03, x, 0.52, cz + 0.33); for (let k = 0; k < 6; k++) F.box('darkSteel', 0.7, 0.014, 0.012, x, 0.35 + k * 0.06, cz + 0.35, 0, 0, 0, 0);
    if (i !== 2) for (const s of [-0.3, 0, 0.3]) { for (const y of [1.18, 1.58]) { F.box('sash', 0.1, 0.09, 0.05, x + s, y, cz + 0.375); F.box('copper', 0.035, 0.07, 0.06, x + s, y, cz + 0.42); } F.turned(x + s, 1.18, cz + 0.45, i === 1 ? 0.9 : 0.05, 0, 0, () => { F.box('copper', 0.03, 0.42, 0.012, 0, 0.21, 0, 0, 0, 0, 0); F.cyl('rubber', 0.02, 0.02, 0.1, 10, 0, 0.36, 0.06, PI / 2); }); } else { F.cyl('castIron', 0.24, 0.24, 0.09, 24, x, 1.36, cz + 0.39, PI / 2); F.ring('darkSteel', 0.2, 0.018, x, 1.36, cz + 0.5, 0, 0, 24, 7); for (let k = 0; k < 3; k++) F.tube('darkSteel', [x, 1.36, cz + 0.5], [x + Math.cos(k * 2.09) * 0.2, 1.36 + Math.sin(k * 2.09) * 0.2, cz + 0.5], 0.012, 6); }
    for (const s of [-0.24, 0.24]) F.gauge(x + s, 2.05, cz + 0.375, 0.11); }
  F.box('darkSteel', 4.7, 0.06, 0.8, -1.76, 2.37, cz - 0.02); for (let b = 0; b < 3; b++) { const z = cz - 0.24 + b * 0.22; for (const x of [-3.7, -2.2, -0.7]) insulator(F, x, 2.4, z, 0.24, 0.06); F.box('copper', 4.3, 0.07, 0.014, -1.6, 2.69, z, 0, 0, 0, 0); } h.solid(-1.75, cz, 2.36, 0.52);
  // The transformer: its finned tank, the oil conservator over it, three bushings up to the bars.
  { const x = 1.75, z = cz + 0.1; F.box('concrete', 1.5, 0.14, 1.1, x, 0.07, z); F.box('plant', 0.95, 1.25, 0.6, x, 0.77, z); F.box('plant', 1.08, 0.05, 0.72, x, 1.42, z); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) F.box('plant', 0.022, 1.0, 0.18, x - 0.4 + i * 0.1, 0.76, z + s * 0.4, 0, 0, 0, 0); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) F.box('plant', 0.16, 1.0, 0.022, x + s * 0.56, 0.76, z - 0.22 + i * 0.11, 0, 0, 0, 0); F.turned(x - 0.15, 1.98, z - 0.22, 0, 0, PI / 2, () => F.cyl('plant', 0.14, 0.14, 0.85, 18, 0, 0, 0)); for (const s of [-0.45, 0.15]) F.box('darkSteel', 0.05, 0.42, 0.05, x + s, 1.64, z - 0.22); for (let i = 0; i < 3; i++) { const q = x - 0.3 + i * 0.3; insulator(F, q, 1.44, z + 0.14, 0.42, 0.075); F.cyl('copper', 0.018, 0.018, 0.1, 8, q, 1.9, z + 0.14); F.path('copper', [[q, 1.94, z + 0.14], [q, 2.68 - i * 0.001, z + 0.14], [0.45, 2.69, cz - 0.24 + i * 0.22]], 0.014, 6); } h.solid(x, z, 0.78, 0.6); }
  // The test magnet: a laminated yoke on its frame, a coil on each limb, the poles facing across a gap, a sample hung between them from a balance.
  const mx = room.x0 + 1.25, mz = 0.35;
  F.at(mx, 0, mz, PI / 2, () => {
    for (const x of [-1.05, 1.05]) for (const z of [-0.34, 0.34]) F.box('darkSteel', 0.09, 0.62, 0.09, x, 0.31, z); for (const z of [-0.34, 0.34]) F.iBeam('darkSteel', [-1.2, 0.68, z], [1.2, 0.68, z], 0.14, 0.1); for (const x of [-1.05, 1.05]) F.box('darkSteel', 0.07, 0.07, 0.68, x, 0.2, 0);
    // The yoke in its plates: a C lying with its mouth up.
    for (let k = 0; k < 9; k++) F.prism('castIron', [[-0.98, 0.78], [0.98, 0.78], [0.98, 1.92], [0.24, 1.92], [0.13, 1.84], [0.13, 1.62], [0.24, 1.54], [0.62, 1.54], [0.62, 1.12], [-0.62, 1.12], [-0.62, 1.54], [-0.24, 1.54], [-0.13, 1.62], [-0.13, 1.84], [-0.24, 1.92], [-0.98, 1.92]], 0.038, g => g.translate(0, 0, -0.2 + k * 0.0435)); for (const x of [-0.86, 0.86]) for (const y of [0.88, 1.8]) F.cyl('bright', 0.03, 0.03, 0.46, 8, x, y, 0, PI / 2);
    for (const s of [-1, 1]) coil(F, s * 0.42, 1.73, 0, 0.2, 0.34, 0.32, 8); F.turned(0, 0.95, 0, 0, 0, 0, () => coil(F, 0, 0, 0, 0.2, 0.33, 0.9, 20));
    for (const z of [-0.42, 0.42]) F.tube('brass', [0, 0.7, z], [0, 2.62, z], 0.018, 8); F.tube('brass', [0, 2.62, -0.44], [0, 2.62, 0.44], 0.018, 8); F.box('brass', 0.5, 0.02, 0.03, 0, 2.56, 0); F.tube('bright', [0, 2.55, 0], [0, 1.86, 0], 0.003, 4); F.cyl('glass', 0.03, 0.03, 0.16, 12, 0, 1.76, 0); F.cyl('magnetite', 0.024, 0.024, 0.09, 12, 0, 1.73, 0); F.cyl('brass', 0.05, 0.05, 0.02, 14, 0.22, 2.53, 0); F.cyl('brass', 0.05, 0.05, 0.02, 14, -0.22, 2.53, 0);
  }); h.solid(mx, mz, 0.55, 1.25); F.path('rubber', [[mx + 0.2, 0.95, mz - 1.0], [mx + 0.35, 0.3, mz - 1.4], [mx + 0.4, 0.05, mz - 1.9], [-3.4, 0.05, cz + 0.7], [-3.5, 0.3, cz + 0.5]], 0.028, 8);
  // The cable drum by the mouth, its cable out along the floor and out of the pocket (the canyon's run takes it on).
  const dx = room.x1 - 1.0, dz = room.z1 - 2.2; for (const s of [-1, 1]) { F.turned(dx + s * 0.44, 0.8, dz, 0, 0, PI / 2, () => { F.cyl('timber', 0.8, 0.8, 0.07, 30, 0, 0, 0); F.cyl('darkSteel', 0.16, 0.16, 0.09, 14, 0, s * -0.01, 0); for (let i = 0; i < 6; i++) F.cyl('darkSteel', 0.022, 0.022, 0.1, 6, Math.cos(i * PI / 3) * 0.42, 0, Math.sin(i * PI / 3) * 0.42); F.ring('darkSteel', 0.79, 0.014, 0, 0, 0, PI / 2, 0, 30, 5); }); F.box('timberDark', 0.16, 0.14, 0.3, dx + s * 0.44, 0.07, dz + 0.72); F.box('timberDark', 0.16, 0.14, 0.3, dx + s * 0.44, 0.07, dz - 0.72); }
  F.turned(dx, 0.8, dz, 0, 0, PI / 2, () => { const P = []; for (let i = 0; i <= 7 * 6; i++) P.push([0.56 + Math.sin(i / 6 * PI * 2) * 0.045, -0.4 + 0.8 * i / 42]); F.lathe('rubber', P, 0, 0, 0, 30); });
  F.path('rubber', [[dx - 0.2, 0.24, dz + 0.3], [dx - 0.35, 0.07, dz + 0.9], [dx - 0.42, 0.06, dz + 1.5], [dx - 0.3, 0.06, room.z1 - 0.05]], 0.05, 9); F.path('rubber', [[2.5, 0.5, cz + 0.4], [2.75, 0.07, cz + 0.8], [3.1, 0.06, -1.2], [4.3, 0.06, 2.2], [dx - 0.1, 0.25, dz - 0.6]], 0.05, 9); h.round(dx, dz, 0.86);
  // Lumps of the lodestone itself on a trestle, one of them bearded with nails; a tray for the cables overhead.
  F.at(4.9, 0, 1.2, -PI / 2, () => { for (const x of [-0.6, 0.6]) for (const z of [-0.26, 0.26]) F.box('timberDark', 0.07, 0.8, 0.07, x, 0.4, z); F.box('timber', 1.6, 0.05, 0.72, 0, 0.825, 0); for (let i = 0; i < 7; i++) F.chunk('magnetite', 0.16 + F.r() * 0.16, 0.12 + F.r() * 0.12, 0.16 + F.r() * 0.12, -0.6 + i * 0.2, 0.92, (F.r() - 0.5) * 0.4, F.r() * 3, { cell: 0.08, chip: 0.03, round: 0.35 }); for (let i = 0; i < 40; i++) { const a = F.r() * 6.3, t = F.r() * 0.9, d = [Math.cos(a) * Math.cos(t), Math.sin(t) * 0.6 + 0.2, Math.sin(a) * Math.cos(t)]; F.tube('bright', [0.0 + d[0] * 0.07, 0.95 + d[1] * 0.08, 0.2 + d[2] * 0.07], [d[0] * 0.15, 0.95 + d[1] * 0.17, 0.2 + d[2] * 0.15], 0.0035, 4); } }); h.solid(4.9, 1.2, 0.4, 0.85);
  { const y = 3.1, x = room.x1 - 0.35; for (const d of [0, 0.3]) W.box('steel', 0.015, 0.08, room.z1 - room.z0 - 2.9, x - d, y, 1.4, 0, 0, 0, 0); for (let z = -1.2; z < room.z1; z += 0.35) W.box('steel', 0.3, 0.012, 0.03, x - 0.15, y - 0.03, z, 0, 0, 0, 0); for (let i = 0; i < 5; i++) W.tube('rubber', [x - 0.05 - i * 0.05, y, -1.4], [x - 0.05 - i * 0.05, y, room.z1 - 0.1], 0.018, 6); for (const z of [-0.8, 1.6, 4, 6.2]) W.beam('darkSteel', [x - 0.35, y - 0.06, z], [x + 1.7, y - 0.06, z], 0.04, 0.05); }
  h.hang(mx + 0.4, 3.0, 3.4); h.hang(room.x1 - 2.2, 4.4, 3.4);
  return finish(h, 3.4);
}

/**
 * 7 THE SAMPLE HOUSE and 8 THE ASSAY ALCOVE, past AP, on the last long run: the drums of one formula and two colors, opened and weighed; and the
 * furnace and balance the odd load of zirconium was tested at. `olympiad-rooms.js` says what stands in them; the lamps hang from the rock.
 */
function olympiadRoom(w, siteId, name, kind) {
  const h = start(w, siteId, name), { M, room } = h;
  furnish(kind, {
    g: h.g, own: o => w.own(o), lab: w.lab, extra: w.labMore, shadows: w.t4, solid: h.solid, round: h.round, woodLay: true,
    room: { x0: room.x0, x1: room.x1, z0: Math.max(room.z0, -3.6), z1: room.z1, top: 4.4 },
    S: { wood: M.timber, stone: M.concrete, steel: M.steel, dark: M.darkSteel, bright: M.bright, white: M.paintWhite, red: M.paintRed, yellow: M.paintYellow, green: M.drumGreen, blue: M.drumBlue, insul: M.insul, sack: M.sackcloth, rubber: M.rubber, case: M.case, caseDark: M.caseDark, copper: M.copper, masonry: M.concrete }
  });
  h.hang(room.x0 + 1.7, 0.4, 3.4, { intensity: 9, distance: 13 }); h.hang(room.x1 - 1.7, 3.6, 3.4, { intensity: 9, distance: 13 });
  return finish(h, 3.4);
}

/* ------------------------------------------------------------------------ 9 */

/** The lamp pocket: the crystal puller, the slicing table, the panel under its heat lamps (`lamp-room.js`). */
export function buildLampPocket(w) {
  const h = start(w, 'site-9', 'lamp-pocket');
  furnishLampRoom(w, h);
  h.hang(h.room.x0 + 2.1, 3.9, 3.4); h.hang(h.room.x1 - 2.0, 2.6, 3.4);
  return finish(h, 3.5);
}

export const HOST_BUILDERS = {
  'site-1': buildCoreStore,
  'site-2': buildManganeseFace,
  'site-3': buildSeep,
  'site-4': buildDrumGallery,
  'site-5': buildChimney,
  'site-6': buildMagnetitePocket,
  'site-7': w => olympiadRoom(w, 'site-7', 'sample-house', 'tally'),
  'site-8': w => olympiadRoom(w, 'site-8', 'assay-alcove', 'assay'),
  'site-9': buildLampPocket
};
