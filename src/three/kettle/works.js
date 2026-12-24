/**
 * kettle/works.js — The ironworks building, built from `works-plan.js`.
 *
 * TWO GROUPS, BECAUSE THEY ARE TWO KINDS OF THING (as Ligar's `mine.js`).
 *   works-shell      the building: every room's floor, its walls (brick to the dado, ribbed sheet over it in the halls),
 *                    the headers over its doors, the retaining walls and kerbs along the open sides of the charge bank
 *                    and the tapping pit, the louvred bands high in the west walls, the roofs. `phys: 'ground'`: it is
 *                    what everything in the works stands in, measured against it as against the pavement.
 *   works-fittings   what the building carries: stanchions and roof trusses in the halls, the crane rails and the crane,
 *                    the railings, door lintels, the shutter over the charge door, and the lamps of the aisles and ramps.
 *                    Bodies, baked into one mesh per material.
 *
 * A BAY IS NOT FURNISHED HERE. Its machinery and its bench are its host's (`stations.js`), which also hangs its lamps.
 *
 * WALLS. A room's wall is a slab `WALL_T` thick standing INSIDE that room from the room's plane, so a room sees only its
 * own walls and two rooms that share a plane make a wall twice as thick between them. A wall's outer face is on the
 * plane, which is what the yard sees. A slab runs from under the lowest floor to the room's roof; over a door it starts
 * at the door's top; at a `rail` it stops at the higher floor's kerb.
 *
 * THE LIGHT. Nothing in here is lit by the sun or the sky except through a door or a louvred band: the cover mask
 * (`lib/cover.js`, set up in `kettle.js` from the plan's `coverSpec`) takes both out of every room. The bands are real
 * holes in the wall as well, so a desktop's shadow map agrees with the mask.
 */

import * as THREE from 'three';
import { vec4 } from 'three/tsl';
import { SIDE } from '../lib/workings.js';
import { WALL_T } from './works-plan.js';
import { kitFor, slabGeometry } from './kit.js';
import { gearFor } from './gear.js';
import { wallGeometry, wallMaterial } from './grime.js';
import { buildShaft } from '../tallow/shafts.js';
import { roofSpec, planWindows } from './roof-plan.js';

/** Brick stands this high over a hall's floor before the sheet starts. */
const DADO = 3.4;
/** A railing's top over the floor it guards, and the kerb under it. */
export const RAIL_H = 1.1;
const KERB = 0.16;
/** A hall lamp hangs high, so it is brighter and reaches further than a bay's. */
export const HALL_LAMP = { intensity: 54, distance: 32 };
export const AISLE_LAMP = { intensity: 28, distance: 22 };

/** A room's floor: a plane on its rectangle, graded where the room is a ramp. */
function floorGeometry(plan, v, tile) {
  const r = v.rect;
  const sx = r.maxX - r.minX, sz = r.maxZ - r.minZ;
  const g = new THREE.PlaneGeometry(sx, sz, Math.max(1, Math.ceil(sx / 2)), Math.max(1, Math.ceil(sz / 2)));
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + (r.minX + r.maxX) / 2;
    const z = p.getZ(i) + (r.minZ + r.maxZ) / 2;
    p.setXYZ(i, x, plan.floorOf(v, x, z), z);
    uv.setXY(i, x / tile, z / tile);
  }
  g.computeVertexNormals();
  g.setAttribute('uv1', g.attributes.uv.clone());
  return g;
}

/**
 * Build the works.
 * @param {object} w the KettleWorld (`M`, `own`, `t4`, `plan`, `lamps`, `data`)
 * @returns {{ shell: THREE.Group, fittings: THREE.Group, colliders: object[] }}
 */
