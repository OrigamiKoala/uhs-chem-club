/**
 * kettle/stations.js — The fourteen hosts: the working machinery of each bay of the works, and the bench built into it.
 *
 * A bench on Kettle is not a bench on a plain. It stands in one room of the ironworks (`works-plan.js`): the stores, the
 * scale bay, the control cabin, the sump cellar, the charge bank, the tapping pit, the pickling hall, the filter house, the laboratory, the refining bay,
 * the flame room, the analysis room, the metal store, the gas room.
 * The ROOM (its floor, walls and roof) is the building's (`works.js`). The HOST is what the works put in that room, and
 * its bench, as ONE object: so the overlap rule (which exempts a body's own parts) lets the bench be bolted to the thing
 * it belongs to, and the bay contract (`bench-bay.js`) keeps the volume the plate, the instrument, the screens and the
 * camera need empty of it.
 *
 * THE HOST FRAME. Origin on the room's floor under the middle of the plate; +z is the front (toward the player), +x to
 * the player's right. The world places the group at `site.pos`, on the room's floor, turned to face its approach. Every
 * builder is given its room in that frame (`h.room`: `x0, x1, z0, z1`, a wall's thickness in, and `top`, the roof over
 * the floor), so machinery is placed against the walls that are really there. Machinery stands to the sides
 * (|x| > 2.85), behind the plate (z < -2.05), or above 2.4 m behind it; `verify:bench` measures all of it and
 * `verify:kettle` measures that no host leaves its room.
 *
 * ONLY LAMPS ARE LIT. A host hangs its room's lamps from the roof (`lampMark`s the world pools); nothing here owns a
 * PointLight. The one fire in the works is the furnace's tap hole (`plant.js`).
 *
 * THE DORMANT INSTRUMENT. What stands on the plate when nobody is working is the bench's instrument, cased up: the
 * one clean, bright thing in a weathered works (`M.case`). Pressing [E] hides the case and opens the table.
 *
 * NO SIGN STANDS IN THE WORKS. Nothing here carries lettering.
 *
 * @returns {{ group, bench, benchLocal, colliders }} `colliders` are host-local discs `{ lx, lz, r }` and boxes
 *   `{ lx, lz, hw, hd }`; the world turns them to its own frame.
 */

import * as THREE from 'three';
import { TINT } from './gear.js';
import { start, finish, tank, drum, vessel, rack, bottle, carboy } from './bay-parts.js';
import { buildAcidStand, buildFilterHouse, buildLaboratory } from './chemists.js';
import { buildFlameRoom, buildAnalysisRoom, buildMetalStore, buildGasRoom } from './ion-rooms.js';

export { buildKtBench } from './bay-parts.js';

/* ------------------------------------------------------------------------ 1 */

/**
 * THE STORES. Everything that comes into the works is shelved and named here: racks of crates, carboys and drums the
 * length of the back wall, pallets waiting on the floor, a sorting counter. The plate has its back to the racks.
 */
export function buildStores(w) {
  const h = start(w, 'site-2', 'stores');
  const { k, G, M, g, room } = h;
  // The racks along the back wall, loaded shelf by shelf: crates low, carboys in their baskets, drums on the floor bay.
  rack(h, room.x0 + 0.5, room.x1 - 0.5, room.z0 + 0.45, {
    top: 4.3, bay: 2.1,
    load: (x, y, z, i, j) => {
      if (j === 3 && i % 3 === 1) return;
      const kind = (i * 5 + j * 3) % 8, rnd = G.rand(i * 31 + j * 7 + 5);
      if (kind === 3) for (const dx of [-0.6, 0, 0.6]) carboy(h, x + dx, y, z, 0.92);
      else if (kind === 6) {
        for (const [dx, t, n] of [[-0.62, 1, 'jug'], [-0.34, 1.6, 'jug'], [0.1, 0.4, 'toolbox'], [0.62, 2.2, 'bucket']]) G.piece(g, n, x + dx, y, z + (rnd() - 0.5) * 0.12, { ry: t, tint: G.shade(rnd), scale: n === 'bucket' ? 0.8 : 1.1 });
      } else if (kind === 5) {
        for (const dx of [-0.6, 0.12]) G.piece(g, 'cask', x + dx, y, z, { ry: dx * 7 + i, scale: j === 3 ? 0.72 : 0.84, tint: G.shade(rnd) });
      } else {
        G.crates(g, x - 0.32, y, z, 1 + (kind & 1), { seed: i * 9 + j });
        if (kind !== 0) G.piece(g, 'crate', x + 0.66, y, z, { ry: Math.PI / 2 + (rnd() - 0.5) * 0.3, scale: 0.82 + rnd() * 0.25, tint: G.shade(rnd) });
        else G.piece(g, 'gas', x + 0.6, y, z, { ry: rnd() * 6, tint: TINT.green });
      }
    }
  });
  // Pallets on the floor either side of the plate, stacked two high.
  for (const [x, z, n] of [[-5.2, 0.2, 2], [-8.4, 0.4, 1], [5.4, 0.2, 2], [6.6, 4.2, 1]]) {
    k.box(g, [1.3, 0.14, 1.1], M.timber, [x, 0.07, z]);
    for (const dz of [-0.24, 0.24]) G.crates(g, x, 0.14, z + dz, n + 1, { seed: x * 3 + dz * 10 });
    h.solid(x, z, 0.7, 0.6);
  }
  // The sorting counter along the front wall, and the drums that are still to be opened.
  const cz = room.z1 - 0.6;
  k.box(g, [8, 0.08, 0.9], M.timber, [-3.5, 0.92, cz]);
  for (const x of [-7.3, -3.5, 0.3]) for (const dz of [-0.36, 0.36]) k.box(g, [0.08, 0.88, 0.08], M.darkSteel, [x, 0.44, cz + dz]);
  for (const [n, x, t, sc] of [['crate', -6.4, 0.2, 0.9], ['toolbox', -5.3, 2.9, 1], ['jug', -4.6, 1, 1], ['jug', -4.32, 2.4, 0.9], ['wrench', -3.9, 1.3, 1], ['oilcan', -3.2, 0.5, 1], ['box', -2.0, 0.06, 0.72]]) G.piece(g, n, x, 0.96, cz, { ry: t, scale: sc, tip: n === 'wrench' ? Math.PI / 2 : 0 });
  k.box(g, [0.5, 0.3, 0.34], M.caseDark, [-0.6, 1.11, cz]);                          // the stores' own balance
  k.cyl(g, [0.16, 0.16, 0.02, 16], M.brass, [-0.6, 1.27, cz], null, false);
  h.solid(-3.5, cz, 4.0, 0.5);
  for (const [x, z, m] of [[5.2, cz - 0.1, TINT.red], [5.9, cz - 0.2, TINT.ochre], [5.5, cz - 0.85, TINT.rust], [7.6, cz - 0.2, TINT.bare], [7.5, cz - 0.95, TINT.blue]]) drum(h, x, z, m);
  h.solid(6.4, cz - 0.5, 1.6, 0.8);
  // A rolling ladder at the racks.
  for (const dx of [-0.3, 0.3]) k.strut(g, [5.0 + dx, 0.05, -1.3], [5.0 + dx, 3.4, -2.5], 0.03, M.steel, 6);
  for (let i = 1; i < 9; i++) k.box(g, [0.6, 0.03, 0.12], M.steel, [5.0, i * 0.37, -1.3 - i * 0.13], null, false);
  h.solid(5.0, -1.8, 0.4, 0.6);
  h.hang(-7, -1.4, 4.3);
  h.hang(5.6, 4.6, 4.3);
  return finish(h);
}