export function buildWorks(w) {
  const { plan, M } = w;
  const k = kitFor(w);
  const shell = new THREE.Group();
  shell.name = 'works-shell';
  shell.userData.phys = 'ground';
  const fittings = new THREE.Group();
  fittings.name = 'works-fittings';
  const colliders = [];
  const clerestory = w.data.works.clerestory || [];
  const windows = planWindows(plan, w.field, clerestory);

  const SKIN = {
    hall: { low: M.brick, high: M.sheet, floor: M.floorSlab || M.slab, roof: M.roofSheet },
    cast: { low: M.firebrickWall, high: M.sheet, floor: M.floorPaver || M.paver, roof: M.roofSheet },
    brick: { low: M.brick, high: M.brick, floor: M.floorSlab || M.slab, roof: M.roofSheet },
    panel: { low: M.panel, high: M.panel, floor: M.floorDeck, roof: M.roofSheet },
    concrete: { low: M.wallConcrete, high: M.wallConcrete, floor: M.floorSlab, roof: M.concrete },
    firebrick: { low: M.firebrickWall, high: M.firebrickWall, floor: M.floorPaver || M.paver, roof: M.roofSheet }
  };
  const floorRange = v => plan.floorRange(v);

  /* ------------------------------------------------------------ a wall, piece by piece */

  /** A point on a room's side: `s` along it, `inset` metres into the room. */
  const onSide = (v, side, s, inset = 0) => {
    const r = v.rect, d = SIDE[side].dir;
    const plane = r[side];
    return SIDE[side].along === 'z' ? [plane + d[0] * inset, s] : [s, plane + d[1] * inset];
  };
  /** One rectangle of wall on a room's side: `[s0, s1]` along it, `[y0, y1]` up it. */
  const wallBox = (v, side, s0, s1, y0, y1, mat) => {
    if (s1 - s0 < 0.02 || y1 - y0 < 0.02) return;
    const [x, z] = onSide(v, side, (s0 + s1) / 2, WALL_T / 2);
    const size = SIDE[side].along === 'z' ? [WALL_T, y1 - y0, s1 - s0] : [s1 - s0, y1 - y0, WALL_T];
    if (!w.builtKit) { k.slab(shell, size, mat, [x, (y0 + y1) / 2, z], { tile: 2 }); return; }
    // Built: the slab in the world's frame, its grime in its vertices (`grime.js`).
    const geo = wallGeometry({ centre: [x, (y0 + y1) / 2, z], size, floorAt: (px, pz) => w.getTerrainHeight(px, pz), roof: v.top, into: SIDE[side].dir });
    const m = new THREE.Mesh(w.own(geo), wallMaterial(mat, (...o) => w.own(...o)));
    m.castShadow = m.receiveShadow = w.t4;
    shell.add(m);
  };
  /** A stretch of a room's wall, with the louvred bands cut out of it and the dado split from the sheet. */
  const wall = (v, side, s0, s1, y0, y1) => {
    const skin = SKIN[v.skin];
    let pieces = [[s0, s1, y0, y1]];
    for (const c of [...clerestory, ...windows].filter(c2 => c2.room === v.id && c2.side === side)) {
      const next = [];
      for (const [a, b, lo, hi] of pieces) {
        if (c.hi <= a || c.lo >= b || c.y1 <= lo || c.y0 >= hi) { next.push([a, b, lo, hi]); continue; }
        if (c.y0 > lo) next.push([a, b, lo, c.y0]);
        if (c.y1 < hi) next.push([a, b, c.y1, hi]);
        const m0 = Math.max(lo, c.y0), m1 = Math.min(hi, c.y1);
        if (c.lo > a) next.push([a, c.lo, m0, m1]);
        if (c.hi < b) next.push([c.hi, b, m0, m1]);
      }
      pieces = next;
    }
    const dado = floorRange(v)[1] + DADO;
    for (const [a, b, lo, hi] of pieces) {
      if (skin.low === skin.high || hi <= dado) wallBox(v, side, a, b, lo, hi, skin.low);
      else if (lo >= dado) wallBox(v, side, a, b, lo, hi, skin.high);
      else {
        wallBox(v, side, a, b, lo, dado, skin.low); wallBox(v, side, a, b, dado, hi, skin.high);
        // Built: where the brick stops, a sloped steel sill on the room's face sheds what runs down the sheet.
        if (w.builtKit && b - a > 0.3) {
          const [x, z] = onSide(v, side, (a + b) / 2, WALL_T + 0.035);
          k.box(shell, SIDE[side].along === 'z' ? [0.07, 0.07, b - a] : [b - a, 0.07, 0.07], M.darkSteel, [x, dado + 0.01, z], null, false);
        }
      }
    }
  };

  /** A railing along `[s0, s1]` of a room's side, on that room's own floor: posts every two metres and two rails. */
  const railing = (v, side, s0, s1) => {
    const n = Math.max(1, Math.round((s1 - s0) / 2));
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const s = s0 + (s1 - s0) * (i / n);
      const [x, z] = onSide(v, side, Math.min(s1 - 0.05, Math.max(s0 + 0.05, s)), 0.12);
      const [fx, fz] = onSide(v, side, Math.min(s1 - 0.05, Math.max(s0 + 0.05, s)), 0.4);
      const y = plan.floorOf(v, fx, fz);
      if (w.builtKit) {
        // Built: tube stanchions on a toe plate, tube rails, as safety rail is made.
        k.box(fittings, [0.14, 0.012, 0.14], M.darkSteel, [x, y + 0.006, z], null, false);
        k.strut(fittings, [x, y + 0.012, z], [x, y + RAIL_H + 0.02, z], 0.024, M.darkSteel, 10);
        if (prev) for (const h of [RAIL_H, RAIL_H * 0.55]) k.strut(fittings, [prev[0], prev[1] + h, prev[2]], [x, y + h, z], 0.021, M.paintYellow, 10);
      } else {
        k.box(fittings, [0.06, RAIL_H, 0.06], M.darkSteel, [x, y + RAIL_H / 2, z], null, false);
        if (prev) for (const h of [RAIL_H, RAIL_H * 0.55]) k.bar(fittings, [prev[0], prev[1] + h, prev[2]], [x, y + h, z], 0.05, M.paintYellow);
      }
      prev = [x, y, z];
    }
  };

  /* ------------------------------------------------------------ every room */

  for (const v of plan.volumes) {
    const skin = SKIN[v.skin];
    const [lo, hi] = floorRange(v);
    const yBot = Math.min(lo, 0) - 0.3;

    // THE FLOOR.
    const floor = new THREE.Mesh(w.own(floorGeometry(plan, v, w.builtKit ? 1 : 4)), skin.floor);
    floor.name = `floor-${v.id}`;
    floor.receiveShadow = w.t4;
    shell.add(floor);

    // THE WALLS: the sides minus the doorways.
    for (const seg of plan.wallSegments(v)) wall(v, seg.side, seg.from, seg.to, yBot, v.top);

    // OVER AND UNDER EVERY OPENING.
    for (const o of v.openings) {
      const other = o.to ? plan.byId.get(o.to) : null;
      const top = plan.doorTop(v, o);
      if (o.kind === 'window') {
        wall(v, o.side, o.lo, o.hi, yBot, o.sill);
        wall(v, o.side, o.lo, o.hi, o.head, v.top);
        // Glazed once, on the plane itself, by the room that names the window: a pane in a steel frame, a mullion every 2 m.
        if (other && v.id < other.id) {
          const alongZ = SIDE[o.side].along === 'z';
          const [x, z] = onSide(v, o.side, (o.lo + o.hi) / 2, 0);
          const hgt = o.head - o.sill, yc = (o.sill + o.head) / 2, len = o.hi - o.lo;
          k.box(fittings, alongZ ? [0.03, hgt, len] : [len, hgt, 0.03], M.glass, [x, yc, z], null, false);
          for (let m = o.lo; m <= o.hi + 0.01; m += 2) {
            const [mx, mz] = onSide(v, o.side, Math.min(o.hi - 0.04, Math.max(o.lo + 0.04, m)), 0);
            k.box(fittings, alongZ ? [0.1, hgt, 0.08] : [0.08, hgt, 0.1], M.darkSteel, [mx, yc, mz], null, false);
          }
          for (const y of [o.sill + 0.04, o.head - 0.04]) k.box(fittings, alongZ ? [0.12, 0.08, len] : [len, 0.08, 0.12], M.darkSteel, [x, y, z], null, false);
        }
        continue;
      }
      if (v.top - top > 0.05) wall(v, o.side, o.lo, o.hi, top, v.top);
      if (o.kind === 'rail' && other) {
        // The other room's floor along this side, two metres at a time: where it is the higher one, this room's wall
        // retains it (to a kerb's height over it); where this room's is the higher, the railing stands on this side.
        const n = Math.round((o.hi - o.lo) / 2);
        let mineHigher = false;
        for (let i = 0; i < n; i++) {
          const a = o.lo + i * 2, b = a + 2;
          const theirs = Math.max(...[a + 0.01, b - 0.01].map(s => plan.floorOf(other, ...onSide(v, o.side, s, -0.4))));
          const mine = Math.max(...[a + 0.01, b - 0.01].map(s => plan.floorOf(v, ...onSide(v, o.side, s, 0.4))));
          if (theirs > mine + 0.05) wall(v, o.side, a, b, yBot, theirs + KERB);
          else mineHigher = true;
        }
        if (mineHigher) railing(v, o.side, o.lo, o.hi);
        continue;
      }
      // A door's lintel: a steel section across its head, on this side.
      if (o.h !== undefined) {
        const [x, z] = onSide(v, o.side, (o.lo + o.hi) / 2, WALL_T + 0.08);
        const size = SIDE[o.side].along === 'z' ? [0.16, 0.3, o.hi - o.lo + 0.5] : [o.hi - o.lo + 0.5, 0.3, 0.16];
        k.box(fittings, size, M.darkSteel, [x, top - 0.15, z]);
      }
    }

    // THE CEILING: the underside of the roof sheets, level with the walls' heads, on its own joists.
    const r = v.rect, sx = r.maxX - r.minX, sz = r.maxZ - r.minZ, xc = (r.minX + r.maxX) / 2, zc = (r.minZ + r.maxZ) / 2;
    const roof = k.slab(shell, [sx, 0.25, sz], skin.roof, [xc, v.top + 0.125, zc], { tile: 3 });
    roof.name = `roof-${v.id}`;
    if (v.skin !== 'concrete') {
      const n = Math.max(2, Math.round(sz / 2.6));
      if (v.kind === 'hall' || v.skin === 'hall') for (let x = r.minX + 1.5; x < r.maxX - 0.5; x += 1.8) k.box(shell, [0.09, 0.14, sz - 0.5], M.rusted, [x, v.top - 0.07, zc], null, false);
      else for (let i = 0; i < n; i++) k.box(shell, [sx - 0.5, 0.24, 0.13], M.timber, [xc, v.top - 0.12, r.minZ + sz * ((i + 0.5) / n)], null, false);
    }
    buildRoof(w, k, shell, v, skin);
  }

  buildExteriorTrim(w, k, shell, windows);
  buildWindows(w, k, shell, windows);

  // THE LOUVRES: mullions and three blades across each band, in the wall's own thickness.
  for (const c of clerestory) {
    const v = plan.byId.get(c.room);
    const alongZ = SIDE[c.side].along === 'z';
    for (let s = c.lo + 3; s < c.hi - 0.5; s += 3) {
      const [x, z] = onSide(v, c.side, s, WALL_T / 2);
      k.box(shell, alongZ ? [WALL_T, c.y1 - c.y0, 0.16] : [0.16, c.y1 - c.y0, WALL_T], M.darkSteel, [x, (c.y0 + c.y1) / 2, z]);
    }
    for (let i = 1; i <= 3; i++) {
      const y = c.y0 + (c.y1 - c.y0) * (i / 4);
      const [x, z] = onSide(v, c.side, (c.lo + c.hi) / 2, WALL_T / 2);
      k.box(shell, alongZ ? [WALL_T, 0.05, c.hi - c.lo] : [c.hi - c.lo, 0.05, WALL_T], M.darkSteel, [x, y, z]);
    }
  }

  /* ------------------------------------------------------------ the halls' steel */

  const nave = plan.byId.get('nave'), cast = plan.byId.get('cast'), charge = plan.byId.get('charge');
  /** A stanchion against a hall's side wall, with a disc for the walk. */
  const column = (x, z, y0, y1) => {
    k.stanchion(fittings, x, z, y0, y1, { d: 0.4, b: 0.32 });
    if (w.builtKit) {
      // Built: the column stands on a grouted pad, its base plate held down by four bolts.
      k.box(fittings, [0.78, 0.1, 0.78], M.wallConcrete, [x, y0 + 0.05, z], null, false);
      k.box(fittings, [0.56, 0.04, 0.56], M.darkSteel, [x, y0 + 0.12, z], null, false);
      for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        k.cyl(fittings, [0.028, 0.028, 0.02, 6], M.darkSteel, [x + dx * 0.21, y0 + 0.15, z + dz * 0.21], null, false);
        k.cyl(fittings, [0.012, 0.012, 0.05, 6], M.darkSteel, [x + dx * 0.21, y0 + 0.17, z + dz * 0.21], null, false);
      }
    } else k.box(fittings, [0.6, 0.06, 0.6], M.darkSteel, [x, y0 + 0.03, z], null, false);
    colliders.push({ x, z, radius: 0.32 });
  };
  /** A roof truss across x at `z`: two chords, posts and diagonals. */
  const truss = (x0, x1, z, top, depth = 2.0, panels = 6) => {
    const yT = top - 0.16, yB = top - depth;
    k.bar(fittings, [x0, yB, z], [x1, yB, z], 0.2, M.darkSteel);
    k.bar(fittings, [x0, yT, z], [x1, yT, z], 0.18, M.darkSteel);
    for (let i = 0; i <= panels; i++) {
      const x = x0 + (x1 - x0) * (i / panels);
      k.bar(fittings, [x, yB, z], [x, yT, z], 0.1, M.darkSteel);
      for (const y of [yB, yT]) k.box(fittings, [0.34, 0.26, 0.13], M.darkSteel, [Math.min(x1 - 0.17, Math.max(x0 + 0.17, x)), y, z], null, false);
      if (i < panels) {
        const nx = x0 + (x1 - x0) * ((i + 1) / panels);
        if (i < panels / 2) k.bar(fittings, [x, yT, z], [nx, yB, z], 0.08, M.rusted); else k.bar(fittings, [x, yB, z], [nx, yT, z], 0.08, M.rusted);
      }
    }
  };
  const inset = WALL_T + 0.26;
  // The nave: frames where no door, window or ramp mouth is (so the bays between them differ). On the charge bank's
  // side the stanchions stand at the bank's edge.
  const NAVE_FRAMES = [-33, -24, -8, 0, 7.5, 18, 31, 39];
  for (const z of NAVE_FRAMES) {
    for (const sx of [-1, 1]) column(sx * (6 - inset), z, 0, nave.top);
    truss(-6 + inset, 6 - inset, z, nave.top, 2.0, 4);
  }
  // The cast house: three frames, clear of its doors and of the Golem's ground between them.
  const CAST_FRAMES = [-63, -54, -45];
  for (const z of CAST_FRAMES) {
    for (const sx of [-1, 1]) column(sx * (12 - inset), z, 0, cast.top);
    truss(-12 + inset, 12 - inset, z, cast.top, 2.2, 8);
  }
  // The charge bank: its trusses run from its east wall to the nave's stanchions at the bank's edge (one has its own post).
  for (const z of [-24, -16, -8, 0]) {
    column(charge.rect.maxX - inset, z, 3.2, charge.top);
    if (!NAVE_FRAMES.includes(z)) column(6.5, z, 3.2, charge.top);
    truss(6 + 0.4, charge.rect.maxX - inset, z, charge.top, 2.0, 8);
  }

  // THE CRANE: two rails the length of the nave on brackets off the stanchions, and the bridge standing on them.
  const RAIL_Y = 8.5;
  for (const sx of [-1, 1]) {
    const x = sx * (6 - inset - 0.42);
    k.beam(fittings, [x, RAIL_Y, nave.rect.minZ + 0.6], [x, RAIL_Y, nave.rect.maxZ - 0.6], { d: 0.5, f: 0.3 });
    k.box(fittings, [0.07, 0.07, nave.rect.maxZ - nave.rect.minZ - 1.2], M.steel, [x, RAIL_Y + 0.285, (nave.rect.minZ + nave.rect.maxZ) / 2], null, false);
    for (const z of NAVE_FRAMES) k.box(fittings, [0.5, 0.3, 0.3], M.darkSteel, [x + sx * 0.18, RAIL_Y - 0.4, z]);
  }
  // The bridge is a real one, scanned: its wheels are 1.89 m over its hook, and stand on the rails' heads.
  {
    const deck = RAIL_Y + 0.32, s = 0.835, span = 2 * (6 - inset - 0.42), y0 = deck - 1.886 * s, z = -16;
    gearFor(w, k).piece(fittings, 'crane', 0, y0, z, { scale: [span / 11.95, s, s], tint: [1.15, 1.05, 0.9] });
    // Its two girders, plated and stiffened, under the crab's wheels, and the ropes down to the block.
    for (const dz of [-0.62, 0.02]) {
      k.beam(fittings, [-span / 2 + 0.25, y0 + 2.95, z + dz], [span / 2 - 0.25, y0 + 2.95, z + dz], { d: 0.58, f: 0.24, mat: M.paintYellow });
      for (let x = -4.4; x <= 4.5; x += 1.1) k.box(fittings, [0.03, 0.5, 0.2], M.paintYellow, [x, y0 + 2.95, z + dz], null, false);
    }
    for (const x of [-0.56, -0.2]) for (const dz of [-0.36, -0.24]) k.strut(fittings, [x, y0 + 1.2, z + dz], [x, y0 + 2.7, z + dz], 0.014, M.darkSteel, 5);
  }

  // THE CHARGE DOOR: a shutter's drum over it on the yard side, and the track it runs in.
  {
    const gate = nave.openings.find(o => o.kind === 'gate');
    const zc = nave.rect.maxZ;
    k.box(fittings, [gate.hi - gate.lo + 0.8, 0.7, 0.6], M.darkSteel, [(gate.lo + gate.hi) / 2, gate.h + 0.45, zc + 0.32]);
    for (const x of [gate.lo - 0.14, gate.hi + 0.14]) k.box(fittings, [0.2, gate.h + 0.1, 0.14], M.darkSteel, [x, (gate.h + 0.1) / 2, zc + 0.09]);
  }

  /* ------------------------------------------------------------ the lamps of the aisles and ramps */

  // Down the nave, hung from the trusses' chords; in the cast house, to the sides (the air over the Golem's ground is kept).
  for (const z of [39, 31, 18, 7.5, -8, -24, -33]) k.pendant(fittings, 0, 6.6, z, nave.top - 2.0, HALL_LAMP);
  for (const [x, z] of [[-8.5, -45], [8.5, -45], [-8.5, -54], [8.5, -54]]) k.pendant(fittings, x, 8, z, cast.top - 2.2, HALL_LAMP);
  const hang = (id, x, z, drop, opts = AISLE_LAMP) => {
    const v = plan.byId.get(id);
    k.pendant(fittings, x, v.top - drop, z, v.top, opts);
  };
  hang('lobby', -18, 12, 1.6);
  hang('lobby', -27, 9, 1.6);
  hang('cabin-ramp', -17, -2, 1.4);
  hang('sump-ramp', -28, -3, 1.3);
  hang('foot', 9, 24, 1.6);
  hang('charge-ramp', 9, 12, 5.6, HALL_LAMP);
  hang('charge', 11, -4, 5.4, HALL_LAMP);
  hang('charge', 12, -19, 5.4, HALL_LAMP);
  hang('pit-ramp', 19, -40, 1.6);
  hang('pit-landing', 28, -41, 1.6);

  return { shell, fittings, colliders };
}