/* ------------------------------------------------------------------------ 2 */

/**
 * THE SCALE BAY. Every charge is weighed in here: a weighbridge let into the floor, the sealed charging pot standing on
 * it under its hoist frame, the scale's indicator column, the test weights along the wall.
 */
export function buildScaleBay(w) {
  const h = start(w, 'site-3', 'scale-bay');
  const { k, G, M, g, room } = h;
  const WZ = -5.2;
  k.box(g, [5.6, 0.3, 3.4], M.steel, [0, 0.15, WZ]);                                  // the weighbridge deck
  k.box(g, [5.6, 0.06, 3.4], M.deckPlate, [0, 0.33, WZ]);
  for (const sx of [-1, 1]) k.box(g, [1.4, 0.06, 3.2], M.deckPlate, [sx * 3.45, 0.17, WZ], [0, 0, sx * -0.21]);
  for (const [dx, dz] of [[-2.5, -1.5], [2.5, -1.5], [-2.5, 1.5], [2.5, 1.5]]) k.box(g, [0.3, 0.1, 0.3], M.brass, [dx, 0.05, WZ + dz], null, false);
  G.lathe(g, [[1.12, 0.52], [1.26, 0.62], [1.32, 1.0], [1.32, 1.94]], M.shell, 0, 0, WZ, 32);   // the pot
  k.cyl(g, [1.4, 1.4, 0.16, 28], M.darkSteel, [0, 0.62, WZ]);
  k.cyl(g, [1.4, 1.4, 0.16, 28], M.darkSteel, [0, 2.0, WZ]);
  G.bolts(g, 0, 2.08, WZ, 1.34, 26, M.darkSteel, 0.03);
  G.lathe(g, [[1.36, 2.08], [1.3, 2.18], [1.05, 2.4], [0.7, 2.6], [0.3, 2.72], [0.18, 2.74], [0.001, 2.75]], M.shell, 0, 0, WZ, 32);   // the sealed lid
  for (const a of [0.6, 2.7, 4.8]) { k.box(g, [0.1, 0.34, 0.1], M.darkSteel, [Math.sin(a) * 1.0, 2.42, WZ + Math.cos(a) * 1.0]); }
  { const eye = G.mesh(g, new THREE.TorusGeometry(0.16, 0.035, 8, 18), M.darkSteel, 0, 2.9, WZ); eye.rotation.y = 0.4; }
  G.gauge(g, 0.35, 1.5, WZ + 1.33, [0.25, 1], 0.12);
  k.strut(g, [0, 3.1, WZ], [0, 5.0, WZ], 0.02, M.darkSteel, 5);                       // the hoist chain
  for (const sx of [-1, 1]) {                                                         // the hoist frame
    k.bar(g, [sx * 3.9, 0.05, WZ - 1.2], [sx * 0.3, 5.2, WZ], 0.14, M.darkSteel);
    k.bar(g, [sx * 3.9, 0.05, WZ + 1.2], [sx * 0.3, 5.2, WZ], 0.14, M.darkSteel);
    for (const dz of [-1.2, 1.2]) { k.footing(g, sx * 3.9, WZ + dz, 0.4); h.round(sx * 3.9, WZ + dz, 0.3); }
  }
  k.beam(g, [-1.4, 5.2, WZ], [1.4, 5.2, WZ], { d: 0.3, f: 0.2 });
  k.box(g, [0.5, 0.4, 0.4], M.rusted, [0, 4.9, WZ]);
  h.solid(0, WZ, 4.2, 1.8);                                                         // out to the feet of the frame
  const cx = -3.9;                                                                    // the indicator column
  k.footing(g, cx, -1.7, 0.3);
  k.cyl(g, [0.08, 0.1, 1.3, 10], M.darkSteel, [cx, 0.7, -1.7]);
  k.box(g, [0.55, 0.45, 0.25], M.caseDark, [cx, 1.6, -1.7]);
  k.cyl(g, [0.17, 0.17, 0.03, 20], M.brass, [cx, 1.6, -1.56], [Math.PI / 2, 0, 0], false);
  h.round(cx, -1.7, 0.35);
  // The test weights: cast blocks on a low stand along the left wall, and a tall cabinet for the small ones.
  const lx = room.x0 + 0.7;
  k.box(g, [0.9, 0.5, 6], M.concrete, [lx, 0.25, 1]);
  for (let i = 0; i < 7; i++) {
    const s = 0.3 + (i % 3) * 0.09;
    G.lathe(g, [[s * 1.05, 0], [s * 1.1, 0.04], [s, s * 1.3], [s * 0.9, s * 1.45], [s * 0.3, s * 1.5], [0.001, s * 1.5]], M.oldIron, lx, 0.5, -1.5 + i * 0.84, 18);
    k.cyl(g, [0.05, 0.05, 0.12, 6], M.darkSteel, [lx, 0.5 + s * 1.5 + 0.06, -1.5 + i * 0.84], null, false);
  }
  h.solid(lx, 1, 0.5, 3.1);
  k.box(g, [2.2, 2.1, 1.0], M.steel, [-7.5, 1.05, -2.9]);                             // the weights cabinet
  k.box(g, [2.24, 0.06, 1.04], M.darkSteel, [-7.5, 2.13, -2.9]);
  h.solid(-7.5, -2.9, 1.15, 0.55);
  // A charging bucket waiting its turn, and the sand bins by the two doors.
  G.lathe(g, [[0.8, 0.2], [0.86, 0.26], [1.12, 2.05], [1.2, 2.08], [1.2, 2.18], [1.1, 2.19], [1.05, 1.9], [0.001, 1.72]], M.rusted, 7.5, 0, -2.9, 26);
  G.strew(g, M.ore, 7.5, -2.9, 0.8, 26, { s: 1.3, at: () => 1.74 });
  for (const dz of [-1.16, 1.16]) k.cyl(g, [0.1, 0.1, 0.2, 12], M.darkSteel, [7.5, 1.7, -2.9 + dz], [Math.PI / 2, 0, 0]);
  { const bail = G.mesh(g, new THREE.TorusGeometry(1.16, 0.035, 7, 24, Math.PI), M.darkSteel, 7.5, 1.7, -2.9); bail.rotation.set(0, Math.PI / 2, 0); bail.rotation.order = 'YXZ'; bail.rotation.x = 1.1; }
  k.box(g, [2.0, 0.2, 2.0], M.darkSteel, [7.5, 0.1, -2.9]);
  h.round(7.5, -2.9, 1.25);
  for (const sx of [-1, 1]) {
    for (const [dx, dz, a, c] of [[0, -0.69, 2.4, 0.12], [0, 0.69, 2.4, 0.12], [-1.14, 0, 0.12, 1.3], [1.14, 0, 0.12, 1.3]]) for (let b = 0; b < 6; b++) k.box(g, [a, 0.29, c], M.timber, [sx * 8.9 + dx, 0.15 + b * 0.3, 13.4 + dz]);
    G.heap(g, 1.06, 0.55, M.sand, sx * 8.9, 1.35, 13.4, { rz: 0.62, lumps: 0 });
    h.solid(sx * 8.9, 13.4, 1.25, 0.8);
  }
  h.hang(0, WZ + 2.4, 5.6);
  h.hang(7.2, 8, 5.2);
  return finish(h);
}

/* ------------------------------------------------------------------------ 3 */

/**
 * THE CONTROL CABIN. The furnace recipe hangs on the wall behind the plate: a board of cards in rows. Relay cabinets
 * stand along the left wall, a desk of gauges under the long window that looks out over the nave.
 */
export function buildControlCabin(w) {
  const h = start(w, 'site-4', 'control-cabin');
  const { k, G, M, g, room } = h;
  const bz = room.z0 + 0.09;
  k.box(g, [6.4, 2.2, 0.1], M.caseDark, [0.2, 1.9, bz]);                              // the recipe board
  for (let r = 0; r < 5; r++) for (let c = 0; c < 10; c++) {
    if ((r * 3 + c) % 5 === 4) continue;
    k.box(g, [0.4, 0.22, 0.04], (r + c) % 3 ? M.paint2 : M.paintYellow, [-2.5 + c * 0.6, 1.05 + r * 0.42, bz + 0.07], null, false);
  }
  k.box(g, [6.6, 0.08, 0.16], M.darkSteel, [0.2, 0.76, bz + 0.03], null, false);     // its card rail
  // Relay cabinets down the left wall, their doors vented.
  for (let i = 0; i < 5; i++) {
    const z = -2.4 + i * 1.5;
    k.box(g, [0.7, 2.1, 1.4], i % 2 ? M.steel : M.clad, [room.x0 + 0.4, 1.05, z]);
    for (let v = 0; v < 4; v++) k.box(g, [0.02, 0.03, 1.0], M.darkSteel, [room.x0 + 0.76, 1.5 + v * 0.1, z], null, false);
    k.box(g, [0.03, 0.2, 0.06], M.brass, [room.x0 + 0.77, 1.0, z + 0.5], null, false);
  }
  h.solid(room.x0 + 0.4, 0.6, 0.45, 3.8);
  // The cable tray from the cabinets across the ceiling to the board.
  k.box(g, [0.4, 0.06, 7.2], M.darkSteel, [room.x0 + 0.5, 4.2, 0.6], null, false);
  k.box(g, [room.x1 - room.x0 - 1, 0.06, 0.4], M.darkSteel, [(room.x0 + room.x1) / 2, 4.2, -2.7], null, false);
  // The gauge desk under the window: a sloped panel of dials, a row of hand wheels.
  const dx = room.x1 - 0.55;
  k.box(g, [0.9, 0.8, 7], M.steel, [dx, 0.4, 3.2]);
  k.box(g, [0.9, 0.06, 7], M.darkSteel, [dx - 0.05, 0.98, 3.2], [0, 0, 0.35]);
  for (let i = 0; i < 8; i++) {
    k.cyl(g, [0.13, 0.13, 0.03, 18], i % 3 ? M.paint2 : M.brass, [dx - 0.07, 1.02, 0.2 + i * 0.85], [0, 0, 0.35 - Math.PI / 2], false);
    if (i % 2 === 0) G.wheel(g, dx - 0.56, 0.6, 0.6 + i * 0.85, 0.13, 'x');
  }
  h.solid(dx, 3.2, 0.5, 3.6);
  // A stool, and the speaking tube down to the cast house.
  G.piece(g, 'stoolb', 3.9, 0, 5.2, { ry: 0.6 });
  h.round(3.9, 5.2, 0.25);
  G.run(g, [[-4.6, 1.5, bz + 0.1], [-4.6, 4.0, bz + 0.1], [-4.6, 4.0, bz + 0.5]], 0.04, M.brass);
  k.cone(g, [0.09, 0.16, 10], M.brass, [-4.6, 1.42, bz + 0.1]);
  h.hang(-5.4, 2.4, 3.9);
  return finish(h);
}