/**
 * THE OUTSIDE OF THE WORKS (built kit only): what a brick-and-sheet shed has where it meets the weather. Along every
 * stretch of wall that faces the yard: a concrete plinth course at the foot, a steel sill where the brick stops under
 * the sheet, a gutter at the eaves and a downpipe every dozen metres; at every outside corner, a steel angle the
 * height of the wall. All of it is the shell's (`phys: 'ground'`), standing proud of the wall's outer face by
 * centimetres, under the wall colliders' reach.
 */
function buildExteriorTrim(w, k, shell, windows) {
  const { plan, M } = w;
  const outside = (x, z) => plan.volumeAt(x, z) === null;
  const at = (v, side, s, off) => {
    const r = v.rect, d = SIDE[side].dir, plane = r[side];
    return SIDE[side].along === 'z' ? [plane + d[0] * off, s] : [s, plane + d[1] * off];
  };
  const dims = (side, along, up, out) => SIDE[side].along === 'z' ? [out, up, along] : [along, up, out];
  for (const v of plan.volumes) {
    const hall = v.skin === 'hall' || v.skin === 'cast';
    const dado = plan.floorRange(v)[1] + DADO;
    const sides = new Set();
    for (const seg of plan.wallSegments(v)) {
      // The stretches of this segment with the yard behind them, a metre at a time.
      const runs = [];
      let start = null;
      for (let s = seg.from; s <= seg.to + 1e-6; s += 0.5) {
        const sc = Math.min(seg.to - 0.05, Math.max(seg.from + 0.05, s));
        const ext = outside(...at(v, seg.side, sc, -0.6));
        if (ext && start === null) start = sc;
        if ((!ext || s + 0.5 > seg.to + 1e-6) && start !== null) { runs.push([start, ext ? seg.to : sc]); start = null; }
      }
      for (const [a0, b0] of runs) {
        const a = a0 <= seg.from + 0.06 ? seg.from : a0, b = b0 >= seg.to - 0.06 ? seg.to : b0;
        if (b - a < 0.6) continue;
        sides.add(seg.side);
        const mid = (a + b) / 2, len = b - a;
        const gable = seg.side === 'minZ' || seg.side === 'maxZ';
        const ground = Math.min(...[a, mid, b].map(s => w.field.outside(...at(v, seg.side, s, -0.6))));
        // The plinth course: a hand's breadth proud, from below the yard to knee height.
        const [px, pz] = at(v, seg.side, mid, -0.045);
        k.box(shell, dims(seg.side, len, 0.85, 0.09), M.wallConcrete, [px, ground + 0.12, pz], null, false);
        // The sill where the brick stops under the sheet.
        if (hall && dado < v.top - 0.5) {
          const [sx, sz] = at(v, seg.side, mid, -0.04);
          k.box(shell, dims(seg.side, len, 0.08, 0.08), M.darkSteel, [sx, dado + 0.01, sz], null, false);
        }
        // Brick is not a flat sheet: piers stand proud of it between the windows, and the last courses step out to carry the roof.
        const bricks = v.skin === 'brick' || hall, head = hall ? dado - 0.05 : v.top;
        const proud = (s, y0, y1, wide, out) => {
          const [x, z] = at(v, seg.side, s, -out / 2);
          const geo = wallGeometry({ centre: [x, (y0 + y1) / 2, z], size: dims(seg.side, wide, y1 - y0, out), floorAt: (px, pz) => w.getTerrainHeight(px, pz), roof: v.top, into: SIDE[seg.side].dir });
          const m = new THREE.Mesh(w.own(geo), wallMaterial(v.skin === 'cast' ? M.firebrickWall : M.brick));
          m.castShadow = m.receiveShadow = w.t4;
          shell.add(m);
        };
        if (bricks) {
          const mine = windows.filter(q => q.room === v.id && q.side === seg.side && q.hi > a && q.lo < b).sort((p, q) => p.lo - q.lo);
          const marks = [a + 0.24, b - 0.24];
          for (let i = 0; i < mine.length - 1; i++) marks.push((mine[i].hi + mine[i + 1].lo) / 2);
          if (!mine.length) for (let i = 1, n = Math.round(len / 4); i < n; i++) marks.push(a + len * (i / n));
          for (const s of marks) proud(s, ground - 0.2, head - 0.28, 0.46, 0.11);
          for (const [dy, out] of [[0.28, 0.05], [0.19, 0.09], [0.1, 0.13]]) proud(mid, head - dy, head - dy + 0.1, len, out);
        }
        // The gutter at the eaves (a gable end has none), and its downpipes.
        if (!gable) {
          const [gx, gz] = at(v, seg.side, mid, -0.23);
          k.box(shell, dims(seg.side, len, 0.15, 0.17), M.darkSteel, [gx, v.top + 0.09, gz], null, false);
        }
        if (len > 7) {
          const n = Math.max(1, Math.round(len / 12));
          for (let i = 0; i < n; i++) {
            const s = a + 0.62 + (len - 1.24) * (n > 1 ? i / (n - 1) : 0);
            const [dx, dz] = at(v, seg.side, s, -0.17);
            const g0 = w.field.outside(dx, dz);
            k.strut(shell, [dx, g0 + 0.25, dz], [dx, v.top - 0.08, dz], 0.055, M.darkSteel, 10);
            k.cyl(shell, [0.07, 0.07, 0.06, 10], M.darkSteel, [dx, v.top - 0.6, dz], null, false);
            k.cyl(shell, [0.07, 0.07, 0.06, 10], M.darkSteel, [dx, ground + 2.4, dz], null, false);
            const [ox, oz] = at(v, seg.side, s, -0.3);
            k.strut(shell, [dx, g0 + 0.28, dz], [ox, g0 + 0.1, oz], 0.055, M.darkSteel, 10);   // the shoe
          }
        }
      }
    }
    // Outside corners: both sides of the corner face the yard, and so does the diagonal.
    const r = v.rect;
    for (const [cx, cz, sxs, szs] of [[r.minX, r.minZ, 'minX', 'minZ'], [r.maxX, r.minZ, 'maxX', 'minZ'], [r.minX, r.maxZ, 'minX', 'maxZ'], [r.maxX, r.maxZ, 'maxX', 'maxZ']]) {
      if (!sides.has(sxs) || !sides.has(szs)) continue;
      const ox = sxs === 'minX' ? -1 : 1, oz = szs === 'minZ' ? -1 : 1;
      if (!outside(cx + ox * 0.6, cz + oz * 0.6) || !outside(cx + ox * 0.6, cz - oz * 0.6) || !outside(cx - ox * 0.6, cz + oz * 0.6)) continue;
      const g0 = w.field.outside(cx + ox * 0.3, cz + oz * 0.3);
      const h = v.top + 0.2 - (g0 + 0.55), y = g0 + 0.55 + h / 2;
      k.box(shell, [0.16, h, 0.035], M.darkSteel, [cx + ox * 0.06, y, cz + oz * 0.0175], null, false);
      k.box(shell, [0.035, h, 0.16], M.darkSteel, [cx + ox * 0.0175, y, cz + oz * 0.06], null, false);
    }
  }
}

/**
 * THE ROOF OVER A ROOM, seen from the yard: gables side by side in old corrugated sheet, running back from the front of the works, a capping on
 * each ridge and a lead gutter in each valley. The rooms' own ceilings are under it (`roof-plan.js` says how many gables and how steep).
 */
function buildRoof(w, k, shell, v, skin) {
  const { M } = w;
  const spec = roofSpec(v);
  if (!spec) return;
  const { minZ, maxZ } = v.rect, over = 0.32, y0 = v.top + 0.2;
  const quad = (pts, uvs, mat, colour = null) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs.flat(), 2));
    if (colour) g.setAttribute('color', new THREE.Float32BufferAttribute(colour.flat(), 3));
    g.setIndex(pts.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]);
    g.computeVertexNormals();
    const m = new THREE.Mesh(w.own(g), mat);
    m.castShadow = m.receiveShadow = w.t4;
    shell.add(m);
    return m;
  };
  const wallMat = wallMaterial(skin.high);
  for (const { x0, x1, rise } of spec.bays) {
    const xm = (x0 + x1) / 2, za = minZ - (spec.open.minZ ? over : 0), zb = maxZ + (spec.open.maxZ ? over : 0);
    for (const [xe, sg] of [[x0, -1], [x1, 1]]) {
      // One slope: eave (carried out past the wall where the wall is the works' own outside) to ridge, turned up on its four sides.
      const out = (sg < 0 ? spec.open.minX && x0 === v.rect.minX : spec.open.maxX && x1 === v.rect.maxX) ? over : 0;
      const slope = Math.hypot(xm - xe, rise), k1 = 1 + out / Math.abs(xm - xe);
      const ex = xm + (xe - xm) * k1, ey = y0 + rise - rise * k1, L = slope * k1, t = 0.05;
      const A = [ex, ey, za], B = [ex, ey, zb], C = [xm, y0 + rise, zb], D = [xm, y0 + rise, za];
      const top = sg < 0 ? [A, B, C, D] : [B, A, D, C], uv = sg < 0 ? [[za, 0], [zb, 0], [zb, L], [za, L]] : [[zb, 0], [za, 0], [za, L], [zb, L]];
      quad(top, uv, M.roofSheet);
      const under = [...top].reverse().map(p => [p[0], p[1] - t, p[2]]);
      quad(under, [...uv].reverse(), M.roofSheet);
      quad(sg < 0 ? [[ex, ey - t, za], [ex, ey - t, zb], B, A] : [[ex, ey - t, zb], [ex, ey - t, za], A, B], [[0, 0], [1, 0], [1, 0.05], [0, 0.05]], M.darkSteel);
      for (const [z, on, d] of [[za, spec.open.minZ, -1], [zb, spec.open.maxZ, 1]]) {
        if (!on) continue;                                  // the bargeboard along the verge
        const a = [ex, ey - 0.02, z + d * 0.02], b = [xm, y0 + rise - 0.02, z + d * 0.02];
        k.bar(shell, a, b, 0.2, M.timber).scale.set(1, 1, 0.22);
      }
      // Glass let into the slope: sooted over, but it is what lights the room under it.
      if (spec.lights) {
        const n = Math.max(1, Math.round((maxZ - minZ) / 7));
        for (let i = 0; i < n; i++) {
          const zc = minZ + (maxZ - minZ) * ((i + 0.5) / n), h = 1.28, u0 = 0.3, u1 = 0.78, lift = 0.05;
          const at = (u, z) => [ex + (xm - ex) * u, ey + (y0 + rise - ey) * u + lift, z];
          const p = sg < 0 ? [at(u0, zc - h), at(u0, zc + h), at(u1, zc + h), at(u1, zc - h)] : [at(u0, zc + h), at(u0, zc - h), at(u1, zc - h), at(u1, zc + h)];
          const s0 = Math.round(zc * 7 + xe * 3);
          quad(p, [[s0, 0], [s0 + 6, 0], [s0 + 6, 3], [s0, 3]], M.window);
        }
      }
    }
    k.bar(shell, [xm, y0 + rise + 0.03, za], [xm, y0 + rise + 0.03, zb], 0.26, M.darkSteel).scale.set(1, 1, 0.5);
    // The gable's own wall, where the yard sees it.
    for (const [z, on, d] of [[minZ, spec.open.minZ, -1], [maxZ, spec.open.maxZ, 1]]) {
      if (!on) continue;
      const P = [[x0, v.top, z], [x1, v.top, z], [xm, y0 + rise - 0.02, z]], c = [[0.9, 0.9, 0.9], [0.9, 0.9, 0.9], [0.72, 0.72, 0.72]];
      const pts = d > 0 ? P : [P[1], P[0], P[2]];
      quad(pts, pts.map(p => [p[0], p[1]]), wallMat, c);
      if (rise > 1.2) {                                     // a louvred vent in its head
        const y = y0 + rise * 0.42, W = Math.min(1.3, rise * 0.5), H = W * 0.75;
        k.box(shell, [W + 0.16, H + 0.16, 0.1], M.timber, [xm, y, z + d * 0.05], null, false);
        for (let i = 0; i < 5; i++) k.box(shell, [W, H / 5.6, 0.03], M.darkSteel, [xm, y - H / 2 + (i + 0.5) * H / 5, z + d * 0.115], [d * 0.5, 0, 0], false);
      }
    }
  }
  // The nave's ridge carries a ventilator its whole length: louvred sides under a little roof of its own.
  if (v.id === 'nave') {
    const [bay] = spec.bays, y = y0 + bay.rise - 0.3, L = maxZ - minZ - 5, zc = (minZ + maxZ) / 2, W = 1.35;
    for (const sg of [-1, 1]) {
      for (let i = 0; i < 4; i++) k.box(shell, [0.05, 0.24, L], M.sheet, [sg * W, y + 0.16 + i * 0.24, zc], [0, 0, sg * -0.45], false);
      for (let z = zc - L / 2; z <= zc + L / 2 + 0.01; z += L / 16) k.box(shell, [0.1, 1.1, 0.1], M.darkSteel, [sg * (W - 0.06), y + 0.5, z], null, false);
      const E = [sg * (W + 0.35), y + 0.98], R = [0, y + 1.62], za = zc - L / 2 - 0.3, zb = zc + L / 2 + 0.3, s2 = Math.hypot(E[0], R[1] - E[1]);
      const A = [E[0], E[1], za], B = [E[0], E[1], zb], C = [R[0], R[1], zb], D = [R[0], R[1], za];
      quad(sg < 0 ? [A, B, C, D] : [B, A, D, C], sg < 0 ? [[za, 0], [zb, 0], [zb, s2], [za, s2]] : [[zb, 0], [za, 0], [za, s2], [zb, s2]], M.roofSheet);
      quad(sg < 0 ? [D, C, B, A] : [C, D, A, B], [[0, 0], [1, 0], [1, 1], [0, 1]], M.darkSteel);
    }
    for (const [z, d] of [[zc - L / 2, -1], [zc + L / 2, 1]]) k.box(shell, [W * 2, 1.2, 0.08], M.sheet, [0, y + 0.55, z + d * 0.04], null, false);
  }
}