/* ------------------------------------------------------------------------ 4 */

/**
 * THE SUMP CELLAR. The works' effluent settles here, under the floor: a walled basin against the wall behind the plate,
 * the bottoms of two tanks coming through the ceiling over it, a thickener and a dosing tank in the corners, a launder
 * along the wall and the pump that lifts the clear water back out.
 */
export function buildSumpCellar(w) {
  const h = start(w, 'site-5', 'sump-cellar');
  const { k, G, M, g, room } = h;
  tank(h, -4.6, 4.6, room.z0 + 0.1, -2.7, { mat: M.concrete, liquid: M.pool, rim: 1.0, level: 0.72, wall: 0.3 });
  for (const x of [-2.4, 2.4]) {                                                      // the tank bottoms through the ceiling
    G.lathe(g, [[0.16, room.top - 1.5], [0.3, room.top - 1.42], [1.42, room.top - 0.22], [1.5, room.top - 0.1], [1.5, room.top]], M.shell, x, 0, -4.2);
    k.cyl(g, [1.58, 1.58, 0.06, 28], M.darkSteel, [x, room.top - 0.05, -4.2], null, false);
    G.run(g, [[x, room.top - 1.45, -4.2], [x, 1.2, -4.2]], 0.13, M.rusted);
    k.box(g, [0.34, 0.3, 0.3], M.darkSteel, [x, 2.0, -4.2]);
    G.wheel(g, x, 2.0, -3.86, 0.17, 'z');
  }
  // The thickener (back left) and the dosing tank (back right), each on legs with its outlet over a tub.
  vessel(h, -7.6, -3.1, { r: 1.5, y0: 1.3, body: 2.0, mat: M.steel, cone: 1.0 });
  vessel(h, 6.6, -3.2, { r: 1.2, y0: 1.2, body: 2.2, mat: M.clad, cone: 0.8 });
  G.run(g, [[-6.2, 2.4, -3.1], [-5.0, 2.4, -3.1], [-5.0, 1.0, -3.3]], 0.08, M.rusted);
  G.run(g, [[5.5, 2.2, -3.2], [4.9, 2.2, -3.2], [4.9, 1.0, -3.4]], 0.06, M.copper);
  // The launder along the right wall: a steel trough on brackets, falling toward the basin.
  const tx = room.x1 - 0.5;
  for (const z of [0, 3, 6, 9]) { k.box(g, [0.5, 0.06, 0.06], M.darkSteel, [tx, 1.3 + z * 0.03, z]); k.post(g, tx - 0.2, z, 1.3 + z * 0.03, 0.08); }
  for (const [dx, dy, a, b] of [[0, -0.12, 0.34, 0.03], [-0.17, 0, 0.03, 0.26], [0.17, 0, 0.03, 0.26]]) k.box(g, [a, b, 12.4], M.rusted, [tx + dx, 1.57 + dy, 3.8], [-0.0242, 0, 0]);
  k.box(g, [0.3, 0.02, 12.36], M.pool, [tx, 1.56, 3.8], [-0.0242, 0, 0], false);
  h.solid(tx - 0.1, 3.8, 0.4, 6.4);
  // The pump set by the front wall, its riser going up through the ceiling; a filter vessel beside it.
  const px = 4.4, pz = room.z1 - 1.3;
  k.box(g, [2.2, 0.25, 1.1], M.concrete, [px, 0.125, pz]);
  k.cyl(g, [0.34, 0.34, 0.8, 20], M.paintRed, [px - 0.5, 0.63, pz], [0, 0, Math.PI / 2]);           // the motor, finned
  for (let i = 0; i < 9; i++) k.cyl(g, [0.38, 0.38, 0.025, 20], M.oldIron, [px - 0.82 + i * 0.08, 0.63, pz], [0, 0, Math.PI / 2], false);
  k.cyl(g, [0.045, 0.045, 0.4, 10], M.steel, [px + 0.02, 0.63, pz], [0, 0, Math.PI / 2], false);
  k.cyl(g, [0.42, 0.42, 0.26, 24], M.oldIron, [px + 0.42, 0.63, pz], [0, 0, Math.PI / 2]);           // the pump's volute
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; k.cyl(g, [0.022, 0.022, 0.03, 6], M.darkSteel, [px + 0.56, 0.63 + Math.sin(a) * 0.36, pz + Math.cos(a) * 0.36], [0, 0, Math.PI / 2], false); }
  k.box(g, [0.7, 0.2, 0.5], M.darkSteel, [px + 0.4, 0.33, pz]);
  G.run(g, [[px + 0.42, 0.98, pz], [px + 0.42, 1.6, pz], [px + 0.42, 1.6, pz + 0.9], [px + 0.42, room.top, pz + 0.9]], 0.1, M.rusted);
  G.wheel(g, px + 0.42, 1.95, pz + 0.68, 0.16, 'z');
  G.gauge(g, px + 0.42, 1.28, pz - 0.14, [0, -1]);
  h.solid(px, pz, 1.15, 0.6);
  vessel(h, 6.0, 10.4, { r: 0.9, y0: 0.9, body: 2.0, mat: M.rusted, cone: 0.5 });
  // The filter press on the other side of the way in: a frame of plates between two heads.
  k.box(g, [3.2, 0.25, 1.1], M.darkSteel, [-6.3, 0.5, 10.6]);
  for (const x of [-7.8, -4.8]) k.box(g, [0.25, 1.9, 1.2], M.oldIron, [x, 0.95, 10.6]);
  for (let i = 0; i < 12; i++) k.box(g, [0.1, 1.2, 1.0], i % 2 ? M.paint2 : M.clad, [-7.4 + i * 0.2, 1.25, 10.6], null, false);
  for (const dz of [-0.5, 0.5]) k.bar(g, [-7.8, 1.9, 10.6 + dz], [-4.8, 1.9, 10.6 + dz], 0.08, M.steel);
  h.solid(-6.3, 10.6, 1.7, 0.65);
  // Sludge tubs under the thickener, and the gully the floor drains to.
  for (const [x, z] of [[-8.6, 0.6], [-7.3, 0.9]]) { G.lathe(g, [[0.46, 0], [0.5, 0.05], [0.53, 0.74], [0.56, 0.76], [0.56, 0.8], [0.49, 0.8], [0.47, 0.6], [0.001, 0.58]], M.rusted, x, 0, z, 22); h.round(x, z, 0.55); }
  k.box(g, [0.3, 0.02, 9], M.oldIron, [room.x0 + 1.6, 0.01, 4], null, false);
  h.hang(-3.4, -1.2, 3.9);
  h.hang(3.6, 7.5, 3.9);
  return finish(h);
}

/* ------------------------------------------------------------------------ 5 */

/**
 * THE CHARGE BANK. The charge is weighed into the skip here, 3.2 m over the works floor: three bunkers on the wall
 * behind the plate, the weigh hopper on its load cells, stock bays of ore, coke and stone along the east wall, a
 * charging car on the bank's rail, and the skip's incline climbing toward the furnace top.
 */
export function buildChargeBank(w) {
  const h = start(w, 'site-6', 'charge-bank');
  const { k, G, M, g, room } = h;
  // The bunkers: concrete bins on piers, each with a chute and its gate over the bank.
  [[-5.4, M.ore], [0, M.slagRock], [5.4, M.lime]].forEach(([x, mat]) => {
    k.box(g, [4.2, 3.4, 3.6], M.concrete, [x, 4.9, -5.6]);
    for (const dx of [-1.95, -0.65, 0.65, 1.95]) k.box(g, [0.16, 3.4, 0.09], M.concrete, [x + dx, 4.9, -3.755]);
    for (const y of [3.35, 4.5, 5.6, 6.5]) k.box(g, [4.26, 0.14, 0.12], M.darkSteel, [x, y, -3.75], null, false);
    G.mesh(g, facet(k.cyl(new THREE.Group(), [1.7, 0.45, 1.5, 4], M.rusted, [0, 0, 0]).geometry.clone()), M.rusted, x, 2.45, -5.2).rotation.y = Math.PI / 4;
    for (const [w2, y] of [[2.42, 3.16], [1.5, 2.36], [0.72, 1.74]]) k.box(g, [w2, 0.07, w2], M.darkSteel, [x, y, -5.2], null, false);
    k.box(g, [0.9, 0.4, 0.9], M.darkSteel, [x, 1.55, -5.2]);                          // the gate, its rack and wheel
    k.box(g, [0.5, 0.05, 1.3], M.steel, [x, 1.52, -4.35], [0.42, 0, 0]);
    for (const dx of [-0.26, 0.26]) k.box(g, [0.03, 0.22, 1.3], M.steel, [x + dx, 1.62, -4.35], [0.42, 0, 0]);
    G.wheel(g, x + 0.72, 1.62, -4.74, 0.24, 'z');
    G.strew(g, mat, x, -4.2, 0.24, 9, { s: 0.8, at: (px, pz) => 1.45 - (pz + 0.15) * 0.45 });
    G.heap(g, 0.95, 0.62, mat, x, 0, -3.75, { rz: 0.72, lumps: 40, spill: 0.35 });
    for (const dx of [-1.9, 1.9]) for (const dz of [-1.5, 1.5]) k.box(g, [0.4, 3.2, 0.4], M.concrete, [x + dx, 1.6, -5.6 + dz]);
  });
  h.solid(0, -5.2, 7.7, 2.3);
  // The weigh hopper on its three load cells, and its readout.
  const hx = 5.7, hz = -1.0;
  G.lathe(g, [[0.28, 0.7], [0.3, 0.74], [0.98, 2.12], [1.0, 2.2], [1.0, 3.04], [1.08, 3.06], [1.08, 3.12], [0.98, 3.12], [0.96, 2.9], [0.001, 2.75]], M.shell, hx, 0, hz, 26);
  k.cyl(g, [1.05, 1.05, 0.07, 26], M.darkSteel, [hx, 2.18, hz], null, false);
  G.bolts(g, hx, 2.21, hz, 1.02, 18);
  G.strew(g, M.ore, hx, hz, 0.75, 30, { s: 1.3, at: (a, b) => 2.8 + 0.18 * (1 - Math.hypot(a, b)) });
  for (const [dx, dz] of [[0.85, 0.75], [-0.85, 0.75], [0, -1.1]]) { k.box(g, [0.2, 1.3, 0.2], M.darkSteel, [hx + dx, 0.65, hz + dz]); k.box(g, [0.26, 0.12, 0.26], M.brass, [hx + dx, 1.36, hz + dz]); }
  k.box(g, [0.5, 0.5, 0.25], M.caseDark, [hx - 1.7, 1.2, hz + 1.0]);
  k.post(g, hx - 1.7, hz + 1.0, 1.0, 0.1);
  h.round(hx, hz, 1.2);
  // The breeze bin on the other side of the plate.
  for (const [dx, dz, a, c] of [[-0.88, 0, 0.04, 1.6], [0.88, 0, 0.04, 1.6], [0, -0.78, 1.8, 0.04], [0, 0.78, 1.8, 0.04]]) k.box(g, [a, 2.0, c], M.rusted, [-5.8 + dx, 1.0, -1.1 + dz]);
  for (const y of [0.3, 1.05, 1.97]) k.box(g, [1.9, 0.09, 1.7], M.darkSteel, [-5.8, y, -1.1], null, false).scale.set(1, 1, 1);
  for (const dx of [-0.45, 0.45]) k.box(g, [0.07, 1.9, 0.06], M.darkSteel, [-5.8 + dx, 1.0, -0.27]);
  G.heap(g, 0.86, 0.42, M.slagRock, -5.8, 1.98, -1.1, { rz: 0.74, lumps: 34, spill: -0.12 });
  h.solid(-5.8, -1.1, 0.95, 0.85);
  // The stock bays along the east wall: push walls, and a heap in each.
  const bx = room.x1 - 2.2;
  [6.5, 10.9, 15.3, 19.7].forEach(z => { k.box(g, [4.4, 2.2, 0.35], M.concrete, [bx, 1.1, z]); k.box(g, [0.1, 2.2, 0.41], M.darkSteel, [bx - 2.2, 1.1, z], null, false); });
  [[8.7, M.ore, 1.75], [13.1, M.slagRock, 1.95], [17.5, M.lime, 1.6]].forEach(([z, mat, H]) => G.heap(g, 2.0, H, mat, bx + 0.12, 0, z, { rz: 1.95, lumps: 120, size: 1.5, spill: 0.02 }));
  h.solid(bx, 13.1, 2.3, 6.8);
  // The bank's rail, level along the bank, and a charging car standing on it.
  for (const dz of [-0.4, 0.4]) k.box(g, [14, 0.1, 0.07], M.steel, [-6, 0.05, 12.6 + dz], null, false);
  for (let x = -12.6; x <= 0.8; x += 0.8) k.box(g, [0.16, 0.05, 1.2], M.timber, [x, 0.025, 12.6], null, false);
  G.mesh(g, facet(new THREE.CylinderGeometry(Math.SQRT1_2 * 1, Math.SQRT1_2 * 0.78, 1.4, 4, 1, true).rotateY(Math.PI / 4).scale(2.44, 1, 1.5)), M.rusted, 0.4, 1.28, 12.6);
  k.box(g, [1.9, 0.05, 1.12], M.rusted, [0.4, 0.62, 12.6]);
  k.box(g, [2.3, 0.05, 1.36], M.slagRock, [0.4, 1.78, 12.6], null, false);
  for (const dz of [-0.75, 0.75]) k.box(g, [2.5, 0.09, 0.07], M.darkSteel, [0.4, 1.98, 12.6 + dz]);
  for (const dx of [-1.23, 1.23]) k.box(g, [0.07, 0.09, 1.5], M.darkSteel, [0.4 + dx, 1.98, 12.6]);
  for (const dx of [-0.8, 0, 0.8]) for (const s of [-1, 1]) k.bar(g, [0.4 + dx * 0.8, 0.6, 12.6 + s * 0.6], [0.4 + dx, 1.95, 12.6 + s * 0.79], 0.06, M.darkSteel);
  k.box(g, [2.5, 0.16, 1.1], M.darkSteel, [0.4, 0.42, 12.6]);
  G.heap(g, 1.12, 0.5, M.ore, 0.4, 1.8, 12.6, { rz: 0.68, lumps: 40, size: 1.2, spill: -0.15 });
  for (const s of [-1, 1]) { k.cyl(g, [0.06, 0.06, 0.3, 10], M.darkSteel, [0.4 + s * 1.38, 0.45, 12.6], [0, 0, Math.PI / 2]); k.cyl(g, [0.13, 0.13, 0.04, 14], M.darkSteel, [0.4 + s * 1.52, 0.45, 12.6], [0, 0, Math.PI / 2]); }
  for (const dx of [-0.8, 0.8]) for (const dz of [-0.4, 0.4]) k.cyl(g, [0.24, 0.24, 0.08, 14], M.oldIron, [0.4 + dx, 0.25, 12.6 + dz], [Math.PI / 2, 0, 0]);
  h.solid(0.4, 12.6, 1.3, 0.8);
  // The skip's incline: two rails on trestle bents from the bank up toward the furnace top, the skip part way up.
  const sx = 9.0;
  const rise = t => [1.2 + t * 6.6, 3.2 - t * 10.2];
  for (const dx of [-0.42, 0.42]) k.bar(g, [sx + dx - 0.6, rise(0)[0], rise(0)[1]], [sx + dx - 0.6, rise(1)[0], rise(1)[1]], 0.1, M.darkSteel);
  for (const t of [0.15, 0.4, 0.65, 0.9]) {
    const [y, z] = rise(t);
    k.box(g, [1.2, 0.12, 0.14], M.darkSteel, [sx - 0.6, y - 0.08, z]);
    for (const dx of [-0.5, 0.5]) k.box(g, [0.14, y - 0.1, 0.14], M.rusted, [sx - 0.6 + dx, (y - 0.1) / 2, z]);
  }
  k.box(g, [0.9, 0.8, 1.3], M.rusted, [sx - 0.6, rise(0.45)[0] + 0.5, rise(0.45)[1]], [0.575, 0, 0]);
  for (const dz of [-0.55, 0, 0.55]) k.box(g, [0.96, 0.84, 0.06], M.darkSteel, [sx - 0.6, rise(0.45)[0] + 0.5 - dz * 0.54, rise(0.45)[1] + dz * 0.84], [0.575, 0, 0], false);
  h.solid(sx - 0.6, -2.0, 0.7, 5.0);
  h.hang(-5.4, -2.6, 2.7);
  h.hang(5.4, 3.4, 4.2);
  return finish(h);
}