/**
 * THE WINDOWS: iron frames of small panes set back in the brick, a stone sill under each and a course of bricks on end over it. The glass has two
 * faces: the yard's, dark with the sky in it, and the room's, the daylight that the dirt lets through (`grime.js` `windowGlass`). Over the bays,
 * the same light comes through panes let into the ceiling under the roof's own glass.
 */
function buildWindows(w, k, shell, windows) {
  const { plan, M } = w;
  const put = (geo, mat, pos, ry) => { const m = new THREE.Mesh(w.own(geo), mat); m.position.set(...pos); m.rotation.y = ry; m.receiveShadow = w.t4; shell.add(m); };
  const pane = (W, H, id, flip) => {
    const g = new THREE.PlaneGeometry(W, H), uv = g.attributes.uv, nx = Math.round(W / 0.32), ny = Math.round(H / 0.4);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (flip ? 1 - uv.getX(i) : uv.getX(i)) * nx + id * 17, uv.getY(i) * ny + id * 5);
    return g;
  };
  windows.forEach((q, id) => {
    const v = plan.byId.get(q.room), d = SIDE[q.side].dir, plane = v.rect[q.side], alongZ = SIDE[q.side].along === 'z';
    const W = q.hi - q.lo, H = q.y1 - q.y0, s = (q.lo + q.hi) / 2, y = (q.y0 + q.y1) / 2;
    const at = off => (alongZ ? [plane + d[0] * off, y, s] : [s, y, plane + d[1] * off]);
    const dims = (along, up, out) => (alongZ ? [out, up, along] : [along, up, out]);
    const out = Math.atan2(-d[0], -d[1]);
    put(pane(W, H, id, false), M.window, at(0.13), out);
    put(pane(W, H, id, true), M.pane, at(0.16), out + Math.PI);
    const F = 0.07;
    for (const [ds, dy, a, u] of [[-W / 2 + F / 2, 0, F, H], [W / 2 - F / 2, 0, F, H], [0, -H / 2 + F / 2, W, F], [0, H / 2 - F / 2, W, F]]) {
      const p = at(0.145); p[1] += dy; p[alongZ ? 2 : 0] += ds;
      k.box(shell, dims(a, u, 0.09), M.darkSteel, p, null, false);
    }
    if (W > 2) for (const f of [1 / 3, 2 / 3]) { const p = at(0.145); p[alongZ ? 2 : 0] += (f - 0.5) * W; k.box(shell, dims(0.05, H, 0.07), M.darkSteel, p, null, false); }
    const sill = at(-0.03); sill[1] = q.y0 - 0.05;
    k.box(shell, dims(W + 0.24, 0.11, 0.28), M.wallConcrete, sill, null, false);
    const inner = at(WALL_T + 0.02); inner[1] = q.y0 - 0.03;
    k.box(shell, dims(W + 0.1, 0.06, 0.16), M.timber, inner, null, false);
    const head = at(-0.02); head[1] = q.y1 + 0.13;
    k.box(shell, dims(W + 0.36, 0.26, 0.06), q.steel ? M.darkSteel : M.firebrickWall, head, null, false);
  });
  for (const v of plan.volumes) {
    const spec = roofSpec(v);
    if (!spec?.lights) continue;
    const n = Math.max(1, Math.round((v.rect.maxZ - v.rect.minZ) / 7));
    spec.bays.forEach(({ x0, x1 }, b) => {
      for (let i = 0; i < n; i++) {
        const z = v.rect.minZ + (v.rect.maxZ - v.rect.minZ) * ((i + 0.5) / n), x = (x0 + x1) / 2;
        const g = new THREE.PlaneGeometry(2.56, 1.6), uv = g.attributes.uv;
        for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * 6 + b * 11 + i * 23, uv.getY(j) * 3 + b * 7);
        g.rotateX(Math.PI / 2);
        put(g, M.pane, [x, v.top - 0.012, z], 0);
        for (const [dx, dz, a, c] of [[-1.31, 0, 0.08, 1.76], [1.31, 0, 0.08, 1.76], [0, -0.84, 2.7, 0.08], [0, 0.84, 2.7, 0.08]]) k.box(shell, [a, 0.12, c], M.darkSteel, [x + dx, v.top - 0.05, z + dz], null, false);
      }
    });
  }
}

/** The sun in the dust, where it comes through the louvred bands and the charge door: one box of air for each band's reach (tallow/shafts.js). */
export function buildShafts(w, sun) {
  const { openings } = w.plan.coverSpec();
  const g = new THREE.Group();
  g.name = 'light-shafts';
  Object.assign(g.userData, { phys: 'ambient', noMerge: true });
  for (const reach of new Set(openings.map(o => JSON.stringify(o.reach)))) {
    const mesh = buildShaft(openings.filter(o => JSON.stringify(o.reach) === reach), sun, w.keyLight.color, 0.01);
    // Dust can only take so much out of the light: looked at through a whole hall of it, it stays a haze in front of the wall.
    const lit = mesh.material.colorNode;
    mesh.material.colorNode = vec4(lit.rgb.div(lit.rgb.mul(34.0).add(1.0)), 1.0);
    w.own(mesh.geometry, mesh.material);
    g.add(mesh);
  }
  return g;
}

export { slabGeometry };