/* ------------------------------------------------------------------------ 7 */

/**
 * THE TAPPING PIT. 2.2 m under the cast house floor, under a hood: the iron runner comes over the pit's lip to a ladle
 * on its car, pig moulds lie in the sand, the slag pot waits, and two flues rise behind the plate from the gas main.
 */
export function buildTappingPit(w) {
  const h = start(w, 'site-8', 'tapping-pit');
  const { k, G, M, g, room } = h;
  // The gas main along the back wall and the two flues rising from it through the hood.
  const mz = room.z0 + 0.55;
  k.cyl(g, [0.45, 0.45, 15, 24], M.shell, [0.5, 3.3, mz], [0, 0, Math.PI / 2]);
  for (let x = -6.6; x <= 7.7; x += 2.05) for (const s of [-0.035, 0.035]) k.cyl(g, [0.55, 0.55, 0.055, 24], M.darkSteel, [x + s, 3.3, mz], [0, 0, Math.PI / 2], false);
  for (const x of [-6.5, -1.5, 3.5, 7.5]) { k.box(g, [0.2, 2.85, 0.5], M.darkSteel, [x, 1.425, mz]); k.box(g, [0.5, 0.1, 0.7], M.darkSteel, [x, 2.85, mz]); }
  for (const x of [-4.2, 5.2]) {
    k.cyl(g, [0.5, 0.5, room.top - 3.7, 16], M.clad, [x, (room.top + 3.7) / 2, mz]);
    k.cyl(g, [0.6, 0.6, 0.2, 16], M.darkSteel, [x, 4.6, mz], null, false);
  }
  h.solid(0.5, mz, 7.6, 0.5);
  // The runner: a lined trough from the lip of the pit (the cast house floor, 2.2 m up) down to the ladle.
  const LX = -5.6, LZ = 0.4;
  {
    const a = [room.x0 + 0.35, 2.64], b = [LX + 0.35, 2.26], tilt = Math.atan2(b[1] - a[1], b[0] - a[0]), len = Math.hypot(b[0] - a[0], b[1] - a[1]), xm = (a[0] + b[0]) / 2, ym = (a[1] + b[1]) / 2;
    k.box(g, [len, 0.12, 0.62], M.oldIron, [xm, ym, LZ], [0, 0, tilt]);
    for (const dz of [-0.25, 0.25]) k.box(g, [len, 0.26, 0.16], M.sand, [xm, ym + 0.17, LZ + dz], [0, 0, tilt]);
    k.box(g, [len, 0.06, 0.36], M.slagRock, [xm, ym + 0.09, LZ], [0, 0, tilt], false);
  }
  for (const x of [room.x0 + 0.6, LX - 0.9]) { k.box(g, [0.16, 2.1, 0.16], M.darkSteel, [x, 1.05, LZ + 0.55]); k.box(g, [0.16, 2.1, 0.16], M.darkSteel, [x, 1.05, LZ - 0.55]); }
  // The ladle on its car, on rails the length of the pit.
  for (const dx of [-0.6, 0.6]) k.box(g, [0.08, 0.12, room.z1 - room.z0 - 2.2], M.steel, [LX + dx, 0.06, (room.z0 + room.z1) / 2 + 0.6], null, false);
  k.box(g, [2.0, 0.3, 2.2], M.darkSteel, [LX, 0.34, LZ]);
  for (const dx of [-0.6, 0.6]) for (const dz of [-0.7, 0.7]) k.cyl(g, [0.2, 0.2, 0.1, 14], M.oldIron, [LX + dx, 0.2, LZ + dz], [0, 0, Math.PI / 2]);
  // Bricked inside, a skin of iron going cold in the bottom of it, slag hung over its lip.
  G.lathe(g, [[0.86, 0.5], [0.92, 0.55], [1.06, 1.84], [1.12, 1.86], [1.12, 1.94], [1.02, 1.95]], M.shell, LX, 0, LZ, 30);
  G.lathe(g, [[1.03, 1.95], [0.9, 1.93], [0.86, 1.5]], M.firebrickWall, LX, 0, LZ, 30);
  G.lathe(g, [[0.88, 1.52], [0.001, 1.55]], M.iron, LX, 0, LZ, 30);
  for (const y of [0.85, 1.42]) k.cyl(g, [1.06 - (1.84 - y) * 0.09, 1.045 - (1.84 - y) * 0.09, 0.11, 30], M.darkSteel, [LX, y, LZ], null, false);
  G.strew(g, M.slagRock, LX, LZ, 1.1, 26, { s: 0.9, at: () => 1.93, inner: 0.98 });
  for (const dz of [-1.1, 1.1]) { k.cyl(g, [0.12, 0.12, 0.26, 14], M.darkSteel, [LX, 1.4, LZ + dz], [Math.PI / 2, 0, 0]); k.box(g, [0.5, 0.5, 0.06], M.darkSteel, [LX, 1.4, LZ + dz * 0.94]); }
  h.solid(LX, LZ, 1.2, 1.2);
  // The pig bed: moulds in the sand floor to the right of the plate.
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
    k.box(g, [1.3, 0.16, 0.42], M.oldIron, [4.4 + j * 1.6, 0.08, 0.2 + i * 0.7], null, false);
    if ((i + j) % 3) k.box(g, [1.1, 0.1, 0.26], M.ingot, [4.4 + j * 1.6, 0.17, 0.2 + i * 0.7], null, false);
  }
  G.heap(g, 2.05, 0.1, M.sand, 5.2, 0, 1.95, { rz: 2.65, lumps: 0 });
  // The slag pot (back right), a sand bin (front left), and the gas-test stand beside the plate.
  G.lathe(g, [[0.001, 0.4], [0.42, 0.42], [0.62, 0.6], [0.96, 1.86], [1.04, 1.88], [1.04, 1.98], [0.9, 1.98], [0.84, 1.7], [0.001, 1.62]], M.oldIron, 6.4, 0, -1.9, 26);
  G.strew(g, M.slagRock, 6.4, -1.9, 0.8, 34, { s: 1.6, at: (a, b) => 1.62 + 0.1 * Math.hypot(a, b) });
  k.box(g, [1.7, 0.4, 1.7], M.darkSteel, [6.4, 0.2, -1.9]);
  for (const dx of [-1.05, 1.05]) k.cyl(g, [0.08, 0.08, 0.3, 8], M.darkSteel, [6.4 + dx, 1.5, -1.9], [0, 0, Math.PI / 2]);
  h.round(6.4, -1.9, 1.1);
  for (const [dx, dz, a, c] of [[0, -0.74, 2.2, 0.12], [0, 0.74, 2.2, 0.12], [-1.04, 0, 0.12, 1.4], [1.04, 0, 0.12, 1.4]]) for (let b = 0; b < 6; b++) k.box(g, [a, 0.3, c], M.timber, [-7.3 + dx, 0.16 + b * 0.31, 11.9 + dz]);
  G.heap(g, 0.98, 0.55, M.sand, -7.3, 1.45, 11.9, { rz: 0.68, lumps: 0 });
  h.solid(-7.3, 11.9, 1.15, 0.85);
  k.box(g, [1.2, 0.85, 0.7], M.steel, [3.7, 0.425, -1.5]);
  for (let i = 0; i < 4; i++) k.cyl(g, [0.045, 0.045, 0.36, 8], M.glass, [3.3 + i * 0.26, 1.03, -1.5], null, false);
  k.box(g, [1.0, 0.04, 0.2], M.caseDark, [3.7, 0.87, -1.5], null, false);
  h.solid(3.7, -1.5, 0.65, 0.4);
  // Tapping bars leaning in the corner by the way in.
  for (let i = 0; i < 4; i++) k.strut(g, [room.x1 - 0.5, 0.05, 8.2 + i * 0.25], [room.x1 - 0.12, 3.2, 8.3 + i * 0.25], 0.025, M.darkSteel, 5);
  h.hang(-4.6, 3.4, 4.6);
  h.hang(4.8, 6.5, 4.6);
  return finish(h);
}

/* ------------------------------------------------------------------------ 8 */

/**
 * THE REFINING BAY. Metal is thrown down out of solution here: two precipitation vats against the wall behind the
 * plate under the reagent manifold, header tanks on their stands, a settling cone, the bars that came of it stacked by
 * the wall.
 */
export function buildRefiningBay(w) {
  const h = start(w, 'site-9', 'refining-bay');
  const { k, G, M, g, room } = h;
  const z0 = room.z0 + 0.1, z1 = -2.75, zc = (z0 + z1) / 2;
  tank(h, -8.6, -0.5, z0, z1, { mat: M.concrete, liquid: M.pool, rim: 1.15, level: 0.9 });
  tank(h, 0.5, 8.6, z0, z1, { mat: M.darkSteel, liquid: M.acid, rim: 1.15, level: 0.9 });
  // The manifold over the vats: a pipe on a gantry, a feed dropping to each vat through a brass cock.
  for (const x of [-8.9, 8.9]) for (const z of [z0 + 0.25, -2.35]) { k.post(g, x, z, 4.3, 0.18); h.round(x, z, 0.2); }
  for (const z of [z0 + 0.25, -2.35]) k.beam(g, [-9.0, 4.4, z], [9.0, 4.4, z], { d: 0.28, f: 0.18 });
  G.run(g, [[-8.7, 4.1, zc], [8.7, 4.1, zc]], 0.11, M.copper);
  for (const x of [-6.6, -2.6, 2.6, 6.6]) {
    k.cyl(g, [0.06, 0.06, 1.9, 10], M.copper, [x, 3.15, zc]);
    k.box(g, [0.18, 0.2, 0.18], M.brass, [x, 2.2, zc]);
    G.wheel(g, x, 2.22, zc + 0.24, 0.12, 'z');
  }
  // The header tanks on their stands, either side of the plate, piped up to the manifold.
  for (const [x, mat] of [[-7.2, M.clad], [7.2, M.paintYellow]]) {
    k.box(g, [1.3, 1.0, 0.9], mat, [x, 2.5, -2.2]);
    for (const y of [2.04, 2.96]) k.box(g, [1.38, 0.07, 0.98], M.darkSteel, [x, y, -2.2], null, false);
    for (const dx of [-0.4, 0, 0.4]) k.box(g, [0.06, 0.92, 0.05], M.darkSteel, [x + dx, 2.5, -1.73], null, false);
    G.gauge(g, x + 0.2, 2.62, -1.72, [0, 1]);
    for (const dx of [-0.55, 0.55]) for (const dz of [-0.35, 0.35]) k.box(g, [0.1, 2.0, 0.1], M.darkSteel, [x + dx, 1.0, -2.2 + dz]);
    k.box(g, [1.3, 1.2, 0.06], M.mesh, [x, 1.0, -1.82], null, false);
    G.run(g, [[x, 3.0, -2.2], [x, 4.1, -2.2], [x, 4.1, zc]], 0.055, M.copper);
    h.solid(x, -2.2, 0.7, 0.5);
  }
  // The settling cone by the front wall, and the bars that have come of the vats, stacked on timbers.
  vessel(h, 8.2, 12.9, { r: 1.3, y0: 1.5, body: 1.6, mat: M.steel, cone: 1.2 });
  k.box(g, [2.4, 0.14, 1.6], M.timber, [-8.3, 0.07, 13.0]);
  for (let row = 0; row < 8; row++) for (let i = 0; i < 4; i++) k.box(g, [0.5, 0.2, 1.4], (row + i) % 5 ? M.ingot : M.copper, [-9.2 + i * 0.58 + (row % 2) * 0.05, 0.24 + row * 0.2, 13.0], null, row > 5);
  h.solid(-8.3, 13.0, 1.25, 0.85);
  // The filter along the right wall, its frames between two heads; carboys of reagent beside the way in.
  const fx = room.x1 - 0.8;
  k.box(g, [1.0, 0.25, 4.0], M.darkSteel, [fx, 0.5, 6.4]);
  for (const z of [4.5, 8.3]) k.box(g, [1.2, 1.9, 0.25], M.oldIron, [fx, 0.95, z]);
  for (let i = 0; i < 16; i++) k.box(g, [1.0, 1.2, 0.1], i % 2 ? M.paint2 : M.clad, [fx, 1.25, 4.9 + i * 0.2], null, false);
  h.solid(fx, 6.4, 0.65, 2.1);
  for (const [x, z] of [[room.x0 + 0.6, 8.2], [room.x0 + 0.6, 9.1], [room.x0 + 1.4, 8.6]]) {
    carboy(h, x, 0, z, 1.05);
    h.round(x, z, 0.32);
  }
  h.hang(-4.4, 2.0, 4.6);
  h.hang(4.8, 7.4, 4.6);
  return finish(h);
}

/** A turned four-sided body with its faces flat: every triangle its own normal. */
function facet(geo) {
  const g = geo.toNonIndexed();
  g.computeVertexNormals();
  const n = g.attributes.position.count;
  g.setIndex([...Array(n).keys()]);
  return g;
}

/** Builder per site id. */
export const HOST_BUILDERS = {
  'site-2': buildStores,
  'site-3': buildScaleBay,
  'site-4': buildControlCabin,
  'site-5': buildSumpCellar,
  'site-6': buildChargeBank,
  'site-8': buildTappingPit,
  'site-7': buildAcidStand,
  'site-11': buildFilterHouse,
  'site-10': buildLaboratory,
  'site-9': buildRefiningBay,
  'site-12': buildFlameRoom,
  'site-13': buildAnalysisRoom,
  'site-14': buildMetalStore,
  'site-15': buildGasRoom
};
